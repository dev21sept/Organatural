const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Admin, Customer } = require('../models');

function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

// ---------- Admin ----------

exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await Admin.findOne({ where: { email } });
    if (!admin) return res.status(401).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, admin.password);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const token = signToken({ id: admin.id, type: 'admin', role: admin.role });
    res.json({
      token,
      admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed', error: err.message });
  }
};

// ---------- Common login (website login page) ----------
// One form for everyone: admin credentials open the admin panel, customer credentials open the account.
exports.login = async (req, res) => {
  try {
    const identifier = String(req.body.email || '').trim();
    const password = String(req.body.password || '');
    if (!identifier || !password) return res.status(400).json({ message: 'Email and password are required' });

    // The single login field accepts either an email or a phone number — lets a customer who
    // only ever gave a phone number (e.g. a claimed phone-only Shiprocket checkout) log in too.
    const isEmail = identifier.includes('@');
    const where = isEmail ? { email: identifier } : { phone: identifier };

    const admin = isEmail ? await Admin.findOne({ where }) : null;
    if (admin && await bcrypt.compare(password, admin.password)) {
      const token = signToken({ id: admin.id, type: 'admin', role: admin.role });
      return res.json({
        type: 'admin',
        token,
        admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
      });
    }

    const customer = await Customer.findOne({ where });
    if (customer && customer.password && await bcrypt.compare(password, customer.password)) {
      if (customer.status === 'blocked') {
        return res.status(403).json({ message: 'Your account has been blocked' });
      }
      const token = signToken({ id: customer.id, type: 'customer' });
      return res.json({
        type: 'customer',
        token,
        customer: { id: customer.id, firstName: customer.firstName, lastName: customer.lastName, email: customer.email },
      });
    }

    res.status(401).json({ message: 'Invalid email or password' });
  } catch (err) {
    res.status(500).json({ message: 'Login failed', error: err.message });
  }
};

// ---------- Customer ----------

exports.customerRegister = async (req, res) => {
  try {
    const { firstName, lastName, email, phone, password } = req.body;

    let existing = await Customer.findOne({ where: { email } });
    // No lead under this email — a phone-only Shiprocket order (no email collected) may still
    // have created a lead under this same phone number. Match that too, so it gets claimed.
    if (!existing && phone) {
      existing = await Customer.findOne({ where: { phone } });
    }
    // A real account (has a password) with this email already exists — reject as usual.
    if (existing && existing.password) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const hashed = await bcrypt.hash(password, 10);
    let customer;
    if (existing) {
      // This email only exists as a lead (from a Shiprocket order or CSV import) with no
      // password — let them "claim" it, so their past orders immediately show up under
      // My Orders once they set a password here.
      existing.firstName = firstName || existing.firstName;
      existing.lastName = lastName || existing.lastName;
      existing.email = existing.email || email;
      existing.phone = phone || existing.phone;
      existing.password = hashed;
      existing.source = 'signup';
      await existing.save();
      customer = existing;
    } else {
      customer = await Customer.create({ firstName, lastName, email, phone, password: hashed });
    }

    const token = signToken({ id: customer.id, type: 'customer' });
    res.status(201).json({
      token,
      customer: { id: customer.id, firstName: customer.firstName, lastName: customer.lastName, email: customer.email },
    });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed', error: err.message });
  }
};

exports.customerLogin = async (req, res) => {
  try {
    // Accept either field as the identifier so a customer who only ever gave a phone number
    // (e.g. a phone-only Shiprocket checkout, once claimed) can log in with it too.
    const { email, phone, password } = req.body;
    const identifier = email || phone;
    const customer = identifier
      ? await Customer.findOne({ where: email ? { email } : { phone: identifier } })
      : null;
    if (!customer) return res.status(401).json({ message: 'Invalid email or password' });

    if (customer.status === 'blocked') {
      return res.status(403).json({ message: 'Your account has been blocked' });
    }

    const ok = customer.password ? await bcrypt.compare(password, customer.password) : false;
    if (!ok) return res.status(401).json({ message: 'Invalid email or password' });

    const token = signToken({ id: customer.id, type: 'customer' });
    res.json({
      token,
      customer: { id: customer.id, firstName: customer.firstName, lastName: customer.lastName, email: customer.email },
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed', error: err.message });
  }
};

// Change password for whoever is logged in (admin or customer).
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }
    if (String(newPassword).length < 8) {
      return res.status(400).json({ message: 'New password must be at least 8 characters' });
    }

    const Model = req.user.type === 'admin' ? Admin : Customer;
    const user = await Model.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'Account not found' });

    const ok = await bcrypt.compare(currentPassword, user.password);
    if (!ok) return res.status(401).json({ message: 'Current password is incorrect' });

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ message: 'Password updated' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to change password', error: err.message });
  }
};

exports.me = async (req, res) => {
  try {
    if (req.user.type === 'admin') {
      const admin = await Admin.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
      return res.json({ type: 'admin', user: admin });
    }
    const customer = await Customer.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
    res.json({ type: 'customer', user: customer });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch profile', error: err.message });
  }
};
