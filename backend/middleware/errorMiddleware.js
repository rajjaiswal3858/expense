// middleware/errorMiddleware.js
// Central place where ALL errors end up. Converts technical errors into
// clear JSON messages with the correct HTTP status code.

// 404 handler for API routes that do not exist
const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Error handler (Express knows it is an error handler because it has 4 params)
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Server error';

  // Mongoose validation failed (e.g. missing required field)
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  }

  // Invalid MongoDB ObjectId (e.g. /api/transactions/abc)
  if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
  }

  // Duplicate key (unique index violated)
  if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = field === 'email' ? 'Email is already registered' : `Duplicate value for ${field}`;
  }

  // Badly formatted JSON in the request body
  if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON in request body';
  }

  // Request body too large
  if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request body is too large';
  }

  // Do not leak internal details of unexpected errors in production
  if (status === 500) {
    console.error('💥 Server error:', err);
    if (process.env.NODE_ENV === 'production') message = 'Something went wrong on the server';
  }

  res.status(status).json({ message });
};

module.exports = { notFound, errorHandler };
