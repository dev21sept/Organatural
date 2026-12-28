const router = require('express').Router();
const reviewController = require('../controllers/reviewController');
const upload = require('../middleware/upload');
const { requireAdmin, requireCustomer } = require('../middleware/auth');

const uploadReviewPhotos = upload.fields([
  { name: 'images', maxCount: 6 },
  { name: 'image', maxCount: 1 },
]);

router.get('/product/:productId', reviewController.listForProduct);
router.get('/eligibility/:productId', requireCustomer, reviewController.eligibility);
router.post('/', requireCustomer, uploadReviewPhotos, reviewController.create);

router.get('/', requireAdmin, reviewController.listAll);
router.post('/admin', requireAdmin, uploadReviewPhotos, reviewController.adminCreate);
router.put('/admin/:id', requireAdmin, uploadReviewPhotos, reviewController.adminUpdate);
router.post('/admin/seed-bulk', requireAdmin, reviewController.seedBulk);
router.delete('/:id', requireAdmin, reviewController.remove);

module.exports = router;
