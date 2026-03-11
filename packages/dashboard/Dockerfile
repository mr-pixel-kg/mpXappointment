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
    pnpm install --frozen-lockfile --ignore-scripts --filter mpxappointment-dashboard

FROM deps AS build
COPY packages/dashboard/ ./packages/dashboard/
WORKDIR /app/packages/dashboard
RUN pnpm build

FROM nginx:alpine AS production

RUN apk add --no-cache tini wget bash

COPY --from=build /app/packages/dashboard/dist /usr/share/nginx/html
COPY packages/dashboard/nginx.conf /etc/nginx/conf.d/default.conf

WORKDIR /usr/share/nginx/html

RUN chmod +x vite-envs.sh

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost/ || exit 1

LABEL org.opencontainers.image.source="https://github.com/mr-pixel-kg/mpxappointment" \
      org.opencontainers.image.description="mpXappointment Dashboard Frontend" \
      org.opencontainers.image.licenses="MIT"

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["sh", "-c", "bash ./vite-envs.sh && nginx -g 'daemon off;'"]
