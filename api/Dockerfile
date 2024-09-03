FROM node:alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .
ENV TZ="Europe/Berlin"
EXPOSE ${API_PORT}

CMD ["npm", "run", "start"]