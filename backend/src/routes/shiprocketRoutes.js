const router = require('express').Router();
const shiprocketController = require('../controllers/shiprocketController');

// Give this exact URL to Shiprocket's Fastrr Checkout dashboard
// (Settings -> Custom Endpoints / Webhooks, "order.created" event):
//   https://<your-api-domain>/api/shiprocket/webhook
router.post('/webhook', shiprocketController.handleWebhook);

module.exports = router;
