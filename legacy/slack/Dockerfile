FROM node:20-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install
ENV FORCE_COLOR=1

COPY . .

EXPOSE ${SLACK_PORT}

CMD ["npm", "run", "start"]