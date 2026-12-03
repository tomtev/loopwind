export const meta = {
  name: 'community-members-milestone',
  description: 'A grid of member dots fills in at random, then the dots that spell the milestone light up in a sweep, the member count rolls up and the latest joiners scroll in below',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 9 },
  props: {
    community: 'string?',
    mark: 'string?',
    members: 'number?',
    membersLabel: 'string?',
    sub: { type: 'text', optional: true },
    joiners: 'string[]?',
    joinedLabel: 'string?',
    link: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const outBack = (t: number) => 1 + 2.6 * Math.pow(t - 1, 3) + 1.6 * Math.pow(t - 1, 2);
const rand = (i: number, s: number) => {
  const x = Math.sin(i * 45.164 + s * 94.673) * 43758.5453;
  return x - Math.floor(x);
};

// 5 × 7 pixel font for the milestone mark
const FONT = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
};

export default function CommunityMembersMilestone({
  tw,
  fit,
  count,
  frame,
  config,
  community = 'The Builders Lounge',
  mark = '25K',
  members = 25000,
  membersLabel = 'members',
  sub = 'Founders, engineers and designers helping each other ship. Thank you for showing up.',
  joiners = ['Ama from Accra', 'Kenji from Osaka', 'Sofia from Porto', 'Liam from Dublin', 'Noor from Amman'],
  joinedLabel = 'just joined',
  link = 'builderslounge.chat',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const k = (d: number, dur = 600) => outCubic(clamp((ms - d) / dur));
  const out = 1 - inOut(clamp((ms - 8500) / 480));

  // Lay the mark out in pixels, centered in the grid
  const chars = String(mark).toUpperCase().split('').filter((ch) => FONT[ch]);
  const textCols = Math.max(1, chars.length * 6 - 1);
  const COLS = Math.max(21, textCols + 4);
  const ROWS = 11;
  const lit = new Set();
  const ox = Math.floor((COLS - textCols) / 2);
  const oy = 2;
  chars.forEach((ch, ci) => {
    FONT[ch].forEach((row, y) => {
      row.split('').forEach((bit, x) => {
        if (bit === '1') lit.add(`${ox + ci * 6 + x},${oy + y}`);
      });
    });
  });
  const W = 936;
  const CELL = W / COLS;
  const D = CELL * 0.78;

  const dots = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      const appear = clamp((ms - 200 - rand(i, 1) * 1700) / 300);
      const on = lit.has(`${x},${y}`);
      const sweep = clamp((ms - 2300 - x * 45 - y * 20) / 350);
      const lightK = on ? sweep : 0;
      const s = appear <= 0 ? 0 : outBack(appear) * (1 + (on ? 0.12 * Math.sin(sweep * Math.PI) : 0));
      const shade = 0.18 + rand(i, 2) * 0.22;
      dots.push(
        <div
          key={i}
          style={{
            display: 'flex',
            position: 'absolute',
            left: x * CELL + (CELL - D) / 2,
            top: y * CELL + (CELL - D) / 2,
            width: D,
            height: D,
            borderRadius: D,
            backgroundColor: lightK > 0.5 ? c.primary : c['muted-foreground'],
            opacity: lightK > 0.5 ? 1 : shade + (1 - shade) * lightK * 0.5,
            transform: `scale(${s})`,
          }}
        />
      );
    }
  }

  const J0 = 4600;
  const JSTEP = 600;

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ ...tw('flex flex-col w-full h-full px-[72px] pt-[72px] pb-[64px]'), opacity: out }}>
        <div style={{ ...tw('flex items-center justify-between'), opacity: k(0, 400) }}>
          <span style={fit(community, { width: 640, height: 40, max: 30, min: 16, className: 'font-semibold text-foreground tracking-tight' })}>{community}</span>
          <span style={fit(link, { width: 300, height: 36, max: 22, min: 12, className: 'text-muted-foreground text-right' })}>{link}</span>
        </div>

        <div style={{ ...tw('flex relative mt-14'), width: W, height: ROWS * CELL }}>{dots}</div>

        <div style={{ ...tw('flex items-baseline gap-5 mt-14'), opacity: k(3000, 500), transform: `translateY(${(1 - k(3000, 500)) * 24}px)` }}>
          <div style={tw('flex text-[120px] font-bold text-foreground tracking-tighter leading-none')}>
            {count(members, { start: 3000, duration: 1500, ease: 'out-expo' })}
          </div>
          <span style={fit(membersLabel, { width: 360, height: 70, max: 52, min: 24, className: 'font-semibold text-primary' })}>{membersLabel}</span>
        </div>
        <div style={{ ...tw('flex mt-6'), opacity: k(3500, 700) }}>
          <span style={fit(sub, { width: 900, lines: 2, max: 30, min: 17, className: 'text-muted-foreground leading-snug' })}>{sub}</span>
        </div>

        {/* Latest joiners feed */}
        <div style={tw('flex flex-1')} />
        <div style={{ ...tw('flex flex-col relative h-[260px] border-t border-border'), opacity: k(J0 - 300, 400) }}>
          {joiners.slice(0, 6).map((j, i) => {
            const appear = (n: number) => outCubic(clamp((ms - J0 - n * JSTEP) / 400));
            const a = appear(i);
            if (a <= 0) return null;
            let slot = 0;
            for (let n = i + 1; n < Math.min(6, joiners.length); n++) slot += appear(n);
            const op = a * (1 - clamp(slot - 2));
            if (op <= 0) return null;
            const initials = j.split(' ').map((w) => w[0]).slice(0, 1).join('');
            return (
              <div key={i} style={{ ...tw('flex items-center gap-4 absolute left-0 right-0'), top: 26 + slot * 78, opacity: op, transform: `translateX(${(1 - a) * -30}px)` }}>
                <div style={{ ...tw('flex w-12 h-12 rounded-full items-center justify-center'), backgroundColor: slot < 0.5 ? c.primary : c.secondary }}>
                  <span style={{ fontSize: 20, fontWeight: 600, color: slot < 0.5 ? c['primary-foreground'] : c['secondary-foreground'] }}>{initials}</span>
                </div>
                <span style={fit(`${j} ${joinedLabel}`, { width: 820, height: 44, max: 30, min: 14, className: 'text-foreground' })}>{`${j} ${joinedLabel}`}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
