# loopwind canvas (experiment)

Every template of a loopwind folder on one canvas in the terminal (Rust + ratatui).

```bash
cd canvas && cargo build --release
loopwind canvas                 # or: canvas/target/release/loopwind-canvas --dir <loopwind folder>
```

- Templates are drawn with half-block characters (two pixels per cell, true colour).
- Drag a template to move it; drag empty space to pan; mouse wheel zooms around the pointer.
- Videos have a scrub bar under them: click or drag it. Space plays the selected video, `,` `.` step a
  frame (`<` `>` ten), Home/End jump to the ends.
- `f` zooms to the selected template, `0` shows everything, Tab cycles through what's on screen, `q` quits.
- Positions, scrub frames, stacking order and the camera are saved to `<loopwind>/loopwind-canvas.json`.
- Editing a template's files (or loopwind.json) re-renders it.
- Templates render with example values for their required props (the ones `loopwind list` shows).
  To use real ones, add `props` to the template's entry in `loopwind-canvas.json`; saving the file
  re-renders it:

  ```json
  { "name": "changelog-video", "x": 0, "y": 0, "props": { "version": "v1.2", "title": "What's new", "changes": ["feat: …"] } }
  ```

Rendering runs in a few warm Node processes (`worker.mjs`) that use the CLI's `dist/` renderer and
return raw RGBA at the size the card takes on screen. Only templates on screen are rendered; a newer
frame request for a template replaces its older waiting one, so scrubbing never builds a queue.
