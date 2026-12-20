const { asyncHandler } = require('../middlewares/error.middleware');
const profileService = require('../services/profile.service');
const prisma = require('../config/db');
const fs = require('fs/promises');
const path = require('path');
const { allowedTypes } = require('../middlewares/upload.middleware');

const allowedFields = ['displayName', 'bio', 'avatarUrl', 'headline', 'location', 'education', 'occupation'];
function pick(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const data = {};
  for (const key of allowedFields) if (Object.hasOwn(body, key)) data[key] = body[key];
  return Object.keys(data).length ? data : null;
}
function isUploadedAvatar(url) {
  return typeof url === 'string' && /^\/profile\/media\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(url);
}
function uploadPath(filename) {
  return path.join(process.env.UPLOAD_DIR || path.resolve(process.cwd(), 'uploads'), filename);
}
function validImage(mimetype, bytes) {
  return (mimetype === 'image/jpeg' && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    || (mimetype === 'image/png' && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
    || (mimetype === 'image/webp' && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP')
    || (mimetype === 'image/gif' && /^GIF8[79]a$/.test(bytes.toString('ascii', 0, 6)));
}
function validate(data, creating = false) {
  if (!data) return 'Request body tidak valid.';
  if (creating && (typeof data.displayName !== 'string' || !data.displayName.trim())) return 'displayName wajib diisi untuk membuat profil.';
  for (const field of allowedFields) {
    if (data[field] !== undefined && data[field] !== null && (typeof data[field] !== 'string' || data[field].length > (field === 'bio' ? 10000 : 500))) return `${field} harus berupa teks dalam batas karakter.`;
  }
  if (data.avatarUrl !== undefined && data.avatarUrl !== null && !/^https?:\/\//i.test(data.avatarUrl) && !isUploadedAvatar(data.avatarUrl)) return 'Foto profil harus diunggah atau menggunakan URL HTTP(S).';
  return null;
}

const getMine = asyncHandler(async (req, res) => {
  const profile = await profileService.findMine(req.auth.sub);
  res.json({ success: true, data: profile });
});
const upsertMine = asyncHandler(async (req, res) => {
  const data = pick(req.body) || {};
  const current = await profileService.findMine(req.auth.sub);
  if (req.file) {
    const bytes = await fs.readFile(req.file.path);
    if (!validImage(req.file.mimetype, bytes)) {
      await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ success: false, message: 'Isi file tidak sesuai dengan format gambar.' });
    }
    data.avatarUrl = `/profile/media/${path.basename(req.file.filename)}`;
  }
  const error = validate(data, !current);
  if (error) {
    if (req.file) await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ success: false, message: error });
  }
  if (!current && typeof data.displayName !== 'string') {
    if (req.file) await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ success: false, message: 'displayName wajib diisi untuk membuat profil.' });
  }
  try {
    const profile = await profileService.upsertMine(req.auth.sub, data);
    if (data.displayName !== undefined) await prisma.user.update({ where: { id: req.auth.sub }, data: { displayName: data.displayName } });
    if (req.file && isUploadedAvatar(current?.avatarUrl)) await fs.unlink(uploadPath(path.basename(current.avatarUrl))).catch(() => {});
    res.status(current ? 200 : 201).json({ success: true, data: profile });
  } catch (err) {
    if (req.file) await fs.unlink(req.file.path).catch(() => {});
    throw err;
  }
});
const removeMine = asyncHandler(async (req, res) => {
  const profile = await profileService.findMine(req.auth.sub);
  await profileService.removeMine(req.auth.sub);
  if (isUploadedAvatar(profile?.avatarUrl)) await fs.unlink(uploadPath(path.basename(profile.avatarUrl))).catch(() => {});
  res.status(204).send();
});
const getAvatarFile = asyncHandler(async (req, res) => {
  const filename = req.params.filename;
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(filename)) return res.status(404).end();
  const profile = await prisma.profile.findFirst({ where: { avatarUrl: `/profile/media/${filename}` }, select: { id: true } });
  if (!profile) return res.status(404).json({ success: false, message: 'Foto profil tidak ditemukan.' });
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.type(path.extname(filename));
  res.sendFile(uploadPath(filename));
});
module.exports = { getMine, upsertMine, removeMine, getAvatarFile };
