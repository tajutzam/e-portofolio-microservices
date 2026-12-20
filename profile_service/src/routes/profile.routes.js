const { Router } = require('express');
const controller = require('../controllers/profile.controller');
const { upload } = require('../middlewares/upload.middleware');
const router = Router();
router.get('/media/:filename', controller.getAvatarFile);
router.get('/', controller.getMine);
router.put('/', upload.single('avatar'), controller.upsertMine);
router.delete('/', controller.removeMine);
module.exports = router;
