# loopwind render container: the real CLI, nothing else.
FROM node:20-slim

ENV NODE_ENV=production
# The container has no direct internet: HTTPS downloads go through the Worker (src/lib/egress.ts),
# which intercepts them with this Cloudflare-provided CA.
ENV NODE_EXTRA_CA_CERTS=/etc/cloudflare/certs/cloudflare-containers-ca.crt
WORKDIR /app

# ffmpeg (libx264) encodes MP4 ~4x faster than the CLI's built-in WASM encoder.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg \
  && rm -rf /var/lib/apt/lists/*

# loopwind.tgz is `npm pack` of this repo (see scripts/pack.sh).
# Installing inside the image gives Linux builds of native deps (sharp, Takumi).
COPY loopwind.tgz ./
RUN npm init -y >/dev/null && npm install --omit=dev ./loopwind.tgz && rm loopwind.tgz

COPY server.mjs warm.mjs ./

EXPOSE 8080
CMD ["node", "server.mjs"]
