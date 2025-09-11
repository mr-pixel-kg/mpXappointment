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
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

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

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD curl -f http://localhost/ || exit 1
CMD ["nginx", "-g", "daemon off;"]