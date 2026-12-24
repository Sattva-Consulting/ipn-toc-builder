// Checks what the live site would send to Amplitude, without sending anything.
// Run: node scripts/build-site.mjs && node scripts/test-analytics.mjs   (needs Playwright)
// The browser believes it is on the live address but gets the pages from dist/, and every request is caught here.
// Good result: every line says "ok".
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE = 'https://toc-builder.indiapartnernetwork.org';
const KEY = '1edc546ff718a2da05d95782eef984f5';
const COOKIE = 'AMP_' + KEY.slice(0, 10);
const VIEW = '[Amplitude] IPN Page Viewed', COPY = 'ToC Builder Link Copied', DL = 'ToC Builder Download Opened', FMT = 'ToC Builder Format Chosen';
const FORMATS = ['pdf', 'pptx', 'docx', 'xlsx', 'png'];
const TYPED = ['Zzqxvtitle', 'Wplkjorg', 'Qvbnmcard', 'Xzzywmeasure', 'Jkwqzassume', 'क्षत्रज्ञपरीक्षा'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.txt': 'text/plain', '.png': 'image/png', '.ico': 'image/x-icon' };

// Name lookups and the proxy are off, so even a request that slipped past the catcher could not leave this machine.
const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND', '--no-proxy-server'] });
let failed = 0, checked = 0;

const unpackBody = raw => {
  if (!raw) return '';
  return (raw[0] === 31 && raw[1] === 139 ? gunzipSync(raw) : raw).toString('utf8');
};

/* A browser context in which every request is answered here. `codes` collects every #code the page has had. */
async function open({ block, host = LIVE, webdriver = false, dnt = false, gpc = false, cookies } = {}) {
  const c = await browser.newContext({ acceptDownloads: true });
  const log = { events: [], amplitude: [], all: [], errors: [], codes: new Set() };
  await c.exposeBinding('__code', (_, h) => { if (h) log.codes.add(h); });
  await c.addInitScript(({ webdriver, dnt, gpc }) => {
    const set = (k, v) => Object.defineProperty(Navigator.prototype, k, { configurable: true, get: () => v });
    set('webdriver', webdriver);
    if (dnt) set('doNotTrack', '1');
    if (gpc) set('globalPrivacyControl', true);
    window.__copied = [];
    try { navigator.clipboard.writeText = async t => { window.__copied.push(t); }; } catch (e) {}
    // What is sent while the page is being left can't be caught as a request, so note it in the page's own storage.
    const beacon = navigator.sendBeacon;
    navigator.sendBeacon = function (u, d) { try { localStorage.setItem('test-beacon', (localStorage.getItem('test-beacon') || '') + u + '\n' + d + '\n'); } catch (e) {} return beacon.call(navigator, u, d); };
    const note = () => window.__code?.(location.hash.slice(1));
    addEventListener('hashchange', note); note();
  }, { webdriver, dnt, gpc });
  if (cookies) await c.addCookies(cookies);
  await c.route('**/*', async r => {
    const q = r.request(), u = new URL(q.url());
    if (!/^http/.test(u.protocol)) return r.continue();
    const body = unpackBody(q.postDataBuffer());
    log.all.push({ url: q.url(), host: u.hostname, headers: JSON.stringify(q.headers()), body });
    if (u.origin === host) {
      if (block === 'file' && u.pathname === '/analytics.js') return r.abort();
      const f = path.join(ROOT, 'dist', u.pathname.endsWith('/') ? u.pathname + 'index.html' : u.pathname);
      return existsSync(f) ? r.fulfill({ contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: readFileSync(f) }) : r.fulfill({ status: 404, body: '' });
    }
    if (/(^|\.)amplitude\.com$/.test(u.hostname)) {
      if (block === 'amplitude') return r.abort();
      log.amplitude.push(q.url());
      try { log.events.push(...JSON.parse(body).events); } catch (e) { log.errors.push('unreadable request to ' + q.url()); }
      return r.fulfill({ json: { code: 200 }, headers: { 'access-control-allow-origin': '*' } });
    }
    return r.fulfill({ contentType: 'text/css', body: '' });
  });
  const p = await c.newPage();
  p.on('pageerror', e => log.errors.push('page error: ' + e.message));
  return { c, p, log };
}

/* Waits until the events have stopped arriving. */
async function settle(p, log) {
  for (let last = -1, i = 0; i < 12 && (last !== log.events.length || !last); i++) { last = log.events.length; await p.waitForTimeout(1300); }
}

async function type(p) {
  await p.fill('#title', TYPED[0]);
  await p.fill('#org', TYPED[1]);
  await p.click('[data-add=o]');
  const card = p.locator('.lane[data-k=o] .card').last();
  await card.locator('[data-f=t]').fill(TYPED[2] + ' ' + TYPED[5]);
  await card.locator('[data-f=m]').fill(TYPED[3]);
  await p.click('#addA');
  await p.locator('#as input').last().fill(TYPED[4]);
  await p.waitForTimeout(700); // the link in the address follows the typing
}
async function copy(p) {
  const n = await p.evaluate(() => window.__copied.length);
  await p.click('#link');
  await p.waitForFunction(n => window.__copied.length > n, n);
  return p.evaluate(() => window.__copied.at(-1));
}
async function download(p, formats) {
  await p.click('#dl');
  const got = [];
  for (const f of formats) {
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.click(`[data-fmt=${f}]`)]);
    got.push(path.extname(d.suggestedFilename()).slice(1));
    await p.waitForFunction(() => !document.querySelector('[data-fmt]').disabled);
  }
  await p.click('#shClose');
  return got;
}

/* ---- What must hold for everything the browser sent or stored ---- */
const decodings = s => {
  const out = [s];
  for (const f of [decodeURIComponent, x => decodeURIComponent(Buffer.from(decodeURIComponent(x), 'base64').toString()), JSON.parse]) try { out.push(String(typeof f(s) === 'object' ? JSON.stringify(f(s)) : f(s))); } catch (e) {}
  return out;
};
async function leaks(c, p, log, bad) {
  const codes = [...log.codes].filter(x => x.length > 40);
  if (!codes.length) bad.push('no #code was seen, so the leak check proves nothing');
  const bits = new Set();
  for (const x of codes) for (let i = 0; i + 10 <= x.length; i++) bits.add(x.slice(i, i + 10));
  const scan = (where, text) => {
    for (const t of decodings(text)) {
      if (TYPED.some(w => t.toLowerCase().includes(w.toLowerCase()) || t.includes(encodeURIComponent(w)) || t.includes(JSON.stringify(w).slice(1, -1)))) bad.push('typed text in ' + where);
      for (let i = 0; i + 10 <= t.length; i++) if (bits.has(t.slice(i, i + 10))) { bad.push('part of the #code in ' + where); break; }
    }
  };
  for (const r of log.all) { scan(r.host + ' address', r.url); scan(r.host + ' headers', r.headers); scan(r.host + ' body', r.body); }
  for (const k of await c.cookies()) scan('cookie ' + k.name, k.value);
  for (const [k, v] of await p.evaluate(() => Object.entries(localStorage).filter(([k]) => /^AMP/i.test(k)))) scan('storage ' + k, v);
}
const ours = log => log.events.filter(e => e.event_type === VIEW || e.event_type.startsWith('ToC Builder'));
const names = l => l.map(e => e.event_type + (e.event_properties.format ? ' ' + e.event_properties.format : ''));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const quiet = (log, bad) => {
  const n = log.all.filter(r => /amplitude|goatcounter/.test(r.host) || /analytics\.js/.test(r.url));
  if (n.length) bad.push('asked for ' + n.map(r => r.url));
};

/* ---- The checks ---- */
const tests = {};
const VISIT = { '/': 'en', '/hi/': 'hi' };
for (const [at, lang] of Object.entries(VISIT)) {
  tests[`events, typing and a shared link on ${at}`] = async bad => {
    const { c, p, log } = await open();
    await p.goto(LIVE + at);
    await type(p);
    const link = await copy(p);
    if (!same(await download(p, FORMATS), FORMATS)) bad.push('a download did not arrive');
    await p.evaluate(() => amplitude.track('hash probe', { url: location.href, list: [location.href], path: location.pathname + location.hash }));
    await settle(p, log);
    const got = ours(log), want = [VIEW, COPY, DL, ...FORMATS.map(f => FMT + ' ' + f)];
    if (!same(names(got), want)) bad.push('sent ' + names(got).join(', '));
    if (!got.every(e => e.event_properties.language === lang && e.event_properties.app === 'toc-builder')) bad.push('wrong language or app');
    const v = got[0]?.event_properties || {};
    if (v['[Amplitude] Page URL'] !== LIVE + at || v['[Amplitude] Page Location'] !== LIVE + at || v['[Amplitude] Page Path'] !== at || v.page_type !== 'toc_builder') bad.push('wrong page details ' + JSON.stringify(v));
    const extra = [...new Set(log.events.map(e => e.event_type))].filter(t => !want.some(w => w.startsWith(t)) && !['session_start', 'session_end', '$identify', 'hash probe'].includes(t));
    if (extra.length) bad.push('unexpected events ' + extra);
    const probe = log.events.find(e => e.event_type === 'hash probe')?.event_properties;
    if (!same(probe, { url: LIVE + at, list: [LIVE + at], path: at })) bad.push('the # part was not stripped');
    if (!log.events.every(e => log.events.filter(x => x.insert_id === e.insert_id).length === 1)) bad.push('an event was sent twice');
    const jar = (await c.cookies()).filter(x => x.name.startsWith('AMP_'));
    if (!jar.some(x => x.name === COOKIE) || !jar.every(x => x.domain === '.indiapartnernetwork.org')) bad.push('cookies are not shared with IPN: ' + jar.map(x => x.name + x.domain));
    log.codes.add(link.split('#')[1]);
    await leaks(c, p, log, bad);
    if (log.errors.length) bad.push(...log.errors);
    await c.close();

    // Someone else opens the shared link, with a referrer and campaign tags, on this page.
    const b = await open();
    await b.p.goto(LIVE + at + '?utm_source=whatsapp#' + link.split('#')[1], { referer: 'https://www.indiapartnernetwork.org/resources' });
    if (await b.p.inputValue('#title') !== TYPED[0]) bad.push('the shared link did not open');
    await copy(b.p);
    await settle(b.p, b.log);
    if (!same(names(ours(b.log)), [VIEW, COPY])) bad.push('shared link sent ' + names(ours(b.log)));
    if (ours(b.log)[0]?.event_properties.referring_domain !== 'www.indiapartnernetwork.org') bad.push('referring site missing');
    if (!ours(b.log).every(e => e.event_properties.language === lang)) bad.push('shared link: wrong language');
    await leaks(b.c, b.p, b.log, bad);
    if (b.log.errors.length) bad.push(...b.log.errors);
    await b.c.close();
  };
}
tests['switching language, then leaving at once'] = async bad => {
  const { c, p, log } = await open();
  await p.goto(LIVE + '/');
  await settle(p, log);
  await type(p);
  await p.selectOption('#lang', 'hi');
  await copy(p);
  await p.waitForTimeout(100);
  await p.goto(LIVE + '/robots.txt');
  await p.waitForTimeout(500);
  const [to, body] = (await p.evaluate(() => localStorage.getItem('test-beacon') || '')).split('\n');
  if (to) { log.all.push({ url: to, host: 'amplitude on leaving', headers: '', body }); log.events.push(...JSON.parse(body).events); }
  const got = ours(log);
  if (!to) bad.push('nothing was sent on leaving');
  if (!same(names(got), [VIEW, COPY])) bad.push('sent ' + names(got));
  if (got[1]?.event_properties.language !== 'hi') bad.push('the language did not follow the switch');
  await leaks(c, p, log, bad);
  await c.close();
};
tests['a visitor IPN already knows'] = async bad => {
  const id = { deviceId: 'test-device-from-ipn', userId: '00000042', sessionId: Date.now() - 60000, optOut: false, lastEventTime: Date.now() - 30000, lastEventId: 7 };
  const { c, p, log } = await open({ cookies: [{ name: COOKIE, value: Buffer.from(encodeURIComponent(JSON.stringify(id))).toString('base64'), domain: '.indiapartnernetwork.org', path: '/' }] });
  await p.goto(LIVE + '/');
  await settle(p, log);
  const e = ours(log)[0];
  if (e?.device_id !== id.deviceId || e?.user_id !== id.userId || e?.session_id !== id.sessionId) bad.push(`not recognised: ${e?.device_id} ${e?.user_id} ${e?.session_id}`);
  await c.close();
};
for (const [name, block] of [['analytics.js blocked', 'file'], ['Amplitude blocked', 'amplitude']]) tests[name] = async bad => {
  const { c, p, log } = await open({ block });
  await p.goto(LIVE + '/');
  await type(p);
  const link = await copy(p);
  if (!same(await download(p, ['pdf', 'png']), ['pdf', 'png'])) bad.push('a download did not arrive');
  await p.goto('about:blank');
  await p.goto(link);
  if (await p.inputValue('#title') !== TYPED[0]) bad.push('the copied link did not open');
  if (!log.all.some(r => block === 'file' ? /analytics\.js/.test(r.url) : /amplitude/.test(r.host))) bad.push('nothing was blocked, so this proves nothing');
  if (log.events.length) bad.push('events arrived');
  if (log.errors.length) bad.push(...log.errors);
  await c.close();
};
const use = async (p, bad, title = TYPED[0]) => {
  await type(p);
  await copy(p);
  await p.click('#dl'); await p.click('[data-fmt=png]'); await p.waitForTimeout(2500);
  if (await p.inputValue('#title') !== title) bad.push('the app did not work');
};
for (const [name, o] of Object.entries({
  'Do Not Track': { dnt: true }, 'Global Privacy Control': { gpc: true }, 'automated browser': { webdriver: true },
  'GitHub Pages address': { host: 'https://indiapartnernetwork.github.io' }, 'local test server': { host: 'http://localhost:8080' },
})) tests['nothing sent: ' + name] = async bad => {
  const { c, p, log } = await open(o);
  await p.goto((o.host || LIVE) + '/');
  await use(p, bad);
  quiet(log, bad);
  if ((await c.cookies()).length) bad.push('a cookie was set');
  await c.close();
};
for (const f of ['toc-builder.html', 'dist/index.html', 'dist/hi/index.html']) tests['nothing sent: saved copy of ' + f] = async bad => {
  const { c, p, log } = await open();
  await p.goto('file://' + path.join(ROOT, f));
  await use(p, bad);
  quiet(log, bad);
  await c.close();
};
tests['nothing sent: inside another page'] = async bad => {
  const { c, p, log } = await open();
  await p.goto(LIVE + '/robots.txt');
  await p.setContent(`<iframe src="${LIVE}/" width="1000" height="800"></iframe>`);
  await p.frameLocator('iframe').locator('#title').waitFor();
  await p.waitForTimeout(2000);
  quiet(log, bad);
  await c.close();
};
tests['no GoatCounter left'] = async bad => {
  for (const f of ['toc-builder.html', 'scripts/build-site.mjs', 'site/analytics.js', 'site/llms.txt', 'dist/index.html', 'dist/hi/index.html', 'dist/toc-builder.html', 'dist/analytics.js'])
    if (/goat\s?counter/i.test(readFileSync(path.join(ROOT, f), 'utf8'))) bad.push(f);
};

/* Four at a time, so slow machines don't time out. */
const queue = Object.entries(tests);
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let t; (t = queue.shift());) {
    const [name, run] = t, bad = [];
    try { await run(bad); } catch (e) { bad.push('stopped: ' + e.message.split('\n')[0]); }
    checked++; failed += bad.length ? 1 : 0;
    console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}${bad.length ? ': ' + [...new Set(bad)].join('; ') : ''}`);
  }
}));
await browser.close();
console.log(`${checked - failed} of ${checked} checks passed`);
process.exit(failed ? 1 : 0);
