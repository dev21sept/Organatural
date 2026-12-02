require('dotenv').config();
const bcrypt = require('bcryptjs');
const sequelize = require('../config/db');
const { Admin } = require('../models');

async function seed() {
  await sequelize.authenticate();
  await sequelize.sync();

  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  const existing = await Admin.findOne({ where: { email } });
  if (existing) {
    console.log(`Admin already exists: ${email}`);
    process.exit(0);
  }

  const hashed = await bcrypt.hash(password, 10);
  await Admin.create({ name: 'Super Admin', email, password: hashed, role: 'super_admin' });
  console.log(`Admin created: ${email} / (password from .env)`);
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
