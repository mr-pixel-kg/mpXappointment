FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

EXPOSE ${SLACK_PORT}

CMD ["npm", "run", "start"]