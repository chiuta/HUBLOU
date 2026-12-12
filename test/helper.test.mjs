import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { mkdtempSync, writeFileSync, chmodSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

import { existsSync } from 'node:fs';
const root = path.resolve(here, '..');
const rustBin = ['release', 'debug'].map((d) => path.join(root, 'helper-rs', 'target', d, process.platform === 'win32' ? 'hublou-helper.exe' : 'hublou-helper')).find(existsSync);
const impls = [
  { name: 'Node', cmd: process.execPath, pre: [path.join(root, 'helper', 'hublou-helper.mjs')] },
  { name: 'Rust', cmd: rustBin, pre: [] },
];

for (const impl of impls) {
test(`helper ${impl.name}: ping, aprobare de origine, pornire VM (QEMU fals) și oprire`, { skip: impl.cmd ? false : 'binarul Rust nu e construit (cargo build --release în helper-rs)' }, async (t) => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'hublou-h-'));
  const fake = path.join(tmp, 'qemu-system-x86_64');
  // QEMU fals pentru modul TCP: deschide portul WebSocket cerut în -vnc ...,websocket=PORT
  writeFileSync(fake, `#!/usr/bin/env node
import net from 'node:net';
const a = process.argv.slice(2);
if (a.includes('--version')) process.exit(0);
const spec = a[a.indexOf('-vnc') + 1];
const ws = Number(/websocket=(\\d+)/.exec(spec)[1]);
net.createServer((c) => { c.write('RFB 003.008\\n'); c.on('error', () => {}); }).listen(ws, '127.0.0.1');
process.on('SIGTERM', () => process.exit(0));
`);
  chmodSync(fake, 0o755);
  const port = 47800 + Math.floor(Math.random() * 1000);
  const origin = 'http://demo.test';
  const h = spawn(impl.cmd, [...impl.pre, '--port', String(port), '--qemu', fake, '--allow-origin', origin],
    { env: { ...process.env, XDG_CONFIG_HOME: tmp }, stdio: ['ignore', 'pipe', 'inherit'] });
  t.after(() => h.kill());
  await new Promise((r) => h.stdout.on('data', (d) => /ascultă/.test(String(d)) && r()));
  const base = `http://127.0.0.1:${port}`;

  const ping = await (await fetch(`${base}/ping`, { headers: { origin } })).json();
  assert.equal(ping.name, 'hublou-helper');
  assert.equal(ping.qemu, true);
  assert.equal(ping.approved, true);

  const pre = await fetch(`${base}/vm`, { method: 'OPTIONS', headers: { origin, 'access-control-request-method': 'POST', 'access-control-request-private-network': 'true' } });
  assert.equal(pre.headers.get('access-control-allow-private-network'), 'true');
  assert.equal(pre.headers.get('access-control-allow-origin'), origin);

  // origine neaprobată (fără TTY): refuzată
  const no = await fetch(`${base}/vm`, { method: 'POST', headers: { origin: 'http://evil.test', 'content-type': 'application/json' }, body: JSON.stringify({ isoUrl: 'http://evil.test/x.iso' }) });
  assert.equal(no.status, 403);
  // ISO de pe alt host decât originea: refuzat
  const mism = await fetch(`${base}/vm`, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify({ isoUrl: 'http://altul.test/x.iso' }) });
  assert.equal(mism.status, 400);
  // Host de tip DNS-rebinding: refuzat (fetch nu permite Host custom, deci verificăm cu http brut)
  const rebind = await new Promise((resolve) => {
    import('node:http').then(({ default: http }) => {
      http.get({ host: '127.0.0.1', port, path: '/ping', headers: { host: 'rebind.evil:80' } }, (r) => resolve(r.statusCode));
    });
  });
  assert.equal(rebind, 403);

  const r = await fetch(`${base}/vm`, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: JSON.stringify({ isoUrl: 'http://demo.test/iso/tromjaro', ramMB: 512, scratchGB: 0 }) });
  assert.equal(r.status, 201);
  const vm = await r.json();
  assert.match(vm.ws, /^ws:\/\/127\.0\.0\.1:\d+$/);
  assert.equal(vm.password.length, 8); // VNC folosește doar primele 8 caractere
  const port2 = Number(new URL(vm.ws.replace('ws://', 'http://')).port);
  await new Promise((res, rej) => { const c = net.connect(port2, '127.0.0.1', () => { c.destroy(); res(); }); c.on('error', rej); }); // portul VNC răspunde

  assert.equal((await fetch(`${base}/vm/${vm.id}/ping`, { method: 'POST', headers: { origin } })).status, 200);
  assert.equal((await fetch(`${base}/vm/${vm.id}`, { headers: { origin: 'http://evil.test' } })).status, 404);
  assert.equal((await fetch(`${base}/vm/${vm.id}`, { method: 'DELETE', headers: { origin } })).status, 200);
  await sleep(200);
  assert.equal((await fetch(`${base}/vm/${vm.id}`, { headers: { origin } })).status, 404);
});
}
