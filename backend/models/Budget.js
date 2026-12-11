// models/Budget.js
// A spending limit for one month. category = "Overall" means the total
// monthly budget; any other value is a category-wise budget.

const mongoose = require('mongoose');
const { BUDGET_CATEGORIES } = require('../config/constants');

const budgetSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: BUDGET_CATEGORIES, message: 'Invalid budget category' },
    },
    // Month stored as text "YYYY-MM", e.g. "2026-12" (easy to compare and read)
    month: {
      type: String,
      required: [true, 'Month is required'],
      match: [/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format'],
    },
    limit: {
      type: Number,
      required: [true, 'Budget limit is required'],
      min: [1, 'Budget limit must be at least 1'],
      max: [100000000, 'Budget limit is too large'],
    },
  },
  { timestamps: true }
);

// One budget per (user, category, month) - prevents duplicates.
budgetSchema.index({ user: 1, category: 1, month: 1 }, { unique: true });

budgetSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Budget', budgetSchema);
