# loopwind render container: the real CLI, nothing else.
FROM node:20-slim

ENV NODE_ENV=production
WORKDIR /app

# ffmpeg (libx264) encodes MP4 ~4x faster than the CLI's built-in WASM encoder.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg \
  && rm -rf /var/lib/apt/lists/*

# loopwind.tgz is `npm pack` of this repo (see scripts/pack.sh).
# Installing inside the image gives Linux builds of native deps (sharp).
COPY loopwind.tgz ./
# @resvg/resvg-js: native SVG rasterizer, 3-4x faster than the WASM build the CLI falls back to.
RUN npm init -y >/dev/null && npm install --omit=dev ./loopwind.tgz @resvg/resvg-js@2 && rm loopwind.tgz

COPY server.mjs ./

EXPOSE 8080
CMD ["node", "server.mjs"]
