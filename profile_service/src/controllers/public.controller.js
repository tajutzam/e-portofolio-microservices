const { asyncHandler } = require('../middlewares/error.middleware');
const prisma = require('../config/db');
const path = require('node:path');

function uploadPath(filename) {
  return path.join(process.env.UPLOAD_DIR || path.resolve(process.cwd(), 'uploads'), filename);
}

const getPortfolio = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { username: req.params.username },
    select: {
      id: true,
      username: true,
      displayName: true,
      profile: { select: { displayName: true, headline: true, bio: true, location: true, education: true, occupation: true, avatarUrl: true } },
      certifications: { orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], select: { id: true, title: true, description: true, imageUrl: true, createdAt: true } },
      projects: { where: { visibility: 'public' }, orderBy: { updatedAt: 'desc' }, select: { id: true, name: true, description: true, status: true, techStack: true, repoUrl: true, demoUrl: true, startDate: true, endDate: true, createdAt: true, updatedAt: true } },
    },
  });
  if (!user) return res.status(404).json({ success: false, message: 'Portofolio tidak ditemukan.' });
  const { projects, certifications, ...account } = user;
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    success: true,
    data: {
      profile: { username: account.username, displayName: account.profile?.displayName || account.displayName || account.username, headline: account.profile?.headline, bio: account.profile?.bio, location: account.profile?.location, education: account.profile?.education, occupation: account.profile?.occupation, avatarUrl: account.profile?.avatarUrl },
      projects,
      certifications,
    },
  });
});

const getCertificationImage = asyncHandler(async (req, res) => {
  const filename = req.params.filename;
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(filename)) return res.status(404).end();
  const imageUrl = `/profile/certifications/media/${filename}`;
  const certification = await prisma.certification.findFirst({ where: { imageUrl }, select: { id: true } });
  if (!certification) return res.status(404).json({ success: false, message: 'Foto sertifikasi tidak ditemukan.' });
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.type(path.extname(filename));
  res.sendFile(uploadPath(filename));
});

module.exports = { getPortfolio, getCertificationImage };
