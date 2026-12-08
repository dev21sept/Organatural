const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Wishlist = sequelize.define('Wishlist', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  customerId: { type: DataTypes.INTEGER, allowNull: false },
  productId: { type: DataTypes.INTEGER, allowNull: false },
}, {
  tableName: 'wishlists',
  timestamps: true,
  indexes: [{ unique: true, name: 'uq_wishlists_customer_product', fields: ['customerId', 'productId'] }],
});

module.exports = Wishlist;
