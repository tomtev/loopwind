
import React from 'react';
import { createRoot } from 'react-dom/client';
import { VideoPlayer } from '/Users/tommyvedvik/Dev/dsgn/dist/lib/video-player.js';
import { tw } from '/Users/tommyvedvik/Dev/dsgn/dist/lib/tailwind-browser.js';
import Template, { meta } from '/Users/tommyvedvik/Dev/dsgn/_loopwind/templates/video-intro/template.tsx';

const props = {"version":"1.0.0","features":["Added dark mode support","Improved performance by 50%","Fixed navigation bug","New dashboard layout"]};

// Tailwind config theme (loaded server-side and serialized)
const tailwindConfig = null;

// loopwind.json config (loaded server-side and embedded)
const loopwindConfig = {"$schema":"https://loopwind.dev/schema.json","_comment":"Generated from tailwind.config - customize as needed","colors":{"primary":"#667eea","primary-foreground":"#fafafa","secondary":"#764ba2","secondary-foreground":"#18181b","background":"#ffffff","foreground":"#09090b","muted":"#f4f4f5","muted-foreground":"#71717a","accent":"#3b82f6","accent-foreground":"#18181b","destructive":"#ef4444","destructive-foreground":"#fafafa","border":"#e4e4e7","input":"#e4e4e7","ring":"#18181b","card":"#ffffff","card-foreground":"#09090b","popover":"#ffffff","popover-foreground":"#09090b"},"fonts":{"sans":["Inter","system-ui","sans-serif"],"mono":["JetBrains Mono","monospace"]},"tokens":{"borderRadius":{"sm":"0.25rem","md":"0.375rem","lg":"0.5rem","xl":"0.75rem"}},"defaults":{"width":1200,"height":630},"paths":{"root":"_loopwind"}};

function App() {
  return (
    <VideoPlayer
      Template={Template}
      meta={meta}
      props={props}
      tailwindConfig={tailwindConfig}
      loopwindConfig={loopwindConfig}
    />
  );
}

const container = document.getElementById('root');
const root = createRoot(container);
root.render(<App />);

// Hot module replacement
if (import.meta.hot) {
  import.meta.hot.accept();
}
