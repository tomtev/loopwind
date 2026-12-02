#!/usr/bin/env node
// Send a local loopwind project to the render service and save the result.
// Usage: node scripts/render.mjs <loopwind-dir> <template> '<props json>' [format] [out]
// Env:   LOOPWIND_CLOUD_URL (default http://localhost:8799), LOOPWIND_CLOUD_TOKEN
import fs from 'node:fs/promises';
import path from 'node:path';

const [dir, template, propsArg = '{}', format = 'mp4', out = `${template}.${format}`] = process.argv.slice(2);
if (!dir || !template) {
  console.error("Usage: node scripts/render.mjs <loopwind-dir> <template> '<props json>' [format] [out]");
  process.exit(1);
}
const base = process.env.LOOPWIND_CLOUD_URL || 'http://localhost:8799';
const token = process.env.LOOPWIND_CLOUD_TOKEN || 'dev-token';
const TEXT = new Set(['.tsx', '.ts', '.jsx', '.js', '.json', '.css', '.svg', '.md', '.txt']);
const SKIP = new Set(['node_modules', 'out', '.git']);

async function collect(root, rel = '', files = {}) {
  for (const e of await fs.readdir(path.join(root, rel), { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.name.startsWith('.')) continue;
    const r = path.join(rel, e.name);
    if (e.isDirectory()) await collect(root, r, files);
    else {
      const buf = await fs.readFile(path.join(root, r));
      files[r.split(path.sep).join('/')] = TEXT.has(path.extname(e.name)) ? buf.toString('utf8') : 'base64:' + buf.toString('base64');
    }
  }
  return files;
}

const files = await collect(path.resolve(dir));
console.log(`Sending ${Object.keys(files).length} files to ${base}/render …`);
const started = Date.now();
const res = await fetch(`${base}/render`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
  body: JSON.stringify({ files, template, props: JSON.parse(propsArg), format }),
});
if (!res.ok) {
  console.error(`HTTP ${res.status}`, await res.text());
  process.exit(1);
}
const result = await res.json();
console.log(result.cached ? 'Already rendered (no container used):' : `Rendered in ${result.renderMs}ms:`, result.url);
if (result.log) console.log(`  ${result.log}`);
const file = await fetch(result.url);
await fs.writeFile(out, Buffer.from(await file.arrayBuffer()));
console.log(`Saved ${out} (${result.bytes} bytes, ${Date.now() - started}ms total)`);
