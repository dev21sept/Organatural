const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const { StoredImage } = require('./models');

const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const orderRoutes = require('./routes/orderRoutes');
const customerRoutes = require('./routes/customerRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const blogRoutes = require('./routes/blogRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const couponRoutes = require('./routes/couponRoutes');
const shiprocketRoutes = require('./routes/shiprocketRoutes');

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1); // behind Nginx / a hosting proxy

// Only the storefront (which also serves /admin) may call the API from a browser.
// CLIENT_URL can hold several origins separated by commas, e.g.
//   CLIENT_URL=https://organatural.in,https://www.organatural.in
// If it is empty, every origin is allowed (local development).
const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
}));
// Shiprocket's webhook signature is computed over the exact raw request body, so we keep a
// copy of it here before body-parser re-serializes anything (see shiprocketController.verifySignature).
app.use(express.json({
  limit: '1mb',
  verify: (req, res, buf) => { req.rawBody = buf; },
}));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
// Fallback for uploaded images/videos stored as LONGBLOB in MySQL (`stored_images`).
// Video needs HTTP Range support to seek/scrub and to play at all on iOS Safari, so this
// honors a Range header the same way express.static would for a file on disk.
app.get('/uploads/products/:filename', async (req, res, next) => {
  try {
    const img = await StoredImage.findOne({ where: { filename: req.params.filename } });
    if (!img) return next();

    res.set('Content-Type', img.mimeType);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Accept-Ranges', 'bytes');

    const total = img.data.length;
    const range = req.headers.range;
    if (!range) return res.send(img.data);

    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!match) {
      res.status(416).set('Content-Range', `bytes */${total}`);
      return res.end();
    }
    const start = match[1] ? parseInt(match[1], 10) : 0;
    const end = match[2] ? parseInt(match[2], 10) : total - 1;
    if (start >= total || end >= total || start > end) {
      res.status(416).set('Content-Range', `bytes */${total}`);
      return res.end();
    }

    res.status(206);
    res.set('Content-Range', `bytes ${start}-${end}/${total}`);
    res.set('Content-Length', String(end - start + 1));
    return res.end(img.data.subarray(start, end + 1));
  } catch (err) {
    return next(err);
  }
});

// The built storefront + /admin (organatural-react) is copied into backend/public by
// `npm run build:admin` (see package.json / scripts/copy-admin-build.js), so the same
// server + domain can serve the website, the admin panel AND the API — no separate
// frontend deployment or CORS needed. Until it's built, these routes just 404 (normal
// during backend-only local dev).
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const FRONTEND_BUILT = fs.existsSync(path.join(PUBLIC_DIR, 'index.html'));
if (FRONTEND_BUILT) {
  app.use(express.static(PUBLIC_DIR));
}

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/blog', blogRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/shiprocket', shiprocketRoutes);

// Anything under /api or /uploads that didn't match a route above is a real 404.
// Anything else is a client-side route (/, /login, /admin/orders, ...) — let React Router
// handle it by serving the SPA shell, same as any other single-page app host would.
app.use((req, res) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return res.status(404).json({ message: 'Route not found' });
  }
  if (FRONTEND_BUILT && req.method === 'GET') {
    return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
  }
  res.status(404).json({ message: 'Route not found' });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

module.exports = app;
