#!/usr/bin/env node
// Minimal client for loopwind cloud, a stand-in for `loopwind push` / `loopwind render --cloud`.
//
//   node scripts/cloud.mjs push <loopwind-dir>              upload the whole folder (replaces the team's project)
//   node scripts/cloud.mjs templates                         list the team's templates
//   node scripts/cloud.mjs render <template> ['<props>'] [format] [out]
//   node scripts/cloud.mjs renders                           recent renders
//   node scripts/cloud.mjs create-team <name>                admin: create a team, prints its API key
//
// Env: LOOPWIND_CLOUD_URL (default http://localhost:8799/platform/api; production: https://loopwind.dev/platform/api),
//      LOOPWIND_API_KEY (create one in the dashboard), LOOPWIND_PROJECT (default "default"), LOOPWIND_ADMIN_TOKEN
import fs from 'node:fs/promises';
import path from 'node:path';

const base = process.env.LOOPWIND_CLOUD_URL || 'http://localhost:8799/platform/api';
const project = `/projects/${encodeURIComponent(process.env.LOOPWIND_PROJECT || 'default')}`;
const TEXT = new Set(['.tsx', '.ts', '.jsx', '.js', '.json', '.css', '.svg', '.md', '.txt']);
const SKIP = new Set(['node_modules', 'out', '.git']);

async function api(method, route, body, token = process.env.LOOPWIND_API_KEY) {
  const res = await fetch(base + route, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error(`HTTP ${res.status}:`, data.error ?? data);
    if (data.log) console.error(data.log);
    process.exit(1);
  }
  return data;
}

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

const [cmd, ...args] = process.argv.slice(2);
switch (cmd) {
  case 'push': {
    const files = await collect(path.resolve(args[0] ?? 'loopwind'));
    const { templates } = await api('PUT', `${project}/project`, { files });
    console.log(`Pushed ${Object.keys(files).length} files: ${templates.map((t) => t.name).join(', ') || '(no templates)'}`);
    break;
  }
  case 'templates': {
    const { templates } = await api('GET', `${project}/templates`);
    for (const t of templates) console.log(`${t.name}  (${t.files.join(', ')})`);
    break;
  }
  case 'render': {
    const [template, props = '{}', format = 'mp4', out] = args;
    const started = Date.now();
    const r = await api('POST', `${project}/render`, { template, props: JSON.parse(props), format });
    console.log(r.cached ? 'Already rendered (no container used):' : `Rendered in ${r.renderMs}ms:`, r.url);
    if (r.log) console.log(`  ${r.log}`);
    if (out) {
      await fs.writeFile(out, Buffer.from(await (await fetch(r.url)).arrayBuffer()));
      console.log(`Saved ${out} (${r.bytes} bytes, ${Date.now() - started}ms total)`);
    }
    break;
  }
  case 'renders': {
    const { renders } = await api('GET', `${project}/renders`);
    for (const r of renders) console.log(`${r.createdAt}  ${r.template}.${r.format}  ${r.cached ? 'cached' : `${r.renderMs}ms`}  ${r.url}`);
    break;
  }
  case 'create-team': {
    const r = await api('POST', '/admin/teams', { name: args[0] }, process.env.LOOPWIND_ADMIN_TOKEN);
    console.log(`Team ${r.team.name} (${r.team.id})\nAPI key (shown once): ${r.apiKey}`);
    break;
  }
  default:
    console.log('Usage: node scripts/cloud.mjs push|templates|render|renders|create-team ...');
}
