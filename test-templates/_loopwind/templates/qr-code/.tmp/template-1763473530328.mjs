import React from "file:///Users/tommyvedvik/Dev/dsgn/node_modules/react/index.js";
const meta = {
  "name": "qr-code",
  "type": "image",
  "size": {
    "width": 800,
    "height": 800
  },
  "props": {
    "url": "string",
    "title": "string"
  }
};
function QRCode({ tw, qr, url, title }) {
  return /* @__PURE__ */ React.createElement("div", { style: tw("flex flex-col items-center justify-center w-full h-full bg-white p-12") }, /* @__PURE__ */ React.createElement("h1", { style: tw("text-4xl font-bold text-gray-900 mb-8") }, title), /* @__PURE__ */ React.createElement(
    "img",
    {
      src: qr(url, {
        width: 400,
        margin: 2,
        color: { dark: "#1a1a1a", light: "#ffffff" }
      }),
      style: tw("w-96 h-96")
    }
  ), /* @__PURE__ */ React.createElement("p", { style: tw("text-xl text-gray-600 mt-8") }, url));
}
export {
  QRCode as default,
  meta
};
