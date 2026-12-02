// Shiprocket (Fastrr) Checkout handles the checkout UI, address collection and OTP login on
// the storefront. When a shopper finishes checking out there, Shiprocket calls this webhook so
// we can record the order on our side (admin panel, stock, invoices, confirmation emails).
//
// IMPORTANT — read this before touching field mappings:
// Shiprocket does not publish an official schema for this webhook, so `normalizePayload` below
// guesses at common field-name variants (snake_case order fields, nested `customer`/`billing_*`,
// `order_items`/`line_items`, etc). Every payload we receive — matched or not — is written to
// uploads/shiprocket-logs/ so a mapping mistake never loses data: once you've taken a real test
// order, open the newest file in that folder, compare it against `normalizePayload`, and adjust
// the field names there to match exactly what Shiprocket actually sent.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { sequelize, Order, OrderItem, Product, Customer } = require('../models');
const { sendMail } = require('../utils/mailer');
const { generateInvoiceBuffer } = require('../utils/invoice');

const LOG_DIR = path.join(__dirname, '..', '..', 'uploads', 'shiprocket-logs');

function logPayload(label, data) {
  try {
    fs.mkdirSync(LOG_DIR, { recursive: true });
    const file = path.join(LOG_DIR, `${Date.now()}-${label}.json`);
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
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

// Header name is unconfirmed by Shiprocket's own docs (see file header note) — this accepts the
// `X-Api-HMAC-SHA256` convention other Fastrr integrations use, as base64 or hex, over the raw body.
function verifySignature(req) {
  const secret = process.env.SHIPROCKET_CHECKOUT_API_SECRET;
  if (!secret) return false; // fail closed: never accept an unverifiable webhook

  const signature = req.get('x-api-hmac-sha256') || req.get('x-shiprocket-signature') || req.get('x-api-signature');
  if (!signature) return false;

  const raw = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
  const base64 = crypto.createHmac('sha256', secret).update(raw).digest('base64');
  const hex = crypto.createHmac('sha256', secret).update(raw).digest('hex');

  return safeCompare(signature, base64) || safeCompare(signature, hex);
}

function num(v, fallback = 0) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
}

function pick(obj, keys) {
  for (const k of keys) {
    if (obj && obj[k] !== undefined && obj[k] !== null && obj[k] !== '') return obj[k];
  }
  return undefined;
}

function formatAddress(addr) {
  if (!addr) return null;
  if (typeof addr === 'string') return addr;
  const parts = [
    pick(addr, ['name', 'full_name']),
    pick(addr, ['address', 'address1', 'line1', 'street']),
    pick(addr, ['address2', 'line2']),
    [pick(addr, ['city']), pick(addr, ['state', 'province']), pick(addr, ['pincode', 'zip', 'postcode'])]
      .filter(Boolean).join(', '),
    pick(addr, ['country']),
    pick(addr, ['phone']) ? `Phone: ${pick(addr, ['phone'])}` : null,
  ].filter(Boolean);
  return parts.join('\n');
}

// Best-effort normalisation of an unconfirmed webhook shape into the fields our Order model needs.
function normalizePayload(body) {
  const order = body.order || body.data || body;
  const customer = order.customer || {};
  const billing = order.billing_address || order.billing || {};
  const shipping = order.shipping_address || order.shipping || billing;

  const orderRef = pick(order, ['order_id', 'order_number', 'id', 'orderId', 'reference_id']);

  const customerName = pick(customer, ['name', 'full_name'])
    || pick(billing, ['name', 'full_name'])
    || [pick(order, ['first_name']), pick(order, ['last_name'])].filter(Boolean).join(' ')
    || pick(order, ['customer_name'])
    || 'Shiprocket Customer';

  const customerEmail = pick(customer, ['email'])
    || pick(order, ['email', 'customer_email'])
    || 'no-email@organatural.in';

  const customerPhone = pick(customer, ['phone', 'mobile'])
    || pick(order, ['phone', 'mobile', 'customer_phone'])
    || pick(shipping, ['phone'])
    || null;

  const rawItems = order.order_items || order.line_items || order.items || [];
  const items = rawItems.map((item) => ({
    title: pick(item, ['name', 'title', 'product_name']) || 'Item',
    sku: pick(item, ['sku', 'variant_sku']) || null,
    price: num(pick(item, ['price', 'selling_price', 'unit_price'])),
    quantity: parseInt(pick(item, ['quantity', 'qty', 'units']) || 1, 10) || 1,
  }));

  const subtotal = num(pick(order, ['sub_total', 'subtotal', 'order_subtotal']),
    items.reduce((s, i) => s + i.price * i.quantity, 0));
  const shippingFee = num(pick(order, ['shipping_charges', 'shipping_fee', 'shipping']));
  const discount = num(pick(order, ['total_discount', 'discount', 'discount_amount']));
  const totalAmount = num(pick(order, ['total', 'order_total', 'total_amount', 'grand_total']),
    subtotal + shippingFee - discount);

  const paymentMethodRaw = String(pick(order, ['payment_method', 'paymentMethod']) || '').toLowerCase();
  const paymentMethod = paymentMethodRaw.includes('cod') ? 'cod' : 'online';
  const paymentStatusRaw = String(pick(order, ['payment_status', 'paymentStatus']) || '').toLowerCase();
  const paymentStatus = paymentStatusRaw.includes('paid') ? 'paid' : (paymentMethod === 'cod' ? 'pending' : 'pending');

  return {
    orderRef: orderRef ? String(orderRef) : null,
    customerName,
    customerEmail,
    customerPhone,
    shippingAddress: formatAddress(shipping) || formatAddress(billing) || 'N/A',
    items,
    subtotal,
    shippingFee,
    discount,
    totalAmount,
    paymentMethod,
    paymentStatus,
    couponCode: pick(order, ['coupon_code', 'discount_code']) || null,
  };
}

exports.handleWebhook = async (req, res) => {
  const verified = verifySignature(req);
  logPayload(verified ? 'verified' : 'UNVERIFIED', { headers: req.headers, body: req.body });

  if (!verified) {
    console.warn('Rejected Shiprocket webhook: missing/invalid signature. Check SHIPROCKET_CHECKOUT_API_SECRET and the signature header name — see uploads/shiprocket-logs for what was received.');
    return res.status(401).json({ message: 'Invalid signature' });
  }

  const t = await sequelize.transaction();
  try {
    const parsed = normalizePayload(req.body || {});

    if (!parsed.items.length) {
      await t.rollback();
      console.error('Shiprocket webhook had no line items — see uploads/shiprocket-logs to fix normalizePayload.');
      return res.status(422).json({ message: 'No line items in payload' });
    }

    const orderNumber = parsed.orderRef ? `SR-${parsed.orderRef}` : `SR-${Date.now()}`;

    // Webhooks get retried — if we've already recorded this order, just acknowledge it.
    const existing = await Order.findOne({ where: { orderNumber }, transaction: t });
    if (existing) {
      await t.commit();
      return res.status(200).json({ received: true, duplicate: true, orderId: existing.id });
    }

    // Link (or create) a lead so this customer shows up under Admin > Customers.
    let customer = await Customer.findOne({ where: { email: parsed.customerEmail }, transaction: t });
    if (!customer && parsed.customerEmail !== 'no-email@organatural.in') {
      const [first, ...rest] = parsed.customerName.split(' ');
      customer = await Customer.create({
        firstName: first || 'Customer',
        lastName: rest.join(' ') || null,
        email: parsed.customerEmail,
        phone: parsed.customerPhone,
        password: null,
        status: 'active',
        source: 'shiprocket',
      }, { transaction: t });
    }

    const products = await Product.findAll({ transaction: t });
    const byTitle = new Map(products.map((p) => [p.title.toLowerCase().trim(), p]));
    const bySku = new Map(products.filter((p) => p.sku).map((p) => [p.sku.toLowerCase().trim(), p]));

    const order = await Order.create({
      orderNumber,
      customerId: customer ? customer.id : null,
      customerName: parsed.customerName,
      customerEmail: parsed.customerEmail,
      customerPhone: parsed.customerPhone,
      shippingAddress: parsed.shippingAddress,
      subtotal: parsed.subtotal,
      shippingFee: parsed.shippingFee,
      discount: parsed.discount,
      couponCode: parsed.couponCode,
      totalAmount: parsed.totalAmount,
      paymentMethod: parsed.paymentMethod,
      paymentStatus: parsed.paymentStatus,
      status: 'confirmed',
      channel: 'shiprocket',
      shiprocketOrderRef: parsed.orderRef,
    }, { transaction: t });

    const itemRows = parsed.items.map((item) => {
      const idx = item.title.lastIndexOf(' - ');
      const base = idx === -1 ? item.title : item.title.slice(0, idx);
      const variant = idx === -1 ? null : item.title.slice(idx + 3).trim();
      const product = (item.sku && bySku.get(item.sku.toLowerCase().trim()))
        || byTitle.get(base.toLowerCase().trim());
      return {
        orderId: order.id,
        productId: product ? product.id : null,
        title: item.title,
        variant,
        price: item.price,
        quantity: item.quantity,
      };
    });
    await OrderItem.bulkCreate(itemRows, { transaction: t });

    for (const row of itemRows) {
      if (row.productId) {
        await Product.decrement('stock', { by: row.quantity, where: { id: row.productId }, transaction: t });
      }
    }

    await t.commit();
    res.status(200).json({ received: true, orderId: order.id, orderNumber: order.orderNumber });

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
    // 500 so Shiprocket's dashboard shows/retries the delivery; the raw payload is already
    // logged above, so nothing is lost even if this needs a code fix before it can succeed.
    res.status(500).json({ message: 'Failed to process order', error: err.message });
  }
};
