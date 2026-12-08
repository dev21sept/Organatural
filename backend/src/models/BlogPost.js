const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const BlogPost = sequelize.define('BlogPost', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING, allowNull: false },
  slug: { type: DataTypes.STRING, allowNull: false, unique: 'uq_blog_posts_slug' },
  excerpt: { type: DataTypes.STRING, allowNull: true },
  content: { type: DataTypes.TEXT, allowNull: false },
  image: { type: DataTypes.STRING, allowNull: true },
  author: { type: DataTypes.STRING, defaultValue: 'OrgaNatural Team' },
  status: { type: DataTypes.ENUM('published', 'draft'), defaultValue: 'published' },
}, {
  tableName: 'blog_posts',
  timestamps: true,
});

module.exports = BlogPost;
