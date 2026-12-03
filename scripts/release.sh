#!/usr/bin/env bash
# Release the loopwind CLI in one command:
#
#   npm run release                  # release the version in package.json
#   npm run release -- 0.32.0        # bump to 0.32.0 first (commits package.json + lock)
#   npm run release -- 0.32.0 notes.md   # with release notes from a file (default: generated)
#   CLOUD=1 npm run release          # also deploy the cloud platform with the new CLI
#
# Steps: check the tree, build, test, build the tarball, push, create the GitHub release, copy
# the tarball to the website (install.sh downloads it from loopwind.dev/releases/latest/),
# deploy the website, then check that the live download is the new one.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-374f89a2f5f0683bb6fca2812de2ff25}"
export CLOUDFLARE_ACCOUNT_ID
MAX_BYTES=$((25 * 1024 * 1024)) # Cloudflare's per-file limit for website assets

step() { printf '\n\033[1m▸ %s\033[0m\n' "$1"; }
fail() { printf '\n\033[31m✖ %s\033[0m\n' "$1" >&2; exit 1; }

NEW_VERSION="${1:-}"
NOTES_FILE="${2:-}"
[ -n "$NOTES_FILE" ] && [ ! -f "$NOTES_FILE" ] && fail "Notes file not found: $NOTES_FILE"

# The tarball is built from the working tree, so the CLI's own files must be committed.
# (Other folders, like cloud/ or the website, may have work in progress from other sessions.)
CLI_PATHS=(src package.json package-lock.json scripts tsconfig.json)
if [ -n "$(git status --porcelain -- "${CLI_PATHS[@]}")" ]; then
  git status --short -- "${CLI_PATHS[@]}"
  fail "Commit the changes above first (they would ship in the tarball)."
fi

if [ -n "$NEW_VERSION" ]; then
  step "Bumping version to $NEW_VERSION"
  npm version "$NEW_VERSION" --no-git-tag-version >/dev/null
  git add package.json package-lock.json
  git commit -q -m "v$NEW_VERSION"
fi

VERSION="$(node -p "require('./package.json').version")"
TAG="v$VERSION"
if gh release view "$TAG" >/dev/null 2>&1; then
  fail "Release $TAG already exists. Bump the version: npm run release -- <new version>"
fi

step "Building and testing $TAG"
npm run build >/dev/null
bash test-templates/run-tests.sh >/dev/null 2>&1 || fail "Template tests failed (run: bash test-templates/run-tests.sh)"
node --test 'test/*.test.mjs' >/dev/null 2>&1 || fail "Unit tests failed (run: npm test)"
git checkout -- test-templates/output/ 2>/dev/null || true

step "Building the tarball"
rm -f loopwind-*.tar.gz
bash scripts/build-tarball.sh >/dev/null
TARBALL="$(ls loopwind-*.tar.gz | head -1)"
BYTES="$(wc -c < "$TARBALL" | tr -d ' ')"
[ "$BYTES" -lt "$MAX_BYTES" ] || fail "$TARBALL is $((BYTES / 1024 / 1024)) MB, over Cloudflare's 25 MiB limit"
TAR_VERSION="$(tar xzOf "$TARBALL" loopwind/package.json | node -p "JSON.parse(require('fs').readFileSync(0)).version")"
[ "$TAR_VERSION" = "$VERSION" ] || fail "Tarball has version $TAR_VERSION, expected $VERSION"
echo "  $TARBALL ($((BYTES / 1024 / 1024)) MB)"

step "Pushing"
git pull -q --rebase origin main
git push -q origin main

step "Creating GitHub release $TAG"
if [ -n "$NOTES_FILE" ]; then
  gh release create "$TAG" "./$TARBALL" --title "$TAG" --notes-file "$NOTES_FILE"
else
  gh release create "$TAG" "./$TARBALL" --title "$TAG" --generate-notes
fi

step "Deploying the website"
mkdir -p website/public/releases/latest
cp "$TARBALL" website/public/releases/latest/
(cd website && npm run deploy >/dev/null)

if [ "${CLOUD:-}" = "1" ]; then
  step "Deploying the cloud platform"
  (cd cloud && npm run pack && npx wrangler deploy --containers-rollout=immediate >/dev/null)
fi

step "Checking the live download"
# Download it (Cloudflare sends no content-length on HEAD) and read the version inside
URL="https://loopwind.dev/releases/latest/$TARBALL"
LIVE=""
for _ in 1 2 3 4 5 6; do
  LIVE="$(curl -sf "$URL?v=$VERSION" | tar xzO loopwind/package.json 2>/dev/null | node -p "JSON.parse(require('fs').readFileSync(0)).version" 2>/dev/null || true)"
  [ "$LIVE" = "$VERSION" ] && break
  sleep 5
done
[ "$LIVE" = "$VERSION" ] || fail "loopwind.dev serves version '${LIVE:-?}', expected $VERSION (check $URL)"

printf '\n\033[32m✔ Released %s\033[0m\n' "$TAG"
echo "  https://github.com/tomtev/loopwind/releases/tag/$TAG"
echo "  Install: curl -fsSL https://loopwind.dev/install.sh | bash"
