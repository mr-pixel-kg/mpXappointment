# syntax=docker/dockerfile:1

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine AS base

WORKDIR /app
ENV CI=true
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@10.30.1 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/api/package.json ./packages/api/
COPY packages/booking/package.json ./packages/booking/
COPY packages/booking/module/package.json ./packages/booking/module/
COPY packages/dashboard/package.json ./packages/dashboard/
COPY docs/package.json ./docs/

FROM base AS prod-deps
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts --prod --filter mpxappointment-api \
    --config.node-linker=hoisted --config.shamefully-hoist=true

FROM base AS deps
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts --filter mpxappointment-api

FROM deps AS build
COPY packages/api/ ./packages/api/
WORKDIR /app/packages/api
RUN pnpm build

FROM node:${NODE_VERSION}-alpine AS production

RUN apk add --no-cache tini wget

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs

WORKDIR /app

COPY --from=build --chown=nestjs:nodejs /app/packages/api/dist ./dist
COPY --from=prod-deps --chown=nestjs:nodejs /app/node_modules ./node_modules
COPY --from=build --chown=nestjs:nodejs /app/packages/api/package.json ./

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000

USER nestjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health/readiness || exit 1

LABEL org.opencontainers.image.source="https://github.com/mr-pixel-kg/mpxappointment" \
      org.opencontainers.image.description="mpXappointment API Server" \
      org.opencontainers.image.licenses="MIT"

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "--enable-source-maps", "dist/src/main.js"]
