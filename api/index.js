// api/index.js
// Vercel Serverless entry point exposing the SheBuilds Express API on /api/*

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const db = require('../backend/db.js');
const app = require('../backend/server.js');

export default async function handler(req, res) {
  await db.ensureReady();
  return app(req, res);
}
