/**
 * SEO copy and metadata for the template gallery.
 *
 * Template pages get a format name people search for ("Open Graph image", "9:16 Reels video",
 * "App Store screenshot"), facts read from the template's own `meta` (size, duration, fps) and its
 * props, plus per-category copy and FAQs.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { GalleryTemplate } from './templates';

export const SITE = 'https://loopwind.dev';

// ---------------------------------------------------------------------------
// Facts from the template source
// ---------------------------------------------------------------------------

export interface TemplateFacts {
  width?: number;
  height?: number;
  fps?: number;
  duration?: number;
  props: string[];
}

/** Helpers loopwind passes to every template: not user props */
const HELPERS = new Set([
  'tw', 'qr', 'image', 'video', 'template', 'count', 'counter', 'pointer', 'split', 'config',
  'frame', 'progress', 'path', 'textPath', 'scenes', 'children', 'durationMs', 'totalFrames',
]);

const cache = new Map<string, TemplateFacts>();

/** Read size, duration and prop names from website/loopwind/templates/<name>/template.tsx */
export function templateFacts(name: string): TemplateFacts {
  const hit = cache.get(name);
  if (hit) return hit;
  const facts: TemplateFacts = { props: [] };
  try {
    const file = path.resolve(process.cwd(), 'loopwind/templates', name, 'template.tsx');
    const src = fs.readFileSync(file, 'utf8');
    const size = src.match(/size:\s*\{\s*width:\s*(\d+),\s*height:\s*(\d+)/);
    if (size) {
      facts.width = Number(size[1]);
      facts.height = Number(size[2]);
    }
    const vid = src.match(/video:\s*\{[^}]*?fps:\s*(\d+)[^}]*?duration:\s*([\d.]+)/);
    if (vid) {
      facts.fps = Number(vid[1]);
      facts.duration = Number(vid[2]);
    }
    facts.props = propNames(src);
  } catch {
    // Template source not available: fall back to catalog data only
  }
  cache.set(name, facts);
  return facts;
}

/** Names of the destructured props of the default export, minus loopwind helpers */
function propNames(src: string): string[] {
  const start = src.search(/export default function\s*\w*\s*\(\s*\{/);
  if (start < 0) return [];
  let i = src.indexOf('{', src.indexOf('(', start));
  let depth = 0;
  let quote: string | null = null;
  const top: string[] = [];
  let cur = '';
  for (; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === '\\') { cur += c + src[++i]; continue; }
      if (c === quote) quote = null;
      if (depth === 1) cur += c;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') { quote = c; if (depth === 1) cur += c; continue; }
    if (c === '{' || c === '[' || c === '(') { depth++; if (depth === 1) continue; }
    if (c === '}' || c === ']' || c === ')') {
      depth--;
      if (depth === 0) { top.push(cur); break; }
    }
    if (depth === 1 && c === ',') { top.push(cur); cur = ''; continue; }
    if (depth >= 1) cur += c;
  }
  return top
    .map((p) => p.trim().match(/^([A-Za-z_$][\w$]*)/)?.[1])
    .filter((p): p is string => !!p && !HELPERS.has(p) && !p.startsWith('...'));
}

// ---------------------------------------------------------------------------
// Format names
// ---------------------------------------------------------------------------

/** Names people search for, by template */
const FORMAT_BY_NAME: Record<string, string> = {
  'x-header': 'X (Twitter) header',
  'linkedin-banner': 'LinkedIn banner',
  'youtube-banner': 'YouTube channel banner',
  'facebook-group-cover': 'Facebook group cover',
  'instagram-post': 'Instagram post',
  'instagram-story': 'Instagram Story video',
  'tiktok-ad': 'TikTok video ad',
  'youtube-short-ad': 'YouTube Shorts ad',
  'snap-ad': 'Snapchat video ad',
  'app-icon': 'app icon',
  'app-feature-graphic': 'Google Play feature graphic',
  'app-feature-graphic-animated': 'animated Google Play feature graphic',
  'app-store-preview': 'App Store preview video',
  'app-store-screenshot-ipad': 'iPad App Store screenshot',
  'app-store-screenshot-panorama': 'panoramic App Store screenshot set',
  'display-banner': 'display banner ad',
  'og-video': 'Open Graph video',
};

const SCENE_BY_NAME: Record<string, string> = {
  'logo-intro': 'logo intro video',
  'title-card': 'title card animation',
  'section-divider': 'section divider animation',
  'lower-third': 'lower third animation',
  'end-card': 'video end card',
  'quote-scene': 'quote video',
  'stats-reveal': 'animated stats video',
  'team-intro': 'team intro video',
  'steps-timeline': 'animated timeline video',
  'before-after': 'before and after video',
  'reviews-video': 'customer reviews video',
  'customer-story-video': 'customer story video',
  'blog-post-video': 'blog post promo video',
  'showcase-video': 'product showcase video',
  'product-showcase': 'product showcase video',
  'launch-recap-video': 'launch week recap video',
  'new-version': 'release announcement video',
};

/** Format names too vague to put in a title */
const GENERIC_FORMATS = new Set(['image', 'video', 'banner', 'banner video', 'wide banner', 'wide banner video', 'product ad', 'video ad', '16:9 image', '16:9 video', 'square video', 'square social image']);

export function formatName(t: GalleryTemplate, f = templateFacts(t.name)): string {
  if (FORMAT_BY_NAME[t.name]) return FORMAT_BY_NAME[t.name];
  if (t.name.startsWith('app-store-screenshot')) return 'App Store screenshot';
  const w = f.width ?? t.width;
  const h = f.height ?? t.height;
  const video = t.type === 'video';
  const r = w && h ? w / h : 1.9;
  const near = (x: number, tol = 0.04) => Math.abs(r - x) / x < tol;

  // Category-specific names first: what people search for depends more on purpose than on size
  if (t.category === 'scenes') {
    if (SCENE_BY_NAME[t.name]) return SCENE_BY_NAME[t.name];
    if (t.sub === 'text') return 'text animation video';
    return 'animated video';
  }
  if (t.category === 'backgrounds') return t.name.includes('loader') ? 'loading animation' : 'animated background loop';
  if (t.category === 'text') {
    if (t.name.includes('logo')) return 'animated logo';
    if (t.name.includes('countdown')) return 'countdown animation';
    return 'text animation loop';
  }
  if (t.category === 'marketing' && video) {
    if (t.name.includes('stat')) return 'animated stat counter video';
    if (t.name.includes('changelog')) return 'changelog video';
    if (t.name.includes('testimonial')) return 'testimonial video';
    return 'product marketing video';
  }
  if (t.category === 'ecommerce') {
    if (r < 0.7) return video ? '9:16 Story video ad' : '9:16 Story ad';
    if (near(2 / 3)) return 'Pinterest pin ad';
    if (near(1)) return video ? 'square product video ad' : 'square product ad';
    if (near(4 / 5)) return '4:5 feed ad';
    if (near(1.91)) return video ? 'landscape video ad' : 'Facebook link ad';
    return video ? 'video ad' : 'product ad';
  }

  if (!w || !h) return video ? 'video' : 'image';
  if (near(1.905)) return video ? 'social video (1200×630)' : 'Open Graph image';
  if (near(16 / 9)) return video ? '16:9 video' : '16:9 image';
  if (near(9 / 16, 0.1) || r < 0.5) return video ? '9:16 vertical video for Reels, TikTok and Shorts' : '9:16 Story image';
  if (near(1)) return video ? 'square video' : 'square social image';
  if (near(4 / 5)) return video ? '4:5 feed video' : '4:5 feed image';
  if (near(2 / 3)) return 'Pinterest pin';
  if (near(2.4, 0.08)) return video ? 'wide banner video' : 'wide banner';
  if (r > 2.6) return video ? 'banner video' : 'banner';
  return video ? 'video' : 'image';
}

// ---------------------------------------------------------------------------
// Category copy
// ---------------------------------------------------------------------------

export interface CategorySeo {
  /** <title> */
  metaTitle: string;
  metaDescription: string;
  /** The search phrase for this category, used in headings and copy */
  phrase: string;
  intro: string[];
  useCases: string[];
  keywords: string[];
  faq: { q: string; a: string }[];
}

const GENERAL_FAQ = [
  {
    q: 'Are these templates free?',
    a: 'Yes. Every template in the gallery is free to install and change. loopwind copies the template source into your project, so you own the code.',
  },
  {
    q: 'Do I need to know React or Tailwind?',
    a: 'Basic JSX and Tailwind classes are enough. Templates are plain React components styled with Tailwind, and most changes are text, colors and props. AI agents such as Claude Code can also edit and render them for you.',
  },
];

export const categorySeo: Record<string, CategorySeo> = {
  social: {
    metaTitle: 'Open Graph Image & Social Media Templates | loopwind',
    metaDescription:
      'Free Open Graph image, social card, banner and short video ad templates built with React and Tailwind CSS. Render a PNG or MP4 for every page or post.',
    phrase: 'Open Graph image and social media templates',
    intro: [
      'Open Graph images are the previews shown when a link is shared on X, LinkedIn, Slack, iMessage or Facebook. These templates give you a designed 1200×630 OG image, blog post card or announcement card that you fill with props such as a title, author or date, so every page gets its own preview instead of one generic image.',
      'The same approach works for social banners (X header, LinkedIn banner, YouTube channel art, Facebook group cover), Instagram posts and vertical 9:16 video ads for TikTok, Instagram Stories, Snapchat and YouTube Shorts.',
      'Each template is a React component styled with Tailwind CSS. loopwind renders it to PNG, WebP, JPEG, MP4 or GIF with one command, which makes it easy to generate OG images in a build step, a CI job or from an AI agent.',
    ],
    useCases: [
      'Dynamic OG images for every blog post, docs page or product page',
      'Release, event and webinar announcement cards',
      'Profile banners and cover images in the right size for each network',
      'Short vertical video ads for TikTok, Reels, Stories and Shorts',
    ],
    keywords: ['open graph image', 'og image generator', 'og image template', 'react og image', 'tailwind og image', 'social media image template', 'social card', 'twitter card image', 'linkedin banner', 'youtube banner', 'tiktok ad template', 'instagram story template'],
    faq: [
      {
        q: 'What size should an Open Graph image be?',
        a: '1200×630 pixels (a 1.91:1 ratio) works across X, LinkedIn, Facebook, Slack and iMessage. The OG templates here render at that size by default, and you can render at 2x for sharper previews.',
      },
      {
        q: 'How do I generate a different OG image for every page?',
        a: 'Render the template once per page with that page\'s title and details as props, for example in your build script: loopwind render blog-post-og \'{"title":"My post"}\' --out public/og/my-post.png. Then point your og:image meta tag at the file.',
      },
      ...GENERAL_FAQ,
    ],
  },
  ecommerce: {
    metaTitle: 'eCommerce Ad Templates: Product, Sale & Story Ads | loopwind',
    metaDescription:
      'Free eCommerce ad templates in React + Tailwind: dynamic product ads, flash sale Stories, price drops, bundles and cart reminders, rendered per product.',
    phrase: 'eCommerce ad templates',
    intro: [
      'These ad templates are driven by product props: name, price, sale price, image and brand colors. Render one ad per product from your catalog feed and you have dynamic product ads for Instagram and TikTok Stories, Facebook and Pinterest feeds, YouTube and display networks without designing each one by hand.',
      'They cover the usual retail moments: flash sales with countdowns, price drops, bundles, new collections, abandoned-cart reminders, Black Friday and shoppable video. Each one is a React component with Tailwind styling, so changing the layout or the brand is a code change, not a design file.',
    ],
    useCases: [
      'Dynamic product ads generated from a product catalog',
      'Flash sale and Black Friday ads for Stories and Reels',
      'Price drop, bundle and cart reminder creatives',
      'Display banners and Pinterest pins in standard sizes',
    ],
    keywords: ['ecommerce ad template', 'dynamic product ads', 'product ad generator', 'instagram story ad template', 'flash sale ad', 'black friday ad template', 'display banner template', 'shoppable video ad', 'pinterest pin template', 'catalog ads'],
    faq: [
      {
        q: 'Can I generate an ad for every product in my store?',
        a: 'Yes. Loop over your products and render the template with each product\'s name, price and image as props. Each render produces its own PNG or MP4.',
      },
      ...GENERAL_FAQ,
    ],
  },
  app: {
    metaTitle: 'App Store Screenshot & App Icon Templates | loopwind',
    metaDescription:
      'Free App Store and Google Play screenshot templates, app icons and feature graphics in React + Tailwind. Drop in your screenshots and render every size.',
    phrase: 'App Store screenshot and app marketing templates',
    intro: [
      'App Store screenshots and Google Play feature graphics sell your app before anyone opens it. These templates place your real screenshots in a device frame with a headline, callouts, reviews or a panorama that runs across several screenshots, at the sizes the stores expect, including 1290×2796 iPhone and 2048×2732 iPad.',
      'Pass your screenshot images as props, change the copy and colors, and render every variant from the command line, so localized or updated screenshots are a rerun instead of a design session. There are also app icons, promo banners and short App Store preview videos.',
    ],
    useCases: [
      'iPhone and iPad App Store screenshots with headlines and device frames',
      'Google Play feature graphics',
      'Localized screenshot sets rendered from one template',
      'App launch banners and preview videos',
    ],
    keywords: ['app store screenshot template', 'app store screenshot generator', 'google play feature graphic', 'app icon template', 'iphone mockup', 'ipad screenshot', 'app preview video', 'app marketing images'],
    faq: [
      {
        q: 'What size are App Store screenshots?',
        a: 'For 6.9-inch iPhones Apple accepts 1290×2796 portrait screenshots, and 2048×2732 for 13-inch iPads. The iPhone templates here render at 1290×2796 and the iPad template at 2048×2732.',
      },
      {
        q: 'Can I use my own app screenshots?',
        a: 'Yes. The phone screen is an image prop: pass the path to your screenshot and it fills the device frame.',
      },
      ...GENERAL_FAQ,
    ],
  },
  scenes: {
    metaTitle: 'Video Scene Templates: Intros & Text Animations | loopwind',
    metaDescription:
      'Free video templates in React + Tailwind: logo intros, text animations, lower thirds, product showcases, reviews and customer stories. Render MP4s from code.',
    phrase: 'video scene templates',
    intro: [
      'Scene templates are short videos made of several scenes with transitions between them, and elements that morph from one scene to the next. They cover intros and outros, text animations, lower thirds, product showcases, launch recaps, reviews and customer stories.',
      'Everything is code: each scene is a React component styled with Tailwind, timing is in milliseconds, and text, numbers and images come from props. That makes them a lightweight alternative to motion design tools and video frameworks when you need many on-brand variations, or when an AI agent is making the video.',
    ],
    useCases: [
      'Logo intros, title cards and end cards',
      'Kinetic typography and text reveal animations',
      'Product launch, changelog and showcase videos',
      'Review, testimonial and customer story videos',
    ],
    keywords: ['video templates', 'text animation', 'kinetic typography', 'logo intro', 'lower third template', 'product video template', 'react video', 'motion graphics code', 'remotion alternative'],
    faq: [
      {
        q: 'How is this different from Remotion?',
        a: 'loopwind is a CLI that renders templates without a browser, so there is no project to scaffold or headless Chrome to run. Templates are single React components with Tailwind classes for animation. See the comparison page for details.',
      },
      ...GENERAL_FAQ,
    ],
  },
  marketing: {
    metaTitle: 'Product & Marketing Video Templates | loopwind',
    metaDescription:
      'Free marketing video templates for launches, changelogs, stat counters, feature lists, pricing and testimonials. React + Tailwind, rendered to MP4 or GIF.',
    phrase: 'product and marketing video templates',
    intro: [
      'Short product videos for launches, changelogs, feature highlights, pricing and testimonials. Pass in your version number, features or numbers as props and render an MP4 or GIF that is ready for social posts, landing pages and release notes.',
      'Because each video is a React component with Tailwind styling, you can generate a fresh video for every release from CI, or ask an AI agent to make one from your changelog.',
    ],
    useCases: [
      'Release and changelog videos generated on every version',
      'Animated stats and number counters',
      'Feature list and pricing explainers',
      'Testimonial videos for landing pages',
    ],
    keywords: ['marketing video template', 'product launch video', 'changelog video', 'animated stats', 'feature video', 'testimonial video', 'saas video template'],
    faq: GENERAL_FAQ,
  },
  text: {
    metaTitle: 'Animated Logo & Text Loop Templates | loopwind',
    metaDescription:
      'Free animated logo and text loops: kinetic type, typewriter text, word rotators, countdowns and logo animations, rendered to seamless MP4 or GIF loops.',
    phrase: 'animated logo and text loop templates',
    intro: [
      'Seamless loops of animated logos and typography: kinetic type, typewriter effects, rotating words, pulsing logos and countdowns. They loop cleanly, so they work as GIFs in emails and READMEs, as hero videos on landing pages, or as social posts.',
      'Change the text, logo and colors through props, then render to MP4, GIF or WebP. Animations use Tailwind-style classes, so timing and easing are easy to adjust.',
    ],
    useCases: ['Animated logos for intros and splash screens', 'Looping GIFs for READMEs and emails', 'Countdowns for launches and events', 'Kinetic typography for social posts'],
    keywords: ['animated logo', 'logo animation template', 'text animation gif', 'typewriter animation', 'kinetic typography', 'countdown video', 'looping gif'],
    faq: GENERAL_FAQ,
  },
  backgrounds: {
    metaTitle: 'Animated Background Loop Templates | loopwind',
    metaDescription:
      'Free animated background loops: gradient blobs, grid pulses, orbiting dots, wave bars and loaders. React + Tailwind templates rendered to seamless MP4 or GIF.',
    phrase: 'animated background loops',
    intro: [
      'Abstract, seamlessly looping motion for website heroes, banners, presentations and video backgrounds: gradient blobs, grid pulses, orbiting dots, wave bars and loaders.',
      'Colors, speed and density are props, so you can match your brand and render as many variations as you need.',
    ],
    useCases: ['Hero section video backgrounds', 'Banner and presentation backgrounds', 'Loading animations', 'Ambient social posts'],
    keywords: ['animated background', 'background loop video', 'gradient animation', 'motion background', 'loading animation', 'seamless loop'],
    faq: GENERAL_FAQ,
  },
};

export function seoForCategory(slug: string, title: string, description: string): CategorySeo {
  return (
    categorySeo[slug] ?? {
      metaTitle: `${title} Templates for React + Tailwind | loopwind`,
      metaDescription: description,
      phrase: `${title.toLowerCase()} templates`,
      intro: [description],
      useCases: [],
      keywords: [],
      faq: GENERAL_FAQ,
    }
  );
}

// ---------------------------------------------------------------------------
// Template copy
// ---------------------------------------------------------------------------

const SMALL = new Set(['and', 'or', 'for', 'of', 'a', 'an', 'the', 'to', 'in']);
function titleCase(s: string) {
  return s
    .split(' ')
    .map((w, i) => (i > 0 && SMALL.has(w) ? w : /^[a-z]/.test(w) ? w.charAt(0).toUpperCase() + w.slice(1) : w))
    .join(' ');
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const article = (s: string) => (/^[aeiou]/i.test(s) || /^(8|11|18)/.test(s) ? 'an' : 'a');

function clip(s: string, n: number) {
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  return cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '') + '…';
}

export interface TemplateSeo {
  metaTitle: string;
  metaDescription: string;
  format: string;
  facts: TemplateFacts;
  sizeLabel?: string;
  output: string;
  about: string[];
  keywords: string[];
  exampleProps: string;
}

export function seoForTemplate(t: GalleryTemplate, categoryTitle: string): TemplateSeo {
  const f = templateFacts(t.name);
  const format = formatName(t, f);
  const video = t.type === 'video';
  const w = f.width ?? t.width;
  const h = f.height ?? t.height;
  const sizeLabel = w && h ? `${w}×${h}` : undefined;
  const output = video
    ? `MP4${f.duration ? `, ${f.duration} s` : ''}${f.fps ? ` at ${f.fps} fps` : ''} (or GIF)`
    : 'PNG (or WebP, JPG, SVG)';

  const short = format.replace(/ for Reels, TikTok and Shorts$/, '');
  const formatTitle = titleCase(short);
  // Avoid "TikTok Ad: TikTok Video Ad Template": when the name already says it, lead with the name
  const words = (x: string) => x.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2);
  const fmtWords = new Set(words(short));
  const overlap = words(t.title).filter((w) => fmtWords.has(w)).length;
  const generic = GENERIC_FORMATS.has(short);
  const head = generic || overlap >= Math.min(2, words(t.title).length) ? `${t.title} Template` : `${t.title}: ${formatTitle} Template`;
  // Search results show about 60 characters: use the longest form that fits
  const SUFFIX = ' | loopwind';
  const candidates = [`${head} for React & Tailwind`, head, `${t.title} Template for React & Tailwind`, `${t.title} Template`];
  const metaTitle = (candidates.find((c) => c.length + SUFFIX.length <= 60) ?? clip(`${t.title} Template`, 60 - SUFFIX.length)) + SUFFIX;

  // About 155-160 characters: the template's own description first, then what it is
  const tail = ` Free ${generic ? (video ? 'video' : 'image') : short} template for React + Tailwind.`;
  const metaDescription = t.description.length + tail.length <= 160 ? t.description + tail : clip(t.description, 158 - tail.length) + tail;

  const cat = categorySeo[t.category];
  const first = cat?.useCases[0];
  const useCase = first ? (/^[A-Z][a-z]/.test(first) ? first.charAt(0).toLowerCase() + first.slice(1) : first) : undefined;
  const about = [
    `${t.title} is a free ${format} template for loopwind. ${t.description}`,
    `It is a React component styled with Tailwind CSS. The loopwind CLI renders it${sizeLabel ? ` at ${sizeLabel}` : ''} to ${video ? 'an MP4 video' : 'a PNG image'} without a browser, so you, a build script or an AI agent can generate a new version whenever the content changes${useCase ? `, for example ${useCase}` : ''}.`,
    f.props.length
      ? `Customize it with props such as ${f.props.slice(0, 6).map((p) => `\`${p}\``).join(', ')}, or edit the component directly: after \`loopwind add\`, the template source lives in your project.`
      : 'Edit the component directly to change text, colors and layout: after `loopwind add`, the template source lives in your project.',
  ];

  const kw = new Set<string>([
    t.title.toLowerCase(),
    `${format.toLowerCase()} template`,
    `react ${video ? 'video' : 'image'} template`,
    `tailwind ${format.toLowerCase()}`,
    `${categoryTitle.toLowerCase()}`,
    ...(cat?.keywords.slice(0, 6) ?? []),
    'loopwind',
  ]);

  // Example render command using the first couple of string-ish props
  const sample: Record<string, string> = {};
  for (const p of f.props.slice(0, 2)) sample[p] = p === 'title' || p === 'headline' ? 'Your headline' : `Your ${p}`;
  const exampleProps = Object.keys(sample).length ? ` '${JSON.stringify(sample)}'` : '';

  return { metaTitle, metaDescription, format, facts: f, sizeLabel, output, about, keywords: [...kw], exampleProps };
}

export { cap, article };
