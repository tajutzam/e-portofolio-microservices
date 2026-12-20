const { Router } = require('express');
const healthRoutes = require('./health.routes');
const proxyRoutes = require('./proxy.routes');

const router = Router();

router.use(healthRoutes);
router.use(proxyRoutes);

module.exports = router;
