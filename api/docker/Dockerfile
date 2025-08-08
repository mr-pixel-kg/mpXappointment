FROM node:22-alpine

WORKDIR /usr/src/app
ENV FORCE_COLOR=1

COPY package*.json yarn.lock ./

RUN apk update && apk add --no-cache build-base python3 && \
    yarn install --frozen-lockfile && \
    yarn add sharp --ignore-engines && \
    yarn rebuild sharp

COPY . .

RUN yarn build

CMD ["node", "dist/main"]
