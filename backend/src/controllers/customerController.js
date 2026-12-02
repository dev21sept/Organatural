const { Op } = require('sequelize');
const { Customer, Order, Address } = require('../models');

exports.list = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const where = {};
    if (search) {
      where[Op.or] = [
        { firstName: { [Op.like]: `%${search}%` } },
        { lastName: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } },
      ];
    }

    const offset = (Number(page) - 1) * Number(limit);
    const { rows, count } = await Customer.findAndCountAll({
      where,
      attributes: { exclude: ['password'] },
      order: [['createdAt', 'DESC']],
      limit: Number(limit),
      offset,
    });

    res.json({ customers: rows, total: count, page: Number(page), totalPages: Math.ceil(count / limit) });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch customers', error: err.message });
  }
};

exports.getOne = async (req, res) => {
  const customer = await Customer.findByPk(req.params.id, {
    attributes: { exclude: ['password'] },
    include: [{ model: Order, as: 'orders' }, { model: Address, as: 'addresses' }],
  });
  if (!customer) return res.status(404).json({ message: 'Customer not found' });
  res.json(customer);
};

exports.updateStatus = async (req, res) => {
  const customer = await Customer.findByPk(req.params.id);
  if (!customer) return res.status(404).json({ message: 'Customer not found' });
  customer.status = req.body.status;
  await customer.save();
  res.json(customer);
};

// Customer self-profile endpoints
exports.myProfile = async (req, res) => {
  const customer = await Customer.findByPk(req.user.id, {
    attributes: { exclude: ['password'] },
    include: [{ model: Address, as: 'addresses' }],
  });
  res.json(customer);
};

exports.updateMyProfile = async (req, res) => {
  const customer = await Customer.findByPk(req.user.id);
  const { firstName, lastName, phone } = req.body;
  customer.firstName = firstName ?? customer.firstName;
  customer.lastName = lastName ?? customer.lastName;
  customer.phone = phone ?? customer.phone;
  await customer.save();
  res.json(customer);
};

exports.addAddress = async (req, res) => {
  const address = await Address.create({ ...req.body, customerId: req.user.id });
  res.status(201).json(address);
};

exports.updateAddress = async (req, res) => {
  const address = await Address.findOne({ where: { id: req.params.addressId, customerId: req.user.id } });
  if (!address) return res.status(404).json({ message: 'Address not found' });
  Object.assign(address, req.body);
  await address.save();
  res.json(address);
};

exports.deleteAddress = async (req, res) => {
  const address = await Address.findOne({ where: { id: req.params.addressId, customerId: req.user.id } });
  if (!address) return res.status(404).json({ message: 'Address not found' });
  await address.destroy();
  res.json({ message: 'Address deleted' });
};
