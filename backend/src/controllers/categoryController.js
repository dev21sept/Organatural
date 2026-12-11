const { Category } = require('../models');
const { deleteStoredImagesByUrls } = require('../middleware/upload');

function slugify(text) {
  return text.toString().toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
}

exports.list = async (req, res) => {
  const categories = await Category.findAll({ order: [['name', 'ASC']] });
  res.json(categories);
};

exports.create = async (req, res) => {
  try {
    const { name, description } = req.body;
    const image = req.file ? `/uploads/products/${req.file.filename}` : null;
    let slug = slugify(name);
    const existing = await Category.findOne({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now()}`;
    const category = await Category.create({ name, slug, description, image });
    res.status(201).json(category);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create category', error: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) return res.status(404).json({ message: 'Category not found' });
    const { name, description } = req.body;
    const oldImage = req.file ? category.image : null;
    if (req.file) category.image = `/uploads/products/${req.file.filename}`;
    category.name = name ?? category.name;
    category.description = description ?? category.description;
    await category.save();
    if (oldImage) await deleteStoredImagesByUrls(oldImage);
    res.json(category);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update category', error: err.message });
  }
};

exports.remove = async (req, res) => {
  const category = await Category.findByPk(req.params.id);
  if (!category) return res.status(404).json({ message: 'Category not found' });
  const image = category.image;
  await category.destroy();
  await deleteStoredImagesByUrls(image);
  res.json({ message: 'Category deleted' });
};
