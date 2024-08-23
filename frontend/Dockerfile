# Dockerfile for production
FROM node:lts-alpine

ARG VUE_APP_API_URL


ENV VUE_APP_API_URL=$VUE_APP_API_URL


RUN npm install -g http-server

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

RUN npm run build

EXPOSE 8080
CMD [ "http-server", "dist" ]