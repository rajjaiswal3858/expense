// utils/asyncHandler.js
// Wraps an async controller so any error (rejected promise) is passed to
// next(), which sends it to our errorHandler middleware.
// Without this we would need try/catch in every controller.

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
