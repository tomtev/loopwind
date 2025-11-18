# Publishing to NPM - Quick Guide

## Pre-Publish Checklist

### 1. Update package.json

```bash
# Edit package.json and update:
# - "author": "Your Name <your.email@example.com>"
# - "repository": { "url": "https://github.com/yourusername/loopwind.git" }
```

### 2. Check Package Name Availability

```bash
npm search loopwind
```

**If `loopwind` is taken, choose an alternative:**
- `@yourusername/loopwind` (scoped package)
- `design-cli`
- `loopwind-cli`
- `designkit`

Update `package.json` name field if needed.

### 3. Build the Project

```bash
npm run build
```

Check that `dist/` folder has compiled files:

```bash
ls -la dist/
```

### 4. Test Locally (Optional but Recommended)

```bash
# Create a test package
npm pack

# This creates: loopwind-0.1.0.tgz
# Install it globally to test
npm install -g ./loopwind-0.1.0.tgz

# Test the CLI
loopwind --help
loopwind init
loopwind list

# If it works, uninstall
npm uninstall -g loopwind
```

### 5. Initialize Git (if not already)

```bash
git init
git add .
git commit -m "Initial commit - v0.1.0"

# Create GitHub repo and push
git remote add origin https://github.com/yourusername/loopwind.git
git branch -M main
git push -u origin main
```

### 6. Create Git Tag

```bash
git tag v0.1.0
git push --tags
```

## Publishing Steps

### Step 1: Login to NPM

```bash
npm login
```

You'll be prompted for:
- Username
- Password
- Email
- 2FA code (if enabled)

### Step 2: Publish!

```bash
npm publish
```

**If using a scoped package:**

```bash
npm publish --access public
```

### Step 3: Verify

```bash
# Check it's published
npm view loopwind

# Test installation
npx loopwind@latest --help
```

## Post-Publish

### 1. Create GitHub Release

Go to: `https://github.com/yourusername/loopwind/releases/new`

- Tag: `v0.1.0`
- Title: `v0.1.0 - Initial Release`
- Description: Copy from CHANGELOG or summarize features

### 2. Update README Badge (Optional)

Add to README.md:

```markdown
[![npm version](https://badge.fury.io/js/loopwind.svg)](https://www.npmjs.com/package/loopwind)
[![npm downloads](https://img.shields.io/npm/dm/loopwind.svg)](https://www.npmjs.com/package/loopwind)
```

### 3. Announce!

Share on:
- Twitter/X
- Reddit (r/webdev, r/reactjs)
- Dev.to
- Hacker News
- Your blog

## Updating Versions

### Patch Release (0.1.0 → 0.1.1)

Bug fixes:

```bash
npm version patch
npm publish
git push --tags
```

### Minor Release (0.1.0 → 0.2.0)

New features (backwards compatible):

```bash
npm version minor
npm publish
git push --tags
```

### Major Release (0.1.0 → 1.0.0)

Breaking changes:

```bash
npm version major
npm publish
git push --tags
```

## Troubleshooting

### "Package name already exists"

Options:
1. Use a scoped package: `@yourusername/loopwind`
2. Choose a different name
3. Contact npm support if you own the name

Update `package.json`:

```json
{
  "name": "@yourusername/loopwind"
}
```

Then publish with:

```bash
npm publish --access public
```

### "You must verify your email"

```bash
npm profile get
# Click verification link in email
```

### "Need 2FA code"

Enable 2FA in npm settings, then use:

```bash
npm publish --otp=123456
```

## Complete Publishing Command Sequence

```bash
# 1. Final check
npm run build
npm test  # if you have tests

# 2. Update version
npm version patch  # or minor, or major

# 3. Login (if not already)
npm login

# 4. Publish
npm publish

# 5. Push to git
git push && git push --tags

# 6. Verify
npm view loopwind
npx loopwind@latest --help
```

## What Gets Published?

Check what will be included:

```bash
npm pack --dry-run
```

Files published:
- ✅ `dist/` (compiled code)
- ✅ `package.json`
- ✅ `README.md`
- ✅ `LICENSE`
- ❌ `src/` (excluded by .npmignore)
- ❌ `node_modules/` (always excluded)
- ❌ `loopwind/` (excluded by .gitignore/.npmignore)

## After First Publish

Users can install with:

```bash
# Global installation
npm install -g loopwind

# Use directly with npx
npx loopwind init
npx loopwind add banner-hero
npx loopwind render banner-hero --props props.json
```

## Quick Reference

```bash
# Check current version
npm version

# Check published versions
npm view loopwind versions

# Check package info
npm view loopwind

# Deprecate a version
npm deprecate loopwind@0.1.0 "Please upgrade to 0.2.0"

# Unpublish (within 72 hours only)
npm unpublish loopwind@0.1.0
```

---

**Ready to publish?** Run through the checklist above and execute the commands! 🚀
