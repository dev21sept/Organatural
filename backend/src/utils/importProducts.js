// Imports the OrgaNatural catalogue (taken from the live organatural.in store)
// into the local database. Safe to run again: products are matched by slug and updated.
//
//   npm run import:products
//
// Images are already in uploads/products/shopify/.
require('dotenv').config();
const sequelize = require('../config/db');
const { Product, ProductImage, Category } = require('../models');
const catalogue = require('./data/shopify-products.json');

const DEFAULT_STOCK = 100;

function slugify(text) {
  return text.toString().toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
}

async function getCategoryId(name) {
  const slug = slugify(name);
  const [category] = await Category.findOrCreate({ where: { slug }, defaults: { name, slug } });
  return category.id;
}

async function run() {
  await sequelize.authenticate();
  await sequelize.sync({ alter: true });

  // The file lists products oldest -> newest, so the storefront (sorted newest first)
  // shows them in the same order as the live "Featured collection".
  const base = Date.now() - catalogue.length * 60 * 1000;

  for (const [index, item] of catalogue.entries()) {
    const categoryId = await getCategoryId(item.category);
    const fields = {
      title: item.title,
      description: item.description,
      categoryId,
      price: item.price,
      discountPrice: item.discountPrice,
      weight: item.weight || null,
      variants: item.variants && item.variants.length ? item.variants : null,
      status: 'active',
    };

    let product = await Product.findOne({ where: { slug: item.slug } });
    if (product) {
      await product.update(fields);
      await ProductImage.destroy({ where: { productId: product.id } });
      console.log(`Updated: ${item.title}`);
    } else {
      product = await Product.create({ ...fields, slug: item.slug, stock: DEFAULT_STOCK });
      console.log(`Created: ${item.title}`);
    }

    await ProductImage.bulkCreate(
      item.images.map((url, position) => ({ productId: product.id, url, position }))
    );

    await sequelize.query('UPDATE products SET createdAt = ? WHERE id = ?', {
      replacements: [new Date(base + index * 60 * 1000), product.id],
    });
  }

  console.log(`\nDone. ${catalogue.length} products imported.`);
  process.exit(0);
}

run().catch((err) => {
  console.error('Import failed:', err.message);
  process.exit(1);
});
