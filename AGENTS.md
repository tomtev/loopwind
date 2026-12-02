# AGENTS.md

Instructions for AI agents working on this repo.

## Project structure

- `src/` — TypeScript source (CLI, lib)
- `dist/` — Compiled output (from `npm run build`)
- `website/` — Astro docs site, deployed to Cloudflare Workers
- `scripts/` — Build/release scripts
- `install.sh` — Curl-based installer (users run this)

## Building

```bash
npm run build        # tsc + copy assets (fonts, default-templates)
```

## Releasing a new version

### 1. Bump version

Update `version` in `package.json`.

### 2. Build the tarball

```bash
bash scripts/build-tarball.sh
```

This produces `loopwind-<os>-<arch>.tar.gz` in the repo root. The tarball contains `dist/`, `package.json`, and prod-only `node_modules/`. Currently only builds for the current platform (e.g. `darwin-arm64`).

### 3. Commit, push, and create a GitHub release

```bash
git add -A && git commit -m "v<version>"
git push origin main
gh release create v<version> ./loopwind-<os>-<arch>.tar.gz \
  --title "v<version>" \
  --notes "Release notes here"
```

Then copy the tarball into the website so it is served at `https://loopwind.dev/releases/latest/` (this is where `install.sh` downloads from, because the GitHub repo is private):

```bash
mkdir -p website/public/releases/latest
cp loopwind-<os>-<arch>.tar.gz website/public/releases/latest/
```

`website/public/releases/` is gitignored. It is only deployed, never committed. Deploy the website (step 4) after every release. Cloudflare's per-file limit is 25 MiB, so keep the tarball under that.

### 4. Deploy the website

```bash
cd website && npm run deploy
```

This runs `astro build && wrangler deploy` to Cloudflare Workers. Always deploy after updating any page in `website/src/`.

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
