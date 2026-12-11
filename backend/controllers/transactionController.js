// controllers/transactionController.js
// CRUD (Create, Read, Update, Delete) for transactions.
// SECURITY: every query includes { user: req.user._id } so a user can
// only ever see or change their OWN transactions.

const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const asyncHandler = require('../utils/asyncHandler');
const { validateTransaction, escapeRegex, str } = require('../utils/validators');
const { parseDate } = require('../utils/dateUtils');
const { CATEGORIES, TRANSACTION_TYPES, PAYMENT_METHODS } = require('../config/constants');
const { round2 } = require('../utils/financeHelpers');

const SORT_OPTIONS = {
  newest: { date: -1, createdAt: -1 },
  oldest: { date: 1, createdAt: 1 },
  highest: { amount: -1 },
  lowest: { amount: 1 },
};

// @route  GET /api/transactions
// Query params (all optional): search, type, category, paymentMethod,
//   startDate, endDate (YYYY-MM-DD), sort, page, limit
// @access Private
const getTransactions = asyncHandler(async (req, res) => {
  const q = req.query;
  const filter = { user: req.user._id };

  // --- Filters (only applied when the value is valid) ---
  const type = str(q.type);
  if (TRANSACTION_TYPES.includes(type)) filter.type = type;

  const category = str(q.category);
  if (CATEGORIES.includes(category)) filter.category = category;

  const paymentMethod = str(q.paymentMethod);
  if (PAYMENT_METHODS.includes(paymentMethod)) filter.paymentMethod = paymentMethod;

  const startDate = parseDate(str(q.startDate));
  const endDate = parseDate(str(q.endDate));
  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = startDate;
    if (endDate) filter.date.$lt = new Date(endDate.getTime() + 24 * 60 * 60 * 1000); // include whole end day
  }

  // --- Search in title and description (case-insensitive) ---
  const search = str(q.search).slice(0, 50);
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  // --- Sorting & pagination ---
  const sort = SORT_OPTIONS[str(q.sort)] || SORT_OPTIONS.newest;
  const limit = Math.min(Math.max(parseInt(q.limit, 10) || 10, 1), 100);
  const page = Math.max(parseInt(q.page, 10) || 1, 1);

  const [transactions, total, totalsAgg] = await Promise.all([
    Transaction.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
    Transaction.countDocuments(filter),
    Transaction.aggregate([{ $match: filter }, { $group: { _id: '$type', total: { $sum: '$amount' } } }]),
  ]);

  // Income / expense totals of ALL filtered results (not just this page)
  const totals = { income: 0, expense: 0 };
  totalsAgg.forEach((t) => (totals[t._id] = round2(t.total)));

  res.json({
    transactions,
    totals,
    pagination: { page, limit, total, pages: Math.max(Math.ceil(total / limit), 1) },
  });
});

// @route  GET /api/transactions/:id
// @access Private
const getTransaction = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid transaction id' });
  }
  const transaction = await Transaction.findOne({ _id: req.params.id, user: req.user._id });
  if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
  res.json({ transaction });
});

// @route  POST /api/transactions
// @access Private
const createTransaction = asyncHandler(async (req, res) => {
  const { errors, data } = validateTransaction(req.body);
  if (errors.length) return res.status(400).json({ message: errors.join(', ') });

  // The owner always comes from the token, NEVER from the request body
  const transaction = await Transaction.create({ ...data, user: req.user._id });
  res.status(201).json({ message: 'Transaction added', transaction });
});

// @route  PUT /api/transactions/:id
// @access Private
const updateTransaction = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid transaction id' });
  }
  const { errors, data } = validateTransaction(req.body);
  if (errors.length) return res.status(400).json({ message: errors.join(', ') });

  // Filter by _id AND user -> you cannot update someone else's transaction
  const transaction = await Transaction.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    data,
    { returnDocument: 'after', runValidators: true } // return the UPDATED document
  );
  if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
  res.json({ message: 'Transaction updated', transaction });
});

// @route  DELETE /api/transactions/:id
// @access Private
const deleteTransaction = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid transaction id' });
  }
  const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
  res.json({ message: 'Transaction deleted', id: transaction._id });
});

module.exports = {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
