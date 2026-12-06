// Final security testing & validation (Tasks 1, 2 and 4).
// Run with:  npm run test:security
// The backend is copied to a temporary folder first, so these tests never touch
// backend/shebuilds.db. Set TARGET_BACKEND to test another copy of the backend
// (used to produce the "before the fixes" results).

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const { spawnSync } = require('node:child_process');

const projectRoot = path.resolve(__dirname, '..');
const source = path.resolve(process.env.TARGET_BACKEND || path.join(projectRoot, 'backend'));
const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shebuilds-sec-'));

fs.cpSync(source, workDir, {
  recursive: true,
  filter: (file) => !file.includes('node_modules') && !file.endsWith('.db'),
});

process.env.NODE_PATH = path.join(projectRoot, 'node_modules');
Module._initPaths();
delete process.env.VERCEL;
delete process.env.JWT_SECRET;
delete process.env.ALLOWED_ORIGINS;
delete process.env.DEMO_PASSWORD;

const app = require(path.join(workDir, 'server.js'));
const jwt = require('jsonwebtoken');

// The secret that was written into the original source code.
const LEAKED_SECRET = 'shebuilds-jwt-secret-key-2026';
const PASSWORD = 'password123';

let server;
let base;
let seller;
let otherSeller;
let customer;
let otherCustomer;

async function call(method, url, { token, body, raw, headers } = {}) {
  const res = await fetch(base + url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: raw ?? (body ? JSON.stringify(body) : undefined),
  });
  const text = await res.text();
  let data = {};
  try {
    data = JSON.parse(text);
  } catch {
    // Non-JSON responses are left as text only.
  }
  return { status: res.status, data, text, headers: res.headers };
}

async function login(email, password = PASSWORD) {
  const res = await call('POST', '/auth/login', { body: { email, password } });
  assert.equal(res.status, 200, `login failed for ${email}`);
  return res.data.token;
}

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;

  seller = await login('fatima@shebuilds.com');
  otherSeller = await login('ayesha@shebuilds.com');
  customer = await login('zara@shebuilds.com');
  const registered = await call('POST', '/auth/register', {
    body: {
      name: 'Second Customer',
      email: 'second@example.test',
      phone: '+92 300 0000000',
      role: 'Customer',
      password: 'Sample-Pass-123',
    },
  });
  otherCustomer = registered.data.token;
});

after(() => {
  server.close();
});

// ---------------- Task 1: authentication and authorization ----------------

test('T1.1 protected routes reject requests without a login', async () => {
  for (const [method, url] of [
    ['GET', '/inquiries'],
    ['GET', '/inquiries/INQ-101'],
    ['GET', '/listings/mine'],
    ['GET', '/auth/me'],
    ['GET', '/auth/sellers'],
    ['POST', '/listings'],
    ['POST', '/inquiries'],
    ['PUT', '/listings/1'],
    ['DELETE', '/listings/1'],
    ['PATCH', '/inquiries/INQ-101/status'],
    ['DELETE', '/inquiries/INQ-101'],
  ]) {
    assert.equal((await call(method, url)).status, 401, `${method} ${url}`);
  }
});

test('T1.2a a modified token is rejected', async () => {
  const [header, , signature] = customer.split('.');
  const payload = Buffer.from(JSON.stringify({ id: 1, role: 'Seller' })).toString('base64url');
  const res = await call('GET', '/listings/mine', { token: `${header}.${payload}.${signature}` });
  assert.equal(res.status, 401);
});

test('T1.2b an unsigned (alg=none) token is rejected', async () => {
  const token = jwt.sign({ id: 1, role: 'Seller' }, null, { algorithm: 'none' });
  assert.equal((await call('GET', '/listings/mine', { token })).status, 401);
});

test('T1.2c a token forged with a secret found in the source code is rejected', async () => {
  const token = jwt.sign({ id: 3, name: 'Forged', role: 'Customer' }, LEAKED_SECRET);
  assert.equal((await call('GET', '/inquiries/INQ-101', { token })).status, 401);
});

test('T1.3 each role is blocked from the other role\'s actions', async () => {
  assert.equal((await call('POST', '/listings', { token: customer, body: {} })).status, 403);
  assert.equal((await call('GET', '/listings/mine', { token: customer })).status, 403);
  assert.equal((await call('PUT', '/listings/1', { token: customer, body: {} })).status, 403);
  assert.equal((await call('DELETE', '/listings/1', { token: customer })).status, 403);
  assert.equal((await call('POST', '/inquiries', { token: seller, body: {} })).status, 403);
  assert.equal((await call('DELETE', '/inquiries/INQ-101', { token: seller })).status, 403);
  assert.equal(
    (await call('PATCH', '/inquiries/INQ-101/status', { token: customer, body: { status: 'Completed' } })).status,
    403
  );
});

test('T1.4 changing a record identifier does not expose another user\'s records', async () => {
  assert.equal((await call('GET', '/inquiries/INQ-101', { token: otherCustomer })).status, 403);
  assert.equal((await call('DELETE', '/inquiries/INQ-101', { token: otherCustomer })).status, 403);
  assert.equal(
    (await call('PATCH', '/inquiries/INQ-101/status', { token: otherSeller, body: { status: 'Completed' } })).status,
    403
  );
  assert.equal((await call('PUT', '/listings/1', { token: otherSeller, body: {} })).status, 403);
  assert.equal((await call('DELETE', '/listings/1', { token: otherSeller })).status, 403);
  const list = await call('GET', '/inquiries', { token: otherCustomer });
  assert.deepEqual(list.data.inquiries, []);
});

test('T1.5 a token stops working after logout', async () => {
  const token = await login('zara@shebuilds.com');
  const secondDevice = await login('zara@shebuilds.com');
  assert.equal((await call('GET', '/auth/me', { token })).status, 200);
  assert.equal((await call('POST', '/auth/logout', { token })).status, 200);
  assert.equal((await call('GET', '/auth/me', { token })).status, 401);
  assert.equal((await call('GET', '/inquiries', { token })).status, 401);
  // Logging out one session leaves the user's other sessions alone.
  assert.equal((await call('GET', '/auth/me', { token: secondDevice })).status, 200);
});

// ---------------- Task 2: input and application security ----------------

test('T2.1a empty input is rejected', async () => {
  assert.equal((await call('POST', '/auth/login', { body: {} })).status, 400);
  assert.equal((await call('POST', '/auth/register', { body: {} })).status, 400);
  assert.equal((await call('POST', '/listings', { token: seller, body: {} })).status, 400);
  assert.equal((await call('POST', '/inquiries', { token: customer, body: {} })).status, 400);
});

test('T2.1b excessively long or wrongly typed input is rejected', async () => {
  const long = 'a'.repeat(5000);
  assert.equal(
    (await call('POST', '/inquiries', { token: customer, body: { listingId: 1, message: long } })).status,
    400
  );
  assert.equal(
    (await call('POST', '/listings', {
      token: seller,
      body: { title: long, category: 'Products', price: 10, description: long },
    })).status,
    400
  );
  assert.equal(
    (await call('POST', '/auth/login', { body: { email: ['a@b.co'], password: { $ne: '' } } })).status,
    400
  );
});

test('T2.1c an oversized request body is refused with 413', async () => {
  const res = await call('POST', '/inquiries', {
    token: customer,
    body: { listingId: 1, message: 'a'.repeat(200_000) },
  });
  assert.equal(res.status, 413);
});

test('T2.1d malformed JSON is refused without a stack trace', async () => {
  const res = await call('POST', '/auth/login', { raw: '{bad' });
  assert.equal(res.status, 400);
  assert.doesNotMatch(res.text, /at .*\.js|SyntaxError/);
});

test('T2.2 HTML/JavaScript input is returned as inert JSON text', async () => {
  const payload = '<img src=x onerror=alert(1)>';
  const res = await call('POST', '/inquiries', { token: customer, body: { listingId: 1, message: payload } });
  assert.equal(res.status, 201);
  assert.equal(res.data.inquiry.message, payload);
  assert.match(res.headers.get('content-type'), /application\/json/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
});

test('T2.3 SQL injection test inputs change nothing', async () => {
  const injection = "' OR '1'='1";
  assert.equal((await call('POST', '/auth/login', { body: { email: injection, password: 'x' } })).status, 400);
  assert.equal(
    (await call('POST', '/auth/login', { body: { email: 'fatima@shebuilds.com', password: injection } })).status,
    401
  );
  const search = await call('GET', `/listings?search=${encodeURIComponent("' OR 1=1--")}`);
  assert.deepEqual(search.data.listings, []);
  const byRef = await call('GET', `/inquiries/${encodeURIComponent(injection)}`, { token: customer });
  assert.equal(byRef.status, 404);
  const filtered = await call('GET', `/inquiries?ref=${encodeURIComponent(injection)}`, { token: customer });
  assert.deepEqual(filtered.data.inquiries, []);
  assert.ok((await call('GET', '/listings')).data.listings.length >= 4, 'tables are intact');
});

test('T2.4 unsupported attachment names are refused by the server', async () => {
  for (const attachmentName of ['virus.exe', 'page.html', 'photo.jpg.exe', 'a'.repeat(200) + '.pdf']) {
    const res = await call('POST', '/inquiries', {
      token: customer,
      body: { listingId: 1, message: 'Please see the attached file', attachmentName },
    });
    assert.equal(res.status, 400, attachmentName);
  }
});

test('T2.5a responses never contain passwords or password hashes', async () => {
  const responses = [
    await call('POST', '/auth/login', { body: { email: 'zara@shebuilds.com', password: PASSWORD } }),
    await call('GET', '/auth/me', { token: customer }),
    await call('GET', '/auth/sellers', { token: customer }),
    await call('GET', '/listings'),
  ];
  for (const res of responses) {
    assert.doesNotMatch(res.text, /password|\$2[aby]\$/i);
  }
  assert.ok(responses[2].data.sellers.every((s) => s.maskedPhone.endsWith('*******')));
});

test('T2.5b a wrong password and an unknown email give the same message', async () => {
  const wrong = await call('POST', '/auth/login', { body: { email: 'ayesha@shebuilds.com', password: 'nope' } });
  const unknown = await call('POST', '/auth/login', { body: { email: 'nobody@example.test', password: 'nope' } });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.data.error, unknown.data.error);
});

test('T2.5c the server does not advertise its framework', async () => {
  assert.equal((await call('GET', '/health')).headers.get('x-powered-by'), null);
});

test('T2.6 repeated wrong passwords are rate limited', async () => {
  const attempt = () =>
    call('POST', '/auth/login', { body: { email: 'guess@example.test', password: 'wrong-guess' } });
  for (let i = 0; i < 5; i += 1) assert.equal((await attempt()).status, 401);
  const blocked = await attempt();
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
  // Other accounts can still sign in.
  await login('zara@shebuilds.com');
});

test('T2.7 CORS only allows the application\'s own origins', async () => {
  const origin = async (value) =>
    (await call('GET', '/health', { headers: { Origin: value } })).headers.get('access-control-allow-origin');
  assert.equal(await origin('http://localhost:5173'), 'http://localhost:5173');
  assert.equal(await origin('https://she-builds-flame.vercel.app'), 'https://she-builds-flame.vercel.app');
  assert.equal(await origin('https://attacker-site.vercel.app'), null);
  assert.equal(await origin('https://example.com'), null);
});

// ---------------- Behaviour on a deployed (production) server ----------------

// Starts the backend in a separate process configured the way Vercel runs it.
function runDeployed(env, script) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'shebuilds-prod-'));
  const copy = path.join(tmp, 'backend');
  fs.cpSync(workDir, copy, { recursive: true, filter: (file) => !file.endsWith('.db') });
  // Start from a database that already holds the published demo password.
  const original = path.join(source, 'shebuilds.db');
  if (fs.existsSync(original)) fs.copyFileSync(original, path.join(copy, 'shebuilds.db'));
  const childEnv = { ...process.env, VERCEL: '1', TMP: tmp, TEMP: tmp, TMPDIR: tmp, ...env };
  return spawnSync(process.execPath, ['-e', script, copy], { env: childEnv, encoding: 'utf8' });
}

test('P1 a deployed server refuses to start without a strong JWT_SECRET', () => {
  const result = runDeployed({ JWT_SECRET: '' }, "require(process.argv[1] + '/server.js')");
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /JWT_SECRET/);
});

test('P2 a deployed server does not accept the published demo password', () => {
  const script = `
    const dir = process.argv[1];
    const app = require(dir + '/server.js');
    require(dir + '/db.js').ensureReady().then(() => {
      const server = app.listen(0, '127.0.0.1', async () => {
        const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'zara@shebuilds.com', password: 'password123' }),
        });
        console.log('STATUS ' + res.status);
        server.close();
      });
    });
  `;
  const result = runDeployed({ JWT_SECRET: 'x'.repeat(64) }, script);
  assert.match(result.stdout, /STATUS 401/, result.stderr);
});
