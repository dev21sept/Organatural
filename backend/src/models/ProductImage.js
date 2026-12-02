const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const ProductImage = sequelize.define('ProductImage', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  productId: { type: DataTypes.INTEGER, allowNull: false },
  url: { type: DataTypes.STRING, allowNull: false },
  position: { type: DataTypes.INTEGER, defaultValue: 0 },
}, {
  tableName: 'product_images',
  timestamps: true,
});

module.exports = ProductImage;
