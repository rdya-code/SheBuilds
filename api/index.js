// api/index.js
// Vercel Serverless entry point exposing the SheBuilds Express API on /api/*

const db = require('../backend/db.js');
const app = require('../backend/server.js');

module.exports = async (req, res) => {
  await db.ensureReady();
  return app(req, res);
};
