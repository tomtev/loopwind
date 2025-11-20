/**
 * Example: Code Editor - User-created templates from source strings
 *
 * Use case: Building a code editor where users write template code
 * directly as strings (e.g., Monaco Editor, CodeMirror).
 *
 * ⚠️ SECURITY WARNING:
 * Only use defineTemplateFromSource() with TRUSTED sources!
 * It evaluates code using new Function() which can execute arbitrary code.
 * Never pass untrusted user input directly.
 */

import { defineTemplateFromSource, renderImage, renderVideo } from 'loopwind/sdk';
import fs from 'fs/promises';

// Example 1: Simple image template from string
const imageTemplateSource = `
export const meta = {
  name: 'user-card',
  type: 'image',
  size: { width: 1200, height: 630 }
};

export default ({ tw, title, description }) => {
  const h = React.createElement;
  return h('div', {
    style: tw('flex flex-col w-full h-full bg-gradient-to-br from-blue-600 to-purple-700 p-12 justify-between')
  },
    h('div', { style: tw('flex items-center gap-4') },
      h('div', { style: tw('w-16 h-16 rounded-full bg-white/20') })
    ),
    h('div', null,
      h('h1', { style: tw('text-6xl font-bold text-white mb-4') }, title),
      h('p', { style: tw('text-2xl text-white/80') }, description)
    )
  );
};
`;

async function renderUserTemplate() {
  // Create template from source string
  const template = defineTemplateFromSource(imageTemplateSource, {
    config: {
      colors: {
        primary: '#3b82f6',
        background: '#ffffff',
      },
    },
  });

  // Render with user props
  const png = await renderImage(template, {
    title: 'User Created Template',
    description: 'Built with code editor',
  });

  await fs.writeFile('user-card.png', png);
  console.log('✓ Rendered user-card.png');
}

// Example 2: Video template from string
const videoTemplateSource = `
export const meta = {
  name: 'intro-animation',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 3 }
};

export default ({ tw, progress, title }) => {
  const h = React.createElement;

  // Fade in animation
  const opacity = progress < 0.5 ? progress / 0.5 : 1;
  const scale = 0.8 + (opacity * 0.2);

  return h('div', {
    style: tw('flex items-center justify-center w-full h-full bg-black')
  },
    h('h1', {
      style: {
        ...tw('text-8xl font-bold text-white'),
        opacity,
        transform: \`scale(\${scale})\`
      }
    }, title)
  );
};
`;

async function renderVideoTemplate() {
  const template = defineTemplateFromSource(videoTemplateSource);

  const mp4 = await renderVideo(template, {
    title: 'Hello World',
  });

  await fs.writeFile('intro-animation.mp4', mp4);
  console.log('✓ Rendered intro-animation.mp4');
}

// Example 3: Database-stored template
// This simulates loading templates from a database
interface StoredTemplate {
  id: string;
  name: string;
  source: string;
  config?: any;
}

const templatesDB: StoredTemplate[] = [
  {
    id: 'og-1',
    name: 'Blog OG Image',
    source: `
export const meta = {
  name: 'blog-og',
  type: 'image',
  size: { width: 1200, height: 630 }
};

export default ({ tw, title, author }) => {
  const h = React.createElement;
  return h('div', {
    style: tw('flex flex-col w-full h-full bg-white p-12 justify-center')
  },
    h('h1', { style: tw('text-6xl font-bold text-gray-900 mb-4') }, title),
    h('p', { style: tw('text-2xl text-gray-600') }, 'By ' + author)
  );
};
    `,
    config: {
      colors: {
        primary: '#1f2937',
        background: '#ffffff',
      },
    },
  },
];

async function renderFromDatabase(templateId: string, props: any) {
  // Fetch template from "database"
  const stored = templatesDB.find((t) => t.id === templateId);
  if (!stored) {
    throw new Error('Template not found');
  }

  // Create template from stored source
  const template = defineTemplateFromSource(stored.source, {
    config: stored.config,
  });

  // Render
  const png = await renderImage(template, props);
  await fs.writeFile(`${stored.id}.png`, png);
  console.log(`✓ Rendered ${stored.id}.png`);
}

// Run examples
async function main() {
  console.log('Code Editor Examples\n');

  await renderUserTemplate();
  await renderVideoTemplate();
  await renderFromDatabase('og-1', {
    title: 'Building a Template Editor',
    author: 'John Doe',
  });

  console.log('\n✅ All code editor examples completed!');
}

main().catch(console.error);
