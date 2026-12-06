// backend/config.js
// Environment-dependent security settings.

const crypto = require('crypto');

const isProduction = Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production';

function loadJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 32) return secret;

  // Never fall back to a value written in the source code: anyone who reads it can forge tokens.
  if (isProduction) {
    throw new Error('JWT_SECRET must be set to a random value of at least 32 characters.');
  }
  console.warn('JWT_SECRET is not set: using a random secret. Logins end when the server restarts.');
  return crypto.randomBytes(48).toString('hex');
}

module.exports = { isProduction, JWT_SECRET: loadJwtSecret() };
