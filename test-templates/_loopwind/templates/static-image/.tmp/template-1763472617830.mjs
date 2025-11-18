import React from "file:///Users/tommyvedvik/Dev/dsgn/node_modules/react/index.js";
const meta = {
  "name": "static-image",
  "type": "image",
  "size": {
    "width": 1200,
    "height": 630
  },
  "props": {
    "title": "string",
    "subtitle": "string"
  }
};
function StaticImage({ tw, title, subtitle }) {
  return /* @__PURE__ */ React.createElement("div", { style: tw("flex flex-col w-full h-full bg-gradient-to-br from-blue-600 to-purple-700 p-12 justify-between") }, /* @__PURE__ */ React.createElement("div", { style: tw("flex items-center gap-4") }, /* @__PURE__ */ React.createElement("div", { style: tw("w-12 h-12 rounded-full bg-white/20") }), /* @__PURE__ */ React.createElement("span", { style: tw("text-white/80 text-2xl") }, "loopwind")), /* @__PURE__ */ React.createElement("div", { style: tw("flex flex-col") }, /* @__PURE__ */ React.createElement("h1", { style: tw("text-6xl font-bold text-white mb-4") }, title), /* @__PURE__ */ React.createElement("p", { style: tw("text-2xl text-white/80") }, subtitle)), /* @__PURE__ */ React.createElement("p", { style: tw("text-white/60") }, "Static Image Template Test"));
}
export {
  StaticImage as default,
  meta
};
