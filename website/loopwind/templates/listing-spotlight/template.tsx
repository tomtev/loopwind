export const meta = {
  name: 'listing-spotlight',
  description: 'An animated property listing with a full photo, status, address, key facts and a viewing invitation.',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 24, duration: 5 },
  props: {
    photo: 'string?', brand: 'string?', status: 'string?', address: 'string?',
    facts: 'string?', headline: 'string?', action: 'string?', ink: 'string?', paper: 'string?',
  },
};

// Sample listing. Replace the photograph and all listing details together.
export default function Listing({
  image, fit, scenes, photo = 'home.jpg', brand = 'Grove Realty',
  status = 'Just listed', address = '18 Oak Lane', facts = '4 beds    /    3 baths    /    2,450 sq ft',
  headline = '$895,000', action = 'Book a viewing', ink = '#14382e', paper = '#eef2da',
}) {
  const src = image(photo);
  const size = (text, width, max) => fit(text, { width, max, min: 18, lines: 1, className: 'font-semibold tracking-tight' }).fontSize;
  return scenes([false, true].map((end) => ({
    duration: 2800,
    render: ({ tw }) => (
      <div style={{ ...tw('flex flex-col w-full h-full relative overflow-hidden'), backgroundColor: paper, color: ink }}>
        <div style={{ ...tw('flex absolute overflow-hidden morph-[frame]'), top: end ? 40 : 0, left: end ? 40 : 0, width: end ? 1000 : 1080, height: end ? 735 : 920, borderRadius: end ? 28 : 0 }}>
          <img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <div style={{ ...tw('flex absolute rounded-full font-semibold tracking-tight morph-[tag]'), top: end ? 77 : 52, left: end ? 77 : 52, fontSize: size(status, 800, 36), padding: '17px 32px', backgroundColor: paper, color: ink }}>{status}</div>
        <div style={{ ...tw('flex flex-col absolute morph-[details]'), left: 60, top: end ? 834 : 970, width: 960 }}>
          <span style={{ ...tw('font-semibold tracking-tight'), fontSize: size(address, 954, 90), lineHeight: 1.1 }}>{address}</span>
          <span style={{ ...tw('mt-5'), fontSize: size(facts, 945, 39) }}>{facts}</span>
          <div style={{ ...tw('flex items-center justify-between mt-10 pt-8'), borderTop: '2px solid '+ink }}>
            <span style={{ ...tw('font-semibold tracking-tight'), fontSize: size(headline, 570, 62) }}>{headline}</span>
            <span style={{ ...tw('font-semibold tracking-tight'), fontSize: size(brand, 350, 36) }}>{brand}</span>
          </div>
        </div>
        {end && <div style={{ ...tw('absolute flex justify-center items-center rounded-full font-semibold tracking-tight ease-out enter-fade-in/400/300'), top: 1190, left: 60, height: 105, width: 960, fontSize: size(action, 850, 42), backgroundColor: ink, color: paper }}>{action}</div>}
      </div>
    ),
  })), { transition: 'fade', transitionDuration: 600, loop: false });
}
