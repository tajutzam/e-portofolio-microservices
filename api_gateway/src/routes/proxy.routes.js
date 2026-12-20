const { Router } = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const router = Router();

// Each service can be overridden via env (useful in docker-compose)
const services = [
  { prefix: '/auth', target: process.env.AUTH_SERVICE_URL || 'http://localhost:3001' },
  { prefix: '/dashboard', target: process.env.AUTH_SERVICE_URL || 'http://localhost:3001' },
  { prefix: '/profile', target: process.env.PROFILE_SERVICE_URL || 'http://localhost:3002' },
  { prefix: '/portfolio', target: process.env.PROFILE_SERVICE_URL || 'http://localhost:3002' },
  { prefix: '/projects', target: process.env.PROJECT_SERVICE_URL || 'http://localhost:3003' },
  { prefix: '/tasks', target: process.env.PROJECT_SERVICE_URL || 'http://localhost:3003' },
  { prefix: '/documents', target: process.env.PROJECT_SERVICE_URL || 'http://localhost:3003' },
  { prefix: '/discovery', target: process.env.DISCOVERY_SERVICE_URL || 'http://localhost:3006' },
  { prefix: '/', target: process.env.PROFILE_SERVICE_URL || 'http://localhost:3002' },
];

for (const { prefix, target } of services) {
  router.use(
    prefix,
    createProxyMiddleware({
      target,
      changeOrigin: true,
      // Express strips the gateway mount prefix before proxying.
      // Auth API has its own /auth namespace; service CRUD routes use their resource namespace.
      pathRewrite: (path) => {
        if (prefix === '/auth') {
          if (path === '/healthz') return '/api/v1/healthz';
          return `/api/v1/auth${path}`;
        }
        if (prefix === '/dashboard') return `/api/v1/dashboard${path}`;
        if (prefix === '/portfolio') return `/api/v1/portfolio${path}`;
        if (prefix === '/discovery') return `/api/v1${path}`;
        if (prefix === '/') return `/api/v1${path}`;
        if (prefix === '/tasks' || prefix === '/documents') return `/api/v1/projects${prefix}${path}`;
        return `/api/v1${prefix}${path}`;
      },
    })
  );
}

module.exports = router;
