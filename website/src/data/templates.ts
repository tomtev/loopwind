// Template gallery catalog. Each entry must have a matching
// loopwind/templates/<name>/template.tsx and a rendered preview in public/.

export type TemplateSubcategory = {
  slug: string;
  title: string;
  description?: string;
};

export type TemplateCategory = {
  slug: string;
  title: string;
  navTitle: string;
  description: string;
  /** Optional groups within the category, shown as sections and indented in the sidebar */
  subcategories?: TemplateSubcategory[];
};

export type GalleryTemplate = {
  name: string;
  title: string;
  description: string;
  category: string;
  /** Subcategory slug within the category (see TemplateCategory.subcategories) */
  sub?: string;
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
    slug: 'saas',
    navTitle: 'SaaS & releases',
    title: 'SaaS & release videos',
    description: 'Changelogs, release notes, feature launches, product updates, milestones and product tours for SaaS teams.',
    subcategories: [
      { slug: 'changelog', title: 'Changelogs & release notes', description: 'Version releases, weekly changelogs, fixes and improvements.' },
      { slug: 'launches', title: 'Feature launches', description: 'New features, launch days, product reveals and before/after.' },
      { slug: 'updates', title: 'Product updates & milestones', description: 'Pricing changes, integrations, status, metrics, milestones and events.' },
      { slug: 'tours', title: 'Product tours & onboarding', description: 'Walkthroughs, how-tos, onboarding steps and feature explainers.' },
    ],
  },
  {
    slug: 'app',
    navTitle: 'Apps & App Store',
    title: 'Apps & App Store',
    description: 'App Store and Google Play screenshots, icons, feature graphics, app previews and promo videos.',
    subcategories: [
      { slug: 'screenshots', title: 'App Store screenshots', description: 'Store screenshots for iPhone and iPad: tilted, panorama, callouts and reviews.' },
      { slug: 'graphics', title: 'Icons & store graphics', description: 'App icons, feature graphics and banners.' },
      { slug: 'videos', title: 'App previews & promo videos', description: 'App previews, feature promos and device walkthroughs.' },
    ],
  },
  {
    slug: 'social',
    navTitle: 'Social & OG',
    title: 'Social media & OG images',
    description: 'TikTok, Reels and Shorts formats, stories, feed posts, Open Graph images and profile banners.',
    subcategories: [
      { slug: 'shorts', title: 'TikTok, Reels & Shorts', description: 'Vertical 9:16 videos in native short-video formats: hooks, POVs, listicles, replies and more.' },
      { slug: 'stories', title: 'Stories', description: 'Instagram, Facebook and Snapchat stories with stickers, polls and countdowns.' },
      { slug: 'feed', title: 'Feed posts', description: 'Square and 4:5 posts and carousels for Instagram, LinkedIn, X and Facebook.' },
      { slug: 'og', title: 'OG & link previews', description: 'Open Graph images and videos, social cards and link previews.' },
      { slug: 'covers', title: 'Covers & banners', description: 'Profile headers and cover images for X, LinkedIn, YouTube and Facebook.' },
    ],
  },
  {
    slug: 'scenes',
    navTitle: 'Scenes',
    title: 'Scenes',
    description: 'Multi-scene videos with transitions and morphing elements: text animations, intros, lower thirds, end cards and social proof.',
    subcategories: [
      { slug: 'text', title: 'Text animations', description: 'Centered text animated in and out with split(): by character, word or line.' },
      { slug: 'intros', title: 'Intros & outros', description: 'Openers, title cards, chapter dividers, lower thirds and end cards.' },
      { slug: 'social-proof', title: 'Social proof & stats', description: 'Quotes, reviews, customer stories, teams and numbers.' },
      { slug: 'stories', title: 'Stories & content', description: 'Blog posts, showcases and other content announcements.' },
    ],
  },
  {
    slug: 'ecommerce',
    navTitle: 'eCommerce',
    title: 'eCommerce ads',
    description: 'Dynamic product ads for stories, feeds, Pinterest, video and display: sales, price drops, bundles, cart reminders and collections, driven by product props.',
    subcategories: [
      { slug: 'stories', title: 'Stories & short video', description: 'Vertical 9:16 ads for Stories, Reels, Shorts and shoppable video.' },
      { slug: 'feed', title: 'Feed, catalog & pins', description: 'Square, 4:5 and 2:3 ads for feeds, product catalogs and Pinterest.' },
      { slug: 'link', title: 'Link, video & display', description: 'Landscape link and in-stream video ads, and display banners.' },
    ],
  },
  {
    slug: 'text',
    navTitle: 'Logo & text',
    title: 'Logo & text loops',
    description: 'Animated logos and typography that loop seamlessly.',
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
  {"name": "og-image", "sub": "og", "title": "Open Graph Image", "description": "Light docs-style share image with a title, description and a small product panel on the right. Pass a cover image to replace the panel.", "category": "social", "type": "image", "mediaSrc": "/templates/og-image.png", "props": {}},
  {"name": "og-static", "sub": "og", "title": "Brand OG Image", "description": "Dark site-wide share image with an oversized wordmark, tagline and a short spec list.", "category": "social", "type": "image", "mediaSrc": "/templates/og-static.png", "props": {}},
  {"name": "social-card", "sub": "og", "title": "Social Card", "description": "Light editorial card with a tag, issue number, headline, author and reading time.", "category": "social", "type": "image", "mediaSrc": "/templates/social-card.png", "props": {}},
  {"name": "feature-card", "sub": "og", "title": "Feature Card", "description": "Dark changelog card with the feature name, version and date, and a small product UI beside it.", "category": "social", "type": "image", "mediaSrc": "/templates/feature-card.png", "props": {}},
  {"name": "blog-post-og", "sub": "og", "title": "Blog Post OG", "description": "Light blog post image with a large title and a meta strip for author, role, date and reading time.", "category": "social", "type": "image", "mediaSrc": "/templates/blog-post-og.png", "props": {}},
  {"name": "quote-card", "sub": "og", "title": "Quote Card", "description": "Dark square quote with a series name and number, a large quote and attribution.", "category": "social", "type": "image", "mediaSrc": "/templates/quote-card.png", "props": {}},
  {"name": "announcement-card", "sub": "og", "title": "Announcement Card", "description": "Dark release announcement with version, headline, three numbered highlights and a call to action.", "category": "social", "type": "image", "mediaSrc": "/templates/announcement-card.png", "props": {}},
  {"name": "event-card", "sub": "og", "title": "Event Card", "description": "Light webinar or event card with the title, speakers and a calendar column with date, time and place.", "category": "social", "type": "image", "mediaSrc": "/templates/event-card.png", "props": {}},
  {"name": "testimonial-card", "sub": "og", "title": "Testimonial Card", "description": "Light customer quote with company, star rating and a headline result.", "category": "social", "type": "image", "mediaSrc": "/templates/testimonial-card.png", "props": {}},
  {"name": "x-header", "sub": "covers", "title": "X Header", "description": "A light, editorial X/Twitter profile header with a headline column and a product note card, keeping the profile-photo corner clear.", "category": "social", "type": "image", "mediaSrc": "/templates/x-header.png", "props": {}, "width": 1500, "height": 500},
  {"name": "facebook-group-cover", "sub": "covers", "title": "Facebook Group Cover", "description": "A dark community group cover with a bold title, member stats and a hairline route elevation profile.", "category": "social", "type": "image", "mediaSrc": "/templates/facebook-group-cover.png", "props": {}, "width": 1640, "height": 856},
  {"name": "linkedin-banner", "sub": "covers", "title": "LinkedIn Banner", "description": "A light company banner pairing a confident headline with a small reconciled-payouts card, clear of the profile photo.", "category": "social", "type": "image", "mediaSrc": "/templates/linkedin-banner.png", "props": {}, "width": 1584, "height": 396},
  {"name": "youtube-banner", "sub": "covers", "title": "YouTube Banner", "description": "Dark channel art with the channel name and upload schedule inside the safe area that shows on every device.", "category": "social", "type": "image", "mediaSrc": "/templates/youtube-banner.png", "props": {}, "width": 2048, "height": 1152},
  {"name": "instagram-post", "sub": "feed", "title": "Instagram Post", "description": "A monochrome 4:5 carousel cover with an editorial headline, a pricing-table sketch and a swipe cue.", "category": "social", "type": "image", "mediaSrc": "/templates/instagram-post.png", "props": {}, "width": 1080, "height": 1350},
  {"name": "tiktok-ad", "sub": "shorts", "title": "TikTok Ad", "description": "A punchy vertical product ad with bold caption blocks, a big-number payoff, a product card and a Shop now button.", "category": "social", "type": "video", "mediaSrc": "/templates/tiktok-ad.mp4", "props": {}, "width": 720, "height": 1280},
  {"name": "youtube-short-ad", "sub": "shorts", "title": "YouTube Short Ad", "description": "A vertical app ad that moves from a hook question through three quick benefit scenes to Learn more and Subscribe buttons.", "category": "social", "type": "video", "mediaSrc": "/templates/youtube-short-ad.mp4", "props": {}, "width": 720, "height": 1280},
  {"name": "snap-ad", "sub": "shorts", "title": "Snap Ad", "description": "A playful vertical ad with sticker labels, a menu of dishes, a discount sticker and a swipe-up call to action.", "category": "social", "type": "video", "mediaSrc": "/templates/snap-ad.mp4", "props": {}, "width": 720, "height": 1280},
  {"name": "instagram-story", "sub": "stories", "title": "Instagram Story", "description": "An event story with a live-ticking countdown, an animated poll and a ticket call to action.", "category": "social", "type": "video", "mediaSrc": "/templates/instagram-story.mp4", "props": {}, "width": 720, "height": 1280},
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
    category: 'saas',
    sub: 'launches',
    type: 'video',
    mediaSrc: '/introducing-loopwind.mp4',
    props: {
      title: ['Generate Images', '& Videos with Code'],
      features: [
        { icon: '{ }', title: 'React + Tailwind', subtitle: 'Write code, get visuals' },
        { icon: '60', title: 'WASM-Powered', subtitle: 'Blazing fast rendering' },
        { icon: 'AI', title: 'Agent Ready', subtitle: 'Built for automation' },
        { icon: '0', title: 'Zero Config', subtitle: 'Works out of the box' },
      ],
      brandName: 'loopwind',
      brandUrl: 'loopwind.dev',
    },
  },
  {
    name: 'changelog-video',
    title: 'Changelog Video',
    description: 'Version number and release items revealed in sequence.',
    category: 'saas',
    sub: 'changelog',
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
    category: 'social',
    sub: 'og',
    type: 'video',
    mediaSrc: '/og-video.mp4',
    props: {
      title: 'Generate Images & Videos',
      description: 'With React + Tailwind templates. Perfect for marketing automation and dynamic content.',
      cover: 'public/og-cover.png',
    },
  },
  {"name": "stat-counter", "sub": "updates", "title": "Stat Counter", "description": "Key metrics count up inside clean cards to show traction at a glance.", "category": "saas", "type": "video", "mediaSrc": "/templates/stat-counter.mp4", "props": {}},
  {"name": "feature-list", "sub": "tours", "title": "Feature List", "description": "Product features slide in one by one, each with an animated check mark.", "category": "saas", "type": "video", "mediaSrc": "/templates/feature-list.mp4", "props": {}},
  {"name": "launch-announcement", "sub": "launches", "title": "Launch Announcement", "description": "A launch-day reveal with a live badge, a large product name, a tagline and a launch date.", "category": "saas", "type": "video", "mediaSrc": "/templates/launch-announcement.mp4", "props": {}},
  {"name": "pricing-card", "sub": "updates", "title": "Pricing Cards", "description": "Pricing tiers slide in with a highlighted most-popular plan and staggered feature lists.", "category": "saas", "type": "video", "mediaSrc": "/templates/pricing-card.mp4", "props": {}},
  {"name": "testimonial-video", "sub": "updates", "title": "Testimonial Video", "description": "A customer quote fades in a few words at a time, followed by the author's initials, name and role.", "category": "saas", "type": "video", "mediaSrc": "/templates/testimonial-video.mp4", "props": {}},
  {"name": "new-version", "sub": "changelog", "title": "New Version", "description": "A centered “New version” intro that pushes into a bullet list of what's new, built with scenes.", "category": "saas", "type": "video", "mediaSrc": "/templates/new-version.mp4", "props": {"product": "Acme", "version": "v2.4", "items": ["Faster renders with a new cache", "Dark mode for every template", "Export straight to GIF", "Smarter text wrapping"]}},
  {"name": "logo-intro", "sub": "intros", "title": "Logo Intro", "description": "A logo draws itself, flies into the header, code types in and morphs into the rendered result, then the logo returns for the outro. Built with scenes and morphing.", "category": "scenes", "type": "video", "mediaSrc": "/templates/logo-intro.mp4", "props": {"name": "loopwind", "tagline": "Dynamic graphics & video loops from code", "url": "loopwind.dev"}},
  // @@marketing

  // Backgrounds & motion loops
  {"name": "orbit-dots", "title": "Orbit Dots", "description": "Dots orbit a glowing core on concentric rings that turn in alternating directions, in a seamless loop.", "category": "backgrounds", "type": "video", "mediaSrc": "/templates/orbit-dots.mp4", "props": {"rings": 4}},
  {"name": "grid-pulse", "title": "Grid Pulse", "description": "A dot grid with ripples of size, opacity and accent colour moving outward from the centre.", "category": "backgrounds", "type": "video", "mediaSrc": "/templates/grid-pulse.mp4", "props": {"spacing": 42, "waves": 2}},
  {"name": "gradient-blobs", "title": "Gradient Blobs", "description": "Soft coloured gradient blobs drift behind a headline, made for ambient hero backgrounds.", "category": "backgrounds", "type": "video", "mediaSrc": "/templates/gradient-blobs.mp4", "props": {"title": "Ambient motion", "subtitle": "Seamless gradient loop"}},
  {"name": "loader-set", "title": "Loader Set", "description": "Four looping loading indicators: spinner, bouncing dots, pulse ring and indeterminate progress bar.", "category": "backgrounds", "type": "video", "mediaSrc": "/templates/loader-set.mp4", "props": {"title": "Loading states", "showLabels": true}},
  {"name": "wave-bars", "title": "Wave Bars", "description": "Audio-equaliser bars rise and fall in moving sine waves, with accent-tinted peaks.", "category": "backgrounds", "type": "video", "mediaSrc": "/templates/wave-bars.mp4", "props": {"bars": 48}},
  // @@backgrounds

  // App & product images
  {"name": "app-icon", "sub": "graphics", "title": "App Icon", "description": "A 1024px app icon with Dock-style gloss (rim highlight, top sheen, soft shadow), in dark, light or brand-colour variants with a bold geometric glyph.", "category": "app", "type": "image", "mediaSrc": "/templates/app-icon.png", "props": {}, "width": 1024, "height": 1024},
  {"name": "app-store-screenshot", "sub": "screenshots", "title": "App Store Screenshot", "description": "A light App Store screenshot with a tight two-line headline over a phone showing a realistic daily task list.", "category": "app", "type": "image", "mediaSrc": "/templates/app-store-screenshot.png", "props": {}, "width": 1290, "height": 2796},
  {"name": "app-feature-graphic", "sub": "graphics", "title": "App Feature Graphic", "description": "A dark Play Store feature graphic with a glossy app icon, a confident tagline and a running-app phone mockup with a floating achievement card.", "category": "app", "type": "image", "mediaSrc": "/templates/app-feature-graphic.png", "props": {}, "width": 1024, "height": 500},
  {"name": "product-feature", "sub": "launches", "title": "Product Feature", "description": "A light feature spotlight that pairs a headline and checklist with a desktop reports dashboard: stats, area chart and project table.", "category": "saas", "type": "image", "mediaSrc": "/templates/product-feature.png", "props": {}, "width": 1600, "height": 1000},
  {"name": "product-launch-gallery", "sub": "launches", "title": "Product Launch Gallery", "description": "A clean launch-gallery image with a centered headline above a browser window showing an invoicing app's table and status pills.", "category": "saas", "type": "image", "mediaSrc": "/templates/product-launch-gallery.png", "props": {}, "width": 1270, "height": 760},
  {"name": "app-banner", "sub": "graphics", "title": "App Banner", "description": "A dark, wide app banner with a glossy icon, headline, store buttons and rating beside three finance-app phone screens.", "category": "app", "type": "image", "mediaSrc": "/templates/app-banner.png", "props": {}, "width": 1500, "height": 500},
  {"name": "app-feature-graphic-animated", "sub": "videos", "title": "App Feature Graphic (Animated)", "description": "An animated Play Store feature graphic: the icon and headline fade in, a phone rises into view, and tasks get checked off as the progress bar fills.", "category": "app", "type": "video", "mediaSrc": "/templates/app-feature-graphic-animated.mp4", "props": {}, "width": 1024, "height": 500},
  {"name": "app-store-preview", "sub": "videos", "title": "App Store Preview", "description": "A portrait App Store preview in three scenes: the phone stays put while the headline and screen change from today list to week plan to insights.", "category": "app", "type": "video", "mediaSrc": "/templates/app-store-preview.mp4", "props": {}, "width": 886, "height": 1920},
  {"name": "app-promo-banner", "sub": "videos", "title": "App Promo Banner", "description": "A wide dark promo banner: the headline fades in word by word, UI cards slide in with live typing and checking, and download buttons appear.", "category": "app", "type": "video", "mediaSrc": "/templates/app-promo-banner.mp4", "props": {}, "width": 1500, "height": 500},
  {"name": "feature-highlight", "sub": "launches", "title": "Feature Highlight", "description": "A product-demo micro-interaction: a cursor glides to Send invoice, presses it, a spinner resolves to Sent and a confirmation toast appears.", "category": "saas", "type": "video", "mediaSrc": "/templates/feature-highlight.mp4", "props": {}, "width": 1200, "height": 630},
  {"name": "app-store-screenshot-tilted", "sub": "screenshots", "title": "App Store Screenshot (Tilted)", "description": "Tilted phone over a bold two-tone colour block with big headline type. The screen is your screenshot image.", "category": "app", "type": "image", "mediaSrc": "/templates/app-store-screenshot-tilted.png", "props": {}, "width": 1290, "height": 2796},
  {"name": "app-store-screenshot-duo", "sub": "screenshots", "title": "App Store Screenshot (Duo)", "description": "Two overlapping phones with depth from scale and shadow, each showing one of your screenshots.", "category": "app", "type": "image", "mediaSrc": "/templates/app-store-screenshot-duo.png", "props": {}, "width": 1290, "height": 2796},
  {"name": "app-store-screenshot-panorama", "sub": "screenshots", "title": "App Store Screenshot (Panorama)", "description": "A three-panel panorama with phones straddling the panel seams and a route line running across. Slice into three 1290px screenshots.", "category": "app", "type": "image", "mediaSrc": "/templates/app-store-screenshot-panorama.png", "props": {}, "width": 3870, "height": 2796},
  {"name": "app-store-screenshot-callouts", "sub": "screenshots", "title": "App Store Screenshot (Callouts)", "description": "Phone with three numbered callout cards pointing at parts of your screenshot.", "category": "app", "type": "image", "mediaSrc": "/templates/app-store-screenshot-callouts.png", "props": {}, "width": 1290, "height": 2796},
  {"name": "app-store-screenshot-bleed", "sub": "screenshots", "title": "App Store Screenshot (Bleed)", "description": "Editorial layout with an oversized phone cropped by the frame edge under a huge headline.", "category": "app", "type": "image", "mediaSrc": "/templates/app-store-screenshot-bleed.png", "props": {}, "width": 1290, "height": 2796},
  {"name": "app-store-screenshot-review", "sub": "screenshots", "title": "App Store Screenshot (Review)", "description": "Award badge, star rating and a five-star review card overlapping the phone.", "category": "app", "type": "image", "mediaSrc": "/templates/app-store-screenshot-review.png", "props": {}, "width": 1290, "height": 2796},
  {"name": "app-store-screenshot-ipad", "sub": "screenshots", "title": "App Store Screenshot (iPad)", "description": "13-inch iPad screenshot on a dark premium background with feature chips; the tablet shows your screenshot.", "category": "app", "type": "image", "mediaSrc": "/templates/app-store-screenshot-ipad.png", "props": {}, "width": 2048, "height": 2732},
  // @@app

  // Scenes
  {"name": "title-card", "sub": "intros", "title": "Title Card", "description": "Classic video opener: eyebrow, big title and subtitle, then the title morphs into a header as a short intro paragraph appears.", "category": "scenes", "type": "video", "mediaSrc": "/templates/title-card.mp4", "props": {"eyebrow": "Episode 04", "title": "Designing for Motion", "subtitle": "How small animations make interfaces feel alive", "paragraph": "In this episode we break down timing, easing and choreography, and show how a few well-placed transitions can guide attention without getting in the way.", "episode": "Northwind Studio"}},
  {"name": "section-divider", "sub": "intros", "title": "Section Divider", "description": "Numbered chapter cards that push in one after another, with a pinned series label and a progress bar that fills as each section arrives.", "category": "scenes", "type": "video", "mediaSrc": "/templates/section-divider.mp4", "props": {"series": "Product Tour", "sections": [{"title": "Introduction", "description": "Why we built it and who it is for"}, {"title": "Features", "description": "A tour of the five things you will use daily"}, {"title": "Pricing", "description": "Plans, limits and how billing works"}]}},
  {"name": "lower-third", "sub": "intros", "title": "Lower Third", "description": "Speaker intros over placeholder footage, with a name plate that glides across the frame to the next speaker and a running timecode.", "category": "scenes", "type": "video", "mediaSrc": "/templates/lower-third.mp4", "props": {"show": "The Build Podcast", "speakers": [{"name": "Maya Lindqvist", "role": "Head of Design, Fernway"}, {"name": "Jonah Okafor", "role": "Founder & CEO, Brightloop"}]}},
  {"name": "end-card", "sub": "intros", "title": "End Card", "description": "Closing card: logo and thanks, then the logo morphs into a header above a CTA button, URL and social handles.", "category": "scenes", "type": "video", "mediaSrc": "/templates/end-card.mp4", "props": {"brand": "Harbor Labs", "thanks": "Thanks for watching", "headline": "Build your first workflow today", "cta": "Start free trial", "url": "harborlabs.dev", "handles": [{"icon": "play", "label": "/harborlabs"}, {"icon": "at", "label": "@harborlabs"}, {"icon": "chat", "label": "harbor.chat"}]}},
  {"name": "quote-scene", "sub": "social-proof", "title": "Quote Scene", "description": "Customer quotes in sequence with blur transitions, the author avatar and pager morphing from one quote to the next.", "category": "scenes", "type": "video", "mediaSrc": "/templates/quote-scene.mp4", "props": {"quotes": [{"quote": "We shipped our launch video in an afternoon instead of a week.", "name": "Priya Natarajan", "role": "Growth Lead, Lumenfield"}, {"quote": "It feels like writing a web page, and out comes a video.", "name": "Tomas Herrera", "role": "Frontend Engineer, Quillstack"}, {"quote": "Our whole team makes social clips now, not just the designers.", "name": "Ada Brennan", "role": "Head of Brand, Northpeak"}]}},
  {"name": "product-showcase", "sub": "tours", "title": "Product Showcase", "description": "A dashboard card morphs out of a grid of cards to fill the frame, gets callouts, then flies back into place.", "category": "saas", "type": "video", "mediaSrc": "/templates/product-showcase.mp4", "props": {}},
  {"name": "stats-reveal", "sub": "social-proof", "title": "Stats Reveal", "description": "Big count-up stats push in one by one, then morph into a row of summary cards.", "category": "scenes", "type": "video", "mediaSrc": "/templates/stats-reveal.mp4", "props": {}},
  {"name": "steps-timeline", "sub": "tours", "title": "Steps Timeline", "description": "A how-it-works walkthrough where the active step circle morphs along a timeline.", "category": "saas", "type": "video", "mediaSrc": "/templates/steps-timeline.mp4", "props": {}},
  {"name": "before-after", "sub": "launches", "title": "Before & After", "description": "A plain card is wiped away by its polished redesign, then both morph into a side-by-side comparison.", "category": "saas", "type": "video", "mediaSrc": "/templates/before-after.mp4", "props": {}},
  {"name": "team-intro", "sub": "social-proof", "title": "Team Intro", "description": "One scene per team member, with avatars that swap and morph into a final group row.", "category": "scenes", "type": "video", "mediaSrc": "/templates/team-intro.mp4", "props": {}},
  {"name": "text-fade-up", "title": "Fade Up Words", "description": "Words fade up one after another, then fade away.", "category": "scenes", "sub": "text", "type": "video", "mediaSrc": "/templates/text-fade-up.mp4", "props": {}},
  {"name": "text-blur-in", "title": "Blur In", "description": "Words sharpen out of a soft blur.", "category": "scenes", "sub": "text", "type": "video", "mediaSrc": "/templates/text-blur-in.mp4", "props": {}},
  {"name": "text-char-rise", "title": "Character Rise", "description": "Letters rise into place with a quick, confident ease.", "category": "scenes", "sub": "text", "type": "video", "mediaSrc": "/templates/text-char-rise.mp4", "props": {}},
  {"name": "text-char-drop", "title": "Character Drop", "description": "Letters drop in from above with a small overshoot.", "category": "scenes", "sub": "text", "type": "video", "mediaSrc": "/templates/text-char-drop.mp4", "props": {}},
  {"name": "text-scale-pop", "title": "Scale Pop", "description": "Words pop in from small with a springy overshoot.", "category": "scenes", "sub": "text", "type": "video", "mediaSrc": "/templates/text-scale-pop.mp4", "props": {}},
  {"name": "text-typewriter", "title": "Typewriter", "description": "Characters appear one by one like typing.", "category": "scenes", "sub": "text", "type": "video", "mediaSrc": "/templates/text-typewriter.mp4", "props": {}},
  {"name": "text-center-out", "title": "Center Out", "description": "Letters appear from the middle outwards.", "category": "scenes", "sub": "text", "type": "video", "mediaSrc": "/templates/text-center-out.mp4", "props": {}},
  {"name": "text-random-chars", "title": "Random Letters", "description": "Letters blur in in a random order.", "category": "scenes", "sub": "text", "type": "video", "mediaSrc": "/templates/text-random-chars.mp4", "props": {}},
  {"name": "text-lines", "title": "Line by Line", "description": "Each line rises in after the one before.", "category": "scenes", "sub": "text", "type": "video", "mediaSrc": "/templates/text-lines.mp4", "props": {}},
  {"name": "text-rotate-in", "title": "Rotate In", "description": "Words swing up into place with a slight rotation.", "category": "scenes", "sub": "text", "type": "video", "mediaSrc": "/templates/text-rotate-in.mp4", "props": {}},
  {"name": "text-edges-in", "title": "Edges In", "description": "Letters come in from both ends towards the middle.", "category": "scenes", "sub": "text", "type": "video", "mediaSrc": "/templates/text-edges-in.mp4", "props": {}},
  {"name": "showcase-video", "sub": "stories", "title": "Showcase Video", "description": "Title card, then a product screenshot with camera zooms into details, callout labels and a results summary.", "category": "scenes", "type": "video", "mediaSrc": "/templates/showcase-video.mp4", "props": {}},
  {"name": "reviews-video", "sub": "social-proof", "title": "Reviews Video", "description": "Star rating that counts up, cycling review cards, customer wordmarks and a CTA.", "category": "scenes", "type": "video", "mediaSrc": "/templates/reviews-video.mp4", "props": {}},
  {"name": "blog-post-video", "sub": "stories", "title": "Blog Post Video", "description": "New blog post title card, the post with an animated cover, author and reading time, then where to read it.", "category": "scenes", "type": "video", "mediaSrc": "/templates/blog-post-video.mp4", "props": {}},
  {"name": "customer-story-video", "sub": "social-proof", "title": "Customer Story Video", "description": "Case study loop: customer logo, the problem in one line, a big result metric, a quote and a link.", "category": "scenes", "type": "video", "mediaSrc": "/templates/customer-story-video.mp4", "props": {}},
  {"name": "launch-recap-video", "sub": "launches", "title": "Launch Week Recap", "description": "Five days, five launches: one launch per day with a week strip, the week in numbers and a CTA.", "category": "saas", "type": "video", "mediaSrc": "/templates/launch-recap-video.mp4", "props": {}},
  // @@scenes

  // eCommerce ads
  {"name": "flash-sale-story", "sub": "stories", "title": "Flash Sale Story", "description": "A FLASH SALE hook counts the discount up in a starburst, the badge shrinks into a corner sticker as three products drop to their sale prices, then a ticking countdown appears and a finger taps Shop the sale.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/flash-sale-story.mp4", "props": {}, "width": 720, "height": 1280},
  {"name": "dynamic-product-ad", "sub": "feed", "title": "Dynamic Product Ad", "description": "A catalog grid opens up as one product morphs into a big hero card, then the product and its price tag morph through every item in turn before everything settles back into the grid with Shop now.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/dynamic-product-ad.mp4", "props": {}, "width": 1080, "height": 1080},
  {"name": "bundle-deal", "sub": "feed", "title": "Bundle Deal", "description": "Three skincare products appear one by one with their prices, join with plus signs into a $147 sum, then morph into a single bundle box as the total is struck and the price counts down to $109 with a Save 25% badge, ending on a tapped add-to-bag CTA.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/bundle-deal.mp4", "props": {}, "width": 1080, "height": 1080},
  {"name": "new-collection", "sub": "feed", "title": "New Collection", "description": "An editorial 4:5 home-goods launch: each product lifts from a grid into a large arch with its material, colour swatches and a counting price, then the collection lines up on a shelf and a finger taps Shop the collection.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/new-collection.mp4", "props": {}, "width": 1080, "height": 1350},
  {"name": "cart-reminder", "sub": "link", "title": "Abandoned Cart Ad", "description": "A product card beside \"Still thinking about it?\" morphs into a line item in a cart drawer, a coupon code flies into the discount row while the total counts down, and a pointer taps checkout.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/cart-reminder.mp4", "props": {}, "width": 1200, "height": 628},
  {"name": "price-drop", "sub": "link", "title": "Price Drop Video Ad", "description": "A price drop alert appears beside the product, the old price shrinks into a struck-through tag while the new price counts down, then a savings badge and CTA pop in before everything morphs into a compact end card.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/price-drop.mp4", "props": {}, "width": 1280, "height": 720},
  {"name": "black-friday", "sub": "link", "title": "Black Friday Sale", "description": "A bold BLACK FRIDAY wordmark rises in and shrinks into a header, spend tiers deal in and the 40% tier morphs up big, sale products scroll past, and the wordmark morphs into a headline over a ticking countdown, promo code and CTA.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/black-friday.mp4", "props": {}, "width": 1200, "height": 630},
  {"name": "display-banner", "sub": "link", "title": "Display Banner (300x250)", "description": "A medium-rectangle sale banner at 2x: the product moves aside for a bursting Up to 30% off badge, the badge shrinks onto the product while the price counts down, then the logo grows above a pulsing Shop now button.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/display-banner.mp4", "props": {}, "width": 600, "height": 500},
  {"name": "shoppable-video-ad", "sub": "stories", "title": "Shoppable Video Ad", "description": "A vertical social-commerce ad: a bold caption hook, the product zooms in with a sold counter, stars and review bubbles, a finger taps Add to cart, the product flies into the cart as its badge ticks up, and an offer ends with Shop now.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/shoppable-video-ad.mp4", "props": {}, "width": 720, "height": 1280},
  {"name": "shop-the-look", "sub": "feed", "title": "Shop the Look Pin", "description": "A 2:3 Pinterest pin: a styled room with pulsing hotspots, where each piece in turn lifts out into a product card while the rest dims, then everything gathers into a shopping list with a total and a call to action.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/shop-the-look.mp4", "props": {}, "width": 1000, "height": 1500},
  {"name": "black-friday-feed", "sub": "feed", "title": "Black Friday Feed Ad", "description": "A square Black Friday feed ad in your brand colours: the wordmark rises in over an inverted brand background, four products drop in with struck prices and discount badges, then a promo code and a Shop the sale button close it.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/black-friday-feed.mp4", "props": {}, "width": 1080, "height": 1080},
  {"name": "product-orbit-loop", "sub": "feed", "title": "Product Orbit Loop", "description": "A seamless square loop: smaller products orbit a hero product on a tilted ellipse, growing as they pass in front and shrinking behind it, under a fixed headline with the hero name, price and a Shop button.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/product-orbit-loop.mp4", "props": {}, "width": 1080, "height": 1080},
  {"name": "shop-the-look-hotspots", "sub": "feed", "title": "Shop the Look Hotspots", "description": "A 4:5 shoppable look: a full-bleed outfit photo slowly zooms in while numbered hotspot dots pop onto each piece one by one, each opening a product card (photo, name, price) on a short leader line; then a card rises with the headline, the piece count, the total counting up and Shop now, holds, and fades back to the start for a seamless loop. Hotspot positions are props (x/y as a fraction of the photo).", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/shop-the-look-hotspots.mp4", "props": {}, "width": 1080, "height": 1350},
  {"name": "tiktok-hook-product", "sub": "stories", "title": "TikTok Hook Ad", "description": "A 9:16 TikTok hook ad in native caption style: a POV hook pops in line by line over a full-bleed product shot that slowly zooms in, hard cuts show three products with numbered captions, the total counts up to an Under $100 reveal on your brand colour, and it ends on a link-in-bio card.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/tiktok-hook-product.mp4", "props": {}, "width": 1080, "height": 1920},
  {"name": "christmas-snow-banner", "sub": "link", "title": "Christmas Snow Banner", "description": "A 1200×628 Christmas link and feed banner on your brand colour: soft snow falls in three layers of depth (the front flakes drift over the product), the product photo floats gently, with your headline, a sub line and a Shop button. Seamless loop.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/christmas-snow-banner.mp4", "props": {}, "width": 1200, "height": 628},
  {"name": "review-video-story", "sub": "stories", "title": "Review Video Story", "description": "A 9:16 review story in your brand colours: the average rating counts up to 4.9 as five stars fill one by one, three customer review cards stack in with initials, Verified badges and quotes, then the product settles into an end card with Shop now.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/review-video-story.mp4", "props": {}, "width": 1080, "height": 1920},
  {"name": "just-dropped-loop", "sub": "feed", "title": "Just Dropped Loop", "description": "A seamless 4:5 announcement loop: the headline slams in word by word above the product, the product jolts and settles as the last word lands, then the words lift away and the loop starts over. The headline is a prop, so it works for any drop.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/just-dropped-loop.mp4", "props": {}, "width": 1080, "height": 1350},
  {"name": "top-5-countdown", "sub": "stories", "title": "Top 5 Countdown", "description": "A 9:16 TikTok and Reels countdown: a Top 5 hook, then #5 to #2 push up one by one as full-bleed product shots that slowly zoom in, each with its rank in a brand-colour box and a caption card with the name, reason and price, before #1 lands with Our pick and a Shop the list button.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/top-5-countdown.mp4", "props": {}, "width": 1080, "height": 1920},
  {"name": "whats-inside-unboxing", "sub": "feed", "title": "What's Inside Unboxing", "description": "A square unboxing ad: a gift box in your brand colour with your logo on it lifts its lid and the items rise out of it, fly into a labelled grid with each item's value, then line up above the struck total value, the bundle price and Shop the kit.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/whats-inside-unboxing.mp4", "props": {}, "width": 1080, "height": 1080},
  {"name": "price-tag-swing-loop", "sub": "feed", "title": "Swinging Price Tag", "description": "A seamless square sale loop: a price tag hangs on a string from the corner of the product photo and swings like a pendulum, showing the discount and the sale price, with the product name, the struck original price and a Shop button below.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/price-tag-swing-loop.mp4", "props": {}, "width": 1080, "height": 1080},
  {"name": "birthday-offer", "sub": "feed", "title": "Birthday Offer", "description": "A personal birthday offer video on the brand colour: confetti drifts down and keeps swaying, \"Happy birthday,\" rises in word by word and the customer's name pops in letter by letter, the discount counts up, the gift photo swings in and floats, and the birthday code springs in before everything fades and the loop restarts.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/birthday-offer.mp4", "props": {}, "width": 1080, "height": 1080},
  {"name": "new-arrival-split", "sub": "feed", "title": "Split-Screen New Arrival", "description": "A square split-screen new-arrival loop in your brand colours: the product photo fills the left half and slowly zooms while its name, details, price and colours stagger in on the right, then the next product wipes up over it and the text hands over, looping seamlessly through every product.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/new-arrival-split.mp4", "props": {}, "width": 1080, "height": 1080},
  {"name": "reels-split-flap-headline", "sub": "stories", "title": "Split-Flap Headline", "description": "A seamless 9:16 split-flap ad for Reels and TikTok: an airport-style departures board clatters through letters tile by tile, left to right and row by row, until it reads the offer, then the product rises in below with its name, price and CTA. At the end the tiles flip back to blank, so it loops. The board lines are a prop.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/reels-split-flap-headline.mp4", "props": {}, "width": 1080, "height": 1920},
  {"name": "tiktok-receipt-haul", "sub": "stories", "title": "Receipt Haul", "description": "A 9:16 haul ad for TikTok and Reels: a receipt feeds out of a printer slot line by line, each item and price printing in turn down to the total and a barcode, then the receipt is torn off and tossed aside as the haul fans out in its place under the total and a CTA. The items are a list prop and the total adds itself up.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/tiktok-receipt-haul.mp4", "props": {}, "width": 1080, "height": 1920},
  {"name": "mystery-discount-reveal", "sub": "stories", "title": "Mystery Discount Reveal", "description": "A 9:16 scratch-card story: under the product and \"A mystery discount, just for you.\" sits a scratch card in your brand colour that wiggles for attention, then a fingertip scribbles across it and the foil comes away exactly where it passes, uncovering the discount and the code, which pop as the last flakes fall.", "category": "ecommerce", "type": "video", "mediaSrc": "/templates/mystery-discount-reveal.mp4", "props": {}, "width": 1080, "height": 1920},
  // @@ecommerce
];

export function templatesIn(category: string): GalleryTemplate[] {
  return templates.filter((t) => t.category === category);
}

export function categoryOf(slug: string): TemplateCategory | undefined {
  return categories.find((c) => c.slug === slug);
}
