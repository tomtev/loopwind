import { jsx, jsxs } from "file:///Users/tommyvedvik/.nvm/versions/node/v22.15.1/lib/node_modules/loopwind/node_modules/react/jsx-runtime.js";
import React from "file:///Users/tommyvedvik/.nvm/versions/node/v22.15.1/lib/node_modules/loopwind/node_modules/react/index.js";
const meta = {
  name: "demo-intro",
  type: "video",
  size: { width: 1200, height: 676 },
  video: { fps: 30, duration: 3 },
  props: {
    title: "string",
    subtitle: "string"
  }
};
function DemoIntro({ tw, title, subtitle }) {
  return /* @__PURE__ */ jsxs("div", { style: tw("flex flex-col items-center justify-center w-full h-full bg-gradient-to-br from-blue-600 to-purple-700 gap-4"), children: [
    /* @__PURE__ */ jsx("h1", { style: tw("text-7xl font-bold text-white ease-out animate-bounce-in/0/0.4"), children: title }),
    /* @__PURE__ */ jsx("p", { style: tw("text-2xl text-white/80 ease-out animate-fade-in-up/0.3/0.7"), children: subtitle })
  ] });
}
export {
  DemoIntro as default,
  meta
};
