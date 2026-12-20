const { Router } = require('express');
const { authenticate } = require('../middlewares/auth.middleware');
const controller = require('../controllers/dashboard.controller');

const router = Router();
router.get('/', authenticate, controller.getDashboard);

module.exports = router;
