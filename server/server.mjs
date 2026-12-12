// Serverul HUBLOU: fișiere statice, catalog, ISO cu HTTP Range (local sau proxy), sesiuni QEMU + punte WebSocket↔VNC.
// Licență: Apache-2.0
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { Readable } from 'node:stream';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findQemu, findQemuImg, accelPlan, accelArgs } from '../shared/qemu.mjs';
import { parseRange } from './range.mjs';
import { loadCatalog, resolveIso, quickAvailable, safeJoin } from './resolve.mjs';
import { resolveBoot } from './boot.mjs';
import { Sessions, SessionError } from './sessions.mjs';
import { acceptWebSocket } from './websocket.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.bin': 'application/octet-stream',
  '.txt': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json',
};

export function configFromEnv(env = process.env) {
  const n = (k, d) => (env[k] !== undefined ? Number(env[k]) : d);
  return {
    port: n('PORT', 8080),
    host: env.HOST || '0.0.0.0',
    isoDir: path.resolve(env.ISO_DIR || path.join(root, 'isos')),
    webDir: path.join(root, 'web'),
    catalogFile: env.CATALOG || path.join(root, 'catalog', 'distros.json'),
    serverMode: env.SERVER_MODE !== '0',
    maxSessions: n('MAX_SESSIONS', 4),
    ttlMs: n('SESSION_TTL_MIN', 20) * 60_000,
    graceMs: n('SESSION_GRACE_SEC', 90) * 1000,
    maxRamMB: n('MAX_RAM_MB', 4096),
    maxCpus: n('MAX_CPUS', 2),
    scratchGB: n('SCRATCH_GB', 4),
    sandbox: env.QEMU_SANDBOX === '1',
    // rețeaua oaspeților: restrict (implicit, fără ieșire), internet (NAT către internet) sau none
    netMode: { internet: 'user', none: 'none' }[env.NET_MODE] || 'restrict',
    perIpActive: n('PER_IP_ACTIVE', 1),
    perIpPerHour: n('PER_IP_PER_HOUR', 6),
    trustProxy: env.TRUST_PROXY === '1',
    allowedOrigins: (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
    embedAncestors: env.EMBED_ANCESTORS || '*',
    helperDownloads: env.HELPER_URL || 'https://github.com/chiuta/HUBLOU/releases/latest',
  };
}

const json = (res, status, obj, extra = {}) => {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra });
  res.end(body);
};

async function readJson(req, limit = 16_384) {
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw new SessionError('too-large', 'Corp prea mare', 413);
    chunks.push(c);
  }
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw new SessionError('bad-json', 'JSON invalid', 400); }
}

function serveRanged(req, res, filePath, size, headers) {
  const range = parseRange(req.headers.range, size);
  if (range === 'invalid') {
    res.writeHead(416, { 'content-range': `bytes */${size}` });
    return res.end();
  }
  const h = { 'accept-ranges': 'bytes', ...headers };
  if (range) {
    res.writeHead(206, { ...h, 'content-range': `bytes ${range.start}-${range.end}/${size}`, 'content-length': range.end - range.start + 1 });
  } else {
    res.writeHead(200, { ...h, 'content-length': size });
  }
  if (req.method === 'HEAD') return res.end();
  const stream = createReadStream(filePath, range ? { start: range.start, end: range.end } : {});
  stream.on('error', () => res.destroy());
  res.on('close', () => stream.destroy());
  stream.pipe(res);
}

async function proxyRemote(req, res, iso, headers) {
  if (req.method === 'HEAD') {
    res.writeHead(200, { ...headers, 'accept-ranges': 'bytes', 'content-length': iso.size });
    return res.end();
  }
  const ac = new AbortController();
  res.on('close', () => ac.abort());
  const up = await fetch(iso.url, {
    headers: req.headers.range ? { range: req.headers.range } : {}, signal: ac.signal, redirect: 'follow',
  });
  const out = { ...headers, 'accept-ranges': 'bytes' };
  for (const k of ['content-length', 'content-range']) if (up.headers.get(k)) out[k] = up.headers.get(k);
  res.writeHead(up.status === 206 || up.status === 200 || up.status === 416 ? up.status : 502, out);
  if (!up.body) return res.end();
  Readable.fromWeb(up.body).on('error', () => res.destroy()).pipe(res);
}

export function createApp(cfg = configFromEnv()) {
  const catalog = loadCatalog(cfg.catalogFile);
  const byId = new Map(catalog.distros.map((d) => [d.id, d]));
  const qemu = cfg.serverMode ? findQemu() : null;
  const qemuImg = qemu ? findQemuImg() : null;
  const accelIssues = [];
  const plan = accelPlan(qemu, accelIssues); // verificat efectiv: KVM/HVF/WHPX doar dacă pornesc, TCG ca rezervă
  for (const i of accelIssues) console.warn(`accelerare ${i.accel} indisponibilă: ${i.reason}`);
  const sessions = new Sessions({
    qemu, qemuImg, accel: accelArgs(plan), tmpRoot: os.tmpdir(), maxSessions: cfg.maxSessions, ttlMs: cfg.ttlMs, graceMs: cfg.graceMs,
    maxRamMB: cfg.maxRamMB, maxCpus: cfg.maxCpus, scratchGB: cfg.scratchGB, sandbox: cfg.sandbox, net: cfg.netMode,
    perIpActive: cfg.perIpActive, perIpPerHour: cfg.perIpPerHour,
  });

  const ipOf = (req) => (cfg.trustProxy && req.headers['x-forwarded-for']?.split(',')[0].trim()) || req.socket.remoteAddress || '?';
  const CORS_ISO = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'range',
    'access-control-expose-headers': 'content-length, content-range, accept-ranges',
    'cross-origin-resource-policy': 'cross-origin',
  };

  async function api(req, res, url) {
    const p = url.pathname;
    if (req.method === 'GET' && p === '/api/health') {
      return json(res, 200, {
        name: 'hublou', version: '0.1.0',
        serverMode: !!qemu, internet: cfg.netMode === 'user', accel: qemu ? plan[0] : null,
        sessions: sessions.size, maxSessions: cfg.maxSessions, ttlMin: Math.round(cfg.ttlMs / 60000),
        helperDownloads: cfg.helperDownloads,
      });
    }
    if (req.method === 'GET' && p === '/api/catalog') {
      const list = catalog.distros.map(({ iso, boot, ...d }) => ({ ...d, available: quickAvailable({ iso }, cfg), directBoot: !!boot }));
      return json(res, 200, { version: catalog.version, distros: list });
    }
    let m = /^\/api\/distro\/([a-z0-9-]+)\/iso$/.exec(p);
    if (req.method === 'GET' && m) {
      const d = byId.get(m[1]);
      if (!d) return json(res, 404, { error: 'unknown-distro' });
      try {
        const iso = await resolveIso(d, cfg);
        return json(res, 200, { url: `/iso/${d.id}`, size: iso.size, name: iso.name });
      } catch (e) {
        return json(res, e.code === 'ISO_MISSING' ? 404 : 502, { error: e.code || 'resolve-failed', message: e.message });
      }
    }
    m = /^\/api\/distro\/([a-z0-9-]+)\/boot$/.exec(p);
    if (req.method === 'GET' && m) {
      const d = byId.get(m[1]);
      if (!d) return json(res, 404, { error: 'unknown-distro' });
      if (!d.boot) return json(res, 404, { error: 'no-direct-boot' });
      try {
        return json(res, 200, await resolveBoot(d, await resolveIso(d, cfg)));
      } catch (e) {
        return json(res, e.code === 'ISO_MISSING' ? 404 : 502, { error: e.code || 'resolve-failed', message: e.message });
      }
    }
    if (req.method === 'POST' && p === '/api/sessions') {
      if (!qemu) return json(res, 503, { error: 'server-mode-off' });
      const body = await readJson(req);
      const d = byId.get(body.distro);
      if (!d || !(d.modes || []).includes('server')) return json(res, 404, { error: 'unknown-distro' });
      let iso;
      try { iso = await resolveIso(d, cfg); } catch (e) {
        return json(res, e.code === 'ISO_MISSING' ? 404 : 502, { error: e.code || 'resolve-failed', message: e.message });
      }
      const s = await sessions.create({ distro: d, iso, ramMB: body.ramMB, ip: ipOf(req) });
      return json(res, 201, { id: s.id, ws: `/vnc/${s.id}`, expiresAt: s.expiresAt, ramMB: s.ramMB, accel: plan[0] });
    }
    m = /^\/api\/sessions\/([\w-]+)$/.exec(p);
    if (m) {
      const s = sessions.get(m[1]);
      if (!s) return json(res, 404, { error: 'no-session' });
      if (req.method === 'GET') return json(res, 200, { id: s.id, expiresAt: s.expiresAt, distro: s.distro });
      if (req.method === 'DELETE') { sessions.destroy(s.id); return json(res, 200, { ok: true }); }
    }
    return json(res, 404, { error: 'not-found' });
  }

  function serveStatic(req, res, url) {
    let rel;
    try { rel = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end(); }
    if (rel.includes('\0')) { res.writeHead(400); return res.end(); }
    let file;
    try { file = safeJoin(cfg.webDir, '.' + rel); } catch { res.writeHead(403); return res.end(); }
    for (const cand of [file, file + '.html', path.join(file, 'index.html')]) {
      if (existsSync(cand) && statSync(cand).isFile()) { file = cand; break; }
      file = null;
    }
    if (!file) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('404'); }
    const st = statSync(file);
    const ext = path.extname(file).toLowerCase();
    const headers = {
      'content-type': MIME[ext] || 'application/octet-stream',
      'cache-control': rel.startsWith('/vendor/') ? 'public, max-age=86400' : 'no-cache',
      'x-content-type-options': 'nosniff',
    };
    if (path.basename(file) === 'embed-frame.html') headers['content-security-policy'] = `frame-ancestors ${cfg.embedAncestors}`;
    else headers['content-security-policy'] = "frame-ancestors 'self'";
    if (ext === '.js' || ext === '.mjs') headers['access-control-allow-origin'] = '*';
    serveRanged(req, res, file, st.size, headers);
  }

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      if (req.method === 'OPTIONS' && url.pathname.startsWith('/iso/')) {
        res.writeHead(204, { ...CORS_ISO, 'access-control-allow-methods': 'GET, HEAD, OPTIONS', 'access-control-max-age': '86400' });
        return res.end();
      }
      const im = /^\/iso\/([a-z0-9-]+)$/.exec(url.pathname);
      if (im && (req.method === 'GET' || req.method === 'HEAD')) {
        const d = byId.get(im[1]);
        if (!d) { res.writeHead(404, CORS_ISO); return res.end(); }
        let iso;
        try { iso = await resolveIso(d, cfg); } catch (e) { res.writeHead(e.code === 'ISO_MISSING' ? 404 : 502, CORS_ISO); return res.end(); }
        const headers = { ...CORS_ISO, 'content-type': 'application/octet-stream', 'cache-control': 'public, max-age=3600' };
        return iso.kind === 'file' ? serveRanged(req, res, iso.path, iso.size, headers) : await proxyRemote(req, res, iso, headers);
      }
      if (url.pathname.startsWith('/api/')) return await api(req, res, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
      return serveStatic(req, res, url);
    } catch (e) {
      if (res.headersSent) return res.destroy();
      if (e instanceof SessionError) {
        const extra = e.extra?.retryAfter ? { 'retry-after': String(e.extra.retryAfter) } : {};
        return json(res, e.status, { error: e.code, message: e.message, ...e.extra }, extra);
      }
      console.error(e);
      json(res, 500, { error: 'internal' });
    }
  });

  // ---- WebSocket ↔ VNC (socket unix), cu implementarea proprie din websocket.mjs ----
  const conns = new Set();
  const originOk = (req) => {
    const o = req.headers.origin;
    if (!o) return true;
    try { if (new URL(o).host === req.headers.host) return true; } catch { return false; }
    return cfg.allowedOrigins.includes(o);
  };
  server.on('upgrade', (req, socket, head) => {
    const m = /^\/vnc\/([\w-]+)$/.exec(new URL(req.url, 'http://x').pathname);
    const s = m && sessions.get(m[1]);
    if (!s || !originOk(req)) { socket.write('HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n\r\n'); return socket.destroy(); }
    const ws = acceptWebSocket(req, socket, head, { protocols: ['binary'], maxPayload: 1 << 20 });
    if (!ws) return;
    sessions.attach(s.id);
    conns.add(ws);
    ws.isAlive = true;
    const vnc = net.connect(s.sock);
    vnc.on('data', (buf) => {
      if (!ws.send(buf)) { vnc.pause(); ws.once('drain', () => vnc.resume()); }
    });
    ws.on('message', (data) => vnc.write(data));
    ws.on('pong', () => { ws.isAlive = true; });
    const bye = () => { vnc.destroy(); ws.terminate(); };
    vnc.on('close', bye);
    vnc.on('error', bye);
    ws.on('close', () => { conns.delete(ws); vnc.destroy(); sessions.detach(s.id); });
  });
  const pinger = setInterval(() => {
    for (const ws of conns) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; ws.ping(); }
  }, 30_000);
  pinger.unref();

  return {
    server, sessions, cfg, qemu,
    listen: () => new Promise((r) => server.listen(cfg.port, cfg.host, () => r(server.address()))),
    close: () => { sessions.destroyAll(); clearInterval(pinger); for (const ws of conns) ws.terminate(); return new Promise((r) => { server.close(r); server.closeAllConnections?.(); }); },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const app = createApp();
  const addr = await app.listen();
  console.log(`HUBLOU pornit pe http://${addr.address}:${addr.port}`);
  console.log(`  ISO-uri locale: ${app.cfg.isoDir}`);
  console.log(`  Mod server: ${app.qemu ? `activ (${app.qemu})` : 'dezactivat (QEMU nu a fost găsit sau SERVER_MODE=0)'}`);
  const stop = () => app.close().then(() => process.exit(0));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
