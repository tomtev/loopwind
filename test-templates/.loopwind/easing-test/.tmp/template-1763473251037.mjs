import React from "file:///Users/tommyvedvik/Dev/dsgn/node_modules/react/index.js";
const meta = {
  "name": "easing-test",
  "type": "video",
  "size": {
    "width": 1920,
    "height": 1080
  },
  "video": {
    "fps": 30,
    "duration": 3
  },
  "props": {}
};
function EasingTest({ tw }) {
  return /* @__PURE__ */ React.createElement("div", { style: tw("flex flex-col w-full h-full bg-gray-900 p-12") }, /* @__PURE__ */ React.createElement("h1", { style: tw("text-4xl font-bold text-white mb-8 text-center") }, "Easing Functions Test"), /* @__PURE__ */ React.createElement("div", { style: tw("flex flex-col gap-4 flex-1 justify-center") }, /* @__PURE__ */ React.createElement("div", { style: tw("flex items-center gap-4") }, /* @__PURE__ */ React.createElement("span", { style: tw("w-32 text-white text-sm") }, "linear"), /* @__PURE__ */ React.createElement("div", { style: tw("w-12 h-12 rounded bg-red-500 linear animate-slide-right/0/1") })), /* @__PURE__ */ React.createElement("div", { style: tw("flex items-center gap-4") }, /* @__PURE__ */ React.createElement("span", { style: tw("w-32 text-white text-sm") }, "ease-in"), /* @__PURE__ */ React.createElement("div", { style: tw("w-12 h-12 rounded bg-orange-500 ease-in animate-slide-right/0/1") })), /* @__PURE__ */ React.createElement("div", { style: tw("flex items-center gap-4") }, /* @__PURE__ */ React.createElement("span", { style: tw("w-32 text-white text-sm") }, "ease-out"), /* @__PURE__ */ React.createElement("div", { style: tw("w-12 h-12 rounded bg-yellow-500 ease-out animate-slide-right/0/1") })), /* @__PURE__ */ React.createElement("div", { style: tw("flex items-center gap-4") }, /* @__PURE__ */ React.createElement("span", { style: tw("w-32 text-white text-sm") }, "ease-in-out"), /* @__PURE__ */ React.createElement("div", { style: tw("w-12 h-12 rounded bg-green-500 ease-in-out animate-slide-right/0/1") })), /* @__PURE__ */ React.createElement("div", { style: tw("flex items-center gap-4") }, /* @__PURE__ */ React.createElement("span", { style: tw("w-32 text-white text-sm") }, "ease-out-cubic"), /* @__PURE__ */ React.createElement("div", { style: tw("w-12 h-12 rounded bg-blue-500 ease-out-cubic animate-slide-right/0/1") })), /* @__PURE__ */ React.createElement("div", { style: tw("flex items-center gap-4") }, /* @__PURE__ */ React.createElement("span", { style: tw("w-32 text-white text-sm") }, "ease-in-out-quart"), /* @__PURE__ */ React.createElement("div", { style: tw("w-12 h-12 rounded bg-purple-500 ease-in-out-quart animate-slide-right/0/1") }))));
}
export {
  EasingTest as default,
  meta
};
