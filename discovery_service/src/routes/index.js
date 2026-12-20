const { Router } = require('express');
const discoveryRoutes = require('./discovery.routes');

const router = Router();
router.use(discoveryRoutes);

module.exports = router;
