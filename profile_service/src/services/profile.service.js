const prisma = require('../config/db');

async function findMine(userId) {
  return prisma.profile.findUnique({ where: { userId } });
}

async function upsertMine(userId, data) {
  return prisma.profile.upsert({
    where: { userId },
    create: { ...data, userId },
    update: data,
  });
}

async function removeMine(userId) {
  return prisma.profile.deleteMany({ where: { userId } });
}

module.exports = { findMine, upsertMine, removeMine };
