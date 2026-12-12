const router = require('express').Router();
const orderController = require('../controllers/orderController');
const { requireAdmin, requireCustomer, verifyToken, optionalAuth } = require('../middleware/auth');

// Storefront (guests can order; logged-in customers get the order linked to their account)
router.post('/', optionalAuth, orderController.create);
router.get('/my', requireCustomer, orderController.myOrders);
router.get('/my/:id', requireCustomer, orderController.myOrder);
router.post('/my/:id/cancel', requireCustomer, orderController.cancelMyOrder);

// Admin
router.get('/', requireAdmin, orderController.list);
router.get('/:id', requireAdmin, orderController.getOne);
router.get('/:id/invoice', verifyToken, orderController.getInvoice);
router.patch('/:id/status', requireAdmin, orderController.updateStatus);
router.post('/:id/push-shipmozo', requireAdmin, orderController.retryShipmozo);

module.exports = router;
