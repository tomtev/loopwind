import React from "file:///Users/tommyvedvik/Dev/dsgn/node_modules/react/index.js";
const meta = {
  "name": "opacity-test",
  "type": "video",
  "size": {
    "width": 1920,
    "height": 1080
  },
  "video": {
    "fps": 30,
    "duration": 2
  },
  "props": {}
};
function OpacityTest({ tw }) {
  return /* @__PURE__ */ React.createElement("div", { style: tw("flex items-center justify-center w-full h-full bg-gray-900") }, /* @__PURE__ */ React.createElement("div", { style: tw("w-32 h-32 rounded-full bg-blue-500 animate-pulse/30") }));
}
export {
  OpacityTest as default,
  meta
};
