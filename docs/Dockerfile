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
    pnpm install --frozen-lockfile --ignore-scripts --filter mpxappointment-docs

FROM deps AS build
ARG GIT_HASH=unknown
ENV GIT_HASH=${GIT_HASH}
COPY docs/ ./docs/
WORKDIR /app/docs
RUN pnpm docs:build

FROM nginx:alpine AS production

RUN apk add --no-cache tini wget

COPY docs/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/docs/.vitepress/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:80/ || exit 1

LABEL org.opencontainers.image.source="https://github.com/mr-pixel-kg/mpxappointment" \
      org.opencontainers.image.description="mpXappointment Documentation" \
      org.opencontainers.image.licenses="MIT"

ENTRYPOINT ["/sbin/tini", "--"]
CMD ["nginx", "-g", "daemon off;"]
