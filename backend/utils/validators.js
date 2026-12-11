// utils/validators.js
// Input validation for incoming request bodies.
// We validate on the server even though the frontend also validates,
// because anyone can send requests directly (e.g. with Postman).

const { CATEGORIES, TRANSACTION_TYPES, PAYMENT_METHODS, BUDGET_CATEGORIES } = require('../config/constants');
const { parseDate, isValidMonth } = require('./dateUtils');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Only accept real strings. This also blocks NoSQL injection objects like { "$gt": "" }
const str = (value) => (typeof value === 'string' ? value.trim() : '');

const validateRegister = (body) => {
  const errors = [];
  const name = str(body.name);
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (name.length < 2 || name.length > 50) errors.push('Name must be 2-50 characters');
  if (!EMAIL_REGEX.test(email) || email.length > 100) errors.push('Please enter a valid email');
  if (password.length < 6 || password.length > 64) errors.push('Password must be 6-64 characters');
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password))
    errors.push('Password must contain at least one letter and one number');

  return { errors, data: { name, email, password } };
};

const validateLogin = (body) => {
  const errors = [];
  const email = str(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password) errors.push('Email and password are required');
  return { errors, data: { email, password } };
};

const validateTransaction = (body) => {
  const errors = [];
  const title = str(body.title);
  const type = str(body.type);
  const category = str(body.category);
  const paymentMethod = str(body.paymentMethod);
  const description = str(body.description);
  const amount = Number(body.amount);
  const date = parseDate(str(body.date));

  if (!title) errors.push('Title is required');
  else if (title.length > 60) errors.push('Title cannot exceed 60 characters');

  if (!Number.isFinite(amount) || amount <= 0) errors.push('Amount must be a number greater than 0');
  else if (amount > 100000000) errors.push('Amount is too large');

  if (!TRANSACTION_TYPES.includes(type)) errors.push('Type must be income or expense');
  if (!CATEGORIES.includes(category)) errors.push('Please choose a valid category');
  if (type === 'expense' && category === 'Salary') errors.push('Salary can only be used for income');
  if (!PAYMENT_METHODS.includes(paymentMethod)) errors.push('Please choose a valid payment method');

  if (!date) errors.push('Date must be a valid date (YYYY-MM-DD)');
  else if (date.getUTCFullYear() < 2000 || date.getUTCFullYear() > 2100)
    errors.push('Date must be between the years 2000 and 2100');

  if (description.length > 200) errors.push('Description cannot exceed 200 characters');

  return {
    errors,
    // Round money to 2 decimal places to avoid values like 10.000000001
    data: { title, type, category, paymentMethod, description, amount: Math.round(amount * 100) / 100, date },
  };
};

const validateBudget = (body) => {
  const errors = [];
  const category = str(body.category);
  const month = str(body.month);
  const limit = Number(body.limit);

  if (!BUDGET_CATEGORIES.includes(category)) errors.push('Please choose a valid budget category');
  if (!isValidMonth(month)) errors.push('Month must be in YYYY-MM format');
  if (!Number.isFinite(limit) || limit < 1) errors.push('Budget limit must be at least 1');
  else if (limit > 100000000) errors.push('Budget limit is too large');

  return { errors, data: { category, month, limit: Math.round(limit * 100) / 100 } };
};

// Escape special regex characters so user search text is treated as plain text
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { validateRegister, validateLogin, validateTransaction, validateBudget, escapeRegex, str };
