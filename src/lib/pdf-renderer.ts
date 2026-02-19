import { PDFDocument } from 'pdf-lib';
import fs from 'fs/promises';
import { renderToPNG } from './renderer.js';
import { loadTemplateMeta } from './utils.js';
import type { TemplateProps } from '../types/template.js';

/**
 * Render a template to a PDF file.
 *
 * Renders the template to PNG via the existing pipeline,
 * then embeds the PNG into a single-page PDF sized to match
 * the template dimensions.
 */
export async function renderPdf(
  templateName: string,
  props: TemplateProps,
  outputPath: string,
): Promise<void> {
  const meta = await loadTemplateMeta(templateName);
  const width = meta.size?.width ?? 1920;
  const height = meta.size?.height ?? 1080;

  // Render template to PNG buffer
  const pngBuffer = await renderToPNG(templateName, props);

  // Create PDF with page sized to template dimensions (72 DPI points)
  const pdf = await PDFDocument.create();
  const pngImage = await pdf.embedPng(pngBuffer);
  const page = pdf.addPage([width, height]);
  page.drawImage(pngImage, { x: 0, y: 0, width, height });

  const pdfBytes = await pdf.save();
  await fs.writeFile(outputPath, pdfBytes);
}
