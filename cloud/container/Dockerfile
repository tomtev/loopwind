# loopwind render container: the real CLI, nothing else.
FROM node:20-slim

ENV NODE_ENV=production
WORKDIR /app

# loopwind.tgz is `npm pack` of this repo (see scripts/pack.sh).
# Installing inside the image gives Linux builds of native deps (sharp).
COPY loopwind.tgz ./
RUN npm init -y >/dev/null && npm install --omit=dev ./loopwind.tgz && rm loopwind.tgz

COPY server.mjs ./

EXPOSE 8080
CMD ["node", "server.mjs"]
