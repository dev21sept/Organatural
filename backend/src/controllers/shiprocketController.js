// Shiprocket (Fastrr) Checkout integration.
// Spec: https://documenter.getpostman.com/view/25617008/2sB34bL3ig
//
// Two directions:
//  - handleWebhook: Shiprocket -> us, when a checkout session finishes (POST to our
//    registered webhook URL). We record the order.
//  - createCheckoutToken: us -> Shiprocket, called from the frontend's Buy Now / Proceed to
//    Checkout click, to get a one-time `token` that the Shiprocket checkout-ui.js widget uses
//    to open the hosted checkout (see HeadlessCheckout.addToCart in the frontend code).
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { sequelize, Order, OrderItem, Product, Customer } = require('../models');
const shiprocketClient = require('../config/shiprocketClient');
const { getVariantId, parseVariantId, effectiveVariants } = require('../utils/shiprocketCatalog');
const { sendMail } = require('../utils/mailer');
const { generateInvoiceBuffer } = require('../utils/invoice');
const { pushOrderToShipmozo } = require('../services/shipmozoShipping');

const LOG_DIR = path.join(__dirname, '..', '..', 'uploads', 'shiprocket-logs');

function logPayload(label, data) {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    fs.writeFileSync(path.join(LOG_DIR, `${Date.now()}-${label}.json`), JSON.stringify(data, null, 2));
  } catch (err) {
    console.error('Failed to write Shiprocket webhook log:', err.message);
  }
}

function safeCompare(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// The spec documents "X-Api-HMAC-SHA256 (HMAC SHA256 in Base64 calculated using Api Secret)",
// but in practice this merchant's webhook calls never include that header at all — every real
// order was being silently rejected. Verifying via a secret token embedded in the webhook URL
// itself (?token=...) instead, since that's under our control regardless of what Shiprocket
// sends. The HMAC header is still accepted too, in case Shiprocket starts sending it later.
function verifySignature(req) {
  const urlToken = process.env.SHIPROCKET_WEBHOOK_TOKEN;
  if (urlToken && safeCompare(req.query.token, urlToken)) return true;

  const secret = process.env.SHIPROCKET_CHECKOUT_API_SECRET;
  const signature = req.get('x-api-hmac-sha256');
  if (!secret || !signature) return false;
  const raw = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
  const expected = crypto.createHmac('sha256', secret).update(raw).digest('base64');
  return safeCompare(signature, expected);
}

function formatAddress(addr) {
  if (!addr) return 'N/A';
  const name = [addr.first_name, addr.last_name].filter(Boolean).join(' ');
  const lines = [
    name,
    [addr.line1, addr.line2].filter(Boolean).join(', '),
    addr.landmark,
    [addr.city, addr.state, addr.pincode].filter(Boolean).join(', '),
    addr.country,
    addr.phone ? `Phone: ${addr.phone}` : null,
  ].filter(Boolean);
  return lines.join('\n');
}

// payment_type: CASH_ON_DELIVERY / PREPAID. payment_status: Pending / Success / Failed.
function mapPaymentMethod(paymentType) {
  return String(paymentType).toUpperCase() === 'CASH_ON_DELIVERY' ? 'cod' : 'online';
}
function mapPaymentStatus(paymentStatus) {
  const v = String(paymentStatus || '').toLowerCase();
  if (v === 'success') return 'paid';
  if (v === 'failed') return 'failed';
  return 'pending';
}

exports.handleWebhook = async (req, res) => {
  // Printed unconditionally (shows up in Hostinger's live app logs) so we can tell, just by
  // watching the logs, whether Shiprocket ever actually called this URL at all.
  console.log(`[shiprocket webhook] hit: order_id=${req.body?.order_id} status=${req.body?.status} hasSignature=${!!req.get('x-api-hmac-sha256')}`);

  const verified = verifySignature(req);
  logPayload(verified ? 'verified' : 'UNVERIFIED', { headers: req.headers, body: req.body });

  if (!verified) {
    console.warn('[shiprocket webhook] Rejected: missing/invalid X-Api-HMAC-SHA256 signature.');
    return res.status(401).json({ message: 'Invalid signature' });
  }

  const payload = req.body || {};

  // status: CREATED / INITIATED / FAILED / SUCCESS. Only SUCCESS is a real, final order —
  // the others are checkout-session states we don't need to record (webhooks "may be sent
  // more than once", and we'll get a SUCCESS one once the order actually completes).
  if (payload.status !== 'SUCCESS') {
    console.log(`[shiprocket webhook] Ignored non-SUCCESS status: ${payload.status}`);
    return res.status(200).json({ received: true, ignored: payload.status || 'no-status' });
  }

  const t = await sequelize.transaction();
  try {
    const orderRef = payload.order_id || payload.platform_order_id;
    if (!orderRef) {
      await t.rollback();
      return res.status(422).json({ message: 'Missing order_id' });
    }
    const orderNumber = `SR-${orderRef}`;

    const existing = await Order.findOne({ where: { orderNumber }, transaction: t });
    if (existing) {
      await t.commit();
      return res.status(200).json({ received: true, duplicate: true, orderId: existing.id });
    }

    const shipping = payload.shipping_address || {};
    const customerName = [shipping.first_name, shipping.last_name].filter(Boolean).join(' ') || 'Shiprocket Customer';
    const customerEmail = payload.email || shipping.email || 'no-email@organatural.in';
    const customerPhone = payload.phone || shipping.phone || null;

    const hasRealEmail = customerEmail !== 'no-email@organatural.in';
    let customer = hasRealEmail
      ? await Customer.findOne({ where: { email: customerEmail }, transaction: t })
      : null;
    // Phone-only checkout (no email collected) — match against an existing lead/account by
    // phone so repeat phone-only orders, and later claiming, still work.
    if (!customer && customerPhone) {
      customer = await Customer.findOne({ where: { phone: customerPhone }, transaction: t });
    }
    if (!customer) {
      const [first, ...rest] = customerName.split(' ');
      customer = await Customer.create({
        firstName: first || 'Customer',
        lastName: rest.join(' ') || null,
        email: hasRealEmail ? customerEmail : null,
        phone: customerPhone,
        password: null,
        status: 'active',
        source: 'shiprocket',
      }, { transaction: t });
    }

    const cartItems = payload.cart_data?.items || [];
    const productIds = [...new Set(cartItems.map((i) => parseVariantId(i.variant_id).productId))];
    const products = await Product.findAll({ where: { id: productIds }, transaction: t });
    const productsById = new Map(products.map((p) => [p.id, p]));

    const totalAmount = Number(payload.total_amount_payable ?? payload.subtotal_price ?? 0);
    const subtotal = Number(payload.subtotal_price ?? totalAmount);

    const order = await Order.create({
      orderNumber,
      customerId: customer ? customer.id : null,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress: formatAddress(shipping) || formatAddress(payload.billing_address) || 'N/A',
      shippingLine1: shipping.line1 || null,
      shippingLine2: shipping.line2 || null,
      shippingCity: shipping.city || null,
      shippingState: shipping.state || null,
      shippingPincode: shipping.pincode || null,
      shippingCountry: shipping.country || 'India',
      subtotal,
      shippingFee: Number(payload.shipping_charges || 0),
      discount: Number(payload.total_discount || 0),
      couponCode: payload.coupon_codes?.[0] || null,
      totalAmount,
      paymentMethod: mapPaymentMethod(payload.payment_type),
      paymentStatus: mapPaymentStatus(payload.payment_status),
      status: 'confirmed',
      channel: 'shiprocket',
      shiprocketOrderRef: String(orderRef),
    }, { transaction: t });

    const itemRows = cartItems.map((item) => {
      const { productId, index } = parseVariantId(item.variant_id);
      const product = productsById.get(productId);
      const variant = product ? effectiveVariants(product)[index] : null;
      const unitPrice = variant ? Number(variant.discountPrice ?? variant.price ?? 0) : 0;
      return {
        orderId: order.id,
        productId: product ? product.id : null,
        title: product ? (variant && variant.name !== 'Default' ? `${product.title} - ${variant.name}` : product.title) : `Item (variant ${item.variant_id})`,
        variant: variant ? variant.name : null,
        price: unitPrice,
        quantity: Number(item.quantity) || 1,
      };
    });
    await OrderItem.bulkCreate(itemRows, { transaction: t });

    for (const row of itemRows) {
      if (row.productId) {
        await Product.decrement('stock', { by: row.quantity, where: { id: row.productId }, transaction: t });
      }
    }

    await t.commit();
    console.log(`[shiprocket webhook] Order created: id=${order.id} orderNumber=${order.orderNumber}`);
    res.status(200).json({ received: true, orderId: order.id, orderNumber: order.orderNumber });

    pushOrderToShipmozo(order.id).catch((err) => console.error('Shipmozo push failed:', err.message));

    const full = await Order.findByPk(order.id, { include: [{ model: OrderItem, as: 'items' }] });
    generateInvoiceBuffer(full)
      .then((pdfBuffer) => sendMail({
        to: full.customerEmail,
        subject: `Order Confirmation - ${full.orderNumber}`,
        html: `<p>Hi ${full.customerName}, your order <strong>${full.orderNumber}</strong> has been received.</p>`,
        attachments: [{ filename: `invoice-${full.orderNumber}.pdf`, content: pdfBuffer }],
      }))
      .catch((err) => console.error('Failed to send Shiprocket order confirmation email:', err.message));
  } catch (err) {
    await t.rollback();
    console.error('Shiprocket webhook processing failed:', err);
    res.status(500).json({ message: 'Failed to process order', error: err.message });
  }
};

// Admin diagnostic: lists the most recent webhook hits (verified + rejected) straight from the
// log folder, so a "payment went through but no order showed up" report can be debugged without
// SSH/file-manager access — just hit this URL as a logged-in admin.
exports.listWebhookLogs = async (req, res) => {
  try {
    const files = fs.existsSync(LOG_DIR)
      ? fs.readdirSync(LOG_DIR)
          .map((name) => ({ name, mtime: fs.statSync(path.join(LOG_DIR, name)).mtimeMs }))
          .sort((a, b) => b.mtime - a.mtime)
          .slice(0, 30)
      : [];

    const logs = files.map(({ name }) => {
      const content = JSON.parse(fs.readFileSync(path.join(LOG_DIR, name), 'utf8'));
      return {
        file: name,
        verified: name.includes('-verified.json'),
        status: content.body?.status,
        order_id: content.body?.order_id || content.body?.platform_order_id,
        payment_status: content.body?.payment_status,
      };
    });

    res.json({ count: logs.length, logs });
  } catch (err) {
    res.status(500).json({ message: 'Failed to read webhook logs', error: err.message });
  }
};

// Admin diagnostic: full raw content of one logged webhook hit, by filename from the list above.
exports.getWebhookLog = async (req, res) => {
  try {
    const file = path.basename(req.params.file); // prevent path traversal
    const filePath = path.join(LOG_DIR, file);
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'Log not found' });
    res.json(JSON.parse(fs.readFileSync(filePath, 'utf8')));
  } catch (err) {
    res.status(500).json({ message: 'Failed to read webhook log', error: err.message });
  }
};

// Called by our own frontend (not Shiprocket) when the shopper clicks Buy Now / Proceed to
// Checkout. We mint the checkout token server-side because it requires our API secret, which
// must never reach the browser.
exports.createCheckoutToken = async (req, res) => {
  try {
    const { items, redirectUrl } = req.body;
    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ message: 'items is required' });
    }

    const products = await Product.findAll({ where: { id: items.map((i) => i.productId) } });
    const byId = new Map(products.map((p) => [p.id, p]));

    const cartItems = items.map((item) => {
      const product = byId.get(item.productId);
      if (!product) throw Object.assign(new Error(`Product ${item.productId} not found`), { status: 404 });
      const variants = effectiveVariants(product);
      const index = item.variant ? variants.findIndex((v) => v.name === item.variant) : 0;
      const variantIndex = index === -1 ? 0 : index;
      return { variant_id: String(getVariantId(product.id, variantIndex)), quantity: Number(item.quantity) || 1 };
    });

    const result = await shiprocketClient.post('/api/v1/access-token/checkout', {
      cart_data: { items: cartItems, custom_attributes: {}, mobile_app: false },
      redirect_url: redirectUrl || `${process.env.CLIENT_URL?.split(',')[0] || ''}/order-success?via=shiprocket`,
      timestamp: new Date().toISOString(),
    });

    res.json({
      token: result.result.token,
      expiresAt: result.result.expires_at,
      shiprocketOrderId: result.result.data?.order_id,
    });
  } catch (err) {
    console.error('Failed to create Shiprocket checkout token:', err.body || err.message);
    res.status(err.status || 500).json({ message: 'Failed to start Shiprocket checkout', error: err.message });
  }
};
