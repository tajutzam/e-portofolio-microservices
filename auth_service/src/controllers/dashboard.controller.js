const { asyncHandler } = require('../middlewares/error.middleware');
const prisma = require('../config/db');

const getDashboard = asyncHandler(async (req, res) => {
  const userId = req.auth.sub;
  const [profile, projectCount, taskCount, certificationCount, recentProjects] = await Promise.all([
    prisma.profile.findUnique({ where: { userId } }),
    prisma.project.count({ where: { userId } }),
    prisma.task.count({ where: { project: { userId } } }),
    prisma.certification.count({ where: { userId } }),
    prisma.project.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 5 }),
  ]);

  res.json({
    success: true,
    data: {
      profile,
      stats: {
        projects: projectCount,
        tasks: taskCount,
        certifications: certificationCount,
      },
      recent: {
        projects: recentProjects,
      },
    },
  });
});

module.exports = { getDashboard };
