require('dotenv').config();
const app = require('./app');
const sequelize = require('./config/db');
const { Product } = require('./models');
const { ensureVariantIds } = require('./utils/shiprocketCatalog');

const PORT = process.env.PORT || 5000;

// Small, targeted, idempotent schema fixes — run once on startup instead of a blind
// sync({ alter: true }) (see note above on why that's unsafe here). Each one checks current
// state via information_schema before touching anything, so it's safe to run on every restart.
async function runOneOffMigrations() {
  const [dbNameRow] = await sequelize.query('SELECT DATABASE() AS db');
  const dbName = dbNameRow[0].db;

  async function columnExists(table, column) {
    const [rows] = await sequelize.query(
      `SELECT 1 FROM information_schema.columns
       WHERE table_schema = :db AND table_name = :table AND column_name = :column`,
      { replacements: { db: dbName, table, column } }
    );
    return rows.length > 0;
  }

  const [customersEmailCol] = await sequelize.query(
    `SELECT IS_NULLABLE FROM information_schema.columns
     WHERE table_schema = :db AND table_name = 'customers' AND column_name = 'email'`,
    { replacements: { db: dbName } }
  );
  if (customersEmailCol[0] && customersEmailCol[0].IS_NULLABLE === 'NO') {
    await sequelize.query('ALTER TABLE customers MODIFY COLUMN email VARCHAR(255) NULL');
    console.log('[migrate] customers.email made nullable (phone-only Shiprocket leads).');
  }

  // Shipmozo shipping integration — structured address + push/tracking fields on orders.
  const orderColumns = [
    ['shippingLine1', 'VARCHAR(255) NULL'],
    ['shippingLine2', 'VARCHAR(255) NULL'],
    ['shippingCity', 'VARCHAR(255) NULL'],
    ['shippingState', 'VARCHAR(255) NULL'],
    ['shippingPincode', 'VARCHAR(255) NULL'],
    ['shippingCountry', "VARCHAR(255) NULL DEFAULT 'India'"],
    ['shipmozoStatus', "ENUM('not_pushed','pushed','assigned','failed') NULL DEFAULT 'not_pushed'"],
    ['shipmozoOrderId', 'VARCHAR(255) NULL'],
    ['shipmozoAwbNumber', 'VARCHAR(255) NULL'],
    ['shipmozoCourier', 'VARCHAR(255) NULL'],
    ['shipmozoError', 'VARCHAR(255) NULL'],
  ];
  for (const [column, ddl] of orderColumns) {
    if (!(await columnExists('orders', column))) {
      await sequelize.query(`ALTER TABLE orders ADD COLUMN ${column} ${ddl}`);
      console.log(`[migrate] orders.${column} added.`);
    }
  }

  // Admin-uploaded product review photos & guest/WhatsApp admin reviews.
  if (!(await columnExists('reviews', 'image'))) {
    await sequelize.query('ALTER TABLE reviews ADD COLUMN image VARCHAR(255) NULL');
    console.log('[migrate] reviews.image added.');
  }
  if (!(await columnExists('reviews', 'images'))) {
    await sequelize.query('ALTER TABLE reviews ADD COLUMN images JSON NULL');
    console.log('[migrate] reviews.images added.');
  }
  const [reviewsCustomerCol] = await sequelize.query(
    `SELECT IS_NULLABLE FROM information_schema.columns
     WHERE table_schema = :db AND table_name = 'reviews' AND column_name = 'customerId'`,
    { replacements: { db: dbName } }
  );
  if (reviewsCustomerCol[0] && reviewsCustomerCol[0].IS_NULLABLE === 'NO') {
    await sequelize.query('ALTER TABLE reviews MODIFY COLUMN customerId INT NULL');
    console.log('[migrate] reviews.customerId made nullable.');
  }

  // Serial/display order on products (1, 2, 3...) controlled from admin.
  if (!(await columnExists('products', 'sortOrder'))) {
    await sequelize.query('ALTER TABLE products ADD COLUMN sortOrder INT NULL');
    console.log('[migrate] products.sortOrder added.');
  }

  // Best seller badge toggle on products (pre-enabled once for Dryfruits Mix).
  if (!(await columnExists('products', 'isBestSeller'))) {
    await sequelize.query('ALTER TABLE products ADD COLUMN isBestSeller TINYINT(1) NOT NULL DEFAULT 0');
    await sequelize.query("UPDATE products SET isBestSeller = 1 WHERE slug = 'dryfruits-mix-no-preservatives'");
    console.log('[migrate] products.isBestSeller added.');
  }

  // Lock persistent Shiprocket variantId on existing product variants so reordering never swaps prices.
  const allProducts = await Product.findAll();
  for (const product of allProducts) {
    if (!Array.isArray(product.variants) || !product.variants.length) continue;
    const missingId = product.variants.some((v) => !Number.isInteger(Number(v?.variantId)) || Number(v.variantId) <= 0);
    if (!missingId) continue;
    product.variants = ensureVariantIds(product.id, product.variants);
    await product.save();
    console.log(`[migrate] Locked persistent variantIds for product ${product.id}.`);
  }
}

async function start() {
  try {
    await sequelize.authenticate();
    console.log('Database connected.');

    // Avoid `sync({ alter: true })` on MySQL: Sequelize repeatedly appends duplicate
    // UNIQUE indexes (e.g. email_2, email_3, ...) on every restart until MySQL's 64-key limit.
    await sequelize.sync();
    console.log('Models synced.');

    await runOneOffMigrations();

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
