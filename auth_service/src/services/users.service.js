const prisma = require('../config/db');

const select = {
  id: true,
  username: true,
  displayName: true,
  email: true,
  createdAt: true,
};

async function findByEmail(email) {
  return prisma.user.findUnique({ where: { email } });
}

async function findByUsername(username) {
  return prisma.user.findUnique({ where: { username } });
}

async function findById(id) {
  const user = await prisma.user.findUnique({ where: { id }, select: { ...select, dateOfBirth: true } });
  if (!user) return null;
  const { dateOfBirth, ...safeUser } = user;
  return { ...safeUser, hasDateOfBirth: Boolean(dateOfBirth) };
}

async function findForAuth(id) {
  return prisma.user.findUnique({ where: { id } });
}

async function create(data) {
  const user = await prisma.user.create({ data, select });
  return { ...user, hasDateOfBirth: Boolean(data.dateOfBirth) };
}

async function update(id, data) {
  return prisma.user.update({ where: { id }, data, select });
}

module.exports = { findByEmail, findByUsername, findById, findForAuth, create, update };
