FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm i --omit=dev
COPY relay.js injector.js ./
EXPOSE 8080
CMD ["node", "relay.js"]
