// controllers/authController.js
// Register, login and "who am I" logic.

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { validateRegister, validateLogin } = require('../utils/validators');

// Create a signed JWT containing the user's id. It expires after JWT_EXPIRES_IN.
const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });

// @route  POST /api/auth/register
// @access Public
const register = asyncHandler(async (req, res) => {
  const { errors, data } = validateRegister(req.body);
  if (errors.length) return res.status(400).json({ message: errors.join(', ') });

  const exists = await User.findOne({ email: data.email });
  if (exists) return res.status(409).json({ message: 'Email is already registered' });

  // Password is hashed automatically by the pre-save hook in models/User.js
  const user = await User.create(data);

  res.status(201).json({
    message: 'Registration successful',
    token: generateToken(user._id),
    user,
  });
});

// @route  POST /api/auth/login
// @access Public
const login = asyncHandler(async (req, res) => {
  const { errors, data } = validateLogin(req.body);
  if (errors.length) return res.status(400).json({ message: errors.join(', ') });

  // password has select:false, so we must ask for it explicitly
  const user = await User.findOne({ email: data.email }).select('+password');

  // Same message for "no user" and "wrong password" -> attackers cannot
  // find out which emails are registered.
  if (!user || !(await user.comparePassword(data.password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  res.json({
    message: 'Login successful',
    token: generateToken(user._id),
    user,
  });
});

// @route  GET /api/auth/me
// @access Private
const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

module.exports = { register, login, getMe };
