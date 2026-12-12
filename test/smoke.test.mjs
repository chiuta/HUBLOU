import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, chmodSync, existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import { parseRange } from '../server/range.mjs';
import { loadCatalog } from '../server/resolve.mjs';
import { buildArgs, esc } from '../shared/qemu.mjs';
import { createApp, configFromEnv } from '../server/server.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

test('parseRange', () => {
  assert.deepEqual(parseRange('bytes=0-9', 100), { start: 0, end: 9 });
  assert.deepEqual(parseRange('bytes=90-', 100), { start: 90, end: 99 });
  assert.deepEqual(parseRange('bytes=-10', 100), { start: 90, end: 99 });
  assert.deepEqual(parseRange('bytes=50-500', 100), { start: 50, end: 99 });
  assert.equal(parseRange('bytes=100-', 100), 'invalid');
  assert.equal(parseRange('bytes=-', 100), 'invalid');
  assert.equal(parseRange(undefined, 100), null);
});

test('catalogul e valid, iar traducerile acoperă aceleași chei', async () => {
  const cat = loadCatalog(path.join(root, 'catalog', 'distros.json'));
  assert.ok(cat.distros.some((d) => d.id === 'tromjaro'));
  const src = readFileSync(path.join(root, 'web', 'i18n.js'), 'utf8');
  const blocks = [...src.matchAll(/^  (\w\w): \{([\s\S]*?)^  \},/gm)];
  assert.equal(blocks.length, 8);
  const keys = blocks.map((b) => new Set([...b[2].matchAll(/\b([a-z_0-9]+):\s*'/g)].map((m) => m[1])));
  for (const k of keys) assert.deepEqual([...k].sort(), [...keys[0]].sort());
});

test('buildArgs escapează virgulele (fără injectare de opțiuni)', () => {
  assert.equal(esc('a,b'), 'a,,b');
  const a = buildArgs({ iso: { kind: 'url', url: 'https://x/y.iso?a=1,readonly=off' }, vnc: { kind: 'unix', path: '/t/s' } });
  const bd = a[a.indexOf('-blockdev') + 1];
  assert.ok(bd.includes('a=1,,readonly=off'));
});

test('server: catalog, ISO cu Range, sesiune QEMU (fals) și punte WebSocket', async (t) => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'hublou-test-'));
  const isoDir = path.join(tmp, 'isos');
  (await import('node:fs')).mkdirSync(isoDir);
  writeFileSync(path.join(isoDir, 'tromjaro.iso'), Buffer.from('0123456789abcdefghij'));
  const fake = path.join(tmp, 'qemu-system-x86_64');
  writeFileSync(fake, readFileSync(path.join(here, 'fake-qemu.mjs')));
  chmodSync(fake, 0o755);
  process.env.QEMU_BIN = fake;

  const cfg = { ...configFromEnv({}), port: 0, host: '127.0.0.1', isoDir, scratchGB: 0, graceMs: 300, perIpActive: 2 };
  const app = createApp(cfg);
  const addr = await app.listen();
  t.after(() => app.close());
  const base = `http://127.0.0.1:${addr.port}`;

  const cat = await (await fetch(`${base}/api/catalog`)).json();
  const trom = cat.distros.find((d) => d.id === 'tromjaro');
  assert.equal(trom.available, true);
  assert.equal(trom.iso, undefined); // sursa ISO nu se scurge în API

  const health = await (await fetch(`${base}/api/health`)).json();
  assert.equal(health.serverMode, true);

  const head = await fetch(`${base}/iso/tromjaro`, { method: 'HEAD' });
  assert.equal(head.headers.get('content-length'), '20');
  assert.equal(head.headers.get('access-control-allow-origin'), '*');
  const part = await fetch(`${base}/iso/tromjaro`, { headers: { range: 'bytes=5-9' } });
  assert.equal(part.status, 206);
  assert.equal(await part.text(), '56789');
  assert.equal(part.headers.get('content-range'), 'bytes 5-9/20');
  assert.equal((await fetch(`${base}/iso/tromjaro`, { headers: { range: 'bytes=99-' } })).status, 416);
  assert.equal((await fetch(`${base}/iso/nu-exista`)).status, 404);

  // fișiere statice și protecție la ieșirea din director
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.equal((await fetch(`${base}/demo/tromjaro`)).status, 200);
  assert.equal((await fetch(`${base}/vendor/v86/v86.wasm`, { method: 'HEAD' })).headers.get('content-type'), 'application/wasm');
  assert.notEqual((await fetch(`${base}/..%2f..%2fpackage.json`)).status, 200);
  assert.equal((await fetch(`${base}/%2e%2e/package.json`)).status === 200, false);

  // sesiune
  const bad = await fetch(`${base}/api/sessions`, { method: 'POST', body: JSON.stringify({ distro: 'nu-exista' }) });
  assert.equal(bad.status, 404);
  const r = await fetch(`${base}/api/sessions`, { method: 'POST', body: JSON.stringify({ distro: 'tromjaro', ramMB: 999999 }) });
  assert.equal(r.status, 201);
  const s = await r.json();
  assert.ok(s.ramMB <= cfg.maxRamMB);

  const banner = await new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${addr.port}${s.ws}`, ['binary']);
    ws.binaryType = 'arraybuffer';
    ws.onmessage = (e) => { resolve(Buffer.from(e.data).toString()); ws.close(); };
    ws.onerror = () => reject(new Error('ws error'));
  });
  assert.match(banner, /^RFB 003\.008/);

  // origine străină respinsă (cerere de upgrade brută, cu antet Origin)
  const status = await new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: addr.port, path: s.ws, headers: {
      Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13',
      'Sec-WebSocket-Key': Buffer.from('0123456789abcdef').toString('base64'), Origin: 'https://evil.example',
    } });
    req.on('response', (r) => resolve(r.statusCode));
    req.on('upgrade', () => resolve(101));
    req.on('error', reject);
    req.end();
  });
  assert.equal(status, 403);

  // după deconectare + grație, sesiunea dispare și fișierele temporare sunt șterse
  const dir = app.sessions.get(s.id).dir;
  await new Promise((r2) => setTimeout(r2, 900));
  assert.equal(app.sessions.get(s.id), undefined);
  assert.equal(existsSync(dir), false);

  // DELETE explicit
  const s2 = await (await fetch(`${base}/api/sessions`, { method: 'POST', body: JSON.stringify({ distro: 'tromjaro' }) })).json();
  assert.equal((await fetch(`${base}/api/sessions/${s2.id}`, { method: 'DELETE' })).status, 200);
  assert.equal(app.sessions.get(s2.id), undefined);
});
