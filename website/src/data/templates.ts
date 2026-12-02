// Template gallery catalog. Each entry must have a matching
// loopwind/templates/<name>/template.tsx and a rendered preview in public/.

export type TemplateCategory = {
  slug: string;
  title: string;
  navTitle: string;
  description: string;
};

export type GalleryTemplate = {
  name: string;
  title: string;
  description: string;
  category: string;
  type: 'image' | 'video';
  mediaSrc: string;
  props: Record<string, any>;
  /** Output size; omit for the default 1200x630 */
  width?: number;
  height?: number;
};

/** True when a template's preview isn't roughly 1200x630 and shouldn't be cropped */
export function isOffAspect(t: GalleryTemplate): boolean {
  if (!t.width || !t.height) return false;
  return Math.abs(t.width / t.height - 1200 / 630) > 0.15;
}

export const categories: TemplateCategory[] = [
  {
    slug: 'app',
    navTitle: 'App & product',
    title: 'App & product images',
    description: 'App icons, store screenshots, feature graphics and product page images.',
  },
  {
    slug: 'scenes',
    navTitle: 'Scenes',
    title: 'Scenes',
    description: 'Multi-scene videos with transitions and morphing elements: intros, dividers, lower thirds, end cards and more.',
  },
  {
    slug: 'social',
    navTitle: 'Social & OG',
    title: 'Social & OG images',
    description: 'Open Graph images, social cards and shareable graphics.',
  },
  {
    slug: 'text',
    navTitle: 'Logo & text',
    title: 'Logo & text loops',
    description: 'Animated logos and typography that loop seamlessly.',
  },
  {
    slug: 'marketing',
    navTitle: 'Marketing videos',
    title: 'Product & marketing videos',
    description: 'Launches, changelogs, stats and feature highlights.',
  },
  {
    slug: 'backgrounds',
    navTitle: 'Backgrounds',
    title: 'Backgrounds & motion loops',
    description: 'Abstract ambient loops for heroes, banners and backgrounds.',
  },
];

export const templates: GalleryTemplate[] = [
  // Social & OG images
  {
    name: 'og-image',
    title: 'Open Graph Image',
    description: 'Title and description with a cover image on the right.',
    category: 'social',
    type: 'image',
    mediaSrc: '/demo-og-image.png',
    props: {
      title: 'Generate Images & Videos',
      description: 'With React + Tailwind templates. Perfect for marketing automation and dynamic content.',
    },
  },
  {
    name: 'og-static',
    title: 'Brand OG Image',
    description: 'Centered logo, name and tagline for a site-wide share image.',
    category: 'social',
    type: 'image',
    mediaSrc: '/og-image.png',
    props: {},
  },
  {
    name: 'social-card',
    title: 'Social Card',
    description: 'Tagged headline card for social posts.',
    category: 'social',
    type: 'image',
    mediaSrc: '/templates/social-card.png',
    props: { title: 'Ship faster with templates', subtitle: 'Render on-brand images from code in milliseconds.', tag: 'Guide' },
  },
  {
    name: 'feature-card',
    title: 'Feature Card',
    description: 'Highlight a single feature with a version badge.',
    category: 'social',
    type: 'image',
    mediaSrc: '/templates/feature-card.png',
    props: { feature: 'Video loops', description: 'Animate templates with Tailwind-style classes and render to MP4.', version: 'v0.27' },
  },
  {"name": "blog-post-og", "title": "Blog Post OG", "description": "Open Graph image for a blog post with a category tag, large title, author avatar, date and reading time.", "category": "social", "type": "image", "mediaSrc": "/templates/blog-post-og.png", "props": {"title": "Building a design system that scales with your team", "tag": "Engineering", "author": "Alex Rivera", "date": "Dec 2, 2026", "readingTime": "8 min read", "site": "blog.example.com"}},
  {"name": "quote-card", "title": "Quote Card", "description": "Square quote card with an oversized quote mark, bold quote text and attribution.", "category": "social", "type": "image", "mediaSrc": "/templates/quote-card.png", "props": {"quote": "Simplicity is not the absence of detail. It is the presence of only what matters.", "author": "Alex Rivera", "role": "Product Designer", "handle": "@alexrivera"}},
  {"name": "announcement-card", "title": "Announcement Card", "description": "Release announcement with a version badge, headline, highlight chips and a call to action.", "category": "social", "type": "image", "mediaSrc": "/templates/announcement-card.png", "props": {"label": "Now available", "version": "v2.0", "title": "Faster builds, smarter caching", "description": "Our biggest release yet: rebuilt from the ground up for speed.", "highlights": ["3x faster renders", "Incremental cache", "New plugin API"], "cta": "Read the changelog"}},
  {"name": "event-card", "title": "Event Card", "description": "Webinar or event card with speakers and a calendar-style date panel.", "category": "social", "type": "image", "mediaSrc": "/templates/event-card.png", "props": {"eventType": "Live Webinar", "title": "Shipping AI features without breaking production", "month": "JAN", "day": "14", "weekday": "Thursday", "time": "5:00 PM CET", "location": "Online · Free", "speakers": [{"name": "Alex Rivera", "role": "Staff Engineer"}, {"name": "Jordan Lee", "role": "Head of Product"}]}},
  {"name": "testimonial-card", "title": "Testimonial Card", "description": "Customer testimonial with a star rating, large quote, name, role and company.", "category": "social", "type": "image", "mediaSrc": "/templates/testimonial-card.png", "props": {"quote": "We replaced three internal tools with this in a single afternoon. Our team ships twice as fast and nobody wants to go back.", "name": "Alex Rivera", "role": "VP of Engineering", "company": "Brightline Studio", "rating": 5}},
  {"name": "x-header", "title": "X Header", "description": "A light, editorial X/Twitter profile header with a headline column and a product note card, keeping the profile-photo corner clear.", "category": "social", "type": "image", "mediaSrc": "/templates/x-header.png", "props": {}, "width": 1500, "height": 500},
  {"name": "facebook-group-cover", "title": "Facebook Group Cover", "description": "A dark community group cover with a bold title, member stats and a hairline route elevation profile.", "category": "social", "type": "image", "mediaSrc": "/templates/facebook-group-cover.png", "props": {}, "width": 1640, "height": 856},
  {"name": "linkedin-banner", "title": "LinkedIn Banner", "description": "A light company banner pairing a confident headline with a small reconciled-payouts card, clear of the profile photo.", "category": "social", "type": "image", "mediaSrc": "/templates/linkedin-banner.png", "props": {}, "width": 1584, "height": 396},
  {"name": "youtube-banner", "title": "YouTube Banner", "description": "Dark channel art with the channel name and upload schedule inside the safe area that shows on every device.", "category": "social", "type": "image", "mediaSrc": "/templates/youtube-banner.png", "props": {}, "width": 2048, "height": 1152},
  {"name": "instagram-post", "title": "Instagram Post", "description": "A monochrome 4:5 carousel cover with an editorial headline, a pricing-table sketch and a swipe cue.", "category": "social", "type": "image", "mediaSrc": "/templates/instagram-post.png", "props": {}, "width": 1080, "height": 1350},
  {"name": "tiktok-ad", "title": "TikTok Ad", "description": "A punchy vertical product ad with bold caption blocks, a big-number payoff, a product card and a Shop now button.", "category": "social", "type": "video", "mediaSrc": "/templates/tiktok-ad.mp4", "props": {}, "width": 720, "height": 1280},
  {"name": "youtube-short-ad", "title": "YouTube Short Ad", "description": "A vertical app ad that moves from a hook question through three quick benefit scenes to Learn more and Subscribe buttons.", "category": "social", "type": "video", "mediaSrc": "/templates/youtube-short-ad.mp4", "props": {}, "width": 720, "height": 1280},
  {"name": "snap-ad", "title": "Snap Ad", "description": "A playful vertical ad with sticker labels, a menu of dishes, a discount sticker and a swipe-up call to action.", "category": "social", "type": "video", "mediaSrc": "/templates/snap-ad.mp4", "props": {}, "width": 720, "height": 1280},
  {"name": "instagram-story", "title": "Instagram Story", "description": "An event story with a live-ticking countdown, an animated poll and a ticket call to action.", "category": "social", "type": "video", "mediaSrc": "/templates/instagram-story.mp4", "props": {}, "width": 720, "height": 1280},
  // @@social

  // Logo & text loops
  {
    name: 'looping-logo',
    title: 'Looping Logo',
    description: 'Logo mark and wordmark with a seamless looping animation.',
    category: 'text',
    type: 'video',
    mediaSrc: '/looping-logo.mp4',
    props: { text: 'loopwind' },
  },
  {
    name: 'staggered-logo',
    title: 'Staggered Logo',
    description: 'Wordmark letters spring in one after another.',
    category: 'text',
    type: 'video',
    mediaSrc: '/staggered-logo.mp4',
    props: { text: 'loopwind' },
  },
  {"name": "kinetic-type", "title": "Kinetic Type", "description": "Big bold words rise in from a blur and drift out one after another, with a segmented progress indicator.", "category": "text", "type": "video", "mediaSrc": "/templates/kinetic-type.mp4", "props": {"words": ["Design", "Animate", "Render", "Loop"], "caption": "Made with code"}},
  {"name": "typewriter", "title": "Typewriter", "description": "A line of text types out character by character in a minimal editor window, with a blinking cursor, then deletes and loops.", "category": "text", "type": "video", "mediaSrc": "/templates/typewriter.mp4", "props": {"text": "Ship your ideas faster.", "prompt": ">", "title": "hello.txt"}},
  {"name": "word-rotator", "title": "Word Rotator", "description": "A headline where the last word rolls through a list like a slot machine and wraps seamlessly back to the start.", "category": "text", "type": "video", "mediaSrc": "/templates/word-rotator.mp4", "props": {"prefix": "Build", "words": ["faster.", "smarter.", "together.", "anywhere."], "subtitle": "One workflow for every idea you ship."}},
  {"name": "logo-pulse", "title": "Logo Pulse", "description": "A logo mark that breathes with a soft glow while staggered rings ripple outward in a seamless loop.", "category": "text", "type": "video", "mediaSrc": "/templates/logo-pulse.mp4", "props": {"name": "Acme Studio", "tagline": "Always on. Always in sync."}},
  {"name": "countdown", "title": "Countdown", "description": "A 3-2-1 countdown where each number springs in inside a draining progress ring.", "category": "text", "type": "video", "mediaSrc": "/templates/countdown.mp4", "props": {"from": 3, "label": "Starting in"}},
  // @@text

  // Product & marketing videos
  {
    name: 'introducing-loopwind',
    title: 'Product Introduction',
    description: 'Headline plus a grid of feature cards animating in.',
    category: 'marketing',
    type: 'video',
    mediaSrc: '/introducing-loopwind.mp4',
    props: {
      title: ['Generate Images', '& Videos with Code'],
      features: [
        { icon: '{ }', title: 'React + Tailwind', subtitle: 'Write code, get visuals', color: '#fafafa' },
        { icon: '60', title: 'WASM-Powered', subtitle: 'Blazing fast rendering', color: '#a78bfa' },
        { icon: 'AI', title: 'Agent Ready', subtitle: 'Built for automation', color: '#f472b6' },
        { icon: '0', title: 'Zero Config', subtitle: 'Works out of the box', color: '#fbbf24' },
      ],
      brandName: 'loopwind',
      brandUrl: 'loopwind.dev',
    },
  },
  {
    name: 'changelog-video',
    title: 'Changelog Video',
    description: 'Version number and release items revealed in sequence.',
    category: 'marketing',
    type: 'video',
    mediaSrc: '/changelog-video.mp4',
    props: {
      version: 'v0.24.0',
      items: [
        { title: 'AI skill support', subtitle: 'AI-powered template creation' },
        { title: '60fps video rendering', subtitle: 'Smooth, professional animations' },
        { title: 'Neutral theme', subtitle: 'Clean monochrome palette' },
      ],
    },
  },
  {
    name: 'og-video',
    title: 'Animated OG Video',
    description: 'The Open Graph layout with staggered entrance animations.',
    category: 'marketing',
    type: 'video',
    mediaSrc: '/og-video.mp4',
    props: {
      title: 'Generate Images & Videos',
      description: 'With React + Tailwind templates. Perfect for marketing automation and dynamic content.',
      cover: 'public/og-cover.png',
    },
  },
  {"name": "stat-counter", "title": "Stat Counter", "description": "Key metrics count up inside clean cards to show traction at a glance.", "category": "marketing", "type": "video", "mediaSrc": "/templates/stat-counter.mp4", "props": {}},
  {"name": "feature-list", "title": "Feature List", "description": "Product features slide in one by one, each with an animated check mark.", "category": "marketing", "type": "video", "mediaSrc": "/templates/feature-list.mp4", "props": {}},
  {"name": "launch-announcement", "title": "Launch Announcement", "description": "A launch-day reveal with a live badge, a large product name, a tagline and a launch date.", "category": "marketing", "type": "video", "mediaSrc": "/templates/launch-announcement.mp4", "props": {}},
  {"name": "pricing-card", "title": "Pricing Cards", "description": "Pricing tiers slide in with a highlighted most-popular plan and staggered feature lists.", "category": "marketing", "type": "video", "mediaSrc": "/templates/pricing-card.mp4", "props": {}},
  {"name": "testimonial-video", "title": "Testimonial Video", "description": "A customer quote fades in a few words at a time, followed by the author's initials, name and role.", "category": "marketing", "type": "video", "mediaSrc": "/templates/testimonial-video.mp4", "props": {}},
  {"name": "new-version", "title": "New Version", "description": "A centered “New version” intro that pushes into a bullet list of what's new, built with scenes.", "category": "scenes", "type": "video", "mediaSrc": "/templates/new-version.mp4", "props": {"product": "Acme", "version": "v2.4", "items": ["Faster renders with a new cache", "Dark mode for every template", "Export straight to GIF", "Smarter text wrapping"]}},
  {"name": "logo-intro", "title": "Logo Intro", "description": "A logo draws itself, flies into the header, code types in and morphs into the rendered result, then the logo returns for the outro. Built with scenes and morphing.", "category": "scenes", "type": "video", "mediaSrc": "/templates/logo-intro.mp4", "props": {"name": "loopwind", "tagline": "Dynamic graphics & video loops from code", "url": "loopwind.dev"}},
  // @@marketing

  // Backgrounds & motion loops
  {"name": "orbit-dots", "title": "Orbit Dots", "description": "Dots orbit a glowing core on concentric rings that turn in alternating directions, in a seamless loop.", "category": "backgrounds", "type": "video", "mediaSrc": "/templates/orbit-dots.mp4", "props": {"rings": 4, "accent": "#a78bfa"}},
  {"name": "grid-pulse", "title": "Grid Pulse", "description": "A dot grid with ripples of size, opacity and accent colour moving outward from the centre.", "category": "backgrounds", "type": "video", "mediaSrc": "/templates/grid-pulse.mp4", "props": {"spacing": 42, "waves": 2, "accent": "#38bdf8"}},
  {"name": "gradient-blobs", "title": "Gradient Blobs", "description": "Soft coloured gradient blobs drift behind a headline, made for ambient hero backgrounds.", "category": "backgrounds", "type": "video", "mediaSrc": "/templates/gradient-blobs.mp4", "props": {"colors": "#6366f1,#ec4899,#22d3ee,#a3a3a3", "title": "Ambient motion", "subtitle": "Seamless gradient loop"}},
  {"name": "loader-set", "title": "Loader Set", "description": "Four looping loading indicators: spinner, bouncing dots, pulse ring and indeterminate progress bar.", "category": "backgrounds", "type": "video", "mediaSrc": "/templates/loader-set.mp4", "props": {"accent": "#a78bfa", "title": "Loading states", "showLabels": true}},
  {"name": "wave-bars", "title": "Wave Bars", "description": "Audio-equaliser bars rise and fall in moving sine waves, with accent-tinted peaks.", "category": "backgrounds", "type": "video", "mediaSrc": "/templates/wave-bars.mp4", "props": {"bars": 48, "accent": "#34d399"}},
  // @@backgrounds

  // App & product images
  {"name": "app-icon", "title": "App Icon", "description": "A 1024px app icon with Dock-style gloss (rim highlight, top sheen, soft shadow), in dark, light or brand-colour variants with a bold geometric glyph.", "category": "app", "type": "image", "mediaSrc": "/templates/app-icon.png", "props": {}, "width": 1024, "height": 1024},
  {"name": "app-store-screenshot", "title": "App Store Screenshot", "description": "A light App Store screenshot with a tight two-line headline over a phone showing a realistic daily task list.", "category": "app", "type": "image", "mediaSrc": "/templates/app-store-screenshot.png", "props": {}, "width": 1290, "height": 2796},
  {"name": "app-feature-graphic", "title": "App Feature Graphic", "description": "A dark Play Store feature graphic with a glossy app icon, a confident tagline and a running-app phone mockup with a floating achievement card.", "category": "app", "type": "image", "mediaSrc": "/templates/app-feature-graphic.png", "props": {}, "width": 1024, "height": 500},
  {"name": "product-feature", "title": "Product Feature", "description": "A light feature spotlight that pairs a headline and checklist with a desktop reports dashboard: stats, area chart and project table.", "category": "app", "type": "image", "mediaSrc": "/templates/product-feature.png", "props": {}, "width": 1600, "height": 1000},
  {"name": "product-launch-gallery", "title": "Product Launch Gallery", "description": "A clean launch-gallery image with a centered headline above a browser window showing an invoicing app's table and status pills.", "category": "app", "type": "image", "mediaSrc": "/templates/product-launch-gallery.png", "props": {}, "width": 1270, "height": 760},
  {"name": "app-banner", "title": "App Banner", "description": "A dark, wide app banner with a glossy icon, headline, store buttons and rating beside three finance-app phone screens.", "category": "app", "type": "image", "mediaSrc": "/templates/app-banner.png", "props": {}, "width": 1500, "height": 500},
  {"name": "app-feature-graphic-animated", "title": "App Feature Graphic (Animated)", "description": "An animated Play Store feature graphic: the icon and headline fade in, a phone rises into view, and tasks get checked off as the progress bar fills.", "category": "app", "type": "video", "mediaSrc": "/templates/app-feature-graphic-animated.mp4", "props": {}, "width": 1024, "height": 500},
  {"name": "app-store-preview", "title": "App Store Preview", "description": "A portrait App Store preview in three scenes: the phone stays put while the headline and screen change from today list to week plan to insights.", "category": "app", "type": "video", "mediaSrc": "/templates/app-store-preview.mp4", "props": {}, "width": 886, "height": 1920},
  {"name": "app-promo-banner", "title": "App Promo Banner", "description": "A wide dark promo banner: the headline fades in word by word, UI cards slide in with live typing and checking, and download buttons appear.", "category": "app", "type": "video", "mediaSrc": "/templates/app-promo-banner.mp4", "props": {}, "width": 1500, "height": 500},
  {"name": "feature-highlight", "title": "Feature Highlight", "description": "A product-demo micro-interaction: a cursor glides to Send invoice, presses it, a spinner resolves to Sent and a confirmation toast appears.", "category": "app", "type": "video", "mediaSrc": "/templates/feature-highlight.mp4", "props": {}, "width": 1200, "height": 630},
  // @@app

  // Scenes
  {"name": "title-card", "title": "Title Card", "description": "Classic video opener: eyebrow, big title and subtitle, then the title morphs into a header as a short intro paragraph appears.", "category": "scenes", "type": "video", "mediaSrc": "/templates/title-card.mp4", "props": {"eyebrow": "Episode 04", "title": "Designing for Motion", "subtitle": "How small animations make interfaces feel alive", "paragraph": "In this episode we break down timing, easing and choreography, and show how a few well-placed transitions can guide attention without getting in the way.", "episode": "Northwind Studio"}},
  {"name": "section-divider", "title": "Section Divider", "description": "Numbered chapter cards that push in one after another, with a pinned series label and a progress bar that fills as each section arrives.", "category": "scenes", "type": "video", "mediaSrc": "/templates/section-divider.mp4", "props": {"series": "Product Tour", "sections": [{"title": "Introduction", "description": "Why we built it and who it is for", "color": "#38bdf8"}, {"title": "Features", "description": "A tour of the five things you will use daily", "color": "#a78bfa"}, {"title": "Pricing", "description": "Plans, limits and how billing works", "color": "#34d399"}]}},
  {"name": "lower-third", "title": "Lower Third", "description": "Speaker intros over placeholder footage, with a name plate that glides across the frame to the next speaker and a running timecode.", "category": "scenes", "type": "video", "mediaSrc": "/templates/lower-third.mp4", "props": {"show": "The Build Podcast", "speakers": [{"name": "Maya Lindqvist", "role": "Head of Design, Fernway", "from": "#1e3a5f", "to": "#0f172a", "accent": "#38bdf8"}, {"name": "Jonah Okafor", "role": "Founder & CEO, Brightloop", "from": "#3b1d4a", "to": "#120d1f", "accent": "#f472b6"}]}},
  {"name": "end-card", "title": "End Card", "description": "Closing card: logo and thanks, then the logo morphs into a header above a CTA button, URL and social handles.", "category": "scenes", "type": "video", "mediaSrc": "/templates/end-card.mp4", "props": {"brand": "Harbor Labs", "thanks": "Thanks for watching", "headline": "Build your first workflow today", "cta": "Start free trial", "url": "harborlabs.dev", "handles": [{"icon": "play", "label": "/harborlabs"}, {"icon": "at", "label": "@harborlabs"}, {"icon": "chat", "label": "harbor.chat"}]}},
  {"name": "quote-scene", "title": "Quote Scene", "description": "Customer quotes in sequence with blur transitions, the author avatar and pager morphing from one quote to the next.", "category": "scenes", "type": "video", "mediaSrc": "/templates/quote-scene.mp4", "props": {"quotes": [{"quote": "We shipped our launch video in an afternoon instead of a week.", "name": "Priya Natarajan", "role": "Growth Lead, Lumenfield", "color": "#f59e0b"}, {"quote": "It feels like writing a web page, and out comes a video.", "name": "Tomas Herrera", "role": "Frontend Engineer, Quillstack", "color": "#22d3ee"}, {"quote": "Our whole team makes social clips now, not just the designers.", "name": "Ada Brennan", "role": "Head of Brand, Northpeak", "color": "#a78bfa"}]}},
  {"name": "product-showcase", "title": "Product Showcase", "description": "A dashboard card morphs out of a grid of cards to fill the frame, gets callouts, then flies back into place.", "category": "scenes", "type": "video", "mediaSrc": "/templates/product-showcase.mp4", "props": {}},
  {"name": "stats-reveal", "title": "Stats Reveal", "description": "Big count-up stats push in one by one, then morph into a row of summary cards.", "category": "scenes", "type": "video", "mediaSrc": "/templates/stats-reveal.mp4", "props": {}},
  {"name": "steps-timeline", "title": "Steps Timeline", "description": "A how-it-works walkthrough where the active step circle morphs along a timeline.", "category": "scenes", "type": "video", "mediaSrc": "/templates/steps-timeline.mp4", "props": {}},
  {"name": "before-after", "title": "Before & After", "description": "A plain card is wiped away by its polished redesign, then both morph into a side-by-side comparison.", "category": "scenes", "type": "video", "mediaSrc": "/templates/before-after.mp4", "props": {}},
  {"name": "team-intro", "title": "Team Intro", "description": "One scene per team member, with avatars that swap and morph into a final group row.", "category": "scenes", "type": "video", "mediaSrc": "/templates/team-intro.mp4", "props": {}},
  // @@scenes
];

export function templatesIn(category: string): GalleryTemplate[] {
  return templates.filter((t) => t.category === category);
}

export function categoryOf(slug: string): TemplateCategory | undefined {
  return categories.find((c) => c.slug === slug);
}
