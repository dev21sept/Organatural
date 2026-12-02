const { Coupon } = require('../models');

function computeDiscount(coupon, subtotal) {
  let discount = coupon.type === 'percentage' ? (subtotal * Number(coupon.value)) / 100 : Number(coupon.value);
  if (coupon.maxDiscount) discount = Math.min(discount, Number(coupon.maxDiscount));
  return Math.min(discount, subtotal);
}

exports.validate = async (req, res) => {
  try {
    const { code, subtotal } = req.body;
    const coupon = await Coupon.findOne({ where: { code: String(code).toUpperCase().trim() } });

    if (!coupon) return res.status(404).json({ message: 'Invalid coupon code' });
    if (coupon.status !== 'active') return res.status(400).json({ message: 'This coupon is no longer active' });
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return res.status(400).json({ message: 'This coupon has expired' });
    }
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({ message: 'This coupon has reached its usage limit' });
    }
    if (Number(subtotal) < Number(coupon.minOrderAmount)) {
      return res.status(400).json({ message: `Minimum order amount is ₹${coupon.minOrderAmount}` });
    }

    const discount = computeDiscount(coupon, Number(subtotal));
    res.json({ code: coupon.code, discount, type: coupon.type, value: coupon.value });
  } catch (err) {
    res.status(500).json({ message: 'Failed to validate coupon', error: err.message });
  }
};

exports.list = async (req, res) => {
  const coupons = await Coupon.findAll({ order: [['createdAt', 'DESC']] });
  res.json(coupons);
};

exports.create = async (req, res) => {
  try {
    const { code, type, value, minOrderAmount, maxDiscount, usageLimit, expiresAt, status } = req.body;
    const coupon = await Coupon.create({
      code: String(code).toUpperCase().trim(),
      type, value, minOrderAmount: minOrderAmount || 0,
      maxDiscount: maxDiscount || null, usageLimit: usageLimit || null,
      expiresAt: expiresAt || null, status: status || 'active',
    });
    res.status(201).json(coupon);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create coupon', error: err.message });
  }
};

exports.update = async (req, res) => {
  const coupon = await Coupon.findByPk(req.params.id);
  if (!coupon) return res.status(404).json({ message: 'Coupon not found' });
  Object.assign(coupon, req.body);
  await coupon.save();
  res.json(coupon);
};

exports.remove = async (req, res) => {
  const coupon = await Coupon.findByPk(req.params.id);
  if (!coupon) return res.status(404).json({ message: 'Coupon not found' });
  await coupon.destroy();
  res.json({ message: 'Coupon deleted' });
};

exports.computeDiscount = computeDiscount;
