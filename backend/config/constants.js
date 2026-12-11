// config/constants.js
// Fixed lists used by models, validation and the frontend (via GET /api/meta).
// Keeping them in ONE place avoids typos and mismatches.

const CATEGORIES = [
  'Food',
  'Shopping',
  'Travel',
  'Education',
  'Entertainment',
  'Healthcare',
  'Bills',
  'Salary',
  'Other',
];

const TRANSACTION_TYPES = ['income', 'expense'];

const PAYMENT_METHODS = ['Cash', 'UPI', 'Debit Card', 'Credit Card', 'Net Banking', 'Wallet', 'Other'];

// Budgets are for spending, so "Salary" is not allowed.
// "Overall" means one total budget for the whole month.
const BUDGET_CATEGORIES = ['Overall', ...CATEGORIES.filter((c) => c !== 'Salary')];

// A budget shows a warning when spending reaches this percentage.
const BUDGET_WARNING_PERCENT = 80;

module.exports = {
  CATEGORIES,
  TRANSACTION_TYPES,
  PAYMENT_METHODS,
  BUDGET_CATEGORIES,
  BUDGET_WARNING_PERCENT,
};
