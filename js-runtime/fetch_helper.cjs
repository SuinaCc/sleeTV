'use strict';
// Synchronous HTTP helper for the JS spider sidecar: one-shot request, JSON in/out.
const http = require('http');
const https = require('https');
const zlib = require('zlib');

function readStdin() { return require('fs').readFileSync(0, 'utf8'); }

function currentBody(res) {
  const enc = String(res.headers['content-encoding'] || '').toLowerCase();
  if (enc.includes('gzip')) return res.pipe(zlib.createGunzip());
  if (enc.includes('deflate')) return res.pipe(zlib.createInflate());
  if (enc.includes('br')) return res.pipe(zlib.createBrotliDecompress());
  return res;
}

function run() {
  const req = JSON.parse(readStdin());
  const u = new URL(req.url);
  const lib = u.protocol === 'https:' ? https : http;
  const headers = Object.assign({ 'User-Agent': 'Mozilla/5.0 SleeTV/1.0', 'Accept': '*/*', 'Accept-Encoding': 'gzip, deflate' }, req.headers || {});
  let bodyBuf = null;
  if (req.body != null) {
    bodyBuf = Buffer.from(String(req.body), 'utf8');
    if (!Object.keys(headers).some((k) => k.toLowerCase() === 'content-length')) headers['Content-Length'] = String(bodyBuf.length);
  }
  const out = (obj) => { process.stdout.write(JSON.stringify(obj)); process.exit(0); };
  const opts = { method: req.method || 'GET', headers, timeout: req.timeout || 15000 };
  const r = lib.request(u, opts, (res) => {
    const chunks = [];
    const stream = currentBody(res);
    stream.on('data', (c) => chunks.push(c));
    stream.on('error', (e) => out({ code: res.statusCode || 0, headers: res.headers, content: '', error: String(e.message) }));
    stream.on('end', () => {
      const buf = Buffer.concat(chunks);
      let content = '';
      const ct = String(res.headers['content-type'] || '').toLowerCase();
      let charset = (ct.match(/charset=([\w-]+)/) || [])[1] || '';
      if (!charset) {
        const head = buf.slice(0, 2048).toString('latin1');
        const m = head.match(/charset=["']?([\w-]+)/i);
        if (m) charset = m[1];
      }
      try { content = new TextDecoder(charset || 'utf-8').decode(buf); } catch (_) { content = buf.toString('utf8'); }
      out({ code: res.statusCode || 0, headers: res.headers, content, url: req.url });
    });
  });
  r.on('timeout', () => { r.destroy(new Error('timeout')); });
  r.on('error', (e) => out({ code: 0, headers: {}, content: '', error: String(e.message) }));
  if (bodyBuf) r.write(bodyBuf);
  r.end();
}
try { run(); } catch (e) { process.stdout.write(JSON.stringify({ code: 0, headers: {}, content: '', error: String(e.message) })); }
