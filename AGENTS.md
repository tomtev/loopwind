# AGENTS.md

Instructions for AI agents working on this repo.

## Project structure

- `src/` — TypeScript source (CLI, lib)
- `dist/` — Compiled output (from `npm run build`)
- `canvas/` — `loopwind canvas`: terminal canvas of templates (Rust + ratatui, experiment; see canvas/README.md)
- `website/` — Astro docs site, deployed to Cloudflare Workers
- `scripts/` — Build/release scripts
- `install.sh` — Curl-based installer (users run this)

## Building

```bash
npm run build        # tsc + copy assets (fonts, default-templates)
```

## Releasing a new version

One command does the whole release:

```bash
npm run release -- 0.32.0             # bump to 0.32.0, then release
npm run release -- 0.32.0 notes.md    # with release notes (default: generated from commits)
npm run release                       # release the version already in package.json
CLOUD=1 npm run release -- 0.32.0     # also deploy the cloud platform with the new CLI
```

`scripts/release.sh`:

1. Stops if the CLI files (`src/`, `package.json`, `scripts/`) have uncommitted changes. Other folders may hold other sessions' work in progress.
2. Optionally bumps and commits the version.
3. Builds and runs the template tests.
4. Builds `loopwind-<os>-<arch>.tar.gz` and checks it is under Cloudflare's 25 MiB per-file limit.
5. Pushes and creates the GitHub release.
6. Copies the tarball to `website/public/releases/latest/`, which is where `install.sh` downloads from.
7. Deploys the website.
8. Checks that loopwind.dev serves the new tarball.

`website/public/releases/` is gitignored: it is deployed, never committed. The tarball is built for the current platform only (e.g. `darwin-arm64`).

### Deploying the website only

```bash
cd website && CLOUDFLARE_ACCOUNT_ID=374f89a2f5f0683bb6fca2812de2ff25 npm run deploy
```

This runs `astro build && wrangler deploy` to Cloudflare Workers. Always deploy after updating any page in `website/src/`. The account id is needed because the Cloudflare login has two accounts.

## Gallery previews

```bash
node --experimental-strip-types scripts/render-gallery.mjs                   # every preview + poster
CATEGORY=ecommerce node --experimental-strip-types scripts/render-gallery.mjs  # one category
ONLY=names.txt node --experimental-strip-types scripts/render-gallery.mjs      # listed names
scripts/build-gallery-thumbs.sh                                               # small versions for the grid
```

Templates render in the site's dark brand (`website/loopwind/loopwind.json`). eCommerce renders in the light store brand (`website/loopwind-light/loopwind.json`; its `templates` is a symlink to the same templates). After changing gallery templates, also run `cd cloud && node scripts/build-library.mjs`. The homepage category cards play walls of templates from `scripts/render-home-marquees.mjs` (public/marquees/).

## Template registry

`loopwind add <name>` downloads `https://loopwind.dev/r/<name>.json`, built from `website/loopwind/templates/` by `website/src/pages/r/[name].json.ts`. New or changed templates only need a website deploy, not a CLI release.

Each JSON carries `minCliVersion`: the higher of `MIN_CLI` in that file and the template's own `meta.minCli`. `loopwind add` warns when the installed CLI is older. When a template relies on a renderer change from a newer release, set `meta.minCli` on it (or raise `MIN_CLI` when the whole gallery does).

## Install flow (for users)

Users install with:

```bash
curl -fsSL https://loopwind.dev/install.sh | bash
```

This:
- Downloads the tarball for their OS/arch from the latest GitHub release
- Extracts to `~/.loopwind/`
- Creates a wrapper script at `~/.loopwind/bin/loopwind`
- Adds `~/.loopwind/bin` to PATH via shell profile
- Requires Node.js 18+ (no npm needed)

## Website

- Source: `website/src/pages/*.mdx` and `website/src/components/*.astro`
- Layout/sidebar: `website/src/layouts/DocsLayout.astro`
- Deploy: `cd website && npm run deploy`
- URL: https://loopwind-docs.tommyvedvik.workers.dev

## Key files

- `src/lib/resvg-init.ts` — WASM loader. Path resolves from `dist/lib/` up two levels to package root `node_modules/`.
- `src/cli.ts` — CLI entry point
- `install.sh` — Curl installer
- `scripts/build-tarball.sh` — Tarball builder
