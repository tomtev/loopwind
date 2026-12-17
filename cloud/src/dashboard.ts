/** The dashboard (server-rendered HTML): sign-in, teams, projects, templates, keys, members, billing, MCP consent. */
import { ASSET_LIMITS, assetJson, assetUrl, assetUsage, deleteAsset, listAssets, storeAsset } from './lib/assets';
import agentLogos from '../../website/src/data/agent-logos.json';
import { type JobRow, cancelJob, createJob, getJob, jobJson, jobProgress, stageLabel, teamJobs } from './jobs';
import { AuthorizationError, CimdFetchError } from '@cloudflare/workers-oauth-provider';
import { decideLogin, findLogin, listCliTokens, revokeCliToken } from './lib/cli-auth';
import { PLANS, PRICING, balance, formatBalance, billingEnabled, isMetered, checkoutUrl, formatUsd, planFor, portalUrl, recentGrants, topupUrl, usage } from './lib/billing';
import { type Env, type Project, type Role, type Team, type User, HttpError } from './lib/env';
import { type Raw, esc, formatBytes, html, logo, page, raw, redirect, teamAvatar, timeAgo } from './lib/html';
import { loadLibrary, search } from './lib/library';
import { projectZipResponse } from './lib/zip';
import { loadBundle } from './lib/project';
import { effectiveFiles, loadTeamConfig, saveTeamConfig } from './lib/theme';
import {
  acceptInvite, atLeast, createApiKey, createInvite, createProject, createTeam, deleteProject, findInvite, getProject, listApiKeys,
  listInvites, listMembers, listProjects, membership, removeMember, renameTeam, requireRole, revokeApiKey, revokeInvite, setRole,
  teamsForUser,
} from './lib/teams';
import { templateInfo } from './lib/template-meta';
import { propsForm, propsFromForm } from './lib/props-form';
import { configFromThemeForm, themeForm } from './lib/theme-form';
import { currentUser, endSession, githubCallback, githubEnabled, githubRedirect, safeNext, startSession, upsertUser, cookie, LAST_TEAM_COOKIE, lastTeamFirst, lastTeamSlug } from './lib/users';
import { type RenderResult, copyProjectTemplate, saveProjectConfig, deleteTemplate, describeTemplates, parseProps, recentRenders, renderTemplate, useLibraryTemplate, type RenderRow } from './render';

interface Ctx {
  req: Request;
  env: Env;
  url: URL;
  user: User;
  teams: (Team & { role: Role })[];
  team: Team;
  role: Role;
  /** Sidebar data: the 5 most recently used projects and recent render jobs. */
  side: { projects: { slug: string; name: string }[]; jobs: JobRow[] };
}

// ── Layout ───────────────────────────────────────────────────────────────────

const WORKSPACE_NAV = [
  { id: 'assets', label: 'Assets', href: '/assets' },
  { id: 'connect', label: 'Connect (MCP & API)', href: '/connect' },
  { id: 'keys', label: 'API keys', href: '/keys' },
];

const TEAM_NAV = [
  { id: 'members', label: 'Members', href: '/members' },
  { id: 'billing', label: 'Usage & billing', href: '/billing' },
  { id: 'settings', label: 'Settings', href: '/settings' },
];

async function sideData(env: Env, teamId: string): Promise<Ctx['side']> {
  const [projects, jobs] = await Promise.all([
    env.DB.prepare(`SELECT p.slug, p.name FROM projects p
      LEFT JOIN (SELECT project_id, MAX(created_at) AS last FROM renders WHERE team_id = ? GROUP BY project_id) r ON r.project_id = p.id
      WHERE p.team_id = ? ORDER BY COALESCE(r.last, p.created_at) DESC LIMIT 5`).bind(teamId, teamId).all<{ slug: string; name: string }>(),
    teamJobs(env, teamId, { recentMs: 0, limit: 100 }), // active jobs only, for the Renders badge
  ]);
  return { projects: projects.results, jobs };
}

function jobRow(base: string, j: JobRow): Raw {
  const pct = Math.round(jobProgress(j) * 100);
  return html`<a class="job job-${j.status}" data-job="${j.id}" href="${base}/p/${j.project_slug ?? 'default'}/t/${j.template}?${j.status === 'done' && j.render_key ? `r=${encodeURIComponent(j.render_key)}` : `job=${j.id}`}">
    <span class="spread"><span class="job-name">${j.template}</span><span class="dim job-stage">${stageLabel(j)}</span></span>
    <span class="bar"><span style="width:${j.status === 'running' || j.status === 'done' ? pct : 0}%"></span></span></a>`;
}

/** Sidebar "Renders" badge: spinner + count while jobs are queued or running; polls until they finish. */
function rendersBadge(c: Ctx, base: string): Raw {
  const active = c.side.jobs.filter((j) => j.status === 'queued' || j.status === 'running').length;
  return html`<span class="badge" id="jobs-badge" data-src="${base}/jobs/active" ${active ? '' : 'hidden'}><span class="spinner"></span><span id="jobs-count">${active}</span></span>
<script>
(() => {
  // Runs on every page (also when swapped in without a reload): one poller and listener per tab.
  const el = (id) => document.getElementById(id);
  const tick = window.__lwBadgeTick ??= async () => {
    clearTimeout(window.__lwBadgeTimer);
    const badge = el('jobs-badge'), count = el('jobs-count');
    if (!badge) return;
    let n = Number(count.textContent);
    try { n = (await (await fetch(badge.dataset.src, { cache: 'no-store' })).json()).active; } catch {}
    const b = el('jobs-badge'), c = el('jobs-count');
    if (!b) return;
    c.textContent = n; b.hidden = !n;
    if (n) window.__lwBadgeTimer = setTimeout(tick, 2000);
  };
  if (!window.__lwBadgeListen) {
    window.__lwBadgeListen = true;
    window.addEventListener('lw:job', () => {
      const b = el('jobs-badge'), c = el('jobs-count');
      if (b) { b.hidden = false; c.textContent = Math.max(1, Number(c.textContent)); }
      clearTimeout(window.__lwBadgeTimer); window.__lwBadgeTimer = setTimeout(tick, 1500);
    });
  }
  clearTimeout(window.__lwBadgeTimer);
  if (!el('jobs-badge').hidden) window.__lwBadgeTimer = setTimeout(tick, 2000);
})();
</script>`;
}


function shell(c: Ctx, active: string, title: string, body: Raw, status = 200): Response {
  const base = `/platform/${c.team.slug}`;
  const currentProject = c.url.pathname.match(/^\/platform\/[\w-]+\/p\/([\w-]+)/)?.[1];
  return page(html`
<div class="shell">
  <header class="site-header">
    ${logo}
    <nav class="site-nav" aria-label="Primary">
      <a href="/gallery">Templates</a>
      <a href="/use-cases">Use cases</a>
      <a href="/platform/?about" aria-current="true">Cloud</a>
      <a href="/platform/pricing/">Pricing</a>
      <a href="/getting-started">Docs</a>
    </nav>
    <div class="user">
      ${c.user.avatar_url ? html`<img src="${c.user.avatar_url}" alt="">` : ''}
      <span class="user-name">${c.user.name ?? c.user.email}</span>
      <form method="post" action="/platform/logout"><button class="btn ghost sm">Sign out</button></form>
    </div>
    <button type="button" class="btn team-toggle" aria-expanded="false" aria-controls="team-nav">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
      Menu
    </button>
  </header>
  <aside class="side" id="team-nav" aria-label="Team navigation">
    <details class="team-switch">
      <summary>${teamAvatar(c.team)}<span class="team-name">${c.team.name}</span><span class="dim small">${c.team.plan === 'base' ? 'Base' : ''}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m7 15 5 5 5-5M7 9l5-5 5 5"/></svg></summary>
      <div class="team-menu">
        ${c.teams.map((t) => html`<a href="/platform/${t.slug}" class="${t.id === c.team.id ? 'on' : ''}"><span class="row" style="gap:8px;min-width:0">${teamAvatar(t, 18)}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${t.name}</span></span>${t.id === c.team.id ? html`<span aria-hidden="true">✓</span>` : ''}</a>`)}
        <a href="/platform/new" class="dim">+ New team</a>
      </div>
    </details>
    <nav class="nav" aria-label="Workspace">
      <a href="${base}" class="${active === 'projects' && !currentProject ? 'on' : ''}">Projects</a>
      ${c.side.projects.map((p) => html`<a href="${base}/p/${p.slug}" class="sub ${p.slug === currentProject ? 'on' : ''}">${p.name}</a>`)}
      <a href="${base}/renders" class="spread ${active === 'renders' ? 'on' : ''}"><span>Renders</span>${rendersBadge(c, base)}</a>
      ${WORKSPACE_NAV.map((n) => html`<a href="${base}${n.href}" class="${n.id === active ? 'on' : ''}">${n.label}</a>`)}
    </nav>
    <nav class="nav nav-team" aria-label="Team">
      ${TEAM_NAV.map((n) => html`<a href="${base}${n.href}" class="${n.id === active ? 'on' : ''}">${n.label}</a>`)}
      <a href="/platform/cli">CLI devices</a>
    </nav>
  </aside>
  <main class="main">${body}</main>
</div>`, { title, status });
}

function bare(title: string, body: Raw, status = 200, headers?: HeadersInit): Response {
  return page(html`<div class="center"><div class="auth">${logo}${body}</div></div>`, { title, status, headers });
}

const errorBox = (msg: string | null | undefined) => (msg ? html`<div class="notice err">${msg}</div>` : '');
const okBox = (msg: string | null | undefined) => (msg ? html`<div class="notice">${msg}</div>` : '');

function mediaTag(url: string, format: string, controls = true): Raw {
  return ['mp4'].includes(format)
    ? html`<video src="${url}" autoplay loop muted playsinline ${controls ? 'controls' : ''}></video>`
    : html`<img src="${url}" alt="">`;
}

// ── Pages ────────────────────────────────────────────────────────────────────

async function projectsPage(c: Ctx, error?: string): Promise<Response> {
  const [projects, use] = await Promise.all([listProjects(c.env, c.team.id), usage(c.env, c.team.id)]);
  const [bundles, latest, library] = await Promise.all([
    Promise.all(projects.map(async (p) => describeTemplates((await loadBundle(c.env, p.id)).files).map((t) => t.name))),
    // The newest render of every template, for the tiles' thumbnails.
    c.env.DB.prepare(`SELECT project_id, template, render_key, format FROM (
        SELECT project_id, template, render_key, format, ROW_NUMBER() OVER (PARTITION BY project_id, template ORDER BY created_at DESC) AS n
        FROM renders WHERE team_id = ? AND failed = 0) WHERE n = 1`).bind(c.team.id).all<{ project_id: string; template: string; render_key: string; format: string }>(),
    loadLibrary(c.env).catch(() => []),
  ]);
  const rendered = new Map(latest.results.map((r) => [`${r.project_id}/${r.template}`, r]));
  const previews = new Map(library.filter((t) => t.preview).map((t) => [t.name, t.preview!]));
  const thumbs = projects.map((p, i) => bundles[i].slice(0, 6).map((name) => {
    const r = rendered.get(`${p.id}/${name}`);
    if (r) return { name, url: `/platform/v/${r.render_key}`, video: r.format === 'mp4' };
    const preview = previews.get(name);
    return { name, url: preview ?? null, video: !!preview && /\.(mp4|webm)$/.test(preview) };
  }));
  const renders = await recentRenders(c.env, { teamId: c.team.id }, 6);
  return shell(c, 'projects', 'Projects', html`
<div class="head"><div><h1>${c.team.name}</h1><p class="muted">Each project is a folder of templates that can use each other.</p></div></div>
${errorBox(error)}
<div class="grid" style="margin-bottom:28px">
  <div class="card"><div class="muted small">Renders this month</div><div class="stat">${use.renders}</div>
    <div class="dim small">${use.cached} more served from cache (free)</div></div>
  <div class="card"><div class="muted small">Spent this month</div><div class="stat">${isMetered(c.env, c.team) ? formatUsd(use.spentMicros) : `${use.renderSeconds}s`}</div><div class="dim small">${use.renderSeconds}s render time · ${formatBytes(use.bytes)}</div></div>
  <div class="card"><div class="muted small">Credit left</div><div class="stat">${isMetered(c.env, c.team) ? formatBalance(balance(c.team)) : 'Unlimited'}</div><a class="small muted" href="/platform/${c.team.slug}/billing">Usage & billing →</a></div>
</div>
<div class="spread" style="margin-bottom:12px"><h2 style="margin:0">Projects</h2>
  ${atLeast(c.role, 'admin') ? html`<form method="post" action="/platform/${c.team.slug}/projects" class="inline"><input name="name" placeholder="New project name" required style="width:220px"><button class="btn">Create</button></form>` : ''}
</div>
<div class="grid" style="margin-bottom:32px">
  ${projects.map((p, i) => html`<a class="card tpl" href="/platform/${c.team.slug}/p/${p.slug}">
    <div class="thumbs">${thumbs[i].length ? thumbs[i].map((t) => html`<div class="thumb" title="${t.name}">${t.url ? (t.video ? html`<video src="${t.url}" autoplay loop muted playsinline preload="metadata"></video>` : html`<img src="${t.url}" alt="${t.name}" loading="lazy">`) : html`<span class="dim small">${t.name}</span>`}</div>`) : html`<div class="thumb empty"><span class="dim small">No templates yet</span></div>`}</div>
    <div class="spread"><strong>${p.name}</strong><span class="pill">${bundles[i].length} template${bundles[i].length === 1 ? '' : 's'}</span></div><span class="dim mono">${p.slug}</span></a>`)}
</div>
<h2>Recent renders</h2>
${rendersTable(c, renders)}
`);
}

function jobsList(c: Ctx, jobs: JobRow[]): Raw {
  const base = `/platform/${c.team.slug}`;
  if (!jobs.length) return html`<p class="muted">No renders in the last 24 hours.</p>`;
  return html`${jobs.map((j) => {
    const live = j.status === 'queued' || j.status === 'running';
    const media = j.status === 'done' && j.render_key ? `/platform/v/${j.render_key}` : null;
    const isVideo = /\.(mp4|webm)$/.test(j.render_key ?? '');
    return html`<div class="card job-card job-${j.status}">
      <a class="job-thumb" href="${media ?? `${base}/p/${j.project_slug ?? 'default'}/t/${j.template}?job=${j.id}`}" ${media ? 'target="_blank"' : ''}>
        ${media ? (isVideo ? html`<video src="${media}" autoplay loop muted playsinline preload="metadata"></video>` : html`<img src="${media}" alt="${j.template}" loading="lazy">`)
          : html`<span class="dim small">${j.status === 'failed' ? 'Failed' : j.status === 'cancelled' ? 'Cancelled' : live ? html`<span class="spinner"></span>` : ''}</span>`}
      </a>
      <div class="job-body">
        <div class="spread">${jobRow(base, j)}
          ${live && !j.cancel_requested ? html`<form method="post" action="${base}/jobs/${j.id}/cancel"><button class="btn sm">Cancel</button></form>` : html`<span class="dim small">${timeAgo(j.finished_at ?? j.created_at)}</span>`}</div>
        ${j.status === 'failed' && j.error ? html`<div class="small" style="color:#f87171">${j.error}</div>` : ''}
      </div>
    </div>`;
  })}`;
}

async function rendersPage(c: Ctx): Promise<Response> {
  const base = `/platform/${c.team.slug}`;
  const [jobs, renders] = await Promise.all([
    teamJobs(c.env, c.team.id, { recentMs: 24 * 60 * 60 * 1000, limit: 30 }),
    recentRenders(c.env, { teamId: c.team.id }, 30),
  ]);
  return shell(c, 'renders', 'Renders', html`
<div class="head"><div><h1>Renders</h1><p class="muted">Renders run in the background: leave any page and they keep going.</p></div></div>
<h2>Jobs <span class="dim small">last 24 hours</span></h2>
<div class="stack" id="jobs-list" data-src="${base}/renders/list" style="gap:8px;margin-bottom:32px">${jobsList(c, jobs)}</div>
<script>
(() => {
  const list = document.getElementById('jobs-list');
  const live = () => list.querySelector('.job-queued, .job-running');
  async function tick() {
    if (!list.isConnected) return; // navigated away
    try { const r = await fetch(list.dataset.src, { cache: 'no-store' }); if (r.ok) list.innerHTML = await r.text(); } catch {}
    if (live()) setTimeout(tick, 1500);
  }
  if (live()) setTimeout(tick, 1500);
})();
</script>
<h2>Recent renders</h2>
${rendersTable(c, renders)}
`);
}

function rendersTable(c: Ctx, rows: RenderRow[]): Raw {
  if (!rows.length) return html`<p class="muted">No renders yet. Render from a template page, the API or an agent over MCP.</p>`;
  return html`<table><tr><th>Template</th><th>Project</th><th>Format</th><th>Time</th><th>Size</th><th>Via</th><th>When</th><th></th></tr>
  ${rows.map((r) => html`<tr>
    <td><a href="/platform/${c.team.slug}/p/${r.project_slug ?? 'default'}/t/${r.template}">${r.template}</a></td>
    <td class="dim">${r.project_slug ?? '—'}</td><td class="mono">${r.format}</td>
    <td>${r.cached ? html`<span class="pill ok">cached</span>` : r.render_ms ? `${(r.render_ms / 1000).toFixed(1)}s` : '—'}${r.cost_micros ? html` <span class="dim">· ${formatUsd(r.cost_micros)}</span>` : ''}</td>
    <td class="dim">${formatBytes(r.bytes)}</td><td class="dim">${r.source ?? 'api'}</td><td class="dim">${timeAgo(r.created_at)}</td>
    <td><a class="btn sm" href="/platform/v/${r.render_key}" target="_blank">Open</a></td></tr>`)}
  </table>`;
}

async function projectPage(c: Ctx, project: Project, notice?: string, configError?: string): Promise<Response> {
  const [{ files }, teamTheme] = await Promise.all([loadBundle(c.env, project.id), loadTeamConfig(c.env, c.team.id)]);
  const templates = describeTemplates(files);
  const renders = await recentRenders(c.env, { projectId: project.id }, 50);
  const latest = new Map<string, RenderRow>();
  for (const r of renders) if (!r.detached && !latest.has(r.template)) latest.set(r.template, r);
  const base = `/platform/${c.team.slug}/p/${project.slug}`;
  return shell(c, 'projects', project.name, html`
<div class="head"><div><div class="dim small"><a href="/platform/${c.team.slug}">Projects</a> /</div><h1>${project.name}</h1></div>
  <div class="row">${templates.length ? html`<a class="btn" href="${base}/download" download>Download .zip</a>` : ''}<a class="btn warm" href="/platform/${c.team.slug}/library?project=${project.slug}">Add from gallery</a></div></div>
${okBox(notice)}
${templates.length ? html`<div class="grid" style="margin-bottom:32px">${templates.map((t) => {
    const r = latest.get(t.name);
    return html`<a class="card tpl" href="${base}/t/${t.name}">
      <div class="media">${r ? mediaTag(`/platform/v/${r.render_key}`, r.format, false) : html`<span class="dim small">Not rendered yet</span>`}</div>
      <div class="spread"><strong>${t.name}</strong><span class="pill">${t.type ?? 'image'}</span></div>
      <span class="dim small">${t.width && t.height ? `${t.width}×${t.height}` : ''}${t.duration ? ` · ${t.duration}s` : ''} · ${t.props.length} props</span>
    </a>`;
  })}</div>` : html`<div class="card" style="margin-bottom:28px"><h2>No templates yet</h2>
    <p class="muted">Start from the <a href="/platform/${c.team.slug}/library?project=${project.slug}">gallery</a>, ask an agent over MCP, or push a local folder:</p>
    <pre>LOOPWIND_PROJECT=${project.slug} node cloud/scripts/cloud.mjs push ./loopwind</pre></div>`}
${themeForm(`${base}/config`, files['loopwind.json'], configError, false, teamTheme ?? '{}')}
<h2>Renders</h2>
${rendersTable(c, renders.slice(0, 15))}
${atLeast(c.role, 'admin') && project.slug !== 'default' ? html`<form method="post" action="${base}/delete" style="margin-top:40px" onsubmit="return confirm('Delete this project and its templates? Rendered files stay online.')"><button class="btn danger sm">Delete project</button></form>` : ''}
`);
}

/** Live progress for one job (template page). Polls the job; on success shows the render. */
function jobCard(c: Ctx, j: JobRow): Raw {
  const base = `/platform/${c.team.slug}`;
  const pct = Math.round(jobProgress(j) * 100);
  const failed = j.status === 'failed' || j.status === 'cancelled';
  return html`<div class="card small stack job-${j.status}" id="job-card" data-src="${base}/jobs/${j.id}.json" data-cancel="${base}/jobs/${j.id}/cancel">
  <div class="spread"><strong id="job-label">${stageLabel(j)}</strong><span class="dim" id="job-pct">${failed ? '' : `${pct}%`}</span></div>
  <span class="bar"><span id="job-bar" style="width:${pct}%"></span></span>
  <div class="spread"><span class="dim small" id="job-note">${j.status === 'queued' ? 'Waiting for a renderer…' : failed ? (j.error ?? '') : 'You can leave this page: the render keeps going and shows up in the sidebar.'}</span>
    ${failed ? '' : html`<button type="button" class="btn sm" id="job-cancel">Cancel</button>`}</div>
  ${j.log && j.status === 'failed' ? html`<pre style="max-height:220px;margin:0">${j.log}</pre>` : ''}
</div>
<script>
(() => {
  const card = document.getElementById('job-card');
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  document.getElementById('job-cancel')?.addEventListener('click', async (e) => {
    e.target.disabled = true; e.target.textContent = 'Cancelling…';
    await fetch(card.dataset.cancel, { method: 'POST', headers: { accept: 'application/json' } });
  });
  window.dispatchEvent(new Event('lw:job'));
  async function tick() {
    if (!card.isConnected) return; // navigated away
    let j;
    try { j = await (await fetch(card.dataset.src)).json(); } catch { return setTimeout(tick, 2000); }
    card.className = 'card small stack job-' + j.status;
    set('job-label', j.label);
    const pct = Math.round(j.progress * 100);
    document.getElementById('job-bar').style.width = pct + '%';
    if (j.status === 'done') { const u = location.pathname + '?r=' + encodeURIComponent(j.renderKey); window.lwNavigate ? lwNavigate(u, { replace: true, scroll: false }) : location.replace(u); return; }
    if (j.status === 'failed' || j.status === 'cancelled') { window.lwNavigate ? lwNavigate(location.href, { replace: true, scroll: false }) : location.reload(); return; }
    set('job-pct', pct + '%');
    set('job-note', j.status === 'queued' ? 'Waiting for a renderer…' : 'You can leave this page: the render keeps going and shows up in the sidebar.');
    setTimeout(tick, 1000);
  }
  if (${raw(String(j.status === 'queued' || j.status === 'running'))}) setTimeout(tick, 800);
})();
</script>`;
}

/** The API request body that reproduces a dashboard render; pretty-printed once it gets long. */
function apiRenderBody(template: string, props: Record<string, unknown>, format: string | undefined, optimize: boolean): string {
  const body: Record<string, unknown> = { template, props, ...(format ? { format } : {}), ...(optimize ? { optimize: true } : {}) };
  const one = JSON.stringify(body);
  return one.length > 90 ? JSON.stringify(body, null, 2) : one;
}
/** Single-quoted for the shell: ' becomes '\''. */
const shellQuote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;

async function templatePage(c: Ctx, project: Project, name: string, opts: { values?: Record<string, unknown>; result?: RenderResult; error?: string; log?: string; format?: string; shownKey?: string; projects?: Project[]; job?: JobRow; optimize?: boolean } = {}): Promise<Response> {
  const [{ files }, projects] = await Promise.all([loadBundle(c.env, project.id), listProjects(c.env, c.team.id)]);
  opts.projects = projects;
  const source = files[`templates/${name}/template.tsx`];
  if (!source) throw new HttpError(404, `Template not found: ${name}`);
  const info = templateInfo(source);
  const renders = await recentRenders(c.env, { projectId: project.id, template: name }, 12);
  const formats = info.type === 'video' ? ['mp4', 'gif'] : ['png', 'jpg', 'webp', 'svg'];
  const shown = opts.result ? { url: opts.result.url, format: opts.result.format } : opts.shownKey ? { url: `/platform/v/${opts.shownKey}`, format: opts.format ?? '' } : renders[0] ? { url: `/platform/v/${renders[0].render_key}`, format: renders[0].format } : null;
  const base = `/platform/${c.team.slug}/p/${project.slug}`;
  const others = Object.keys(files).filter((p) => p.startsWith(`templates/${name}/`) && !p.endsWith('/template.tsx')).map((p) => p.slice(`templates/${name}/`.length));

  return shell(c, 'projects', name, html`
<div class="head"><div><div class="dim small"><a href="/platform/${c.team.slug}">Projects</a> / <a href="${base}">${project.name}</a> /</div><h1>${name}</h1>
  <p class="muted small">${info.type ?? 'image'}${info.width ? ` · ${info.width}×${info.height}` : ''}${info.duration ? ` · ${info.duration}s at ${info.fps}fps` : ''}</p></div></div>
${errorBox(opts.error)}
${opts.log ? html`<pre style="margin-bottom:18px;max-height:220px">${opts.log}</pre>` : ''}
<div class="split">
  <form method="post" action="${base}/t/${name}/render" class="card stack" id="render-form" data-props="${base}/t/${name}/props">
    <div class="spread"><h2 style="margin:0">Props</h2><span class="dim small">from meta.props and defaults</span></div>
    ${propsForm(info.props, opts.values ?? {})}
    <div class="row render-bar" style="justify-content:flex-end">
${info.type !== 'video' ? html`<label class="check small muted" title="Re-compress the image with Cloudflare Images: smaller file, same size"><input type="checkbox" name="optimize" value="1" ${opts.optimize ? 'checked' : ''}> Optimize</label>` : ''}
      <select name="format" style="width:auto">${formats.map((f) => html`<option ${f === opts.format ? 'selected' : ''}>${f}</option>`)}</select>
      <button class="btn warm" onclick="this.textContent='Rendering…'">Render</button>
    </div>
    <span class="render-bar-end" aria-hidden="true"></span>
  </form>
  <script>
    // The Render bar sticks to the bottom of the window; fade the fields above it while more are below.
    (() => {
      const bar = document.querySelector('.render-bar'), end = document.querySelector('.render-bar-end');
      if (!bar || !end) return;
      new IntersectionObserver(([e]) => bar.classList.toggle('stuck', !e.isIntersecting)).observe(end);
    })();
  </script>
  <div class="stack preview-col">
    <div class="media" style="${info.width && info.height ? `aspect-ratio:${info.width}/${info.height};--ar:${info.width}/${info.height}` : ''}">${shown ? mediaTag(shown.url, shown.format) : html`<span class="dim small">Render to see a preview</span>`}</div>
    ${opts.job ? jobCard(c, opts.job) : ''}
    ${opts.result ? html`<div class="card small"><div class="spread"><span>${opts.result.cached ? html`<span class="pill ok">cached</span> Already rendered, no container used.` : `Rendered in ${((opts.result.renderMs ?? 0) / 1000).toFixed(1)}s${opts.result.costMicros ? ` · ${formatUsd(opts.result.costMicros)}` : ''}`}</span><span class="dim">${formatBytes(opts.result.bytes)}</span></div>
      <div class="secret" style="margin-top:10px"><code>${opts.result.url}</code><button type="button" class="btn sm" onclick="navigator.clipboard.writeText('${esc(opts.result.url)}')">Copy</button></div></div>` : ''}
    ${renders.length ? html`<div class="card small history"><h2>History</h2><div class="history-list">${renders.map((r) => {
      const props = Object.entries(parseProps(r.props));
      return html`<div class="history-row${r.render_key === opts.shownKey ? ' on' : ''}">
        <div class="spread"><a class="mono" href="/platform/v/${r.render_key}" target="_blank">${r.render_key.slice(0, 10)}….${r.format}</a><span class="dim">${r.cached ? 'cached' : ''} ${timeAgo(r.created_at)}</span></div>
        <div class="spread"><span class="dim mono props-line" title="${JSON.stringify(Object.fromEntries(props), null, 1)}">${props.length ? props.map(([k, v]) => `${k}=${typeof v === 'string' ? v : JSON.stringify(v)}`).join(' · ') : r.props === null ? '' : 'defaults'}</span>${r.props !== null ? html`<a class="small use-props" href="${base}/t/${name}?r=${encodeURIComponent(r.render_key)}">Use these props</a>` : ''}</div>
      </div>`;
    })}</div></div>` : ''}
  </div>
</div>
<details style="margin-top:28px"><summary class="muted" style="cursor:pointer">Source${others.length ? ` (+ ${others.join(', ')})` : ''}</summary><pre style="margin-top:10px;max-height:520px">${source}</pre></details>
<details style="margin-top:12px"><summary class="muted" style="cursor:pointer">Render from the API</summary><p class="dim small" style="margin:8px 0 0">The props set in the form above (values equal to the default are left out), so this renders exactly what Render does.</p><pre style="margin-top:10px">curl -X POST ${c.url.origin}/platform/api/projects/${project.slug}/render \\
  -H "Authorization: Bearer $LOOPWIND_API_KEY" \\
  -H "content-type: application/json" \\
  -d <span id="api-body">${shellQuote(apiRenderBody(name, opts.values ?? {}, opts.format ?? formats[0], !!opts.optimize && info.type !== 'video'))}</span></pre></details>
<script>
  // Keep the curl example in step with the form: the server canonicalizes props exactly as Render does.
  (() => {
    const form = document.getElementById('render-form'), out = document.getElementById('api-body');
    if (!form || !out) return;
    let timer, seq = 0;
    const update = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const id = ++seq;
        try {
          const r = await fetch(form.dataset.props, { method: 'POST', body: new FormData(form) });
          if (!r.ok || id !== seq || !out.isConnected) return;
          out.textContent = (await r.json()).shell;
        } catch {}
      }, 250);
    };
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    // List add / remove / reorder buttons change the form without an input event.
    form.addEventListener('click', (e) => { if (e.target.closest('[data-list-add],[data-list-remove],[data-list-move]')) setTimeout(update); });
    update();
  })();
</script>
${opts.projects && opts.projects.length > 1 ? html`<form method="post" action="${base}/t/${name}/copy" class="inline" style="margin-top:28px">
  <span class="muted small">Copy to</span>
  <select name="to" style="width:auto">${opts.projects.filter((p) => p.id !== project.id).map((p) => html`<option value="${p.slug}">${p.name}</option>`)}</select>
  <input name="as" placeholder="${name}" style="width:180px"><button class="btn">Copy</button></form>` : ''}
${atLeast(c.role, 'admin') ? html`<form method="post" action="${base}/t/${name}/delete" style="margin-top:32px" onsubmit="return confirm('Delete ${esc(name)}?')"><button class="btn danger sm">Delete template</button></form>` : ''}
`);
}

async function libraryPage(c: Ctx, notice?: string, error?: string): Promise<Response> {
  const q = c.url.searchParams.get('q') ?? '';
  const type = c.url.searchParams.get('type') ?? '';
  const projects = await listProjects(c.env, c.team.id);
  const target = c.url.searchParams.get('project') ?? projects[0]?.slug ?? 'default';
  const all = (await loadLibrary(c.env)).filter((t) => !type || t.type === type);
  const results = q ? search(all, q, 60) : all;
  return shell(c, 'library', 'Template gallery', html`
<div class="head"><div><h1>Template gallery</h1><p class="muted">${all.length} templates to start from. Agents search the same gallery over MCP.</p></div></div>
${okBox(notice)}${errorBox(error)}
<form class="row" style="margin-bottom:20px">
  <input name="q" value="${q}" placeholder="Search: countdown, vertical ad, morph, app store…" style="flex:1;min-width:240px">
  <select name="type" style="width:auto"><option value="">All</option><option ${type === 'video' ? 'selected' : ''}>video</option><option ${type === 'image' ? 'selected' : ''}>image</option></select>
  <input type="hidden" name="project" value="${target}"><button class="btn">Search</button>
</form>
${all.length === 0 ? html`<div class="notice">The gallery isn't published to this server yet: run <code>node scripts/build-library.mjs</code>.</div>` : ''}
<div class="grid">
${results.map((t) => html`<div class="card tpl">
  <div class="media">${t.preview ? (t.type === 'video' ? html`<video src="${t.preview}" muted loop playsinline preload="metadata" onmouseenter="this.play()" onmouseleave="this.pause()"></video>` : html`<img src="${t.preview}" loading="lazy" alt="">`) : ''}</div>
  <div class="spread"><strong>${t.title}</strong><span class="pill">${t.type}</span></div>
  <span class="muted small">${t.description}</span>
  ${atLeast(c.role, 'member') ? html`<form method="post" action="/platform/${c.team.slug}/library/use" class="row" style="margin-top:auto">
    <input type="hidden" name="name" value="${t.name}">
    <select name="project" style="flex:1">${projects.map((p) => html`<option value="${p.slug}" ${p.slug === target ? 'selected' : ''}>${p.name}</option>`)}</select>
    <button class="btn sm">Add</button></form>` : ''}
</div>`)}
</div>`);
}

// Agents shown on the Connect page (the same logo set as the website's "Works well with" row).
const AGENT_LOGOS = agentLogos.filter((l) => l.id !== 'claude');

/** A prompt for any agent: connect the MCP server (or explain how), then use it. */
function agentPrompt(c: Ctx, mcp: string): string {
  return `Connect the loopwind MCP server so you can make images and videos for our team "${c.team.name}".

MCP server (remote, Streamable HTTP, OAuth sign-in): ${mcp}

1. Add it as a remote MCP server named "loopwind". If you can't add MCP servers yourself, tell me the exact steps for this app (for example: Claude Code: "claude mcp add --transport http loopwind ${mcp}"; Claude.ai, ChatGPT and other chat apps: add a custom connector with the URL above).
2. Sign in when the browser opens and pick the team "${c.team.name}".
3. Load the "loopwind" skill (skill://loopwind/SKILL.md), or call get_template_guide, to learn how templates work.
4. Then ask me what to make. Start from a gallery template with search_templates, adapt it with save_template, and render it with render. Share the link you get back.`;
}

function connectPage(c: Ctx): Response {
  const mcp = `${c.url.origin}/platform/mcp`;
  return shell(c, 'connect', 'Connect', html`
<div class="head"><div><h1>Connect agents and apps</h1><p class="muted">Agents use the MCP server to find templates, edit them and render videos for ${c.team.name}.</p></div></div>
<div class="stack">
  <div class="card stack prompt-card">
    <div class="spread"><div><h2 style="margin:0">Give your agent this prompt</h2>
      <p class="muted small" style="margin:4px 0 0">It connects the loopwind MCP server for ${c.team.name} and gets started.</p></div>
      <button class="btn warm" id="copy-prompt" type="button">Copy prompt</button></div>
    <details><summary>Show prompt</summary><pre id="agent-prompt" style="margin:10px 0 0;white-space:pre-wrap;overflow-wrap:anywhere">${agentPrompt(c, mcp)}</pre></details>
    <div class="agent-row">${AGENT_LOGOS.map((l) => html`<span class="agent-chip" title="${l.name}">${raw(l.svg)}<span>${l.name}</span></span>`)}</div>
  </div>
  <script>
    document.getElementById('copy-prompt').addEventListener('click', async (e) => {
      await navigator.clipboard.writeText(document.getElementById('agent-prompt').textContent);
      e.target.textContent = 'Copied'; setTimeout(() => (e.target.textContent = 'Copy prompt'), 1500);
    });
  </script>
  <div class="card stack"><h2 style="margin:0">MCP server</h2>
    <div class="secret"><code>${mcp}</code><button class="btn sm" onclick="navigator.clipboard.writeText('${esc(mcp)}')">Copy</button></div>
    <p class="muted small" style="margin:0">Add it as a remote MCP server. You'll sign in here and pick a team; no key to paste.</p>
    <div><div class="muted small" style="margin-bottom:6px">Claude Code</div><pre>claude mcp add --transport http loopwind ${mcp}</pre></div>
    <div><div class="muted small" style="margin-bottom:6px">Claude.ai / Claude Desktop</div><p class="small" style="margin:0">Settings → Connectors → Add custom connector → paste the URL above.</p></div>
    <div><div class="muted small" style="margin-bottom:6px">Cursor (.cursor/mcp.json)</div><pre>${JSON.stringify({ mcpServers: { loopwind: { url: mcp } } }, null, 2)}</pre></div>
    <div><div class="muted small" style="margin-bottom:6px">Headless agents: use an <a href="/platform/${c.team.slug}/keys">API key</a> instead of OAuth</div><pre>claude mcp add --transport http loopwind ${mcp} --header "Authorization: Bearer lw_…"</pre></div>
    <div class="muted small">Tools: search_templates · get_template · get_template_guide · list_projects · create_project · list_templates · use_template · save_template · delete_template · render · get_render_job · cancel_render_job · list_renders</div>
    <div class="muted small">Skill: <span class="mono">loopwind</span> (<span class="mono">skill://loopwind/SKILL.md</span>) via the MCP Skills extension: how to write templates, plus the gallery catalog. Clients without skills support get the same guide from <span class="mono">get_template_guide</span>.</div>
  </div>
  <div class="card stack"><h2 style="margin:0">HTTP API</h2>
    <pre>curl -X POST ${c.url.origin}/platform/api/projects/default/render \\
  -H "Authorization: Bearer $LOOPWIND_API_KEY" \\
  -d '{"template": "countdown", "props": {"from": 5}}'

# → { "url": "${c.url.origin}/platform/v/3f9a…e72b.mp4", "cached": false }</pre>
    <p class="muted small" style="margin:0">Also: GET /projects · GET /projects/:p/templates · GET|PUT|DELETE /projects/:p/templates/:name · POST /projects/:p/templates {"from": "…"} · GET /library?q=… · GET /me</p>
  </div>
</div>`);
}

async function assetsPage(c: Ctx, notice?: string, error?: string): Promise<Response> {
  const [rows, use] = await Promise.all([listAssets(c.env, c.team.id), assetUsage(c.env, c.team.id)]);
  const origin = c.env.PUBLIC_URL?.replace(/\/$/, '') ?? c.url.origin;
  const base = `/platform/${c.team.slug}`;
  return shell(c, 'assets', 'Assets', html`
<div class="head"><div><h1>Assets</h1><p class="muted" style="margin:6px 0 0">Images and video clips to use in templates. Paste a file's URL into an image or video prop.</p></div></div>
${okBox(notice)}${errorBox(error)}
<form method="post" action="${base}/assets" enctype="multipart/form-data" class="card row" style="flex-wrap:wrap;gap:12px;margin-bottom:24px">
  <input type="file" name="file" multiple accept="image/png,image/jpeg,image/gif,image/webp,video/mp4" required style="flex:1;min-width:220px">
  <button class="btn warm">Upload</button>
  <span class="dim small" style="flex-basis:100%">PNG, JPEG, GIF, WebP up to 20 MB · MP4 up to 40 MB · ${use.files} of ${ASSET_LIMITS.teamFiles} files, ${formatBytes(use.bytes)} of 1 GB used. URLs are public but unguessable.</span>
</form>
${rows.length ? html`<div class="grid assets">${rows.map((a) => {
    const u = assetUrl(origin, a);
    return html`<div class="card stack" style="gap:10px;padding:12px">
      <a class="media" href="${u}" target="_blank" style="aspect-ratio:4/3">${a.ext === 'mp4' ? html`<video src="${u}" muted loop playsinline preload="metadata" onmouseenter="this.play()" onmouseleave="this.pause()"></video>` : html`<img src="${u}" alt="" loading="lazy">`}</a>
      <div class="spread" style="gap:8px"><strong class="small" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${a.name}">${a.name}</strong><span class="dim small" style="flex:none">${formatBytes(a.bytes)}</span></div>
      <div class="row" style="gap:6px">
        <button type="button" class="btn sm" style="flex:1" onclick="navigator.clipboard.writeText('${u}');this.textContent='Copied'">Copy URL</button>
        <form method="post" action="${base}/assets/delete" onsubmit="return confirm('Delete ${esc(a.name)}? Renders that used it keep working.')"><input type="hidden" name="hash" value="${a.hash}"><button class="btn sm danger">Delete</button></form>
      </div>
    </div>`;
  })}</div>` : html`<p class="dim">No uploads yet. Agents can upload too, with the upload_asset tool.</p>`}`);
}

async function keysPage(c: Ctx, newKey?: string): Promise<Response> {
  const keys = await listApiKeys(c.env, c.team.id);
  const admin = atLeast(c.role, 'admin');
  return shell(c, 'keys', 'API keys', html`
<div class="head"><div><h1>API keys</h1><p class="muted">For the HTTP API, CI, and agents that can't sign in with OAuth. Keys act for the whole team.</p></div></div>
${newKey ? html`<div class="notice"><strong>Copy your key now.</strong> It won't be shown again.<div class="secret" style="margin-top:10px"><code>${newKey}</code><button class="btn sm" onclick="navigator.clipboard.writeText('${newKey}')">Copy</button></div></div>` : ''}
${admin ? html`<form method="post" action="/platform/${c.team.slug}/keys" class="inline" style="margin-bottom:20px"><input name="name" placeholder="Key name, e.g. GitHub Actions" style="width:280px"><button class="btn primary">Create key</button></form>` : html`<p class="muted">Ask a team admin to create a key.</p>`}
${keys.length ? html`<table><tr><th>Name</th><th>Key</th><th>Created</th><th>Last used</th><th></th></tr>
${keys.map((k) => html`<tr><td>${k.name ?? '—'}</td><td class="mono">${k.prefix}…</td><td class="dim">${timeAgo(k.created_at)}${k.created_by_email ? ` by ${k.created_by_email}` : ''}</td><td class="dim">${timeAgo(k.last_used_at)}</td>
<td>${admin ? html`<form method="post" action="/platform/${c.team.slug}/keys/${k.id}/revoke" onsubmit="return confirm('Revoke this key? Anything using it stops working.')"><button class="btn danger sm">Revoke</button></form>` : ''}</td></tr>`)}</table>` : html`<p class="muted">No keys yet.</p>`}
`);
}

async function membersPage(c: Ctx, opts: { inviteLink?: string; error?: string } = {}): Promise<Response> {
  const [members, invites] = await Promise.all([listMembers(c.env, c.team.id), listInvites(c.env, c.team.id)]);
  const admin = atLeast(c.role, 'admin');
  const owner = c.role === 'owner';
  return shell(c, 'members', 'Members', html`
<div class="head"><div><h1>Members</h1><p class="muted">${members.length} ${members.length === 1 ? 'member' : 'members'}, no per-seat fee. Members render and edit templates; admins also manage projects, keys and invites; owners manage billing.</p></div></div>
${errorBox(opts.error)}
${opts.inviteLink ? html`<div class="notice"><strong>Invite link created.</strong> Send it to your teammate; it works once and expires in 7 days.<div class="secret" style="margin-top:10px"><code>${opts.inviteLink}</code><button class="btn sm" onclick="navigator.clipboard.writeText('${opts.inviteLink}')">Copy</button></div></div>` : ''}
<table style="margin-bottom:28px"><tr><th>Member</th><th>Role</th><th>Joined</th><th></th></tr>
${members.map((m) => html`<tr><td><div class="row">${m.avatar_url ? html`<img src="${m.avatar_url}" style="width:24px;height:24px;border-radius:50%">` : ''}<div><div>${m.name ?? m.email}</div><div class="dim small">${m.email}</div></div></div></td>
<td>${owner && m.user_id !== c.user.id ? html`<form method="post" action="/platform/${c.team.slug}/members/${m.user_id}/role" class="row"><select name="role" style="width:auto" onchange="this.form.submit()">${(['member', 'admin', 'owner'] as const).map((r) => html`<option ${r === m.role ? 'selected' : ''}>${r}</option>`)}</select></form>` : html`<span class="pill">${m.role}</span>`}</td>
<td class="dim">${timeAgo(m.created_at)}</td>
<td>${(admin && m.role !== 'owner') || owner || m.user_id === c.user.id ? html`<form method="post" action="/platform/${c.team.slug}/members/${m.user_id}/remove" onsubmit="return confirm('Remove from team?')"><button class="btn danger sm">${m.user_id === c.user.id ? 'Leave' : 'Remove'}</button></form>` : ''}</td></tr>`)}
</table>
${admin ? html`<div class="card stack"><h2 style="margin:0">Invite</h2>
<form method="post" action="/platform/${c.team.slug}/invites" class="inline"><label style="flex:1">Email (optional: only this person can accept)<input name="email" type="email" placeholder="teammate@company.com"></label>
<label>Role<select name="role" style="width:auto"><option>member</option><option>admin</option></select></label><button class="btn primary">Create invite link</button></form>
${invites.length ? html`<table><tr><th>Pending</th><th>Role</th><th>Expires</th><th></th></tr>${invites.map((i) => html`<tr><td>${i.email ?? 'Anyone with the link'}</td><td>${i.role}</td><td class="dim">${new Date(i.expires_at).toISOString().slice(0, 10)}</td><td><form method="post" action="/platform/${c.team.slug}/invites/${i.id}/revoke"><button class="btn sm">Revoke</button></form></td></tr>`)}</table>` : ''}
</div>` : ''}
`);
}

async function billingPage(c: Ctx, notice?: string): Promise<Response> {
  const [use, grants] = await Promise.all([usage(c.env, c.team.id), recentGrants(c.env, c.team.id)]);
  const plan = planFor(c.team);
  const owner = c.role === 'owner';
  const base = PLANS.base;
  const sixSecondVideo = formatUsd(20 * PRICING.perRenderSecond);
  if (!billingEnabled(c.env)) {
    return shell(c, 'billing', 'Usage & billing', html`
<div class="head"><div><h1>Usage</h1></div></div>
<div class="card" style="margin-bottom:20px"><div class="muted small">This month</div><div class="stat">${use.renders} renders</div>
<div class="dim small">${use.cached} cached · ${use.renderSeconds}s render time · ${formatBytes(use.bytes)}</div></div>
${isMetered(c.env, c.team)
  ? html`<div class="card"><div class="muted small">Credit left</div><div class="stat">${formatBalance(balance(c.team))}</div><p class="muted" style="margin:8px 0 0">Renders use up credit by render time (about ${sixSecondVideo} for a 6-second 1080p video); cached renders are free. Paid plans are not open yet: contact us for more credit.</p></div>`
  : html`<div class="card"><h2>Unmetered</h2><p class="muted" style="margin:0">This team's renders are not charged.</p></div>`}`);
  }
  const included = c.team.included_micros ?? 0;
  const topup = c.team.topup_micros ?? 0;
  return shell(c, 'billing', 'Usage & billing', html`
<div class="head"><div><h1>Usage & billing</h1><p class="muted">Renders are billed by render time, about ${sixSecondVideo} for a 6-second 1080p video. Cached renders, hosting and plays are free.</p></div></div>
${okBox(notice)}
<div class="grid" style="margin-bottom:20px">
  <div class="card"><div class="muted small">Credit left</div><div class="stat">${formatBalance(balance(c.team))}</div>
    ${plan.id === 'base' ? html`<div class="meter"><i style="width:${Math.min(100, (included / base.includedMicros) * 100)}%"></i></div>` : ''}
    <div class="dim small">${formatBalance(included)} ${plan.id === 'base' ? 'included this cycle' : 'trial'}${topup ? ` + ${formatBalance(topup)} top-up` : ''}</div></div>
  <div class="card"><div class="muted small">Spent this month</div><div class="stat">${formatUsd(use.spentMicros)}</div>
    <div class="dim small">${use.renders} renders · ${use.renderSeconds}s · ${use.cached} cached (free)</div></div>
</div>
<div class="grid" style="margin-bottom:20px">
  <div class="card stack" style="${plan.id === 'base' ? 'border-color:#5a4512' : ''}">
    <div class="spread"><h2 style="margin:0">Base</h2>${plan.id === 'base' ? html`<span class="pill warm">Current</span>` : ''}</div>
    <div class="stat">$${base.priceMonthly}<span class="dim" style="font-size:14px"> / month</span></div>
    <div class="muted small">Includes ${formatUsd(base.includedMicros)} of usage every month (about ${Math.round(base.includedMicros / (20 * PRICING.perRenderSecond)).toLocaleString('en-US')} short videos)<br>
    Unlimited projects, no per-seat fee<br>Hosting and plays included<br>Top up any time; top-ups never expire</div>
    ${plan.id !== 'base' ? (owner ? html`<form method="post" action="/platform/${c.team.slug}/billing/checkout"><button class="btn warm" style="width:100%">Subscribe</button></form>
    <div class="dim small">Plus VAT or sales tax where it applies. By subscribing you agree to the <a href="/terms/">Terms</a> and <a href="/refunds/">Refund Policy</a>.</div>` : html`<span class="dim small">Ask a team owner to subscribe.</span>`) : ''}
  </div>
  ${plan.id === 'base' ? html`<div class="card stack"><h2 style="margin:0">Top up</h2>
    <div class="muted small">Extra usage on top of your plan. Used after the included credit, and never expires.</div>
    ${owner ? html`<form method="post" action="/platform/${c.team.slug}/billing/topup" class="row">${PRICING.topups.map((d) => html`<button class="btn" name="amount" value="${d}">$${d}</button>`)}</form>` : html`<span class="dim small">Ask a team owner to top up.</span>`}
  </div>` : html`<div class="card stack"><h2 style="margin:0">Free trial</h2><div class="muted small">New accounts get ${formatUsd(PRICING.trial)} of credit, no card needed: about ${Math.round(PRICING.trial / (20 * PRICING.perRenderSecond))} short videos.</div></div>`}
</div>
${c.team.stripe_customer_id && owner ? html`<div class="card spread" style="margin-bottom:20px"><div><strong>Subscription</strong><div class="muted small">${c.team.subscription_status ?? '—'}${c.team.current_period_end ? ` · renews ${new Date(c.team.current_period_end).toISOString().slice(0, 10)}` : ''}</div></div>
<form method="post" action="/platform/${c.team.slug}/billing/portal"><button class="btn">Invoices & payment</button></form></div>` : ''}
${grants.length ? html`<h2>Credit history</h2><table><tr><th>Added</th><th>Amount</th><th>When</th></tr>${grants.map((g) => html`<tr><td>${{ trial: 'Free trial', plan: 'Monthly usage (Base)', topup: 'Top-up', adjustment: 'Adjustment' }[g.kind] ?? g.kind}</td><td>${formatUsd(g.amount_micros)}</td><td class="dim">${timeAgo(g.created_at)}</td></tr>`)}</table>` : ''}
`);
}

async function settingsPage(c: Ctx, notice?: string, themeError?: string): Promise<Response> {
  const theme = await loadTeamConfig(c.env, c.team.id);
  return shell(c, 'settings', 'Settings', html`
<div class="head"><div><h1>Settings</h1></div></div>
${okBox(notice)}
<h2>Brand theme</h2>
<p class="muted" style="margin-top:-6px">Colors and fonts every project in ${c.team.name} starts from. A project can change any of them in its own theme.</p>
${themeForm(`/platform/${c.team.slug}/settings/theme`, theme, themeError, true)}
<div class="card stack" style="max-width:520px"><h2 style="margin:0">Team name</h2>
${atLeast(c.role, 'admin') ? html`<form method="post" action="/platform/${c.team.slug}/settings" class="inline"><input name="name" value="${c.team.name}" required><button class="btn">Save</button></form>` : html`<p>${c.team.name}</p>`}
<p class="dim small" style="margin:0">URL: /platform/${c.team.slug} · Team ID: <span class="mono">${c.team.id}</span></p></div>`);
}

// ── Sign-in, onboarding, invites ─────────────────────────────────────────────

function loginPage(env: Env, url: URL, error?: string): Response {
  const next = safeNext(url.searchParams.get('next'));
  const isConsent = next.startsWith('/platform/authorize');
  return bare('Sign in', html`
<div><h1>${isConsent ? 'Sign in to connect your agent' : 'Sign in'}</h1><p class="muted">Render loopwind templates in the cloud, for your whole team.</p></div>
${errorBox(error)}
${githubEnabled(env) ? html`<a class="btn primary" style="height:40px" href="/platform/auth/github?next=${encodeURIComponent(next)}">Continue with GitHub</a>` : ''}
${env.DEV_LOGIN === '1' ? html`<form method="post" action="/platform/auth/dev" class="stack card"><span class="pill warm" style="width:fit-content">Dev login</span>
  <input type="hidden" name="next" value="${next}"><label>Email<input name="email" type="email" required placeholder="you@example.com"></label><button class="btn">Continue</button></form>` : ''}
${!githubEnabled(env) && env.DEV_LOGIN !== '1' ? html`<div class="notice err">No sign-in method is configured. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.</div>` : ''}
`);
}

function newTeamPage(url: URL, first: boolean, error?: string): Response {
  const next = url.searchParams.get('next') ?? '';
  return bare('New team', html`
<div><h1>${first ? 'Create your team' : 'New team'}</h1><p class="muted">Teams share templates, projects, API keys and billing.</p></div>
${errorBox(error)}
<form method="post" action="/platform/new" class="stack"><input type="hidden" name="next" value="${next}">
<label>Team name<input name="name" required autofocus placeholder="Acme"></label><button class="btn primary">Create team</button></form>`);
}

// ── `loopwind login`: approve a CLI sign-in code, list and revoke CLI logins ──────

async function cliPage(req: Request, env: Env, url: URL, user: User): Promise<Response> {
  if (req.method === 'POST') {
    const form = await req.formData().catch(() => new FormData());
    const revoke = String(form.get('revoke') ?? '');
    if (revoke) {
      await revokeCliToken(env, user.id, revoke);
      return redirect('/platform/cli');
    }
    const code = String(form.get('code') ?? '');
    const approve = form.get('decision') === 'approve';
    try {
      await decideLogin(env, code, user.id, approve);
    } catch (e) {
      if (e instanceof HttpError) return bare('CLI sign-in', html`<h1>Can't sign in</h1>${errorBox(e.message)}`, e.status);
      throw e;
    }
    return bare('CLI sign-in', approve
      ? html`<h1>You're signed in</h1><p class="muted">Go back to your terminal: the loopwind CLI is now signed in as ${user.email}. You can close this tab.</p>`
      : html`<h1>Sign-in denied</h1><p class="muted">The CLI was not signed in. You can close this tab.</p>`);
  }

  const code = url.searchParams.get('code');
  if (code) {
    const login = await findLogin(env, code);
    if (!login || login.user_id || login.denied) {
      return bare('CLI sign-in', html`<h1>Code expired</h1><p class="muted">This sign-in code has expired or was already used. Run <code>loopwind login</code> again.</p>`, 410);
    }
    return bare('CLI sign-in', html`
<div><h1>Sign in to the loopwind CLI?</h1>
<p class="muted">On <strong>${login.name}</strong>. It will be able to push, pull and render templates in all your teams, as you.</p></div>
<div class="card stack" style="align-items:center"><span class="muted small">Check that this code matches your terminal</span>
<div style="font:600 32px/1.2 ui-monospace,monospace;letter-spacing:4px">${login.user_code}</div></div>
<form method="post" class="stack"><input type="hidden" name="code" value="${login.user_code}">
<div class="row"><button class="btn warm" name="decision" value="approve" style="flex:1">Sign in</button><button class="btn" name="decision" value="deny">Deny</button></div>
<p class="dim small" style="margin:0">Signed in as ${user.email}. Only continue if you just ran <code>loopwind login</code> yourself.</p></form>`);
  }

  const tokens = await listCliTokens(env, user.id);
  return bare('CLI logins', html`
<div><h1>CLI logins</h1><p class="muted">Devices where you ran <code>loopwind login</code>. Revoke one to sign it out.</p></div>
${tokens.length ? html`<table><tr><th>Device</th><th>Signed in</th><th>Last used</th><th></th></tr>${tokens.map((t) => html`<tr><td>${t.name}</td><td class="dim">${timeAgo(t.created_at)}</td><td class="dim">${t.last_used_at ? timeAgo(t.last_used_at) : '—'}</td>
<td><form method="post"><button class="btn" name="revoke" value="${t.id}">Revoke</button></form></td></tr>`)}</table>` : html`<p class="dim">No CLI logins.</p>`}
<a class="btn" href="/platform/app">Back to dashboard</a>`);
}

// ── OAuth consent for MCP clients ────────────────────────────────────────────

async function authorize(req: Request, env: Env, url: URL): Promise<Response> {
  const oauth = env.OAUTH_PROVIDER;
  const user = await currentUser(req, env);
  if (!user) return redirect(`/platform/login?next=${encodeURIComponent(url.pathname + url.search)}`);
  try {
    if (req.method === 'GET') {
      const authReq = await oauth.parseAuthRequest(req);
      const teams = lastTeamFirst(req, await teamsForUser(env, user.id));
      if (!teams.length) return redirect(`/platform/new?next=${encodeURIComponent(url.pathname + url.search)}`);
      const d = await oauth.describeConsent(authReq);
      const consent = await oauth.beginConsent(authReq);
      return bare('Connect', html`
<div><h1>Connect ${d.clientName}?</h1>
<p class="muted">${d.clientDomain ? html`Published by <strong>${d.clientDomain}</strong>.` : 'This app registered itself; its name is not verified.'}
Access will be sent to <strong>${d.redirectHost}</strong>.</p></div>
${d.redirectIsLoopback ? html`<div class="notice">This sends access to an app on your computer. Continue only if you just started connecting from it.</div>` : ''}
<form method="post" class="stack" id="consent">
  <input type="hidden" name="handle" value="${consent.handle}">
  <div class="stack" style="gap:10px">
    <div class="spread"><strong>${teams.length > 1 ? 'Teams it can use' : 'Team it can use'}</strong><span class="dim small">Search, edit and render templates</span></div>
    <div class="team-picks">
    ${teams.map((t, i) => html`<label class="team-pick">
      <input type="checkbox" name="team" value="${t.id}" ${i === 0 ? 'checked' : ''}>
      ${teamAvatar(t, 34)}
      <span class="team-pick-name"><strong>${t.name}</strong><span class="dim small">${t.slug}</span></span>
      <span class="pill">${t.role}</span>
      <span class="team-check" aria-hidden="true"><svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5 6.5 11.5 12.5 5"/></svg></span>
    </label>`)}
    </div>
  </div>
  <div class="row"><button class="btn warm" name="decision" value="approve" style="flex:1" id="consent-allow">Allow</button><button class="btn" name="decision" value="deny" formnovalidate>Deny</button></div>
  <script>(() => {
    const f = document.getElementById('consent'), b = document.getElementById('consent-allow');
    const sync = () => { const n = f.querySelectorAll('input[name=team]:checked').length; b.disabled = !n; b.textContent = n > 1 ? 'Allow ' + n + ' teams' : 'Allow'; };
    f.addEventListener('change', sync); sync();
  })();</script>
  <p class="dim small" style="margin:0">Signed in as ${user.email}</p>
</form>`, 200, consent.headers);
    }

    const form = await req.formData().catch(() => new FormData());
    const handle = String(form.get('handle') ?? '');
    if (form.get('decision') !== 'approve') {
      const denied = await oauth.denyConsent(req, handle);
      return new Response(null, { status: 302, headers: denied.headers });
    }
    const mine = await teamsForUser(env, user.id);
    const picked = mine.filter((t) => form.getAll('team').map(String).includes(t.id));
    if (!picked.length) throw new HttpError(403, 'Pick at least one of your teams');
    const approved = await oauth.approveConsent(req, handle);
    const { redirectTo } = await oauth.completeAuthorization({
      request: approved.request,
      userId: user.id,
      metadata: { teamId: picked[0].id, teamName: picked.map((t) => t.name).join(', ') },
      scope: approved.request.scope,
      props: { teamId: picked[0].id, teamIds: picked.map((t) => t.id), userId: user.id },
    });
    approved.headers.set('location', redirectTo);
    return new Response(null, { status: 302, headers: approved.headers });
  } catch (e) {
    if (e instanceof AuthorizationError && e.redirectTo) return Response.redirect(e.redirectTo, 302);
    if (e instanceof AuthorizationError || e instanceof CimdFetchError) {
      const message = e instanceof AuthorizationError ? e.description : 'This app could not be verified.';
      return bare('Connect', html`<h1>Can't connect</h1>${errorBox(message ?? 'Invalid request')}<p class="muted">Start connecting again from your app.</p>`, 400);
    }
    throw e;
  }
}

// Paths under /platform/ that can't be team slugs (teams.ts refuses them as slugs too).
export const RESERVED = new Set(['a', 'upload', 'app', 'api', 'auth', 'authorize', 'cli', 'invite', 'login', 'logout', 'mcp', 'new', 'oauth', 'stripe', 'v', 'docs', 'dashboard']);

// ── Router ───────────────────────────────────────────────────────────────────

/** Forms post from our own pages only (SameSite cookies plus an Origin check). */
function assertSameOrigin(req: Request, url: URL): void {
  const origin = req.headers.get('origin');
  const site = req.headers.get('sec-fetch-site');
  if (origin ? origin !== url.origin : site && site !== 'same-origin' && site !== 'none') {
    throw new HttpError(403, 'Cross-site form submission refused');
  }
}

/** Everything under /platform/ except the API, media, MCP, OAuth and webhook paths. (/platform itself is the website's page.) */
export const isDashboardPath = (path: string) =>
  path.startsWith('/platform/') && !/^\/platform\/(api|v|a|upload|mcp|oauth|stripe)(\/|$)/.test(path);

export async function handleDashboard(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname;
  const post = req.method === 'POST';
  if (post && path !== '/platform/authorize') assertSameOrigin(req, url);

  try {
    if (path === '/platform/authorize') return await authorize(req, env, url);

    if (path === '/platform/login') {
      if (await currentUser(req, env)) return redirect(safeNext(url.searchParams.get('next')));
      return loginPage(env, url);
    }
    if (path === '/platform/auth/github') return githubRedirect(req, env, url.searchParams.get('next') ?? '/platform/app');
    if (path === '/platform/auth/github/callback') {
      const { userId, next, clearState } = await githubCallback(req, env);
      const headers = new Headers();
      headers.append('set-cookie', await startSession(req, env, userId));
      headers.append('set-cookie', clearState);
      return redirect(next, headers);
    }
    if (path === '/platform/auth/dev' && post) {
      if (env.DEV_LOGIN !== '1') throw new HttpError(404, 'Not found');
      const form = await req.formData().catch(() => new FormData());
      const email = String(form.get('email') ?? '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+$/.test(email)) return loginPage(env, url, 'Enter an email address');
      const userId = await upsertUser(env, { email, name: email.split('@')[0], avatarUrl: null, githubId: null });
      return redirect(safeNext(String(form.get('next') ?? '')), { 'set-cookie': await startSession(req, env, userId) });
    }
    if (path === '/platform/logout' && post) return redirect('/platform/login', { 'set-cookie': await endSession(req, env) });

    const user = await currentUser(req, env);
    // The template gallery's "Add to Cloud" (website): teams and projects, loaded when the Install tab opens.
    if (path === '/platform/app/projects.json' && !post) {
      const headers = { 'cache-control': 'private, no-store' };
      if (!user) return Response.json({ signedIn: false }, { headers });
      const teams = await teamsForUser(env, user.id);
      const withProjects = await Promise.all(teams.map(async (t) => ({
        slug: t.slug,
        name: t.name,
        projects: (await listProjects(env, t.id)).map((p) => ({ slug: p.slug, name: p.name })),
      })));
      return Response.json({ signedIn: true, teams: withProjects }, { headers });
    }
    if (!user) return redirect(`/platform/login?next=${encodeURIComponent(path + url.search)}`);

    const invite = path.match(/^\/platform\/invite\/([a-f0-9]+)$/);
    if (invite) {
      if (post) return redirect(`/platform/${await acceptInvite(env, invite[1], user.id, user.email)}`);
      const inv = await findInvite(env, invite[1]);
      if (!inv) return bare('Invite', html`<h1>Invite not found</h1><p class="muted">This link is invalid, was already used, or has expired.</p><a class="btn" href="/platform/app">Go to dashboard</a>`, 404);
      return bare('Invite', html`<div><h1>Join ${inv.team_name}</h1><p class="muted">You've been invited as ${inv.role === 'admin' ? 'an admin' : 'a member'}.</p></div>
${inv.email && inv.email !== user.email ? errorBox(`This invite is for ${inv.email}, but you're signed in as ${user.email}.`) : ''}
<form method="post"><button class="btn primary" style="width:100%">Join team</button></form>`);
    }

    if (path === '/platform/cli') return await cliPage(req, env, url, user);

    const teams = await teamsForUser(env, user.id);
    // The team you last had open, else your first.
    if (path === '/platform/app') return redirect(teams.length ? `/platform/${lastTeamFirst(req, teams)[0].slug}` : '/platform/new');
    if (path === '/platform/new') {
      if (!post) return newTeamPage(url, !teams.length);
      const form = await req.formData().catch(() => new FormData());
      try {
        const team = await createTeam(env, String(form.get('name') ?? ''), user.id);
        const next = String(form.get('next') ?? '');
        return redirect(next.startsWith('/platform/authorize') ? next : `/platform/${team.slug}`);
      } catch (e) {
        if (e instanceof HttpError) return newTeamPage(url, !teams.length, e.message);
        throw e;
      }
    }

    const m = path.match(/^\/platform\/([\w-]+)(\/.*)?$/);
    if (!m || RESERVED.has(m[1])) throw new HttpError(404, 'Not found');
    const mem = await membership(env, user.id, m[1]);
    if (!mem) throw new HttpError(404, 'Team not found');
    const c: Ctx = { req, env, url, user, teams, team: mem.team, role: mem.role, side: await sideData(env, mem.team.id) };
    const rest = m[2] ?? '';
    const base = `/platform/${c.team.slug}`;

    try {
      const res = await teamRoute(c, rest, base, post, ctx);
      if (lastTeamSlug(req) === c.team.slug) return res;
      // Remember this team for next time (a year).
      const out = new Response(res.body, res);
      out.headers.append('set-cookie', cookie(req, LAST_TEAM_COOKIE, c.team.slug, 365 * 86400));
      return out;
    } catch (e) {
      if (e instanceof HttpError && e.status < 500) {
        return shell(c, '', 'Error', html`<h1>${e.status === 404 ? 'Not found' : 'Something went wrong'}</h1>${errorBox(e.message)}<a class="btn" href="${base}">Back</a>`, e.status);
      }
      throw e;
    }
  } catch (e) {
    if (e instanceof HttpError) return bare('Error', html`<h1>Something went wrong</h1>${errorBox(e.message)}<a class="btn" href="/platform/app">Back</a>`, e.status);
    throw e;
  }
}

async function teamRoute(c: Ctx, rest: string, base: string, post: boolean, _ctx: ExecutionContext): Promise<Response> {
  const { env } = c;
  const form = post ? await c.req.formData().catch(() => new FormData()) : null;
  const field = (k: string) => String(form?.get(k) ?? '');

  if (rest === '' || rest === '/') return projectsPage(c);
  if (rest === '/projects' && post) {
    requireRole(c.role, 'admin');
    try {
      const p = await createProject(env, c.team, field('name'));
      return redirect(`${base}/p/${p.slug}`);
    } catch (e) {
      if (e instanceof HttpError) return projectsPage(c, e.message);
      throw e;
    }
  }

  const pm = rest.match(/^\/p\/([\w-]+)(\/.*)?$/);
  if (pm) {
    const project = await getProject(env, c.team.id, pm[1]);
    const sub = pm[2] ?? '';
    if (sub === '/config' && post) {
      try {
        const [{ files }, teamTheme] = await Promise.all([loadBundle(env, project.id), loadTeamConfig(env, c.team.id)]);
        await saveProjectConfig(env, project, configFromThemeForm(form!, files['loopwind.json'], teamTheme ?? '{}'));
        return redirect(`${base}/p/${project.slug}?saved=config`);
      } catch (e) {
        if (e instanceof HttpError) return projectPage(c, project, undefined, e.message);
        throw e;
      }
    }
    if (sub === '/download' && !post) {
      // With the team theme merged in, so templates render the same locally.
      const { files } = await effectiveFiles(env, c.team.id, (await loadBundle(env, project.id)).files);
      return projectZipResponse(files, `${c.team.slug}-${project.slug}`);
    }
    if (sub === '' && !post) return projectPage(c, project, c.url.searchParams.get('added') ? `Added ${c.url.searchParams.get('added')}` : c.url.searchParams.get('saved') ? 'Saved the theme' : undefined);
    if (sub === '/delete' && post) {
      requireRole(c.role, 'admin');
      await deleteProject(env, project);
      return redirect(base);
    }
    const tm = sub.match(/^\/t\/([\w.-]+)(\/render|\/delete|\/copy|\/props)?$/);
    if (tm) {
      const name = tm[1];
      if (!tm[2] && !post) {
        const jobId = c.url.searchParams.get('job');
        if (jobId) {
          const job = await getJob(env, c.team.id, jobId);
          if (job.status === 'done' && job.render_key) return redirect(`${base}/p/${project.slug}/t/${name}?r=${encodeURIComponent(job.render_key)}`);
          return templatePage(c, project, name, { values: parseProps(job.props), format: job.format ?? undefined, optimize: !!job.optimize, job });
        }
        // ?r=<render> loads that render's props and format into the form.
        const key = c.url.searchParams.get('r');
        const row = key ? await env.DB.prepare('SELECT format, props FROM renders WHERE project_id = ? AND template = ? AND render_key = ? LIMIT 1').bind(project.id, name, key).first<{ format: string; props: string | null }>() : null;
        return templatePage(c, project, name, row ? { values: parseProps(row.props), format: row.format, shownKey: key! } : {});
      }
      if (tm[2] === '/copy' && post) {
        const to = await getProject(env, c.team.id, field('to'));
        const { added, skipped } = await copyProjectTemplate(env, project, to, name, { as: field('as') || undefined });
        return redirect(`${base}/p/${to.slug}?added=${encodeURIComponent(added.join(', ') || 'nothing')}${skipped.length ? encodeURIComponent(` (already there: ${skipped.join(', ')})`) : ''}`);
      }
      if (tm[2] === '/delete' && post) {
        requireRole(c.role, 'admin');
        await deleteTemplate(env, project, name);
        return redirect(`${base}/p/${project.slug}`);
      }
      if (tm[2] === '/props' && post) {
        // The canonical request body for the current form (the template page's curl example).
        const { files } = await loadBundle(env, project.id);
        const src = files[`templates/${name}/template.tsx`];
        if (!src) throw new HttpError(404, `Template not found: ${name}`);
        const info = templateInfo(src);
        const { props, errors } = propsFromForm(info.props, form!);
        const body = apiRenderBody(name, props, field('format') || undefined, field('optimize') === '1');
        return Response.json({ body, shell: shellQuote(body), errors }, { headers: { 'cache-control': 'no-store' } });
      }
      if (tm[2] === '/render' && post) {
        const { files } = await loadBundle(env, project.id);
        const src = files[`templates/${name}/template.tsx`];
        if (!src) throw new HttpError(404, `Template not found: ${name}`);
        const info = templateInfo(src);
        const { props, errors } = propsFromForm(info.props, form!);
        const format = field('format') || undefined;
        if (errors.length) return templatePage(c, project, name, { values: props, error: errors.join(' · '), format });
        try {
          // Rendering runs as a job: show its progress (the page can be left; the job keeps going).
          const job = await createJob(env, c.team, project, c.url.origin, { template: name, props, format, optimize: field('optimize') === '1', source: 'dashboard' }, c.user.id);
          return redirect(`${base}/p/${project.slug}/t/${name}?${job.status === 'done' && job.render_key ? `r=${encodeURIComponent(job.render_key)}` : `job=${job.id}`}`);
        } catch (e) {
          if (e instanceof HttpError) return templatePage(c, project, name, { values: props, error: e.message, log: e.details?.log as string, format });
          throw e;
        }
      }
    }
  }

  if (rest === '/jobs/active' && !post) {
    const active = c.side.jobs.filter((j) => j.status === 'queued' || j.status === 'running').length;
    return Response.json({ active }, { headers: { 'cache-control': 'no-store' } });
  }
  if (rest === '/renders' && !post) return rendersPage(c);
  if (rest === '/renders/list' && !post) {
    const jobs = await teamJobs(env, c.team.id, { recentMs: 24 * 60 * 60 * 1000, limit: 30 });
    return new Response(String(jobsList(c, jobs)), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
  }
  const jm = rest.match(/^\/jobs\/([\w-]+)(\.json|\/cancel)$/);
  if (jm && jm[2] === '.json' && !post) {
    const job = await getJob(env, c.team.id, jm[1]);
    return Response.json({ ...jobJson(c.url.origin, job), label: stageLabel(job) }, { headers: { 'cache-control': 'no-store' } });
  }
  if (jm && jm[2] === '/cancel' && post) {
    const job = await cancelJob(env, c.team.id, jm[1]);
    if ((c.req.headers.get('accept') ?? '').includes('application/json')) return Response.json(jobJson(c.url.origin, job));
    return redirect(c.req.headers.get('referer') ?? base);
  }

  if (rest === '/library' && !post) return libraryPage(c);
  if (rest === '/library/use' && post) {
    const project = await getProject(env, c.team.id, field('project') || 'default');
    const name = field('name');
    // Already in the project: add another copy under the next free name (app-icon-2, app-icon-3…).
    const { files } = await loadBundle(env, project.id);
    let as = name;
    for (let i = 2; files[`templates/${as}/template.tsx`]; i++) as = `${name}-${i}`;
    await useLibraryTemplate(env, project, name, { as });
    return redirect(`${base}/p/${project.slug}/t/${as}`);
  }

  if (rest === '/connect') return connectPage(c);

  if (rest === '/keys' && !post) return keysPage(c);
  if (rest === '/keys' && post) {
    requireRole(c.role, 'admin');
    const { key } = await createApiKey(env, c.team.id, field('name'), c.user.id);
    return keysPage(c, key);
  }
  const revoke = rest.match(/^\/keys\/([\w-]+)\/revoke$/);
  if (revoke && post) {
    requireRole(c.role, 'admin');
    await revokeApiKey(env, c.team.id, revoke[1]);
    return redirect(`${base}/keys`);
  }

  if (rest === '/members' && !post) return membersPage(c);
  if (rest === '/invites' && post) {
    requireRole(c.role, 'admin');
    try {
      const token = await createInvite(env, c.team, field('role') as Role, field('email') || null, c.user.id);
      return membersPage(c, { inviteLink: `${c.url.origin}/platform/invite/${token}` });
    } catch (e) {
      if (e instanceof HttpError) return membersPage(c, { error: e.message });
      throw e;
    }
  }
  const inviteRevoke = rest.match(/^\/invites\/([\w-]+)\/revoke$/);
  if (inviteRevoke && post) {
    requireRole(c.role, 'admin');
    await revokeInvite(env, c.team.id, inviteRevoke[1]);
    return redirect(`${base}/members`);
  }
  const memberAction = rest.match(/^\/members\/([\w-]+)\/(remove|role)$/);
  if (memberAction && post) {
    const [, userId, action] = memberAction;
    try {
      if (action === 'role') {
        requireRole(c.role, 'owner');
        await setRole(env, c.team.id, userId, field('role') as Role);
      } else {
        if (userId !== c.user.id) {
          const target = (await listMembers(env, c.team.id)).find((x) => x.user_id === userId);
          requireRole(c.role, target?.role === 'owner' || target?.role === 'admin' ? 'owner' : 'admin');
        }
        await removeMember(env, c.team.id, userId);
        if (userId === c.user.id) return redirect('/platform/app');
      }
    } catch (e) {
      if (e instanceof HttpError) return membersPage(c, { error: e.message });
      throw e;
    }
    return redirect(`${base}/members`);
  }

  if (rest === '/billing' && !post) {
    const q = c.url.searchParams;
    return billingPage(c, q.get('subscribed') ? 'Thanks! Your team is on Base (it can take a few seconds to show).'
      : q.get('topup') ? `Thanks! $${q.get('topup')} of credit is on its way (it can take a few seconds to show).` : undefined);
  }
  if (rest === '/billing/topup' && post) {
    requireRole(c.role, 'owner');
    return redirect(await topupUrl(env, c.team, c.url.origin, c.user.email, Number(field('amount'))));
  }
  if (rest === '/billing/checkout' && post) {
    requireRole(c.role, 'owner');
    return redirect(await checkoutUrl(env, c.team, c.url.origin, c.user.email));
  }
  if (rest === '/billing/portal' && post) {
    requireRole(c.role, 'owner');
    return redirect(await portalUrl(env, c.team, c.url.origin));
  }

  if (rest === '/assets' && !post) return assetsPage(c, c.url.searchParams.get('uploaded') ? `Uploaded ${c.url.searchParams.get('uploaded')} file${c.url.searchParams.get('uploaded') === '1' ? '' : 's'}` : undefined);
  if (rest === '/assets' && post) {
    const files = (form?.getAll('file') ?? []).filter((f): f is File => typeof f !== 'string' && f.size > 0);
    if (!files.length) return assetsPage(c, undefined, 'Pick a file to upload');
    try {
      for (const f of files) await storeAsset(env, c.team.id, new Uint8Array(await f.arrayBuffer()), f.name);
    } catch (e) {
      if (e instanceof HttpError) return assetsPage(c, undefined, e.message);
      throw e;
    }
    return redirect(`${base}/assets?uploaded=${files.length}`);
  }
  // Upload from an image/video field in the props form (MEDIA_SCRIPT): JSON back.
  if (rest === '/assets.json' && post) {
    const f = form?.get('file');
    if (!f || typeof f === 'string' || !f.size) return Response.json({ error: 'No file' }, { status: 400 });
    try {
      return Response.json(assetJson(c.env.PUBLIC_URL?.replace(/\/$/, "") ?? c.url.origin, await storeAsset(env, c.team.id, new Uint8Array(await f.arrayBuffer()), f.name)), { status: 201 });
    } catch (e) {
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      throw e;
    }
  }
  if (rest === '/assets/delete' && post) {
    await deleteAsset(env, c.team.id, field('hash'));
    return redirect(`${base}/assets`);
  }
  if (rest === '/settings' && !post) return settingsPage(c, c.url.searchParams.get('saved') ? 'Saved the brand theme' : undefined);
  if (rest === '/settings/theme' && post) {
    try {
      await saveTeamConfig(env, c.team.id, configFromThemeForm(form!, await loadTeamConfig(env, c.team.id)));
      return redirect(`${base}/settings?saved=theme`);
    } catch (e) {
      if (e instanceof HttpError) return settingsPage(c, undefined, e.message);
      throw e;
    }
  }
  if (rest === '/settings' && post) {
    requireRole(c.role, 'admin');
    await renameTeam(env, c.team.id, field('name'));
    return redirect(`${base}/settings`);
  }

  throw new HttpError(404, 'Not found');
}
