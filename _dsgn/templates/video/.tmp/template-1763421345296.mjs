import * as React from "file:///Users/tommyvedvik/Dev/dsgn/node_modules/react/index.js";
const meta = {
  name: "video",
  description: "Animated video starter template",
  type: "video",
  size: { width: 1200, height: 630 },
  props: {
    title: "string",
    description: "string?"
  },
  video: {
    fps: 30,
    duration: 3
  }
};
function Template({ title, description, frame, progress, tw }) {
  const opacity = Math.min(1, progress * 2);
  const translateY = 20 - progress * 20;
  return /* @__PURE__ */ React.createElement("div", { style: tw("w-full h-full flex flex-col justify-center items-center bg-background p-16") }, /* @__PURE__ */ React.createElement("div", { style: tw("bg-card border rounded-xl p-12 flex flex-col max-w-4xl") }, /* @__PURE__ */ React.createElement(
    "h1",
    {
      style: {
        ...tw("text-7xl font-bold text-foreground mb-4"),
        opacity,
        transform: `translateY(${translateY}px)`
      }
    },
    title
  ), description && /* @__PURE__ */ React.createElement(
    "p",
    {
      style: {
        ...tw("text-3xl text-muted-foreground"),
        opacity: Math.min(1, (progress - 0.3) * 2)
      }
    },
    description
  )));
}
export {
  Template as default,
  meta
};
