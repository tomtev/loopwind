export const meta = {
  name: 'tiktok-shopping-list-checklist',
  description: 'A 9:16 checklist ad: a shopping list sits under its title, and one at a time each product pops up large above it as its box ticks, its name gets struck through and the running total climbs, ending on the final total and a button.',
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 6 },
  props: {
    brand: 'string?',
    title: 'string?',
    items: { type: 'list', label: 'Items', optional: true, min: 2, max: 5, item: { name: 'string', price: { type: 'number' }, image: 'string' } },
    currency: 'string?',
    totalLabel: 'string?',
    cta: 'string?',
  },
};

const FRAMES = 180;
const X = 72;
const SAFE_W = 848;
const CX = X + SAFE_W / 2;
const ROW = 84;
const STEP = 28;
const FIRST = 26;

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 2.4);
const spring = (t) => {
  t = Math.max(0, t);
  return 1 - Math.exp(-t * 6) * Math.cos(t * 11);
};

export default function TiktokShoppingListChecklist({
  tw,
  fit,
  image,
  config,
  frame,
  brand = 'Tiny Burrow',
  title = "Max's birthday wishlist",
  items = [
    { name: 'Wooden railway set', price: 42, image: 'train.jpg' },
    { name: 'Magnet building tiles', price: 49, image: 'tiles.jpg' },
    { name: 'Planet floor puzzle', price: 26, image: 'puzzle.jpg' },
    { name: 'Rainbow stacking arch', price: 30, image: 'rainbow.jpg' },
  ],
  currency = '$',
  totalLabel = 'All sorted for',
  cta = 'Get the whole list',
}) {
  const c = config.colors;
  const f = frame % FRAMES;
  const list = items.slice(0, 5);
  const n = list.length;
  const shots = list.map((it) => image(it.image));
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.25 ? 'primary' : 'card-foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'card';
  const btn = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const btnFg = btn === 'primary' ? 'primary-foreground' : 'background';
  const money = (v) => currency + Math.round(v);
  const out = easeIn((f - (FRAMES - 14)) / 14);
  const titleIn = easeOut(f / 12);
  const cardIn = easeOut((f - 6) / 14);
  const at = (k) => FIRST + k * STEP;
  const ticked = (k) => clamp((f - at(k) - 10) / 6);
  const total = list.reduce((s, it, k) => s + Number(it.price || 0) * easeOut(ticked(k)), 0);
  const DONE = at(n - 1) + 24;
  const rise = (d) => easeOut((f - DONE - d) / 12);

  // Product stage: the current item pops up, the previous one drops away
  const cur = Math.max(-1, Math.min(n - 1, Math.floor((f - FIRST) / STEP)));
  const listTop = 1000 - (n - 4) * ROW * 0.5;
  const stageH = listTop - 60 - 380;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ ...tw('flex absolute w-full h-full'), opacity: 1 - out }}>
        <span style={{ ...tw('absolute font-bold tracking-tight text-foreground'), left: X, top: 230, ...fit(brand, { width: 500, lines: 1, max: 36, min: 22, className: 'font-bold tracking-tight' }) }}>{brand}</span>
        <div style={{ ...tw('flex absolute'), left: X, top: 280, width: SAFE_W, opacity: titleIn, transform: `translateY(${(1 - titleIn) * 30}px)` }}>
          <span style={fit(title, { width: SAFE_W, lines: 1, max: 80, min: 40, className: 'font-bold tracking-tighter leading-none text-foreground' })}>{title}</span>
        </div>

        {/* Product stage */}
        {list.map((it, k) => {
          const pop = spring((f - at(k)) / 22);
          const leave = k < cur ? easeIn((f - at(k + 1)) / 8) : 0;
          if (f < at(k) || leave >= 1) return null;
          const size = Math.min(stageH, 560);
          return (
            <div
              key={k}
              style={{
                ...tw('flex absolute rounded-[48px] overflow-hidden'),
                left: CX - size / 2,
                top: 400 + (stageH - size) / 2,
                width: size,
                height: size,
                transform: `translateY(${leave * -120}px) scale(${0.4 + 0.6 * pop - leave * 0.2}) rotate(${(1 - Math.min(1, pop)) * (k % 2 ? 10 : -10)}deg)`,
                opacity: 1 - leave,
                boxShadow: '0 30px 70px rgba(0,0,0,0.18)',
              }}
            >
              <img src={shots[k]} style={{ width: size, height: size * 1.25, objectFit: 'cover', marginTop: -size * 0.125 }} />
            </div>
          );
        })}

        {/* The list */}
        <div style={{ ...tw('flex flex-col absolute rounded-[40px] bg-card px-10 py-6'), left: X, top: listTop, width: SAFE_W, opacity: cardIn, transform: `translateY(${(1 - cardIn) * 60}px)`, boxShadow: '0 20px 50px rgba(0,0,0,0.08)' }}>
          {list.map((it, k) => {
            const tk = ticked(k);
            const strike = easeOut((f - at(k) - 14) / 8);
            const active = k === cur && tk < 1;
            return (
              <div key={k} style={{ ...tw(`flex items-center ${k < n - 1 ? 'border-b border-border' : ''}`), height: ROW }}>
                <div style={{ ...tw(`flex items-center justify-center rounded-xl ${tk > 0 ? `bg-${hl}` : ''}`), width: 48, height: 48, border: tk > 0 ? 'none' : `3px solid ${c['muted-foreground']}`, transform: `scale(${1 + Math.sin(tk * Math.PI) * 0.25})`, flexShrink: 0 }}>
                  <svg width="30" height="30" viewBox="0 0 24 24">
                    <path d="M5 12.5 L10 17.5 L19 7" stroke={c[hlFg]} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="22" strokeDashoffset={22 * (1 - tk)} />
                  </svg>
                </div>
                <div style={{ ...tw('flex relative ml-6'), width: SAFE_W - 80 - 48 - 24 - 140 }}>
                  <span style={{ ...fit(it.name, { width: SAFE_W - 80 - 48 - 24 - 140, lines: 1, max: 40, min: 24, className: `${active ? 'font-bold' : ''} text-card-foreground` }), opacity: strike > 0.5 ? 0.55 : 1 }}>{it.name}</span>
                  <div style={{ ...tw('flex absolute bg-card-foreground'), left: 0, top: '50%', height: 3, width: `${strike * 100}%`, opacity: 0.7 }} />
                </div>
                <span style={tw(`text-[36px] font-bold ml-auto ${tk > 0 ? `text-${hl}` : 'text-muted-foreground'}`)}>{money(Number(it.price))}</span>
              </div>
            );
          })}
        </div>

        {/* Total and CTA */}
        <div style={{ ...tw('flex items-center justify-between absolute'), left: X, top: listTop + n * ROW + 90, width: SAFE_W, opacity: cardIn }}>
          <div style={tw('flex flex-col')}>
            <span style={fit(totalLabel, { width: 400, lines: 1, max: 32, min: 20, className: 'text-muted-foreground' })}>{totalLabel}</span>
            <span style={tw('text-[72px] font-bold tracking-tighter leading-none text-foreground')}>{money(total)}</span>
          </div>
          <div style={{ ...tw(`flex items-center gap-3 px-10 py-6 rounded-full bg-${btn}`), opacity: rise(0), transform: `translateY(${(1 - rise(0)) * 30}px) scale(${0.9 + 0.1 * rise(0)})` }}>
            <span style={fit(cta, { width: 340, lines: 1, max: 36, min: 22, className: `font-bold text-${btnFg}` })}>{cta}</span>
            <svg width="30" height="30" viewBox="0 0 24 24">
              <path d="M5 12 H18 M13 6 L19 12 L13 18" stroke={c[btnFg]} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
