const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

// Holds uploaded image binaries in MySQL (LONGBLOB) so uploads survive ephemeral
// container redeploys where local disk (`backend/uploads/`) is wiped.
const StoredImage = sequelize.define('StoredImage', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  filename: { type: DataTypes.STRING, allowNull: false, unique: 'uq_stored_images_filename' },
  mimeType: { type: DataTypes.STRING, allowNull: false },
  data: { type: DataTypes.BLOB('long'), allowNull: false },
  size: { type: DataTypes.INTEGER, allowNull: false },
}, {
  tableName: 'stored_images',
  timestamps: true,
});

module.exports = StoredImage;
