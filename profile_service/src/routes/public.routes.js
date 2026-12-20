const { Router } = require('express');
const controller = require('../controllers/public.controller');
const router = Router();
router.get('/:username', controller.getPortfolio);
module.exports = router;
