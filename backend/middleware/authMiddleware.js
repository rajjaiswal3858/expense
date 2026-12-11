// middleware/authMiddleware.js
// "protect" runs BEFORE every private route.
// It checks the JWT sent in the header:  Authorization: Bearer <token>
// If the token is valid it attaches the logged-in user to req.user.

const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';

    // 1. Header must look like "Bearer xxxxx"
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized. Please log in.' });
    }
    const token = authHeader.split(' ')[1];

    // 2. Verify signature and expiry (throws an error if invalid/expired)
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 3. Make sure the user still exists in the database
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: 'User no longer exists. Please log in again.' });
    }

    // 4. Attach the user so controllers know WHO is making the request
    req.user = user;
    next();
  } catch (error) {
    const message =
      error.name === 'TokenExpiredError'
        ? 'Session expired. Please log in again.'
        : 'Invalid token. Please log in again.';
    return res.status(401).json({ message });
  }
};

module.exports = { protect };
