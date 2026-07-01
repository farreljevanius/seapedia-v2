const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/authRoutes');
const publicRoutes = require('./routes/publicRoutes');
const storeRoutes = require('./routes/storeRoutes');
const productRoutes = require('./routes/productRoutes');
const walletRoutes = require('./routes/walletRoutes');
const addressRoutes = require('./routes/addressRoutes');
const cartRoutes = require('./routes/cartRoutes');
const buyerOrderRoutes = require('./routes/buyerOrderRoutes');
const sellerOrderRoutes = require('./routes/sellerOrderRoutes');
const discountRoutes = require('./routes/discountRoutes');
const driverRoutes = require('./routes/driverRoutes');
const adminRoutes = require('./routes/adminRoutes');

const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// ── Security middleware ───────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || '*',
    credentials: true,
  })
);

// General API rate limit — mitigates brute force & abuse
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Terlalu banyak permintaan. Silakan coba lagi nanti.' },
});

// Stricter limit specifically for auth endpoints (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan login/registrasi. Silakan coba lagi nanti.' },
});

app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Body parsing — Prisma's parameterized query API protects against SQL
// injection at the data-access layer; this limit guards against oversized payloads.
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// ── Health check ───────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'SEAPEDIA API', timestamp: new Date().toISOString() });
});

// ── Routes ─────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api', publicRoutes); // /api/products, /api/stores, /api/reviews
app.use('/api/discounts', discountRoutes);

app.use('/api/seller/store', storeRoutes);
app.use('/api/seller/products', productRoutes);
app.use('/api/seller', sellerOrderRoutes); // /api/seller/orders, /api/seller/report

app.use('/api/buyer/wallet', walletRoutes);
app.use('/api/buyer/addresses', addressRoutes);
app.use('/api/buyer/cart', cartRoutes);
app.use('/api/buyer', buyerOrderRoutes); // /api/buyer/checkout, /api/buyer/orders, /api/buyer/report

app.use('/api/driver', driverRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
