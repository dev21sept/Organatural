const router = require('express').Router();
const authController = require('../controllers/authController');
const { verifyToken } = require('../middleware/auth');

router.post('/login', authController.login); // website login: admin or customer
router.post('/admin/login', authController.adminLogin);
router.post('/customer/register', authController.customerRegister);
router.post('/customer/login', authController.customerLogin);
router.get('/me', verifyToken, authController.me);
router.put('/password', verifyToken, authController.changePassword); // admin or customer

module.exports = router;
