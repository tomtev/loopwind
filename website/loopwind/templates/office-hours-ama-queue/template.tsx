export const meta = {
  name: 'office-hours-ama-queue',
  description: 'An office hours / AMA announcement with a live question queue: questions arrive, upvotes tick up, the cards re-sort by votes and the top question is marked as being answered with a live audio meter',
  type: 'video',
  size: { width: 1080, height: 1350 },
  video: { fps: 30, duration: 10 },
  props: {
    product: 'string?',
    title: 'string?',
    when: 'string?',
    hosts: 'string?',
    questions: { type: 'list', optional: true, min: 2, max: 4, item: { text: 'string', author: 'string', votes: 'number', gain: 'number' } },
    answering: 'string?',
    ask: 'string?',
  },
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const outCubic = (t: number) => 1 - Math.pow(1 - t, 3);

const defaultQuestions = [
  { text: 'Will the API get webhooks for every event type?', author: 'Priya, platform engineer', votes: 18, gain: 6 },
  { text: 'Any plans for a self-hosted version?', author: 'Tom, CTO at a 40-person startup', votes: 12, gain: 4 },
  { text: 'How do you decide what goes on the roadmap?', author: 'Anna, product manager', votes: 9, gain: 31 },
  { text: 'Can we get per-seat billing on the Team plan?', author: 'Luis, finance lead', votes: 7, gain: 5 },
];

export default function OfficeHoursAmaQueue({
  tw,
  fit,
  frame,
  config,
  product = 'Driftwood',
  title = 'Office hours with the founders',
  when = 'Every Friday · 16:00 UTC · Live',
  hosts = 'Hosted by Ines and Marco',
  questions = defaultQuestions,
  answering = 'Answering now',
  ask = 'Ask or upvote at driftwood.app/ama',
}) {
  const c = config?.colors || {};
  const ms = (frame / 30) * 1000;
  const k = (d: number, dur = 600) => outCubic(clamp((ms - d) / dur));
  const out = 1 - inOut(clamp((ms - 9450) / 500));
  const list = questions.slice(0, 4);

  const VOTE0 = 2600;
  const votes = list.map((q) => q.votes + Math.round(q.gain * inOut(clamp((ms - VOTE0) / 1800))));
  const finalVotes = list.map((q) => q.votes + q.gain);
  const finalOrder = list.map((_, i) => i).sort((a, b) => finalVotes[b] - finalVotes[a]);
  const finalRank = list.map((_, i) => finalOrder.indexOf(i));
  const reorder = inOut(clamp((ms - 4500) / 900));
  const CARD = 168;
  const GAP = 22;
  const top = finalOrder[0];
  const live = clamp((ms - 5500) / 500);

  return (
    <div style={tw('flex w-full h-full bg-background')}>
      <div style={{ ...tw('flex flex-col w-full h-full px-[72px] pt-[72px] pb-[64px]'), opacity: out }}>
        <div style={{ ...tw('flex items-center gap-3'), opacity: k(0, 400) }}>
          <div style={tw('flex w-10 h-10 rounded-xl bg-foreground items-center justify-center')}>
            <svg width="22" height="22" viewBox="0 0 22 22">
              <path d="M4 5 H18 V14 H10 L6 18 V14 H4 Z" fill={c.background} />
            </svg>
          </div>
          <span style={fit(product, { width: 500, height: 40, max: 28, min: 16, className: 'font-semibold text-foreground tracking-tight' })}>{product}</span>
        </div>
        <div style={{ ...tw('flex mt-12'), opacity: k(100, 700), transform: `translateY(${(1 - k(100, 700)) * 20}px)` }}>
          <span style={fit(title, { width: 936, lines: 2, max: 84, min: 40, className: 'font-bold text-foreground tracking-tighter leading-none text-balance' })}>{title}</span>
        </div>
        <div style={{ ...tw('flex flex-col mt-6'), opacity: k(350) }}>
          <span style={fit(when, { width: 936, height: 40, max: 32, min: 18, className: 'font-medium text-primary' })}>{when}</span>
          <span style={fit(hosts, { width: 936, height: 36, max: 26, min: 15, className: 'text-muted-foreground mt-2' })}>{hosts}</span>
        </div>

        {/* Queue */}
        <div style={{ ...tw('flex relative mt-12'), height: list.length * (CARD + GAP) }}>
          {[...list.map((_, i) => i).filter((i) => i !== top), top].map((i) => {
            const q = list[i];
            const y = (i + (finalRank[i] - i) * reorder) * (CARD + GAP);
            const enter = k(800 + i * 220, 650);
            const isTop = i === top;
            const hl = isTop ? live : 0;
            return (
              <div
                key={i}
                style={{
                  ...tw('flex absolute left-0 right-0 bg-card rounded-3xl overflow-hidden'),
                  top: y,
                  height: CARD,
                  border: `2px solid ${hl > 0 ? c.primary : c.border}`,
                  opacity: enter,
                  transform: `translateY(${(1 - enter) * 40}px)`,
                }}
              >
                {/* Votes */}
                <div style={tw('flex flex-col items-center justify-center w-[120px] gap-1')}>
                  <svg width="30" height="22" viewBox="0 0 30 22">
                    <path d="M15 3 L27 19 H3 Z" fill={isTop && ms > VOTE0 ? c.primary : c['muted-foreground']} />
                  </svg>
                  <span style={{ fontSize: 32, fontWeight: 700, color: c['card-foreground'] }}>{String(votes[i])}</span>
                </div>
                <div style={{ display: 'flex', width: 1, backgroundColor: c.border, marginTop: 24, marginBottom: 24 }} />
                <div style={tw('flex flex-col flex-1 justify-center px-7')}>
                  {hl > 0 && (
                    <div style={{ ...tw('flex items-center gap-3 mb-2'), opacity: hl }}>
                      <div style={tw('flex items-end gap-[3px] h-[18px]')}>
                        {[0, 1, 2, 3].map((b) => (
                          <div key={b} style={{ display: 'flex', width: 4, borderRadius: 2, backgroundColor: c.primary, height: 5 + 13 * Math.abs(Math.sin(ms / 160 + b * 1.3)) }} />
                        ))}
                      </div>
                      <span style={fit(answering, { width: 400, height: 28, max: 20, min: 12, className: 'font-semibold text-primary' })}>{answering}</span>
                    </div>
                  )}
                  <span style={fit(q.text, { width: 740, lines: 2, max: hl > 0 ? 28 : 30, min: 16, className: 'font-semibold text-card-foreground leading-snug' })}>{q.text}</span>
                  <span style={fit(q.author, { width: 740, height: 30, max: 20, min: 12, className: 'text-muted-foreground mt-2' })}>{q.author}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div style={tw('flex flex-1')} />
        <div style={{ ...tw('flex items-center justify-between border-t border-border pt-6'), opacity: k(6200) }}>
          <span style={fit(ask, { width: 936, height: 40, max: 28, min: 15, className: 'font-medium text-foreground' })}>{ask}</span>
        </div>
      </div>
    </div>
  );
}
