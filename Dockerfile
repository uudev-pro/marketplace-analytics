FROM node:24-slim AS base
WORKDIR /app
ENV NODE_ENV=production

FROM base AS build
# The Prisma schema engine needs OpenSSL.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/* \
  && corepack enable
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm fetch
COPY . .
RUN pnpm install --frozen-lockfile --offline --prod=false
RUN pnpm build
RUN pnpm --filter @analytics/api deploy --prod --legacy /out/api

FROM base AS api
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV CHECKPOINT_DISABLE=1
COPY --from=build --chown=node:node /out/api ./
USER node
EXPOSE 3001
# Migrations and demo data are applied on every start; both do nothing when already in place.
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && node dist/seed.js && exec node dist/main.js"]

FROM base AS web
COPY --from=build --chown=node:node /app/apps/web/.output ./
USER node
EXPOSE 3000
CMD ["node", "server/index.mjs"]
