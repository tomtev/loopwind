export interface PlaygroundExample {
  id: string;
  name: string;
  description: string;
  template: string;
  props: string;
  config?: string;
}

export const examples: PlaygroundExample[] = [
  {
    id: 'default',
    name: 'Default',
    description: 'Simple animated video template',
    template: `export const meta = {
  name: 'playground',
  type: 'video',
  size: { width: 1200, height: 630 },
  video: { fps: 30, duration: 3 },
  props: {
    title: 'string',
    subtitle: 'string'
  }
};

export default function Playground({ tw, title, subtitle }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-blue-600 to-purple-700 gap-4 p-12')}>
      <h1 style={tw('text-7xl font-bold text-white enter-fade-in/0/1200')}>
        {title}
      </h1>
      <p style={tw('text-2xl text-white/80 enter-fade-in/300/1500')}>
        {subtitle}
      </p>
    </div>
  );
}`,
    props: `{
  "title": "Hello loopwind!",
  "subtitle": "Live playground"
}`,
    config: `{
  "colors": {
    "primary": "#3b82f6",
    "background": "#ffffff",
    "foreground": "#0a0a0a"
  },
  "fonts": {
    "sans": ["Inter", "sans-serif"]
  }
}`
  },
  {
    id: 'hero',
    name: 'Hero Card',
    description: 'Marketing hero card with call-to-action',
    template: `export const meta = {
  name: 'hero',
  type: 'image',
  size: { width: 1200, height: 630 },
  props: {
    title: 'string',
    subtitle: 'string',
    cta: 'string'
  }
};

export default function Hero({ tw, title, subtitle, cta }) {
  return (
    <div style={tw('flex flex-col items-start justify-center w-full h-full bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 p-16')}>
      <div style={tw('max-w-3xl')}>
        <h1 style={tw('text-8xl font-black text-white mb-6 leading-tight')}>
          {title}
        </h1>
        <p style={tw('text-3xl text-white/90 mb-8')}>
          {subtitle}
        </p>
        <div style={tw('inline-flex items-center gap-3 bg-white text-purple-600 px-8 py-4 rounded-full text-2xl font-bold')}>
          {cta}
          <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 7l5 5m0 0l-5 5m5-5H6"></path>
          </svg>
        </div>
      </div>
    </div>
  );
}`,
    props: `{
  "title": "Build Stunning Visuals",
  "subtitle": "Create beautiful images and videos with React + Tailwind CSS",
  "cta": "Get Started"
}`
  },
  {
    id: 'profile',
    name: 'Profile Card',
    description: 'Social media profile card',
    template: `export const meta = {
  name: 'profile',
  type: 'image',
  size: { width: 800, height: 800 },
  props: {
    name: 'string',
    role: 'string',
    company: 'string',
    avatar: 'string'
  }
};

export default function Profile({ tw, name, role, company, avatar }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-slate-900 to-slate-800 p-12')}>
      <div style={tw('bg-white rounded-3xl p-12 shadow-2xl max-w-lg')}>
        <div style={tw('w-40 h-40 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full mx-auto mb-6')}></div>
        <h2 style={tw('text-5xl font-bold text-center text-slate-900 mb-3')}>
          {name}
        </h2>
        <p style={tw('text-2xl text-center text-slate-600 mb-2')}>
          {role}
        </p>
        <p style={tw('text-xl text-center text-slate-500')}>
          {company}
        </p>
      </div>
    </div>
  );
}`,
    props: `{
  "name": "Jane Doe",
  "role": "Product Designer",
  "company": "Acme Inc"
}`
  },
  {
    id: 'stats',
    name: 'Stats Dashboard',
    description: 'Animated statistics display',
    template: `export const meta = {
  name: 'stats',
  type: 'video',
  size: { width: 1200, height: 675 },
  video: { fps: 30, duration: 2 },
  props: {
    metric1: 'string',
    value1: 'string',
    metric2: 'string',
    value2: 'string',
    metric3: 'string',
    value3: 'string'
  }
};

export default function Stats({ tw, metric1, value1, metric2, value2, metric3, value3 }) {
  return (
    <div style={tw('flex items-center justify-center w-full h-full bg-slate-950 p-16')}>
      <div style={tw('grid grid-cols-3 gap-8 w-full max-w-6xl')}>
        <div style={tw('bg-gradient-to-br from-blue-600 to-blue-700 rounded-2xl p-10 enter-slide-up/0/800')}>
          <div style={tw('text-6xl font-black text-white mb-3')}>{value1}</div>
          <div style={tw('text-2xl text-blue-100')}>{metric1}</div>
        </div>
        <div style={tw('bg-gradient-to-br from-purple-600 to-purple-700 rounded-2xl p-10 enter-slide-up/200/1000')}>
          <div style={tw('text-6xl font-black text-white mb-3')}>{value2}</div>
          <div style={tw('text-2xl text-purple-100')}>{metric2}</div>
        </div>
        <div style={tw('bg-gradient-to-br from-pink-600 to-pink-700 rounded-2xl p-10 enter-slide-up/400/1200')}>
          <div style={tw('text-6xl font-black text-white mb-3')}>{value3}</div>
          <div style={tw('text-2xl text-pink-100')}>{metric3}</div>
        </div>
      </div>
    </div>
  );
}`,
    props: `{
  "metric1": "Users",
  "value1": "10K+",
  "metric2": "Revenue",
  "value2": "$2M",
  "metric3": "Growth",
  "value3": "150%"
}`
  },
  {
    id: 'quote',
    name: 'Quote Card',
    description: 'Inspirational quote card',
    template: `export const meta = {
  name: 'quote',
  type: 'image',
  size: { width: 1080, height: 1080 },
  props: {
    quote: 'string',
    author: 'string'
  }
};

export default function Quote({ tw, quote, author }) {
  return (
    <div style={tw('flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-amber-50 to-orange-100 p-16')}>
      <div style={tw('max-w-3xl')}>
        <svg width="80" height="80" fill="currentColor" viewBox="0 0 24 24" style={tw('text-orange-400 mb-8')}>
          <path d="M6 17h3l2-4V7H5v6h3zm8 0h3l2-4V7h-6v6h3z"></path>
        </svg>
        <p style={tw('text-5xl font-serif text-slate-800 mb-8 leading-snug')}>
          {quote}
        </p>
        <p style={tw('text-3xl text-slate-600 font-semibold')}>
          — {author}
        </p>
      </div>
    </div>
  );
}`,
    props: `{
  "quote": "Design is not just what it looks like and feels like. Design is how it works.",
  "author": "Steve Jobs"
}`
  }
];

export function getExample(id: string): PlaygroundExample | undefined {
  return examples.find(ex => ex.id === id);
}
