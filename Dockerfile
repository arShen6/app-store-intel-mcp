FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY bin ./bin
COPY src ./src
ENTRYPOINT ["node", "bin/cli.js"]
