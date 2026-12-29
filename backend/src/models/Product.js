const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Product = sequelize.define('Product', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING, allowNull: false },
  slug: { type: DataTypes.STRING, allowNull: false, unique: 'uq_products_slug' },
  description: { type: DataTypes.TEXT, allowNull: true },
  categoryId: { type: DataTypes.INTEGER, allowNull: true },

  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  discountPrice: { type: DataTypes.DECIMAL(10, 2), allowNull: true },

  sku: { type: DataTypes.STRING, allowNull: true },
  stock: { type: DataTypes.INTEGER, defaultValue: 0 },

  weight: { type: DataTypes.DECIMAL(10, 2), allowNull: true, comment: 'in grams' },
  length: { type: DataTypes.DECIMAL(10, 2), allowNull: true, comment: 'in cm' },
  width: { type: DataTypes.DECIMAL(10, 2), allowNull: true, comment: 'in cm' },
  height: { type: DataTypes.DECIMAL(10, 2), allowNull: true, comment: 'in cm' },

  // Size/pack options, e.g. [{ name: '400g', price: 600, discountPrice: 549, weight: 400 }]
  variants: {
    type: DataTypes.JSON,
    allowNull: true,
    get() {
      const raw = this.getDataValue('variants');
      if (typeof raw !== 'string') return raw;
      try { return JSON.parse(raw); } catch { return null; }
    },
  },

  status: { type: DataTypes.ENUM('active', 'draft', 'archived'), defaultValue: 'active' },
  // Optional manual serial/display position (1, 2, 3...) set from admin; NULLs sort after numbered items.
  sortOrder: { type: DataTypes.INTEGER, allowNull: true },
  isBestSeller: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },

  // Short product demo clip shown floating on the product page. Same storage path
  // convention as images (served from /uploads/products/:filename, backed by stored_images).
  video: { type: DataTypes.STRING, allowNull: true },
}, {
  tableName: 'products',
  timestamps: true,
});

module.exports = Product;
