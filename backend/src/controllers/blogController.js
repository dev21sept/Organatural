const { BlogPost } = require('../models');
const { deleteStoredImagesByUrls } = require('../middleware/upload');

function slugify(text) {
  return text.toString().toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
}

exports.list = async (req, res) => {
  const where = req.query.all ? {} : { status: 'published' };
  const posts = await BlogPost.findAll({ where, order: [['createdAt', 'DESC']] });
  res.json(posts);
};

exports.getBySlug = async (req, res) => {
  const post = await BlogPost.findOne({ where: { slug: req.params.slug } });
  if (!post) return res.status(404).json({ message: 'Post not found' });
  res.json(post);
};

exports.create = async (req, res) => {
  try {
    const { title, excerpt, content, author, status } = req.body;
    let slug = slugify(title);
    const existing = await BlogPost.findOne({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now()}`;
    const image = req.file ? `/uploads/products/${req.file.filename}` : null;
    const post = await BlogPost.create({ title, slug, excerpt, content, author, status, image });
    res.status(201).json(post);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create post', error: err.message });
  }
};

exports.update = async (req, res) => {
  const post = await BlogPost.findByPk(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  const { title, excerpt, content, author, status } = req.body;
  const oldImage = req.file ? post.image : null;
  if (req.file) post.image = `/uploads/products/${req.file.filename}`;
  Object.assign(post, {
    title: title ?? post.title,
    excerpt: excerpt ?? post.excerpt,
    content: content ?? post.content,
    author: author ?? post.author,
    status: status ?? post.status,
  });
  await post.save();
  if (oldImage) await deleteStoredImagesByUrls(oldImage);
  res.json(post);
};

exports.remove = async (req, res) => {
  const post = await BlogPost.findByPk(req.params.id);
  if (!post) return res.status(404).json({ message: 'Post not found' });
  const image = post.image;
  await post.destroy();
  await deleteStoredImagesByUrls(image);
  res.json({ message: 'Post deleted' });
};
