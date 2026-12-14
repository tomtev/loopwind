//! loopwind canvas: every template of a loopwind folder on one pannable, zoomable canvas in a
//! terminal with kitty graphics. Drag templates around (saved to <loopwind>/loopwind-canvas.json), scrub and play
//! videos, and see a template re-render when its file changes.

mod kitty;
mod store;
mod worker;

use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use std::sync::mpsc::{self, Receiver};
use std::time::{Duration, Instant};

use notify::{RecursiveMode, Watcher};
use ratatui::buffer::Buffer;
use ratatui::crossterm::event::{
    self, DisableBracketedPaste, DisableMouseCapture, EnableBracketedPaste, EnableMouseCapture, Event, KeyCode, KeyEventKind, KeyModifiers, MouseButton, MouseEvent, MouseEventKind,
};
use ratatui::crossterm::execute;
use ratatui::layout::Rect;
use ratatui::style::{Color, Modifier, Style};
use ratatui::widgets::{Block, BorderType, Clear, Widget};
use ratatui::Frame;

use serde_json::Value;
use store::{Camera, CardPos, Store};
use worker::{Image, Job, JobKind, Meta, Pool, Reply};

pub enum Msg {
    Reply(Reply),
    Fs(Vec<PathBuf>),
    /// An export finished: the template, and the file written or the error
    Exported(String, Result<PathBuf, String>),
}

const BG: (u8, u8, u8) = (16, 16, 18);
const ACCENT: Color = Color::Rgb(0x5b, 0x6c, 0xff);
const DIM: Color = Color::Rgb(90, 90, 98);
const TEXT: Color = Color::Rgb(200, 200, 206);
/// New templates are placed in a grid of slots this big (template pixels)
const SLOT_W: f64 = 2100.0;
const SLOT_H: f64 = 2250.0;
const SLOT_COLS: usize = 6;
const MIN_ZOOM: f64 = 0.002;
const MAX_ZOOM: f64 = 0.4;
const DEFAULT_ZOOM: f64 = 0.025;

struct Card {
    name: String,
    x: f64,
    y: f64,
    version: u64,
    meta: Option<Meta>,
    meta_asked: Option<u64>,
    /// Chosen video frame (None: a third of the way in)
    frame: Option<usize>,
    asked: Option<(usize, u32, u64)>,
    cache: HashMap<(usize, u32), Image>,
    /// Last frame received, shown until the wanted one arrives
    shown: Option<(usize, Image)>,
    error: Option<String>,
    props: Option<serde_json::Value>,
    /// Kitty image ids are 2*slot+1 and 2*slot+2: a new frame goes to the other one, then the old is dropped
    slot: u32,
    /// Kitty: (image id, image serial, placements) last sent to the terminal. Usually one placement;
    /// up to four when an open menu cuts a hole in the image.
    placed: Option<(u32, u64, Vec<kitty::Place>)>,
    /// Frames queued ahead of playback: (frame, width, version)
    prefetched: HashSet<(usize, u32, u64)>,
}

/// A rendered image of `frame` sharp enough for `need` pixels wide (at least 80% of it): the
/// smallest such, else None
fn sharp_image(c: &Card, frame: usize, need: u32) -> Option<&Image> {
    c.cache
        .iter()
        .filter(|((f, w), _)| *f == frame && *w as f64 >= need as f64 * 0.8)
        .min_by_key(|((_, w), _)| *w)
        .map(|(_, img)| img)
}

/// The image to show for a card: a sharp one of its frame, else the sharpest of its frame, else the
/// last one received (scaled by the terminal until a better one arrives)
fn best_image(c: &Card, need: u32) -> Option<&Image> {
    let frame = c.current_frame();
    sharp_image(c, frame, need)
        .or_else(|| c.cache.iter().filter(|((f, _), _)| *f == frame).max_by_key(|((_, w), _)| *w).map(|(_, i)| i))
        .or(c.shown.as_ref().map(|(_, i)| i))
}

impl Card {
    fn new(name: String, x: f64, y: f64, frame: Option<usize>, props: Option<serde_json::Value>) -> Card {
        Card {
            name,
            x,
            y,
            version: 0,
            meta: None,
            meta_asked: None,
            frame,
            asked: None,
            cache: HashMap::new(),
            shown: None,
            error: None,
            props,
            slot: 0,
            placed: None,
            prefetched: HashSet::new(),
        }
    }
    fn size(&self) -> (f64, f64) {
        self.meta.as_ref().map(|m| (m.width as f64, m.height as f64)).unwrap_or((1920.0, 1080.0))
    }
    fn video(&self) -> Option<&Meta> {
        self.meta.as_ref().filter(|m| m.video)
    }
    fn current_frame(&self) -> usize {
        match self.video() {
            Some(m) => self.frame.unwrap_or(m.frames / 3).min(m.frames - 1),
            None => 0,
        }
    }
}

/// A card on screen, in terminal cells: the image's top-left, its size, and its title/scrub rows
#[derive(Clone, Copy)]
struct Geo {
    col: i32,
    row: i32,
    cols: i32,
    rows: i32,
}

impl Geo {
    fn title_row(&self) -> i32 {
        self.row - 1
    }
    fn scrub_row(&self) -> i32 {
        self.row + self.rows
    }
    fn contains_col(&self, c: i32) -> bool {
        c >= self.col && c < self.col + self.cols
    }
}

enum Drag {
    None,
    Pan { col: u16, row: u16 },
    Card { name: String, col: u16, row: u16, moved: bool },
    Scrub { name: String },
}

/// The right-click menu of a template
struct Menu {
    card: String,
    col: u16,
    row: u16,
    items: Vec<MenuItem>,
    hover: usize,
}

#[derive(Clone, Copy, PartialEq)]
enum MenuItem {
    EditProps,
    Export,
    ExportFrame,
    CopyPath,
    CopyTime,
    ZoomIn,
    ZoomOut,
    ZoomFit,
    ZoomSelection,
    /// Zoom to this percent
    Zoom(u32),
}

impl MenuItem {
    fn label(self) -> String {
        match self {
            MenuItem::EditProps => "Edit props".into(),
            MenuItem::Export => "Export".into(),
            MenuItem::ExportFrame => "Export frame".into(),
            MenuItem::CopyPath => "Copy path".into(),
            MenuItem::CopyTime => "Copy timestamp".into(),
            MenuItem::ZoomIn => "Zoom in".into(),
            MenuItem::ZoomOut => "Zoom out".into(),
            MenuItem::ZoomFit => "Zoom to fit".into(),
            MenuItem::ZoomSelection => "Zoom to selection".into(),
            MenuItem::Zoom(p) => format!("{p}%"),
        }
    }

    /// The key that does the same, shown on the right
    fn shortcut(self) -> &'static str {
        match self {
            MenuItem::EditProps => "e",
            MenuItem::ZoomIn => "+",
            MenuItem::ZoomOut => "-",
            MenuItem::ZoomFit => "0",
            MenuItem::ZoomSelection => "f",
            MenuItem::Zoom(100) => "1",
            _ => "",
        }
    }
}

/// One prop in the props editor, as the template's meta.props declares it
struct Field {
    name: String,
    kind: String,
    required: bool,
    options: Vec<String>,
}

/// The props editor panel for one template
struct Editor {
    card: String,
    fields: Vec<Field>,
    /// The props as set (in the props file or loopwind-canvas.json)
    given: serde_json::Map<String, Value>,
    /// What renders: `given` plus example values for missing required props
    values: serde_json::Map<String, Value>,
    /// Props showing an example value
    invented: HashSet<String>,
    row: usize,
    /// The text being typed, while a prop is being edited
    input: Option<String>,
    loaded: bool,
    error: Option<String>,
    /// The card version the props were asked for: a newer one (template or props changed) asks again
    version: u64,
}

/// A prop value as text: strings as they are, anything else as JSON
/// Where a panel entry edits: the prop's value, one item of a list, or a new item at its end
#[derive(Clone, Copy, PartialEq, Debug)]
enum Spot {
    Value,
    Item(usize),
    Add,
}

/// A line of the props panel
enum PanelLine {
    Name(usize),
    Entry(usize, Spot),
    Gap,
}

/// A list prop's items, when they are plain values (text, numbers) edited one per line; lists of
/// objects are edited as JSON
fn list_items(ed: &Editor, f: &Field) -> Option<Vec<Value>> {
    if !matches!(f.kind.as_str(), "list" | "array") {
        return None;
    }
    match ed.values.get(&f.name) {
        None | Some(Value::Null) => Some(Vec::new()),
        Some(Value::Array(a)) if a.iter().all(|v| !v.is_array() && !v.is_object()) => Some(a.clone()),
        _ => None,
    }
}

/// The panel's lines: each prop's name, then its value, or a line per list item and one to add
fn panel_lines(ed: &Editor) -> Vec<PanelLine> {
    let mut out = Vec::new();
    for (i, f) in ed.fields.iter().enumerate() {
        out.push(PanelLine::Name(i));
        match list_items(ed, f) {
            Some(items) => {
                out.extend((0..items.len()).map(|k| PanelLine::Entry(i, Spot::Item(k))));
                out.push(PanelLine::Entry(i, Spot::Add));
            }
            None => out.push(PanelLine::Entry(i, Spot::Value)),
        }
        out.push(PanelLine::Gap);
    }
    out
}

/// The entries the selection moves over, in order
fn panel_entries(ed: &Editor) -> Vec<(usize, Spot)> {
    panel_lines(ed)
        .into_iter()
        .filter_map(|l| match l {
            PanelLine::Entry(i, s) => Some((i, s)),
            _ => None,
        })
        .collect()
}

/// The selected entry
fn panel_current(ed: &Editor) -> Option<(usize, Spot)> {
    panel_entries(ed).get(ed.row).copied()
}

/// How far one scroll step pans, in cells
const SCROLL_COLS: f64 = 4.0;
const SCROLL_ROWS: f64 = 2.0;

fn show_value(v: Option<&Value>) -> String {
    match v {
        None | Some(Value::Null) => String::new(),
        Some(Value::String(s)) => s.clone(),
        Some(v) => v.to_string(),
    }
}

/// Write JSON in the indent the file already uses (two spaces for a new file), keys in their order
fn write_json(path: &Path, v: &Value) -> std::io::Result<()> {
    use serde::Serialize;
    let old = std::fs::read_to_string(path).unwrap_or_default();
    let indent: String = old
        .lines()
        .nth(1)
        .map(|l| l.chars().take_while(|c| *c == ' ' || *c == '\t').collect::<String>())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "  ".into());
    let mut buf = Vec::new();
    let mut ser = serde_json::Serializer::with_formatter(&mut buf, serde_json::ser::PrettyFormatter::with_indent(indent.as_bytes()));
    v.serialize(&mut ser)?;
    buf.push(b'\n');
    std::fs::write(path, buf)
}

/// A template's props with example values for required ones not set, as the canvas renders it:
/// asks a one-off worker (a second or so)
fn props_with_examples(worker: &Path, dist: &Path, dir: &Path, name: &str, props: &Value) -> Result<Value, String> {
    use std::io::{BufRead, Write};
    let mut child = std::process::Command::new("node")
        .arg(worker)
        .arg(dist)
        .arg(dir)
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::null())
        .spawn()
        .map_err(|e| e.to_string())?;
    let req = serde_json::json!({ "id": 1, "cmd": "props", "template": name, "props": props });
    let mut stdin = child.stdin.take().unwrap();
    writeln!(stdin, "{req}").map_err(|e| e.to_string())?;
    let mut line = String::new();
    std::io::BufReader::new(child.stdout.take().unwrap()).read_line(&mut line).map_err(|e| e.to_string())?;
    let _ = child.kill();
    let v: Value = serde_json::from_str(&line).map_err(|e| e.to_string())?;
    match v["ok"].as_bool() {
        Some(true) => Ok(v["values"].clone()),
        _ => Err(v["error"].as_str().unwrap_or("could not read the props").to_string()),
    }
}

/// The last line of a command's output that says something, without colour codes
fn last_line(out: &[u8]) -> String {
    let text = String::from_utf8_lossy(out);
    let mut plain = String::new();
    let mut chars = text.chars().peekable();
    while let Some(ch) = chars.next() {
        if ch == '\x1b' {
            while let Some(c) = chars.next() {
                if c.is_ascii_alphabetic() {
                    break;
                }
            }
        } else {
            plain.push(ch);
        }
    }
    let lines: Vec<&str> = plain.lines().map(str::trim).filter(|l| !l.is_empty()).collect();
    // The CLI marks the reason with ✗; otherwise the last thing it said
    lines.iter().find(|l| l.starts_with('✗')).or(lines.last()).map(|l| l.trim_start_matches('✗').trim().to_string()).unwrap_or_else(|| "failed".into())
}

/// The parts of rect `r` (col0, row0, col1, row1) outside all `holes`
fn around_all(r: (i32, i32, i32, i32), holes: &[(i32, i32, i32, i32)]) -> Vec<(i32, i32, i32, i32)> {
    holes.iter().fold(vec![r], |parts, h| parts.into_iter().flat_map(|p| around(p, Some(*h))).collect())
}

/// The parts of rect `r` (col0, row0, col1, row1) outside `hole`: up to four, `r` itself without one
fn around(r: (i32, i32, i32, i32), hole: Option<(i32, i32, i32, i32)>) -> Vec<(i32, i32, i32, i32)> {
    let (c0, r0, c1, r1) = r;
    let Some((hc0, hr0, hc1, hr1)) = hole.filter(|h| h.0 < c1 && h.2 > c0 && h.1 < r1 && h.3 > r0) else { return vec![r] };
    let (mr0, mr1) = (hr0.max(r0), hr1.min(r1));
    [(c0, r0, c1, hr0), (c0, hr1, c1, r1), (c0, mr0, hc0, mr1), (hc1, mr0, c1, mr1)]
        .into_iter()
        .filter(|p| p.2 > p.0 && p.3 > p.1)
        .collect()
}

/// Put text on the clipboard: pbcopy on macOS, the terminal's clipboard (OSC 52) elsewhere
fn copy(text: &str) -> std::io::Result<()> {
    if cfg!(target_os = "macos") {
        use std::io::Write;
        let mut p = std::process::Command::new("pbcopy").stdin(std::process::Stdio::piped()).spawn()?;
        p.stdin.take().unwrap().write_all(text.as_bytes())?;
        p.wait()?;
        Ok(())
    } else {
        use base64::Engine;
        let b64 = base64::engine::general_purpose::STANDARD.encode(text);
        std::io::Write::write_all(&mut std::io::stdout(), format!("\x1b]52;c;{b64}\x07").as_bytes())
    }
}

struct Playing {
    name: String,
    started: Instant,
    from: usize,
    /// When playback started waiting for a frame that isn't rendered yet
    buffering: Option<Instant>,
}

struct App {
    templates_dir: PathBuf,
    store_path: PathBuf,
    cards: Vec<Card>,
    cam: Camera,
    selected: Option<String>,
    drag: Drag,
    playing: Option<Playing>,
    pool: Pool,
    area: Rect,
    /// A brief message in the bottom bar, and until when it shows
    status: Option<(String, Instant)>,
    /// The props editor panel, when open
    editor: Option<Editor>,
    /// When the zoom last changed
    zoomed_at: Option<Instant>,
    /// Templates being exported, shown in the bottom bar until done
    exporting: Vec<String>,
    dist: PathBuf,
    worker: PathBuf,
    tx: mpsc::Sender<Msg>,
    changed: HashSet<String>,
    changed_at: Option<Instant>,
    quit: bool,
    menu: Option<Menu>,
    /// Inside a terminal reply (ESC _ … ESC \\) arriving as keys: ignored, not taken as key presses
    in_reply: bool,
    /// Terminal cell size in pixels
    cell: (f64, f64),
    /// Cell width / height: rows per template pixel = zoom * ratio
    ratio: f64,
    next_slot: u32,
}

fn main() -> anyhow::Result<()> {
    let args = Args::parse()?;
    let templates_dir = args.dir.join("templates");
    if !templates_dir.is_dir() {
        anyhow::bail!("No templates folder in {} (pass the loopwind folder: loopwind canvas --dir <path>)", args.dir.display());
    }
    let store_path = args.dir.join("loopwind-canvas.json");
    let saved = store::load(&store_path);

    let mut terminal = ratatui::init();
    let probe = kitty::probe();
    if !probe.kitty {
        ratatui::restore();
        anyhow::bail!("loopwind canvas needs a terminal with the kitty graphics protocol (Kitty, Ghostty, WezTerm, Konsole), outside tmux");
    }
    let cell = probe.cell.unwrap_or((10.0, 20.0));
    let (tx, rx) = mpsc::channel();
    let pool = match Pool::start(args.workers, &args.worker, &args.dist, &args.dir, tx.clone()) {
        Ok(p) => p,
        Err(e) => {
            ratatui::restore();
            return Err(e);
        }
    };

    let fs_tx = tx.clone();
    let mut watcher = notify::recommended_watcher(move |res: notify::Result<notify::Event>| {
        if let Ok(ev) = res {
            if !ev.kind.is_access() {
                let _ = fs_tx.send(Msg::Fs(ev.paths));
            }
        }
    })?;

    // The whole loopwind folder: templates, loopwind.json, loopwind-canvas.json and props files
    // (a folder, since saving replaces a file)
    watcher.watch(&args.dir, RecursiveMode::Recursive)?;

    let mut app = App {
        templates_dir,
        store_path,
        cards: Vec::new(),
        cam: saved.camera,
        selected: None,
        drag: Drag::None,
        playing: None,
        pool,
        area: Rect::default(),
        status: None,
        changed: HashSet::new(),
        changed_at: None,
        quit: false,
        menu: None,
        editor: None,
        zoomed_at: None,
        exporting: Vec::new(),
        dist: args.dist.clone(),
        worker: args.worker.clone(),
        tx: tx.clone(),
        in_reply: false,
        cell,
        ratio: cell.0 / cell.1,
        next_slot: 0,
    };
    app.sync_templates(&saved.cards);

    execute!(std::io::stdout(), EnableMouseCapture, EnableBracketedPaste)?;
    let result = run(&mut terminal, &mut app, rx);
    let mut out = Vec::new();
    kitty::delete_all(&mut out);
    let _ = std::io::Write::write_all(&mut std::io::stdout(), &out);
    let _ = execute!(std::io::stdout(), DisableMouseCapture, DisableBracketedPaste);
    ratatui::restore();
    app.save();
    result
}

fn run(terminal: &mut ratatui::DefaultTerminal, app: &mut App, rx: Receiver<Msg>) -> anyhow::Result<()> {
    while !app.quit {
        app.tick();
        terminal.draw(|f| app.draw(f))?;
        app.place_images()?;
        let wait = if app.playing.is_some() { 4 } else { 25 };
        if event::poll(Duration::from_millis(wait))? {
            // Take every waiting event before drawing again, so drags keep up with the mouse
            loop {
                app.on_event(event::read()?);
                if app.quit || !event::poll(Duration::ZERO)? {
                    break;
                }
            }
        }
        while let Ok(msg) = rx.try_recv() {
            app.on_msg(msg);
        }
    }
    Ok(())
}

impl App {
    fn zoom(&self) -> f64 {
        self.cam.zoom
    }

    fn geo(&self, c: &Card) -> Geo {
        let s = self.zoom();
        let (w, h) = c.size();
        Geo {
            col: self.area.x as i32 + ((c.x - self.cam.x) * s).round() as i32,
            row: self.area.y as i32 + ((c.y - self.cam.y) * s * self.ratio).round() as i32,
            cols: ((w * s).round() as i32).max(1),
            rows: ((h * s * self.ratio).round() as i32).max(1),
        }
    }

    /// Pixel width a card needs: its width on screen, at most the template's own size
    fn need_width(&self, c: &Card, g: &Geo) -> u32 {
        ((g.cols as f64 * self.cell.0).min(c.size().0).round() as u32).max(2)
    }

    /// Pixel width to render a card at: the need rounded up to a step (steps 1.5× apart), so zooming
    /// renders a template again only every few steps, never for each one
    fn render_width(&self, c: &Card, g: &Geo) -> u32 {
        let need = self.need_width(c, g) as f64;
        let mut w = 64.0;
        while w < need {
            w *= 1.5;
        }
        (w.min(c.size().0).round() as u32).max(2)
    }

    /// True while the zoom is still changing: renders wait until it settles
    fn zooming(&self) -> bool {
        self.zoomed_at.is_some_and(|t| t.elapsed() < Duration::from_millis(300))
    }

    fn visible(&self, g: &Geo) -> bool {
        let a = self.area;
        g.col + g.cols > a.x as i32
            && g.col < (a.x + a.width) as i32
            && g.scrub_row() >= a.y as i32
            && g.title_row() < (a.y + a.height) as i32
    }

    fn card(&mut self, name: &str) -> Option<&mut Card> {
        self.cards.iter_mut().find(|c| c.name == name)
    }

    fn flash(&mut self, msg: impl Into<String>) {
        self.flash_for(msg, 3);
    }

    fn flash_for(&mut self, msg: impl Into<String>, secs: u64) {
        self.status = Some((msg.into(), Instant::now() + Duration::from_secs(secs)));
    }

    fn loopwind_dir(&self) -> PathBuf {
        self.templates_dir.parent().unwrap_or(Path::new(".")).to_path_buf()
    }

    // ── props editor ───────────────────────────────────────────────────────────────────────

    fn open_editor(&mut self, name: &str) {
        self.editor = Some(Editor {
            card: name.to_string(),
            fields: Vec::new(),
            given: serde_json::Map::new(),
            values: serde_json::Map::new(),
            invented: HashSet::new(),
            row: 0,
            input: None,
            loaded: false,
            error: None,
            version: 0,
        });
        self.request_props(name);
    }

    fn request_props(&mut self, name: &str) {
        if let Some(c) = self.cards.iter().find(|c| c.name == name) {
            if let Some(ed) = self.editor.as_mut().filter(|e| e.card == name) {
                ed.version = c.version;
            }
            let job = Job { card: name.to_string(), version: c.version, kind: JobKind::Props, props: c.props.clone(), prefetch: false };
            self.pool.push(job, true);
        }
    }

    /// Keep the open editor on the selected card, and its props current when the template or its
    /// props change. Not while a prop is being typed.
    fn sync_editor(&mut self) {
        let Some(ed) = &self.editor else { return };
        if ed.input.is_some() {
            return;
        }
        if let Some(sel) = self.selected.clone().filter(|s| *s != ed.card) {
            self.open_editor(&sel);
            return;
        }
        let card = ed.card.clone();
        if self.cards.iter().find(|c| c.name == card).is_some_and(|c| c.version != ed.version) {
            self.request_props(&card);
        }
    }

    /// The panel on the right of the canvas
    fn editor_rect(&self) -> Rect {
        let a = self.area;
        let w = (a.width / 2).clamp(30, 56).min(a.width);
        Rect { x: a.x + a.width - w, y: a.y + 1, width: w, height: a.height.saturating_sub(1) }
    }

    /// The first panel line shown and how many fit
    fn editor_window(&self, ed: &Editor) -> (usize, usize) {
        let fit = self.editor_rect().height.saturating_sub(5).max(1) as usize;
        let cur = panel_current(ed);
        let at = panel_lines(ed).iter().position(|l| matches!(l, PanelLine::Entry(i, s) if Some((*i, *s)) == cur)).unwrap_or(0);
        // The selected line in view, and the one after it
        ((at + 2).saturating_sub(fit), fit)
    }

    /// Enter on a prop: on/off props toggle, option props go to the next option, others start editing
    fn activate_field(&mut self) {
        let Some(ed) = &mut self.editor else { return };
        let Some((i, spot)) = panel_current(ed) else { return };
        let f = &ed.fields[i];
        if spot != Spot::Value {
            let items = list_items(ed, f).unwrap_or_default();
            ed.input = Some(match spot {
                Spot::Item(k) => show_value(items.get(k)),
                _ => String::new(),
            });
            ed.error = None;
            return;
        }
        match f.kind.as_str() {
            "boolean" => {
                let on = ed.values.get(&f.name).and_then(Value::as_bool).unwrap_or(false);
                let name = f.name.clone();
                self.commit_prop(&name, Some(Value::Bool(!on)));
            }
            "select" if !f.options.is_empty() => self.cycle_option(1),
            _ => {
                let given = if ed.invented.contains(&f.name) { None } else { ed.values.get(&f.name) };
                ed.input = Some(show_value(given));
                ed.error = None;
            }
        }
    }

    fn cycle_option(&mut self, by: i32) {
        let Some(ed) = &self.editor else { return };
        let Some(f) = panel_current(ed).map(|(i, _)| &ed.fields[i]).filter(|f| !f.options.is_empty()) else { return };
        let cur = ed.values.get(&f.name).and_then(Value::as_str).and_then(|v| f.options.iter().position(|o| o == v));
        let n = f.options.len() as i32;
        let next = match cur {
            Some(i) => (i as i32 + by).rem_euclid(n),
            None => 0,
        } as usize;
        let (name, v) = (f.name.clone(), Value::String(f.options[next].clone()));
        self.commit_prop(&name, Some(v));
    }

    /// The typed text as a value of the prop's type
    fn commit_input(&mut self) {
        let Some(ed) = &mut self.editor else { return };
        let Some(text) = ed.input.clone() else { return };
        let Some((i, spot)) = panel_current(ed) else { return };
        let f = &ed.fields[i];
        let name = f.name.clone();
        if spot != Spot::Value {
            let mut items = list_items(ed, f).unwrap_or_default();
            // Numbers stay numbers in a list of numbers
            let numbers = !items.is_empty() && items.iter().all(Value::is_number);
            let item = match text.trim().parse::<f64>() {
                Ok(n) if numbers => serde_json::json!(n),
                _ => Value::String(text.clone()),
            };
            let blank = text.trim().is_empty();
            match spot {
                Spot::Item(k) if blank => {
                    items.remove(k);
                }
                Spot::Item(k) => items[k] = item,
                _ if blank => {
                    ed.input = None;
                    return;
                }
                _ => items.push(item),
            }
            // After adding an item, the next one can be typed straight away
            ed.input = if spot == Spot::Add { Some(String::new()) } else { None };
            if spot == Spot::Add {
                ed.row += 1;
            }
            self.commit_prop(&name, Some(Value::Array(items)));
            return;
        }
        let value = if text.trim().is_empty() && !f.required {
            Ok(None)
        } else {
            match f.kind.as_str() {
                "number" => text.trim().parse::<f64>().map(|n| Some(serde_json::json!(n))).map_err(|_| "Not a number".to_string()),
                "boolean" => match text.trim() {
                    "true" => Ok(Some(Value::Bool(true))),
                    "false" => Ok(Some(Value::Bool(false))),
                    _ => Err("Type true or false".to_string()),
                },
                "list" | "array" | "object" => serde_json::from_str::<Value>(&text).map(Some).map_err(|e| format!("Not JSON: {e}")),
                "any" => Ok(Some(serde_json::from_str::<Value>(&text).unwrap_or(Value::String(text.clone())))),
                _ => Ok(Some(Value::String(text.clone()))),
            }
        };
        match value {
            Ok(v) => {
                ed.input = None;
                self.commit_prop(&name, v);
            }
            Err(e) => ed.error = Some(e),
        }
    }

    /// Save one prop where the template's props live (its props file, or loopwind-canvas.json) and
    /// render again. None removes it.
    fn commit_prop(&mut self, name: &str, value: Option<Value>) {
        let Some(card_name) = self.editor.as_ref().map(|e| e.card.clone()) else { return };
        let dir = self.loopwind_dir();
        let Some(c) = self.cards.iter_mut().find(|c| c.name == card_name) else { return };
        let set = |obj: &mut serde_json::Map<String, Value>| match &value {
            Some(v) => {
                obj.insert(name.to_string(), v.clone());
            }
            None => {
                obj.remove(name);
            }
        };
        let saved = match &c.props {
            Some(Value::String(file)) => {
                let path = dir.join(file);
                let mut v: Value = std::fs::read_to_string(&path).ok().and_then(|s| serde_json::from_str(&s).ok()).unwrap_or(Value::Object(Default::default()));
                if let Some(obj) = v.as_object_mut() {
                    set(obj);
                }
                write_json(&path, &v).map_err(|e| format!("Could not write {file}: {e}"))
            }
            other => {
                let mut obj = other.as_ref().and_then(Value::as_object).cloned().unwrap_or_default();
                set(&mut obj);
                c.props = Some(Value::Object(obj));
                Ok(())
            }
        };
        c.version += 1;
        c.cache.clear();
        c.prefetched.clear();
        c.error = None;
        if let Some(ed) = &mut self.editor {
            set(&mut ed.given);
            match &value {
                Some(v) => {
                    ed.values.insert(name.to_string(), v.clone());
                }
                None => {
                    ed.values.remove(name);
                }
            }
            ed.invented.remove(name);
            if let Err(e) = &saved {
                ed.error = Some(e.clone());
            }
        }
        self.save();
        if value.is_none() {
            self.request_props(&card_name); // a removed required prop shows its example again
        }
    }

    /// Mouse on the panel: pick the prop clicked and start editing it
    fn editor_click(&mut self, row: u16) {
        let Some(ed) = &self.editor else { return };
        let r = self.editor_rect();
        let (first, fit) = self.editor_window(ed);
        let top = r.y + 3;
        if row < top {
            return;
        }
        let n = first + (row - top) as usize;
        if n >= first + fit {
            return;
        }
        let target = match panel_lines(ed).get(n) {
            Some(PanelLine::Entry(i, s)) => (*i, *s),
            Some(PanelLine::Name(i)) => match panel_entries(ed).into_iter().find(|e| e.0 == *i) {
                Some(e) => e,
                None => return,
            },
            _ => return,
        };
        let Some(k) = panel_entries(ed).iter().position(|e| *e == target) else { return };
        if let Some(ed) = &mut self.editor {
            if ed.input.is_some() && ed.row == k {
                return;
            }
            ed.row = k;
            ed.input = None;
        }
        self.activate_field();
    }

    /// Keys for the panel. False: not the panel's, the canvas takes it.
    fn editor_key(&mut self, code: KeyCode, mods: KeyModifiers) -> bool {
        let Some(ed) = &mut self.editor else { return false };
        if let Some(input) = &mut ed.input {
            match code {
                KeyCode::Esc => {
                    ed.input = None;
                    ed.error = None;
                }
                KeyCode::Enter => self.commit_input(),
                KeyCode::Backspace => {
                    input.pop();
                }
                KeyCode::Char(c) if !mods.contains(KeyModifiers::CONTROL) => input.push(c),
                _ => {}
            }
            return true;
        }
        let n = panel_entries(ed).len().max(1);
        let cur = panel_current(ed);
        match code {
            // Shift+↑/↓ moves a list item
            KeyCode::Up | KeyCode::Down if mods.contains(KeyModifiers::SHIFT) => {
                if let Some((i, Spot::Item(k))) = cur {
                    let up = code == KeyCode::Up;
                    let mut items = list_items(ed, &ed.fields[i]).unwrap_or_default();
                    let to = if up { k.checked_sub(1) } else { Some(k + 1).filter(|t| *t < items.len()) };
                    if let Some(to) = to {
                        items.swap(k, to);
                        ed.row = if up { ed.row - 1 } else { ed.row + 1 };
                        let name = ed.fields[i].name.clone();
                        self.commit_prop(&name, Some(Value::Array(items)));
                    }
                }
            }
            KeyCode::Up => ed.row = (ed.row + n - 1) % n,
            KeyCode::Down => ed.row = (ed.row + 1) % n,
            // Delete or Backspace removes a list item
            KeyCode::Delete | KeyCode::Backspace => {
                let Some((i, Spot::Item(k))) = cur else { return true };
                let mut items = list_items(ed, &ed.fields[i]).unwrap_or_default();
                items.remove(k);
                let name = ed.fields[i].name.clone();
                self.commit_prop(&name, Some(Value::Array(items)));
            }
            KeyCode::Enter => self.activate_field(),
            KeyCode::Left => self.cycle_option(-1),
            KeyCode::Right => self.cycle_option(1),
            KeyCode::Esc | KeyCode::Char('e') => self.editor = None,
            _ => return false,
        }
        true
    }

    // ── export ─────────────────────────────────────────────────────────────────────────────

    /// Render a template like `loopwind render` (it is that), in the background: the video or
    /// image, or with `at` one video frame as a PNG, into <loopwind>/out/. It renders what the canvas
    /// shows: the template's props, with example values for required ones not set.
    fn export(&mut self, name: &str, at: Option<String>) {
        let Some(c) = self.cards.iter().find(|c| c.name == name) else { return };
        let dir = self.loopwind_dir();
        let project = dir.parent().unwrap_or(Path::new(".")).to_path_buf();
        let file = match &at {
            Some(t) => format!("{name}-{t}.png"),
            None => format!("{name}.{}", if c.video().is_some() { "mp4" } else { "png" }),
        };
        let out = dir.join("out").join(file);
        let mut args: Vec<String> = vec![self.dist.join("cli.js").to_string_lossy().into(), "render".into(), name.into()];
        let props_file = std::env::temp_dir().join(format!("loopwind-canvas-{name}-{}.json", std::process::id()));
        args.push(props_file.to_string_lossy().into());
        args.extend(["--out".into(), out.to_string_lossy().into()]);
        if let Some(t) = &at {
            args.extend(["--at".into(), t.clone()]);
        }
        let props = c.props.clone().unwrap_or(Value::Object(Default::default()));
        let (worker, dist) = (self.worker.clone(), self.dist.clone());
        self.exporting.push(name.to_string());
        let (tx, name) = (self.tx.clone(), name.to_string());
        std::thread::spawn(move || {
            // The props as the preview renders them, from a worker
            let values = props_with_examples(&worker, &dist, &dir, &name, &props).and_then(|v| {
                std::fs::write(&props_file, v.to_string()).map_err(|e| e.to_string())
            });
            if let Err(e) = values {
                let _ = tx.send(Msg::Exported(name, Err(e)));
                return;
            }
            let r = std::process::Command::new("node")
                .args(&args)
                .current_dir(&project)
                .env("LOOPWIND_DIR", &dir)
                .stdin(std::process::Stdio::null())
                .output();
            let res = match r {
                Ok(o) if o.status.success() => Ok(out),
                Ok(o) => Err(last_line(&[o.stdout, o.stderr].concat())),
                Err(e) => Err(e.to_string()),
            };
            let _ = std::fs::remove_file(&props_file);
            let _ = tx.send(Msg::Exported(name, res));
        });
    }

    fn open_zoom_menu(&mut self) {
        let r = self.zoom_rect();
        let items = vec![
            MenuItem::ZoomIn,
            MenuItem::ZoomOut,
            MenuItem::ZoomFit,
            MenuItem::ZoomSelection,
            MenuItem::Zoom(50),
            MenuItem::Zoom(100),
            MenuItem::Zoom(200),
        ];
        self.menu = Some(Menu { card: String::new(), col: r.x + r.width, row: r.y + 1, items, hover: 0 });
    }

    /// Zoom to a percent (100: template pixels 1:1)
    fn zoom_to_percent(&mut self, p: f64) {
        let target = p / 100.0 / self.cell.0;
        self.zoom_at(target / self.zoom(), None);
    }

    /// Match the cards to the templates on disk: add new ones in a free slot, drop deleted ones
    fn sync_templates(&mut self, saved: &[CardPos]) {
        let mut names: Vec<String> = std::fs::read_dir(&self.templates_dir)
            .map(|rd| {
                rd.flatten().filter(|e| e.path().join("template.tsx").is_file()).filter_map(|e| e.file_name().into_string().ok()).collect()
            })
            .unwrap_or_default();
        names.sort();
        let present: HashSet<&String> = names.iter().collect();
        self.cards.retain(|c| present.contains(&c.name));
        for p in saved {
            if present.contains(&p.name) && !self.cards.iter().any(|c| c.name == p.name) {
                self.cards.push(Card::new(p.name.clone(), p.x, p.y, p.frame, p.props.clone()));
            }
        }
        let mut slot = 0usize;
        for name in names {
            if self.cards.iter().any(|c| c.name == name) {
                continue;
            }
            let (x, y) = loop {
                let (x, y) = ((slot % SLOT_COLS) as f64 * SLOT_W, (slot / SLOT_COLS) as f64 * SLOT_H);
                slot += 1;
                let taken = self.cards.iter().any(|c| {
                    let (w, h) = c.size();
                    c.x < x + SLOT_W && c.x + w > x && c.y < y + SLOT_H && c.y + h > y
                });
                if !taken {
                    break (x, y);
                }
            };
            self.cards.push(Card::new(name, x, y, None, None));
        }
        for c in &mut self.cards {
            if c.slot == 0 {
                self.next_slot += 1;
                c.slot = self.next_slot;
            }
        }
        if let Some(sel) = &self.selected {
            if !self.cards.iter().any(|c| &c.name == sel) {
                self.selected = None;
            }
        }
    }

    fn save(&mut self) {
        let store = Store {
            camera: self.cam,
            cards: self
                .cards
                .iter()
                .map(|c| CardPos { name: c.name.clone(), x: c.x.round(), y: c.y.round(), frame: c.frame, props: c.props.clone() })
                .collect(),
        };
        if let Err(e) = store::save(&self.store_path, &store) {
            self.flash(format!("Could not save {}: {e}", self.store_path.display()));
        }
    }

    // ── each loop: playback, file changes, render requests ────────────────────────────────────

    fn tick(&mut self) {
        self.play();
        self.sync_editor();

        if self.changed_at.is_some_and(|t| t.elapsed() > Duration::from_millis(120)) {
            self.changed_at = None;
            self.apply_changes();
        }

        if self.status.as_ref().is_some_and(|(_, until)| Instant::now() > *until) {
            self.status = None;
        }

        let mut visible = HashSet::new();
        let mut jobs = Vec::new();
        for c in &self.cards {
            let g = self.geo(c);
            if !self.visible(&g) {
                continue;
            }
            visible.insert(c.name.clone());
            let urgent = self.selected.as_deref() == Some(&c.name);
            if c.meta_asked != Some(c.version) {
                jobs.push((
                    c.name.clone(),
                    Job { card: c.name.clone(), version: c.version, kind: JobKind::Meta, props: None, prefetch: false },
                    urgent,
                ));
            }
            if c.meta.is_some() {
                let key = (c.current_frame(), self.render_width(c, &g), c.version);
                let has_frame = c.cache.keys().any(|(f, _)| *f == key.0);
                // While zooming, only frames with no image at all are rendered
                let wanted = if self.zooming() { !has_frame } else { sharp_image(c, key.0, self.need_width(c, &g)).is_none() };
                if c.asked != Some(key) && wanted {
                    jobs.push((
                        c.name.clone(),
                        Job {
                            card: c.name.clone(),
                            version: c.version,
                            kind: JobKind::Frame { frame: key.0, width: key.1 },
                            props: c.props.clone(),
                            prefetch: false,
                        },
                        urgent,
                    ));
                }
            }
        }
        // Cards that scrolled away give up their waiting jobs and ask again when back
        self.pool.retain(|j| visible.contains(&j.card) || j.kind == JobKind::Props);
        for c in &mut self.cards {
            if !visible.contains(&c.name) {
                c.asked = None;
                c.prefetched.clear();
                if c.meta.is_none() {
                    c.meta_asked = None;
                }
            }
        }
        for (name, job, urgent) in jobs {
            let kind = job.kind;
            let version = job.version;
            self.pool.push(job, urgent);
            if let Some(c) = self.card(&name) {
                match kind {
                    JobKind::Meta => c.meta_asked = Some(version),
                    JobKind::Frame { frame, width } => c.asked = Some((frame, width, version)),
                    JobKind::Props => {}
                }
            }
        }
    }

    /// Playback runs on a clock at the video's fps, like a video player: it shows the frame for the
    /// time, and when that frame isn't rendered yet it holds the last one it has and restarts the
    /// clock from there (buffering) instead of skipping. The next second of frames is rendered ahead
    /// across all workers, and every frame stays cached, so later loops play straight from memory.
    fn play(&mut self) {
        let Some(p) = &self.playing else { return };
        let (name, started, from, buffering) = (p.name.clone(), p.started, p.from, p.buffering);
        let Some(i) = self.cards.iter().position(|c| c.name == name) else {
            return;
        };
        let g = self.geo(&self.cards[i]);
        let width = self.render_width(&self.cards[i], &g);
        let need = self.need_width(&self.cards[i], &g);
        let c = &mut self.cards[i];
        let Some(m) = c.video().cloned() else { return };
        let cur = c.current_frame();
        let ahead = ((started.elapsed().as_secs_f64() * m.fps) as usize + from).saturating_sub(cur);
        // The latest rendered frame between now and where the clock is
        let ready = (1..=ahead.min(m.frames)).rev().map(|k| (cur + k) % m.frames).find(|f| sharp_image(c, *f, need).is_some());
        let mut restart = None;
        if let Some(f) = ready {
            c.frame = Some(f);
            if f != (from + (started.elapsed().as_secs_f64() * m.fps) as usize) % m.frames {
                restart = Some(f); // caught up only partly: continue from the frame we have
            } else if f < cur {
                restart = Some(f); // looped
            }
        } else if ahead > 0 {
            restart = Some(cur); // buffering
        }
        // Waiting too long: a frame we asked for got lost somewhere, so ask for the window again
        let waiting = ready.is_none() && ahead > 0;
        let buffering = match (waiting, buffering) {
            (false, _) => None,
            (true, None) => Some(Instant::now()),
            (true, Some(t)) if t.elapsed() > Duration::from_millis(600) => {
                c.prefetched.clear();
                Some(Instant::now())
            }
            (true, b) => b,
        };
        let version = c.version;
        let mut jobs = Vec::new();
        for k in 0..(m.fps.round() as usize).clamp(8, 90).min(m.frames) {
            let f = (c.current_frame() + k) % m.frames;
            if sharp_image(c, f, need).is_none() && c.prefetched.insert((f, width, version)) {
                jobs.push(Job {
                    card: name.clone(),
                    version,
                    kind: JobKind::Frame { frame: f, width },
                    props: c.props.clone(),
                    prefetch: true,
                });
            }
        }
        for j in jobs {
            self.pool.push(j, false);
        }
        if let Some(p) = &mut self.playing {
            p.buffering = buffering;
            if let Some(f) = restart {
                p.from = f;
                p.started = Instant::now();
            }
        }
    }

    fn apply_changes(&mut self) {
        let changed: Vec<String> = self.changed.drain().collect();
        self.pool.reload();
        self.sync_templates(&[]);
        let all = changed.iter().any(|n| !self.cards.iter().any(|c| &c.name == n));
        let mut updated = Vec::new();
        for c in &mut self.cards {
            if all || changed.contains(&c.name) {
                c.version += 1;
                c.cache.clear();
                c.prefetched.clear();
                c.error = None;
                updated.push(c.name.clone());
            }
        }
        match updated.len() {
            0 => {}
            1 => self.flash(format!("↻ {} changed, re-rendering", updated[0])),
            n => self.flash(format!("↻ {n} templates re-rendering")),
        }
    }

    /// Someone edited loopwind-canvas.json: re-render the templates whose props changed there.
    /// (Our own saves write the props we already have, so they change nothing.)
    fn reload_props(&mut self) {
        let saved = store::load(&self.store_path);
        let mut updated = Vec::new();
        for p in saved.cards {
            if let Some(c) = self.cards.iter_mut().find(|c| c.name == p.name) {
                if c.props != p.props {
                    c.props = p.props;
                    c.version += 1;
                    c.cache.clear();
                    c.prefetched.clear();
                    c.error = None;
                    updated.push(c.name.clone());
                }
            }
        }
        match updated.len() {
            0 => {}
            1 => self.flash(format!("↻ {} props changed, re-rendering", updated[0])),
            n => self.flash(format!("↻ props of {n} templates changed")),
        }
    }

    fn on_msg(&mut self, msg: Msg) {
        match msg {
            Msg::Fs(paths) => {
                for p in paths {
                    let Ok(rel) = p.strip_prefix(&self.templates_dir) else {
                        match p.file_name().and_then(|n| n.to_str()) {
                            Some("loopwind.json") => {
                                self.changed.insert(String::new()); // config: everything
                            }
                            Some("loopwind-canvas.json") => self.reload_props(),
                            // A props file a card renders with ("props": "props/x.json")
                            _ => {
                                let dir = self.templates_dir.parent().unwrap_or(Path::new("")).to_path_buf();
                                for c in &self.cards {
                                    if let Some(file) = c.props.as_ref().and_then(|v| v.as_str()) {
                                        if dir.join(file) == p {
                                            self.changed.insert(c.name.clone());
                                        }
                                    }
                                }
                            }
                        }
                        continue;
                    };
                    if let Some(first) = rel.components().next() {
                        let name = first.as_os_str().to_string_lossy().to_string();
                        if name.starts_with('.') {
                            continue;
                        }
                        self.changed.insert(name);
                    }
                }
                self.changed_at = Some(Instant::now());
            }
            Msg::Exported(name, res) => {
                self.exporting.retain(|n| n != &name);
                let project = self.loopwind_dir().parent().map(Path::to_path_buf).unwrap_or_default();
                match res {
                    Ok(path) => {
                        let shown = path.strip_prefix(&project).unwrap_or(&path).display().to_string();
                        self.flash_for(format!("Exported {shown}"), 8);
                    }
                    Err(e) => self.flash_for(format!("Export of {name} failed: {e}"), 10),
                }
            }
            Msg::Reply(Reply::Props(job, res)) => {
                let Some(ed) = self.editor.as_mut().filter(|e| e.card == job.card && e.version == job.version) else { return };
                match res {
                    Ok(v) => {
                        ed.fields = v["fields"]
                            .as_array()
                            .map(|a| {
                                a.iter()
                                    .map(|f| Field {
                                        name: f["name"].as_str().unwrap_or("").to_string(),
                                        kind: f["type"].as_str().unwrap_or("string").to_string(),
                                        required: f["required"].as_bool().unwrap_or(false),
                                        options: f["options"].as_array().map(|o| o.iter().filter_map(|x| x.as_str().map(String::from)).collect()).unwrap_or_default(),
                                    })
                                    .collect()
                            })
                            .unwrap_or_default();
                        ed.given = v["given"].as_object().cloned().unwrap_or_default();
                        ed.values = v["values"].as_object().cloned().unwrap_or_default();
                        ed.invented = v["invented"].as_array().map(|a| a.iter().filter_map(|x| x.as_str().map(String::from)).collect()).unwrap_or_default();
                        ed.row = ed.row.min(panel_entries(ed).len().saturating_sub(1));
                        ed.loaded = true;
                    }
                    Err(e) => {
                        ed.error = Some(e);
                        ed.loaded = true;
                    }
                }
            }
            Msg::Reply(Reply::Meta(job, res)) => {
                let Some(c) = self.card(&job.card).filter(|c| c.version == job.version) else {
                    return;
                };
                match res {
                    Ok(m) => {
                        let resized = c.meta.as_ref().map(|o| (o.width, o.height, o.frames)) != Some((m.width, m.height, m.frames));
                        if resized {
                            c.cache.clear();
                            c.prefetched.clear();
                            c.asked = None;
                        }
                        c.meta = Some(m);
                        c.error = None;
                    }
                    Err(e) => c.error = Some(e),
                }
            }
            Msg::Reply(Reply::Frame(job, res)) => {
                let JobKind::Frame { frame, width } = job.kind else {
                    return;
                };
                let Some(c) = self.card(&job.card).filter(|c| c.version == job.version) else {
                    return;
                };
                match res {
                    Ok(img) => {
                        // Too many: keep the frames at this size, drop other sizes (zooming leaves them)
                        if c.cache.len() > c.video().map_or(0, |m| m.frames) + 120 {
                            c.cache.retain(|k, _| k.1 == width);
                            c.prefetched.retain(|k| k.1 == width);
                        }
                        let want = c.current_frame();
                        let closer = c.shown.as_ref().map_or(true, |(f, _)| frame.abs_diff(want) <= f.abs_diff(want));
                        if closer {
                            c.shown = Some((frame, img.clone()));
                        }
                        c.cache.insert((frame, width), img);
                        c.error = None;
                    }
                    Err(e) => c.error = Some(e),
                }
            }
        }
    }

    // ── input ───────────────────────────────────────────────────────────────────────────────

    fn on_event(&mut self, ev: Event) {
        match ev {
            // Kitty graphics replies (ESC _ G … ESC \) read as Alt+_ … Alt+\ with the reply's text
            // between them as keys; its "," would step the video and stop playback
            Event::Key(k) if k.modifiers.contains(KeyModifiers::ALT) && k.code == KeyCode::Char('_') => self.in_reply = true,
            Event::Key(k) if self.in_reply => {
                if k.modifiers.contains(KeyModifiers::ALT) && k.code == KeyCode::Char('\\') {
                    self.in_reply = false;
                }
            }
            Event::Key(k) if k.kind != KeyEventKind::Release => self.on_key(k.code, k.modifiers),
            Event::Mouse(m) => self.on_mouse(m),
            Event::Paste(text) => {
                if let Some(input) = self.editor.as_mut().and_then(|e| e.input.as_mut()) {
                    input.push_str(&text);
                }
            }
            Event::Resize(..) => {
                for c in &mut self.cards {
                    c.placed = None;
                }
                let mut out = Vec::new();
                kitty::delete_all(&mut out);
                let _ = std::io::Write::write_all(&mut std::io::stdout(), &out);
            }
            _ => {}
        }
    }

    fn on_key(&mut self, code: KeyCode, mods: KeyModifiers) {
        if let Some(menu) = &mut self.menu {
            let n = menu.items.len();
            match code {
                KeyCode::Up => menu.hover = (menu.hover + n - 1) % n,
                KeyCode::Down | KeyCode::Tab => menu.hover = (menu.hover + 1) % n,
                KeyCode::Enter => {
                    let i = menu.hover;
                    self.run_menu_item(i);
                }
                _ => self.menu = None,
            }
            return;
        }
        if self.editor_key(code, mods) {
            return;
        }
        let pan = 8.0;
        match code {
            KeyCode::Char('q') => self.quit = true,
            KeyCode::Char('c') if mods.contains(KeyModifiers::CONTROL) => self.quit = true,
            KeyCode::Esc => {
                if self.selected.take().is_none() {
                    self.quit = true;
                }
                self.playing = None;
            }
            KeyCode::Left => self.cam.x -= pan / self.zoom(),
            KeyCode::Right => self.cam.x += pan / self.zoom(),
            KeyCode::Up => self.cam.y -= pan / self.zoom(),
            KeyCode::Down => self.cam.y += pan / self.zoom(),
            KeyCode::Char('+') | KeyCode::Char('=') => self.zoom_at(1.25, None),
            KeyCode::Char('-') | KeyCode::Char('_') => self.zoom_at(0.8, None),
            KeyCode::Char('0') => self.overview(),
            KeyCode::Char('e') => {
                if let Some(name) = self.selected.clone() {
                    self.open_editor(&name);
                }
            }
            KeyCode::Char('1') => self.zoom_to_percent(100.0),
            KeyCode::Char('f') => self.focus_selected(),
            KeyCode::Tab | KeyCode::BackTab => self.cycle_selection(code == KeyCode::BackTab),
            KeyCode::Char(' ') => self.toggle_play(),
            KeyCode::Char(',') => self.step(-1),
            KeyCode::Char('.') => self.step(1),
            KeyCode::Char('<') => self.step(-10),
            KeyCode::Char('>') => self.step(10),
            KeyCode::Home => self.seek_selected(0),
            KeyCode::End => self.seek_selected(usize::MAX),
            KeyCode::Char('r') => {
                self.changed.insert(String::new());
                self.changed_at = Some(Instant::now());
            }
            _ => {}
        }
    }

    /// Zoom as design tools show it: 100% is a template at its own pixel size on screen
    fn zoom_percent(&self) -> f64 {
        self.zoom() * self.cell.0 * 100.0
    }

    fn zoom_label(&self) -> String {
        format!(" {:.0}% ", self.zoom_percent())
    }

    /// The zoom label, top right of the canvas
    fn zoom_rect(&self) -> Rect {
        let a = self.area;
        let w = (self.zoom_label().chars().count() as u16).min(a.width);
        Rect { x: a.x + a.width - w, y: a.y, width: w, height: 1.min(a.height) }
    }

    /// The topmost card at a cell (its title, image or scrub bar)
    fn hit(&self, col: u16, row: u16) -> Option<usize> {
        self.cards.iter().rposition(|c| {
            let g = self.geo(c);
            let bottom = if c.video().is_some() { g.scrub_row() } else { g.scrub_row() - 1 };
            g.contains_col(col as i32) && (row as i32) >= g.title_row() && (row as i32) <= bottom
        })
    }

    /// Where the menu sits: at the click, moved in so it fits on the canvas
    fn menu_rect(&self, m: &Menu) -> Rect {
        let a = self.area;
        let w = m.items.iter().map(|i| (i.label().chars().count() + i.shortcut().len() + 3) as u16).max().unwrap_or(0) + 4;
        let h = m.items.len() as u16 + 2;
        let x = m.col.min((a.x + a.width).saturating_sub(w)).max(a.x);
        let y = m.row.min((a.y + a.height).saturating_sub(h)).max(a.y);
        Rect { x, y, width: w.min(a.width), height: h.min(a.height) }
    }

    /// The menu item at a cell
    fn menu_item_at(&self, col: u16, row: u16) -> Option<usize> {
        let m = self.menu.as_ref()?;
        let r = self.menu_rect(m);
        (col > r.x && col + 1 < r.x + r.width && row > r.y && row + 1 < r.y + r.height).then(|| (row - r.y - 1) as usize)
    }

    fn open_menu(&mut self, col: u16, row: u16) {
        self.menu = None;
        let Some(i) = self.hit(col, row) else { return };
        let card = self.cards.remove(i);
        let name = card.name.clone();
        let video = card.video().is_some();
        let mut items = vec![MenuItem::EditProps, MenuItem::Export];
        if video {
            items.push(MenuItem::ExportFrame);
        }
        items.push(MenuItem::CopyPath);
        if video {
            items.push(MenuItem::CopyTime);
        }
        self.cards.push(card);
        self.selected = Some(name.clone());
        self.menu = Some(Menu { card: name, col, row, items, hover: 0 });
    }

    fn run_menu_item(&mut self, index: usize) {
        let Some(menu) = self.menu.take() else { return };
        let Some(&item) = menu.items.get(index) else { return };
        let card = self.cards.iter().find(|c| c.name == menu.card);
        let time = card.and_then(|c| c.video().map(|m| fmt_time(c.current_frame(), m.fps)));
        let text = match item {
            MenuItem::EditProps => return self.open_editor(&menu.card),
            MenuItem::Export => return self.export(&menu.card, None),
            MenuItem::ExportFrame => return self.export(&menu.card, time),
            MenuItem::ZoomIn => return self.zoom_at(1.25, None),
            MenuItem::ZoomOut => return self.zoom_at(0.8, None),
            MenuItem::ZoomFit => return self.overview(),
            MenuItem::ZoomSelection => return self.focus_selected(),
            MenuItem::Zoom(p) => return self.zoom_to_percent(p as f64),
            MenuItem::CopyPath => match card {
                Some(c) => self.templates_dir.join(&c.name).join("template.tsx").to_string_lossy().to_string(),
                None => return,
            },
            MenuItem::CopyTime => match time {
                Some(t) => t,
                None => return,
            },
        };
        match copy(&text) {
            Ok(()) => self.flash(format!("Copied {text}")),
            Err(e) => self.flash(format!("Could not copy: {e}")),
        }
    }

    fn on_mouse(&mut self, m: MouseEvent) {
        let (col, row) = (m.column, m.row);
        if self.menu.is_some() {
            match m.kind {
                MouseEventKind::Moved => {
                    if let (Some(i), Some(menu)) = (self.menu_item_at(col, row), self.menu.as_mut()) {
                        menu.hover = i;
                    }
                    return;
                }
                MouseEventKind::Down(MouseButton::Left) => {
                    match self.menu_item_at(col, row) {
                        Some(i) => self.run_menu_item(i),
                        None => self.menu = None,
                    }
                    return;
                }
                MouseEventKind::Down(MouseButton::Right) => {}
                _ => return,
            }
        }
        let inside = |r: Rect| col >= r.x && col < r.x + r.width && row >= r.y && row < r.y + r.height;
        if matches!(m.kind, MouseEventKind::Down(MouseButton::Left)) && inside(self.zoom_rect()) {
            return self.open_zoom_menu();
        }
        if self.editor.is_some() && inside(self.editor_rect()) {
            if matches!(m.kind, MouseEventKind::Down(MouseButton::Left)) {
                self.editor_click(row);
            }
            return;
        }
        match m.kind {
            MouseEventKind::Down(MouseButton::Right) => self.open_menu(col, row),
            MouseEventKind::Down(MouseButton::Left) => {
                self.drag = Drag::Pan { col, row };
                let Some(i) = self.hit(col, row) else {
                    self.selected = None;
                    return;
                };
                // Bring to front
                let card = self.cards.remove(i);
                let g = self.geo(&card);
                let name = card.name.clone();
                let is_video = card.video().is_some();
                self.cards.push(card);
                self.selected = Some(name.clone());
                if is_video && row as i32 == g.scrub_row() {
                    self.drag = Drag::Scrub { name: name.clone() };
                    self.scrub_to(&name, col);
                } else {
                    self.drag = Drag::Card { name, col, row, moved: false };
                }
            }
            MouseEventKind::Drag(MouseButton::Left) => match &mut self.drag {
                Drag::Pan { col: c0, row: r0 } => {
                    let (dx, dy) = (col as f64 - *c0 as f64, row as f64 - *r0 as f64);
                    (*c0, *r0) = (col, row);
                    self.cam.x -= dx / self.cam.zoom;
                    self.cam.y -= dy / self.ratio / self.cam.zoom;
                }
                Drag::Card { name, col: c0, row: r0, moved } => {
                    let (dx, dy) = (col as f64 - *c0 as f64, row as f64 - *r0 as f64);
                    if dx == 0.0 && dy == 0.0 {
                        return;
                    }
                    (*c0, *r0) = (col, row);
                    *moved = true;
                    let (s, r, name) = (self.cam.zoom, self.ratio, name.clone());
                    if let Some(c) = self.card(&name) {
                        c.x += dx / s;
                        c.y += dy / r / s;
                    }
                }
                Drag::Scrub { name } => {
                    let name = name.clone();
                    self.scrub_to(&name, col);
                }
                Drag::None => {}
            },
            MouseEventKind::Up(_) => {
                let save = matches!(self.drag, Drag::Card { moved: true, .. } | Drag::Scrub { .. });
                self.drag = Drag::None;
                if save {
                    self.save();
                }
            }
            // Scrolling (trackpad or wheel) pans; Ctrl+scroll zooms around the pointer; Shift turns a
            // wheel sideways. Over the props panel it moves between props.
            MouseEventKind::ScrollUp | MouseEventKind::ScrollDown | MouseEventKind::ScrollLeft | MouseEventKind::ScrollRight => {
                let (up, down) = (m.kind == MouseEventKind::ScrollUp, m.kind == MouseEventKind::ScrollDown);
                if self.editor.is_some() && self.editor_rect().contains(ratatui::layout::Position { x: col, y: row }) {
                    if let Some(ed) = &mut self.editor {
                        let n = panel_entries(ed).len().max(1);
                        if up && ed.input.is_none() {
                            ed.row = ed.row.saturating_sub(1);
                        } else if down && ed.input.is_none() {
                            ed.row = (ed.row + 1).min(n - 1);
                        }
                    }
                } else if m.modifiers.contains(KeyModifiers::CONTROL) {
                    if up {
                        self.zoom_at(1.12, Some((col, row)));
                    } else if down {
                        self.zoom_at(1.0 / 1.12, Some((col, row)));
                    }
                } else {
                    let sideways = m.modifiers.contains(KeyModifiers::SHIFT);
                    let (dx, dy) = match m.kind {
                        MouseEventKind::ScrollUp if sideways => (-SCROLL_COLS, 0.0),
                        MouseEventKind::ScrollDown if sideways => (SCROLL_COLS, 0.0),
                        MouseEventKind::ScrollUp => (0.0, -SCROLL_ROWS),
                        MouseEventKind::ScrollDown => (0.0, SCROLL_ROWS),
                        MouseEventKind::ScrollLeft => (-SCROLL_COLS, 0.0),
                        _ => (SCROLL_COLS, 0.0),
                    };
                    self.cam.x += dx / self.cam.zoom;
                    self.cam.y += dy / self.ratio / self.cam.zoom;
                }
            }
            _ => {}
        }
    }

    /// Zoom by `factor`, keeping the canvas point under (col, row) still (default: the middle)
    fn zoom_at(&mut self, factor: f64, at: Option<(u16, u16)>) {
        self.zoomed_at = Some(Instant::now());
        let a = self.area;
        let (col, row) = at.unwrap_or((a.x + a.width / 2, a.y + a.height / 2));
        let (mx, my) = ((col - a.x.min(col)) as f64, (row - a.y.min(row)) as f64);
        let s = self.cam.zoom;
        let (wx, wy) = (self.cam.x + mx / s, self.cam.y + my / self.ratio / s);
        let ns = (s * factor).clamp(MIN_ZOOM, MAX_ZOOM);
        self.cam = Camera { x: wx - mx / ns, y: wy - my / self.ratio / ns, zoom: ns };
    }

    /// Fit the world rect (x, y, w, h) on screen with a margin
    fn fit(&mut self, x: f64, y: f64, w: f64, h: f64, fill: f64) {
        let a = self.area;
        let (cols, rows) = (a.width.max(10) as f64, (a.height.max(4) as f64 - 2.0).max(2.0));
        let s = ((cols * fill) / w).min((rows / self.ratio * fill) / h).clamp(MIN_ZOOM, MAX_ZOOM);
        self.cam = Camera { x: x + w / 2.0 - cols / 2.0 / s, y: y + h / 2.0 - rows / 2.0 / self.ratio / s, zoom: s };
    }

    fn overview(&mut self) {
        if self.cards.is_empty() {
            self.cam = Camera { zoom: DEFAULT_ZOOM, ..Camera::default() };
            return;
        }
        let (mut x0, mut y0, mut x1, mut y1) = (f64::MAX, f64::MAX, f64::MIN, f64::MIN);
        for c in &self.cards {
            let (w, h) = c.size();
            (x0, y0, x1, y1) = (x0.min(c.x), y0.min(c.y), x1.max(c.x + w), y1.max(c.y + h));
        }
        self.fit(x0, y0, x1 - x0, y1 - y0, 0.95);
    }

    fn focus_selected(&mut self) {
        let Some(name) = self.selected.clone() else {
            return;
        };
        if let Some(c) = self.cards.iter().find(|c| c.name == name) {
            let (w, h) = c.size();
            let (x, y) = (c.x, c.y);
            self.fit(x, y, w, h, 0.85);
        }
    }

    fn cycle_selection(&mut self, back: bool) {
        let mut vis: Vec<(i32, i32, String)> = self
            .cards
            .iter()
            .filter_map(|c| {
                let g = self.geo(c);
                self.visible(&g).then(|| (g.row, g.col, c.name.clone()))
            })
            .collect();
        if vis.is_empty() {
            return;
        }
        vis.sort();
        let i = self.selected.as_ref().and_then(|s| vis.iter().position(|v| &v.2 == s));
        let n = vis.len();
        let next = match (i, back) {
            (None, _) => 0,
            (Some(i), false) => (i + 1) % n,
            (Some(i), true) => (i + n - 1) % n,
        };
        self.selected = Some(vis[next].2.clone());
    }

    fn selected_video(&mut self) -> Option<&mut Card> {
        let name = self.selected.clone()?;
        self.card(&name).filter(|c| c.video().is_some())
    }

    fn toggle_play(&mut self) {
        if self.playing.take().is_some() {
            self.save();
            return;
        }
        let Some(c) = self.selected_video() else {
            self.flash("Select a video template to play it");
            return;
        };
        let (name, from) = (c.name.clone(), c.current_frame());
        self.playing = Some(Playing { name, started: Instant::now(), from, buffering: None });
    }

    fn step(&mut self, by: i64) {
        self.playing = None;
        if let Some(c) = self.selected_video() {
            let frames = c.video().unwrap().frames as i64;
            let f = (c.current_frame() as i64 + by).rem_euclid(frames);
            c.frame = Some(f as usize);
        }
    }

    fn seek_selected(&mut self, frame: usize) {
        self.playing = None;
        if let Some(c) = self.selected_video() {
            let last = c.video().unwrap().frames - 1;
            c.frame = Some(frame.min(last));
        }
    }

    fn scrub_to(&mut self, name: &str, col: u16) {
        self.playing = None;
        let Some(c) = self.cards.iter().find(|c| c.name == name) else {
            return;
        };
        let g = self.geo(c);
        let Some(m) = c.video() else { return };
        let t = ((col as i32 - g.col) as f64 / (g.cols - 1).max(1) as f64).clamp(0.0, 1.0);
        let f = (t * (m.frames - 1) as f64).round() as usize;
        if let Some(c) = self.card(name) {
            c.frame = Some(f);
        }
    }

    // ── drawing ─────────────────────────────────────────────────────────────────────────────

    /// Kitty: send new frames and move placements to where the cards are now. Each card's image is
    /// placed over its cells, cropped to the canvas; a new frame goes to the card's other image id
    /// and the old one is dropped after, so playback doesn't flicker.
    fn place_images(&mut self) -> std::io::Result<()> {
        let a = self.area;
        // Text drawn over the canvas: images leave holes for it
        let edges = |r: Rect| (r.x as i32, r.y as i32, (r.x + r.width) as i32, (r.y + r.height) as i32);
        let mut holes = vec![edges(self.zoom_rect())];
        if let Some(m) = &self.menu {
            holes.push(edges(self.menu_rect(m)));
        }
        if self.editor.is_some() {
            holes.push(edges(self.editor_rect()));
        }
        let mut out = Vec::new();
        for i in 0..self.cards.len() {
            let c = &self.cards[i];
            let g = self.geo(c);
            let img = if self.visible(&g) { best_image(c, self.need_width(c, &g)).cloned() } else { None };
            let (c0, c1) = (g.col.max(a.x as i32), (g.col + g.cols).min((a.x + a.width) as i32));
            let (r0, r1) = (g.row.max(a.y as i32), (g.row + g.rows).min((a.y + a.height) as i32));
            let pieces = if c1 > c0 && r1 > r0 { around_all((c0, r0, c1, r1), &holes) } else { Vec::new() };
            let places: Vec<kitty::Place> = match &img {
                Some(img) => pieces
                    .into_iter()
                    .map(|(c0, r0, c1, r1)| {
                        let (fx, fy) = (img.width as f64 / g.cols as f64, img.height as f64 / g.rows as f64);
                        let x = (((c0 - g.col) as f64 * fx).round() as u32).min(img.width - 1);
                        let y = (((r0 - g.row) as f64 * fy).round() as u32).min(img.height - 1);
                        kitty::Place {
                            col: c0 as u16,
                            row: r0 as u16,
                            cols: (c1 - c0) as u16,
                            rows: (r1 - r0) as u16,
                            x,
                            y,
                            w: (((c1 - c0) as f64 * fx).round() as u32).min(img.width - x),
                            h: (((r1 - r0) as f64 * fy).round() as u32).min(img.height - y),
                            z: i as i32 + 1,
                        }
                    })
                    .collect(),
                None => Vec::new(),
            };
            let c = &mut self.cards[i];
            match img.filter(|_| !places.is_empty()) {
                Some(img) => match c.placed.take() {
                    Some((id, serial, old)) if serial == img.serial => {
                        for (k, p) in places.iter().enumerate() {
                            if old.get(k) != Some(p) {
                                kitty::place(&mut out, id, k + 1, *p);
                            }
                        }
                        for k in places.len()..old.len() {
                            kitty::unplace(&mut out, id, k + 1);
                        }
                        c.placed = Some((id, serial, places));
                    }
                    prev => {
                        let base = c.slot * 2 + 1;
                        let id = if prev.as_ref().is_some_and(|(id, _, _)| *id == base) { base + 1 } else { base };
                        kitty::transmit(&mut out, id, &img.png);
                        for (k, p) in places.iter().enumerate() {
                            kitty::place(&mut out, id, k + 1, *p);
                        }
                        if let Some((old, _, _)) = prev {
                            kitty::delete(&mut out, old);
                        }
                        c.placed = Some((id, img.serial, places));
                    }
                },
                // Off screen: take its placements away but keep the image in the terminal, so
                // panning back shows it without sending it again
                None => {
                    if let Some((id, serial, places)) = c.placed.take() {
                        for k in 0..places.len() {
                            kitty::unplace(&mut out, id, k + 1);
                        }
                        c.placed = Some((id, serial, Vec::new()));
                    }
                }
            }
        }
        if !out.is_empty() {
            let mut so = std::io::stdout().lock();
            std::io::Write::write_all(&mut so, &out)?;
            std::io::Write::flush(&mut so)?;
        }
        Ok(())
    }

    fn draw(&mut self, f: &mut Frame) {
        let full = f.area();
        self.area = Rect { height: full.height.saturating_sub(1), ..full };
        let area = self.area;
        let buf = f.buffer_mut();
        let bg = Color::Rgb(BG.0, BG.1, BG.2);
        buf.set_style(full, Style::default().bg(bg));

        // Dot grid every 500 template pixels, when that is far enough apart to read
        let step = 500.0;
        if step * self.zoom() >= 4.0 {
            let mut gy = (self.cam.y / step).floor() * step;
            while (gy - self.cam.y) * self.zoom() * self.ratio < area.height as f64 {
                let mut gx = (self.cam.x / step).floor() * step;
                while (gx - self.cam.x) * self.zoom() < area.width as f64 {
                    let c = area.x as i32 + ((gx - self.cam.x) * self.zoom()).round() as i32;
                    let r = area.y as i32 + ((gy - self.cam.y) * self.zoom() * self.ratio).round() as i32;
                    put(buf, area, c, r, "·", Style::default().fg(Color::Rgb(44, 44, 50)));
                    gx += step;
                }
                gy += step;
            }
        }

        for c in &self.cards {
            let g = self.geo(c);
            if self.visible(&g) {
                let sel = self.selected.as_deref() == Some(&c.name);
                let playing = self.playing.as_ref().is_some_and(|p| p.name == c.name);
                draw_card(buf, area, c, g, sel, playing, self.need_width(c, &g));
            }
        }

        // Zoom, top right (images leave a hole for it, see place_images)
        let zr = self.zoom_rect();
        buf.set_stringn(zr.x, zr.y, self.zoom_label(), zr.width as usize, Style::default().bg(Color::Rgb(28, 28, 32)).fg(TEXT));

        // Props editor panel (images leave a hole for it)
        if let Some(ed) = &self.editor {
            let r = self.editor_rect();
            let panel = Color::Rgb(24, 24, 28);
            Clear.render(r, buf);
            Block::bordered()
                .border_type(BorderType::Rounded)
                .border_style(Style::default().fg(Color::Rgb(70, 70, 80)))
                .title(format!(" {} ", ed.card))
                .title_bottom(match (ed.input.is_some(), panel_current(ed).map(|c| c.1)) {
                    (true, Some(Spot::Item(_))) => " enter save · empty removes · esc cancel ",
                    (true, _) => " enter save · esc cancel ",
                    (false, Some(Spot::Item(_))) => " enter edit · del remove · shift ↑↓ move ",
                    _ => " ↑↓ prop · enter edit · ←→ option · esc close ",
                })
                .style(Style::default().bg(panel).fg(TEXT))
                .render(r, buf);
            let x = r.x + 2;
            let w = r.width.saturating_sub(4) as usize;
            let source = match self.cards.iter().find(|c| c.name == ed.card).and_then(|c| c.props.clone()) {
                Some(Value::String(f)) => f,
                _ => "loopwind-canvas.json".to_string(),
            };
            buf.set_stringn(x, r.y + 1, format!("props in {source}"), w, Style::default().fg(DIM).bg(panel));
            if let Some(e) = &ed.error {
                buf.set_stringn(x, r.y + r.height.saturating_sub(2), format!("⚠ {e}"), w, Style::default().fg(Color::Rgb(255, 120, 120)).bg(panel));
            }
            if !ed.loaded {
                buf.set_stringn(x, r.y + 3, "loading…", w, Style::default().fg(DIM).bg(panel));
            } else if ed.fields.is_empty() {
                buf.set_stringn(x, r.y + 3, "This template has no props", w, Style::default().fg(DIM).bg(panel));
            }
            let (first, fit) = self.editor_window(ed);
            let cur = panel_current(ed);
            let lines = panel_lines(ed);
            for (n, line) in lines.iter().enumerate().skip(first).take(fit) {
                let y = r.y + 3 + (n - first) as u16;
                match *line {
                    PanelLine::Gap => {}
                    PanelLine::Name(i) => {
                        let f = &ed.fields[i];
                        let sel = cur.is_some_and(|c| c.0 == i);
                        let name_style = if sel { Style::default().fg(ACCENT).bg(panel).add_modifier(Modifier::BOLD) } else { Style::default().fg(TEXT).bg(panel) };
                        let mut kind = match f.kind.as_str() {
                            "select" => f.options.join(" | "),
                            k => k.to_string(),
                        };
                        if ed.invented.contains(&f.name) && list_items(ed, f).is_some() {
                            kind.push_str(" · example");
                        }
                        buf.set_stringn(x, y, &f.name, w, name_style);
                        let label_len = f.name.chars().count() + 1;
                        if label_len + 2 < w {
                            let req = if f.required { "" } else { "optional · " };
                            buf.set_stringn(x + label_len as u16, y, format!("{req}{kind}"), w - label_len, Style::default().fg(DIM).bg(panel));
                        }
                    }
                    PanelLine::Entry(i, spot) => {
                        let f = &ed.fields[i];
                        let sel = cur == Some((i, spot));
                        let field_bg = if sel { Color::Rgb(36, 36, 44) } else { panel };
                        buf.set_style(Rect { x, y, width: w as u16, height: 1 }, Style::default().bg(field_bg));
                        let example = ed.invented.contains(&f.name);
                        let bullet = if spot == Spot::Value { "" } else { "• " };
                        match (&ed.input, sel) {
                            (Some(input), true) => {
                                // The end of what's typed, with a cursor
                                let room = w.saturating_sub(1 + bullet.chars().count());
                                let shown: String = input.chars().rev().take(room).collect::<Vec<_>>().into_iter().rev().collect();
                                buf.set_stringn(x, y, format!("{bullet}{shown}▏"), w, Style::default().fg(Color::White).bg(Color::Rgb(44, 44, 56)));
                            }
                            _ => {
                                let (text, style) = match spot {
                                    Spot::Add => ("+ add item".to_string(), Style::default().fg(DIM).bg(field_bg)),
                                    Spot::Item(k) => {
                                        let v = list_items(ed, f).and_then(|it| it.get(k).cloned());
                                        let style = if example {
                                            Style::default().fg(DIM).bg(field_bg).add_modifier(Modifier::ITALIC)
                                        } else {
                                            Style::default().fg(TEXT).bg(field_bg)
                                        };
                                        (format!("• {}", show_value(v.as_ref())), style)
                                    }
                                    Spot::Value => {
                                        let v = show_value(ed.values.get(&f.name));
                                        if example {
                                            (format!("{v}  (example)"), Style::default().fg(DIM).bg(field_bg).add_modifier(Modifier::ITALIC))
                                        } else if v.is_empty() {
                                            ("—".to_string(), Style::default().fg(DIM).bg(field_bg))
                                        } else {
                                            (v, Style::default().fg(TEXT).bg(field_bg))
                                        }
                                    }
                                };
                                buf.set_stringn(x, y, text.replace('\n', " "), w, style);
                            }
                        }
                    }
                }
            }
        }

        // Right-click menu (images leave a hole for it, see place_images)
        if let Some(menu) = &self.menu {
            let r = self.menu_rect(menu);
            let panel = Color::Rgb(30, 30, 35);
            Clear.render(r, buf);
            Block::bordered()
                .border_type(BorderType::Rounded)
                .border_style(Style::default().fg(Color::Rgb(70, 70, 80)))
                .style(Style::default().bg(panel))
                .render(r, buf);
            for (i, item) in menu.items.iter().enumerate() {
                let y = r.y + 1 + i as u16;
                let line = Rect { x: r.x + 1, y, width: r.width.saturating_sub(2), height: 1 };
                let style =
                    if i == menu.hover { Style::default().bg(ACCENT).fg(Color::White) } else { Style::default().bg(panel).fg(TEXT) };
                buf.set_style(line, style);
                buf.set_stringn(line.x + 1, y, item.label(), line.width as usize, style);
                let key = item.shortcut();
                if !key.is_empty() && line.width as usize > key.len() + 2 {
                    let dim = if i == menu.hover { style } else { style.fg(DIM) };
                    buf.set_string(line.x + line.width - 1 - key.len() as u16, y, key, dim);
                }
            }
        }

        // Status bar
        let bar = Rect { y: full.y + full.height.saturating_sub(1), height: 1, ..full };
        buf.set_style(bar, Style::default().bg(bg).fg(TEXT));
        // Help on the right; the logo and any brief message are drawn over it when the bar is narrow
        let help = "drag move · right-click menu · e props · scroll pan · ctrl+scroll zoom · space play · ,/. step · f focus · 0 all · q quit ";
        let hw = help.chars().count() as u16;
        if hw < bar.width {
            buf.set_string(bar.x + bar.width - hw, bar.y, help, Style::default().fg(DIM));
        }
        let mut x = bar.x + 1;
        for (i, ch) in "loopwind".chars().enumerate() {
            if x >= bar.x + bar.width {
                break;
            }
            buf.set_string(x, bar.y, ch.to_string(), Style::default().fg(brand_gradient(i as f64 / 7.0)).add_modifier(Modifier::BOLD));
            x += 1;
        }
        let exporting = (!self.exporting.is_empty()).then(|| format!("Exporting {}…", self.exporting.join(", ")));
        if let Some(msg) = self.status.as_ref().map(|(m, _)| m.clone()).or(exporting) {
            let text = format!("  {msg}  ");
            buf.set_stringn(x, bar.y, &text, (bar.x + bar.width).saturating_sub(x) as usize, Style::default().fg(TEXT));
        }
    }
}

/// The CLI's brand gradient (#a855f7 → #6366f1 → #8b5cf6) at t in 0..1
fn brand_gradient(t: f64) -> Color {
    const STOPS: [(f64, f64, f64); 3] = [(168.0, 85.0, 247.0), (99.0, 102.0, 241.0), (139.0, 92.0, 246.0)];
    let t = t.clamp(0.0, 1.0) * 2.0;
    let i = (t.floor() as usize).min(1);
    let (a, b, f) = (STOPS[i], STOPS[i + 1], t - i as f64);
    let mix = |x: f64, y: f64| (x + (y - x) * f).round() as u8;
    Color::Rgb(mix(a.0, b.0), mix(a.1, b.1), mix(a.2, b.2))
}

/// Write a string at (col, row), clipped to `area`
fn put(buf: &mut Buffer, area: Rect, col: i32, row: i32, s: &str, style: Style) {
    if row < area.y as i32 || row >= (area.y + area.height) as i32 {
        return;
    }
    for (i, ch) in s.chars().enumerate() {
        let c = col + i as i32;
        if c >= (area.x + area.width) as i32 {
            break;
        }
        if c >= area.x as i32 {
            if let Some(cell) = buf.cell_mut((c as u16, row as u16)) {
                cell.set_char(ch).set_style(style);
            }
        }
    }
}

fn fmt_time(frame: usize, fps: f64) -> String {
    format!("{:.2}s", frame as f64 / fps.max(1.0))
}

fn draw_card(buf: &mut Buffer, area: Rect, c: &Card, g: Geo, selected: bool, playing: bool, render_w: u32) {
    let (ax0, ay0, ax1, ay1) = (area.x as i32, area.y as i32, (area.x + area.width) as i32, (area.y + area.height) as i32);

    // Title: name on the left, time on the right for videos
    let title_style = if selected { Style::default().fg(Color::White).add_modifier(Modifier::BOLD) } else { Style::default().fg(DIM) };
    let width = g.cols.max(1) as usize;
    let mut right = String::new();
    if let Some(m) = c.video() {
        let w = fmt_time(m.frames - 1, m.fps).len();
        right = format!("{} {:>w$}", if playing { "▶" } else { " " }, fmt_time(c.current_frame(), m.fps));
    }
    let name: String = if c.name.chars().count() + right.chars().count() + 1 > width {
        c.name.chars().take(width.saturating_sub(right.chars().count() + 1).max(width.min(4))).collect()
    } else {
        c.name.clone()
    };
    put(buf, area, g.col, g.title_row(), &" ".repeat(width), Style::default());
    put(buf, area, g.col, g.title_row(), &name, title_style);
    if !right.is_empty() && name.chars().count() + right.chars().count() < width {
        let style = if selected { Style::default().fg(ACCENT) } else { Style::default().fg(DIM) };
        put(buf, area, g.col + g.cols - right.chars().count() as i32, g.title_row(), &right, style);
    }

    // Image: two pixels per cell with the upper half block, nearest-neighbour from the last frame
    let shown = best_image(c, render_w);
    let (r0, r1) = (g.row.max(ay0), (g.row + g.rows).min(ay1));
    let (c0, c1) = (g.col.max(ax0), (g.col + g.cols).min(ax1));
    match shown {
        // The image itself is placed over these cells after drawing (place_images)
        Some(_) => {
            for row in r0..r1 {
                for col in c0..c1 {
                    if let Some(cell) = buf.cell_mut((col as u16, row as u16)) {
                        cell.set_char(' ').set_bg(Color::Rgb(BG.0, BG.1, BG.2));
                    }
                }
            }
        }
        None => {
            for row in r0..r1 {
                for col in c0..c1 {
                    if let Some(cell) = buf.cell_mut((col as u16, row as u16)) {
                        cell.set_char(' ').set_bg(Color::Rgb(30, 30, 34));
                    }
                }
            }
            if c.error.is_none() && g.rows >= 1 && g.cols >= 10 {
                put(buf, area, g.col + 1, g.row + g.rows / 2, "rendering…", Style::default().fg(DIM).bg(Color::Rgb(30, 30, 34)));
            }
        }
    }
    if let Some(err) = &c.error {
        let red = Style::default().fg(Color::Rgb(255, 120, 120)).bg(Color::Rgb(40, 18, 20));
        if shown.is_some() {
            // The last good image stays up (images cover text); the error goes on a line under the card
            let below = g.scrub_row() + if c.video().is_some() { 1 } else { 0 };
            let text: String = format!("⚠ {err}").chars().take(g.cols.max(8) as usize).collect();
            put(buf, area, g.col, below, &text, red);
        } else {
            // Error over the card, wrapped to its width
            let w = (g.cols - 2).max(8) as usize;
            let chars: Vec<char> = format!("⚠ {err}").chars().collect();
            for (i, line) in chars.chunks(w).take(g.rows.max(1) as usize).enumerate() {
                let s: String = line.iter().collect();
                put(buf, area, g.col + 1, g.row + i as i32, &s, red);
            }
        }
    }

    // Selection frame
    if selected {
        let st = Style::default().fg(ACCENT);
        let (top, bottom) = (g.title_row() - 1, g.scrub_row() + if c.video().is_some() { 1 } else { 0 });
        let (left, right) = (g.col - 1, g.col + g.cols);
        for col in left + 1..right {
            put(buf, area, col, top, "─", st);
            put(buf, area, col, bottom, "─", st);
        }
        for row in top + 1..bottom {
            put(buf, area, left, row, "│", st);
            put(buf, area, right, row, "│", st);
        }
        put(buf, area, left, top, "╭", st);
        put(buf, area, right, top, "╮", st);
        put(buf, area, left, bottom, "╰", st);
        put(buf, area, right, bottom, "╯", st);
    }

    // Scrub bar under videos
    if let Some(m) = c.video() {
        let n = g.cols.max(1);
        let knob = ((c.current_frame() as f64 / (m.frames - 1).max(1) as f64) * (n - 1) as f64).round() as i32;
        let (done, rest) = if selected { (ACCENT, Color::Rgb(60, 60, 68)) } else { (Color::Rgb(110, 110, 120), Color::Rgb(45, 45, 52)) };
        for i in 0..n {
            let (ch, col) = if i == knob {
                ("●", if selected { Color::White } else { done })
            } else if i < knob {
                ("━", done)
            } else {
                ("─", rest)
            };
            put(buf, area, g.col + i, g.scrub_row(), ch, Style::default().fg(col));
        }
    }
}

struct Args {
    dir: PathBuf,
    dist: PathBuf,
    worker: PathBuf,
    workers: usize,
}

impl Args {
    fn parse() -> anyhow::Result<Args> {
        let here = Path::new(env!("CARGO_MANIFEST_DIR"));
        let mut dir: Option<PathBuf> = std::env::var_os("LOOPWIND_DIR").map(PathBuf::from);
        let mut dist = std::env::var_os("LOOPWIND_DIST").map(PathBuf::from).unwrap_or_else(|| here.join("../dist"));
        let mut worker = here.join("worker.mjs");
        let cpus = std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4);
        let mut workers = (cpus / 2).clamp(1, 4);
        let mut it = std::env::args().skip(1);
        while let Some(a) = it.next() {
            match a.as_str() {
                "--dir" | "-d" => dir = it.next().map(PathBuf::from),
                "--dist" => dist = it.next().map(PathBuf::from).unwrap_or(dist),
                "--worker" => worker = it.next().map(PathBuf::from).unwrap_or(worker),
                "--workers" => workers = it.next().and_then(|n| n.parse().ok()).unwrap_or(workers),
                "-h" | "--help" => {
                    println!("loopwind canvas [--dir <loopwind folder>] [--workers <n>]\n\nAll templates on a canvas: drag to move them (saved to loopwind-canvas.json),\nscroll to pan, ctrl+scroll to zoom, click a video's bar to scrub, space to play. Templates re-render when their files change.");
                    std::process::exit(0);
                }
                other if !other.starts_with('-') => dir = Some(PathBuf::from(other)),
                other => anyhow::bail!("Unknown option {other}"),
            }
        }
        let dir = dir.unwrap_or_else(|| {
            let cwd = std::env::current_dir().unwrap_or_default();
            if cwd.join("loopwind.json").exists() && !cwd.join("loopwind").is_dir() {
                cwd
            } else {
                cwd.join("loopwind")
            }
        });
        let canon = |p: PathBuf| std::fs::canonicalize(&p).unwrap_or(p);
        Ok(Args { dir: canon(dir), dist: canon(dist), worker: canon(worker), workers })
    }
}
