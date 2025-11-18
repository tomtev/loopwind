import React from "file:///Users/tommyvedvik/Dev/dsgn/node_modules/react/index.js";
const meta = {
  "name": "shake-test",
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
function ShakeTest({ tw }) {
  return /* @__PURE__ */ React.createElement("div", { style: tw("flex flex-col items-center justify-center w-full h-full bg-gray-900") }, /* @__PURE__ */ React.createElement("h1", { style: tw("text-8xl font-bold text-white ease-out animate-bounce-in-up/0/1") }, "SHAKE TEST"));
}
export {
  ShakeTest as default,
  meta
};
