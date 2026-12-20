const fs = require('node:fs/promises');
const path = require('node:path');
const { asyncHandler } = require('../middlewares/error.middleware');
const prisma = require('../config/db');

const uploadDir = process.env.UPLOAD_DIR || path.resolve(process.cwd(), 'uploads');
function uploadPath(filename) {
  return path.join(uploadDir, filename);
}

function isCertificateImage(url) {
  return typeof url === 'string' && /^\/profile\/certifications\/media\/[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(url);
}

function validImage(mimetype, bytes) {
  return (mimetype === 'image/jpeg' && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)
    || (mimetype === 'image/png' && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
    || (mimetype === 'image/webp' && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP')
    || (mimetype === 'image/gif' && /^GIF8[79]a$/.test(bytes.toString('ascii', 0, 6)));
}

function parseTextField(value, maxLength, required = false) {
  if (typeof value !== 'string' || value.length > maxLength || (required && !value.trim())) return null;
  return value.trim();
}

const listMine = asyncHandler(async (req, res) => {
  const certifications = await prisma.certification.findMany({ where: { userId: req.auth.sub }, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }] });
  res.json({ success: true, data: certifications });
});

const create = asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'Foto sertifikasi wajib diunggah.' });
  const title = parseTextField(req.body?.title, 200, true);
  const description = parseTextField(req.body?.description ?? '', 5000);
  if (title === null || description === null) {
    await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ success: false, message: 'Judul wajib diisi (maksimal 200 karakter) dan deskripsi maksimal 5000 karakter.' });
  }

  const bytes = await fs.readFile(req.file.path);
  if (!validImage(req.file.mimetype, bytes)) {
    await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ success: false, message: 'Isi file tidak sesuai dengan format gambar.' });
  }

  try {
    const certification = await prisma.certification.create({
      data: { userId: req.auth.sub, title, description: description || null, imageUrl: `/profile/certifications/media/${path.basename(req.file.filename)}` },
    });
    res.status(201).json({ success: true, data: certification });
  } catch (error) {
    await fs.unlink(req.file.path).catch(() => {});
    throw error;
  }
});

const update = asyncHandler(async (req, res) => {
  let uploadedFilename;
  let imageUrl;
  if (req.file) {
    uploadedFilename = path.basename(req.file.filename);
    const bytes = await fs.readFile(req.file.path);
    if (!validImage(req.file.mimetype, bytes)) {
      await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ success: false, message: 'Isi file tidak sesuai dengan format gambar.' });
    }
    imageUrl = `/profile/certifications/media/${uploadedFilename}`;
  }

  const data = {};
  if (Object.hasOwn(req.body || {}, 'title')) {
    const title = parseTextField(req.body.title, 200, true);
    if (title === null) {
      if (req.file) await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ success: false, message: 'Judul wajib diisi dan maksimal 200 karakter.' });
    }
    data.title = title;
  }
  if (Object.hasOwn(req.body || {}, 'description')) {
    const description = parseTextField(req.body.description, 5000);
    if (description === null) {
      if (req.file) await fs.unlink(req.file.path).catch(() => {});
      return res.status(400).json({ success: false, message: 'Deskripsi maksimal 5000 karakter.' });
    }
    data.description = description || null;
  }
  if (imageUrl) data.imageUrl = imageUrl;
  if (!Object.keys(data).length) {
    if (req.file) await fs.unlink(req.file.path).catch(() => {});
    return res.status(400).json({ success: false, message: 'Tidak ada perubahan sertifikasi.' });
  }

  try {
    const existing = await prisma.certification.findFirstOrThrow({ where: { id: req.params.id, userId: req.auth.sub } });
    const certification = await prisma.certification.update({ where: { id: existing.id }, data });
    if (imageUrl && isCertificateImage(existing.imageUrl)) await fs.unlink(uploadPath(path.basename(existing.imageUrl))).catch(() => {});
    res.json({ success: true, data: certification });
  } catch (error) {
    if (req.file) await fs.unlink(req.file.path).catch(() => {});
    throw error;
  }
});

const remove = asyncHandler(async (req, res) => {
  const certification = await prisma.certification.findFirstOrThrow({ where: { id: req.params.id, userId: req.auth.sub } });
  await prisma.certification.delete({ where: { id: certification.id } });
  if (isCertificateImage(certification.imageUrl)) await fs.unlink(uploadPath(path.basename(certification.imageUrl))).catch(() => {});
  res.status(204).send();
});

module.exports = { listMine, create, update, remove };
