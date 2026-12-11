// utils/financeHelpers.js
// Reusable MongoDB aggregation queries shared by the dashboard,
// budgets, analytics and insights controllers.

const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const { monthRange } = require('./dateUtils');
const { BUDGET_WARNING_PERCENT } = require('../config/constants');

const toObjectId = (id) => new mongoose.Types.ObjectId(String(id));
const round2 = (n) => Math.round((n || 0) * 100) / 100;

// Total income and expense of a user between two dates.
// If start/end are not given -> all time.
const getTotals = async (userId, start, end) => {
  const match = { user: toObjectId(userId) };
  if (start && end) match.date = { $gte: start, $lt: end };

  const result = await Transaction.aggregate([
    { $match: match },
    { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } },
  ]);

  const totals = { income: 0, expense: 0, count: 0 };
  result.forEach((r) => {
    totals[r._id] = round2(r.total);
    totals.count += r.count;
  });
  return totals;
};

// Expense total for each category in a date range, highest first
const getExpenseByCategory = async (userId, start, end) => {
  const result = await Transaction.aggregate([
    { $match: { user: toObjectId(userId), type: 'expense', date: { $gte: start, $lt: end } } },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);
  return result.map((r) => ({ category: r._id, total: round2(r.total), count: r.count }));
};

// Income & expense per month ("YYYY-MM") for a list of months
const getMonthlySummary = async (userId, months) => {
  const start = monthRange(months[0]).start;
  const end = monthRange(months[months.length - 1]).end;

  const result = await Transaction.aggregate([
    { $match: { user: toObjectId(userId), date: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: { month: { $dateToString: { format: '%Y-%m', date: '$date' } }, type: '$type' },
        total: { $sum: '$amount' },
      },
    },
  ]);

  // Start every month at zero, so months without data still appear in charts
  const summary = months.map((m) => ({ month: m, income: 0, expense: 0, savings: 0 }));
  result.forEach((r) => {
    const row = summary.find((s) => s.month === r._id.month);
    if (row) row[r._id.type] = round2(r.total);
  });
  summary.forEach((s) => (s.savings = round2(s.income - s.expense)));
  return summary;
};

// All budgets of a month with how much has been spent against each one.
// status: "safe" (< 80%), "warning" (80% - 100%), "exceeded" (> 100%)
const getBudgetsWithSpending = async (userId, month) => {
  const budgets = await Budget.find({ user: userId, month }).sort({ category: 1 });
  if (budgets.length === 0) return [];

  const { start, end } = monthRange(month);
  const byCategory = await getExpenseByCategory(userId, start, end);
  const totalSpent = byCategory.reduce((sum, c) => sum + c.total, 0);

  return budgets.map((b) => {
    const spent =
      b.category === 'Overall'
        ? round2(totalSpent)
        : (byCategory.find((c) => c.category === b.category) || { total: 0 }).total;
    const percent = round2((spent / b.limit) * 100);

    let status = 'safe';
    if (spent > b.limit) status = 'exceeded';
    else if (percent >= BUDGET_WARNING_PERCENT) status = 'warning';

    return {
      ...b.toJSON(),
      spent,
      remaining: round2(b.limit - spent),
      percent,
      status,
    };
  });
};

module.exports = { toObjectId, round2, getTotals, getExpenseByCategory, getMonthlySummary, getBudgetsWithSpending };
