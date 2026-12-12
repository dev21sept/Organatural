const { Op } = require('sequelize');
const { Order, OrderItem, Product, Customer, Coupon, sequelize } = require('../models');
const { sendMail } = require('../utils/mailer');
const { generateInvoiceBuffer } = require('../utils/invoice');
const { computeDiscount } = require('./couponController');
const { pushOrderToShipmozo } = require('../services/shipmozoShipping');

function orderConfirmationHtml(order) {
  const itemRows = (order.items || [])
    .map((i) => `<tr><td style="padding:6px 0;">${i.title} x${i.quantity}</td><td style="text-align:right;">Rs. ${(i.price * i.quantity).toFixed(2)}</td></tr>`)
    .join('');
  return `
    <div style="font-family:sans-serif;max-width:480px;margin:auto;">
      <h2 style="color:#2f5233;">Thank you for your order!</h2>
      <p>Hi ${order.customerName}, your order <strong>${order.orderNumber}</strong> has been received.</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0;">${itemRows}</table>
      <p style="font-weight:bold;">Total: Rs. ${Number(order.totalAmount).toFixed(2)}</p>
      <p>Shipping to: ${order.shippingAddress}</p>
      <p>We'll notify you once your order ships. Your invoice is attached as a PDF.</p>
    </div>
  `;
}

const PREPAID_DISCOUNT_RATE = 0.10;

function generateOrderNumber() {
  const ts = Date.now().toString().slice(-8);
  const rand = Math.floor(100 + Math.random() * 900);
  return `ORD${ts}${rand}`;
}

// Customer places an order (storefront checkout)
exports.create = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      customerName, customerEmail, customerPhone,
      shippingAddress, shippingLine1, shippingLine2, shippingCity, shippingState, shippingPincode,
      items, shippingFee = 0, paymentMethod = 'cod', couponCode,
    } = req.body;
    // Link the order to the logged-in customer from the token, never from the request body.
    const customerId = req.user?.type === 'customer' ? req.user.id : null;

    if (!items || !items.length) {
      await t.rollback();
      return res.status(400).json({ message: 'Order must have at least one item' });
    }

    let subtotal = 0;
    const resolvedItems = [];
    for (const item of items) {
      const product = await Product.findByPk(item.productId);
      if (!product) continue;
      let unitPrice = product.discountPrice || product.price;
      let variantName = null;
      const variants = Array.isArray(product.variants) ? product.variants : [];
      if (variants.length) {
        const v = variants.find((x) => x.name === item.variant) || variants[0];
        unitPrice = v.discountPrice || v.price;
        variantName = v.name;
      }
      subtotal += Number(unitPrice) * Number(item.quantity);
      resolvedItems.push({
        productId: product.id,
        title: variantName ? `${product.title} - ${variantName}` : product.title,
        variant: variantName,
        price: unitPrice,
        quantity: item.quantity,
        image: item.image || null,
      });
    }

    let discount = 0;
    let appliedCouponCode = null;
    if (couponCode) {
      const coupon = await Coupon.findOne({ where: { code: String(couponCode).toUpperCase().trim() } });
      const now = new Date();
      const valid = coupon
        && coupon.status === 'active'
        && (!coupon.expiresAt || new Date(coupon.expiresAt) >= now)
        && (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit)
        && subtotal >= Number(coupon.minOrderAmount);

      if (valid) {
        discount = computeDiscount(coupon, subtotal);
        appliedCouponCode = coupon.code;
        await coupon.increment('usedCount', { transaction: t });
      }
    }

    // "Flat 10% OFF on Prepaid Order" (store-wide offer shown in the announcement bar)
    if (paymentMethod === 'online') {
      discount += Math.round(subtotal * PREPAID_DISCOUNT_RATE);
    }

    const totalAmount = subtotal + Number(shippingFee) - discount;

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      customerId: customerId || null,
      customerName, customerEmail, customerPhone,
      shippingAddress: typeof shippingAddress === 'string' ? shippingAddress : JSON.stringify(shippingAddress),
      shippingLine1, shippingLine2, shippingCity, shippingState, shippingPincode,
      subtotal, shippingFee, discount, totalAmount,
      couponCode: appliedCouponCode,
      paymentMethod,
      status: 'pending',
    }, { transaction: t });

    const orderItems = resolvedItems.map((i) => ({ ...i, orderId: order.id }));
    await OrderItem.bulkCreate(orderItems, { transaction: t });

    for (const item of resolvedItems) {
      await Product.decrement('stock', { by: item.quantity, where: { id: item.productId }, transaction: t });
    }

    await t.commit();

    const full = await Order.findByPk(order.id, { include: [{ model: OrderItem, as: 'items' }] });
    res.status(201).json(full);

    generateInvoiceBuffer(full)
      .then((pdfBuffer) => sendMail({
        to: full.customerEmail,
        subject: `Order Confirmation - ${full.orderNumber}`,
        html: orderConfirmationHtml(full),
        attachments: [{ filename: `invoice-${full.orderNumber}.pdf`, content: pdfBuffer }],
      }))
      .catch((err) => console.error('Failed to send order confirmation email:', err.message));
  } catch (err) {
    await t.rollback();
    res.status(500).json({ message: 'Failed to place order', error: err.message });
  }
};

// Admin: list all orders with filters
exports.list = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const where = {};
    if (status) where.status = status;
    if (search) {
      where[Op.or] = [
        { orderNumber: { [Op.like]: `%${search}%` } },
        { customerName: { [Op.like]: `%${search}%` } },
        { customerEmail: { [Op.like]: `%${search}%` } },
      ];
    }

    const offset = (Number(page) - 1) * Number(limit);
    const { rows, count } = await Order.findAndCountAll({
      where,
      include: [{ model: OrderItem, as: 'items' }],
      order: [['createdAt', 'DESC']],
      limit: Number(limit),
      offset,
      distinct: true,
    });

    res.json({ orders: rows, total: count, page: Number(page), totalPages: Math.ceil(count / limit) });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch orders', error: err.message });
  }
};

exports.getOne = async (req, res) => {
  const order = await Order.findByPk(req.params.id, {
    include: [{ model: OrderItem, as: 'items' }, { model: Customer, as: 'customer' }],
  });
  if (!order) return res.status(404).json({ message: 'Order not found' });
  res.json(order);
};

// Customer: view own orders
exports.myOrders = async (req, res) => {
  const orders = await Order.findAll({
    where: { customerId: req.user.id },
    include: [{ model: OrderItem, as: 'items' }],
    order: [['createdAt', 'DESC']],
  });
  res.json(orders);
};

// Customer: view one of their own orders
exports.myOrder = async (req, res) => {
  const order = await Order.findOne({
    where: { id: req.params.id, customerId: req.user.id },
    include: [{ model: OrderItem, as: 'items' }],
  });
  if (!order) return res.status(404).json({ message: 'Order not found' });
  res.json(order);
};

// Customer: cancel own order. Shipping policy: allowed within 2 hours of placing, before dispatch.
const CANCEL_WINDOW_MS = 2 * 60 * 60 * 1000;

exports.cancelMyOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const order = await Order.findOne({
      where: { id: req.params.id, customerId: req.user.id },
      include: [{ model: OrderItem, as: 'items' }],
      transaction: t,
      lock: t.LOCK.UPDATE,
    });
    if (!order) {
      await t.rollback();
      return res.status(404).json({ message: 'Order not found' });
    }
    if (!['pending', 'confirmed'].includes(order.status)) {
      await t.rollback();
      return res.status(400).json({ message: `Order is already ${order.status} and cannot be cancelled` });
    }
    if (Date.now() - new Date(order.createdAt).getTime() > CANCEL_WINDOW_MS) {
      await t.rollback();
      return res.status(400).json({ message: 'Orders can only be cancelled within 2 hours of placing them' });
    }

    order.status = 'cancelled';
    await order.save({ transaction: t });

    // Put the items back in stock
    for (const item of order.items) {
      if (item.productId) {
        await Product.increment('stock', { by: item.quantity, where: { id: item.productId }, transaction: t });
      }
    }
    await t.commit();

    res.json(order);

    sendMail({
      to: order.customerEmail,
      subject: `Order ${order.orderNumber} cancelled`,
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto;">
          <h2>Your order has been cancelled</h2>
          <p>Hi ${order.customerName}, your order <strong>${order.orderNumber}</strong> has been cancelled as requested.</p>
          ${order.paymentStatus === 'paid' ? '<p>Your refund will be processed as per our Refund &amp; Cancellation policy.</p>' : ''}
        </div>
      `,
    }).catch((err) => console.error('Failed to send cancellation email:', err.message));
  } catch (err) {
    await t.rollback();
    res.status(500).json({ message: 'Failed to cancel order', error: err.message });
  }
};

// Admin: manually retry pushing an order to Shipmozo after a failure (wallet recharge, fixed
// pincode, etc.) without having to toggle the order status.
exports.retryShipmozo = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (['pushed', 'assigned'].includes(order.shipmozoStatus)) {
      return res.status(400).json({ message: 'Order is already pushed to Shipmozo' });
    }
    await order.update({ shipmozoStatus: 'not_pushed', shipmozoError: null });
    await pushOrderToShipmozo(order.id);
    const updated = await Order.findByPk(order.id);
    res.json(updated);
  } catch (err) {
    res.status(500).json({ message: 'Failed to push to Shipmozo', error: err.message });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status, trackingNumber, paymentStatus } = req.body;
    const order = await Order.findByPk(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const statusChanged = status && status !== order.status;

    if (status) order.status = status;
    if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
    if (paymentStatus) order.paymentStatus = paymentStatus;
    await order.save();

    res.json(order);

    if (statusChanged && order.status === 'confirmed') {
      pushOrderToShipmozo(order.id).catch((err) => console.error('Shipmozo push failed:', err.message));
    }

    if (statusChanged && ['shipped', 'delivered'].includes(order.status)) {
      sendMail({
        to: order.customerEmail,
        subject: `Your order ${order.orderNumber} is ${order.status}`,
        html: `
          <div style="font-family:sans-serif;max-width:480px;margin:auto;">
            <h2 style="color:#2f5233;">Order ${order.status === 'shipped' ? 'Shipped' : 'Delivered'}!</h2>
            <p>Hi ${order.customerName}, your order <strong>${order.orderNumber}</strong> is now <strong>${order.status}</strong>.</p>
            ${order.trackingNumber ? `<p>Tracking Number: ${order.trackingNumber}</p>` : ''}
          </div>
        `,
      }).catch((err) => console.error('Failed to send status email:', err.message));
    }
  } catch (err) {
    res.status(500).json({ message: 'Failed to update order', error: err.message });
  }
};

exports.getInvoice = async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id, { include: [{ model: OrderItem, as: 'items' }] });
    if (!order) return res.status(404).json({ message: 'Order not found' });

    if (req.user.type === 'customer' && order.customerId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to view this invoice' });
    }

    const pdfBuffer = await generateInvoiceBuffer(order);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename=invoice-${order.orderNumber}.pdf`,
    });
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ message: 'Failed to generate invoice', error: err.message });
  }
};
