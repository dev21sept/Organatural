const router = require('express').Router();
const couponController = require('../controllers/couponController');
const { requireAdmin } = require('../middleware/auth');

router.post('/validate', couponController.validate);

router.get('/', requireAdmin, couponController.list);
router.post('/', requireAdmin, couponController.create);
router.put('/:id', requireAdmin, couponController.update);
router.delete('/:id', requireAdmin, couponController.remove);

module.exports = router;
