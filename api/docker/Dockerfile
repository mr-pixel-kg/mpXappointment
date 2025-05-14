FROM node:22-alpine

WORKDIR /usr/src/app
ENV FORCE_COLOR=1

COPY package*.json ./

RUN apk update && apk add --no-cache build-base python3 && npm install

COPY . .

RUN npm run build

CMD ["node", "dist/main"]
