/**
 * The loopwind Agent Skill over MCP (the io.modelcontextprotocol/skills extension, SEP-2640):
 * skills/list and skills/get describe the skill; its files are resources at skill://loopwind/...
 * read with resources/read. Clients without the extension still get the same guide from the
 * get_template_guide tool.
 */
import skillSource from '../../SKILL.md';
import { type Env, sha256 } from './lib/env';
import { loadLibrary } from './lib/library';

export const SKILLS_EXTENSION = 'io.modelcontextprotocol/skills';
const ROOT = 'skill://loopwind';
const CACHE = { ttlMs: 300_000, cacheScope: 'public' as const };

// SKILL.md's frontmatter must match the listing exactly, so it's built from this object.
const FRONTMATTER = {
  name: 'loopwind',
  description:
    'Use when making images or videos with the loopwind MCP server: finding a gallery template to start from, writing or editing React + Tailwind templates, and rendering them to hosted MP4/GIF/PNG links.',
};

/** The template-writing part of the repo's SKILL.md (the CLI-only intro and shell commands are left out). */
export const TEMPLATE_GUIDE = skillSource.slice(skillSource.indexOf('## Image template'));

const yamlString = (s: string) => JSON.stringify(s); // JSON strings are valid YAML scalars

function skillMd(): string {
  return `---
name: ${FRONTMATTER.name}
description: ${yamlString(FRONTMATTER.description)}
---

# loopwind over MCP

loopwind renders images and videos from React + Tailwind templates (Takumi) in the cloud. A team has
projects; each project is a folder of templates that can embed each other with \`template('name', props)\`.

## Workflow

1. **Find a starting point.** \`search_templates\` searches the public gallery (about 100 templates; the
   catalog is in [references/gallery.md](references/gallery.md)) and the team's own templates, by name,
   description and source code. Look at the \`preview\` URLs.
2. **Read it.** \`get_template\` returns the source, its props (name, type, default), size and duration.
3. **Make it yours.** \`use_template\` copies a gallery template (and the templates it embeds) into a project.
   Edit with \`save_template\` (pass \`source\` for template.tsx). Keep \`meta.props\` and the destructured
   defaults up to date: the dashboard builds its form from them. For repeatable content (changelog items,
   features, speakers) declare \`{ type: 'list', label, min, max, item: { title: 'string', ... } }\`: the form
   shows a group of fields per item with add, remove and reorder.
4. **Render.** \`render\` with \`props\` returns a permanent URL. Video: mp4 (default) or gif; image: png
   (default), jpg, webp or svg. Omitted props use the template's defaults.
5. **Iterate.** When a render fails, the error includes the CLI log: fix the template and render again.

## Faster iteration on your own machine

If you can run shell commands, build the template locally and upload it when it's done. Local renders are
free and take about a second (a 10-second video in under 2 seconds), so you can render after every change and
look at the result:

\`\`\`bash
curl -fsSL https://loopwind.dev/install.sh | bash   # the loopwind CLI (needs Node.js 18+)
loopwind login                                     # opens the browser to sign in
loopwind link --team <team> --project <project> -y # links this folder (the project is created if needed)
loopwind pull                                      # templates + the team's brand theme into ./loopwind
loopwind render <template> '{"title":"Hi"}' --out out.mp4   # repeat while you edit
loopwind push                                      # upload the finished templates
\`\`\`

Then \`loopwind render <template> '{…}' --cloud\`, or \`render\` over MCP, for the hosted, shareable URL. Use this when a template needs
many rounds of changes; for a quick edit or a single render, the MCP tools alone are simpler.

Most tools take an optional \`project\` (default: "default"). Renders are billed by render time
(about $0.002 for a 6-second 1080p video); asking for the same template + props again is free and instant.

${TEMPLATE_GUIDE}`;
}

async function galleryMd(env: Env): Promise<string> {
  const lib = await loadLibrary(env);
  const byCategory = new Map<string, typeof lib>();
  for (const t of lib) {
    const key = t.categoryTitle ?? 'Other';
    byCategory.set(key, [...(byCategory.get(key) ?? []), t]);
  }
  const sections = [...byCategory].map(([cat, list]) =>
    `## ${cat}\n\n${list.map((t) => `- **${t.name}** (${t.type}): ${t.description || t.title}${t.preview ? ` [preview](${t.preview})` : ''}`).join('\n')}`);
  return `# Template gallery\n\nEvery template here can be copied into a project with \`use_template\` and read with \`get_template\`.\n\n${sections.join('\n\n')}\n`;
}

interface SkillFile {
  uri: string;
  name: string;
  mimeType: string;
  text: string;
}

async function files(env: Env): Promise<SkillFile[]> {
  return [
    { uri: `${ROOT}/SKILL.md`, name: FRONTMATTER.name, mimeType: 'text/markdown', text: skillMd() },
    { uri: `${ROOT}/references/gallery.md`, name: 'gallery.md', mimeType: 'text/markdown', text: await galleryMd(env) },
  ];
}

async function skillEntry(env: Env) {
  const all = await files(env);
  return {
    uri: `${ROOT}/SKILL.md`,
    frontmatter: FRONTMATTER,
    resources: await Promise.all(all.map(async (f) => ({
      uri: f.uri,
      digest: `sha256:${await sha256(f.text)}`,
      size: new TextEncoder().encode(f.text).byteLength,
    }))),
  };
}

export class InvalidParams extends Error {}

/** Handles the skills and resources methods; returns undefined for anything else. */
export async function handleSkillsMethod(env: Env, method: string, params: Record<string, any> = {}): Promise<object | undefined> {
  switch (method) {
    case 'skills/list':
      return { resultType: 'complete', skills: [await skillEntry(env)], ...CACHE };
    case 'skills/get': {
      if (params.uri !== `${ROOT}/SKILL.md` && params.uri !== ROOT) throw new InvalidParams(`Unknown skill: ${params.uri}`);
      return { resultType: 'complete', skill: await skillEntry(env), ...CACHE };
    }
    case 'resources/list':
      return {
        resources: (await files(env)).map((f) => ({
          uri: f.uri, name: f.name, mimeType: f.mimeType,
          ...(f.uri.endsWith('/SKILL.md') ? { description: FRONTMATTER.description } : {}),
        })),
      };
    case 'resources/templates/list':
      return { resourceTemplates: [] };
    case 'resources/read': {
      const file = (await files(env)).find((f) => f.uri === params.uri);
      if (!file) throw new InvalidParams(`Unknown resource: ${params.uri}`);
      return { resultType: 'complete', contents: [{ uri: file.uri, mimeType: file.mimeType, text: file.text }], ...CACHE };
    }
  }
  return undefined;
}
