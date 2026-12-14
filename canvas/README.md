# loopwind canvas (experiment)

Every template of a loopwind folder on one canvas in the terminal (Rust + ratatui). Needs a terminal
with the kitty graphics protocol (Kitty, Ghostty, WezTerm, Konsole; not inside tmux): templates are
Takumi-rendered PNGs at the size their card takes on screen. Other terminals get an error.

```bash
cd canvas && cargo build --release
loopwind canvas                 # or: canvas/target/release/loopwind-canvas --dir <loopwind folder>
```

- Drag a template to move it; drag empty space to pan; scroll (trackpad or wheel) pans, Shift+wheel pans sideways, Ctrl+scroll zooms around the pointer; `+`/`-` zoom too.
- Videos have a scrub bar under them: click or drag it. Space plays the selected video, `,` `.` step a
  frame (`<` `>` ten), Home/End jump to the ends.
- Right-click a template for a menu: **Edit props**, **Export**, **Export frame** (videos),
  **Copy path** (its `template.tsx`) and **Copy timestamp** (videos: e.g. `1.33s`, as
  `loopwind render <name> --at` takes it).
- **Edit props** (or `e`) opens a panel with the template's props. It follows the selected template and updates when the template or its props change. Enter edits a prop (Enter saves,
  Esc cancels), toggles on/off props and steps through options (also ←/→). Lists of text or numbers show one item per line (Enter edits an item, emptying it removes it; Delete removes; Shift+↑/↓ moves; "+ add item" adds, and stays open for the next). Lists of objects and objects are
  JSON. Saving writes where the props live (the props file or loopwind-canvas.json) and re-renders.
- **Export** renders the template with `loopwind render` into `<loopwind>/out/` (MP4 for videos, PNG
  for images); **Export frame** writes the current frame as a PNG. Required props not set get the
  same example values as the preview.
- Click the zoom (top right) for zoom in/out, fit, selection, 50/100/200%.
- The zoom is shown top right: 100% is a template at its own pixel size. `1` zooms to 100%, `f` to
  the selected template, `0` shows everything. Tab cycles through what's on screen, `q` quits.
- Positions, scrub frames, stacking order and the camera are saved to `<loopwind>/loopwind-canvas.json`.
- Editing a template's files (or loopwind.json) re-renders it.
- Templates render with example values for their required props (the ones `loopwind list` shows).
  To use real ones, add `props` to the template's entry in `loopwind-canvas.json`; saving the file
  re-renders it:

  ```json
  { "name": "changelog-video", "x": 0, "y": 0, "props": { "version": "v1.2", "title": "What's new", "changes": ["feat: …"] } }
  { "name": "wm-ad", "x": 0, "y": 0, "props": "props/en-ad.json" }
  ```

  `props` can also name a JSON file, relative to the loopwind folder; editing that file re-renders
  the template too. Templates render from the folder that holds the loopwind folder, as the CLI runs,
  so their relative paths (fonts, clips) resolve the same way.

Rendering runs in a few warm Node processes (`worker.mjs`) that use the CLI's `dist/` renderer and
return PNGs at the card's on-screen size (at most the template's own size). Only templates on screen
are rendered; a newer frame request for a template replaces its older waiting one, so scrubbing never
builds a queue.

Playback works like a video player: a clock at the template's fps picks the frame, the next second of
frames renders ahead across all workers, and when a frame isn't ready the clock holds (buffers)
instead of skipping. Every frame of the playing video stays cached, so later loops play from memory.
Measured with a fake kitty terminal: 30fps templates play at 30, a 60fps 1920×1080 template at 60.
