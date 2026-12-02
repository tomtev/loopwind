export const meta = {
  name: 'youtube-short-ad',
  description: 'A vertical app ad that moves from a hook question through three quick benefit scenes to Learn more and Subscribe buttons',
  type: 'video',
  size: { width: 720, height: 1280 },
  // 1900 + 3 x 2000 + 2600 - 4 x 400 (transition overlaps) = 8900ms
  video: { fps: 30, duration: 8.9 },
  props: {
    brand: 'string?',
    hook: 'string?',
    hookNote: 'string?',
    benefits: 'string[]?',
    closer: 'string?',
    offer: 'string?',
    cta: 'string?',
    url: 'string?',
    accent: 'string?',
  },
};

// Safe zone at 720 x 1280: keep key content between y 154 and y 1024, and clear of the right-side buttons.
const PAD_X = 48;
const CONTENT_W = 720 - PAD_X - 108;
const CARD = { backgroundColor: '#141414', border: '1px solid #262626', borderRadius: 20 };

function Logo({ size = 28, accent }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28">
      <rect width="28" height="28" rx="8" fill={accent} />
      <path d="M8 17 C8 10 20 10 20 17" stroke="#ffffff" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="14" cy="19" r="2.2" fill="#ffffff" />
    </svg>
  );
}

function Step({ tw, index, total, accent }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <span style={{ ...tw('morph-[step]'), fontSize: 22, color: '#a1a1a1', letterSpacing: 1 }}>{`0${index + 1} / 0${total}`}</span>
      <div style={{ ...tw('flex morph-[progress]'), gap: 6 }}>
        {Array.from({ length: total }).map((_, i) => (
          <div key={i} style={{ display: 'flex', width: 44, height: 4, borderRadius: 2, backgroundColor: i <= index ? accent : '#2a2a2a' }} />
        ))}
      </div>
    </div>
  );
}

function Benefit({ tw, index, title, accent, children }) {
  return (
    <div style={tw('flex w-full h-full')}>
      <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 250, width: CONTENT_W }}>
        <Step tw={tw} index={index} total={3} accent={accent} />
        <span
          style={{
            ...tw('ease-out enter-fade-in/150/300 enter-slide-up/150/400'),
            fontSize: 62,
            fontWeight: 700,
            color: '#fafafa',
            letterSpacing: -2.4,
            lineHeight: 1.04,
            marginTop: 40,
          }}
        >
          {title}
        </span>
        <div style={{ ...tw('flex flex-col ease-out enter-fade-in/350/350 enter-slide-up/350/450'), marginTop: 48 }}>{children}</div>
      </div>
    </div>
  );
}

function Row({ name, meta, amount, tag, accent, last }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 24px', borderBottom: last ? 'none' : '1px solid #262626' }}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span style={{ fontSize: 24, color: '#fafafa', fontWeight: 700 }}>{name}</span>
        <span style={{ fontSize: 18, color: '#737373', marginTop: 4 }}>{meta}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
        <span style={{ fontSize: 24, color: '#fafafa' }}>{amount}</span>
        <div style={{ display: 'flex', padding: '3px 10px', borderRadius: 999, backgroundColor: tag === 'Takeaway' ? 'rgba(37,99,235,0.18)' : '#1f1f1f' }}>
          <span style={{ fontSize: 15, color: tag === 'Takeaway' ? '#93b4f5' : '#a1a1a1' }}>{tag}</span>
        </div>
      </div>
    </div>
  );
}

export default function YoutubeShortAd({
  scenes,
  brand = 'Cove',
  hook = 'Where did €412 go last month?',
  hookNote = 'Most couples can’t say. Cove can.',
  benefits = ['Every purchase, sorted for you.', 'Bills flagged three days early.', 'One budget for the two of you.'],
  closer = 'Know where it all goes.',
  offer = 'Free for 30 days. Cancel in two taps.',
  cta = 'Learn more',
  url = 'cove.money',
  accent = '#2563eb',
}) {
  return scenes(
    [
      {
        // Hook question
        duration: 1900,
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 380, width: CONTENT_W }}>
              <span style={{ ...tw('ease-out enter-fade-in/100/400 enter-slide-up/100/500'), fontSize: 96, fontWeight: 700, color: '#fafafa', letterSpacing: -4.5, lineHeight: 0.98 }}>
                {hook}
              </span>
              <div style={{ ...tw('flex ease-out enter-fade-in/550/400'), width: 56, height: 4, backgroundColor: accent, marginTop: 44, borderRadius: 2 }} />
              <span style={{ ...tw('ease-out enter-fade-in/650/400 enter-slide-up/650/400'), fontSize: 30, color: '#a1a1a1', marginTop: 24 }}>{hookNote}</span>
            </div>
          </div>
        ),
      },
      {
        duration: 2000,
        transition: 'push-left',
        render: ({ tw }) => (
          <Benefit tw={tw} index={0} title={benefits[0]} accent={accent}>
            <div style={{ display: 'flex', flexDirection: 'column', ...CARD }}>
              <Row name="Lantern Noodle Bar" meta="Today, 19:42" amount="−€38.60" tag="Takeaway" accent={accent} />
              <Row name="Brisa Grocers" meta="Yesterday" amount="−€71.15" tag="Groceries" accent={accent} />
              <Row name="Northline Transit" meta="Mon" amount="−€24.00" tag="Transport" accent={accent} last />
            </div>
          </Benefit>
        ),
      },
      {
        duration: 2000,
        transition: 'push-left',
        render: ({ tw }) => (
          <Benefit tw={tw} index={1} title={benefits[1]} accent={accent}>
            <div style={{ display: 'flex', flexDirection: 'column', padding: 28, ...CARD }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 18, color: '#a1a1a1', letterSpacing: 1.5 }}>UPCOMING</span>
                <div style={{ display: 'flex', padding: '5px 12px', borderRadius: 999, backgroundColor: accent }}>
                  <span style={{ fontSize: 16, color: '#ffffff', fontWeight: 700 }}>In 3 days</span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 22 }}>
                <span style={{ fontSize: 34, fontWeight: 700, color: '#fafafa', letterSpacing: -1 }}>Rent</span>
                <span style={{ fontSize: 34, fontWeight: 700, color: '#fafafa', letterSpacing: -1 }}>€1,250.00</span>
              </div>
              <span style={{ fontSize: 20, color: '#737373', marginTop: 6 }}>Due Friday, 1 March · Joint account</span>
              <div style={{ display: 'flex', height: 1, backgroundColor: '#262626', marginTop: 24, marginBottom: 20 }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 20, color: '#a1a1a1' }}>Balance after</span>
                <span style={{ fontSize: 20, color: '#fafafa' }}>€2,318.40</span>
              </div>
            </div>
          </Benefit>
        ),
      },
      {
        duration: 2000,
        transition: 'push-left',
        render: ({ tw }) => (
          <Benefit tw={tw} index={2} title={benefits[2]} accent={accent}>
            <div style={{ display: 'flex', flexDirection: 'column', padding: 28, ...CARD }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex' }}>
                  {[['M', '#3f3f46'], ['J', '#52525b']].map(([l, c], i) => (
                    <div key={l} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 48, height: 48, borderRadius: 24, backgroundColor: c, border: '2px solid #141414', marginLeft: i ? -12 : 0 }}>
                      <span style={{ fontSize: 20, fontWeight: 700, color: '#fafafa' }}>{l}</span>
                    </div>
                  ))}
                </div>
                <span style={{ fontSize: 20, color: '#a1a1a1' }}>Maya & Jonas</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 26 }}>
                <span style={{ fontSize: 48, fontWeight: 700, color: '#fafafa', letterSpacing: -1.8 }}>€1,904</span>
                <span style={{ fontSize: 22, color: '#737373' }}>of €2,800 this month</span>
              </div>
              <div style={{ display: 'flex', height: 10, borderRadius: 5, backgroundColor: '#262626', marginTop: 18 }}>
                <div style={{ ...tw('flex ease-out enter-scale-x-0/500/900'), width: '68%', height: 10, borderRadius: 5, backgroundColor: accent, transformOrigin: 'left' }} />
              </div>
              <span style={{ fontSize: 18, color: '#737373', marginTop: 14 }}>€896 left · on track</span>
            </div>
          </Benefit>
        ),
      },
      {
        // CTA, YouTube-style channel row + button
        duration: 2600,
        transition: 'fade',
        render: ({ tw }) => (
          <div style={tw('flex w-full h-full')}>
            <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: PAD_X, top: 330, width: CONTENT_W }}>
              <div style={{ ...tw('flex items-center ease-spring enter-scale-in/100/600 enter-fade-in/100/250'), gap: 16 }}>
                <Logo size={64} accent={accent} />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 34, fontWeight: 700, color: '#fafafa', letterSpacing: -1 }}>{brand}</span>
                  <span style={{ fontSize: 20, color: '#737373' }}>{url}</span>
                </div>
              </div>
              <span style={{ ...tw('ease-out enter-fade-in/300/400 enter-slide-up/300/450'), fontSize: 76, fontWeight: 700, color: '#fafafa', letterSpacing: -3.2, lineHeight: 1.0, marginTop: 48 }}>
                {closer}
              </span>
              <span style={{ ...tw('ease-out enter-fade-in/450/400'), fontSize: 28, color: '#a1a1a1', marginTop: 20 }}>{offer}</span>
              <div
                style={{
                  ...tw('flex items-center justify-center ease-spring enter-scale-in/650/600 enter-fade-in/650/200'),
                  marginTop: 48,
                  height: 84,
                  borderRadius: 42,
                  backgroundColor: accent,
                  gap: 12,
                }}
              >
                <span style={{ fontSize: 30, fontWeight: 700, color: '#ffffff' }}>{cta}</span>
                <svg width="22" height="22" viewBox="0 0 22 22">
                  <path d="M6 16 L16 6 M8 6 H16 V14" stroke="#ffffff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div style={{ ...tw('flex items-center justify-center ease-out enter-fade-in/850/400'), marginTop: 14, height: 84, borderRadius: 42, border: '1px solid #333333', gap: 10 }}>
                <span style={{ fontSize: 28, fontWeight: 700, color: '#fafafa' }}>Subscribe</span>
              </div>
            </div>
          </div>
        ),
      },
    ],
    {
      background: () => <div style={{ display: 'flex', width: '100%', height: '100%', backgroundColor: '#0a0a0a' }} />,
      loop: true,
      transitionDuration: 400,
    }
  );
}
