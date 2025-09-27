############################
# Stage: Base
############################
FROM node:24-alpine AS base

ENV NODE_ENV=production \
    FORCE_COLOR=1
WORKDIR /usr/src/app

############################
# Stage: Build dependencies
############################
FROM node:24-alpine AS deps
WORKDIR /usr/src/app

# Falls native Module kompiliert werden müssen (z.B. bcrypt, sharp), dann auskommentieren:
# RUN apk add --no-cache python3 make g++

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile


############################
# Stage: Build the app
############################
FROM node:24-alpine AS build
WORKDIR /usr/src/app
COPY --from=deps /usr/src/app/node_modules ./node_modules
COPY . .
RUN yarn build


############################
# Stage: Production dependencies
############################
FROM node:24-alpine AS prod-deps
WORKDIR /usr/src/app
COPY package.json yarn.lock ./
RUN --mount=type=cache,id=yarn-cache,target=/usr/local/share/.cache/yarn \
    yarn install --frozen-lockfile --production=true --ignore-scripts


############################
# Stage: Production image
############################
FROM node:24-alpine AS runner
ENV NODE_ENV=production
WORKDIR /usr/src/app

RUN apk add --no-cache tini

COPY --from=prod-deps /usr/src/app/node_modules ./node_modules
COPY --from=build     /usr/src/app/dist         ./dist
COPY --from=build     /usr/src/app/src/mail/templates ./src/mail/templates
COPY package.json ./

RUN chown -R node:node /usr/src/app

USER node
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
    CMD node -e "require('http').get('http://localhost:${API_PORT}/metrics/health', (res) => process.exit(res.statusCode === 200 ? 0 : 1))"

EXPOSE 3000

ENTRYPOINT ["/sbin/tini", "-g", "--"]
CMD ["node", "--enable-source-maps", "dist/main.js"]
