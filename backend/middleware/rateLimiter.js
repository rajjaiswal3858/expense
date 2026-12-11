// middleware/rateLimiter.js
// A very small in-memory rate limiter for the login/register routes.
// It slows down "brute force" password guessing:
// each IP address may make at most MAX_FAILURES FAILED attempts per WINDOW_MS.
// Successful logins are not counted, so normal users are never blocked.
// (In a big production app you would use a package like express-rate-limit + Redis.)

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILURES = 20;

const failures = new Map(); // ip -> { count, startTime }

const authLimiter = (req, res, next) => {
  const ip = req.ip;
  const now = Date.now();
  let entry = failures.get(ip);

  // No entry yet, or the old window has finished -> start a fresh window
  if (!entry || now - entry.startTime > WINDOW_MS) {
    entry = { count: 0, startTime: now };
    failures.set(ip, entry);
  }

  if (entry.count >= MAX_FAILURES) {
    const minutesLeft = Math.ceil((WINDOW_MS - (now - entry.startTime)) / 60000);
    return res
      .status(429)
      .json({ message: `Too many failed attempts. Please try again in ${minutesLeft} minute(s).` });
  }

  // After the response is sent, count it if it was a failure (4xx status)
  res.on('finish', () => {
    if (res.statusCode >= 400) entry.count += 1;
  });
  next();
};

// Clean old entries every 15 minutes so the Map does not grow forever
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of failures) {
    if (now - entry.startTime > WINDOW_MS) failures.delete(ip);
  }
}, WINDOW_MS).unref();

module.exports = { authLimiter };
