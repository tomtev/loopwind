/**
 * Remote MCP server (Streamable HTTP, stateless JSON responses) at /platform/mcp.
 * Auth: an OAuth token from our own authorization server (the user picked a team on the consent
 * page), or a team API key for headless clients. ctx.props carries { teamId, teamIds?, userId? }:
 * an OAuth connection may cover several teams; tools then take an optional `team` (slug).
 */
import { cancelJob, getJob, jobJson, renderAndWait } from './jobs';
import { type Env, type Team, HttpError, TEAM_SELECT } from './lib/env';
import { loadLibrary, libraryTemplate, search, summarize } from './lib/library';
import { loadBundle } from './lib/project';
import { ASSET_LIMITS, assetJson, assetUsage, createUploadLink, deleteAsset, listAssets, storeAsset } from './lib/assets';
import { loadTeamConfig, mergeConfig, parseObject, saveTeamConfig } from './lib/theme';
import { balance, formatBalance, formatUsd, isMetered, planFor, usage } from './lib/billing';
import { createProject, getProject, listProjects, membershipById } from './lib/teams';
import { templateInfo } from './lib/template-meta';
import { InvalidParams, SKILLS_EXTENSION, TEMPLATE_GUIDE, handleSkillsMethod } from './skills';
import {
  deleteTemplate, describeTemplates, getTemplate, recentRenders, renderJson, renderTemplate, saveProjectConfig, saveTemplate, useLibraryTemplate,
} from './render';

export interface McpProps {
  /** The default team (the first one picked). */
  teamId: string;
  /** Every team this connection may use (OAuth only; older tokens have just teamId). */
  teamIds?: string[];
  userId?: string;
}

const VERSIONS = ['2025-03-26', '2025-06-18', '2025-11-25', '2026-07-28'];


const INSTRUCTIONS = `loopwind renders images and videos from React + Tailwind templates (Takumi), in the cloud.

A team has projects; each project is a folder of templates that can embed each other with template('name', props).
Typical flow:
1. search_templates to find a starting point (the public gallery plus the team's own templates). Look at previews.
2. get_template to read its source and props. Call get_template_guide before writing a template from scratch.
3. use_template to copy a gallery template into a project, or save_template to write/edit one.
4. render with props. You get a permanent URL (mp4/gif for video, png/jpg/webp/svg for images). Rendering the
   same template + props again is free and instant.
Most tools take an optional "project" (default: "default").
Brand colors and fonts: set them once for the team with set_theme (scope "team"); every project uses them, as
bg-primary, text-foreground, bg-brand… A project can override single values (scope "project"). get_theme shows them.
If the connection covers several teams, list_teams shows them and every tool takes an optional "team" (slug; default: the first).
Images and video clips for templates (screenshots, logos, photos): upload_asset gives a permanent URL to pass as
an image or video prop. Public https URLs work as props too, without uploading.
For many rounds of edits, if you can run shell commands: the loopwind CLI renders locally in about a second for free
(loopwind pull, edit, loopwind render, then loopwind push). The skill shows how.
The full guide is the loopwind skill (skill://loopwind/SKILL.md), or the get_template_guide tool.`;

// Tools, plus the Agent Skill as resources (io.modelcontextprotocol/skills).
const CAPABILITIES = {
  tools: { listChanged: false },
  resources: {},
  extensions: { [SKILLS_EXTENSION]: {} },
};

const project = { type: 'string', description: 'Project slug (default: "default")' };

const TOOLS_BASE = [
  {
    name: 'get_theme',
    description: 'The brand theme: colors (used as bg-<name>, text-<name>, border-<name>) and fonts. Returns the team theme, the project\'s overrides and the effective theme templates render with.',
    inputSchema: { type: 'object', properties: { project } },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'set_theme',
    description: 'Set brand colors and fonts. scope "team" (default): every project in the team uses them. scope "project": override values for one project only. colors and fonts are merged into what is there; set a name to null to remove it. Colors are hex (#1d4ed8); main names: primary, secondary, accent, background, foreground, plus any of your own (brand, highlight…). Fonts: { "sans": { "family": ["Inter", "sans-serif"], "files": [{ "path": "https://…/Inter-Bold.woff", "weight": 700 }] } }.',
    inputSchema: {
      type: 'object',
      properties: {
        scope: { type: 'string', enum: ['team', 'project'] },
        project,
        colors: { type: 'object', description: 'name → hex color, or null to remove' },
        fonts: { type: 'object', description: 'key → font definition, or null to remove' },
      },
    },
  },
  {
    name: 'upload_asset',
    description: `Upload an image (PNG, JPEG, GIF, WebP) or MP4 video to use in templates; returns a permanent URL to pass as an image or video prop (e.g. { "screenshot": "<url>" }). Small files (up to ${ASSET_LIMITS.inlineBytes / 1024 / 1024} MB): pass the bytes as base64 in "data". Bigger files, or if you can run shell commands: leave out "data" to get a one-time upload link, then run the returned curl command (curl -T <file> <uploadUrl>); the URL of the file comes back from curl. Up to 20 MB per image, 40 MB per video. URLs are public but unguessable: don't upload anything secret.`,
    inputSchema: {
      type: 'object',
      properties: {
        filename: { type: 'string', description: 'e.g. "home-screenshot.png" (shown in the dashboard)' },
        data: { type: 'string', description: 'The file as base64 (no data: prefix needed). Leave out to get an upload link.' },
      },
    },
  },
  {
    name: 'list_assets',
    description: 'Files uploaded for this team, newest first, with their URLs.',
    inputSchema: { type: 'object', properties: { limit: { type: 'number' } } },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'delete_asset',
    description: 'Delete an uploaded file (pass its URL). Renders that already used it are not affected.',
    inputSchema: { type: 'object', properties: { asset: { type: 'string' } }, required: ['asset'] },
    annotations: { destructiveHint: true },
  },
  {
    name: 'list_teams',
    description: 'Teams this connection can use. Pass a team\'s slug as "team" to other tools; without it they use the default team.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'search_templates',
    description: 'Search templates for inspiration: the public loopwind gallery (~100 templates: social cards, OG images, ads, app store screenshots, logo loops, text animations, scenes…) and the team\'s own templates. Matches names, descriptions and source code (e.g. "counter", "morph", "vertical ad"). Empty query lists everything.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
        scope: { type: 'string', enum: ['all', 'library', 'team'], description: 'Default: all' },
        type: { type: 'string', enum: ['image', 'video'] },
        limit: { type: 'number', description: 'Default 10, max 50' },
      },
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'get_template',
    description: 'Read a template: source code, props (name, type, default), size, duration and preview. Looks in the project first, then the public library. Use source: "library" to force the gallery version.',
    inputSchema: {
      type: 'object',
      properties: { name: { type: 'string' }, project, source: { type: 'string', enum: ['project', 'library'] } },
      required: ['name'],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'get_template_guide',
    description: 'How to write loopwind templates: meta, image/video templates, helpers (tw, image, qr, template, split, counter, pointer), animation classes, scenes and what the renderer supports. Read before writing a template. (The same guide as the loopwind skill, for clients without MCP skills support.)',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'list_projects',
    description: 'The team\'s projects, plan and usage this month.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'create_project',
    description: 'Create a project (a separate folder of templates).',
    inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'] },
  },
  {
    name: 'list_templates',
    description: 'Templates in a project, with their props.',
    inputSchema: { type: 'object', properties: { project } },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'use_template',
    description: 'Copy a public gallery template into a project (with any templates it embeds), so it can be edited and rendered. Existing templates are kept unless overwrite is true.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Library template name' },
        as: { type: 'string', description: 'Name in the project (default: same name)' },
        overwrite: { type: 'boolean' },
        project,
      },
      required: ['name'],
    },
  },
  {
    name: 'save_template',
    description: 'Create or replace a template in a project. Pass "source" (template.tsx) and/or "files" (path → content, relative to the template folder; binary files as "base64:<data>").',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Lowercase, digits, dashes' },
        source: { type: 'string', description: 'Contents of template.tsx' },
        files: { type: 'object', additionalProperties: { type: 'string' } },
        project,
      },
      required: ['name'],
    },
  },
  {
    name: 'delete_template',
    description: 'Delete a template from a project.',
    inputSchema: { type: 'object', properties: { name: { type: 'string' }, project }, required: ['name'] },
    annotations: { destructiveHint: true },
  },
  {
    name: 'render',
    description: 'Render a project template to a hosted file and return its URL. Video: mp4 (default) or gif; image: png (default), jpg, webp or svg. New renders run as jobs: if one takes longer than ~50s this returns a job id to follow with get_render_job. Identical requests return the existing URL instantly.',
    inputSchema: {
      type: 'object',
      properties: {
        template: { type: 'string' },
        props: { type: 'object', description: 'Template props; omitted props use the template defaults' },
        format: { type: 'string', enum: ['mp4', 'gif', 'png', 'jpg', 'webp', 'svg'] },
        optimize: { type: 'boolean', description: 'Images only (png, jpg, webp): re-compress with Cloudflare Images for a smaller file at the same size' },
        project,
      },
      required: ['template'],
    },
  },
  {
    name: 'get_render_job',
    description: 'Progress of a render that was still running when render returned (status, stage, progress 0–1, and the URL once done).',
    inputSchema: { type: 'object', properties: { job: { type: 'string', description: 'Job id from render' } }, required: ['job'] },
  },
  {
    name: 'cancel_render_job',
    description: 'Cancel a queued or running render.',
    inputSchema: { type: 'object', properties: { job: { type: 'string' } }, required: ['job'] },
  },
  {
    name: 'list_renders',
    description: 'Recent renders with their URLs.',
    inputSchema: {
      type: 'object',
      properties: { project, template: { type: 'string' }, limit: { type: 'number' } },
    },
    annotations: { readOnlyHint: true },
  },
];

// Every tool (but list_teams) takes an optional team.
const TOOLS = TOOLS_BASE.map((t) => t.name === 'list_teams' ? t : {
  ...t,
  inputSchema: { ...t.inputSchema, properties: { ...(t.inputSchema.properties ?? {}), team: { type: 'string', description: 'Team slug (default: the first team of this connection). See list_teams.' } } },
});

type Args = Record<string, any>;

async function callTool(env: Env, team: Team, origin: string, name: string, a: Args): Promise<unknown> {
  const proj = () => getProject(env, team.id, typeof a.project === 'string' && a.project ? a.project : 'default');

  switch (name) {
    case 'search_templates': {
      const scope = a.scope ?? 'all';
      const limit = Math.min(Number(a.limit) || 10, 50);
      const results: Record<string, unknown>[] = [];
      if (scope !== 'library') {
        for (const p of await listProjects(env, team.id)) {
          const { files } = await loadBundle(env, p.id);
          const docs = describeTemplates(files)
            .filter((t) => !a.type || t.type === a.type)
            .map((t) => ({ ...t, source: files[`templates/${t.name}/template.tsx`] ?? '', title: t.name, project: p.slug }));
          for (const t of search(docs, a.query ?? '', limit)) {
            results.push({ from: 'team', project: t.project, name: t.name, type: t.type, props: t.props.map((x) => x.name), score: t.score + 2 });
          }
        }
      }
      if (scope !== 'team') {
        const lib = (await loadLibrary(env)).filter((t) => !a.type || t.type === a.type);
        for (const t of search(lib, a.query ?? '', limit)) results.push({ from: 'library', ...summarize(t), score: t.score });
      }
      results.sort((x, y) => (y.score as number) - (x.score as number));
      return { results: results.slice(0, limit).map(({ score: _, ...r }) => r) };
    }

    case 'get_template': {
      if (a.source !== 'library') {
        try {
          const t = await getTemplate(env, await proj(), a.name);
          return { from: 'project', ...t };
        } catch (e) {
          if (!(e instanceof HttpError && e.status === 404) || a.source === 'project') throw e;
        }
      }
      const t = await libraryTemplate(env, a.name);
      return {
        from: 'library', ...summarize(t), info: templateInfo(t.source), exampleProps: t.exampleProps, uses: t.uses,
        files: t.files, source: t.source,
        next: `use_template { "name": "${t.name}" } copies it into a project so you can edit and render it.`,
      };
    }

    case 'get_template_guide':
      return TEMPLATE_GUIDE;

    case 'list_projects': {
      const use = await usage(env, team.id);
      return {
        team: team.name,
        plan: isMetered(env, team) ? planFor(team).name : 'Unmetered',
        credit: isMetered(env, team) ? formatBalance(balance(team)) : 'unlimited',
        thisMonth: { renders: use.renders, cached: use.cached, spent: formatUsd(use.spentMicros) },
        pricing: 'Renders are billed by render time (~$0.002 for a 6s 1080p video); cached renders are free.',
        projects: (await listProjects(env, team.id)).map((p) => ({ slug: p.slug, name: p.name })),
      };
    }

    case 'create_project': {
      const p = await createProject(env, team, String(a.name ?? ''));
      return { slug: p.slug, name: p.name };
    }

    case 'list_templates': {
      const p = await proj();
      return { project: p.slug, templates: describeTemplates((await loadBundle(env, p.id)).files).map(({ files: _, ...t }) => t) };
    }

    case 'use_template':
      return useLibraryTemplate(env, await proj(), String(a.name), { as: a.as, overwrite: !!a.overwrite });

    case 'save_template': {
      const files: Record<string, string> = { ...(a.files ?? {}) };
      if (typeof a.source === 'string') files['template.tsx'] = a.source;
      return saveTemplate(env, await proj(), String(a.name), files);
    }

    case 'delete_template':
      return deleteTemplate(env, await proj(), String(a.name));

    case 'render': {
      const p = await proj();
      // Wait up to ~50s (MCP clients time out); longer renders return the job to check with get_render_job.
      const r = await renderAndWait(env, team, p, origin, { template: a.template, props: a.props ?? {}, format: a.format, optimize: !!a.optimize, source: 'mcp' }, 50_000);
      if (!r.done) return { status: 'running', job: r.job.id, progress: r.job.progress, stage: r.job.stage, next: 'Call get_render_job with this job id until it is done.' };
      return { ...r.result, costMicros: undefined, cost: formatUsd(r.result.costMicros) };
    }

    case 'get_render_job': {
      const j = jobJson(origin, await getJob(env, team.id, String(a.job)));
      return { id: j.id, status: j.status, stage: j.stage, progress: j.progress, url: j.url, error: j.error, log: j.status === 'failed' ? j.log : undefined, template: j.template, project: j.project };
    }

    case 'cancel_render_job': {
      const j = jobJson(origin, await cancelJob(env, team.id, String(a.job)));
      return { id: j.id, status: j.status, stage: j.stage };
    }

    case 'get_theme': {
      const p = await proj();
      const [teamText, { files }] = await Promise.all([loadTeamConfig(env, team.id), loadBundle(env, p.id)]);
      return { team: parseObject(teamText), project: parseObject(files['loopwind.json']), effective: mergeConfig(teamText, files['loopwind.json']) };
    }

    case 'set_theme': {
      const HEX = /^#[0-9a-f]{6}$/i;
      const patch = (cur: Record<string, unknown>) => {
        const next = { ...cur };
        for (const field of ['colors', 'fonts'] as const) {
          const changes = a[field];
          if (changes === undefined) continue;
          if (!changes || typeof changes !== 'object' || Array.isArray(changes)) throw new HttpError(400, `${field} must be an object`);
          const merged: Record<string, unknown> = { ...((next[field] as Record<string, unknown>) ?? {}) };
          for (const [k, v] of Object.entries(changes)) {
            if (v === null) { delete merged[k]; continue; }
            if (field === 'colors' && !(typeof v === 'string' && HEX.test(v)) && (typeof v !== 'object' || Array.isArray(v))) throw new HttpError(400, `Color ${k} must be a hex color like #1d4ed8`);
            merged[k] = typeof v === 'string' ? v.toLowerCase() : v;
          }
          if (Object.keys(merged).length) next[field] = merged; else delete next[field];
        }
        return JSON.stringify(next, null, 2) + '\n';
      };
      if (a.scope === 'project') {
        const p = await proj();
        const { files } = await loadBundle(env, p.id);
        await saveProjectConfig(env, p, patch(parseObject(files['loopwind.json'])));
        const teamText = await loadTeamConfig(env, team.id);
        return { saved: 'project', project: p.slug, effective: mergeConfig(teamText, (await loadBundle(env, p.id)).files['loopwind.json']) };
      }
      await saveTeamConfig(env, team.id, patch(parseObject(await loadTeamConfig(env, team.id))));
      return { saved: 'team', team: team.slug, theme: parseObject(await loadTeamConfig(env, team.id)) };
    }

    case 'upload_asset': {
      if (typeof a.data !== 'string' || !a.data) return { ...(await createUploadLink(env, team.id, origin, a.filename)), next: 'Run the example command with your file path; it prints the asset URL as JSON.' };
      const b64 = a.data.replace(/^data:[^;,]+;base64,/, '').replace(/\s+/g, '');
      if (b64.length > Math.ceil(ASSET_LIMITS.inlineBytes / 3) * 4) throw new HttpError(413, `Too big to send inline (max ${ASSET_LIMITS.inlineBytes / 1024 / 1024} MB). Call upload_asset without "data" to get an upload link.`);
      let bytes: Uint8Array;
      try { bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)); } catch { throw new HttpError(400, '"data" is not valid base64'); }
      return assetJson(origin, await storeAsset(env, team.id, bytes, a.filename));
    }

    case 'list_assets': {
      const rows = await listAssets(env, team.id, Number(a.limit) || 50);
      return { assets: rows.map((r) => assetJson(origin, r)), usage: await assetUsage(env, team.id) };
    }

    case 'delete_asset':
      return deleteAsset(env, team.id, String(a.asset ?? ''));

    case 'list_renders': {
      const p = await proj();
      const rows = await recentRenders(env, { projectId: p.id, template: a.template }, Number(a.limit) || 20);
      return { renders: rows.map((r) => renderJson(origin, r)) };
    }
  }
  throw new HttpError(400, `Unknown tool: ${name}`);
}

interface RpcRequest {
  jsonrpc: '2.0';
  id?: string | number | null;
  method: string;
  params?: Args;
}

const rpcResult = (id: RpcRequest['id'], result: unknown) => ({ jsonrpc: '2.0', id, result });
const rpcError = (id: RpcRequest['id'], code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });

const allowedTeams = (props: McpProps) => props.teamIds?.length ? props.teamIds : [props.teamId];

async function teamById(env: Env, props: McpProps, teamId: string): Promise<Team> {
  if (props.userId) {
    // Membership is checked on every call, so removing someone from a team cuts off their agents too.
    const m = await membershipById(env, props.userId, teamId);
    if (!m) throw new HttpError(403, 'You are no longer a member of this team');
    return m.team;
  }
  const team = await env.DB.prepare(`${TEAM_SELECT} WHERE id = ?`).bind(teamId).first<Team>();
  if (!team) throw new HttpError(403, 'Team not found');
  return team;
}

/** The team a tool call works on: its `team` argument, the team a job belongs to, or the default. */
async function teamFor(env: Env, props: McpProps, name: string, a: Args): Promise<Team> {
  const allowed = allowedTeams(props);
  if (typeof a.team === 'string' && a.team) {
    const row = await env.DB.prepare(`SELECT id FROM teams WHERE slug = ?`).bind(a.team).first<{ id: string }>();
    if (!row || !allowed.includes(row.id)) throw new HttpError(403, `This connection can't use the team "${a.team}". Call list_teams to see the teams it can use.`);
    return teamById(env, props, row.id);
  }
  // Jobs are looked up in whichever team started them.
  if ((name === 'get_render_job' || name === 'cancel_render_job') && allowed.length > 1 && a.job) {
    const row = await env.DB.prepare('SELECT team_id FROM jobs WHERE id = ?').bind(String(a.job)).first<{ team_id: string }>();
    if (row && allowed.includes(row.team_id)) return teamById(env, props, row.team_id);
  }
  return teamById(env, props, props.teamId);
}

async function listTeams(env: Env, props: McpProps) {
  const teams = [];
  for (const id of allowedTeams(props)) {
    const t = await teamById(env, props, id).catch(() => null);
    if (t) teams.push({ slug: t.slug, name: t.name, default: id === props.teamId });
  }
  return { teams };
}

async function handleRpc(env: Env, props: McpProps, origin: string, msg: RpcRequest): Promise<object | null> {
  const id = msg.id;
  const isNotification = id === undefined;
  try {
    switch (msg.method) {
      case 'initialize': {
        const requested = msg.params?.protocolVersion;
        return rpcResult(id, {
          protocolVersion: VERSIONS.includes(requested) ? requested : VERSIONS[VERSIONS.length - 1],
          capabilities: CAPABILITIES,
          serverInfo: { name: 'loopwind', title: 'loopwind', version: '0.1.0' },
          instructions: INSTRUCTIONS,
        });
      }
      case 'server/discover':
        return rpcResult(id, {
          resultType: 'complete',
          supportedVersions: VERSIONS,
          capabilities: CAPABILITIES,
          serverInfo: { name: 'loopwind', title: 'loopwind', version: '0.1.0' },
          instructions: INSTRUCTIONS,
        });
      case 'skills/list':
      case 'skills/get':
      case 'resources/list':
      case 'resources/templates/list':
      case 'resources/read':
        try {
          return rpcResult(id, await handleSkillsMethod(env, msg.method, msg.params));
        } catch (e) {
          if (e instanceof InvalidParams) return rpcError(id, -32602, e.message);
          throw e;
        }
      case 'ping':
        return rpcResult(id, {});
      case 'tools/list':
        return rpcResult(id, { tools: TOOLS });
      case 'tools/call': {
        const name = String(msg.params?.name ?? '');
        if (!TOOLS.some((t) => t.name === name)) return rpcError(id, -32602, `Unknown tool: ${name}`);
        const args: Args = msg.params?.arguments ?? {};
        try {
          const out = name === 'list_teams' ? await listTeams(env, props) : await callTool(env, await teamFor(env, props, name, args), origin, name, args);
          const text = typeof out === 'string' ? out : JSON.stringify(out, null, 2);
          return rpcResult(id, {
            content: [{ type: 'text', text }],
            ...(typeof out === 'object' && out !== null && !Array.isArray(out) ? { structuredContent: out } : {}),
          });
        } catch (e) {
          // Tool errors go back to the model as results, so it can fix its input and retry.
          if (e instanceof HttpError) {
            const text = e.details?.log ? `${e.message}\n\n${String(e.details.log).slice(-4000)}` : e.message;
            return rpcResult(id, { content: [{ type: 'text', text }], isError: true });
          }
          throw e;
        }
      }
      default:
        if (isNotification) return null;
        return rpcError(id, -32601, `Method not found: ${msg.method}`);
    }
  } catch (e) {
    if (isNotification) return null;
    if (e instanceof HttpError) return rpcError(id, -32000, e.message);
    console.error(e);
    return rpcError(id, -32603, 'Internal error');
  }
}

export async function handleMcp(req: Request, env: Env, props: McpProps): Promise<Response> {
  if (req.method !== 'POST') {
    return new Response(null, { status: 405, headers: { allow: 'POST' } });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json(rpcError(null, -32700, 'Parse error'), { status: 400 });
  }
  const origin = env.PUBLIC_URL?.replace(/\/$/, '') ?? new URL(req.url).origin;
  const messages = (Array.isArray(body) ? body : [body]) as RpcRequest[];
  const replies = (await Promise.all(messages.map((m) => handleRpc(env, props, origin, m)))).filter((r) => r !== null);
  if (!replies.length) return new Response(null, { status: 202 });
  return Response.json(Array.isArray(body) ? replies : replies[0]);
}
