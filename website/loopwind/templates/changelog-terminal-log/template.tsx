export const meta = {
  name: 'changelog-terminal-log',
  description: 'Release notes written from a git log: in a terminal, a command lists the commits since the last tag one by one, and each feature, fix and performance commit drops into a release notes panel beside it, grouped by kind. A second command publishes the release with a progress bar, then the screen clears so it loops.',
  type: 'video',
  size: { width: 1920, height: 1080 },
  video: { fps: 30, duration: 10 },
  props: {
    version: 'string?',
    command: 'string?',
    publish: 'string?',
    folder: 'string?',
    commits: {
      type: 'list',
      label: 'Commits',
      optional: true,
      min: 2,
      max: 12,
      item: { hash: 'string', type: { type: 'select', options: ['feat', 'fix', 'perf', 'chore', 'docs'] }, message: 'string' },
    },
  },
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const inOut = (t) => {
  t = clamp(t);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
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

const defaultCommits = [
  { hash: 'a41f9c2', type: 'feat', message: 'Scheduled exports to S3 and GCS' },
  { hash: '9be03d7', type: 'fix', message: 'Timezone drift in weekly reports' },
  { hash: '77c1e4a', type: 'chore', message: 'Bump build image to node 22' },
  { hash: 'e5d2b80', type: 'perf', message: 'Dashboard loads 41% faster' },
  { hash: '3fa9917', type: 'feat', message: 'Comment threads on any chart' },
  { hash: 'c08a6e1', type: 'fix', message: 'CSV import keeps leading zeros' },
  { hash: '1d7b4f5', type: 'docs', message: 'Webhooks guide rewritten' },
  { hash: '6ae2c39', type: 'feat', message: 'Role-based access for folders' },
  { hash: 'b92f0d4', type: 'fix', message: 'Sidebar flicker on resize' },
];

const GROUPS = [
  { type: 'feat', label: 'Features' },
  { type: 'perf', label: 'Performance' },
  { type: 'fix', label: 'Fixes' },
];

export default function ChangelogTerminalLog({
  tw,
  fit,
  frame,
  config,
  version = 'v3.2.0',
  command = 'git log --oneline v3.1.0..HEAD',
  publish = 'ledger release publish',
  folder = '~/ledger',
  commits = defaultCommits,
}) {
  const c = config.colors;
  const hl = Math.abs(brightness(c.primary) - brightness(c.card)) > 0.2 ? c.primary : c.foreground;
  const ms = (frame / 30) * 1000;
  const list = commits.slice(0, 12);
  const LH = 54;
  const FS = 30;
  const MAXL = 15;
  const muted = c['muted-foreground'];
  const rule = mix(c.card, c.foreground, 0.1);

  // Timeline
  const T1 = 400; // start typing command 1
  const typed1 = Math.floor(clamp((ms - T1) / 1100) * command.length);
  const L0 = 1700; // first commit
  const STEP = Math.min(420, 3800 / list.length);
  const T2 = L0 + list.length * STEP + 400; // second command
  const pubCmd = `${publish} ${version}`;
  const typed2 = Math.floor(clamp((ms - T2) / 800) * pubCmd.length);
  const P0 = T2 + 1000;
  const prog = inOut((ms - P0) / 1100);
  const DONE = P0 + 1200;
  const OUT = 9450;
  const out = 1 - inOut((ms - OUT) / 450);

  const typeColor = (t) => (t === 'feat' ? hl : t === 'fix' || t === 'perf' ? c.foreground : muted);

  // Lines with their appearance times
  const lines = [];
  lines.push({ at: 0, kind: 'cmd', text: command, typed: typed1, active: ms < L0 });
  list.forEach((cm, i) => lines.push({ at: L0 + i * STEP, kind: 'commit', cm }));
  lines.push({ at: T2, kind: 'cmd', text: pubCmd, typed: typed2, active: ms >= T2 && ms < P0 });
  lines.push({ at: P0, kind: 'progress' });
  lines.push({ at: DONE, kind: 'done' });
  const shown = lines.filter((l) => ms >= l.at).length;
  const scroll = Math.max(0, shown - MAXL) * LH;
  const idle = ms < T2 ? false : ms >= DONE;

  const Prompt = () => (
    <div style={{ display: 'flex', gap: 14 }}>
      <span style={{ fontSize: FS, color: hl, fontWeight: 700 }}>{folder}</span>
      <span style={{ fontSize: FS, color: muted }}>$</span>
    </div>
  );
  const blink = Math.floor(ms / 500) % 2 === 0 ? 1 : 0;
  const Cursor = ({ on }) => <div style={{ display: 'flex', width: 15, height: 34, marginLeft: 4, backgroundColor: c.foreground, opacity: on ? blink : 0 }} />;

  const renderLine = (l, i) => {
    const appear = easeOut((ms - l.at) / 260);
    const base = { display: 'flex', alignItems: 'center', height: LH, opacity: appear };
    if (l.kind === 'cmd') {
      return (
        <div key={i} style={{ ...base, gap: 14, opacity: 1 }}>
          <Prompt />
          <span style={{ fontSize: FS, color: c.foreground }}>{l.text.slice(0, l.typed)}</span>
          <Cursor on={l.active} />
        </div>
      );
    }
    if (l.kind === 'commit') {
      return (
        <div key={i} style={{ ...base, gap: 18, transform: `translateY(${(1 - appear) * 10}px)` }}>
          <span style={{ fontSize: FS, color: muted, width: 140 }}>{l.cm.hash}</span>
          <span style={{ fontSize: FS, color: typeColor(l.cm.type), fontWeight: 700, width: 108 }}>{`${l.cm.type}:`}</span>
          <span style={fit(l.cm.message, { width: 700, max: FS, min: 16, className: 'text-card-foreground' })}>{l.cm.message}</span>
        </div>
      );
    }
    if (l.kind === 'progress') {
      const cells = 28;
      return (
        <div key={i} style={{ ...base, gap: 16 }}>
          <span style={{ fontSize: FS, color: muted }}>Publishing</span>
          <div style={{ display: 'flex', gap: 3 }}>
            {Array.from({ length: cells }).map((_, k) => (
              <div key={k} style={{ display: 'flex', width: 14, height: 26, borderRadius: 2, backgroundColor: k < Math.round(prog * cells) ? hl : rule }} />
            ))}
          </div>
          <span style={{ fontSize: FS, color: c.foreground, fontWeight: 700 }}>{`${Math.round(prog * 100)}%`}</span>
        </div>
      );
    }
    return (
      <div key={i} style={{ ...base, gap: 14 }}>
        <svg width="26" height="26" viewBox="0 0 24 24"><path d="M5 12.5 L10 17 L19 7.5" stroke={hl} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span style={{ fontSize: FS, color: c.foreground, fontWeight: 700 }}>{`Published ${version}`}</span>
        <span style={{ fontSize: FS, color: muted }}>{`${list.length} commits`}</span>
      </div>
    );
  };

  // Notes panel: notes grouped by kind, each appears with its commit
  const groups = GROUPS.map((g) => ({ ...g, items: list.map((cm, i) => ({ cm, at: L0 + i * STEP + 200 })).filter((x) => x.cm.type === g.type) })).filter((g) => g.items.length);

  return (
    <div style={tw('flex w-full h-full bg-background p-[72px] gap-12')}>
      {/* Terminal */}
      <div style={{ ...tw('flex flex-col flex-1 rounded-2xl bg-card border border-border overflow-hidden'), boxShadow: '0 40px 80px rgba(0,0,0,0.35)' }}>
        <div style={{ ...tw('flex items-center px-6'), height: 56, borderBottom: `1px solid ${rule}` }}>
          <div style={tw('flex gap-2')}>
            {[0, 1, 2].map((k) => (
              <div key={k} style={{ display: 'flex', width: 14, height: 14, borderRadius: 7, backgroundColor: mix(c.card, c.foreground, 0.18) }} />
            ))}
          </div>
          <div style={tw('flex flex-1 justify-center')}>
            <span style={{ fontSize: 18, color: muted }}>{`${folder.replace('~/', '')} — zsh`}</span>
          </div>
          <div style={{ display: 'flex', width: 58 }} />
        </div>
        <div style={tw('flex flex-col flex-1 relative overflow-hidden px-9 py-7')}>
          <div style={{ display: 'flex', flexDirection: 'column', transform: `translateY(${-scroll}px)`, opacity: out }}>
            {lines.filter((l) => ms >= l.at).map(renderLine)}
            {idle && (
              <div style={{ display: 'flex', alignItems: 'center', height: LH, gap: 14 }}>
                <Prompt />
                <Cursor on={true} />
              </div>
            )}
          </div>
          {out < 1 && (
            <div style={{ display: 'flex', position: 'absolute', left: 36, top: 28, alignItems: 'center', height: LH, gap: 14, opacity: 1 - out }}>
              <Prompt />
              <Cursor on={true} />
            </div>
          )}
        </div>
      </div>

      {/* Release notes being written */}
      <div style={{ ...tw('flex flex-col w-[600px] pt-4'), opacity: out }}>
        <span style={{ fontSize: 22, color: muted, opacity: easeOut((ms - L0 + 300) / 400) }}>Release notes</span>
        <div style={{ display: 'flex', marginTop: 8, opacity: easeOut((ms - L0 + 200) / 500) }}>
          <span style={fit(version, { width: 600, max: 96, min: 48, className: 'font-bold tracking-tighter text-foreground' })}>{version}</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 24, gap: 30 }}>
          {groups.map((g, gi) => {
            const gAt = g.items[0].at;
            const go = easeOut((ms - gAt) / 350);
            return (
              <div key={gi} style={{ display: 'flex', flexDirection: 'column', gap: 12, opacity: go }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ display: 'flex', width: 10, height: 10, borderRadius: 5, backgroundColor: g.type === 'feat' ? hl : mix(c.background, c.foreground, 0.5) }} />
                  <span style={{ fontSize: 28, fontWeight: 700, color: c.foreground }}>{g.label}</span>
                  <span style={{ fontSize: 22, color: muted }}>{String(g.items.filter((x) => ms >= x.at).length)}</span>
                </div>
                {g.items.map((x, k) => {
                  const p = easeOut((ms - x.at) / 450);
                  return (
                    <div key={k} style={{ display: 'flex', paddingLeft: 22, opacity: p, transform: `translateX(${(1 - p) * 30}px)`, height: ms >= x.at ? 40 * Math.min(1, p * 2) : 0, overflow: 'hidden' }}>
                      <span style={fit(x.cm.message, { width: 560, max: 30, min: 16, className: 'text-foreground' })}>{x.cm.message}</span>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
