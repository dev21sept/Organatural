const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Review = sequelize.define('Review', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  productId: { type: DataTypes.INTEGER, allowNull: false },
  // Null for reviews the admin adds directly (not tied to a logged-in customer's submission).
  customerId: { type: DataTypes.INTEGER, allowNull: true },
  customerName: { type: DataTypes.STRING, allowNull: false },
  rating: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1, max: 5 } },
  comment: { type: DataTypes.TEXT, allowNull: true },
  image: { type: DataTypes.STRING, allowNull: true },
  images: {
    type: DataTypes.JSON,
    allowNull: true,
    get() {
      const raw = this.getDataValue('images');
      if (typeof raw === 'string') {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) return parsed;
        } catch { /* fall through */ }
      }
      if (Array.isArray(raw)) return raw;
      const single = this.getDataValue('image');
      return single ? [single] : [];
    },
  },
}, {
  tableName: 'reviews',
  timestamps: true,
});

module.exports = Review;
