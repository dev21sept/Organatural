const jwt = require('jsonwebtoken');

function verifyToken(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function requireAdmin(req, res, next) {
  verifyToken(req, res, () => {
    if (req.user.type !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }
    next();
  });
}

function requireCustomer(req, res, next) {
  verifyToken(req, res, () => {
    if (req.user.type !== 'customer') {
      return res.status(403).json({ message: 'Customer access required' });
    }
    next();
  });
}

// For routes open to guests (e.g. checkout): attaches req.user if a valid token is sent, never rejects.
function optionalAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (token) {
    try {
      req.user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      req.user = null;
    }
  }
  next();
}

module.exports = { verifyToken, requireAdmin, requireCustomer, optionalAuth };
