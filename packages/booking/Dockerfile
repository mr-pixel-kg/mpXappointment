# syntax=docker/dockerfile:1

ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine3.21 AS base

WORKDIR /app
ENV CI=true
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@10.30.1 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/booking/package.json ./packages/booking/
COPY packages/booking/module/package.json ./packages/booking/module/

FROM base AS deps
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts --filter mpxappointment-booking...

FROM deps AS build
COPY packages/booking/ ./packages/booking/
WORKDIR /app
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts --filter mpxappointment-booking... \
    && cd packages/booking/module && pnpm dev:prepare \
    && cd /app && pnpm install --frozen-lockfile --ignore-scripts --filter mpxappointment-booking...
WORKDIR /app/packages/booking/module
RUN pnpm build:embed
WORKDIR /app/packages/booking
RUN pnpm nuxt build

FROM node:${NODE_VERSION}-alpine3.21 AS production

RUN apk add --no-cache tini wget && \
    addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nuxtjs --ingroup nodejs

WORKDIR /app

COPY --from=build --chown=nuxtjs:nodejs /app/packages/booking/.output .output
COPY --chown=nuxtjs:nodejs packages/booking/entrypoint.sh /app/entrypoint.sh
RUN chmod +x /app/entrypoint.sh

ENV NODE_ENV=production

USER nuxtjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/_health/liveness || exit 1

LABEL org.opencontainers.image.source="https://github.com/mr-pixel-kg/mpxappointment" \
      org.opencontainers.image.description="mpXappointment Booking Frontend (SSR)" \
      org.opencontainers.image.licenses="MIT"

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["/app/entrypoint.sh"]
