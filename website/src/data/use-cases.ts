import { templates } from './templates';

export const useCases = {
  'shopify-ads': {
    title: 'Shopify ads',
    short: 'Launch a collection',
    summary: 'Tag the pieces in an outfit, show each color or pair a bestseller with matching accessories.',
    hero: ['new-arrival-feed', 'shop-the-look-hotspots', 'ingredients-breakdown'],
    groups: [
      ['New arrivals', 'shop-the-look-hotspots', 'new-arrival-feed', 'look-of-the-week', 'ingredients-breakdown'],
      ['Bundles', 'complete-the-look', 'bundle-deal', 'shop-the-look-carousel', 'free-gift-with-purchase'],
      ['Catalog ads', 'dynamic-product-ad', 'new-arrival-lookbook', 'product-grid-shuffle-loop', 'look-zoom-tour'],
      ['Stories', 'reels-cutout-collage', 'colorway-carousel', 'style-it-3-ways', 'shop-the-look-story'],
    ],
  },
  'woocommerce-ads': {
    title: 'WooCommerce ads',
    short: 'Promote offers and restocks',
    summary: 'Animate a price drop, bring back a sold-out item or show what comes in a bundle.',
    hero: ['price-per-day', 'price-tag-swing-loop', 'flash-sale-timer'],
    groups: [
      ['Offers', 'price-tag-swing-loop', 'flash-sale-timer', 'price-per-day', 'back-in-stock'],
      ['Product demos', 'product-benefits', 'new-arrival-closeup', 'how-it-works-steps', 'new-colour-loop'],
      ['Catalog ads', 'whats-inside-unboxing', 'product-orbit-loop', 'before-after-slider', 'compare-tiers'],
      ['Stories', 'spotlight-sweep-loop', 'reels-kinetic-type-ad', 'reels-zoom-through', 'frame-ticker-story'],
    ],
  },
  'real-estate': {
    title: 'Real estate',
    short: 'Promote a listing',
    summary: 'Use a listing photo and property details to announce an open house, a new price or a sale.',
    hero: ['listing-2', 'listing-0', 'listing-1'],
    groups: [
      ['New listings', 'listing-0', 'listing-1', 'listing-2', 'listing-3'],
      ['Open houses', 'listing-4', 'listing-5', 'listing-6', 'listing-7'],
      ['Price changes', 'listing-8', 'listing-9', 'listing-10', 'listing-11'],
      ['Just sold', 'listing-12', 'listing-13', 'listing-14', 'listing-15'],
    ],
  },
  'saas-marketing': {
    title: 'SaaS marketing',
    short: 'Share what shipped',
    summary: 'Turn release notes into changelog videos, feature announcements and short product tours.',
    hero: ['launch-integration-connect', 'changelog-version-odometer', 'customer-milestone-confetti'],
    groups: [
      ['Changelogs', 'changelog-weekly-digest', 'changelog-patch-diff', 'changelog-perf-bars', 'changelog-version-odometer'],
      ['New features', 'launch-workflow-builder', 'launch-command-palette', 'launch-ai-prompt-fill', 'launch-integration-connect'],
      ['Product tours', 'dashboard-zoom-tour', 'csv-import-flow', 'keyboard-shortcuts-sheet', 'feature-split-explainer'],
      ['Milestones', 'arr-growth-chart', 'customer-map-pins', 'community-members-milestone', 'customer-milestone-confetti'],
    ],
  },
} as const;

export type UseCase = keyof typeof useCases;

export function example(name: string) {
  const listing = /^listing-(\d+)$/.exec(name);
  const template = templates.find(t => t.name === (listing ? 'listing-spotlight' : name));
  if (!template) throw new Error('Unknown example ' + name);
  const href = `/gallery/${template.category}/${template.name}`;
  if (!listing) return { ...template, href };
  const title = ['18 Oak Lane', '7 Palm Court', '24 Pine Ridge', '92 West Avenue'][Number(listing[1]) % 4];
  return { ...template, title, href, mediaSrc: `/templates/${name}.mp4` };
}
