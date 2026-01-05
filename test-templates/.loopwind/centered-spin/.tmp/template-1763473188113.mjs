import React from "file:///Users/tommyvedvik/Dev/dsgn/node_modules/react/index.js";
const meta = {
  "name": "centered-spin",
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
function CenteredSpin({ tw }) {
  return /* @__PURE__ */ React.createElement("div", { style: tw("flex w-full h-full bg-gray-900 items-center justify-center gap-8") }, /* @__PURE__ */ React.createElement("div", { style: tw("w-32 h-32 rounded-lg bg-blue-500 animate-spin/90") }), /* @__PURE__ */ React.createElement("div", { style: tw("w-32 h-32 rounded-lg bg-red-500 animate-spin/90") }));
}
export {
  CenteredSpin as default,
  meta
};
