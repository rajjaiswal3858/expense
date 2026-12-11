// models/Transaction.js
// One income or expense entry. Every transaction belongs to ONE user.

const mongoose = require('mongoose');
const { CATEGORIES, TRANSACTION_TYPES, PAYMENT_METHODS } = require('../config/constants');

const transactionSchema = new mongoose.Schema(
  {
    // Owner of this transaction (reference to the User collection)
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [60, 'Title cannot exceed 60 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
      max: [100000000, 'Amount is too large'],
    },
    type: {
      type: String,
      required: [true, 'Type is required'],
      enum: { values: TRANSACTION_TYPES, message: 'Type must be income or expense' },
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: CATEGORIES, message: 'Invalid category' },
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
    },
    paymentMethod: {
      type: String,
      required: [true, 'Payment method is required'],
      enum: { values: PAYMENT_METHODS, message: 'Invalid payment method' },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [200, 'Description cannot exceed 200 characters'],
      default: '',
    },
  },
  { timestamps: true }
);

// Compound index: makes "this user's transactions sorted by date" queries fast.
transactionSchema.index({ user: 1, date: -1 });

transactionSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Transaction', transactionSchema);
