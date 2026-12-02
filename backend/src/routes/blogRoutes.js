const router = require('express').Router();
const blogController = require('../controllers/blogController');
const upload = require('../middleware/upload');
const { requireAdmin } = require('../middleware/auth');

router.get('/', blogController.list);
router.get('/:slug', blogController.getBySlug);
router.post('/', requireAdmin, upload.single('image'), blogController.create);
router.put('/:id', requireAdmin, upload.single('image'), blogController.update);
router.delete('/:id', requireAdmin, blogController.remove);

module.exports = router;
