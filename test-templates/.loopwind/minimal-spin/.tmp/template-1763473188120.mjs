import React from "file:///Users/tommyvedvik/Dev/dsgn/node_modules/react/index.js";
const meta = {
  "name": "minimal-spin",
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
function MinimalSpin({ tw }) {
  return /* @__PURE__ */ React.createElement("div", { style: tw("flex w-full h-full bg-gray-900") }, /* @__PURE__ */ React.createElement("div", { style: {
    ...tw("w-32 h-32 rounded-lg bg-blue-500 animate-spin/90"),
    transformOrigin: "64px 64px"
  } }));
}
export {
  MinimalSpin as default,
  meta
};
