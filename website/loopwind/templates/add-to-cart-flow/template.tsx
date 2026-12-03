export const meta = {
  name: 'add-to-cart-flow',
  description: "A 9:16 checkout demo inside a phone product page: a finger picks a size and taps Add to bag, the photo arcs into the bag icon, which wobbles as its badge pops to 1, the bag drawer slides up, Pay now is tapped and a check mark draws next to \"Order confirmed\".",
  type: 'video',
  size: { width: 1080, height: 1920 },
  video: { fps: 30, duration: 9.6 },
  props: {
    headline: 'string?',
    brand: 'string?',
    name: 'string?',
    price: 'string?',
    sizes: 'string[]?',
    pick: 'number?',
    note: 'string?',
    add: 'string?',
    cartTitle: 'string?',
    checkout: 'string?',
    done: 'string?',
    doneNote: 'string?',
    photo: 'string?',
  },
};

const W = 1080;
const PX = 180;
const PY = 420;
const PW = 720;
const PH = 1180;
const IMG = { x: 40, y: 130, w: 640, h: 560 };
const CART = { x: 610, y: 40, s: 70 };
const SIZE_Y = 820;
const SIZE_H = 96;
const ADD = { x: 40, y: 960, w: 640, h: 116 };
const DRAWER_H = 560;

const T = {
  tapSize: 1800,
  tapAdd: 2900,
  flyEnd: 3700,
  drawer: 4300,
  tapCheckout: 5700,
  done: 6000,
  out: 8800,
};

function brightness(color) {
  const h = String(color || '').replace('#', '');
  if (!/^[0-9a-f]{6}/i.test(h)) return 1;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  return 0.299 * r + 0.587 * g + 0.114 * b;
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeInOut = (t) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const back = (t) => {
  const x = clamp(t);
  const c1 = 2.2;
  return 1 + (c1 + 1) * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
// A short press: 1 → 0.95 → 1
const press = (ms, at) => {
  const t = (ms - at) / 260;
  return t < 0 || t > 1 ? 1 : 1 - 0.05 * Math.sin(t * Math.PI);
};

export default function AddToCartFlow({
  tw,
  fit,
  image,
  config,
  frame,
  pointer,
  headline = 'Two taps and it ships.',
  brand = 'Fieldhouse',
  name = 'Soft Twill Bucket Hat',
  price = '$36',
  sizes = ['S', 'M', 'L', 'XL'],
  pick = 1,
  note = 'Free returns · Ships next day',
  add = 'Add to bag',
  cartTitle = 'Your bag',
  checkout = 'Pay now',
  done = 'Order confirmed.',
  doneNote = 'Lands on Friday',
  photo = 'bucket-hat.jpg',
}) {
  const c = config.colors;
  const ms = (frame / 30) * 1000;
  const src = image(photo);
  const hl = Math.abs(brightness(c.primary) - brightness(c.background)) > 0.25 ? 'primary' : 'foreground';
  const hlFg = hl === 'primary' ? 'primary-foreground' : 'background';
  const list = sizes.slice(0, 5);
  const sel = Math.max(0, Math.min(list.length - 1, pick));
  const out = 1 - easeOut((ms - T.out) / 600);
  const intro = easeOut((ms - 100) / 800);
  const head = easeOut((ms - 300) / 700);

  // Size buttons
  const gap = 16;
  const sw = (IMG.w - gap * (list.length - 1)) / list.length;
  const sizeX = (i) => IMG.x + i * (sw + gap);

  // The photo's flight into the cart
  const fly = easeInOut((ms - T.tapAdd - 80) / (T.flyEnd - T.tapAdd - 80));
  const flying = ms > T.tapAdd + 80 && ms < T.flyEnd + 60;
  const sx = IMG.x + IMG.w / 2;
  const sy = IMG.y + IMG.h / 2;
  const ex = CART.x + CART.s / 2;
  const ey = CART.y + CART.s / 2;
  const fx = sx + (ex - sx) * fly;
  const fy = sy + (ey - sy) * fly - Math.sin(fly * Math.PI) * 220;
  const fs = 1 - 0.92 * fly;

  // Cart reaction
  const hit = ms - T.flyEnd;
  const jiggle = hit > 0 && hit < 700 ? Math.sin(hit / 45) * 14 * Math.exp(-hit / 200) : 0;
  const badge = back(hit / 380);
  const count = hit > 0 ? 1 : 0;

  // Drawer and order
  const drawer = easeOut((ms - T.drawer) / 650);
  const doneT = clamp((ms - T.done) / 400);
  const check = easeOut((ms - T.done - 150) / 700);
  const added = ms > T.tapAdd + 100;

  const pointerEl = pointer
    ? pointer(
        [
          { x: 560, y: 1180, at: 900 },
          { x: sizeX(sel) + sw / 2, y: SIZE_Y + SIZE_H / 2 + 6, at: T.tapSize, click: true },
          { x: ADD.x + ADD.w / 2 + 40, y: ADD.y + ADD.h / 2 + 6, at: T.tapAdd, click: true },
          { x: 520, y: 1000, at: 4700 },
          { x: PW / 2 + 40, y: PH - 110, at: T.tapCheckout, click: true },
          { x: PW / 2 + 140, y: PH - 40, at: 6600 },
        ],
        { type: 'touch', size: 64, color: c.foreground, outline: c.background, fade: true }
      )
    : null;

  return (
    <div style={tw('flex w-full h-full bg-background relative overflow-hidden')}>
      <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: 1920, opacity: out }}>
        <div style={{ ...tw('flex absolute justify-center'), left: 70, top: 250, width: 940, opacity: head, transform: `translateY(${(1 - head) * 20}px)` }}>
          <span style={fit(headline, { width: 940, lines: 1, max: 84, min: 44, className: 'font-bold tracking-tighter text-foreground' })}>{headline}</span>
        </div>

        {/* The phone */}
        <div
          style={{
            ...tw('flex absolute rounded-[72px] overflow-hidden bg-card'),
            left: PX,
            top: PY + (1 - intro) * 120,
            width: PW,
            height: PH,
            opacity: clamp((ms - 50) / 400),
            boxShadow: '0 50px 100px rgba(0,0,0,0.20)',
          }}
        >
          {/* Top bar */}
          <div style={{ ...tw('flex absolute items-center'), left: 40, top: CART.y, height: CART.s, width: 500 }}>
            <span style={fit(brand, { width: 460, lines: 1, max: 34, min: 20, className: 'font-bold tracking-tight text-card-foreground' })}>{brand}</span>
          </div>
          <div style={{ ...tw('flex absolute items-center justify-center'), left: CART.x, top: CART.y, width: CART.s, height: CART.s, transform: `rotate(${jiggle}deg) scale(${1 + 0.12 * Math.max(0, Math.sin(clamp(hit / 300) * Math.PI))})` }}>
            <svg width="46" height="46" viewBox="0 0 24 24">
              <path d="M5 8 H19 L18 20 C18 20.6 17.6 21 17 21 H7 C6.4 21 6 20.6 6 20 Z" stroke={c['card-foreground'] || c.foreground} strokeWidth="1.9" fill="none" strokeLinejoin="round" />
              <path d="M9 10 V7 C9 5.3 10.3 4 12 4 C13.7 4 15 5.3 15 7 V10" stroke={c['card-foreground'] || c.foreground} strokeWidth="1.9" fill="none" strokeLinecap="round" />
            </svg>
            {count > 0 && (
              <div style={{ ...tw(`flex absolute items-center justify-center rounded-full bg-${hl}`), right: -4, top: -2, width: 34, height: 34, transform: `scale(${badge})` }}>
                <span style={{ ...tw(`font-bold text-${hlFg}`), fontSize: 20 }}>{count}</span>
              </div>
            )}
          </div>

          {/* Product */}
          <div style={{ ...tw('flex absolute rounded-[36px] overflow-hidden'), left: IMG.x, top: IMG.y, width: IMG.w, height: IMG.h }}>
            <img src={src} style={{ width: IMG.w, height: IMG.h, objectFit: 'cover' }} />
          </div>
          <div style={{ ...tw('flex absolute items-baseline justify-between'), left: 40, top: 715, width: 640 }}>
            <span style={fit(name, { width: 470, lines: 1, max: 40, min: 24, className: 'font-bold tracking-tight text-card-foreground' })}>{name}</span>
            <span style={fit(price, { width: 150, lines: 1, max: 40, min: 24, className: 'font-bold text-card-foreground' })}>{price}</span>
          </div>

          {/* Sizes: solid buttons, the picked one fills */}
          {list.map((z, i) => {
            const on = i === sel && ms >= T.tapSize;
            const k = i === sel ? press(ms, T.tapSize) : 1;
            return (
              <div
                key={i}
                style={{
                  ...tw(`flex absolute items-center justify-center rounded-2xl ${on ? 'bg-foreground' : 'bg-background'}`),
                  left: sizeX(i),
                  top: SIZE_Y,
                  width: sw,
                  height: SIZE_H,
                  transform: `scale(${k})`,
                }}
              >
                <span style={fit(z, { width: sw - 20, lines: 1, max: 34, min: 18, className: `font-bold ${on ? 'text-background' : 'text-foreground'}` })}>{z}</span>
              </div>
            );
          })}

          {/* Add to cart */}
          <div
            style={{
              ...tw(`flex absolute items-center justify-center gap-3 rounded-full bg-${hl}`),
              left: ADD.x,
              top: ADD.y,
              width: ADD.w,
              height: ADD.h,
              transform: `scale(${press(ms, T.tapAdd)})`,
            }}
          >
            {added && (
              <svg width="34" height="34" viewBox="0 0 24 24">
                <path d="M5 12.5 L10 17.5 L19 7" stroke={c[hlFg]} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
            <span style={fit(add, { width: 480, lines: 1, max: 38, min: 22, className: `font-bold text-${hlFg}` })}>{add}</span>
          </div>
          <div style={{ ...tw('flex absolute justify-center'), left: 40, top: ADD.y + ADD.h + 30, width: 640 }}>
            <span style={fit(note, { width: 640, lines: 1, max: 26, min: 16, className: 'text-muted-foreground' })}>{note}</span>
          </div>

          {/* Shade behind the drawer */}
          <div style={{ ...tw('flex absolute'), left: 0, top: 0, width: PW, height: PH, backgroundColor: 'rgba(0,0,0,0.35)', opacity: drawer }} />

          {/* Cart drawer */}
          <div
            style={{
              ...tw('flex flex-col absolute bg-card'),
              left: 0,
              top: PH - DRAWER_H * drawer,
              width: PW,
              height: DRAWER_H,
              borderTopLeftRadius: 48,
              borderTopRightRadius: 48,
              padding: 40,
              boxShadow: '0 -20px 50px rgba(0,0,0,0.18)',
            }}
          >
            <div style={{ ...tw('flex self-center rounded-full bg-muted-foreground'), width: 80, height: 8, opacity: 0.35 }} />
            {/* cart contents, which give way to the order confirmation */}
            <div style={{ ...tw('flex flex-col'), marginTop: 26, opacity: 1 - doneT }}>
              <span style={fit(cartTitle, { width: 640, lines: 1, max: 40, min: 24, className: 'font-bold tracking-tight text-card-foreground' })}>{cartTitle}</span>
              <div style={tw('flex items-center gap-6 mt-7')}>
                <img src={src} style={{ width: 140, height: 140, objectFit: 'cover', borderRadius: 24 }} />
                <div style={tw('flex flex-col flex-1')}>
                  <span style={fit(name, { width: 330, lines: 1, max: 32, min: 20, className: 'font-bold text-card-foreground' })}>{name}</span>
                  <span style={{ ...tw('text-muted-foreground mt-1'), fontSize: 26 }}>{`${list[sel]} · 1`}</span>
                </div>
                <span style={fit(price, { width: 120, lines: 1, max: 32, min: 20, className: 'font-bold text-card-foreground' })}>{price}</span>
              </div>
            </div>
            <div
              style={{
                ...tw(`flex absolute items-center justify-center rounded-full bg-${hl}`),
                left: 40,
                top: DRAWER_H - 40 - 116,
                width: 640,
                height: 116,
                opacity: 1 - doneT,
                transform: `scale(${press(ms, T.tapCheckout)})`,
              }}
            >
              <span style={fit(checkout, { width: 480, lines: 1, max: 38, min: 22, className: `font-bold text-${hlFg}` })}>{checkout}</span>
            </div>

            {/* Order placed */}
            <div style={{ ...tw('flex flex-col absolute items-center'), left: 0, top: 90, width: PW, opacity: doneT, transform: `translateY(${(1 - doneT) * 30}px)` }}>
              <svg width="200" height="200" viewBox="0 0 200 200">
                <path d="M40 104 L84 148 L164 56" stroke={c[hl]} strokeWidth="18" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="200 200" strokeDashoffset={200 * (1 - check)} />
              </svg>
              <span style={fit(done, { width: 620, lines: 1, max: 60, min: 30, className: 'font-bold tracking-tighter text-card-foreground mt-4' })}>{done}</span>
              <span style={fit(doneNote, { width: 620, lines: 1, max: 30, min: 18, className: 'text-muted-foreground mt-2' })}>{doneNote}</span>
            </div>
          </div>

          {pointerEl}
        </div>

        {/* The photo flying into the cart */}
        {flying && (
          <div
            style={{
              ...tw('flex absolute overflow-hidden'),
              left: PX + fx - (IMG.w * fs) / 2,
              top: PY + fy - (IMG.h * fs) / 2,
              width: IMG.w * fs,
              height: IMG.h * fs,
              borderRadius: 36 + 200 * fly * fs,
              transform: `rotate(${fly * -25}deg)`,
              opacity: fly > 0.9 ? 1 - (fly - 0.9) / 0.1 : 1,
              boxShadow: '0 30px 60px rgba(0,0,0,0.25)',
            }}
          >
            <img src={src} style={{ width: IMG.w * fs, height: IMG.h * fs, objectFit: 'cover' }} />
          </div>
        )}
      </div>
    </div>
  );
}
