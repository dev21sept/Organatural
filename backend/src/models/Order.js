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

  // Structured shipping fields — needed to push an order to a shipping API (Shipmozo) which
  // requires an exact pincode/city/state, not a free-text blob. Nullable because older orders
  // placed before this field existed won't have them; every new order-creation path fills them.
  shippingLine1: { type: DataTypes.STRING, allowNull: true },
  shippingLine2: { type: DataTypes.STRING, allowNull: true },
  shippingCity: { type: DataTypes.STRING, allowNull: true },
  shippingState: { type: DataTypes.STRING, allowNull: true },
  shippingPincode: { type: DataTypes.STRING, allowNull: true },
  shippingCountry: { type: DataTypes.STRING, allowNull: true, defaultValue: 'India' },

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

  // Shipmozo (shipping/courier) push status — set automatically once the order is confirmed.
  shipmozoStatus: {
    type: DataTypes.ENUM('not_pushed', 'pushed', 'assigned', 'failed'),
    defaultValue: 'not_pushed',
  },
  shipmozoOrderId: { type: DataTypes.STRING, allowNull: true }, // Shipmozo's internal order id
  shipmozoAwbNumber: { type: DataTypes.STRING, allowNull: true },
  shipmozoCourier: { type: DataTypes.STRING, allowNull: true },
  shipmozoError: { type: DataTypes.STRING, allowNull: true }, // last failure message, for admin visibility
}, {
  tableName: 'orders',
  timestamps: true,
});

module.exports = Order;
