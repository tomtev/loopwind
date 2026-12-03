# loopwind cloud — plan

Hosted rendering for teams: agents (via MCP) and the CLI render loopwind templates in
Cloudflare Containers; videos are hosted on R2. The container runs the real loopwind CLI.
No second renderer, no SDK.

Goal: customers host many videos cheaply and render cheaply.

## Live at https://loopwind.dev/platform/

The website Worker (website/worker/index.js) forwards `/platform/*` (not the `/platform` page itself) and
`/.well-known/oauth-*` to this Worker over a service binding. `PUBLIC_URL` (https://loopwind.dev) is the one
canonical origin for OAuth, MCP and video links; the workers.dev URL redirects browsers there and keeps the old
unprefixed API paths working.

| | |
|---|---|
| Dashboard | `/platform/app` → `/platform/<team>` (projects, templates, gallery, connect, keys, members, billing, settings) |
| API | `/platform/api/…` (team API key) |
| MCP | `/platform/mcp` (OAuth with team picker, or `Authorization: Bearer lw_…`) |
| Media | `/platform/v/<sha>.<ext>` |
| OAuth | `/platform/authorize`, `/platform/oauth/token`, `/platform/oauth/register`, `/.well-known/oauth-*` |
| Stripe | `/platform/stripe/webhook` |

## Accounts, teams, projects, billing (done)

- Sign in with GitHub (`DEV_LOGIN=1` locally: email-only form). Cookie sessions in D1.
- Teams with roles (owner: billing; admin: projects, keys, invites; member: templates and renders). Invite links
  (optionally bound to an email, 7 days, single use).
- Projects: each is one loopwind folder (`projects/{id}/project.json` in R2). Every team has `default`.
- Props are read from `meta.props` + the component's destructured defaults without running the template
  (src/lib/template-meta.ts; all 97 gallery templates parse, constants like `items = defaultItems` resolve).
  The dashboard builds a render form from them (text, long text, color, number, checkbox, one-per-line lists,
  JSON); values equal to the default are dropped so the request stays canonical and cached.
- Public gallery published to R2 by `node scripts/build-library.mjs` (`library/index.json` + `library/files.json`).
  Search ranks name/title > description/category > source code. `use_template` copies a template and the
  templates it embeds.
- MCP tools: search_templates, get_template, get_template_guide (SKILL.md), list_projects, create_project,
  list_templates, use_template, save_template, delete_template, render, list_renders. Stateless JSON responses.
- Billing like OpenSEO (2026-12-02): usage credits in dollars, not render counts. **Base $10/month includes $10 of
  usage** each billing cycle (resets on every paid invoice); **top-ups** ($10/$25/$50, Base only) never expire;
  **free trial $0.50** once per person, no card; unlimited projects and members. A render costs
  $0.0001 per render-second, minimum $0.001 (≈ $0.002 for a 6s 1080p video, ≈ 2.8× raw container cost, which
  covers the idle tail, R2 and Stripe fees). Cached renders, hosting and plays are free. Plan credit is spent
  before top-ups; the render that crosses zero finishes, the next is refused (402). Grants are idempotent by
  Stripe id (`credit_grants.ref`). Without `STRIPE_SECRET_KEY` there's no metering (self-hosting).
  When Takumi lands, renders get faster and therefore cheaper automatically.

### To switch on in production
- [x] GitHub OAuth app → `wrangler secret put GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET`
      (callback `https://loopwind.dev/platform/auth/github/callback`).
- [x] Stripe (live, 2026-12-03, via `node scripts/stripe-setup.mjs`): product "loopwind Base" with a $10/month price → `STRIPE_SECRET_KEY`, `STRIPE_PRICE_BASE`; webhook to
      `https://loopwind.dev/platform/stripe/webhook` (checkout.session.completed, invoice.paid,
      customer.subscription.*) → `STRIPE_WEBHOOK_SECRET`. Enable the Customer Portal.
- [ ] Later: auto-reload (top up automatically below a threshold, up to a monthly limit), yearly plan (2 months free).
- [ ] Add yourself as owner of the existing `loopwind` team after first sign-in (it was created by script).
- [ ] Point the /platform page's buttons at `/platform/app` once sign-in works.

## Prototype (first version)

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
- [x] Remote MCP server with OAuth (see above).
- [x] Agent Skill over MCP (io.modelcontextprotocol/skills, SEP-2640): `skills/list`, `skills/get`, and
      `skill://loopwind/SKILL.md` + `skill://loopwind/references/gallery.md` as resources (sha256 digests). Built from
      the repo's SKILL.md template guide; `get_template_guide` stays as the fallback for clients without skills.
- [ ] Return image renders as MCP image content so agents can look at what they made.

### 6. Faster renders (in the CLI, benefits local too — owned by the CLI work)
- [ ] ffmpeg auto-detect when installed (cloud already passes `--ffmpeg`).
- [ ] Takumi behind a flag (≈40× faster frames, multi-core). Blockers: morph scenes use satori's
      `onNodeDetected`; counters and the blur transition use `filter: blur`; bare `<div>` is block, not flex.
- [ ] satori 0.64.3: ~20% faster but changes layouts (cards overflow, progress bar missing) — not safe as-is.

## Open source and self-hosting

Decision (2026-12-02): cloud/ stays in the loopwind repo, and the project is open source with a paid hosted
version (the model OpenSEO, Plausible and Cal.com use). Anyone can deploy cloud/ to their own Cloudflare account.

- [x] License: CLI stays MIT; cloud/ is AGPL-3.0.
- [ ] Scan full git history for secrets before making the GitHub repo public (old platform code included).
- [ ] Read the Cloudflare account from `CLOUDFLARE_ACCOUNT_ID` instead of pinning it in wrangler.jsonc.
- [ ] Self-hosting section in the README: R2 bucket, D1 (`wrangler d1 migrations apply`), KV for OAuth,
      `PUBLIC_URL`, GitHub secrets, `npm run deploy`, `node scripts/build-library.mjs`.

## Gotchas

- The container builds the CLI with `npm pack`, so it ships whatever CLI source it is pointed at. Pin to a release.
- The first request after a deploy can fail: it may hit an old container that is being replaced.
- Image is ~840 MB with ffmpeg; watch cold starts (~4s before ffmpeg).
- Two Cloudflare accounts are visible to wrangler; `account_id` is pinned to the personal account (same as the website).
- One OAuthProvider per isolate: two providers (one per origin) broke consent with `invalid_target`. Hence PUBLIC_URL.
- Local: run the website with the same wrangler as cloud/, or the service binding between the two dev servers fails.
  Set `PUBLIC_URL=http://localhost:8788` in cloud/.dev.vars and open the dashboard through the website (8788).
