const router = require('express').Router();
const paymentController = require('../controllers/paymentController');

router.get('/key', paymentController.getPublicKey);
router.post('/razorpay/order', paymentController.createRazorpayOrder);
router.post('/razorpay/verify', paymentController.verifyPayment);

module.exports = router;
