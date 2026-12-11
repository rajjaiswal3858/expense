// controllers/budgetController.js
// Create, read, update and delete monthly / category budgets.
// Each budget is returned with "spent", "percent" and "status" so the
// frontend can draw progress bars and alerts.

const mongoose = require('mongoose');
const Budget = require('../models/Budget');
const asyncHandler = require('../utils/asyncHandler');
const { validateBudget } = require('../utils/validators');
const { monthOrCurrent } = require('../utils/dateUtils');
const { getBudgetsWithSpending } = require('../utils/financeHelpers');

// @route  GET /api/budgets?month=YYYY-MM
// @access Private
const getBudgets = asyncHandler(async (req, res) => {
  const month = monthOrCurrent(req.query.month);
  const budgets = await getBudgetsWithSpending(req.user._id, month);

  const summary = {
    total: budgets.length,
    safe: budgets.filter((b) => b.status === 'safe').length,
    warning: budgets.filter((b) => b.status === 'warning').length,
    exceeded: budgets.filter((b) => b.status === 'exceeded').length,
  };

  res.json({ month, budgets, summary });
});

// @route  POST /api/budgets
// @access Private
const createBudget = asyncHandler(async (req, res) => {
  const { errors, data } = validateBudget(req.body);
  if (errors.length) return res.status(400).json({ message: errors.join(', ') });

  const exists = await Budget.findOne({ user: req.user._id, category: data.category, month: data.month });
  if (exists) {
    return res
      .status(409)
      .json({ message: `A ${data.category} budget for ${data.month} already exists. Edit it instead.` });
  }

  const budget = await Budget.create({ ...data, user: req.user._id });
  res.status(201).json({ message: 'Budget created', budget });
});

// @route  PUT /api/budgets/:id
// @access Private
const updateBudget = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid budget id' });
  }
  const { errors, data } = validateBudget(req.body);
  if (errors.length) return res.status(400).json({ message: errors.join(', ') });

  // Prevent changing a budget into a duplicate of another one
  const duplicate = await Budget.findOne({
    user: req.user._id,
    category: data.category,
    month: data.month,
    _id: { $ne: req.params.id },
  });
  if (duplicate) {
    return res.status(409).json({ message: `A ${data.category} budget for ${data.month} already exists.` });
  }

  const budget = await Budget.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, data, {
    returnDocument: 'after', // return the UPDATED document
    runValidators: true,
  });
  if (!budget) return res.status(404).json({ message: 'Budget not found' });
  res.json({ message: 'Budget updated', budget });
});

// @route  DELETE /api/budgets/:id
// @access Private
const deleteBudget = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid budget id' });
  }
  const budget = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!budget) return res.status(404).json({ message: 'Budget not found' });
  res.json({ message: 'Budget deleted', id: budget._id });
});

module.exports = { getBudgets, createBudget, updateBudget, deleteBudget };
