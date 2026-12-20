const { Router } = require('express');
const healthRoutes = require('./health.routes');
const { authenticate } = require('../middlewares/auth.middleware');
const projectsRoutes = require('./projects.routes');

const router = Router();

router.use(healthRoutes);
router.use(authenticate);
router.use('/projects', projectsRoutes);

module.exports = router;
