const { Router } = require('express');
const healthRoutes = require('./health.routes');
const { authenticate } = require('../middlewares/auth.middleware');
const profileRoutes = require('./profile.routes');
const certificationsRoutes = require('./certifications.routes');
const publicRoutes = require('./public.routes');
const publicController = require('../controllers/public.controller');
const profileController = require('../controllers/profile.controller');

const router = Router();

router.use(healthRoutes);
router.use('/portfolio', publicRoutes);
router.get('/profile/certifications/media/:filename', publicController.getCertificationImage);
router.get('/profile/media/:filename', profileController.getAvatarFile);
router.get(/^\/(?!profile(?:\/|$)|healthz(?:\/|$)|portfolio(?:\/|$))([^/]+)$/, (req, res, next) => {
  req.params.username = req.params[0];
  return publicController.getPortfolio(req, res, next);
});
router.use(authenticate);
router.use('/profile/certifications', certificationsRoutes);
router.use('/profile', profileRoutes);

module.exports = router;
