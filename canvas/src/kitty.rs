//! Kitty graphics protocol: real images instead of half-block characters. Templates arrive as PNGs
//! rendered at the pixel size their card takes on screen; each is sent once and placed at its cells,
//! cropped where the card runs off the canvas.
//! https://sw.kovidgoyal.net/kitty/graphics-protocol/

use std::io::{Read, Write};
use std::os::fd::AsRawFd;
use std::time::{Duration, Instant};

/// What the terminal said about itself
pub struct Probe {
    pub kitty: bool,
    /// Size of one cell in pixels
    pub cell: Option<(f64, f64)>,
}

/// Ask the terminal (in raw mode) whether it speaks kitty graphics, and its cell size. The DA1
/// query at the end is answered by every terminal, so one without kitty graphics doesn't keep us
/// waiting for long.
pub fn probe() -> Probe {
    let mut out = std::io::stdout();
    let _ = out.write_all(b"\x1b_Gi=31,s=1,v=1,a=q,t=d,f=24;AAAA\x1b\\\x1b[16t\x1b[c");
    let _ = out.flush();

    let stdin = std::io::stdin();
    let fd = stdin.as_raw_fd();
    let mut got = Vec::new();
    // Stop once both answers we want are in. Terminals may answer the DA1 query before the graphics
    // query (Unpeel does), so DA1 only shortens the wait to a grace period, it doesn't end it.
    let start = Instant::now();
    let mut deadline = start + Duration::from_millis(1500);
    let mut da1_seen = false;
    while Instant::now() < deadline {
        let left = deadline.saturating_duration_since(Instant::now()).as_millis() as i32;
        let mut pfd = libc::pollfd { fd, events: libc::POLLIN, revents: 0 };
        if unsafe { libc::poll(&mut pfd, 1, left.max(1)) } <= 0 {
            break;
        }
        let mut buf = [0u8; 1024];
        let n = stdin.lock().read(&mut buf).unwrap_or(0);
        if n == 0 {
            break;
        }
        got.extend_from_slice(&buf[..n]);
        let s = String::from_utf8_lossy(&got);
        if s.contains("_Gi=31;") && s.contains("\x1b[6;") && s[s.find("\x1b[6;").unwrap()..].contains('t') {
            break;
        }
        if !da1_seen && da1_done(&got) {
            da1_seen = true;
            deadline = deadline.min(Instant::now() + Duration::from_millis(400));
        }
    }
    let s = String::from_utf8_lossy(&got);
    let kitty = s.contains("_Gi=31;OK");

    // CSI 6 ; height ; width t
    let cell = s.split("\x1b[6;").nth(1).and_then(|rest| {
        let body = rest.split('t').next()?;
        let mut it = body.split(';').map(|v| v.parse::<f64>().ok());
        let (h, w) = (it.next()??, it.next()??);
        (w > 0.0 && h > 0.0).then_some((w, h))
    });
    let cell = cell.or_else(|| {
        let ws = ratatui::crossterm::terminal::window_size().ok()?;
        (ws.width > 0 && ws.columns > 0).then(|| (ws.width as f64 / ws.columns as f64, ws.height as f64 / ws.rows as f64))
    });
    Probe { kitty, cell }
}

fn da1_done(b: &[u8]) -> bool {
    let s = String::from_utf8_lossy(b);
    s.rfind("\x1b[?").is_some_and(|i| s[i..].contains('c'))
}

/// Send a PNG (already base64) as image `id`, without showing it
pub fn transmit(out: &mut Vec<u8>, id: u32, png_b64: &str) {
    let bytes = png_b64.as_bytes();
    let chunks: Vec<&[u8]> = bytes.chunks(4096).collect();
    for (i, chunk) in chunks.iter().enumerate() {
        let more = (i + 1 < chunks.len()) as u8;
        if i == 0 {
            let _ = write!(out, "\x1b_Ga=t,f=100,t=d,i={id},q=2,m={more};");
        } else {
            let _ = write!(out, "\x1b_Gm={more};");
        }
        out.extend_from_slice(chunk);
        out.extend_from_slice(b"\x1b\\");
    }
}

/// Where and how an image is placed: cells, the source crop in image pixels, and stacking order
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct Place {
    pub col: u16,
    pub row: u16,
    pub cols: u16,
    pub rows: u16,
    pub x: u32,
    pub y: u32,
    pub w: u32,
    pub h: u32,
    pub z: i32,
}

/// Show image `id` as placement `pid` (replacing an earlier one with that id) scaled into the given cells
pub fn place(out: &mut Vec<u8>, id: u32, pid: usize, p: Place) {
    let _ = write!(
        out,
        "\x1b7\x1b[{};{}H\x1b_Ga=p,i={id},p={pid},c={},r={},x={},y={},w={},h={},z={},C=1,q=2\x1b\\\x1b8",
        p.row + 1,
        p.col + 1,
        p.cols,
        p.rows,
        p.x,
        p.y,
        p.w.max(1),
        p.h.max(1),
        p.z
    );
}

/// Remove one placement of image `id`
pub fn unplace(out: &mut Vec<u8>, id: u32, pid: usize) {
    let _ = write!(out, "\x1b_Ga=d,d=i,i={id},p={pid},q=2\x1b\\");
}

/// Forget image `id` and its placements
pub fn delete(out: &mut Vec<u8>, id: u32) {
    let _ = write!(out, "\x1b_Ga=d,d=I,i={id},q=2\x1b\\");
}

/// Forget every image this app showed
pub fn delete_all(out: &mut Vec<u8>) {
    let _ = write!(out, "\x1b_Ga=d,d=A,q=2\x1b\\");
}
