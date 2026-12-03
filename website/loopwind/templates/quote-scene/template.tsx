export const meta = {
  name: 'quote-scene',
  description: 'Customer quotes in sequence with blur transitions, the author avatar and pager morphing from one quote to the next',
  type: 'video',
  size: { width: 1200, height: 630 },
  // 3 x 3000 - 2 x 700 (transition overlaps) = 7600ms
  video: { fps: 30, duration: 7.6 },
  props: {
    quotes: { type: 'list', label: 'Quotes', optional: true, min: 1, max: 6, item: { quote: { type: 'text' }, name: 'string', role: 'string', color: { type: 'color', optional: true } } },
  },
};

// Quotes without a color take one from loopwind.json (primary, accent, a primary/foreground mix)
const defaultQuotes = [
  {
    quote: 'We shipped our launch video in an afternoon instead of a week.',
    name: 'Priya Natarajan',
    role: 'Growth Lead, Lumenfield',
  },
  {
    quote: 'It feels like writing a web page, and out comes a video.',
    name: 'Tomas Herrera',
    role: 'Frontend Engineer, Quillstack',
  },
  {
    quote: 'Our whole team makes social clips now, not just the designers.',
    name: 'Ada Brennan',
    role: 'Head of Brand, Northpeak',
  },
];

// Colour helpers for the loopwind.json tokens (hex)
function rgb(c) {
  const h = String(c || '').replace('#', '');
  const f = h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0);
}
function mix(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const brightness = (c) => {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

function brandPalette(c) {
  const accentOk = c.accent && Math.abs(brightness(c.accent) - brightness(c.background)) > 0.25;
  return [c.primary, accentOk ? c.accent : mix(c.primary, c.foreground, 0.6), mix(c.primary, c.foreground, 0.4)];
}

// Initials take whichever of background/foreground stands out more on the avatar color
function inkOn(color, c) {
  const b = brightness(color);
  return Math.abs(b - brightness(c.background)) >= Math.abs(b - brightness(c.foreground)) ? c.background : c.foreground;
}

const SCENE_MS = 3000;
const TRANSITION_MS = 700;

function initials(name) {
  return name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
}

function QuoteMark({ color }) {
  return (
    <svg width="64" height="50" viewBox="0 0 96 76" fill="none">
      <path
        d="M0 76V44C0 18 14 3 38 0l4 10C28 14 21 23 20 36h20v40H0zm54 0V44C54 18 68 3 92 0l4 10C82 14 75 23 74 36h20v40H54z"
        fill={color}
      />
    </svg>
  );
}

function Quote({ tw, item, index, total }) {
  // Alternate the layout so the avatar has somewhere to travel between quotes
  const right = index % 2 === 1;
  return (
    <div style={tw(`flex flex-col w-full h-full px-24 pt-20 pb-24 ${right ? 'items-end' : 'items-start'}`)}>
      <div style={tw('flex ease-out enter-fade-in/200/500 enter-scale-in/200/500')}>
        <QuoteMark color={item.color} />
      </div>
      <span
        style={tw(
          `flex text-6xl font-semibold text-foreground leading-tight tracking-tight mt-8 ${right ? 'text-right' : ''} ease-out enter-fade-in/350/600 enter-slide-up/350/600`
        )}
      >
        {item.quote}
      </span>
      <div style={tw('flex flex-1')} />
      <div style={tw(`flex items-center gap-5 ${right ? 'flex-row-reverse' : ''}`)}>
        {/* The avatar morphs from one author to the next */}
        <div
          style={{
            ...tw('flex w-20 h-20 rounded-full items-center justify-center morph-[avatar]'),
            backgroundColor: item.color,
          }}
        >
          <span style={{ ...tw('text-3xl font-bold'), color: item.ink }}>{initials(item.name)}</span>
        </div>
        <div style={tw(`flex flex-col ${right ? 'items-end' : 'items-start'} ease-out enter-fade-in/700/500`)}>
          <span style={tw('text-3xl font-bold text-foreground')}>{item.name}</span>
          <span style={tw('text-2xl text-muted-foreground mt-1')}>{item.role}</span>
        </div>
      </div>
      {/* Pager: the active pill morphs along to the next dot */}
      <div style={tw('flex absolute bottom-10 left-0 right-0 justify-center gap-2')}>
        {Array.from({ length: total }).map((_, i) =>
          i === index ? (
            <div key={i} style={{ ...tw('flex w-7 h-2 rounded-full morph-[pager]'), backgroundColor: item.color }} />
          ) : (
            <div key={i} style={tw('flex w-2 h-2 rounded-full bg-border')} />
          )
        )}
      </div>
    </div>
  );
}

export default function QuoteScene({ scenes, quotes: quotesProp = defaultQuotes, config }) {
  const c = config?.colors || {};
  const palette = brandPalette(c);
  const quotes = quotesProp.map((q, i) => {
    const color = q.color || palette[i % palette.length];
    return { ...q, color, ink: inkOn(color, c) };
  });
  return scenes(
    quotes.map((item, index) => ({
      duration: SCENE_MS,
      render: ({ tw }) => <Quote tw={tw} item={item} index={index} total={quotes.length} />,
    })),
    { background: 'bg-background', loop: true, transition: 'blur', transitionDuration: TRANSITION_MS, morphDuration: 900 }
  );
}
