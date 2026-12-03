export const meta = {
  name: 'thank-you-card',
  description: 'A personal post-purchase thank-you video: "Thank you," rises in word by word and the customer\'s name letter by letter, the order card pops in, a divider draws across, the founder\'s note fades in word by word and the signature writes itself on, then the reorder code bar slides up and types its code. Holds, then fades out so the loop restarts. Colours come from loopwind.json: background, foreground, primary, card, muted-foreground and border',
  type: 'video',
  size: { width: 1080, height: 1350 },
  // everything has arrived by ~4.2s, holds, then fades out from 6.4s
  video: { fps: 30, duration: 7 },
  props: {
    greeting: 'string?',
    name: 'string?',
    orderLabel: 'string?',
    offerTitle: 'string?',
    brand: 'string?',
    order: 'string?',
    product: 'string?',
    arrives: 'string?',
    photo: 'string?',
    note: { type: 'text', optional: true },
    signedBy: 'string?',
    role: 'string?',
    code: 'string?',
    offer: 'string?',
  },
};

// Perceived brightness 0-1 of a hex colour (non-hex colours count as light)
function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function ThankYouCard({
  tw,
  fit,
  image,
  config,
  split,
  frame,
  greeting = 'Thank you,',
  name = 'Sofia',
  orderLabel = 'Your order',
  offerTitle = 'A little thank you',
  brand = 'Lumen Skin',
  order = 'Order #10482',
  product = 'Glow Renewal Serum',
  arrives = 'Packed by hand · arrives Thursday',
  photo = 'serum.jpg',
  note = "We're a small team, and every order still makes our day. I hope the serum becomes part of your mornings. If anything isn't right, just reply and I'll sort it out myself.",
  signedBy = 'Maya',
  role = 'Founder',
  code = 'SOFIA15',
  offer = '15% off your next order',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  // The name is set in primary when it stands out on the background, otherwise in foreground
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const src = image(photo);
  const ms = (frame / 30) * 1000;
  const easeOut = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
  // Lines drawn with split() are measured a little narrower than their box: split() puts a fixed
  // 0.25em gap between words, which runs a few px wider than the measured text
  // The name is the big line; the greeting is its lead-in, never bigger than ~65% of it
  const nameSize = fs(`${name}.`, 880, 150, 64, 'font-bold tracking-tighter');
  const greetSize = Math.min(fs(greeting, 870, 96, 44, 'font-bold tracking-tight'), Math.max(44, Math.round(nameSize * 0.65)));
  const signSize = fs(signedBy, 360, 64, 36, 'font-bold');
  const noteStyle = fit(note, { width: 920, height: 230, lines: 5, max: 38, min: 26, className: 'text-foreground leading-snug' });

  return (
    <div style={tw('flex w-full h-full bg-background')}>
    <div style={tw('flex flex-col w-full h-full px-20 pt-20 pb-16 exit-fade-out/6400/500')}>
      <div style={tw('flex items-center justify-between ease-out enter-fade-in/0/600')}>
        <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 500, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
        <span style={{ ...tw('text-muted-foreground'), fontSize: fs(order, 380, 24, 16, '') }}>{order}</span>
      </div>

      <div style={{ ...tw('flex font-bold tracking-tight text-foreground mt-20'), width: 920, fontSize: greetSize, lineHeight: 1, whiteSpace: 'nowrap' }}>
        {split(greeting, { by: 'words', preset: 'rise', start: 250, stagger: 90 })}
      </div>
      <div style={{ ...tw(`flex mt-2 font-bold tracking-tighter text-${hl} leading-none`), width: 920, height: 150, alignItems: 'center', fontSize: nameSize, whiteSpace: 'nowrap' }}>
        {split(`${name}.`, { by: 'chars', preset: 'rise', start: 550, stagger: 45, ease: 'spring' })}
      </div>

      <div style={tw('flex items-center mt-14 gap-8')}>
        <div style={{ ...tw('flex rounded-2xl overflow-hidden bg-card ease-spring enter-zoom-in/1000/700'), width: 168, height: 168 }}>
          <img src={src} style={{ width: 168, height: 168, objectFit: 'cover' }} />
        </div>
        <div style={tw('flex flex-col ease-out enter-fade-in-left/1150/700')}>
          <span style={{ ...tw('text-muted-foreground'), fontSize: fs(orderLabel, 640, 24, 16, '') }}>{orderLabel}</span>
          <div style={{ ...tw('flex mt-2'), width: 640 }}>
            <span style={fit(product, { width: 640, lines: 1, max: 44, min: 28, className: 'font-bold text-foreground' })}>{product}</span>
          </div>
          <span style={{ ...tw('text-muted-foreground mt-2'), fontSize: fs(arrives, 640, 24, 16, '') }}>{arrives}</span>
        </div>
      </div>

      <div style={{ ...tw('flex mt-14'), width: 920, height: 2 }}>
        <div style={{ ...tw('flex h-full bg-border'), width: 920 * easeOut((ms - 1500) / 800) }} />
      </div>

      <div style={{ ...tw('flex mt-12'), width: 920, height: 230 }}>
        <div style={{ ...noteStyle, display: 'flex', flexWrap: 'wrap' }}>
          {split(note, { by: 'words', preset: 'blur', start: 1800, stagger: 22, duration: 600 })}
        </div>
      </div>
      <div style={tw('flex items-end gap-5 mt-8')}>
        {/* The signature writes itself on: a clip that opens left to right */}
        <div style={{ display: 'flex', overflow: 'hidden', maxWidth: 380 * easeOut((ms - 2900) / 900), flexShrink: 0 }}>
          <span style={{ ...tw('font-bold text-foreground'), fontSize: signSize, lineHeight: 1.1, fontStyle: 'italic', letterSpacing: -1, whiteSpace: 'nowrap', paddingRight: 8 }}>{signedBy}</span>
        </div>
        <span style={{ ...tw('text-muted-foreground mb-2 ease-out enter-fade-in/3300/600'), fontSize: fs(`${role}, ${brand}`, 480, 24, 16, '') }}>{role}, {brand}</span>
      </div>

      <div style={tw('flex flex-1')} />
      <div style={tw('flex items-center justify-between px-10 py-8 rounded-3xl bg-foreground ease-out enter-fade-in-up/3500/800')}>
        <div style={tw('flex flex-col')}>
          <span style={{ ...tw('font-bold text-background'), fontSize: fs(offerTitle, 470, 24, 16, 'font-bold') }}>{offerTitle}</span>
          <span style={{ ...tw('text-background/70 mt-1'), fontSize: fs(offer, 470, 24, 16, '') }}>{offer}</span>
        </div>
        <span style={{ ...tw('flex font-bold text-background tracking-widest'), fontSize: fs(code, 340, 52, 26, 'font-bold tracking-widest') }}>
          {split(code, { by: 'chars', preset: 'typewriter', start: 3900, stagger: 60 })}
        </span>
      </div>
    </div>
    </div>
  );
}
