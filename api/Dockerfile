
FROM oven/bun:alpine AS deps
WORKDIR /usr/src/app

COPY package.json bun.lockb ./

RUN --mount=type=cache,id=bun,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

FROM node:22-alpine3.20 AS builder
WORKDIR /usr/src/app

ARG VERSION=unknown
ENV APP_VERSION=${VERSION}

COPY --from=deps /usr/src/app/node_modules ./node_modules
COPY . .

RUN npm run build

FROM oven/bun:alpine AS prod-deps
WORKDIR /usr/src/app

COPY package.json bun.lockb ./

RUN --mount=type=cache,id=bun-prod,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --production

FROM node:22-alpine3.20 AS runner
WORKDIR /usr/src/app

ARG VERSION=unknown
ENV APP_VERSION=${VERSION}

RUN apk add --no-cache tini && \
    addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

COPY --from=prod-deps --chown=nodejs:nodejs /usr/src/app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /usr/src/app/dist ./dist
COPY --chown=nodejs:nodejs package.json ./

USER nodejs

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/metrics/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

EXPOSE 3000

ENTRYPOINT ["/sbin/tini", "-g", "--"]
CMD ["node", "--enable-source-maps", "--max-old-space-size=512", "dist/main.js"]