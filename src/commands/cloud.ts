/**
 * Cloud commands: login, logout, whoami, link, push, pull. (`render --cloud` is in render.ts.)
 */
import chalk from 'chalk';
import ora from 'ora';
import os from 'os';
import path from 'path';
import fsp from 'fs/promises';
import open from 'open';
import { CWD, getLoopwindDir } from '../lib/constants.js';
import {
  CLOUD_URL, CloudError, api, ask, authFile, clearAuth, collectFiles, confirm, describeDiff, diffFiles, hashFiles,
  interactive, isEmptyDiff, isTeamKey, readAuth, readLink, readSync, requireAuth, requireLink, saveAuth, saveLink,
  select, withoutLink, writeFiles, writeSync,
} from '../lib/cloud.js';

interface Team { slug: string; name: string; role: string }
interface Project { slug: string; name: string }

const rel = (p: string) => path.relative(CWD, p) || p;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Run a command, printing CloudErrors plainly */
export function cloudAction<A extends unknown[]>(fn: (...args: A) => Promise<void>) {
  return async (...args: A) => {
    try {
      await fn(...args);
    } catch (e) {
      if (e instanceof CloudError) {
        console.error(chalk.red(`\n✖ ${e.message}\n`));
        // A failed render sends back the renderer's output: show its last lines, where the error is
        const log = (e as any).data?.log;
        if (typeof log === 'string' && log.trim()) {
          const lines = log.trim().split('\n').filter((l: string) => l.trim()).slice(-12);
          console.error(chalk.dim(lines.join('\n')) + '\n');
        }
        process.exit(1);
      }
      throw e;
    }
  };
}

// ── login / logout / whoami ──────────────────────────────────────────────────

export async function loginCommand(): Promise<void> {
  const existing = readAuth();
  if (existing && !process.env.LOOPWIND_TOKEN && !process.env.LOOPWIND_API_KEY) {
    try {
      const me = await api('GET', '/me', { token: existing.token });
      console.log(chalk.green(`\n✔ Already signed in as ${me.user?.email ?? existing.email}`) + chalk.dim('  (loopwind logout to switch)\n'));
      return;
    } catch {
      // Revoked or expired: sign in again
    }
  }

  const name = `CLI on ${os.hostname().replace(/\.local$/, '')}`;
  const start = await api('POST', '/cli/login', { body: { name }, token: null });
  console.log(`\n  Your sign-in code: ${chalk.bold.cyan(start.userCode)}\n`);
  console.log(`  Open ${chalk.underline(start.url)}`);
  console.log(chalk.dim('  and check the code matches.\n'));
  if (interactive()) open(start.url).catch(() => {});

  const spinner = ora('Waiting for you to approve in the browser...').start();
  const deadline = Date.now() + start.expiresIn * 1000;
  while (Date.now() < deadline) {
    await sleep(start.interval * 1000);
    try {
      const done = await api('POST', '/cli/token', { body: { deviceCode: start.deviceCode }, token: null });
      await saveAuth({ token: done.token, email: done.user.email });
      spinner.succeed(chalk.green(`Signed in as ${chalk.bold(done.user.email)}`));
      console.log(chalk.dim(`  Saved to ${authFile().replace(os.homedir(), '~')}`));
      const link = await readLink();
      console.log(link ? chalk.dim(`  This folder is linked to ${link.team}/${link.project}.\n`) : `\n  Next: ${chalk.cyan('loopwind link')} to connect this folder to a team and project.\n`);
      return;
    } catch (e) {
      if (e instanceof CloudError && e.status === 428) continue;
      spinner.fail(chalk.red((e as Error).message));
      process.exit(1);
    }
  }
  spinner.fail(chalk.red('The sign-in code expired. Run `loopwind login` again.'));
  process.exit(1);
}

export async function logoutCommand(): Promise<void> {
  const auth = readAuth();
  if (!auth || process.env.LOOPWIND_TOKEN || process.env.LOOPWIND_API_KEY) {
    await clearAuth();
    console.log(chalk.dim('\nNot signed in.\n'));
    return;
  }
  await api('POST', '/cli/logout', { token: auth.token }).catch(() => {});
  await clearAuth();
  console.log(chalk.green(`\n✔ Signed out${auth.email ? ` (${auth.email})` : ''}. The token was revoked.\n`));
}

export async function whoamiCommand(): Promise<void> {
  const auth = requireAuth();
  const link = await readLink();
  if (isTeamKey(auth.token)) {
    const me = await api('GET', '/me');
    console.log(`\nTeam API key for ${chalk.bold(me.team.name)} (${me.team.slug})`);
  } else {
    const me = await api('GET', '/me');
    console.log(`\nSigned in as ${chalk.bold(me.user.email)} on ${CLOUD_URL}`);
    if (me.teams.length) console.log(chalk.dim(`Teams: ${me.teams.map((t: Team) => `${t.slug} (${t.role})`).join(', ')}`));
  }
  if (link) {
    const me = await api('GET', '/me', { team: link.team });
    const plan = me.creditUsd == null ? me.plan.name : `${me.plan.name} · $${me.creditUsd.toFixed(2)} credit`;
    console.log(`Linked: ${chalk.bold(`${me.team.slug}/${link.project}`)} ${chalk.dim(`· ${plan}`)}`);
  } else {
    console.log(chalk.dim('This folder is not linked. Run `loopwind link`.'));
  }
  console.log();
}

// ── link ─────────────────────────────────────────────────────────────────────

interface LinkOptions { team?: string; project?: string; yes?: boolean }

export async function linkCommand(options: LinkOptions): Promise<void> {
  const auth = requireAuth();
  const current = await readLink();
  const canPrompt = interactive() && !options.yes;
  const defaultName = path.basename(CWD);

  // Team
  let team: Team;
  if (isTeamKey(auth.token)) {
    const me = await api('GET', '/me');
    team = { slug: me.team.slug, name: me.team.name, role: 'owner' };
  } else {
    const { teams } = await api<{ teams: Team[] }>('GET', '/teams');
    const wanted = options.team ?? (canPrompt ? undefined : current?.team || (teams.length === 1 ? teams[0].slug : undefined));
    if (wanted) {
      const found = teams.find((t) => t.slug === wanted);
      if (!found) throw new CloudError(0, `You're not in a team "${wanted}". Your teams: ${teams.map((t) => t.slug).join(', ') || 'none'}`);
      team = found;
    } else {
      if (!canPrompt) throw new CloudError(0, 'Pick a team with --team <slug>.');
      const choices = [...teams.map((t) => ({ label: t.name, hint: `${t.slug} · ${t.role}` })), { label: chalk.green('+ New team') }];
      const i = await select('Which team?', choices, Math.max(0, teams.findIndex((t) => t.slug === current?.team)));
      if (i === teams.length) {
        const name = await ask('Team name:', defaultName);
        team = await api<Team>('POST', '/teams', { body: { name } });
        console.log(chalk.green(`  ✔ Created team ${team.name}`));
      } else team = teams[i];
    }
  }

  // Project
  const { projects } = await api<{ projects: Project[] }>('GET', '/projects', { team: team.slug });
  let project: Project;
  const wantedProject = options.project ?? (canPrompt ? undefined : current?.team === team.slug ? current.project : undefined);
  if (wantedProject) {
    const found = projects.find((p) => p.slug === wantedProject);
    if (found) project = found;
    else if (canPrompt && !(await confirm(`No project "${wantedProject}" in ${team.slug}. Create it?`, true))) throw new CloudError(0, 'Cancelled');
    else project = await api<Project>('POST', '/projects', { team: team.slug, body: { name: wantedProject } });
  } else {
    if (!canPrompt) throw new CloudError(0, 'Pick a project with --project <slug>.');
    const canCreate = team.role === 'owner' || team.role === 'admin';
    const choices = [...projects.map((p) => ({ label: p.name, hint: p.slug })), ...(canCreate ? [{ label: chalk.green('+ New project') }] : [])];
    const i = await select('Which project?', choices, Math.max(0, projects.findIndex((p) => p.slug === current?.project)));
    if (i === projects.length) {
      const name = await ask('Project name:', defaultName);
      project = await api<Project>('POST', '/projects', { team: team.slug, body: { name } });
      console.log(chalk.green(`  ✔ Created project ${project.name}`));
    } else project = projects[i];
  }

  const file = await saveLink({ team: team.slug, project: project.slug });
  console.log(chalk.green(`\n✔ Linked ${chalk.bold(rel(getLoopwindDir()))} to ${chalk.bold(`${team.slug}/${project.slug}`)}`) + chalk.dim(`  (saved in ${rel(file)})`));

  // What next: compare with what's there
  const remote = await api('GET', `/projects/${encodeURIComponent(project.slug)}/project`, { team: team.slug });
  const remoteCount = Object.keys(remote.files).filter((p) => p.endsWith('/template.tsx')).length;
  const localCount = Object.keys(await collectFiles()).filter((p) => p.endsWith('/template.tsx')).length;
  if (remoteCount && !localCount) console.log(`  The project has ${remoteCount} template${remoteCount === 1 ? '' : 's'}. Run ${chalk.cyan('loopwind pull')} to download them.`);
  else if (localCount && !remoteCount) console.log(`  Run ${chalk.cyan('loopwind push')} to upload your ${localCount} template${localCount === 1 ? '' : 's'}.`);
  else if (localCount && remoteCount) console.log(`  Both have templates: ${chalk.cyan('loopwind pull')} to take the platform's, or ${chalk.cyan('loopwind push --force')} to replace them with yours.`);
  console.log(chalk.dim(`  Dashboard: ${CLOUD_URL}/platform/${team.slug}\n`));
}

// ── push / pull ──────────────────────────────────────────────────────────────

const projectRoute = (slug: string) => `/projects/${encodeURIComponent(slug)}/project`;

export async function pushCommand(options: { force?: boolean }): Promise<void> {
  requireAuth();
  const link = await requireLink();
  const spinner = ora('Comparing with the platform...').start();
  const local = withoutLink(await collectFiles());
  if (!Object.keys(local).some((p) => p.endsWith('/template.tsx'))) {
    spinner.fail(chalk.red(`No templates in ${rel(getLoopwindDir())}/templates to push.`));
    process.exit(1);
  }
  const remote = await api('GET', projectRoute(link.project), { team: link.team });
  const state = await readSync(link);
  const remoteHashes = hashFiles(withoutLink(remote.files));
  const localHashes = hashFiles(local);

  // Someone changed the project on the platform since this folder last synced
  const remoteChanged = state ? state.version !== remote.version : Object.keys(remote.files).some((p) => p !== 'loopwind.json');
  const theirs = diffFiles(state?.files ?? {}, remoteHashes);
  if (remoteChanged && !options.force && !isEmptyDiff(diffFiles(localHashes, remoteHashes))) {
    spinner.fail(chalk.red(state ? 'The project changed on the platform since your last push or pull.' : 'The project already has templates on the platform.'));
    if (state && !isEmptyDiff(theirs)) console.log(chalk.dim(`  Their changes: ${describeDiff(theirs)}`));
    console.log(`  Run ${chalk.cyan('loopwind pull')} first, or ${chalk.cyan('loopwind push --force')} to replace the platform's version with yours.\n`);
    process.exit(1);
  }

  const changes = diffFiles(remoteHashes, localHashes);
  if (isEmptyDiff(changes)) {
    await writeSync({ ...link, version: remote.version, files: localHashes });
    spinner.succeed(chalk.green(`Up to date with ${link.team}/${link.project}`));
    return;
  }
  spinner.text = `Pushing ${describeDiff(changes)}...`;
  const saved = await api('PUT', projectRoute(link.project), { team: link.team, body: { files: local, baseVersion: remote.version } });
  await writeSync({ ...link, version: saved.version, files: localHashes });
  spinner.succeed(chalk.green(`Pushed ${describeDiff(changes)} to ${chalk.bold(`${link.team}/${link.project}`)}`));
  console.log(chalk.dim(`  ${saved.templates.length} template${saved.templates.length === 1 ? '' : 's'} on the platform · ${CLOUD_URL}/platform/${link.team}\n`));
}

export async function pullCommand(options: { force?: boolean }): Promise<void> {
  requireAuth();
  const link = await requireLink();
  const spinner = ora(`Pulling ${link.team}/${link.project}...`).start();
  const remote = await api('GET', projectRoute(link.project), { team: link.team });
  const local = withoutLink(await collectFiles());
  const state = await readSync(link);
  const localHashes = hashFiles(local);

  const remoteFiles = withoutLink(remote.files);
  const remoteHashes2 = hashFiles(remoteFiles);
  const base = state?.files;

  // Three-way: take the platform's version where only it changed, keep local edits where only you
  // changed, and stop on files both sides changed differently (unless --force).
  const write: Record<string, string> = {};
  const removed: string[] = [];
  const conflicts: string[] = [];
  for (const p of new Set([...Object.keys(remoteHashes2), ...Object.keys(localHashes), ...Object.keys(base ?? {})])) {
    const r = remoteHashes2[p], l = localHashes[p], b = base?.[p];
    if (r === l) continue;
    if (base && r === b) continue; // only you changed it
    const takeRemote = (base && l === b) || (!base && l === undefined) || options.force;
    if (!base && r === undefined) continue; // a local file the platform never had
    if (!takeRemote) { conflicts.push(p); continue; }
    if (r === undefined) removed.push(p);
    else write[p] = remoteFiles[p];
  }
  if (conflicts.length) {
    spinner.fail(chalk.red(`You and the platform both changed ${conflicts.length} file${conflicts.length === 1 ? '' : 's'}:`));
    for (const p of conflicts.slice(0, 10)) console.log(chalk.dim(`  ${p}`));
    console.log(`  Run ${chalk.cyan('loopwind pull --force')} to take the platform's version, or ${chalk.cyan('loopwind push --force')} to keep yours.\n`);
    process.exit(1);
  }
  const changes = { added: Object.keys(write).filter((p) => !(p in localHashes)), changed: Object.keys(write).filter((p) => p in localHashes), removed };
  if (isEmptyDiff(changes)) {
    await writeSync({ ...link, version: remote.version, files: remoteHashes2 });
    spinner.succeed(chalk.green(`Already up to date with ${link.team}/${link.project}`));
    return;
  }
  await writeFiles(write, removed);
  // loopwind.json came from the platform without the link: put it back
  await saveLink(link);
  await writeSync({ ...link, version: remote.version, files: remoteHashes2 });
  spinner.succeed(chalk.green(`Pulled ${describeDiff(changes)} from ${chalk.bold(`${link.team}/${link.project}`)}`));
  console.log();
}

// ── render --cloud ───────────────────────────────────────────────────────────

/**
 * Render on the platform: sends this folder's templates as they are (no push needed; the linked
 * project isn't changed), prints the permanent link and saves the file like a local render.
 */
export async function renderCloud(templateName: string, props: Record<string, unknown>, options: { out?: string; format?: string; open?: boolean }): Promise<void> {
  requireAuth();
  const link = await requireLink();
  if (templateName.endsWith('.tsx') || templateName.includes('/')) {
    throw new CloudError(0, '--cloud renders templates in your loopwind folder by name, e.g. `loopwind render promo --cloud`.');
  }
  const spinner = ora(`Rendering ${templateName} on ${link.team}/${link.project}...`).start();
  const files = withoutLink(await collectFiles());
  if (!files[`templates/${templateName}/template.tsx`]) {
    spinner.fail(chalk.red(`Template not found: templates/${templateName}/template.tsx`));
    process.exit(1);
  }
  // --format defaults to png locally; leave it out so the platform picks png or mp4 by template type
  const format = options.format && options.format !== 'png' ? options.format : undefined;
  const r = await api('POST', `/projects/${encodeURIComponent(link.project)}/render`, {
    team: link.team,
    body: { template: templateName, props, ...(format ? { format } : {}), files },
  });
  const out = options.out ?? path.join(getLoopwindDir(), 'out', `${templateName}.${r.format}`);
  const res = await fetch(r.url);
  if (!res.ok) throw new CloudError(res.status, `Rendered, but downloading ${r.url} failed (${res.status})`);
  await fsp.mkdir(path.dirname(path.resolve(out)), { recursive: true });
  await fsp.writeFile(out, Buffer.from(await res.arrayBuffer()));
  const how = r.cached ? 'cached, free' : `${((r.renderMs ?? 0) / 1000).toFixed(1)}s${r.costMicros ? `, $${(r.costMicros / 1e6).toFixed(4)}` : ''}`;
  spinner.succeed(chalk.green(`Rendered on the platform (${how})`));
  console.log(`  ${chalk.bold(r.url)}`);
  console.log(chalk.dim(`  Saved to ${rel(out)}\n`));
  if (options.open) open(r.url).catch(() => {});
}
