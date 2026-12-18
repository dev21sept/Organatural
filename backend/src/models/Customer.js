const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Customer = sequelize.define('Customer', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  firstName: { type: DataTypes.STRING, allowNull: false },
  lastName: { type: DataTypes.STRING, allowNull: true },
  // Nullable because a phone-only Shiprocket order (no email collected) still needs a lead
  // account to be created, matched/claimed by phone; see authController and shiprocketController.
  email: { type: DataTypes.STRING, allowNull: true, unique: 'uq_customers_email' },
  phone: { type: DataTypes.STRING, allowNull: true },
  // Null for imported leads (no website account yet) — they only ever placed an order/signed up
  // as a Shopify customer. A lead with no password simply can't log in; see authController.
  password: { type: DataTypes.STRING, allowNull: true },
  status: { type: DataTypes.ENUM('active', 'blocked'), defaultValue: 'active' },
  // 'signup' = registered on the website with a password. 'import' = brought in as a lead
  // from past order/customer data (name, email, phone) with no account/password.
  // 'shiprocket' = created from a live Shiprocket (Fastrr) Checkout order webhook — login for
  // these customers happens entirely inside the Shiprocket widget, not on our website.
  source: { type: DataTypes.ENUM('signup', 'import', 'shiprocket'), defaultValue: 'signup' },
}, {
  tableName: 'customers',
  timestamps: true,
});

module.exports = Customer;
