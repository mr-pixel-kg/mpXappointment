
FROM node:24-alpine3.20 AS deps
WORKDIR /usr/src/app

COPY package.json yarn.lock ./

RUN --mount=type=cache,id=yarn,target=/root/.yarn \
    --mount=type=cache,id=yarn-cache,target=/usr/local/share/.cache/yarn \
    --mount=type=cache,id=node-modules,target=/usr/src/app/node_modules \
    yarn install --frozen-lockfile --network-timeout 100000 && \
    cp -R node_modules /tmp/node_modules_cache

FROM node:24-alpine3.20 AS builder
WORKDIR /usr/src/app

COPY --from=deps /tmp/node_modules_cache ./node_modules

COPY . .

RUN yarn build

FROM node:24-alpine3.20 AS prod-deps
WORKDIR /usr/src/app

COPY package.json yarn.lock ./

RUN --mount=type=cache,id=yarn-prod,target=/root/.yarn \
    --mount=type=cache,id=yarn-cache-prod,target=/usr/local/share/.cache/yarn \
    yarn install --production --frozen-lockfile --ignore-scripts --network-timeout 100000

FROM node:24-alpine3.20 AS runner
WORKDIR /usr/src/app

RUN apk add --no-cache tini && \
    addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

COPY --from=prod-deps --chown=nodejs:nodejs /usr/src/app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /usr/src/app/dist ./dist
COPY --from=builder --chown=nodejs:nodejs /usr/src/app/src/mail/templates ./src/mail/templates
COPY --chown=nodejs:nodejs package.json ./

USER nodejs

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/metrics/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

EXPOSE 3000

ENTRYPOINT ["/sbin/tini", "-g", "--"]
CMD ["node", "--enable-source-maps", "--max-old-space-size=512", "dist/src/main.js"]