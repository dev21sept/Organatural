const router = require('express').Router();
const dashboardController = require('../controllers/dashboardController');
const { requireAdmin } = require('../middleware/auth');

router.get('/summary', requireAdmin, dashboardController.summary);

module.exports = router;
