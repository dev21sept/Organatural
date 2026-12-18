const { fn, col } = require('sequelize');
const { Review, Product, Order, OrderItem, Customer } = require('../models');
const sequelize = require('../config/db');
const { seedReviews } = require('../utils/seedMoreReviews');

const SEED_FLAG_KEY = 'bulk_reviews_seed_v1';

exports.listForProduct = async (req, res) => {
  const { productId } = req.params;

  const reviews = await Review.findAll({
    where: { productId },
    order: [['createdAt', 'DESC']],
  });

  const summary = await Review.findOne({
    where: { productId },
    attributes: [
      [fn('AVG', col('rating')), 'average'],
      [fn('COUNT', col('id')), 'count'],
    ],
    raw: true,
  });

  res.json({
    reviews,
    average: summary?.average ? Number(summary.average).toFixed(1) : null,
    count: Number(summary?.count) || 0,
  });
};

exports.listAll = async (req, res) => {
  const reviews = await Review.findAll({
    include: [{ model: Product, attributes: ['id', 'title'] }],
    order: [['createdAt', 'DESC']],
  });
  res.json(reviews);
};

exports.create = async (req, res) => {
  try {
    const { productId, rating, comment } = req.body;
    const customerId = req.user.id;

    const product = await Product.findByPk(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const existing = await Review.findOne({ where: { productId, customerId } });
    if (existing) return res.status(409).json({ message: 'You have already reviewed this product' });

    // Verified purchase check: customer must have an order containing this product
    const purchased = await OrderItem.findOne({
      where: { productId },
      include: [{ model: Order, where: { customerId }, required: true }],
    }).catch(() => null);

    const customer = await Customer.findByPk(customerId);

    const review = await Review.create({
      productId,
      customerId,
      customerName: customer ? `${customer.firstName} ${customer.lastName || ''}`.trim() : 'Customer',
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment,
    });

    res.status(201).json({ ...review.toJSON(), verifiedPurchase: Boolean(purchased) });
  } catch (err) {
    res.status(500).json({ message: 'Failed to submit review', error: err.message });
  }
};

// Admin adds a review directly (e.g. one a customer sent over WhatsApp/email rather than
// through the website) — not tied to a customer login.
exports.adminCreate = async (req, res) => {
  try {
    const { productId, customerName, rating, comment, date } = req.body;
    if (!productId || !customerName || !rating) {
      return res.status(400).json({ message: 'productId, customerName and rating are required' });
    }
    const product = await Product.findByPk(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    // Lets the admin backdate a review (e.g. one a customer actually sent weeks ago over
    // WhatsApp) instead of it always showing today's date.
    const createdAt = date ? new Date(date) : undefined;

    const review = await Review.create({
      productId,
      customerId: null,
      customerName: String(customerName).trim(),
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment: comment || null,
      ...(createdAt && !isNaN(createdAt) ? { createdAt, updatedAt: createdAt } : {}),
    });

    const full = await Review.findByPk(review.id, { include: [{ model: Product, attributes: ['id', 'title'] }] });
    res.status(201).json(full);
  } catch (err) {
    res.status(500).json({ message: 'Failed to add review', error: err.message });
  }
};

// One-click admin action: backfills a large batch of realistic reviews per product (see
// src/utils/seedMoreReviews.js for the exact counts/date ranges). Guarded by a flag row so
// repeat clicks don't pile on duplicate batches.
exports.seedBulk = async (req, res) => {
  try {
    await sequelize.query(
      'CREATE TABLE IF NOT EXISTS app_flags (flag_key VARCHAR(100) PRIMARY KEY, created_at DATETIME)'
    );
    const [existing] = await sequelize.query(
      'SELECT 1 FROM app_flags WHERE flag_key = :key',
      { replacements: { key: SEED_FLAG_KEY } }
    );
    if (existing.length) {
      return res.status(400).json({ message: 'Bulk reviews have already been seeded once.' });
    }

    const summary = await seedReviews();

    await sequelize.query(
      'INSERT INTO app_flags (flag_key, created_at) VALUES (:key, NOW())',
      { replacements: { key: SEED_FLAG_KEY } }
    );

    res.json({ message: 'Reviews seeded', summary });
  } catch (err) {
    res.status(500).json({ message: 'Failed to seed reviews', error: err.message });
  }
};

exports.remove = async (req, res) => {
  const review = await Review.findByPk(req.params.id);
  if (!review) return res.status(404).json({ message: 'Review not found' });
  await review.destroy();
  res.json({ message: 'Review deleted' });
};
