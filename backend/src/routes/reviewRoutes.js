const router = require('express').Router();
const reviewController = require('../controllers/reviewController');
const { requireAdmin, requireCustomer } = require('../middleware/auth');

router.get('/product/:productId', reviewController.listForProduct);
router.post('/', requireCustomer, reviewController.create);

router.get('/', requireAdmin, reviewController.listAll);
router.post('/admin', requireAdmin, reviewController.adminCreate);
router.post('/admin/seed-bulk', requireAdmin, reviewController.seedBulk);
router.delete('/:id', requireAdmin, reviewController.remove);

module.exports = router;
