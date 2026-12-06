// Drives the application in a headless browser and saves screenshots as test evidence.
// Usage:  npm run build && node tests/ui-evidence.cjs [outputDir] [backendDir] [distDir]
// Needs Node 22.5+ and Microsoft Edge or Chrome (set BROWSER_PATH if it is elsewhere).
// It serves its own copy of the app with a fresh temporary database.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const { spawn } = require('node:child_process');

const projectRoot = path.resolve(__dirname, '..');
const outDir = path.resolve(process.argv[2] || path.join(projectRoot, 'docs/security-testing/after'));
const backendSource = path.resolve(process.argv[3] || path.join(projectRoot, 'backend'));
const distDir = path.resolve(process.argv[4] || path.join(projectRoot, 'dist'));

const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'shebuilds-ui-'));
const backendCopy = path.join(workDir, 'backend');
fs.cpSync(backendSource, backendCopy, {
  recursive: true,
  filter: (file) => !file.includes('node_modules') && !file.endsWith('.db'),
});
fs.mkdirSync(outDir, { recursive: true });

process.env.NODE_PATH = path.join(projectRoot, 'node_modules');
Module._initPaths();
delete process.env.VERCEL;
delete process.env.JWT_SECRET;
delete process.env.DEMO_PASSWORD;

const express = require('express');
const api = require(path.join(backendCopy, 'server.js'));

const site = express();
site.use((req, res, next) => (req.path.startsWith('/api') ? api(req, res, next) : next()));
site.use(express.static(distDir));
site.use((req, res) => res.sendFile(path.join(distDir, 'index.html')));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findBrowser() {
  const found = [
    process.env.BROWSER_PATH,
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/usr/bin/google-chrome',
  ].find((candidate) => candidate && fs.existsSync(candidate));
  if (!found) throw new Error('No browser found. Set BROWSER_PATH to Edge or Chrome.');
  return found;
}

async function main() {
  const server = site.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;

  const profile = path.join(workDir, 'profile');
  const browser = spawn(findBrowser(), [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--window-size=1100,900',
    'about:blank',
  ]);

  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !fs.existsSync(portFile); i += 1) await sleep(100);
  await sleep(300);
  const debugPort = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json`)).json();
  const socket = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve) => socket.addEventListener('open', resolve, { once: true }));

  let nextId = 0;
  const pending = new Map();
  const dialogs = [];
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      nextId += 1;
      pending.set(nextId, { resolve, reject });
      socket.send(JSON.stringify({ id: nextId, method, params }));
    });
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.method === 'Page.javascriptDialogOpening') {
      dialogs.push(message.params.message);
      send('Page.handleJavaScriptDialog', { accept: true });
      return;
    }
    const waiting = pending.get(message.id);
    if (!waiting) return;
    pending.delete(message.id);
    if (message.error) waiting.reject(new Error(message.error.message));
    else waiting.resolve(message.result);
  });

  await send('Page.enable');
  await send('DOM.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1100,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const run = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text + ' in ' + expression);
    return result.result.value;
  };
  const go = async (url) => {
    await send('Page.navigate', { url: origin + url });
    await sleep(900);
  };
  const type = async (selector, text) => {
    await run(`(() => { const el = document.querySelector('${selector}'); el.focus(); el.select(); })()`);
    await send('Input.insertText', { text });
  };
  const choose = (selector, value) =>
    run(`(() => {
      const el = document.querySelector('${selector}');
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, '${value}');
      el.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
  const clickText = async (text) => {
    await run(`[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === '${text}').click()`);
    await sleep(900);
  };
  const submit = async () => {
    await run(`document.querySelector('form button[type=submit]').click()`);
    await sleep(900);
  };
  const selectFile = async (selector, name, bytes) => {
    const file = path.join(workDir, name);
    fs.writeFileSync(file, Buffer.alloc(bytes, 1));
    const { root } = await send('DOM.getDocument');
    const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector });
    await send('DOM.setFileInputFiles', { nodeId, files: [file] });
    await sleep(500);
  };
  // A labelled panel added by this script (not part of the app) to show values in screenshots.
  const panel = (title, text) =>
    run(`(() => {
      const box = document.createElement('pre');
      box.id = 'evidence-panel';
      box.style.cssText = 'margin:0;padding:14px;background:#111;color:#8f8;font:13px monospace;white-space:pre-wrap;word-break:break-all';
      box.textContent = ${JSON.stringify(`TEST SCRIPT OUTPUT — ${title}\n\n`)} + ${JSON.stringify(text)};
      document.body.prepend(box);
    })()`);
  const log = [];
  const shot = async (name, note) => {
    const height = Math.max(900, Math.ceil(await run('document.documentElement.scrollHeight')));
    const { data } = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: 1100, height, scale: 1 },
    });
    fs.writeFileSync(path.join(outDir, `${name}.png`), Buffer.from(data, 'base64'));
    const visible = await run(`document.body.innerText`);
    log.push(`## ${name}\n${note}\nPage text:\n${visible.replace(/\n{2,}/g, '\n').slice(0, 1800)}\n`);
  };
  const signIn = async (email) => {
    await go('/login');
    await type('#email', email);
    await type('#password', 'password123');
    await submit();
    await sleep(600);
  };
  const signOut = async () => {
    await run('sessionStorage.clear()');
  };

  try {
    await go('/login');
    await shot('01-login-page', 'Login page as an anonymous visitor.');

    await go('/modules/listings');
    await shot('02-protected-page-without-login', `Opened /modules/listings without login. Ended at ${await run('location.pathname')}.`);

    await go('/login');
    await submit();
    await shot('03-empty-login', 'Submitted the login form empty.');

    await type('#email', "zara@shebuilds.com");
    await type('#password', "' OR '1'='1");
    await submit();
    await shot('04-sql-injection-login', "Signed in with the password ' OR '1'='1.");

    await go('/login');
    await type('#email', 'guess@example.test');
    await type('#password', 'wrong-guess');
    for (let i = 0; i < 6; i += 1) await submit();
    await shot('05-repeated-wrong-passwords', 'Sixth wrong password in a row.');

    await signIn('zara@shebuilds.com');
    await go('/modules/listings');
    await shot('06-customer-opens-seller-module', 'Customer opened the Seller-only listing module.');

    await go('/modules/inquiries');
    await selectFile('#inquiryAttachment', 'program.exe', 1000);
    await shot('07-unsupported-file', 'Selected program.exe.');
    await selectFile('#inquiryAttachment', 'large.pdf', 3 * 1024 * 1024);
    await shot('08-oversized-file', 'Selected a 3 MB PDF.');

    await go('/modules/inquiries');
    await choose('#listingId', '1');
    await type('#message', '<img src=x onerror=alert(1)><script>alert(2)</script>');
    await submit();
    await sleep(800);
    const injected = await run(`document.querySelectorAll('td img, td script').length`);
    await shot('09-html-javascript-input', `Dialogs opened: ${dialogs.length}. Elements created from the input: ${injected}.`);

    const storage = await run(`Object.entries(sessionStorage).map(([k, v]) => k + ' = ' + (k.includes('token') ? v.slice(0, 20) + '...(truncated)' : v)).join('\\n') + '\\nlocalStorage entries: ' + localStorage.length`);
    await go('/dashboard');
    await panel('browser storage after login', storage);
    await shot('10-browser-storage', 'Contents of sessionStorage and localStorage.');

    await go('/dashboard');
    const copied = await run(`sessionStorage.getItem('shebuilds_token')`);
    await clickText('Logout');
    const replay = await run(`fetch('/api/inquiries/INQ-101', { headers: { Authorization: 'Bearer ${copied}' } }).then(async (r) => r.status + ' ' + (await r.text()).slice(0, 220))`);
    await panel('token copied before logout, replayed after logout', `GET /api/inquiries/INQ-101\n${replay}`);
    await shot('11-token-after-logout', `Replay result: ${replay}`);

    await signOut();
    await go('/dashboard');
    await shot('12-dashboard-after-logout', `Opened /dashboard after logout. Ended at ${await run('location.pathname')}.`);

    await signIn('fatima@shebuilds.com');
    await go('/modules/listings');
    await submit();
    await shot('13-empty-listing-form', 'Seller submitted the listing form empty.');
    await type('#title', '<b>Bold</b> title test');
    await choose('#category', 'Products');
    await type('#price', '-5');
    await type('#description', 'x'.repeat(400));
    await submit();
    await shot('14-invalid-listing-values', 'Negative price and a 400-character description.');

    fs.writeFileSync(path.join(outDir, 'ui-results.md'), `# Browser test log\n\nDialogs opened during the whole run: ${dialogs.length}\n\n${log.join('\n')}`);
    console.log(`Saved ${log.length} screenshots to ${outDir}. Dialogs opened: ${dialogs.length}.`);
  } finally {
    await send('Browser.close').catch(() => {});
    browser.kill();
    server.close();
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
