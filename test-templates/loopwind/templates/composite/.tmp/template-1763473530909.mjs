import React from "file:///Users/tommyvedvik/Dev/dsgn/node_modules/react/index.js";
const meta = {
  "name": "composite",
  "type": "image",
  "size": {
    "width": 1200,
    "height": 800
  },
  "props": {
    "title": "string",
    "qrUrl": "string"
  }
};
function Composite({ tw, template, title, qrUrl }) {
  return /* @__PURE__ */ React.createElement("div", { style: tw("flex w-full h-full bg-gray-100") }, /* @__PURE__ */ React.createElement("div", { style: tw("flex-1 flex flex-col justify-center p-12") }, /* @__PURE__ */ React.createElement("h1", { style: tw("text-5xl font-bold text-gray-900 mb-4") }, title), /* @__PURE__ */ React.createElement("p", { style: tw("text-xl text-gray-600 mb-8") }, "This template embeds another template using the template() helper"), /* @__PURE__ */ React.createElement("div", { style: tw("text-sm text-gray-500") }, "Composite Template Test")), /* @__PURE__ */ React.createElement("div", { style: tw("w-96 flex items-center justify-center bg-white border-l border-gray-200") }, template("qr-code", { url: qrUrl, title: "Scan Me" })));
}
export {
  Composite as default,
  meta
};
