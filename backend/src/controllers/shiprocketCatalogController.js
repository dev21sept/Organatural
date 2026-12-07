// Catalog APIs that Shiprocket's system calls to sync our products/collections.
// Spec: https://documenter.getpostman.com/view/25617008/2sB34bL3ig (Catalog APIs section)
// These are plain, unauthenticated GETs per the spec (Shiprocket's example shows no auth header).
const { Product, ProductImage, Category } = require('../models');
const { serializeProduct, serializeCollection } = require('../utils/shiprocketCatalog');

function assetUrlFor(req) {
  const base = `${req.protocol}://${req.get('host')}`;
  return (url) => (url && url.startsWith('http') ? url : `${base}${url}`);
}

function pagination(req) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(250, Math.max(1, parseInt(req.query.limit, 10) || 100));
  return { page, limit, offset: (page - 1) * limit };
}

exports.fetchProducts = async (req, res) => {
  const { limit, offset } = pagination(req);
  const assetUrl = assetUrlFor(req);
  const { rows, count } = await Product.findAndCountAll({
    where: { status: 'active' },
    include: [{ model: ProductImage, as: 'images' }, { model: Category, as: 'category' }],
    order: [['id', 'ASC']],
    limit,
    offset,
    distinct: true,
  });
  res.json({ data: { total: count, products: rows.map((p) => serializeProduct(p, assetUrl)) } });
};

exports.fetchCollections = async (req, res) => {
  const { limit, offset } = pagination(req);
  const assetUrl = assetUrlFor(req);
  const { rows, count } = await Category.findAndCountAll({ order: [['id', 'ASC']], limit, offset });
  res.json({ data: { total: count, collections: rows.map((c) => serializeCollection(c, assetUrl)) } });
};

exports.fetchProductsByCollection = async (req, res) => {
  const collectionId = req.query.collection_id;
  if (!collectionId) return res.status(400).json({ data: { total: 0, products: [] } });

  const { limit, offset } = pagination(req);
  const assetUrl = assetUrlFor(req);
  const { rows, count } = await Product.findAndCountAll({
    where: { status: 'active', categoryId: collectionId },
    include: [{ model: ProductImage, as: 'images' }, { model: Category, as: 'category' }],
    order: [['id', 'ASC']],
    limit,
    offset,
    distinct: true,
  });
  res.json({ data: { total: count, products: rows.map((p) => serializeProduct(p, assetUrl)) } });
};
