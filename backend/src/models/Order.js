const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Order = sequelize.define('Order', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  orderNumber: { type: DataTypes.STRING, allowNull: false, unique: 'uq_orders_order_number' },
  customerId: { type: DataTypes.INTEGER, allowNull: true },

  customerName: { type: DataTypes.STRING, allowNull: false },
  customerEmail: { type: DataTypes.STRING, allowNull: false },
  customerPhone: { type: DataTypes.STRING, allowNull: true },

  shippingAddress: { type: DataTypes.TEXT, allowNull: false },

  subtotal: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  shippingFee: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  discount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  couponCode: { type: DataTypes.STRING, allowNull: true },
  totalAmount: { type: DataTypes.DECIMAL(10, 2), allowNull: false },

  paymentMethod: { type: DataTypes.ENUM('cod', 'online'), defaultValue: 'cod' },
  paymentStatus: { type: DataTypes.ENUM('pending', 'paid', 'failed', 'refunded'), defaultValue: 'pending' },

  status: {
    type: DataTypes.ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'),
    defaultValue: 'pending',
  },

  trackingNumber: { type: DataTypes.STRING, allowNull: true },

  razorpayOrderId: { type: DataTypes.STRING, allowNull: true },
  razorpayPaymentId: { type: DataTypes.STRING, allowNull: true },

  // Where the order was placed from — 'website' is our own cart/checkout (orderController.create),
  // 'shiprocket' came in through the Shiprocket (Fastrr) Checkout widget's order webhook.
  channel: { type: DataTypes.ENUM('website', 'shiprocket'), defaultValue: 'website' },
  // The raw id/number Shiprocket sent us for this order, kept for de-duplicating webhook retries
  // and for matching this order back up in the Shiprocket dashboard.
  shiprocketOrderRef: { type: DataTypes.STRING, allowNull: true },
}, {
  tableName: 'orders',
  timestamps: true,
});

module.exports = Order;
