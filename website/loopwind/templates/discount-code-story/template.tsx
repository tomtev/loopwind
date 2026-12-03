export const meta = {
  name: 'discount-code-story',
  description: 'A 9:16 welcome-offer story ad in your brand colours: a gift box pops in with "A gift for you", then it becomes a coupon ticket whose code types itself in, a finger taps "Tap to copy" and it turns to Copied, with an expiry line. Colours come from loopwind.json: background/foreground for the canvas, primary/primary-foreground for the ticket, muted-foreground for small print',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 2000 + 4800 - 500 (transition overlap) = 6300ms
  video: { fps: 30, duration: 6.3 },
  props: {
    brand: 'string?',
    hook: 'string?',
    offer: 'string?',
    offerLine: 'string?',
    code: 'string?',
    copy: 'string?',
    copied: 'string?',
    expiry: 'string?',
  },
};

const W = 1080;
const TICKET = { w: 900, top: 560, h: 760, split: 420 };
const BUTTON = { w: 600, h: 136, top: 1376 };

export default function DiscountCodeStory({
  scenes,
  fit,
  config,
  brand = 'Northwind',
  hook = 'A gift for you',
  offer = '20%',
  offerLine = 'off your first order',
  code = 'HELLO20',
  copy = 'Tap to copy',
  copied = 'Copied',
  expiry = 'Expires in 48 hours · online only',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const size = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const btnSize = Math.min(size(copy, BUTTON.w - 140, 48, 24, 'font-bold'), size(copied, BUTTON.w - 140, 48, 24, 'font-bold'));

  const Gift = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 120 120">
      <rect x="14" y="48" width="92" height="64" rx="10" fill={c.primary} />
      <rect x="8" y="32" width="104" height="24" rx="8" fill={c.primary} />
      <rect x="53" y="32" width="14" height="80" fill={c['primary-foreground']} opacity="0.9" />
      <path d="M60 32 C48 10 26 12 30 26 C33 34 50 33 60 32 Z" fill="none" stroke={c.primary} strokeWidth="7" strokeLinejoin="round" />
      <path d="M60 32 C72 10 94 12 90 26 C87 34 70 33 60 32 Z" fill="none" stroke={c.primary} strokeWidth="7" strokeLinejoin="round" />
    </svg>
  );

  return scenes(
    [
      {
        // 1. Gift box pops in with the hook
        duration: 2000,
        render: ({ tw, split }) => (
          <div style={tw('flex flex-col w-full h-full items-center relative')}>
            <span style={{ ...tw('absolute font-bold tracking-tight text-foreground ease-out enter-fade-in/0/600'), top: 270, fontSize: size(brand, 900, 30, 18, 'font-bold tracking-tight') }}>{brand}</span>
            <div style={{ ...tw('flex ease-spring enter-bounce-in/100/800 morph-[gift]'), marginTop: 600 }}>
              <Gift size={300} />
            </div>
            <div style={{ ...tw('flex justify-center morph-[hook]'), width: 920, marginTop: 60 }}>
              <div style={{ ...tw('flex font-bold tracking-tighter text-foreground'), fontSize: size(hook, 860, 120, 48, 'font-bold tracking-tighter', 2), lineHeight: 1.05 }}>
                {split(hook, { by: 'words', preset: 'rise', start: 450, stagger: 90, align: 'center' })}
              </div>
            </div>
            <span style={{ ...tw('text-muted-foreground ease-out enter-fade-in-up/800/700'), marginTop: 28, fontSize: size(`from ${brand}`, 900, 36, 20, '') }}>from {brand}</span>
          </div>
        ),
      },
      {
        // 2. The coupon ticket: the code types in, a finger taps copy
        duration: 4800,
        render: ({ tw, split, pointer, frame }) => {
          const ms = (frame / 30) * 1000;
          const done = ms >= 2700;
          return (
            <div style={tw('flex w-full h-full relative')}>
              <div style={{ ...tw('flex absolute items-center justify-center gap-5'), top: 330, left: 0, width: W }}>
                <div style={tw('flex morph-[gift]')}>
                  <Gift size={88} />
                </div>
                <span style={{ ...tw('font-bold tracking-tighter text-foreground morph-[hook]'), fontSize: size(hook, 800, 76, 32, 'font-bold tracking-tighter'), lineHeight: 1 }}>{hook}</span>
              </div>

              {/* Ticket */}
              <div
                style={{
                  ...tw('flex flex-col absolute rounded-[48px] bg-primary ease-out enter-fade-in-up/100/800'),
                  left: (W - TICKET.w) / 2,
                  top: TICKET.top,
                  width: TICKET.w,
                  height: TICKET.h,
                  boxShadow: '0 40px 80px rgba(0,0,0,0.18)',
                }}
              >
                <div style={{ ...tw('flex flex-col items-center justify-center'), height: TICKET.split }}>
                  <span style={{ ...tw('font-bold tracking-tighter text-primary-foreground'), fontSize: size(offer, 820, 200, 80, 'font-bold tracking-tighter'), lineHeight: 1, marginTop: 8 }}>{offer}</span>
                  <span style={{ ...tw('text-primary-foreground'), fontSize: size(offerLine, 820, 48, 24, '', 2), textAlign: 'center', maxWidth: 820 }}>{offerLine}</span>
                </div>
                {/* Perforation with notches cut out in the canvas colour */}
                <div style={{ ...tw('flex w-full relative items-center'), height: 2 }}>
                  <div style={{ ...tw('flex absolute rounded-full bg-background'), width: 84, height: 84, left: -42, top: -42 }} />
                  <div style={{ ...tw('flex flex-1 mx-16'), borderTop: `4px dashed ${c['primary-foreground']}`, opacity: 0.45 }} />
                  <div style={{ ...tw('flex absolute rounded-full bg-background'), width: 84, height: 84, right: -42, top: -42 }} />
                </div>
                <div style={tw('flex flex-col flex-1 items-center justify-center')}>
                  <span style={tw('text-3xl text-primary-foreground/80')}>Your code</span>
                  <div
                    style={{
                      ...tw('flex items-center justify-center mt-5 rounded-3xl'),
                      width: 680,
                      height: 160,
                      border: `4px dashed ${c['primary-foreground']}`,
                    }}
                  >
                    <div style={{ ...tw('flex font-bold text-primary-foreground tracking-widest'), fontSize: size(code, 620, 96, 40, 'font-bold tracking-widest') }}>
                      {split(code, { by: 'chars', preset: 'typewriter', start: 700, stagger: 110 })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Copy button: turns into Copied after the tap */}
              <div
                style={{
                  ...tw(`flex absolute items-center justify-center gap-4 rounded-full ${done ? 'bg-primary' : 'bg-foreground'} ease-out enter-fade-in-up/1300/700`),
                  left: (W - BUTTON.w) / 2,
                  top: BUTTON.top,
                  width: BUTTON.w,
                  height: BUTTON.h,
                  transform: ms > 2620 && ms < 2820 ? 'scale(0.95)' : 'none',
                }}
              >
                <svg width="44" height="44" viewBox="0 0 24 24">
                  {done ? (
                    <path d="M5 12.5 L10 17.5 L19 7" stroke={c['primary-foreground']} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  ) : (
                    <g fill="none" stroke={c.background} strokeWidth="2.2" strokeLinejoin="round">
                      <rect x="8" y="8" width="12" height="12" rx="2.5" />
                      <path d="M16 8 V6 A2 2 0 0 0 14 4 H6 A2 2 0 0 0 4 6 V14 A2 2 0 0 0 6 16 H8" />
                    </g>
                  )}
                </svg>
                <span style={{ ...tw(`font-bold ${done ? 'text-primary-foreground' : 'text-background'}`), fontSize: btnSize }}>{done ? copied : copy}</span>
              </div>

              <span style={{ ...tw('absolute text-muted-foreground justify-center ease-out enter-fade-in/1600/600'), top: BUTTON.top + BUTTON.h + 44, left: 60, width: W - 120, textAlign: 'center', fontSize: size(expiry, W - 120, 30, 18, '', 2) }}>{expiry}</span>

              {pointer(
                [
                  { x: 900, y: 2000 },
                  { x: 600, y: BUTTON.top + BUTTON.h / 2 + 10, at: 2600, click: true },
                  { x: 940, y: 2040, at: 3900 },
                ],
                { type: 'touch', size: 120 }
              )}
            </div>
          );
        },
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
