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

FROM base AS deps
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts --filter mpxappointment-booking...

FROM deps AS build
COPY packages/booking/ ./packages/booking/
WORKDIR /app/packages/booking
RUN pnpm --filter @mr-pixel-kg/booking dev:prepare && pnpm nuxt build

FROM node:${NODE_VERSION}-alpine AS production

RUN apk add --no-cache tini wget

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nuxtjs --ingroup nodejs

WORKDIR /app

COPY --from=build --chown=nuxtjs:nodejs /app/packages/booking/.output .output

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/_health/liveness || exit 1

LABEL org.opencontainers.image.source="https://github.com/mr-pixel-kg/mpxappointment" \
      org.opencontainers.image.description="mpXappointment Booking Frontend (SSR)" \
      org.opencontainers.image.licenses="MIT"

USER nuxtjs

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["sh", "-c", "export NUXT_API_BASE_URL=${BOOKING_API_URL} && export NUXT_PUBLIC_API_BASE_URL=${BOOKING_PUBLIC_API_URL} && export NUXT_PUBLIC_SITE_URL=${BOOKING_SITE_URL} && export NUXT_BOOKING_REGISTRY_SECRET=${BOOKING_REGISTRY_SECRET:-} && export NUXT_BOOKING_REGISTRY_ENABLED=${BOOKING_REGISTRY_ENABLED:-false} && node .output/server/index.mjs"]
