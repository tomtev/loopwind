import * as React from "file:///Users/tommyvedvik/Dev/dsgn/node_modules/react/index.js";
const meta = {
  name: "single-file-test",
  type: "image",
  size: { width: 800, height: 400 },
  props: { title: "string" }
};
function SingleFileTest({ title, tw }) {
  return /* @__PURE__ */ React.createElement("div", { style: tw("flex items-center justify-center w-full h-full bg-green-600") }, /* @__PURE__ */ React.createElement("h1", { style: tw("text-4xl font-bold text-white") }, title));
}
export {
  SingleFileTest as default,
  meta
};
