const crypto = require('crypto');
const razorpay = require('../config/razorpay');
const { Order } = require('../models');
const { pushOrderToShipmozo } = require('../services/shipmozoShipping');

exports.getPublicKey = (req, res) => {
  res.json({ keyId: process.env.RAZORPAY_KEY_ID });
};

exports.createRazorpayOrder = async (req, res) => {
  try {
    const { orderId } = req.body;
    const order = await Order.findByPk(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.paymentStatus === 'paid') return res.status(400).json({ message: 'Order already paid' });

    const amountInPaise = Math.round(Number(order.totalAmount) * 100);

    const razorpayOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: order.orderNumber,
      notes: { internalOrderId: String(order.id) },
    });

    order.razorpayOrderId = razorpayOrder.id;
    await order.save();

    res.json({
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create payment order', error: err.message });
  }
};

exports.verifyPayment = async (req, res) => {
  try {
    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const order = await Order.findByPk(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    // The Razorpay order must be the one created for THIS order, otherwise a payment
    // for a cheaper order could be replayed to mark this one as paid.
    if (!order.razorpayOrderId || order.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({ message: 'Payment does not match this order' });
    }

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ message: 'Payment verification failed' });
    }

    order.paymentStatus = 'paid';
    order.razorpayPaymentId = razorpay_payment_id;
    const justConfirmed = order.status === 'pending';
    order.status = justConfirmed ? 'confirmed' : order.status;
    await order.save();

    res.json({ message: 'Payment verified', order });

    if (justConfirmed) {
      pushOrderToShipmozo(order.id).catch((err) => console.error('Shipmozo push failed:', err.message));
    }
  } catch (err) {
    res.status(500).json({ message: 'Payment verification error', error: err.message });
  }
};
