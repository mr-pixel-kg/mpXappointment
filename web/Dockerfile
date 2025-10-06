############################
# 1) Dependencies (cached)
############################
FROM node:24-alpine AS deps
WORKDIR /app
# Enable yarn
RUN corepack enable
COPY package.json yarn.lock ./
# Use BuildKit cache for faster rebuilds
RUN --mount=type=cache,target=/root/.yarn \
    --mount=type=cache,target=/usr/local/share/.cache/yarn \
    yarn install --immutable --frozen-lockfile

############################
# 2) Build
############################
FROM node:24-alpine AS builder
WORKDIR /app

# Build-time Env (Vite reads import.meta.env.* at build time)
# If not provided, it can be set dynamically when staring container with ENV variable
ARG MPXAPPOINTMENT_API_URL="MPXAPPOINTMENT_API_URL"
ARG VERSION=unknown
ENV VITE_API_BASE_URL=$MPXAPPOINTMENT_API_URL
ENV VITE_APP_VERSION=$VERSION

COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package.json ./package.json

COPY . .

RUN yarn build

############################
# 3) Runtime (only static files)
############################
FROM nginx:1.25-alpine AS runner

# Add curl for healthcheck
RUN apk add --no-cache curl dos2unix

# Copy app
RUN rm -rf /usr/share/nginx/html/*
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy and prepare nginx config and scripts in one layer
COPY ./docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY ./docker/env.sh /docker-entrypoint.d/env.sh
RUN dos2unix /docker-entrypoint.d/env.sh && \
    chmod +x /docker-entrypoint.d/env.sh

# Environment variables (unchanged logic)
ENV ASSET_DIR=/usr/share/nginx/html
ENV APP_PREFIX=MPXAPPOINTMENT_
ENV API_BASE_URL=/api
ENV MPXAPPOINTMENT_API_URL=$API_BASE_URL

RUN nginx -t

# Expose port
EXPOSE 80

HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f --max-time 2 --connect-timeout 1 http://localhost/ || exit 1

ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]