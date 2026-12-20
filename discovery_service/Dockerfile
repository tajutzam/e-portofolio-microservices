FROM node:22-alpine

WORKDIR /app

COPY discovery_service/package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

COPY prisma ./prisma
RUN npx prisma generate

COPY discovery_service/src ./src

USER node

EXPOSE 3006

CMD ["node", "src/server.js"]
