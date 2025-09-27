############################
# 1) Dependencies (cached)
############################
FROM node:24-alpine AS deps
WORKDIR /app

# Enable yarn
RUN corepack enable

COPY package.json yarn.lock ./

# Use BuildKit-Cache for fast rebuilds
RUN --mount=type=cache,target=/root/.yarn \
    --mount=type=cache,target=/usr/local/share/.cache/yarn \
    yarn install --immutable

############################
# 2) Build
############################
FROM node:24-alpine AS builder
WORKDIR /app

# Build-time Env (Vite reads import.meta.env.* at build time)
# If not provided, it can be set dynamically when staring container with ENV variable
ARG MPXAPPOINTMENT_API_URL="MPXAPPOINTMENT_API_URL"
ENV VITE_API_BASE_URL=$MPXAPPOINTMENT_API_URL

COPY --from=deps /app/ ./
COPY . .

RUN yarn build

############################
# 3) Runtime (only static files)
############################
FROM nginx:alpine AS runner

# Add curl for healthcheck
RUN apk add --no-cache curl

# Copy app
RUN rm -rf /usr/share/nginx/html/*
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy Nginx-Config
COPY ./docker/nginx.conf /etc/nginx/conf.d/default.conf

# Add script to set environment variables like VITE_API_BASE_URL dynamically at runtime
COPY ./docker/env.sh /docker-entrypoint.d/env.sh
RUN dos2unix /docker-entrypoint.d/env.sh
RUN chmod +x /docker-entrypoint.d/env.sh

# Where your built files live in the container
ENV ASSET_DIR=/usr/share/nginx/html
# Prefix used for placeholder detection
ENV APP_PREFIX=MPXAPPOINTMENT_

# API_BASE_URL build argument (default: <localhost>/api)
ENV API_BASE_URL=/api

# Real values for your frontend to consume
ENV MPXAPPOINTMENT_API_URL=$API_BASE_URL
#Replacing MPXAPPOINTMENT_API_URL --> /api (default) or ENV MPXAPPOINTMENT_API_URL when set

EXPOSE 80

HEALTHCHECK --interval=5s --timeout=2s --start-period=3s --retries=2 \
    CMD curl -f --max-time 1 --connect-timeout 1 http://localhost/ || exit 1

RUN nginx -t

ENTRYPOINT ["/docker-entrypoint.sh"]
CMD ["nginx", "-g", "daemon off;"]