#!/usr/bin/env node
// Publish the public template gallery (website/loopwind/templates + website/src/data/templates.ts)
// to R2 so agents can search it over MCP and copy templates into their projects.
//
//   node scripts/build-library.mjs            build .library/ and upload to the deployed bucket
//   node scripts/build-library.mjs --local    upload to the local `wrangler dev` bucket instead
//   node scripts/build-library.mjs --dry      build only
//
// R2 layout: library/index.json (catalog + template.tsx source of every template, for search)
//            library/files.json  ({ <name>: { <path>: content } }: every file, binary as base64:)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const cloud = path.resolve(here, '..');
const website = path.resolve(cloud, '../website');
const templatesDir = path.join(website, 'loopwind/templates');
const outDir = path.join(cloud, '.library');
const SITE = 'https://loopwind.dev';
const TEXT = new Set(['.tsx', '.ts', '.jsx', '.js', '.json', '.css', '.svg', '.md', '.txt']);

const { templates, categories } = await import(path.join(website, 'src/data/templates.ts'));
const catalog = new Map(templates.map((t) => [t.name, t]));

async function readFiles(dir, rel = '', files = {}) {
  for (const e of await fs.readdir(path.join(dir, rel), { withFileTypes: true })) {
    if (e.name.startsWith('.')) continue;
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) await readFiles(dir, r, files);
    else {
      const buf = await fs.readFile(path.join(dir, r));
      files[r] = TEXT.has(path.extname(e.name)) ? buf.toString('utf8') : 'base64:' + buf.toString('base64');
    }
  }
  return files;
}

await fs.rm(outDir, { recursive: true, force: true });
await fs.mkdir(outDir, { recursive: true });

const index = [];
const allFiles = {};
for (const name of (await fs.readdir(templatesDir)).sort()) {
  const source = await fs.readFile(path.join(templatesDir, name, 'template.tsx'), 'utf8').catch(() => null);
  if (source === null) continue;
  const files = await readFiles(path.join(templatesDir, name));
  const entry = catalog.get(name);
  const category = categories.find((c) => c.slug === entry?.category);
  index.push({
    name,
    title: entry?.title ?? name,
    description: entry?.description ?? '',
    category: entry?.category ?? null,
    categoryTitle: category?.title ?? null,
    sub: entry?.sub ?? null,
    type: entry?.type ?? (/video\s*:\s*\{/.test(source) ? 'video' : 'image'),
    preview: entry?.mediaSrc ? SITE + entry.mediaSrc : null,
    exampleProps: entry?.props ?? {},
    // Other templates this one embeds with template('name', ...): use_template copies them too.
    uses: [...new Set([...source.matchAll(/template\(\s*['"]([\w.-]+)['"]/g)].map((m) => m[1]))].filter((n) => n !== name),
    files: Object.keys(files).sort(),
    source,
  });
  allFiles[name] = files;
}
await fs.writeFile(path.join(outDir, 'files.json'), JSON.stringify(allFiles));
await fs.writeFile(path.join(outDir, 'index.json'), JSON.stringify({ builtAt: new Date().toISOString(), templates: index }));
console.log(`Built ${index.length} templates (${index.filter((t) => catalog.has(t.name)).length} in the gallery catalog) → ${outDir}`);

const args = process.argv.slice(2);
if (args.includes('--dry')) process.exit(0);
const where = args.includes('--local') ? '--local' : '--remote';
const put = (key, file) =>
  execFileSync('npx', ['wrangler', 'r2', 'object', 'put', `loopwind-cloud-renders/${key}`, '--file', file,
    '--content-type', 'application/json', where], { cwd: cloud, stdio: ['ignore', 'ignore', 'inherit'] });
put('library/files.json', path.join(outDir, 'files.json'));
put('library/index.json', path.join(outDir, 'index.json')); // last, so the index never points at missing files
console.log(`Uploaded to R2 (${where.slice(2)})`);
