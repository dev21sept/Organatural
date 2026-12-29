const router = require('express').Router();
const productController = require('../controllers/productController');
const upload = require('../middleware/upload');
const { requireAdmin } = require('../middleware/auth');

// Public (storefront)
router.get('/', productController.list);
router.get('/slug/:slug', productController.getBySlug);
router.get('/:id', productController.getOne);

// Admin only
const uploadProductFiles = upload.fields([{ name: 'images', maxCount: 8 }, { name: 'video', maxCount: 1 }]);
router.post('/', requireAdmin, uploadProductFiles, productController.create);
router.put('/reorder', requireAdmin, productController.reorder);
router.put('/:id', requireAdmin, uploadProductFiles, productController.update);
router.patch('/:id/sort-order', requireAdmin, productController.updateSortOrder);
router.delete('/:id', requireAdmin, productController.remove);
router.delete('/images/:imageId', requireAdmin, productController.removeImage);
router.delete('/:id/video', requireAdmin, productController.removeVideo);

module.exports = router;
