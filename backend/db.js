// backend/db.js
// Unified SQLite layer:
// - Uses Node.js built-in node:sqlite (DatabaseSync) locally on Node >= 22.5/24 with backend/shebuilds.db
// - Falls back to pure-WASM sql.js on serverless platforms (e.g. Vercel Node 20/22) using /tmp/shebuilds.db
// All queries use parameterized placeholders (?) to prevent SQL injection.

const bcrypt = require('bcryptjs');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { isProduction } = require('./config');

// Password used by the demo accounts on a developer's own machine only.
const LOCAL_DEMO_PASSWORD = 'password123';
const DEMO_EMAILS = ['fatima@shebuilds.com', 'ayesha@shebuilds.com', 'zara@shebuilds.com'];

// A deployed server uses DEMO_PASSWORD, or a random value nobody knows if it is not set.
function demoPassword() {
  if (process.env.DEMO_PASSWORD) return process.env.DEMO_PASSWORD;
  return isProduction ? crypto.randomBytes(24).toString('base64url') : LOCAL_DEMO_PASSWORD;
}

// Replaces the published demo password in an existing database on a deployed server.
function hardenDemoAccounts(dbAdapter) {
  if (!isProduction) return;
  const replacement = bcrypt.hashSync(demoPassword(), 10);
  for (const email of DEMO_EMAILS) {
    const user = dbAdapter.prepare('SELECT password_hash FROM users WHERE email = ?').get(email);
    if (user && bcrypt.compareSync(LOCAL_DEMO_PASSWORD, user.password_hash)) {
      dbAdapter.prepare('UPDATE users SET password_hash = ? WHERE email = ?').run(replacement, email);
    }
  }
}

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');
const LOCAL_DB_PATH = path.join(__dirname, 'shebuilds.db');
const TMP_DB_PATH = path.join(os.tmpdir(), 'shebuilds.db');

const FALLBACK_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Seller', 'Customer')),
  phone TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Products', 'Services')),
  price REAL NOT NULL CHECK (price > 0 AND price <= 100000),
  description TEXT NOT NULL,
  image_url TEXT DEFAULT '',
  attachment_name TEXT DEFAULT '',
  seller_id INTEGER NOT NULL REFERENCES users(id),
  seller_name TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS inquiries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ref TEXT UNIQUE NOT NULL,
  listing_id INTEGER NOT NULL REFERENCES listings(id),
  listing_title TEXT NOT NULL,
  seller_id INTEGER NOT NULL REFERENCES users(id),
  seller_name TEXT NOT NULL,
  customer_id INTEGER NOT NULL REFERENCES users(id),
  customer_name TEXT NOT NULL,
  message TEXT NOT NULL,
  attachment_name TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'In Progress', 'Completed')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS revoked_tokens (
  jti TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
`;

function getSchemaSql() {
  try {
    return fs.readFileSync(SCHEMA_PATH, 'utf8');
  } catch {
    return FALLBACK_SCHEMA_SQL;
  }
}

let backendDriver = null; // 'node:sqlite' | 'sql.js'
let nativeDb = null;
let sqlJsDb = null;
let readyPromise = null;

function seedIfEmpty(dbAdapter) {
  const { total } = dbAdapter.prepare('SELECT COUNT(*) AS total FROM users').get();
  if (total > 0) return;

  const hash = (plain) => bcrypt.hashSync(plain, 10);

  const insertUser = dbAdapter.prepare(
    'INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, ?, ?)'
  );

  const fatimaRes = insertUser.run(
    'Fatima Khan',
    'fatima@shebuilds.com',
    hash(demoPassword()),
    'Seller',
    '+92 300 1234567'
  );
  const ayeshaRes = insertUser.run(
    'Ayesha Noor',
    'ayesha@shebuilds.com',
    hash(demoPassword()),
    'Seller',
    '+92 333 7654321'
  );
  const zaraRes = insertUser.run(
    'Zara Ahmed',
    'zara@shebuilds.com',
    hash(demoPassword()),
    'Customer',
    '+92 321 9876543'
  );

  const fatimaId = Number(fatimaRes.lastInsertRowid);
  const ayeshaId = Number(ayeshaRes.lastInsertRowid);
  const zaraId = Number(zaraRes.lastInsertRowid);

  const insertListing = dbAdapter.prepare(
    'INSERT INTO listings (title, category, price, description, image_url, attachment_name, seller_id, seller_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );

  const l1 = insertListing.run(
    'Handmade Organic Skincare Set',
    'Products',
    35,
    'Set of handmade organic skincare products made in small batches.',
    'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=500&q=80',
    '',
    fatimaId,
    'Fatima Khan'
  );
  const l2 = insertListing.run(
    'Custom UI/UX Design for Startups',
    'Services',
    150,
    'Custom interface and experience design for early-stage startups.',
    'https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?auto=format&fit=crop&w=500&q=80',
    '',
    fatimaId,
    'Fatima Khan'
  );
  insertListing.run(
    'Artisanal Hand-Woven Tapestry',
    'Products',
    60,
    'Intricately hand-woven wall tapestry crafted from natural cotton fibers.',
    'https://images.unsplash.com/photo-1528458876861-544fd1761a91?auto=format&fit=crop&w=500&q=80',
    '',
    ayeshaId,
    'Ayesha Noor'
  );
  insertListing.run(
    'Social Media Management (1 Month)',
    'Services',
    200,
    'Full-month content calendar, reels strategy, and engagement reporting.',
    'https://images.unsplash.com/photo-1432888498266-38ffec3eaf0a?auto=format&fit=crop&w=500&q=80',
    '',
    ayeshaId,
    'Ayesha Noor'
  );

  const l1Id = Number(l1.lastInsertRowid);
  const l2Id = Number(l2.lastInsertRowid);

  const insertInquiry = dbAdapter.prepare(`
    INSERT INTO inquiries
      (ref, listing_id, listing_title, seller_id, seller_name, customer_id, customer_name, message, attachment_name, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertInquiry.run(
    'INQ-101',
    l1Id,
    'Handmade Organic Skincare Set',
    fatimaId,
    'Fatima Khan',
    zaraId,
    'Zara Ahmed',
    'Do you deliver nationwide?',
    '',
    'New'
  );
  insertInquiry.run(
    'INQ-102',
    l2Id,
    'Custom UI/UX Design for Startups',
    fatimaId,
    'Fatima Khan',
    zaraId,
    'Zara Ahmed',
    'Can we discuss a three-page landing site?',
    '',
    'In Progress'
  );
  insertInquiry.run(
    'INQ-103',
    l2Id,
    'Custom UI/UX Design for Startups',
    fatimaId,
    'Fatima Khan',
    zaraId,
    'Zara Ahmed',
    'Thank you for the completed design revisions.',
    '',
    'Completed'
  );

  console.log('Seeded SQLite database with demo users, listings, and inquiries.');
}

function initNativeSqlite() {
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(LOCAL_DB_PATH);
  db.exec('PRAGMA journal_mode = DELETE;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(getSchemaSql());

  for (const table of ['listings', 'inquiries']) {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all();
    if (!cols.some((c) => c.name === 'attachment_name')) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN attachment_name TEXT DEFAULT ''`);
    }
  }

  nativeDb = db;
  backendDriver = 'node:sqlite';
  seedIfEmpty(dbAdapter);
  hardenDemoAccounts(dbAdapter);
}

function persistSqlJs() {
  if (!sqlJsDb) return;
  try {
    const data = sqlJsDb.export();
    fs.writeFileSync(TMP_DB_PATH, Buffer.from(data));
  } catch {
    // Ignore write failure in read-only edge cases
  }
}

async function initSqlJsAdapter() {
  if (sqlJsDb) return;
  const initSqlJs = require('sql.js/dist/sql-asm.js');
  const SQL = await initSqlJs();

  let fileBuffer = null;
  if (fs.existsSync(TMP_DB_PATH)) {
    fileBuffer = fs.readFileSync(TMP_DB_PATH);
  } else if (fs.existsSync(LOCAL_DB_PATH)) {
    fileBuffer = fs.readFileSync(LOCAL_DB_PATH);
  }

  sqlJsDb = fileBuffer ? new SQL.Database(fileBuffer) : new SQL.Database();
  sqlJsDb.exec('PRAGMA foreign_keys = ON;');
  sqlJsDb.exec(getSchemaSql());

  for (const table of ['listings', 'inquiries']) {
    const cols = dbAdapter.prepare(`PRAGMA table_info(${table})`).all();
    if (!cols.some((c) => c.name === 'attachment_name')) {
      sqlJsDb.exec(`ALTER TABLE ${table} ADD COLUMN attachment_name TEXT DEFAULT ''`);
    }
  }

  backendDriver = 'sql.js';
  seedIfEmpty(dbAdapter);
  hardenDemoAccounts(dbAdapter);
  persistSqlJs();
}

const dbAdapter = {
  prepare(sql) {
    if (backendDriver === 'node:sqlite' && nativeDb) {
      return nativeDb.prepare(sql);
    }
    if (!sqlJsDb) {
      throw new Error('Database is not initialized yet. Call ensureReady() first.');
    }
    return {
      get(...params) {
        const stmt = sqlJsDb.prepare(sql);
        try {
          stmt.bind(params);
          return stmt.step() ? stmt.getAsObject() : undefined;
        } finally {
          stmt.free();
        }
      },
      all(...params) {
        const stmt = sqlJsDb.prepare(sql);
        const rows = [];
        try {
          stmt.bind(params);
          while (stmt.step()) {
            rows.push(stmt.getAsObject());
          }
          return rows;
        } finally {
          stmt.free();
        }
      },
      run(...params) {
        sqlJsDb.run(sql, params);
        const res = sqlJsDb.exec('SELECT last_insert_rowid() AS id, changes() AS changes');
        const row = res[0]?.values?.[0] || [0, 0];
        persistSqlJs();
        return {
          lastInsertRowid: Number(row[0]),
          changes: Number(row[1]),
        };
      },
    };
  },
  exec(sql) {
    if (backendDriver === 'node:sqlite' && nativeDb) {
      return nativeDb.exec(sql);
    }
    if (!sqlJsDb) {
      throw new Error('Database is not initialized yet. Call ensureReady() first.');
    }
    const res = sqlJsDb.exec(sql);
    persistSqlJs();
    return res;
  },
  async ensureReady() {
    if (backendDriver) return;
    if (!readyPromise) {
      readyPromise = initSqlJsAdapter();
    }
    await readyPromise;
  },
};

// Synchronously use node:sqlite when running locally on Node >= 22.5;
// on Vercel serverless (unless NODE_ENV forces sql.js), fall back cleanly to sql.js via ensureReady().
if (!process.env.VERCEL) {
  try {
    initNativeSqlite();
  } catch {
    // Will initialize via ensureReady() using sql.js
  }
}

module.exports = dbAdapter;
