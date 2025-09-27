############################
# Stage: Base
############################
FROM node:24-alpine3.20 AS base

ENV NODE_ENV=production \
    FORCE_COLOR=1
WORKDIR /usr/src/app

############################
# Stage: Build dependencies
############################
FROM base AS deps
WORKDIR /usr/src/app

# Install build dependencies if native modules need compilation
# RUN apk add --no-cache python3 make g++

COPY package.json yarn.lock ./
# Use BuildKit cache mount for yarn cache
RUN --mount=type=cache,id=yarn-cache,target=/usr/local/share/.cache/yarn \
    yarn install --frozen-lockfile --network-timeout 100000


############################
# Stage: Build the app
############################
FROM base AS build
WORKDIR /usr/src/app

# Copy dependencies from deps stage
COPY --from=deps /usr/src/app/node_modules ./node_modules
# Copy source code
COPY package.json tsconfig*.json nest-cli.json ./
COPY src ./src

# Build the application
RUN yarn build && \
    # Clean up unnecessary files after build
    rm -rf src/**/*.spec.ts src/**/*.test.ts


############################
# Stage: Production dependencies
############################
FROM base AS prod-deps
WORKDIR /usr/src/app

COPY package.json yarn.lock ./
# Use BuildKit cache mount and install only production dependencies
RUN --mount=type=cache,id=yarn-prod-cache,target=/usr/local/share/.cache/yarn \
    yarn install --frozen-lockfile --production=true --ignore-scripts --network-timeout 100000 && \
    # Clean yarn cache
    yarn cache clean


############################
# Stage: Production image
############################
FROM node:24-alpine3.20 AS runner
ENV NODE_ENV=production
WORKDIR /usr/src/app

# Install tini for proper signal handling
RUN apk add --no-cache tini && \
    # Create non-root user
    addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# Copy production dependencies
COPY --from=prod-deps --chown=nodejs:nodejs /usr/src/app/node_modules ./node_modules
# Copy built application
COPY --from=build --chown=nodejs:nodejs /usr/src/app/dist ./dist
# Copy email templates (if they exist)
COPY --from=build --chown=nodejs:nodejs /usr/src/app/src/mail/templates ./src/mail/templates 2>/dev/null || true
# Copy package.json for reference
COPY --chown=nodejs:nodejs package.json ./

# Switch to non-root user
USER nodejs

# Health check with proper timeout and retries
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/metrics/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

EXPOSE 3000

# Use tini to handle signals properly
ENTRYPOINT ["/sbin/tini", "-g", "--"]
CMD ["node", "--enable-source-maps", "--max-old-space-size=512", "dist/main.js"]