#!/usr/bin/env node
'use strict';
/**
 * SleeTV JS Spider sidecar (drpy2 engine on Node.js).
 *
 * Request (stdin JSON): { method, ruleFile, dataDir, siteKey, args: [...] }
 * Response (stdout JSON): { ok: true, data } | { ok: false, error: { kind, message } }
 *
 * drpy2 is a browser/TVBox-style JS rule engine; this sidecar provides the host
 * globals it expects (sync HTTP `req`, cheerio based `pdfh/pdfa/pd/pdfl`, local
 * key-value storage, UA constants) and keeps stdout clean for the JSON answer.
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');

const stdoutWrite = process.stdout.write.bind(process.stdout);
const logToStderr = (...a) => { try { process.stderr.write(a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ') + '\n'); } catch (_) {} };
const consoleShim = { log: logToStderr, warn: logToStderr, error: logToStderr, info: logToStderr, debug: () => {}, time: () => {}, timeEnd: () => {} };

function readStdin() {
  return fs.readFileSync(0, 'utf8');
}

let REQ = { method: 'homeContent', ruleFile: '', dataDir: os.tmpdir(), siteKey: 'js', args: [] };
const WORKER_MODE = process.argv.includes('--worker');
function argValue(name) {
  const prefix = '--' + name + '=';
  const hit = process.argv.find((a) => typeof a === 'string' && a.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : '';
}
if (WORKER_MODE) {
  // Persistent per-site worker: request lines arrive on stdin with an `id`.
  REQ.siteKey = argValue('siteKey') || 'js';
  REQ.dataDir = argValue('dataDir') || os.tmpdir();
} else {
  try {
    const raw = readStdin();
    if (raw && raw.trim()) REQ = Object.assign(REQ, JSON.parse(raw));
  } catch (e) {
    stdoutWrite(JSON.stringify({ ok: false, error: { kind: 'bad_request', message: '无法解析 sidecar 请求: ' + e.message } }));
    process.exit(0);
  }
}

const DIR = __dirname;
const stateFile = path.join(REQ.dataDir || os.tmpdir(), 'kv_' + String(REQ.siteKey).replace(/[^\w-]/g, '_') + '.json');
let KV = {};
try { KV = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch (_) { KV = {}; }
function saveKV() { try { fs.mkdirSync(path.dirname(stateFile), { recursive: true }); fs.writeFileSync(stateFile, JSON.stringify(KV)); } catch (_) {} }

// ---------------------------------------------------------------------------
// Network (synchronous via a small Node helper process)
// ---------------------------------------------------------------------------
const FETCH_HELPER = path.join(DIR, 'fetch_helper.cjs');
function req(url, opt) {
  opt = opt || {};
  const payload = JSON.stringify({
    url: String(url),
    method: opt.method || 'GET',
    headers: opt.headers || {},
    body: opt.body == null ? null : (typeof opt.body === 'string' ? opt.body : JSON.stringify(opt.body)),
    timeout: opt.timeout || 15000,
  });
  try {
    const out = execFileSync(process.execPath, [FETCH_HELPER], { input: payload, timeout: (opt.timeout || 15000) + 5000, maxBuffer: 64 * 1024 * 1024, windowsHide: true });
    const r = JSON.parse(out.toString('utf8'));
    return { code: r.code || 0, headers: r.headers || {}, content: r.content || '', url: r.url || url };
  } catch (e) {
    return { code: 0, headers: {}, content: '', error: String(e && e.message || e) };
  }
}

// ---------------------------------------------------------------------------
// UA constants
// ---------------------------------------------------------------------------
const PC_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const MOBILE_UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const IOS_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const UA = PC_UA;

// ---------------------------------------------------------------------------
// Local key-value storage (TVBox local.get(RKEY, k) / local.set(RKEY, k, v))
// ---------------------------------------------------------------------------
const local = {
  get(rkey, k) { const key = String(rkey) + '\u0001' + String(k); return Object.prototype.hasOwnProperty.call(KV, key) ? KV[key] : ''; },
  set(rkey, k, v) { KV[String(rkey) + '\u0001' + String(k)] = v; saveKV(); },
  delete(rkey, k) { delete KV[String(rkey) + '\u0001' + String(k)]; saveKV(); },
  del(rkey, k) { local.delete(rkey, k); },
};

// ---------------------------------------------------------------------------
// HTML parser helpers (TVBox/pdfh semantics on top of cheerio)
// ---------------------------------------------------------------------------
const cheerio = require('./vendor/cheerio.min.js');
const load = cheerio.load || (cheerio.default && cheerio.default.load);
function $load(html) {
  try { return load(String(html == null ? '' : html), { decodeEntities: false, xmlMode: false }); } catch (_) { return load('<html></html>'); }
}
const TEXT_KEYS = new Set(['Text', 'text', 'TEXT']);
const HTML_KEYS = new Set(['Html', 'html', 'HTML']);
const ATTR_HINTS = new Set(['href', 'src', 'data-src', 'data-original', 'data-url', 'poster', 'title', 'alt', 'value', 'content', 'style', 'id', 'class', 'datetime', 'data-id', 'data-vid', 'onclick']);

function nodesOf($, sel) {
  const s = String(sel || '').trim();
  if (!s || s === 'body' || s === 'html') return $('body').length ? $('body') : $.root();
  try { return $(s); } catch (_) { return $([]); }
}
function findIn($, nodes, sel) {
  const s = String(sel || '').trim();
  if (!s) return nodes;
  try {
    let out = nodes.find(s);
    if (!out || out.length === 0) {
      // maybe the token refers to an attribute name, not a selector: ignore it
      out = nodes;
    }
    return out;
  } catch (_) { return nodes; }
}
function attrOf($, node, key) {
  const el = $(node);
  let v = '';
  try { v = el.attr(key); } catch (_) { v = undefined; }
  if (!v && !key.startsWith('data-')) {
    try { v = el.attr('data-' + key); } catch (_) { v = undefined; }
  }
  return v == null ? '' : String(v);
}

function pdfa(html, rule, baseUrl) {
  try {
    const $ = $load(html);
    const parts = String(rule || '').split('&&').map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return [];
    let nodes = nodesOf($, parts[0]);
    for (let i = 1; i < parts.length - 1; i++) nodes = findIn($, nodes, parts[i]);
    const last = parts.length > 1 ? parts[parts.length - 1] : 'Text';
    const out = [];
    nodes.each((_, n) => {
      let v = '';
      if (TEXT_KEYS.has(last)) v = $(n).text();
      else if (HTML_KEYS.has(last)) v = $(n).html();
      else v = attrOf($, n, last);
      out.push(String(v == null ? '' : v).trim());
    });
    return out;
  } catch (e) {
    logToStderr('[pdfa] ' + e.message + ' rule=' + rule);
    return [];
  }
}

function pdfh(html, rule, baseUrl) {
  try {
    const $ = $load(html);
    const parts = String(rule || '').split('&&').map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return '';
    let nodes = nodesOf($, parts[0]);
    for (let i = 1; i < parts.length - 1; i++) nodes = findIn($, nodes, parts[i]);
    const last = parts.length > 1 ? parts[parts.length - 1] : 'Text';
    if (!nodes || nodes.length === 0) return '';
    if (TEXT_KEYS.has(last)) return String(nodes.first().text() || '').trim();
    if (HTML_KEYS.has(last)) return String(nodes.first().html() || '').trim();
    // final token: attribute
    let v = attrOf($, nodes.get(0), last);
    if (!v && parts.length >= 2) {
      // fallback: treat last token as a child selector
      const sub = nodes.find(last);
      if (sub && sub.length) {
        v = attrOf($, sub.get(0), 'href') || attrOf($, sub.get(0), 'src') || sub.first().text().trim();
      }
    }
    return String(v == null ? '' : v).trim();
  } catch (e) {
    logToStderr('[pdfh] ' + e.message + ' rule=' + rule);
    return '';
  }
}

// pd(html, "列表选择器;条目选择器;字段规则1;字段规则2;...") -> [[...], ...]
function pd(html, rule, baseUrl) {
  try {
    const segs = String(rule || '').split(';').map((s) => s.trim());
    if (segs.length < 3) return [];
    const $ = $load(html);
    const listSel = segs[0];
    const itemSel = segs[1];
    let scope = listSel ? nodesOf($, listSel) : ($('body').length ? $('body') : $.root());
    if (!scope || scope.length === 0) scope = $('body').length ? $('body') : $.root();
    let items;
    if (!itemSel || itemSel === 'body') items = scope;
    else {
      items = scope.find(itemSel);
      if (!items || items.length === 0) items = scope.filter(itemSel);
    }
    const out = [];
    items.each((_, node) => {
      const row = [];
      for (let i = 2; i < segs.length; i++) {
        const r = segs[i];
        if (!r) continue;
        let fs = r;
        // field rule is relative to the item: either "sel&&attr" or "attr"/"Text"
        if (fs.indexOf('&&') === -1 && !TEXT_KEYS.has(fs) && !HTML_KEYS.has(fs) && /^[\w-]+$/.test(fs) && ATTR_HINTS.has(fs)) {
          row.push(attrOf($, node, fs));
          continue;
        }
        const sub = r.split('&&').map((x) => x.trim()).filter(Boolean);
        let cur = $(node);
        let last = 'Text';
        if (sub.length === 1) {
          if (TEXT_KEYS.has(sub[0]) || HTML_KEYS.has(sub[0]) || ATTR_HINTS.has(sub[0]) || /^data-/.test(sub[0])) last = sub[0];
          else { const f = cur.find(sub[0]); cur = f.length ? f : cur; last = 'Text'; }
        } else {
          for (let j = 0; j < sub.length - 1; j++) {
            const f = cur.find(sub[j]);
            if (f.length) cur = f;
          }
          last = sub[sub.length - 1];
        }
        if (!cur || cur.length === 0) { row.push(''); continue; }
        let v = '';
        if (TEXT_KEYS.has(last)) v = cur.first().text();
        else if (HTML_KEYS.has(last)) v = cur.first().html();
        else v = attrOf($, cur.get(0), last);
        row.push(String(v == null ? '' : v).trim());
      }
      out.push(row);
    });
    return out;
  } catch (e) {
    logToStderr('[pd] ' + e.message + ' rule=' + rule);
    return [];
  }
}

// pdfl(html, rule, list_text, list_url, baseUrl): used for very old playlist rules.
function pdfl(html, rule, listText, listUrl, baseUrl) {
  try {
    const segs = String(rule || '').split(';').map((s) => s.trim()).filter(Boolean);
    if (!segs.length) return [];
    const rows = pd(html, segs.join(';'), baseUrl);
    return rows;
  } catch (_) { return []; }
}

function joinUrl(from, to) {
  try {
    if (!to) return from || '';
    if (/^https?:\/\//i.test(to)) return to;
    if (!from) return to;
    return new URL(to, from.endsWith('/') ? from : from + '/').toString();
  } catch (_) {
    if (!from) return to || '';
    if (/^https?:\/\//i.test(to)) return to;
    return String(from).replace(/\/+$/, '') + '/' + String(to).replace(/^\/+/, '');
  }
}

// ---------------------------------------------------------------------------
// Install globals expected by drpy2
// ---------------------------------------------------------------------------
Object.assign(globalThis, {
  console: consoleShim,
  window: globalThis,
  self: globalThis,
  pdfh, pdfa, pd, pdfl,
  req,
  local,
  joinUrl,
  log: logToStderr,
  print: logToStderr,
  VERSION: '1.0.0',
  RKEY: 'sleetv_' + String(REQ.siteKey || 'js'),
  PC_UA, MOBILE_UA, IOS_UA, UA,
  CATE_EXCLUDE: '首页|留言|求片|专题|资讯|伦理片|福利|本站|公告|推荐|排行|明星',
  getProxyUrl: () => 'http://127.0.0.1:9978/proxy?do=js',
  getProxy: () => 'http://127.0.0.1:9978/proxy?do=js',
  base64Encode: (s) => Buffer.from(String(s), 'utf8').toString('base64'),
  base64Decode: (s) => Buffer.from(String(s), 'base64').toString('utf8'),
  md5: (s) => require('crypto').createHash('md5').update(String(s)).digest('hex'),
  sleep: (ms) => { const t = Date.now(); while (Date.now() - t < ms) {} },
  fetch: (u, opt) => req(u, opt && opt.headers ? opt : (opt || {})),
  post: (u, opt) => req(u, Object.assign({ method: 'POST' }, opt || {})),
  jsp: { pdfh, pdfa, pd, pdfl },
});

// crypto-js global (loaded before drpy so drpy2 can reference global CryptoJS)
try {
  const cjPath = path.join(DIR, 'vendor', 'crypto-js.js');
  const m = { exports: {} };
  new Function('module', 'exports', fs.readFileSync(cjPath, 'utf8'))(m, m.exports);
  globalThis.CryptoJS = m.exports;
} catch (e) {
  logToStderr('[crypto-js] ' + e.message);
}

function respond(obj, id) {
  const payload = id === undefined || id === null ? obj : Object.assign({ id }, obj);
  if (WORKER_MODE) {
    try { stdoutWrite(JSON.stringify(payload) + '\n'); } catch (_) {}
  } else {
    stdoutWrite(JSON.stringify(payload));
  }
}

let drpy;
try {
  drpy = require('./drpy.bundle.cjs');
  // esbuild CJS interop: exports.default may itself wrap the drpy module namespace.
  while (drpy && drpy.default && typeof drpy.init !== 'function') drpy = drpy.default;
} catch (e) {
  respond({ ok: false, error: { kind: 'engine_load', message: String(e && e.stack || e) } });
  process.exit(0);
}

function callEngine(req) {
  const ruleSrc = fs.readFileSync(req.ruleFile, 'utf8');
  // drpy.init accepts JS source text or URL; pass the rule script text directly.
  drpy.init(ruleSrc);
  const a = req.args || [];
  switch (req.method) {
    case 'homeContent': return drpy.home(a[0] === undefined ? true : !!a[0]);
    case 'categoryContent': return drpy.category(a[0], a[1] || '1', a[2] === undefined ? true : !!a[2], a[3] || {});
    case 'detailContent': return drpy.detail(Array.isArray(a[0]) ? a[0][0] : a[0]);
    case 'searchContent': return drpy.search(a[0], !!a[1], a[2] || '1');
    case 'playerContent': return drpy.play(a[0], a[1], a[2] || []);
    case 'homeVideoContent': return drpy.homeVod({});
    default: throw new Error('unsupported method ' + req.method);
  }
}

async function handle(req, id) {
  try {
    let out = await callEngine(req);
    if (out && typeof out === 'object') out = JSON.stringify(out);
    respond({ ok: true, data: typeof out === 'string' ? out : String(out == null ? '' : out) }, id);
  } catch (e) {
    respond(
      { ok: false, error: { kind: 'runtime_error', message: String(e && e.message || e), stack: String(e && e.stack || '').slice(0, 1200) } },
      id
    );
  }
}

if (WORKER_MODE) {
  // Keep the worker alive on stray async errors; the Rust side times out and
  // kills the misbehaving process instead of silently losing it.
  process.on('uncaughtException', (e) => logToStderr('[uncaughtException] ' + String(e && e.stack || e)));
  process.on('unhandledRejection', (e) => logToStderr('[unhandledRejection] ' + String(e && e.stack || e)));
  const readline = require('readline');
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  (async () => {
    for await (const line of rl) {
      const text = String(line || '').trim();
      if (!text) continue;
      let req;
      let id;
      try {
        req = JSON.parse(text);
        id = req && req.id;
      } catch (e) {
        respond({ ok: false, error: { kind: 'bad_request', message: '无法解析 sidecar 请求: ' + e.message } }, null);
        continue;
      }
      const merged = Object.assign({}, REQ, req, { dataDir: REQ.dataDir, siteKey: REQ.siteKey });
      await handle(merged, id);
    }
    process.exit(0);
  })();
} else {
  (async () => {
    await handle(REQ, undefined);
    process.exit(0);
  })();
}
