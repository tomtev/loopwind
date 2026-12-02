# loopwind cloud — plan

Hosted rendering for teams: agents (via MCP) and the CLI render loopwind templates in
Cloudflare Containers; videos are hosted on R2. The container runs the real loopwind CLI.
No second renderer, no SDK.

Goal: customers host many videos cheaply and render cheaply.

## Done (prototype, live at loopwind-render.tommyvedvik.workers.dev)

- Container: node:20-slim + loopwind CLI (npm pack) + ffmpeg. `POST /render {files, template, props, format}`
  writes the project to a temp dir, runs `loopwind render`, returns the file. Stateless.
- Worker: forwards to the container, stores output in R2.
- Content-addressed renders: key = sha256(request body). Same request → existing URL, no container.
- `GET /v/<sha>.<ext>`: public, Range requests, `cache-control: immutable`.
- `sleepAfter = 60s` (memory is billed while awake; the 10m idle tail was 80% of cost).
- Template imports (`template('badge', …)`) work: the team's whole loopwind folder is sent with each render.
- Client for testing: `scripts/cloud.mjs push|templates|render|renders|create-team` (stand-in for `loopwind push` / `--cloud`).

## Measured (6s 1080p changelog-video, 180 frames, standard-2 = 1 vCPU)

| | frames (satori) | encode | total | ≈ cost/video |
|---|---|---|---|---|
| WASM encoder | ~12s | ~10–12s | 22–26s | $0.002 |
| ffmpeg (current) | 14–16s | ~6s | 21–24s | $0.0018 |
| Takumi + ffmpeg (estimate) | ~0.5s | ~6s | ~7s | ~$0.0006 |

Hosting on R2: 10k videos (~4 GB) ≈ $0.06/month, egress free. Cloudflare Stream would be ~$105/month
for the same 10k videos + 1M plays. Prefer MP4 over GIF (GIF was 13× larger).

## Next

### 1. Teams and template storage
- [x] D1 `loopwind-cloud`: `teams`, `api_keys` (SHA-256 only), `renders` (one row per request, cached flag).
- [x] Per-team API keys (`lw_...`) replace the shared token. `ADMIN_TOKEN` only for `POST /admin/teams` and `/admin/teams/:id/keys` (no signup yet).
- [x] R2: `teams/{team}/project.json` holds the team's whole loopwind folder as one bundle (one read per render, atomic
      conditional writes), `renders/{sha}.{ext}` holds outputs.
- [x] `PUT /project` (whole folder, = `loopwind push`), `GET /templates`, `GET|PUT|DELETE /templates/:name` (= MCP save_template), `GET /renders`, `GET /me`.
- [x] `POST /render {template, props, format}` renders from the team's stored folder, so `template()` imports work
      (verified live). Passing `files` still does a one-off render.
- [x] Render key = sha256(team folder + template + props + format). Editing an embedded template
      re-renders everything that uses it (verified live; narrow to the dependency closure only if it costs real money).

### 2. One container per team
- [x] `getContainer(env.RENDERER, 'team:<id>')`: templates side by side, teams isolated from each other
      (containers run customer code; they never get R2 or API credentials).
- [ ] Container disk is wiped on sleep, so R2 stays the source of truth. Optional later: keep the team folder
      on disk keyed by a version hash and only resend after a wake-up.
- [ ] Busy teams: shard to `team-1..n` instances.

### 3. Cost and abuse limits
- [ ] Per-team quotas (renders/day, max duration × fps × resolution, max upload size).
- [ ] Render timeout (5 min in the container today). `max_instances` is 10 (= at most 10 teams rendering at once).
- [ ] Optional R2 lifecycle rule for old unpinned renders.

### 4. Delivery
- [ ] Custom domain for videos (e.g. media.loopwind.dev) with cache rules, so plays are served from Cloudflare's cache.

### 5. CLI and MCP
- [ ] CLI: `loopwind login` (device flow), `loopwind push`, `loopwind render --cloud`.
- [ ] Remote MCP server in the Worker: `list_templates`, `get_template`, `save_template`, `render`, `list_renders`.
      Reuse the Agent Skill text as the MCP instructions.

### 6. Faster renders (in the CLI, benefits local too — owned by the CLI work)
- [ ] ffmpeg auto-detect when installed (cloud already passes `--ffmpeg`).
- [ ] Takumi behind a flag (≈40× faster frames, multi-core). Blockers: morph scenes use satori's
      `onNodeDetected`; counters and the blur transition use `filter: blur`; bare `<div>` is block, not flex.
- [ ] satori 0.64.3: ~20% faster but changes layouts (cards overflow, progress bar missing) — not safe as-is.

## Open source and self-hosting

Decision (2026-12-02): cloud/ stays in the loopwind repo, and the project is open source with a paid hosted
version (the model OpenSEO, Plausible and Cal.com use). Anyone can deploy cloud/ to their own Cloudflare account.

- [ ] License: CLI stays MIT; decide on cloud/ (MIT, or AGPL-3.0 so hosted forks must share changes).
- [ ] Scan full git history for secrets before making the GitHub repo public (old platform code included).
- [ ] Read the Cloudflare account from `CLOUDFLARE_ACCOUNT_ID` instead of pinning it in wrangler.jsonc.
- [ ] Self-hosting section in the README: create the R2 bucket, `wrangler secret put RENDER_TOKEN`, `npm run deploy`.

## Gotchas

- The container builds the CLI with `npm pack`, so it ships whatever CLI source it is pointed at. Pin to a release.
- The first request after a deploy can fail: it may hit an old container that is being replaced.
- Image is ~840 MB with ffmpeg; watch cold starts (~4s before ffmpeg).
- Two Cloudflare accounts are visible to wrangler; `account_id` is pinned to the personal account (same as the website).
