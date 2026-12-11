// controllers/dashboardController.js
// Everything the dashboard page needs, in ONE request.
// All numbers are calculated from MongoDB - nothing is hard-coded.

const Transaction = require('../models/Transaction');
const asyncHandler = require('../utils/asyncHandler');
const { monthOrCurrent, monthRange, lastNMonths } = require('../utils/dateUtils');
const { getTotals, getMonthlySummary, getBudgetsWithSpending, round2 } = require('../utils/financeHelpers');

// @route  GET /api/dashboard?month=YYYY-MM
// @access Private
const getDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const month = monthOrCurrent(req.query.month);
  const { start, end } = monthRange(month);

  const [allTime, thisMonth, recentTransactions, monthlySummary, budgets] = await Promise.all([
    getTotals(userId), // all-time totals -> balance
    getTotals(userId, start, end), // selected month only
    Transaction.find({ user: userId }).sort({ date: -1, createdAt: -1 }).limit(5),
    getMonthlySummary(userId, lastNMonths(month, 6)),
    getBudgetsWithSpending(userId, month),
  ]);

  const savings = round2(thisMonth.income - thisMonth.expense);
  const savingsRate = thisMonth.income > 0 ? round2((savings / thisMonth.income) * 100) : 0;

  res.json({
    month,
    balance: round2(allTime.income - allTime.expense),
    allTime: { income: allTime.income, expense: allTime.expense, count: allTime.count },
    monthStats: {
      income: thisMonth.income,
      expense: thisMonth.expense,
      savings,
      savingsRate,
      count: thisMonth.count,
    },
    recentTransactions,
    monthlySummary,
    // Only the budgets that need attention
    budgetAlerts: budgets.filter((b) => b.status !== 'safe'),
  });
});

module.exports = { getDashboard };
