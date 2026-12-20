FROM node:22-alpine

WORKDIR /app

COPY prisma ./prisma

RUN npm install --no-save prisma@^6 && npm cache clean --force

# jalankan migration lalu keluar
CMD ["npx", "prisma", "migrate", "deploy"]
