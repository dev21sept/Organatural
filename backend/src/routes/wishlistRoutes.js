const router = require('express').Router();
const wishlistController = require('../controllers/wishlistController');
const { requireCustomer } = require('../middleware/auth');

router.get('/my', requireCustomer, wishlistController.myWishlist);
router.post('/', requireCustomer, wishlistController.add);
router.delete('/:productId', requireCustomer, wishlistController.remove);

module.exports = router;
