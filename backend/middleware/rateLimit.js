// backend/middleware/rateLimit.js
// Slows down password guessing: counts failed logins in memory and answers HTTP 429.
// The counters are per server process; they reset on restart and are not shared
// between serverless instances.

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_ACCOUNT = 5; // same client and same email
const MAX_PER_CLIENT = 20; // same client, any email

const failures = new Map();

function current(key, now) {
  const entry = failures.get(key);
  if (entry && entry.resetAt > now) return entry;
  failures.delete(key);
  return null;
}

function record(key, now) {
  const entry = current(key, now) || { count: 0, resetAt: now + WINDOW_MS };
  entry.count += 1;
  failures.set(key, entry);
}

function limitLogin(req, res, next) {
  const now = Date.now();
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const accountKey = `account|${req.ip}|${email}`;
  const clientKey = `client|${req.ip}`;

  const blocked = [
    [current(accountKey, now), MAX_PER_ACCOUNT],
    [current(clientKey, now), MAX_PER_CLIENT],
  ].find(([entry, max]) => entry && entry.count >= max);

  if (blocked) {
    res.setHeader('Retry-After', Math.ceil((blocked[0].resetAt - now) / 1000));
    return res.status(429).json({ error: 'Too many failed login attempts. Try again in 15 minutes.' });
  }

  res.on('finish', () => {
    if (res.statusCode === 401) {
      record(accountKey, Date.now());
      record(clientKey, Date.now());
    } else if (res.statusCode === 200) {
      failures.delete(accountKey);
    }
    if (failures.size > 5000) failures.clear();
  });

  return next();
}

module.exports = { limitLogin };
