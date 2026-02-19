import PptxGenJS from 'pptxgenjs';
import path from 'path';
import { Resvg } from '@resvg/resvg-wasm';
import { renderToSVG } from './renderer.js';
import { ensureResvgWasm } from './resvg-init.js';
import { getTemplatePath, loadTemplateMeta } from './utils.js';
import type { TemplateProps } from '../types/template.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Strip '#' and convert rgb()/rgba() to 6-char hex for PptxGenJS. */
function toHex(color: string): string {
  if (color.startsWith('#')) return color.slice(1).toUpperCase();

  const rgbMatch = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgbMatch) {
    const [, r, g, b] = rgbMatch;
    return [r, g, b].map(c => parseInt(c).toString(16).padStart(2, '0')).join('').toUpperCase();
  }

  if (color === 'white' || color === '#fff') return 'FFFFFF';
  if (color === 'black' || color === '#000') return '000000';
  if (color === 'transparent') return '000000';

  return color.toUpperCase();
}

/** Extract alpha (0–100 transparency) from an rgba() string. Returns 0 if opaque. */
function alphaToTransparency(color: string): number {
  const m = color.match(/rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)/);
  if (m) return Math.round((1 - parseFloat(m[1])) * 100);
  return 0;
}

/** Convert SVG px to PowerPoint inches. */
function pxToInch(px: number, totalPx: number, totalInch: number): number {
  return (px / totalPx) * totalInch;
}

/** Convert SVG font-size (px) to PowerPoint points. */
function pxToPt(px: number, svgWidth: number, slideWidthInch: number): number {
  return Math.round((px * slideWidthInch * 72) / svgWidth);
}

// ---------------------------------------------------------------------------
// SVG text stripping — removes <text> elements to render shapes-only PNG
// ---------------------------------------------------------------------------

function stripTextFromSvg(svg: string): string {
  return svg.replace(/<text[^>]*>[\s\S]*?<\/text>/g, '');
}

/** Render an SVG string to PNG using resvg (WASM must already be init'd). */
function svgToPng(svg: string, width: number): Buffer {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width' as const, value: width },
  });
  const pngData = resvg.render();
  return Buffer.from(pngData.asPng());
}

// ---------------------------------------------------------------------------
// SVG parser — extracts text boxes from Satori output
// ---------------------------------------------------------------------------

interface TextBox {
  x: number; y: number; w: number; h: number;
  words: Array<{ text: string; x: number; y: number; fontSize: number; fontWeight: string; fill: string }>;
}

function parseSatoriSvg(svg: string) {
  const vbMatch = svg.match(/viewBox="0\s+0\s+([\d.]+)\s+([\d.]+)"/);
  const svgW = vbMatch ? parseFloat(vbMatch[1]) : 1920;
  const svgH = vbMatch ? parseFloat(vbMatch[2]) : 1080;

  // ---- Masks → text box boundaries ----
  const maskBoxes = new Map<string, { x: number; y: number; w: number; h: number }>();
  const maskRe = /<mask id="([^"]*)">\s*<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="#fff"\/>\s*<\/mask>/g;
  let mM: RegExpExecArray | null;
  while ((mM = maskRe.exec(svg)) !== null) {
    maskBoxes.set(mM[1], {
      x: parseFloat(mM[2]),
      y: parseFloat(mM[3]),
      w: parseFloat(mM[4]),
      h: parseFloat(mM[5]),
    });
  }

  // ---- Text elements ----
  interface Word {
    text: string; x: number; y: number; w: number; h: number;
    fontSize: number; fontWeight: string; fill: string;
  }
  const words: Word[] = [];
  const textRe = /<text x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" font-weight="([^"]*)" font-style="[^"]*" font-size="([\d.]+)" font-family="[^"]*" fill="([^"]*)">([\s\S]*?)<\/text>/g;
  let tM: RegExpExecArray | null;
  while ((tM = textRe.exec(svg)) !== null) {
    words.push({
      text: tM[8],
      x: parseFloat(tM[1]),
      y: parseFloat(tM[2]),
      w: parseFloat(tM[3]),
      h: parseFloat(tM[4]),
      fontWeight: tM[5],
      fontSize: parseFloat(tM[6]),
      fill: tM[7],
    });
  }

  // Group words into text boxes by finding tightest-fitting mask
  const textBoxMap = new Map<string, TextBox>();

  for (const word of words) {
    let bestId: string | null = null;
    let bestArea = Infinity;

    for (const [id, box] of maskBoxes) {
      if (word.x >= box.x - 1 && word.x < box.x + box.w + 1 &&
          word.y >= box.y && word.y <= box.y + box.h + 1) {
        const area = box.w * box.h;
        if (area < bestArea) {
          bestArea = area;
          bestId = id;
        }
      }
    }

    if (bestId) {
      if (!textBoxMap.has(bestId)) {
        const box = maskBoxes.get(bestId)!;
        textBoxMap.set(bestId, { ...box, words: [] });
      }
      textBoxMap.get(bestId)!.words.push({
        text: word.text,
        x: word.x,
        y: word.y,
        fontSize: word.fontSize,
        fontWeight: word.fontWeight,
        fill: word.fill,
      });
    }
  }

  // Sort words left-to-right within each text box
  for (const tb of textBoxMap.values()) {
    tb.words.sort((a, b) => a.x - b.x);
  }

  return {
    svgW, svgH,
    textBoxes: Array.from(textBoxMap.values()),
  };
}

// ---------------------------------------------------------------------------
// Build a PPTX slide: PNG background + editable text overlays
// ---------------------------------------------------------------------------

function buildSlideFromSvg(
  pres: InstanceType<typeof PptxGenJS>,
  parsed: ReturnType<typeof parseSatoriSvg>,
  bgPngBase64: string,
  wIn: number,
  hIn: number,
  notes?: string,
) {
  const slide = pres.addSlide();
  const { svgW, svgH } = parsed;

  // Full slide PNG background (contains all visuals: gradients, shapes, circles, bars)
  slide.background = { data: bgPngBase64 };

  // Overlay editable text boxes
  for (const tb of parsed.textBoxes) {
    if (tb.words.length === 0) continue;

    let x = pxToInch(tb.x, svgW, wIn);
    let y = pxToInch(tb.y, svgH, hIn);
    let w = pxToInch(tb.w, svgW, wIn);
    let h = pxToInch(tb.h, svgH, hIn);

    const firstWord = tb.words[0];
    const sameStyle = tb.words.every(
      w => w.fontSize === firstWord.fontSize &&
           w.fontWeight === firstWord.fontWeight &&
           w.fill === firstWord.fill,
    );

    const joinedText = tb.words.map(w => w.text).join('');
    const fontSize = pxToPt(firstWord.fontSize, svgW, wIn);
    const isBold = firstWord.fontWeight === '700' || firstWord.fontWeight === 'bold';
    const transparency = alphaToTransparency(firstWord.fill);

    // Expand extremely small text boxes (e.g. single digits inside circles).
    // Only applies to very short text (1-2 visible chars) in boxes smaller than 2× font height.
    const fontHeightIn = fontSize / 72;
    const minW = fontHeightIn * 2;
    const visibleChars = joinedText.replace(/\s/g, '').length;
    let wasExpandedFromTiny = false;
    if (w < minW && visibleChars <= 2) {
      const center = x + w / 2;
      w = minW;
      x = center - w / 2;
      if (x < 0) x = 0;
      wasExpandedFromTiny = true;
    }
    const minH = fontHeightIn * 1.4;
    if (h < minH) {
      const center = y + h / 2;
      h = minH;
      y = center - h / 2;
    }

    // Detect horizontal alignment from box position:
    // - tiny boxes that were expanded: center (e.g. numbers in circles)
    // - centered: box center ≈ slide center AND box is narrower than 60% of slide
    // - right-aligned: box starts in rightmost 30% of slide
    // - left-aligned: everything else
    const boxCenter = x + w / 2;
    const slideCenter = wIn / 2;
    const isNarrowEnoughForCenter = w < wIn * 0.85;
    const isCentered = wasExpandedFromTiny ||
      (isNarrowEnoughForCenter && Math.abs(boxCenter - slideCenter) < wIn * 0.02);
    const isRightAligned = !isCentered && x > wIn * 0.7;

    let align: 'center' | 'left' | 'right' = 'left';
    if (isCentered && !wasExpandedFromTiny) {
      align = 'center';
      // Expand centered text boxes to prevent wrapping from font metric differences.
      const expandFactor = 1.6;
      const newW = w * expandFactor;
      x = boxCenter - newW / 2;
      if (x < 0) x = 0;
      w = newW;
      if (x + w > wIn) w = wIn - x;
    } else if (wasExpandedFromTiny) {
      align = 'center';
    } else if (isRightAligned) {
      align = 'right';
    }

    const baseOpts: Record<string, any> = {
      x, y, w, h,
      margin: 0,
      valign: 'middle',
      align,
      wrap: true,
      shrinkText: true,
    };

    if (sameStyle) {
      const opts: Record<string, any> = {
        ...baseOpts,
        fontSize,
        bold: isBold,
        color: toHex(firstWord.fill),
        fontFace: 'Inter',
      };
      if (transparency > 0) opts.transparency = transparency;
      slide.addText(joinedText, opts);
    } else {
      const runs = tb.words.map(word => ({
        text: word.text,
        options: {
          fontSize: pxToPt(word.fontSize, svgW, wIn),
          bold: word.fontWeight === '700' || word.fontWeight === 'bold',
          color: toHex(word.fill),
          fontFace: 'Inter',
          ...(alphaToTransparency(word.fill) > 0
            ? { transparency: alphaToTransparency(word.fill) }
            : {}),
        },
      }));
      slide.addText(runs as any, baseOpts);
    }
  }

  if (notes) {
    slide.addNotes(notes);
  }

  return slide;
}

// ---------------------------------------------------------------------------
// Render options
// ---------------------------------------------------------------------------

interface PptxRenderOptions {
  onProgress?: (slide: number, total: number, phase: 'render' | 'assemble') => void;
}

// ---------------------------------------------------------------------------
// Main entry point
// ---------------------------------------------------------------------------

/**
 * Render a presentation template to a .pptx file.
 *
 * Hybrid approach:
 * 1. Render each slide to SVG with embedFont: false (text preserved)
 * 2. Strip text from SVG → render to PNG (captures all visuals: gradients, shapes, etc.)
 * 3. Parse the original SVG to extract text boxes
 * 4. Build PPTX slide: PNG background + editable text overlays
 */
export async function renderPptx(
  templateName: string,
  props: TemplateProps,
  outputPath: string,
  options: PptxRenderOptions = {},
): Promise<void> {
  const { onProgress } = options;

  await ensureResvgWasm();

  const meta = await loadTemplateMeta(templateName);

  if (meta.type !== 'presentation') {
    throw new Error(
      `Template "${templateName}" is not a presentation template (type: ${meta.type || 'image'})`,
    );
  }

  if (!meta.presentation?.slides || meta.presentation.slides.length === 0) {
    throw new Error(
      `Template "${templateName}" has no slides defined in meta.presentation.slides`,
    );
  }

  const slideDefs = meta.presentation.slides as Array<{
    name: string;
    size?: { width: number; height: number };
    notes?: string;
  }>;
  const totalSlides = slideDefs.length;

  const pxWidth = meta.size?.width ?? 1920;
  const pxHeight = meta.size?.height ?? 1080;
  const widthInches = 10;
  const heightInches = (pxHeight / pxWidth) * widthInches;

  const presentationDir = path.dirname(getTemplatePath(templateName));

  const pres = new PptxGenJS();
  pres.defineLayout({ name: 'CUSTOM', width: widthInches, height: heightInches });
  pres.layout = 'CUSTOM';

  for (let i = 0; i < totalSlides; i++) {
    const slideDef = slideDefs[i];
    const slidePath = path.join(presentationDir, `${slideDef.name}.tsx`);

    if (onProgress) {
      onProgress(i + 1, totalSlides, 'render');
    }

    const mergedProps: TemplateProps = {
      ...props,
      slideIndex: i,
      slideCount: totalSlides,
    };

    // 1. Render JSX + tw() → SVG (with text preserved as <text> elements)
    const svg = await renderToSVG(slidePath, mergedProps, { embedFont: false });

    // 2. Strip text from SVG → render to PNG (all visuals minus text)
    const strippedSvg = stripTextFromSvg(svg);
    const bgPng = svgToPng(strippedSvg, pxWidth);
    const bgPngBase64 = `image/png;base64,${bgPng.toString('base64')}`;

    // 3. Parse original SVG to extract text boxes
    const parsed = parseSatoriSvg(svg);

    // 4. Build PPTX slide: PNG background + editable text overlays
    buildSlideFromSvg(pres, parsed, bgPngBase64, widthInches, heightInches, slideDef.notes);
  }

  if (onProgress) {
    onProgress(totalSlides, totalSlides, 'assemble');
  }

  await pres.writeFile({ fileName: outputPath });
}
