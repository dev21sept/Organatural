require('dotenv').config();
const app = require('./app');
const sequelize = require('./config/db');
require('./models');

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await sequelize.authenticate();
    console.log('Database connected.');

    // Avoid `sync({ alter: true })` on MySQL: Sequelize repeatedly appends duplicate
    // UNIQUE indexes (e.g. email_2, email_3, ...) on every restart until MySQL's 64-key limit.
    await sequelize.sync();
    console.log('Models synced.');

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
