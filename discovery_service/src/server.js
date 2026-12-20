const app = require('./app');
const env = require('./config/env');

const server = app.listen(env.port, () => {
  console.log(`[discovery_service] listening on http://localhost:${env.port}`);
});

function shutdown(signal) {
  console.log(`${signal} received, shutting down gracefully...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
