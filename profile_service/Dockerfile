FROM node:22-alpine

WORKDIR /app

# context build = root repo, jadi path diawali nama folder service
COPY profile_service/package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

# schema prisma shared (di root) -> generate client
COPY prisma ./prisma
COPY shared/jwt-public.pem ./shared/jwt-public.pem
RUN npx prisma generate

COPY profile_service/src ./src
RUN mkdir -p /app/uploads && chown -R node:node /app/uploads

USER node

EXPOSE 3002

CMD ["node", "src/server.js"]
