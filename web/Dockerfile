############################
# 1) Dependencies (cached)
############################
FROM node:24-alpine3.20 AS deps
WORKDIR /app

# Enable yarn
RUN corepack enable

COPY package.json yarn.lock ./

# Use BuildKit cache mounts for maximum caching efficiency
RUN --mount=type=cache,target=/root/.yarn \
    --mount=type=cache,target=/usr/local/share/.cache/yarn \
    yarn install --immutable --network-timeout 100000

############################
# 2) Build
############################
FROM node:24-alpine3.20 AS builder
WORKDIR /app

# Build-time environment variables
ARG MPXAPPOINTMENT_API_URL="MPXAPPOINTMENT_API_URL"
ENV VITE_API_BASE_URL=$MPXAPPOINTMENT_API_URL

# Copy dependencies and source code
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY . .

# Build the application with optimizations
RUN yarn build && \
    # Remove source maps and unnecessary files from dist
    find dist -name "*.map" -type f -delete && \
    # Remove test files if any
    find dist -name "*.test.*" -type f -delete && \
    find dist -name "*.spec.*" -type f -delete

############################
# 3) Runtime (optimized nginx)
############################
FROM nginx:1.27-alpine-slim AS runner

# Install necessary tools and clean up in one layer
RUN apk add --no-cache dos2unix && \
    rm -rf /var/cache/apk/*

# Copy built application
RUN rm -rf /usr/share/nginx/html/*
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY ./docker/nginx.conf /etc/nginx/conf.d/default.conf

# Copy and prepare environment script
COPY ./docker/env.sh /docker-entrypoint.d/40-env.sh
RUN dos2unix /docker-entrypoint.d/40-env.sh && \
    chmod +x /docker-entrypoint.d/40-env.sh

# Environment variables
ENV ASSET_DIR=/usr/share/nginx/html
ENV APP_PREFIX=MPXAPPOINTMENT_
ENV API_BASE_URL=/api
ENV MPXAPPOINTMENT_API_URL=$API_BASE_URL

EXPOSE 80

# Optimized health check using nginx status endpoint
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost/ || exit 1

# Verify nginx configuration
RUN nginx -t

ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]