const { asyncHandler } = require('../middlewares/error.middleware');
const prisma = require('../config/db');

const searchPortfolios = asyncHandler(async (req, res) => {
  const query = String(req.query.q || '').trim().replace(/\s+/g, ' ');
  if (query.length < 2) {
    return res.status(400).json({ success: false, message: 'Masukkan minimal 2 karakter untuk mencari portofolio.' });
  }
  if (query.length > 80) {
    return res.status(400).json({ success: false, message: 'Kata pencarian maksimal 80 karakter.' });
  }

  const parsedLimit = Number.parseInt(req.query.limit, 10);
  const take = Number.isInteger(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 12) : 8;
  const contains = { contains: query, mode: 'insensitive' };

  const users = await prisma.user.findMany({
    where: {
      AND: [{
        OR: [
          { profile: { isNot: null } },
          { projects: { some: { visibility: 'public' } } },
          { certifications: { some: {} } },
        ],
      }, {
        OR: [
          { username: contains },
          { displayName: contains },
          { profile: { is: { displayName: contains } } },
          { profile: { is: { headline: contains } } },
          { profile: { is: { occupation: contains } } },
          { profile: { is: { education: contains } } },
          { profile: { is: { bio: contains } } },
          { projects: { some: { visibility: 'public', OR: [{ name: contains }, { description: contains }, { techStack: { has: query } }] } } },
          { certifications: { some: { OR: [{ title: contains }, { description: contains }] } } },
        ],
      }],
    },
    take: take + 1,
    orderBy: [{ updatedAt: 'desc' }, { username: 'asc' }],
    select: {
      username: true,
      displayName: true,
      updatedAt: true,
      profile: { select: { displayName: true, headline: true, bio: true, location: true, education: true, occupation: true, avatarUrl: true } },
      _count: {
        select: {
          projects: { where: { visibility: 'public' } },
          certifications: true,
        },
      },
    },
  });

  const hasMore = users.length > take;
  const results = users.slice(0, take);
  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
  res.json({
    success: true,
    data: results.map((user) => ({
      username: user.username,
      displayName: user.profile?.displayName || user.displayName || user.username,
      headline: user.profile?.headline || null,
      bio: user.profile?.bio || null,
      location: user.profile?.location || null,
      education: user.profile?.education || null,
      occupation: user.profile?.occupation || null,
      avatarUrl: user.profile?.avatarUrl || null,
      updatedAt: user.updatedAt,
      counts: {
        projects: user._count.projects,
        certifications: user._count.certifications,
      },
    })),
    meta: { query, limit: take, total: results.length, hasMore },
  });
});

module.exports = { searchPortfolios };
