import logos from '../data/agent-logos.json';

// One 24px cell per logo. The button repeats this strip as a mask.
export function GET() {
  const icons = logos.map(({ svg }, index) =>
    svg.replace('<svg ', `<svg x="${index * 24 + 4}" y="4" width="16" height="16" `)
  );
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${icons.length * 24}" height="24">${icons.join('')}</svg>`,
    { headers: { 'Content-Type': 'image/svg+xml' } }
  );
}
