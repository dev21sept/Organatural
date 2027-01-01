const { Op, literal } = require('sequelize');
const { Product, ProductImage, Category, sequelize } = require('../models');
const { deleteStoredImagesByUrls } = require('../middleware/upload');
const { ensureVariantIds } = require('../utils/shiprocketCatalog');

function parseSortOrder(raw) {
  if (raw === undefined) return undefined;
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) ? Math.trunc(num) : null;
}

function parseBooleanFlag(raw) {
  if (raw === undefined) return undefined;
  if (typeof raw === 'boolean') return raw;
  return String(raw).trim().toLowerCase() === 'true' || String(raw).trim() === '1';
}

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

// Variants arrive as a JSON string from multipart forms; keep only valid rows.
function parseVariants(raw) {
  if (raw === undefined) return undefined;
  let list = raw;
  if (typeof raw === 'string') {
    if (!raw.trim()) return null;
    try { list = JSON.parse(raw); } catch { return null; }
  }
  if (!Array.isArray(list)) return null;
  const clean = list
    .filter((v) => v && String(v.name || '').trim() && Number(v.price) > 0)
    .map((v) => {
      const variantId = Number(v.variantId);
      return {
        name: String(v.name).trim(),
        price: Number(v.price),
        discountPrice: v.discountPrice ? Number(v.discountPrice) : null,
        weight: v.weight ? Number(v.weight) : null,
        ...(Number.isInteger(variantId) && variantId > 0 ? { variantId } : {}),
      };
    });
  return clean.length ? clean : null;
}

exports.list = async (req, res) => {
  try {
    const { search, category, status, page = 1, limit = 20 } = req.query;
    const where = {};
    if (search) where.title = { [Op.like]: `%${search}%` };
    if (category) where.categoryId = category;
    if (status) where.status = status;

    const offset = (Number(page) - 1) * Number(limit);

    const { rows, count } = await Product.findAndCountAll({
      where,
      include: [
        { model: ProductImage, as: 'images' },
        { model: Category, as: 'category' },
      ],
      order: [
        [literal('CASE WHEN sortOrder IS NULL THEN 1 ELSE 0 END'), 'ASC'],
        ['sortOrder', 'ASC'],
        ['createdAt', 'DESC'],
        [{ model: ProductImage, as: 'images' }, 'position', 'ASC'],
      ],
      limit: Number(limit),
      offset,
      distinct: true,
    });

    res.json({ products: rows, total: count, page: Number(page), totalPages: Math.ceil(count / limit) });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch products', error: err.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [
        { model: ProductImage, as: 'images' },
        { model: Category, as: 'category' },
      ],
      order: [[{ model: ProductImage, as: 'images' }, 'position', 'ASC']],
    });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch product', error: err.message });
  }
};

exports.getBySlug = async (req, res) => {
  try {
    const product = await Product.findOne({
      where: { slug: req.params.slug },
      include: [
        { model: ProductImage, as: 'images' },
        { model: Category, as: 'category' },
      ],
      order: [[{ model: ProductImage, as: 'images' }, 'position', 'ASC']],
    });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch product', error: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const {
      title, description, categoryId, price, discountPrice,
      sku, stock, weight, length, width, height, status, sortOrder, isBestSeller,
    } = req.body;

    let slug = slugify(title);
    const existing = await Product.findOne({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now()}`;

    const product = await Product.create({
      title, description, categoryId: categoryId || null,
      price, discountPrice: discountPrice || null,
      sku, stock: stock || 0, weight, length, width, height,
      variants: parseVariants(req.body.variants) ?? null,
      status: status || 'active',
      sortOrder: parseSortOrder(sortOrder) ?? null,
      isBestSeller: parseBooleanFlag(isBestSeller) ?? false,
      slug,
    });

    if (product.variants?.length) {
      product.variants = ensureVariantIds(product.id, product.variants);
      await product.save();
    }

    if (req.files?.images?.length) {
      const images = req.files.images.map((file, idx) => ({
        productId: product.id,
        url: `/uploads/products/${file.filename}`,
        position: idx,
      }));
      await ProductImage.bulkCreate(images);
    }

    if (req.files?.video?.length) {
      product.video = `/uploads/products/${req.files.video[0].filename}`;
      await product.save();
    }

    const full = await Product.findByPk(product.id, { include: [{ model: ProductImage, as: 'images' }] });
    res.status(201).json(full);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create product', error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    const {
      title, description, categoryId, price, discountPrice,
      sku, stock, weight, length, width, height, status, sortOrder, isBestSeller,
    } = req.body;

    if (title && title !== product.title) {
      let slug = slugify(title);
      const existing = await Product.findOne({ where: { slug, id: { [Op.ne]: product.id } } });
      if (existing) slug = `${slug}-${Date.now()}`;
      product.slug = slug;
    }

    const parsedSortOrder = parseSortOrder(sortOrder);
    const parsedBestSeller = parseBooleanFlag(isBestSeller);
    Object.assign(product, {
      title: title ?? product.title,
      description: description ?? product.description,
      categoryId: categoryId ?? product.categoryId,
      price: price ?? product.price,
      discountPrice: discountPrice ?? product.discountPrice,
      sku: sku ?? product.sku,
      stock: stock ?? product.stock,
      weight: weight ?? product.weight,
      length: length ?? product.length,
      width: width ?? product.width,
      height: height ?? product.height,
      status: status ?? product.status,
      ...(parsedSortOrder !== undefined ? { sortOrder: parsedSortOrder } : {}),
      ...(parsedBestSeller !== undefined ? { isBestSeller: parsedBestSeller } : {}),
    });
    const priorIds = (Array.isArray(product.variants) ? product.variants : [])
      .map((v) => Number(v?.variantId))
      .filter((n) => Number.isInteger(n) && n > 0);
    const variants = parseVariants(req.body.variants);
    if (variants !== undefined) {
      product.variants = variants ? ensureVariantIds(product.id, variants, priorIds) : null;
    }
    await product.save();

    if (req.files?.images?.length) {
      const existingCount = await ProductImage.count({ where: { productId: product.id } });
      const images = req.files.images.map((file, idx) => ({
        productId: product.id,
        url: `/uploads/products/${file.filename}`,
        position: existingCount + idx,
      }));
      await ProductImage.bulkCreate(images);
    }

    if (req.files?.video?.length) {
      const oldVideo = product.video;
      product.video = `/uploads/products/${req.files.video[0].filename}`;
      await product.save();
      if (oldVideo) await deleteStoredImagesByUrls(oldVideo);
    }

    const full = await Product.findByPk(product.id, { include: [{ model: ProductImage, as: 'images' }] });
    res.json(full);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update product', error: err.message });
  }
};

exports.reorder = async (req, res) => {
  try {
    const rawIds = Array.isArray(req.body?.orderedIds) ? req.body.orderedIds : [];
    const orderedIds = rawIds.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0);
    if (!orderedIds.length) {
      return res.status(400).json({ message: 'orderedIds array is required' });
    }
    const offset = Math.max(0, Math.trunc(Number(req.body?.offset) || 0));

    await sequelize.transaction(async (t) => {
      for (let idx = 0; idx < orderedIds.length; idx += 1) {
        await Product.update(
          { sortOrder: offset + idx + 1 },
          { where: { id: orderedIds[idx] }, transaction: t }
        );
      }
    });

    res.json({ message: 'Product order updated', orderedIds });
  } catch (err) {
    res.status(500).json({ message: 'Failed to reorder products', error: err.message });
  }
};

exports.updateSortOrder = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    product.sortOrder = parseSortOrder(req.body.sortOrder) ?? null;
    await product.save();
    res.json({ id: product.id, sortOrder: product.sortOrder });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update product order', error: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{ model: ProductImage, as: 'images' }],
    });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    const urls = (product.images || []).map((img) => img.url);
    if (product.video) urls.push(product.video);
    await product.destroy();
    await deleteStoredImagesByUrls(urls);
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete product', error: err.message });
  }
};

exports.removeVideo = async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    const url = product.video;
    product.video = null;
    await product.save();
    if (url) await deleteStoredImagesByUrls(url);
    res.json({ message: 'Video removed' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove video', error: err.message });
  }
};

exports.removeImage = async (req, res) => {
  try {
    const image = await ProductImage.findByPk(req.params.imageId);
    if (!image) return res.status(404).json({ message: 'Image not found' });
    const url = image.url;
    await image.destroy();
    await deleteStoredImagesByUrls(url);
    res.json({ message: 'Image removed' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to remove image', error: err.message });
  }
};
