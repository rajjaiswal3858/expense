// controllers/insightController.js
// "Smart Insights" - RULE-BASED analysis of the user's own data.
// No paid AI API is used: we compute numbers with MongoDB aggregation and
// then apply simple if/else rules to produce saving suggestions.

const asyncHandler = require('../utils/asyncHandler');
const { monthOrCurrent, monthRange, shiftMonth, lastNMonths, daysInMonth, currentMonth } = require('../utils/dateUtils');
const {
  round2,
  getTotals,
  getExpenseByCategory,
  getMonthlySummary,
  getBudgetsWithSpending,
} = require('../utils/financeHelpers');

const percentChange = (current, previous) =>
  previous > 0 ? round2(((current - previous) / previous) * 100) : null;

// @route  GET /api/insights?month=YYYY-MM
// @access Private
const getInsights = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const month = monthOrCurrent(req.query.month);
  const prevMonth = shiftMonth(month, -1);
  const cur = monthRange(month);
  const prev = monthRange(prevMonth);

  const [curTotals, prevTotals, curCategories, prevCategories, last3, budgets] = await Promise.all([
    getTotals(userId, cur.start, cur.end),
    getTotals(userId, prev.start, prev.end),
    getExpenseByCategory(userId, cur.start, cur.end),
    getExpenseByCategory(userId, prev.start, prev.end),
    getMonthlySummary(userId, lastNMonths(month, 3)),
    getBudgetsWithSpending(userId, month),
  ]);

  // ---------- 1. Calculated numbers ----------
  const savings = round2(curTotals.income - curTotals.expense);
  const savingsRate = curTotals.income > 0 ? round2((savings / curTotals.income) * 100) : null;

  const highest = curCategories[0] || null;
  const highestCategory = highest
    ? { ...highest, percent: round2((highest.total / curTotals.expense) * 100) }
    : null;

  const expenseChange = {
    current: curTotals.expense,
    previous: prevTotals.expense,
    percent: percentChange(curTotals.expense, prevTotals.expense),
  };

  // For the current month we divide by days passed so far; for past months by all days.
  const isCurrentMonth = month === currentMonth();
  const totalDays = daysInMonth(month);
  const daysPassed = isCurrentMonth ? new Date().getUTCDate() : totalDays;
  const averageDailySpend = round2(curTotals.expense / daysPassed);
  const projectedExpense = isCurrentMonth ? round2(averageDailySpend * totalDays) : null;

  // Trend of the last 3 months' expenses
  const [e1, e2, e3] = last3.map((m) => m.expense);
  let trend = 'stable';
  if (e1 < e2 && e2 < e3) trend = 'increasing';
  else if (e1 > e2 && e2 > e3) trend = 'decreasing';

  // Category comparison with previous month
  const allCats = new Set([...curCategories, ...prevCategories].map((c) => c.category));
  const categoryComparison = [...allCats]
    .map((category) => {
      const current = (curCategories.find((c) => c.category === category) || { total: 0 }).total;
      const previous = (prevCategories.find((c) => c.category === category) || { total: 0 }).total;
      return { category, current, previous, difference: round2(current - previous), percent: percentChange(current, previous) };
    })
    .sort((a, b) => b.current - a.current);

  // ---------- 2. Rule-based suggestions ----------
  const suggestions = [];
  const add = (level, title, message) => suggestions.push({ level, title, message });
  const share = (category) => {
    const found = curCategories.find((c) => c.category === category);
    return found && curTotals.expense > 0 ? (found.total / curTotals.expense) * 100 : 0;
  };

  if (curTotals.count === 0) {
    add('info', 'No data for this month', 'Add your income and expenses to unlock personalised insights.');
  }

  if (curTotals.income === 0 && curTotals.expense > 0) {
    add('warning', 'No income recorded', 'You have expenses but no income this month. Record your income to track savings correctly.');
  }

  if (savingsRate !== null) {
    if (savings < 0) {
      add('danger', 'Spending more than you earn', `Your expenses are higher than your income by ₹${Math.abs(savings).toLocaleString('en-IN')}. Cut non-essential spending immediately.`);
    } else if (savingsRate < 20) {
      add('warning', 'Low savings rate', `You saved only ${savingsRate}% of your income. Try the 50/30/20 rule: 50% needs, 30% wants, 20% savings.`);
    } else {
      add('success', 'Great saving habit', `You saved ${savingsRate}% of your income this month. Consider investing the extra savings (e.g. SIP / recurring deposit).`);
    }
  }

  if (highestCategory && highestCategory.percent > 40) {
    add('tip', `${highestCategory.category} dominates your spending`, `${highestCategory.category} is ${highestCategory.percent}% of your expenses. Reducing it by 10% would save ₹${round2(highestCategory.total * 0.1).toLocaleString('en-IN')}.`);
  }

  if (expenseChange.percent !== null) {
    if (expenseChange.percent > 10) {
      add('warning', 'Expenses increased', `You spent ${expenseChange.percent}% more than last month. Review where the extra money went.`);
    } else if (expenseChange.percent < -10) {
      add('success', 'Expenses decreased', `You spent ${Math.abs(expenseChange.percent)}% less than last month. Keep it up!`);
    }
  }

  // Categories that jumped by more than 25% compared to last month (top 2)
  categoryComparison
    .filter((c) => c.percent !== null && c.percent > 25)
    .slice(0, 2)
    .forEach((c) => add('tip', `${c.category} spending jumped`, `${c.category} went up by ${c.percent}% (₹${c.previous.toLocaleString('en-IN')} → ₹${c.current.toLocaleString('en-IN')}).`));

  if (share('Food') > 30) {
    add('tip', 'High food expenses', 'Food is more than 30% of your spending. Cooking at home and planning meals can cut this a lot.');
  }
  if (share('Shopping') + share('Entertainment') > 30) {
    add('tip', 'Watch discretionary spending', 'Shopping + Entertainment exceed 30% of expenses. Try a 24-hour wait before non-essential purchases.');
  }

  if (trend === 'increasing') {
    add('warning', 'Rising spending trend', 'Your expenses have increased for 3 months in a row. Set budgets to control this trend.');
  }

  if (projectedExpense !== null && curTotals.income > 0 && projectedExpense > curTotals.income) {
    add('warning', 'Projected overspending', `At ₹${averageDailySpend.toLocaleString('en-IN')}/day you may spend about ₹${projectedExpense.toLocaleString('en-IN')} this month - more than your income.`);
  }

  budgets.filter((b) => b.status === 'exceeded').forEach((b) =>
    add('danger', `${b.category} budget exceeded`, `You spent ₹${b.spent.toLocaleString('en-IN')} against a budget of ₹${b.limit.toLocaleString('en-IN')} (${b.percent}%).`)
  );
  budgets.filter((b) => b.status === 'warning').forEach((b) =>
    add('warning', `${b.category} budget almost used`, `${b.percent}% of your ${b.category} budget is used. Only ₹${b.remaining.toLocaleString('en-IN')} left.`)
  );

  if (budgets.length === 0 && curTotals.expense > 0) {
    add('tip', 'Set a budget', 'You have no budgets for this month. Setting an overall budget helps you control spending.');
  }

  res.json({
    month,
    previousMonth: prevMonth,
    highlights: {
      income: curTotals.income,
      expense: curTotals.expense,
      savings,
      savingsRate,
      highestCategory,
      expenseChange,
      averageDailySpend,
      projectedExpense,
      trend,
    },
    last3Months: last3,
    categoryComparison,
    suggestions,
  });
});

module.exports = { getInsights };
