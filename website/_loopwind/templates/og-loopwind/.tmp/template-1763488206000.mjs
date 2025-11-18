import { jsx, jsxs } from "file:///Users/tommyvedvik/Dev/dsgn/website/node_modules/react/jsx-runtime.js";
const meta = {
  name: "og-loopwind",
  type: "image",
  size: { width: 1200, height: 630 },
  props: {
    title: "string",
    description: "string"
  }
};
function OGLoopwind({ tw, title, description }) {
  return /* @__PURE__ */ jsxs("div", { style: tw("flex flex-row w-full h-full bg-background"), children: [
    /* @__PURE__ */ jsxs("div", { style: tw("flex flex-col justify-between flex-1 p-16"), children: [
      /* @__PURE__ */ jsx("div", { style: tw("flex text-sm text-muted-foreground"), children: "loopwind.dev" }),
      /* @__PURE__ */ jsxs("div", { style: tw("flex flex-col"), children: [
        /* @__PURE__ */ jsx("h1", { style: tw("text-7xl font-bold text-foreground mb-6 leading-tight"), children: title }),
        /* @__PURE__ */ jsx("p", { style: tw("text-3xl text-muted-foreground leading-snug"), children: description })
      ] }),
      /* @__PURE__ */ jsxs("div", { style: tw("flex flex-row items-center gap-4"), children: [
        /* @__PURE__ */ jsx("span", { style: tw("text-6xl"), children: "\u21AB" }),
        /* @__PURE__ */ jsx("span", { style: tw("text-4xl font-semibold bg-linear-to-r from-brand-from to-brand-to bg-clip-text text-transparent"), children: "loopwind" })
      ] })
    ] }),
    /* @__PURE__ */ jsx("div", { style: tw("flex w-1/3 bg-linear-to-br from-brand-from to-brand-to opacity-20") })
  ] });
}
export {
  OGLoopwind as default,
  meta
};
