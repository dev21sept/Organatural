const { Op, fn, col } = require('sequelize');
const { Review, Product, Order, OrderItem, Customer } = require('../models');
const sequelize = require('../config/db');
const { deleteStoredImagesByUrls } = require('../middleware/upload');
const { seedReviews } = require('../utils/seedMoreReviews');

const SEED_FLAG_KEY = 'bulk_reviews_seed_v1';

function collectUploadedImageUrls(req) {
  const files = [
    ...(req.files?.images || []),
    ...(req.files?.image || []),
    ...(req.file ? [req.file] : []),
  ];
  return files.map((file) => `/uploads/products/${file.filename}`);
}

function getReviewImageUrls(review) {
  const list = Array.isArray(review.images) ? review.images : [];
  const merged = list.length ? list : (review.image ? [review.image] : []);
  return [...new Set(merged.filter(Boolean))];
}

async function hasOrderedProduct(customerId, productId) {
  const purchased = await OrderItem.findOne({
    where: { productId },
    include: [{
      model: Order,
      where: { customerId, status: { [Op.ne]: 'cancelled' } },
      required: true,
    }],
  }).catch(() => null);
  return Boolean(purchased);
}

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

exports.eligibility = async (req, res) => {
  try {
    const { productId } = req.params;
    const customerId = req.user.id;
    const [purchased, existing] = await Promise.all([
      hasOrderedProduct(customerId, productId),
      Review.findOne({ where: { productId, customerId } }),
    ]);
    const alreadyReviewed = Boolean(existing);
    res.json({
      purchased,
      alreadyReviewed,
      canReview: purchased && !alreadyReviewed,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to check review eligibility', error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { productId, rating, comment } = req.body;
    const customerId = req.user.id;

    const product = await Product.findByPk(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const purchased = await hasOrderedProduct(customerId, productId);
    if (!purchased) {
      return res.status(403).json({
        message: 'Only customers who have ordered this product from our website can write a review',
      });
    }

    const existing = await Review.findOne({ where: { productId, customerId } });
    if (existing) return res.status(409).json({ message: 'You have already reviewed this product' });

    const customer = await Customer.findByPk(customerId);
    const uploaded = collectUploadedImageUrls(req);

    const review = await Review.create({
      productId,
      customerId,
      customerName: customer ? `${customer.firstName} ${customer.lastName || ''}`.trim() : 'Customer',
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment,
      image: uploaded[0] || null,
      images: uploaded.length ? uploaded : null,
    });

    res.status(201).json({ ...review.toJSON(), verifiedPurchase: true });
  } catch (err) {
    res.status(500).json({ message: 'Failed to submit review', error: err.message });
  }
};

function parseReviewDate(raw) {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  const dt = /^\d{4}-\d{2}-\d{2}$/.test(trimmed)
    ? new Date(`${trimmed}T12:00:00.000Z`)
    : new Date(trimmed);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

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
    const createdAt = parseReviewDate(date);
    const uploaded = collectUploadedImageUrls(req);

    const review = await Review.create({
      productId,
      customerId: null,
      customerName: String(customerName).trim(),
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment: comment || null,
      image: uploaded[0] || null,
      images: uploaded.length ? uploaded : null,
      ...(createdAt ? { createdAt, updatedAt: createdAt } : {}),
    });

    const full = await Review.findByPk(review.id, { include: [{ model: Product, attributes: ['id', 'title'] }] });
    res.status(201).json(full);
  } catch (err) {
    res.status(500).json({ message: 'Failed to add review', error: err.message });
  }
};

exports.adminUpdate = async (req, res) => {
  try {
    const review = await Review.findByPk(req.params.id);
    if (!review) return res.status(404).json({ message: 'Review not found' });

    const { productId, customerName, rating, comment, date, removeImage, keptImages } = req.body;

    if (productId) {
      const product = await Product.findByPk(productId);
      if (!product) return res.status(404).json({ message: 'Product not found' });
      review.productId = product.id;
    }
    if (customerName !== undefined && String(customerName).trim()) {
      review.customerName = String(customerName).trim();
    }
    if (rating !== undefined && rating !== '') {
      review.rating = Math.min(5, Math.max(1, Number(rating)));
    }
    if (comment !== undefined) {
      review.comment = comment ? String(comment).trim() : null;
    }

    const currentImages = getReviewImageUrls(review);
    const uploaded = collectUploadedImageUrls(req);
    let kept = currentImages;
    if (keptImages !== undefined) {
      try {
        const parsed = typeof keptImages === 'string' ? JSON.parse(keptImages) : keptImages;
        kept = Array.isArray(parsed) ? parsed.filter((u) => currentImages.includes(u)) : [];
      } catch {
        kept = [];
      }
    } else if (removeImage === 'true') {
      kept = [];
    } else if (uploaded.length && !Array.isArray(req.files?.images)) {
      // Legacy single-file client without keptImages replaces existing single image
      kept = [];
    }

    const nextImages = [...new Set([...kept, ...uploaded])];
    const removedUrls = currentImages.filter((u) => !nextImages.includes(u));
    review.images = nextImages.length ? nextImages : null;
    review.image = nextImages[0] || null;

    await review.save();
    if (removedUrls.length) await deleteStoredImagesByUrls(removedUrls);

    const parsedDate = parseReviewDate(date);
    if (parsedDate) {
      // Sequelize timestamps:true ignores manual createdAt mutations on update(), so update directly.
      await sequelize.query(
        'UPDATE reviews SET createdAt = :dt, updatedAt = :dt WHERE id = :id',
        { replacements: { dt: parsedDate, id: review.id } }
      );
    }

    const full = await Review.findByPk(review.id, { include: [{ model: Product, attributes: ['id', 'title'] }] });
    res.json(full);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update review', error: err.message });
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
  const imageUrls = getReviewImageUrls(review);
  await review.destroy();
  if (imageUrls.length) await deleteStoredImagesByUrls(imageUrls);
  res.json({ message: 'Review deleted' });
};
