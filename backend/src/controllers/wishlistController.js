const { Wishlist, Product, ProductImage } = require('../models');

exports.myWishlist = async (req, res) => {
  const items = await Wishlist.findAll({
    where: { customerId: req.user.id },
    include: [{ model: Product, include: [{ model: ProductImage, as: 'images' }] }],
    order: [['createdAt', 'DESC']],
  });
  res.json(items);
};

exports.add = async (req, res) => {
  try {
    const { productId } = req.body;
    const [item, created] = await Wishlist.findOrCreate({
      where: { customerId: req.user.id, productId },
    });
    res.status(created ? 201 : 200).json(item);
  } catch (err) {
    res.status(500).json({ message: 'Failed to add to wishlist', error: err.message });
  }
};

exports.remove = async (req, res) => {
  await Wishlist.destroy({ where: { customerId: req.user.id, productId: req.params.productId } });
  res.json({ message: 'Removed from wishlist' });
};
