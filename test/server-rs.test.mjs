// Serverul Rust (opțional): HTTP, Range, protecție la traversare și, cu QEMU real, sesiune + tunel WebSocket până la bannerul RFB.
// Se sare dacă binarul nu e construit (cargo build --release --manifest-path server-rs/Cargo.toml).
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { findQemu } from '../shared/qemu.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bin = path.join(root, 'server-rs/target/release/hublou-server');
const qemu = findQemu();

test('server Rust: API, Range, traversare, sesiune QEMU + tunel WebSocket', { skip: !existsSync(bin) && 'binar neconstruit', timeout: 90000 }, async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hublou-rs-'));
  writeFileSync(path.join(dir, 'x.iso'), Buffer.alloc(1 << 20, 7));
  writeFileSync(path.join(dir, 'cat.json'), JSON.stringify({ version: 1, distros: [
    { id: 'x', name: 'X', arch: 'x86_64', ramMB: 128, cpus: 1, modes: ['server'], iso: { file: 'x.iso' } },
    { id: 'lipsa', name: 'L', arch: 'x86_64', modes: ['server'], iso: { file: 'nu-exista.iso' } },
  ] }));
  const port = 20000 + Math.floor(Math.random() * 20000);
  const child = spawn(bin, [], { env: { ...process.env, HUBLOU_ROOT: root, CATALOG: path.join(dir, 'cat.json'), ISO_DIR: dir, PORT: String(port), HOST: '127.0.0.1', SESSION_TTL_MIN: '1' }, stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}`;
  try {
    for (let i = 0; i < 50; i++) { try { await fetch(base + '/api/health'); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
    const h = await (await fetch(base + '/api/health')).json();
    assert.equal(h.impl, 'rust');
    const cat = await (await fetch(base + '/api/catalog')).json();
    assert.equal(cat.distros.length, 2);
    assert.ok(!('iso' in cat.distros[0]), 'catalogul nu trebuie să arate calea ISO');
    assert.deepEqual(cat.distros.map((d) => d.available), [true, false]);
    const r = await fetch(base + '/iso/x', { headers: { range: 'bytes=10-19' } });
    assert.equal(r.status, 206);
    assert.equal(r.headers.get('content-range'), 'bytes 10-19/1048576');
    assert.equal((await r.arrayBuffer()).byteLength, 10);
    assert.equal((await fetch(base + '/iso/x', { headers: { range: 'bytes=99999999-' } })).status, 416);
    assert.equal((await fetch(base + '/iso/lipsa')).status, 404);
    const raw = await new Promise((ok) => { import('node:net').then(({ connect }) => { const c = connect(port, '127.0.0.1', () => c.write('GET /../../etc/passwd HTTP/1.1\r\nHost: x\r\n\r\n')); let d = ''; c.on('data', (b) => { d += b; }); c.on('close', () => ok(d)); }); });
    assert.match(raw, /^HTTP\/1\.1 (403|404)/);
    assert.equal((await fetch(base + '/')).status, 200);
    if (!qemu) return;
    const res = await fetch(base + '/api/sessions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ distro: 'x', ramMB: 128 }) });
    assert.equal(res.status, 201);
    const s = await res.json();
    assert.equal(s.password.length, 8);
    const banner = await new Promise((ok, no) => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}${s.ws}`, ['binary']);
      ws.binaryType = 'arraybuffer';
      ws.onmessage = (e) => { ok(Buffer.from(e.data).toString('latin1')); ws.close(); };
      ws.onerror = () => no(new Error('WebSocket refuzat'));
      setTimeout(() => no(new Error('fără banner RFB')), 8000);
    });
    assert.match(banner, /^RFB 003\.00\d\n/);
    assert.equal((await fetch(base + '/api/sessions/' + s.id, { method: 'DELETE' })).status, 200);
    assert.equal((await fetch(base + '/api/sessions/' + s.id)).status, 404);
  } finally {
    child.kill('SIGKILL');
    rmSync(dir, { recursive: true, force: true });
  }
});
