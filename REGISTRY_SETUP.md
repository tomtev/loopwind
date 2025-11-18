# Setting Up the Template Registry

## Overview

The registry is a simple HTTP endpoint that serves template JSON files. Users run `loopwind add template-name` and it fetches from `https://loopwind.dev/r/template-name`.

## Quick Solutions

### Option 1: Static JSON Files (Simplest)

Host static JSON files on any static hosting:

**1. Create template JSON files:**

```
loopwind.dev/
└── r/
    ├── banner-hero.json
    ├── product-card.json
    └── social-og.json
```

**2. Each JSON file contains:**

```json
{
  "name": "banner-hero",
  "version": "1.0.0",
  "description": "Hero banner with gradient background",
  "files": [
    {
      "path": "banner-hero.tsx",
      "content": "import React from 'react';\n\nexport const meta = {...};\n\nexport default function BannerHero({...}) {...}"
    },
    {
      "path": "meta.json",
      "content": "{\"name\":\"banner-hero\",\"size\":{\"width\":1600,\"height\":900},...}"
    }
  ]
}
```

**3. Configure your web server:**

```nginx
# nginx
location /r/ {
    # Rewrite /r/banner-hero to /r/banner-hero.json
    rewrite ^/r/(.+)$ /r/$1.json break;
}
```

**4. Host on:**
- Vercel/Netlify (free)
- Cloudflare Pages (free)
- GitHub Pages (free)
- Any static host

### Option 2: Serverless API (Recommended)

Create a simple API with Vercel/Netlify functions:

**File: `api/templates/[name].js`**

```javascript
// Vercel/Next.js API route
export default function handler(req, res) {
  const { name } = req.query;

  // Load template from database or files
  const template = getTemplate(name);

  if (!template) {
    return res.status(404).json({ error: 'Template not found' });
  }

  res.json(template);
}

function getTemplate(name) {
  // Option A: From database
  // return db.templates.findOne({ name });

  // Option B: From static files
  const templates = {
    'banner-hero': {
      name: 'banner-hero',
      version: '1.0.0',
      description: 'Hero banner',
      files: [
        {
          path: 'banner-hero.tsx',
          content: require('./templates/banner-hero.tsx.txt')
        },
        {
          path: 'meta.json',
          content: require('./templates/banner-hero-meta.json')
        }
      ]
    }
  };

  return templates[name];
}
```

**Deploy:**

```bash
vercel deploy
# or
netlify deploy
```

### Option 3: Use GitHub as Registry (Temporary)

Until you set up a real registry, use GitHub:

**1. Create a templates repo:**

```
github.com/yourusername/loopwind-templates/
├── banner-hero/
│   ├── template.json
│   ├── banner-hero.tsx
│   └── meta.json
├── product-card/
│   └── ...
└── README.md
```

**2. Users install with:**

```bash
loopwind add github:yourusername/loopwind-templates/banner-hero
```

**3. Update CLI default:**

```typescript
// src/lib/constants.ts
export const DEFAULT_REGISTRY = 'github:yourusername/loopwind-templates';
```

Then users can:

```bash
loopwind add banner-hero  # Uses GitHub as registry
```

## Creating Template JSON Files

### Script to Convert Local Templates

```javascript
// scripts/create-registry-json.js
const fs = require('fs');
const path = require('path');

const templatesDir = './design-templates';
const outputDir = './registry';

// Read all templates
const templates = fs.readdirSync(templatesDir);

templates.forEach(name => {
  const templatePath = path.join(templatesDir, name);
  const files = [];

  // Read all files in template
  const entries = fs.readdirSync(templatePath);
  entries.forEach(file => {
    const filePath = path.join(templatePath, file);
    const content = fs.readFileSync(filePath, 'utf-8');
    files.push({
      path: file,
      content: content
    });
  });

  // Create registry JSON
  const registryJson = {
    name: name,
    version: '1.0.0',
    description: `Template: ${name}`,
    files: files
  };

  // Write to output
  const outputPath = path.join(outputDir, `${name}.json`);
  fs.writeFileSync(outputPath, JSON.stringify(registryJson, null, 2));

  console.log(`Created: ${outputPath}`);
});
```

**Run:**

```bash
node scripts/create-registry-json.js
```

This creates:

```
registry/
├── banner-hero.json
├── product-card.json
└── social-og.json
```

Upload these to `loopwind.dev/r/`

## Example Hosting Setups

### Vercel (Recommended)

**1. Create Next.js project:**

```bash
npx create-next-app@latest loopwind-registry
cd loopwind-registry
```

**2. Create API route:**

```typescript
// pages/api/r/[template].ts
import { NextApiRequest, NextApiResponse } from 'next';
import templates from '../../../data/templates.json';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const { template } = req.query;

  const templateData = templates[template as string];

  if (!templateData) {
    return res.status(404).json({ error: 'Template not found' });
  }

  res.json(templateData);
}
```

**3. Deploy:**

```bash
vercel
```

**4. Configure domain:**

Set `loopwind.dev` to point to your Vercel project.

### Cloudflare Workers

```javascript
// worker.js
const templates = {
  'banner-hero': {
    name: 'banner-hero',
    version: '1.0.0',
    files: [...]
  }
};

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const templateName = url.pathname.replace('/r/', '');

    const template = templates[templateName];

    if (!template) {
      return new Response('Not found', { status: 404 });
    }

    return new Response(JSON.stringify(template), {
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
```

### Static Files on Vercel

**1. Create JSON files:**

```
public/
└── r/
    ├── banner-hero.json
    ├── product-card.json
    └── index.json  (list of all templates)
```

**2. Add to `vercel.json`:**

```json
{
  "rewrites": [
    { "source": "/r/:template", "destination": "/r/:template.json" }
  ]
}
```

**3. Deploy:**

```bash
vercel deploy
```

## Database-Backed Registry (Advanced)

For a production registry with versioning, search, etc.:

```typescript
// API endpoint
app.get('/r/:name', async (req, res) => {
  const { name } = req.params;
  const { version } = req.query;

  const template = await db.templates.findOne({
    name,
    version: version || 'latest'
  });

  if (!template) {
    return res.status(404).json({ error: 'Template not found' });
  }

  res.json(template);
});

// Users can install specific versions
// loopwind add banner-hero@1.2.0
```

## Testing Your Registry

Once deployed, test it:

```bash
# Test the endpoint
curl https://loopwind.dev/r/banner-hero

# Should return JSON like:
{
  "name": "banner-hero",
  "version": "1.0.0",
  "files": [...]
}

# Test with CLI
loopwind add banner-hero
```

## Until Registry is Ready

**Option 1:** Tell users to use GitHub:

```bash
loopwind add github:yourusername/loopwind-templates/banner-hero
```

**Option 2:** Update README with temporary instructions:

```markdown
## Installation

Templates are currently hosted on GitHub. Install with:

\`\`\`bash
loopwind add github:loopwindcli/templates/banner-hero
\`\`\`

Official registry coming soon!
```

**Option 3:** Ship with bundled templates in the CLI package itself (see below).

## Bundled Templates (Alternative)

Include templates directly in the npm package:

**1. Create templates folder:**

```
loopwind/
├── dist/
└── bundled-templates/
    ├── banner-hero.json
    ├── product-card.json
    └── social-og.json
```

**2. Update installer to check bundled first:**

```typescript
export async function fetchTemplate(name: string) {
  // Try bundled templates first
  const bundledPath = path.join(__dirname, '../bundled-templates', `${name}.json`);

  try {
    const content = await fs.readFile(bundledPath, 'utf-8');
    return JSON.parse(content);
  } catch {
    // Fall back to registry
    return fetchFromRegistry(name);
  }
}
```

**3. Users get core templates immediately:**

```bash
npm install -g loopwind
loopwind add banner-hero  # Works offline!
```

## Recommended Approach

1. **Short term:** Bundle 3-5 core templates with the CLI
2. **Medium term:** Set up static JSON hosting on Vercel/Cloudflare
3. **Long term:** Build proper registry with database, versioning, search

This way users can use it immediately while you build out the full registry!
