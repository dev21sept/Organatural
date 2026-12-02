const router = require('express').Router();
const productController = require('../controllers/productController');
const upload = require('../middleware/upload');
const { requireAdmin } = require('../middleware/auth');

// Public (storefront)
router.get('/', productController.list);
router.get('/slug/:slug', productController.getBySlug);
router.get('/:id', productController.getOne);

// Admin only
router.post('/', requireAdmin, upload.array('images', 8), productController.create);
router.put('/:id', requireAdmin, upload.array('images', 8), productController.update);
router.delete('/:id', requireAdmin, productController.remove);
router.delete('/images/:imageId', requireAdmin, productController.removeImage);

module.exports = router;
