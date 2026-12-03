export const meta = {
  name: 'thank-you-video',
  description: 'A personal thank-you video: "Thank you," then the customer\'s name writes in letter by letter, the product turns in beside a short note that appears word by word, and it ends on the founder\'s signed sign-off. Colours come from loopwind.json: background, foreground, primary, card, muted-foreground and border',
  type: 'video',
  size: { width: 1080, height: 1080 },
  // 2600 + 3200 + 2600 - 2 x 500 (transition overlaps) = 7400ms
  video: { fps: 30, duration: 7.4 },
  props: {
    name: 'string?',
    brand: 'string?',
    order: 'string?',
    photo: 'string?',
    note: { type: 'text', optional: true },
    signedBy: 'string?',
    role: 'string?',
  },
};

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

export default function ThankYouVideo({
  scenes,
  image,
  fit,
  config,
  name = 'Sofia',
  brand = 'Lumen Skin',
  order = 'Order #10482',
  photo = 'serum.jpg',
  note = 'Your serum was packed by hand this morning. We hope it becomes your favourite part of the day.',
  signedBy = 'Maya',
  role = 'Founder',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const src = image(photo);

  const Top = ({ tw }) => (
    <div style={tw('flex items-center justify-between absolute left-20 right-20 top-20')}>
      <span style={{ ...tw('font-bold tracking-tight text-foreground'), fontSize: fs(brand, 500, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
      <span style={{ ...tw('text-muted-foreground'), fontSize: fs(order, 400, 24, 16, '') }}>{order}</span>
    </div>
  );

  return scenes(
    [
      {
        // 1. Thank you, {name}
        duration: 2600,
        render: ({ tw, split }) => (
          <div style={tw('flex flex-col w-full h-full relative')}>
            <div style={tw('flex absolute inset-0 enter-fade-in/0/600')}>
              <Top tw={tw} />
            </div>
            <div style={{ ...tw('flex flex-col absolute left-20'), top: 330, width: 920 }}>
              <span style={{ ...tw('font-bold tracking-tight text-foreground enter-fade-in-up/100/800'), fontSize: 110, lineHeight: 1 }}>Thank you,</span>
              <div style={{ ...tw('flex mt-3'), width: 920, height: 220 }}>
                <div style={{ ...fit(`${name}.`, { width: 920, lines: 1, max: 210, min: 90, className: `font-bold tracking-tighter text-${hl} leading-none` }), display: 'flex' }}>
                  {split(`${name}.`, { by: 'chars', preset: 'typewriter', start: 600, stagger: 90 })}
                </div>
              </div>
            </div>
          </div>
        ),
      },
      {
        // 2. The product turns in beside the note
        duration: 3200,
        render: ({ tw, split }) => (
          <div style={tw('flex w-full h-full relative')}>
            <Top tw={tw} />
            <div
              style={{
                ...tw('flex absolute rounded-[40px] overflow-hidden bg-card ease-out enter-rotate-in/0/900'),
                left: 80,
                top: 220,
                width: 440,
                height: 660,
                transform: 'rotate(-3deg)',
                boxShadow: '0 30px 60px rgba(0,0,0,0.14)',
              }}
            >
              <img src={src} style={{ width: 440, height: 660, objectFit: 'cover' }} />
            </div>
            <div style={{ ...tw('flex flex-col absolute'), left: 580, top: 300, width: 420 }}>
              <div style={tw('flex enter-fade-in/200/600')}>
                <span style={{ ...tw(`font-bold text-${hl}`), fontSize: fs(`Dear ${name},`, 420, 48, 28, 'font-bold') }}>Dear {name},</span>
              </div>
              <div style={{ ...tw('flex flex-wrap mt-8 text-foreground'), width: 420, fontSize: fit(note, { width: 420, height: 1000, lines: 16, max: 44, min: 26, className: 'leading-[1.3]' }).fontSize, lineHeight: 1.3 }}>
                {split(note, { by: 'words', preset: 'fade-up', start: 500, stagger: 70 })}
              </div>
            </div>
          </div>
        ),
      },
      {
        // 3. Sign-off
        duration: 2600,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full relative')}>
            <Top tw={tw} />
            <div style={{ ...tw('flex flex-col absolute left-20'), top: 360, width: 920 }}>
              <span style={tw('text-5xl text-muted-foreground enter-fade-in-up/0/700')}>With love,</span>
              <span style={{ ...tw('font-bold text-foreground mt-4 enter-fade-in-up/250/900'), fontSize: fs(signedBy, 920, 170, 80, 'font-bold italic'), lineHeight: 1, fontStyle: 'italic', letterSpacing: -4 }}>{signedBy}</span>
              <div style={{ ...tw('flex mt-10 enter-fade-in/700/700'), width: 920, height: 2 }}>
                <div style={tw('flex w-full h-full bg-border')} />
              </div>
              <span style={{ ...tw('text-muted-foreground mt-6 enter-fade-in/850/700'), fontSize: fs(`${role}, ${brand}`, 920, 30, 18, '') }}>{role}, {brand}</span>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
