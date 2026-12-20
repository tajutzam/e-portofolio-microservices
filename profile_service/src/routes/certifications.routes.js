const { Router } = require('express');
const controller = require('../controllers/certifications.controller');
const { upload } = require('../middlewares/upload.middleware');

const router = Router();
router.get('/', controller.listMine);
router.post('/', upload.single('image'), controller.create);
router.patch('/:id', upload.single('image'), controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
