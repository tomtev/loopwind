export const meta = {
  name: 'ugc-chat-review',
  description: 'A 9:16 word-of-mouth ad told as a DM chat in your brand colours: a friend raves about the product in bubbles that pop in after typing dots, shares the product card, drops a discount code, then the chat gives way to a brand end card with Shop now. Uses background, foreground, card, border, muted and primary from loopwind.json',
  type: 'video',
  size: { width: 1080, height: 1920 },
  // 6400 + 2600 - 500 (transition overlap) = 8500ms
  video: { fps: 30, duration: 8.5 },
  props: {
    brand: 'string?',
    friend: 'string?',
    messages: { type: 'list', label: 'Messages', optional: true, min: 2, max: 5, item: { text: { type: 'text' }, from: { type: 'select', options: ['friend', 'me'] } } },
    product: '{name: string, price: string, rating: string, photo: string}?',
    headline: 'string?',
    cta: 'string?',
  },
};

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{3}([0-9a-f]{3})?$/i.test(h)) return 1;
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';
const TYPING = 500; // typing dots shown before each friend message

export default function UgcChatReview({
  scenes,
  fit,
  image,
  config,
  brand = 'Northwind',
  friend = 'Jess',
  // The product card is shared after the second message
  messages = [
    { text: 'ok you NEED this dock', from: 'friend' },
    { text: 'charges my phone, headphones and laptop at once. and it looks SO cute', from: 'friend' },
    { text: 'omg it is so pretty. link??', from: 'me' },
    { text: 'use JESS15 for 15% off', from: 'friend' },
  ],
  product = { name: 'Daisy Docking Station', price: '$79', rating: '4.9 · 2,800 reviews', photo: 'dock.jpg' },
  headline = 'Your desk, but happier.',
  cta = 'Shop now',
}) {
  const c = config.colors;
  // Text from props is sized with fit(), so longer languages shrink instead of overflowing
  const fs = (text, width, max, min, className, lines = 1) => fit(text, { width, lines, max, min, className }).fontSize;
  const photo = image(product.photo || 'dock.jpg');
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';

  // Timeline: each item appears at `at` ms; friend messages show typing dots first
  const items = [];
  let t = 300;
  messages.forEach((m, i) => {
    const typing = m.from !== 'me';
    if (typing) t += TYPING;
    items.push({ kind: 'msg', ...m, at: t, typing });
    t += 700;
    if (i === 1) {
      items.push({ kind: 'card', at: t, typing: false });
      t += 900;
    }
  });

  return scenes(
    [
      {
        // 1. The chat
        duration: 6400,
        render: ({ tw, frame }) => {
          const ms = (frame / 30) * 1000;
          return (
            <div style={tw('flex flex-col w-full h-full relative')}>
              {/* Chat header */}
              <div style={tw('flex items-center gap-6 px-16 pt-[250px] pb-10')}>
                <svg width="40" height="40" viewBox="0 0 24 24">
                  <path d="M15 5 L8 12 L15 19" stroke={c.foreground} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div style={tw('flex w-28 h-28 rounded-full bg-muted items-center justify-center')}>
                  <span style={tw('text-5xl font-bold text-muted-foreground')}>{friend[0]}</span>
                </div>
                <div style={tw('flex flex-col')}>
                  <span style={{ ...tw('font-bold text-foreground'), fontSize: fs(friend, 700, 48, 28, 'font-bold') }}>{friend}</span>
                  <span style={tw('text-3xl text-muted-foreground mt-1')}>Active now</span>
                </div>
              </div>
              <div style={{ ...tw('flex w-full'), height: 2, background: c.border }} />
              {/* Messages */}
              <div style={tw('flex flex-col w-full px-14 pt-10 gap-6')}>
                {items.map((it, i) => {
                  if (ms < it.at - (it.typing ? TYPING : 0)) return null;
                  const mine = it.from === 'me';
                  const typingNow = it.typing && ms < it.at;
                  if (typingNow) {
                    const dot = (k) => 0.35 + 0.65 * Math.max(0, Math.sin((ms / 1000) * 9 - k * 0.9));
                    return (
                      <div key={i} style={tw(`flex self-start px-10 py-9 rounded-[48px] bg-muted gap-4 ease-out enter-fade-in-up/${it.at - TYPING}/300`)}>
                        {[0, 1, 2].map((k) => (
                          <div key={k} style={{ ...tw('flex w-5 h-5 rounded-full bg-muted-foreground'), opacity: dot(k) }} />
                        ))}
                      </div>
                    );
                  }
                  if (it.kind === 'card') {
                    return (
                      <div
                        key={i}
                        style={{
                          ...tw(`flex flex-col self-start rounded-[40px] bg-card border border-border overflow-hidden ease-out enter-fade-in-up/${it.at}/600`),
                          width: 660,
                        }}
                      >
                        <img src={photo} style={{ width: 660, height: 320, objectFit: 'cover' }} />
                        <div style={tw('flex flex-col px-8 py-6')}>
                          <span style={{ ...tw('font-bold text-card-foreground'), fontSize: fs(product.name, 560, 36, 24, 'font-bold') }}>{product.name}</span>
                          <div style={tw('flex items-center gap-3 mt-2')}>
                            <svg width="32" height="32" viewBox="0 0 24 24">
                              <path d={STAR} fill={c[hl]} />
                            </svg>
                            <span style={{ ...tw('text-muted-foreground'), fontSize: fs(product.rating, 380, 30, 18, '') }}>{product.rating}</span>
                            <span style={tw('text-3xl font-bold text-card-foreground')}>· {product.price}</span>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={i}
                      style={{
                        ...tw(
                          `flex px-11 py-7 rounded-[48px] ${mine ? `self-end bg-${hl}` : 'self-start bg-muted'} ease-spring enter-fade-in/${it.at}/250 enter-scale-in/${it.at}/450`
                        ),
                        maxWidth: 860,
                      }}
                    >
                      <span style={{ ...tw(`leading-snug ${mine ? `text-${hlFg}` : 'text-foreground'}`), fontSize: fs(it.text, 772, 48, 32, 'leading-snug', 3) }}>{it.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        },
      },
      {
        // 2. Brand end card
        duration: 2600,
        render: ({ tw }) => (
          <div style={tw('flex flex-col w-full h-full items-center pt-[300px] px-16')}>
            <span style={{ ...tw('font-bold tracking-tight text-foreground ease-out enter-fade-in/0/600'), fontSize: fs(brand, 900, 36, 20, 'font-bold tracking-tight') }}>{brand}</span>
            <div
              style={{
                ...tw('flex mt-12 rounded-[56px] overflow-hidden bg-card ease-out enter-fade-in-up/100/800'),
                width: 660,
                height: 720,
                boxShadow: '0 30px 80px rgba(0,0,0,0.12)',
              }}
            >
              <img src={photo} style={{ width: 720, height: 720, objectFit: 'cover' }} />
            </div>
            <span style={{ ...tw('font-bold tracking-tight text-foreground text-center mt-14 ease-out enter-fade-in-up/300/700'), fontSize: fs(headline, 940, 72, 40, 'font-bold tracking-tight', 2), maxWidth: 940 }}>{headline}</span>
            <span style={{ ...tw('text-muted-foreground mt-5 ease-out enter-fade-in-up/400/700'), fontSize: fs(`${product.name} · ${product.price}`, 920, 36, 22, '') }}>{product.name} · {product.price}</span>
            <div style={tw(`flex items-center gap-4 mt-12 px-16 py-7 rounded-full bg-${hl} ease-spring enter-zoom-in/650/700`)}>
              <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: fs(cta, 700, 48, 24, 'font-bold') }}>{cta}</span>
              <svg width="44" height="44" viewBox="0 0 24 24">
                <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[hlFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        ),
      },
    ],
    { background: 'bg-background', transition: 'fade', transitionDuration: 500, loop: true }
  );
}
