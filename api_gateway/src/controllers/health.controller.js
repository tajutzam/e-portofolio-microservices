function healthCheck(req, res) {
  res.json({
    success: true,
    service: 'api_gateway',
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
}

module.exports = { healthCheck };
