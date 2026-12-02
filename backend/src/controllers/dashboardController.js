const { Op, fn, col, literal } = require('sequelize');
const { Order, OrderItem, Product, Customer, sequelize } = require('../models');

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

exports.summary = async (req, res) => {
  try {
    const today = startOfDay(new Date());
    const last7Start = new Date(today);
    last7Start.setDate(last7Start.getDate() - 6);
    const last30Start = new Date(today);
    last30Start.setDate(last30Start.getDate() - 29);

    const [todaySales, totalOrders, totalCustomers, totalProducts] = await Promise.all([
      Order.sum('totalAmount', { where: { createdAt: { [Op.gte]: today } } }),
      Order.count(),
      Customer.count(),
      Product.count(),
    ]);

    const statusCounts = await Order.findAll({
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      group: ['status'],
      raw: true,
    });

    const statusMap = { pending: 0, confirmed: 0, processing: 0, shipped: 0, delivered: 0, cancelled: 0 };
    statusCounts.forEach((row) => { statusMap[row.status] = Number(row.count); });

    const salesLast7Days = await Order.findAll({
      attributes: [
        [fn('DATE', col('createdAt')), 'date'],
        [fn('SUM', col('totalAmount')), 'total'],
        [fn('COUNT', col('id')), 'orders'],
      ],
      where: { createdAt: { [Op.gte]: last7Start } },
      group: [literal('DATE(`createdAt`)')],
      order: [[literal('DATE(`createdAt`)'), 'ASC']],
      raw: true,
    });

    const salesLast30Days = await Order.findAll({
      attributes: [
        [fn('DATE', col('createdAt')), 'date'],
        [fn('SUM', col('totalAmount')), 'total'],
        [fn('COUNT', col('id')), 'orders'],
      ],
      where: { createdAt: { [Op.gte]: last30Start } },
      group: [literal('DATE(`createdAt`)')],
      order: [[literal('DATE(`createdAt`)'), 'ASC']],
      raw: true,
    });

    const topProducts = await OrderItem.findAll({
      attributes: [
        'productId', 'title',
        [fn('SUM', col('quantity')), 'unitsSold'],
        [fn('SUM', literal('price * quantity')), 'revenue'],
      ],
      group: ['productId', 'title'],
      order: [[literal('unitsSold'), 'DESC']],
      limit: 5,
      raw: true,
    });

    const recentOrders = await Order.findAll({
      order: [['createdAt', 'DESC']],
      limit: 8,
    });

    res.json({
      todaySales: Number(todaySales) || 0,
      totalOrders,
      totalCustomers,
      totalProducts,
      statusCounts: statusMap,
      salesLast7Days,
      salesLast30Days,
      topProducts,
      recentOrders,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load dashboard', error: err.message });
  }
};
