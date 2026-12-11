// controllers/analyticsController.js
// Data for the Chart.js charts on the Analytics page.

const Transaction = require('../models/Transaction');
const asyncHandler = require('../utils/asyncHandler');
const { monthOrCurrent, monthRange, lastNMonths, daysInMonth } = require('../utils/dateUtils');
const { toObjectId, round2, getExpenseByCategory, getMonthlySummary } = require('../utils/financeHelpers');

// @route  GET /api/analytics?month=YYYY-MM&months=6
// @access Private
const getAnalytics = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const month = monthOrCurrent(req.query.month);
  const months = [3, 6, 12].includes(Number(req.query.months)) ? Number(req.query.months) : 6;
  const { start, end } = monthRange(month);

  const [categoryBreakdown, monthlyTrend, paymentAgg, dailyAgg] = await Promise.all([
    // 1. Doughnut chart: expenses by category for the selected month
    getExpenseByCategory(userId, start, end),

    // 2. Bar chart: income vs expense for the last N months
    getMonthlySummary(userId, lastNMonths(month, months)),

    // 3. Pie chart: expenses by payment method for the selected month
    Transaction.aggregate([
      { $match: { user: toObjectId(userId), type: 'expense', date: { $gte: start, $lt: end } } },
      { $group: { _id: '$paymentMethod', total: { $sum: '$amount' } } },
      { $sort: { total: -1 } },
    ]),

    // 4. Line chart: expense of every day in the selected month
    Transaction.aggregate([
      { $match: { user: toObjectId(userId), type: 'expense', date: { $gte: start, $lt: end } } },
      { $group: { _id: { $dayOfMonth: '$date' }, total: { $sum: '$amount' } } },
    ]),
  ]);

  // Fill every day (1..31) so the line chart has no gaps
  const dailyTrend = [];
  for (let day = 1; day <= daysInMonth(month); day++) {
    const found = dailyAgg.find((d) => d._id === day);
    dailyTrend.push({ day, total: found ? round2(found.total) : 0 });
  }

  res.json({
    month,
    months,
    categoryBreakdown,
    monthlyTrend,
    paymentMethodBreakdown: paymentAgg.map((p) => ({ method: p._id, total: round2(p.total) })),
    dailyTrend,
  });
});

module.exports = { getAnalytics };
