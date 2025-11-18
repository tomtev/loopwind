# Project Structure

## Overview

**loopwind** is a global CLI tool that operates on project-local templates and outputs.

Think of it like:
- **Global CLI**: Like `npm` or `git` - installed once, used everywhere
- **Local templates**: Like `node_modules` - each project has its own
- **Local outputs**: Generated assets stay with the project

## Directory Structure

### Your Project

When you use `loopwind` in your project, this is the structure:

```
my-project/
├── loopwind/
│   ├── templates/          # Installed templates (like node_modules)
│   │   ├── banner-hero/
│   │   │   ├── banner-hero.tsx
│   │   │   └── meta.json
│   │   └── product-card/
│   │       ├── product-card.tsx
│   │       └── meta.json
│   └── outputs/            # Generated images/videos
│       ├── banner-hero-1234567890.png
│       └── product-card-1234567891.png
├── loopwind.json              # Your project's design tokens (optional)
└── package.json
```

### The CLI Package (this repo)

```
loopwind/
├── src/
│   ├── cli.ts                    # Main CLI entry point
│   ├── commands/                 # Command implementations
│   │   ├── add.ts               # Install templates
│   │   ├── list.ts              # List templates
│   │   ├── render.ts            # Render images
│   │   ├── validate.ts          # Validate templates
│   │   └── init.ts              # Initialize config
│   ├── lib/
│   │   ├── constants.ts         # Paths and constants
│   │   ├── utils.ts             # Utility functions
│   │   ├── installer.ts         # Registry fetching
│   │   ├── renderer.ts          # Satori rendering
│   │   └── config.ts            # Config handling
│   └── types/
│       ├── template.ts          # Template types
│       └── config.ts            # Config types
├── dist/                        # Compiled output
├── package.json
├── tsconfig.json
└── README.md
```

## How It Works

### 1. Global Installation

```bash
npm install -g loopwind
```

This installs the CLI globally, making the `loopwind` command available anywhere.

### 2. Project Usage

```bash
cd ~/my-project
loopwind add banner-hero
```

This:
1. Fetches template from registry: `https://design.unpeel.dev/r/banner-hero`
2. Installs to: `~/my-project/loopwind/templates/banner-hero/`
3. Creates structure if it doesn't exist

### 3. Rendering

```bash
loopwind render banner-hero --props '{"title":"Hello"}'
```

This:
1. Loads template from `loopwind/templates/banner-hero/`
2. Loads config from `loopwind.json` (if exists)
3. Renders with Satori
4. Saves to `loopwind/outputs/banner-hero-{timestamp}.png`

## Why This Architecture?

### Global CLI

**Benefits:**
- Install once, use everywhere
- Always up to date
- Consistent tooling across projects

**Like:**
- `npm` - global tool, local packages
- `git` - global tool, local repos
- `tsc` - global TypeScript compiler

### Local Templates

**Benefits:**
- Version controlled with your project
- Different projects can use different template versions
- Team members get the same templates
- No dependency on external registry at runtime

**Like:**
- `node_modules` - dependencies live with the project
- `.next` - build artifacts live with the project

### Local Outputs

**Benefits:**
- Generated assets stay with the project
- Easy to commit to git (if desired)
- No confusion about where files are
- Works well with build processes

## Template Registry

Templates live online (like npm registry):

```
https://design.unpeel.dev/r/banner-hero
```

Returns:

```json
{
  "name": "banner-hero",
  "version": "1.0.0",
  "description": "A hero banner",
  "files": [
    {
      "path": "banner-hero.tsx",
      "content": "..."
    },
    {
      "path": "meta.json",
      "content": "..."
    }
  ]
}
```

When you run `loopwind add banner-hero`, it:
1. Fetches this JSON
2. Writes files to `loopwind/templates/banner-hero/`
3. Templates are now local and ready to use

## Git Workflow

### What to commit?

**DO commit:**
- `loopwind/templates/` - Your templates (like `node_modules` in some projects)
- `loopwind.json` - Your design configuration

**DON'T commit:**
- `loopwind/outputs/` - Generated files (usually)

Example `.gitignore`:

```gitignore
# Ignore generated outputs
loopwind/outputs/

# Keep templates (optional - depends on your workflow)
# loopwind/templates/
```

Some teams prefer to commit templates (reproducibility), others prefer to install them (like npm packages).

## Comparison to Other Tools

### Like Shadcn

- Registry-based templates
- Install to your project
- You own the code
- Customize freely

### Like npm

- Global CLI tool
- Project-local dependencies (templates)
- Registry for discovery
- Semantic versioning

### Like Tailwind

- Config file for customization
- Design tokens approach
- Build-time generation
- Framework agnostic

## Common Workflows

### Starting a New Project

```bash
mkdir my-project
cd my-project

# Initialize config
loopwind init

# Install templates
loopwind add banner-hero
loopwind add product-card

# Render images
loopwind render banner-hero --props props.json
```

### Sharing with Team

```bash
# Developer 1
git add loopwind/templates/
git commit -m "Add banner template"
git push

# Developer 2
git pull
loopwind list  # See all templates
loopwind render banner-hero --props '{"title":"Team Banner"}'
```

### CI/CD Pipeline

```yaml
# .github/workflows/generate-images.yml
- name: Install loopwind
  run: npm install -g loopwind

- name: Generate images
  run: |
    loopwind render banner-hero --props props/hero.json
    loopwind render product-card --props props/product.json

- name: Upload artifacts
  uses: actions/upload-artifact@v3
  with:
    path: loopwind/outputs/
```

## Future Enhancements

### Template Versions

```bash
loopwind add banner-hero@2.0.0
loopwind update banner-hero
```

### Template Marketplace

```bash
loopwind search "hero"
loopwind add @company/custom-banner
```

### Global vs Local

```bash
# Install globally (like npm -g)
loopwind add banner-hero --global

# Install locally (default, like npm install)
loopwind add banner-hero
```

This is the **Shadcn for design and marketing** - same philosophy of owning your code, but for design assets!
