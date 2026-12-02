# loopwind cloud — plan

Hosted rendering for teams: agents (via MCP) and the CLI render loopwind templates in
Cloudflare Containers; videos are hosted on R2. The container runs the real loopwind CLI.
No second renderer, no SDK.

Goal: customers host many videos cheaply and render cheaply.

## Done (prototype, live at loopwind-render.tommyvedvik.workers.dev)

- Container: node:20-slim + loopwind CLI (npm pack) + ffmpeg. `POST /render {files, template, props, format}`
  writes the project to a temp dir, runs `loopwind render`, returns the file. Stateless.
- Worker: bearer token (single shared `RENDER_TOKEN`), forwards to the container, stores output in R2.
- Content-addressed renders: key = sha256(request body). Same request → existing URL, no container.
- `GET /v/<sha>.<ext>`: public, Range requests, `cache-control: immutable`.
- `sleepAfter = 60s` (memory is billed while awake; the 10m idle tail was 80% of cost).
- Template imports (`template('badge', …)`) work: the whole loopwind folder is sent with each render.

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
- [ ] D1: `teams`, `api_keys` (hashed), `renders` (team, key, template, format, bytes, render_ms, created_at).
- [ ] Per-team API keys replace the shared token.
- [ ] R2 layout: `teams/{team}/templates/...` (source of truth), `renders/{sha}.{ext}` (outputs).
- [ ] `PUT /templates` (upload a team's loopwind folder or single template), `GET /templates`, `DELETE /templates/:name`.
- [ ] `POST /render {template, props, format}` without files: the Worker loads the team's whole folder from R2
      and sends it to the container, so `template()` imports keep working.
- [ ] Render key = sha256(team folder + template + props + format). Editing an embedded template
      re-renders everything that uses it (simple; narrow to the dependency closure only if it costs real money).

### 2. One container per team
- [ ] `getContainer(env.RENDERER, teamId)`: templates side by side, teams isolated from each other
      (containers run customer code; they never get R2 or API credentials).
- [ ] Container disk is wiped on sleep, so R2 stays the source of truth. Optional later: keep the team folder
      on disk keyed by a version hash and only resend after a wake-up.
- [ ] Busy teams: shard to `team-1..n` instances.

### 3. Cost and abuse limits
- [ ] Per-team quotas (renders/day, max duration × fps × resolution, max upload size).
- [ ] `max_instances` cap; render timeout (5 min in the container today).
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
