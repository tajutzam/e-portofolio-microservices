const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const { asyncHandler } = require('../middlewares/error.middleware');
const usersService = require('../services/users.service');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernamePattern = /^[a-zA-Z0-9_]{3,30}$/;
const passwordValid = (value) => typeof value === 'string' && value.length >= 12 && Buffer.byteLength(value, 'utf8') <= 72;
const validDateOfBirth = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
    && value <= new Date().toISOString().slice(0, 10);
};
const privateKeyPath = process.env.JWT_PRIVATE_KEY_PATH || path.resolve(__dirname, '../../../secrets/jwt-private.pem');
const privateKey = fs.readFileSync(privateKeyPath, 'utf8');

const issueToken = (user) => jwt.sign({ tv: user.tokenVersion || 0 }, privateKey, {
  subject: user.id,
  expiresIn: '15m',
  issuer: 'e-portofolio-auth',
  audience: 'e-portofolio-api',
  algorithm: 'RS256',
});

const register = asyncHandler(async (req, res) => {
  const { username, email, password, dateOfBirth } = req.body || {};
  if (typeof username !== 'string' || !usernamePattern.test(username.trim())) {
    return res.status(400).json({ success: false, message: 'Username wajib 3-30 karakter (huruf, angka, underscore).' });
  }
  if (typeof email !== 'string' || !emailPattern.test(email) || email.length > 254) {
    return res.status(400).json({ success: false, message: 'Email tidak valid.' });
  }
  if (!passwordValid(password)) {
    return res.status(400).json({ success: false, message: 'Password minimal 12 karakter.' });
  }
  if (!validDateOfBirth(dateOfBirth)) return res.status(400).json({ success: false, message: 'Tanggal lahir tidak valid.' });

  const normalizedEmail = email.trim().toLowerCase();
  const normalizedUsername = username.trim();
  const [existingEmail, existingUsername] = await Promise.all([
    usersService.findByEmail(normalizedEmail),
    usersService.findByUsername(normalizedUsername),
  ]);
  if (existingEmail) return res.status(409).json({ success: false, message: 'Email sudah terdaftar.' });
  if (existingUsername) return res.status(409).json({ success: false, message: 'Username sudah digunakan.' });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await usersService.create({ username: normalizedUsername, displayName: normalizedUsername, email: normalizedEmail, passwordHash, dateOfBirth: new Date(`${dateOfBirth}T00:00:00.000Z`) });
  return res.status(201).json({ success: true, data: { user, token: issueToken(user), tokenType: 'Bearer', expiresIn: 900 } });
});

const login = asyncHandler(async (req, res) => {
  const { email, username, password } = req.body || {};
  if (typeof password !== 'string') return res.status(400).json({ success: false, message: 'Password wajib diisi.' });

  let user = null;
  if (typeof email === 'string' && email.trim()) {
    user = await usersService.findByEmail(email.trim().toLowerCase());
  } else if (typeof username === 'string' && username.trim()) {
    user = await usersService.findByUsername(username.trim());
  } else {
    return res.status(400).json({ success: false, message: 'Email atau username wajib diisi.' });
  }

  const valid = user && await bcrypt.compare(password, user.passwordHash);
  if (!valid) return res.status(401).json({ success: false, message: 'Kredensial tidak valid.' });

  const { passwordHash, tokenVersion, dateOfBirth, ...safeUser } = user;
  return res.json({ success: true, data: { user: { ...safeUser, hasDateOfBirth: Boolean(dateOfBirth) }, token: issueToken(user), tokenType: 'Bearer', expiresIn: 900 } });
});

const me = asyncHandler(async (req, res) => {
  const user = await usersService.findById(req.auth.sub);
  if (!user) return res.status(401).json({ success: false, message: 'Akun tidak ditemukan.' });
  return res.json({ success: true, data: user });
});

const requestPasswordReset = asyncHandler(async (req, res) => {
  const { email, dateOfBirth, newPassword } = req.body || {};
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!emailPattern.test(normalizedEmail) || normalizedEmail.length > 254 || !validDateOfBirth(dateOfBirth) || !passwordValid(newPassword)) {
    return res.status(400).json({ success: false, message: 'Email, tanggal lahir, atau password baru tidak valid.' });
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await prisma.user.updateMany({
    where: { email: normalizedEmail, dateOfBirth: new Date(`${dateOfBirth}T00:00:00.000Z`) },
    data: { passwordHash, tokenVersion: { increment: 1 } },
  });
  return res.json({ success: true, message: 'Jika email dan tanggal lahir cocok, password berhasil diatur ulang. Silakan coba masuk.' });
});

const updateDateOfBirth = asyncHandler(async (req, res) => {
  const { dateOfBirth } = req.body || {};
  if (!validDateOfBirth(dateOfBirth)) return res.status(400).json({ success: false, message: 'Tanggal lahir tidak valid.' });
  const result = await prisma.user.updateMany({ where: { id: req.auth.sub, dateOfBirth: null }, data: { dateOfBirth: new Date(`${dateOfBirth}T00:00:00.000Z`) } });
  if (!result.count) return res.status(409).json({ success: false, message: 'Tanggal lahir akun sudah ditetapkan dan tidak dapat diubah.' });
  return res.json({ success: true, data: { dateOfBirth } });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!passwordValid(newPassword)) return res.status(400).json({ success: false, message: 'Password baru minimal 12 karakter.' });
  const user = await usersService.findForAuth(req.auth.sub);
  if (!user || typeof currentPassword !== 'string' || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return res.status(400).json({ success: false, message: 'Password saat ini salah.' });
  }
  const passwordHash = await bcrypt.hash(newPassword, 12);
  await usersService.update(user.id, { passwordHash, tokenVersion: (user.tokenVersion || 0) + 1 });
  return res.json({ success: true, message: 'Password berhasil diubah. Silakan login kembali.' });
});

module.exports = { register, login, me, changePassword, requestPasswordReset, updateDateOfBirth };
