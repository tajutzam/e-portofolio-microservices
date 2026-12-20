const { Router } = require('express');
const { searchPortfolios } = require('../controllers/discovery.controller');

const router = Router();
router.get('/portfolios', searchPortfolios);

module.exports = router;
