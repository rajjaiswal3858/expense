// server.js
// Entry point of the backend. Run with:  npm run dev   (or  npm start)

const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true }); // load variables from backend/.env

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const constants = require('./config/constants');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

// ---- Check required environment variables before starting ----
if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
  console.error('❌ MONGO_URI and JWT_SECRET must be set in backend/.env (copy .env.example to .env)');
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.warn('⚠️  JWT_SECRET is short. Use at least 32 random characters.');
}

const app = express();
const PORT = process.env.PORT || 5000;

// On hosting sites (Render, Railway...) requests come through a proxy.
// This makes req.ip the real visitor's IP, so the login rate limiter
// counts each visitor separately instead of everyone as one.
app.set('trust proxy', 1);

// ---- Global middleware ----
app.use(cors()); // allows the frontend to call the API even from another port (e.g. VS Code Live Server)
app.use(express.json({ limit: '10kb' })); // parse JSON bodies; small limit protects the server

// Basic security headers (simple version of what the "helmet" package does)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

// ---- API routes ----
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Dropdown lists for the frontend (categories, payment methods ...)
app.get('/api/meta', (req, res) =>
  res.json({
    categories: constants.CATEGORIES,
    types: constants.TRANSACTION_TYPES,
    paymentMethods: constants.PAYMENT_METHODS,
    budgetCategories: constants.BUDGET_CATEGORIES,
    budgetWarningPercent: constants.BUDGET_WARNING_PERCENT,
  })
);

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/budgets', require('./routes/budgetRoutes'));
app.use('/api', require('./routes/reportRoutes')); // /api/dashboard, /api/analytics, /api/insights

// Unknown /api/... route -> JSON 404
app.use('/api', notFound);

// ---- Serve the frontend (HTML/CSS/JS) from the ../frontend folder ----
const frontendPath = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendPath));

// Any other unknown page -> show the 404 page
app.use((req, res) => res.status(404).sendFile(path.join(frontendPath, '404.html')));

// ---- Error handler (must be the LAST middleware) ----
app.use(errorHandler);

// ---- Start: connect to the database first, then listen ----
connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
  });
});
