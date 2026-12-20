const prisma = require('../config/db');

async function healthCheck(req, res) {
  let dbStatus = 'up';
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (err) {
    dbStatus = 'down';
  }

  const healthy = dbStatus === 'up';
  res.status(healthy ? 200 : 503).json({
    success: healthy,
    service: 'project',
    status: healthy ? 'ok' : 'degraded',
    database: dbStatus,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
}

module.exports = { healthCheck };
