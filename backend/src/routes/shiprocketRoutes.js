const router = require('express').Router();
const shiprocketController = require('../controllers/shiprocketController');
const catalogController = require('../controllers/shiprocketCatalogController');
const { requireAdmin } = require('../middleware/auth');

// Give this exact URL to Shiprocket's Fastrr Checkout dashboard
// (Order Webhook URL field), per https://documenter.getpostman.com/view/25617008/2sB34bL3ig:
//   https://<your-api-domain>/api/shiprocket/webhook
router.post('/webhook', shiprocketController.handleWebhook);

// Called by our own frontend when the shopper clicks Buy Now / Proceed to Checkout.
router.post('/checkout-token', shiprocketController.createCheckoutToken);

// Catalog APIs — give these 3 URLs to Shiprocket for the "Products API" / "Collections API" /
// "Products by Collection API" fields in their onboarding form.
router.get('/catalog/products', catalogController.fetchProducts);
router.get('/catalog/collections', catalogController.fetchCollections);
router.get('/catalog/products-by-collection', catalogController.fetchProductsByCollection);

// Admin diagnostics: debug "payment done but order missing" reports without server access.
router.get('/webhook-logs', requireAdmin, shiprocketController.listWebhookLogs);
router.get('/webhook-logs/:file', requireAdmin, shiprocketController.getWebhookLog);

module.exports = router;
