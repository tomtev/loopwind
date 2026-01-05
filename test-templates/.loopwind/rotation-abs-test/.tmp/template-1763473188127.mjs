import React from "file:///Users/tommyvedvik/Dev/dsgn/node_modules/react/index.js";
const meta = {
  "name": "rotation-abs-test",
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
function RotationAbsTest({ tw }) {
  return /* @__PURE__ */ React.createElement("div", { style: tw("flex relative w-full h-full bg-gray-900") }, /* @__PURE__ */ React.createElement("div", { style: {
    ...tw("w-32 h-32 rounded-lg bg-blue-500 absolute animate-spin/90"),
    top: "50%",
    left: "50%",
    marginTop: "-64px",
    marginLeft: "-64px"
  } }));
}
export {
  RotationAbsTest as default,
  meta
};
