const router = require('express').Router();
const customerController = require('../controllers/customerController');
const { requireAdmin, requireCustomer } = require('../middleware/auth');

// Customer self-service
router.get('/me', requireCustomer, customerController.myProfile);
router.put('/me', requireCustomer, customerController.updateMyProfile);
router.post('/me/addresses', requireCustomer, customerController.addAddress);
router.put('/me/addresses/:addressId', requireCustomer, customerController.updateAddress);
router.delete('/me/addresses/:addressId', requireCustomer, customerController.deleteAddress);

// Admin
router.get('/', requireAdmin, customerController.list);
router.get('/:id', requireAdmin, customerController.getOne);
router.patch('/:id/status', requireAdmin, customerController.updateStatus);

module.exports = router;
