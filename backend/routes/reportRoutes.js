// routes/reportRoutes.js
// Read-only routes that calculate reports from the transactions:
//   GET /api/dashboard   GET /api/analytics   GET /api/insights
const express = require('express');
const { getDashboard } = require('../controllers/dashboardController');
const { getAnalytics } = require('../controllers/analyticsController');
const { getInsights } = require('../controllers/insightController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/dashboard', protect, getDashboard);
router.get('/analytics', protect, getAnalytics);
router.get('/insights', protect, getInsights);

module.exports = router;
