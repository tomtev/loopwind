// Preview files in both brands, for the gallery's Dark / Light switch (BrandSwitch.astro).
// Media elements carry data-brand (their default) and data-src-<brand> / data-poster-<brand> for each
// brand whose file exists; the switch's script swaps src and poster.
import fs from 'node:fs';
import { brandPath, defaultBrand, type GalleryTemplate, type PreviewBrand } from '../data/templates';

const BRANDS: PreviewBrand[] = ['dark', 'light'];
const has = (p: string) => fs.existsSync(new URL(`../../public${p}`, import.meta.url));

/** src / poster and data-* attributes for a template preview: the small grid version or the full one */
export function brandMedia(t: GalleryTemplate, size: 'thumb' | 'full') {
  const isVideo = t.type === 'video';
  const ext = t.mediaSrc.split('.').pop();
  const srcOf = (b: PreviewBrand) => {
    const full = brandPath(t, t.mediaSrc, b);
    if (size === 'full') return full;
    const thumb = brandPath(t, `/thumbs/${t.name}.${isVideo ? 'mp4' : ext === 'jpg' ? 'png' : ext}`, b);
    return has(thumb) ? thumb : full;
  };
  const posterOf = (b: PreviewBrand) => {
    const small = brandPath(t, `/thumbs/${t.name}.jpg`, b);
    return size === 'thumb' && has(small) ? small : brandPath(t, `/posters/${t.name}.jpg`, b);
  };
  const def = defaultBrand(t);
  const attrs: Record<string, string> = { 'data-brand': def };
  for (const b of BRANDS) {
    const src = srcOf(b);
    if (!has(src)) continue;
    attrs[`data-src-${b}`] = src;
    if (isVideo) attrs[`data-poster-${b}`] = posterOf(b);
  }
  // Pages open on the light version (the switch's default), else the one that exists
  const first: PreviewBrand = attrs['data-src-light'] ? 'light' : def;
  return { src: srcOf(first), poster: isVideo ? posterOf(first) : undefined, attrs };
}
