FROM node:22-alpine

WORKDIR /app

# context build = root repo, jadi path diawali nama folder service
COPY project_service/package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

# schema prisma shared (di root) -> generate client
COPY prisma ./prisma
COPY shared/jwt-public.pem ./shared/jwt-public.pem
RUN npx prisma generate

COPY project_service/src ./src

USER node

EXPOSE 3003

CMD ["node", "src/server.js"]
