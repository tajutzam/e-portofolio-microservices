FROM node:22-alpine

WORKDIR /app

# context build = root repo, jadi path diawali nama folder service
COPY api_gateway/package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

COPY api_gateway/src ./src

USER node

EXPOSE 3000

CMD ["node", "src/server.js"]
