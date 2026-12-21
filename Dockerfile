# Production image for Cloud Run. Built by `gcloud run deploy --source .` (see scripts/deploy.sh).
# node:sqlite needs Node 22.13 or later.
FROM litestream/litestream:0.5.21 AS litestream

FROM node:26-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:26-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# public/ is empty and untracked today; make sure it exists so the copy below works.
RUN mkdir -p public && npm run build

FROM node:26-slim AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=8080
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
COPY --from=litestream /usr/local/bin/litestream /usr/local/bin/litestream
COPY docker/litestream.yml /etc/litestream.yml
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
# The SQLite database lives here. Cloud Run's disk is in memory, so on a new instance Litestream restores it
# from Cloud Storage (docker/entrypoint.sh); otherwise the app creates it on first request.
RUN mkdir -p data && chown -R node:node data
USER node
EXPOSE 8080
CMD ["entrypoint.sh"]
