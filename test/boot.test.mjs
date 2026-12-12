import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildIso } from './iso-fixture.mjs';
import { resolveBoot, prepareBoot } from '../server/boot.mjs';
import { buildArgs } from '../shared/qemu.mjs';

const kernel = Buffer.from('K'.repeat(5000));
const initrd = Buffer.from('I'.repeat(70000));
const iso = buildIso({ label: 'DEMO_LIVE', files: { '/boot/vmlinuz-x86_64': kernel, '/boot/initramfs-x86_64.img': initrd } });
const distro = { id: 'demo', boot: { kernel: '/boot/vmlinuz-x86_64', initrd: '/boot/initramfs-x86_64.img', append: 'misolabel={label} tz=UTC' } };

test('boot direct: ISO local → extragere în cache cu conținut exact și etichetă în linia de comandă', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hublou-boot-'));
  try {
    const file = path.join(dir, 'd.iso');
    writeFileSync(file, iso);
    const src = { kind: 'file', path: file, size: statSync(file).size };
    const info = await resolveBoot(distro, src);
    assert.equal(info.append, 'misolabel=DEMO_LIVE tz=UTC');
    const out = await prepareBoot(distro, src, path.join(dir, 'cache'));
    assert.ok(readFileSync(out.kernel).equals(kernel));
    assert.ok(readFileSync(out.initrd).equals(initrd));
    const again = await prepareBoot(distro, src, path.join(dir, 'cache'));
    assert.equal(again.kernel, out.kernel, 'a doua oară vine din cache');
    assert.equal(await resolveBoot({ id: 'x' }, src), null, 'fără `boot` în catalog nu se face nimic');
    await assert.rejects(resolveBoot({ id: 'y', boot: { kernel: '/nu', initrd: '/exista' } }, src), /nu au fost găsite/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('boot direct: ISO la distanță, doar octeții cerși prin HTTP Range', async () => {
  const requested = [];
  const srv = http.createServer((req, res) => {
    const m = /bytes=(\d+)-(\d+)/.exec(req.headers.range || '');
    if (!m) { res.writeHead(200); return res.end(iso); }
    const [a, b] = [Number(m[1]), Math.min(Number(m[2]), iso.length - 1)];
    requested.push(b - a + 1);
    res.writeHead(206, { 'content-range': `bytes ${a}-${b}/${iso.length}`, 'content-length': b - a + 1 });
    res.end(iso.subarray(a, b + 1));
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const dir = mkdtempSync(path.join(tmpdir(), 'hublou-boot-'));
  try {
    const url = `http://127.0.0.1:${srv.address().port}/d.iso`;
    const out = await prepareBoot({ ...distro, id: 'demo-url' }, { kind: 'url', url, size: iso.length }, path.join(dir, 'cache'));
    assert.ok(readFileSync(out.kernel).equals(kernel));
    assert.ok(readFileSync(out.initrd).equals(initrd));
    assert.ok(requested.every((n) => n <= initrd.length + 2048), 'nu se descarcă toată imaginea odată');
  } finally { srv.close(); rmSync(dir, { recursive: true, force: true }); }
});

test('buildArgs: -kernel/-initrd/-append cu linia de comandă ca un singur argument', () => {
  const a = buildArgs({ iso: { kind: 'file', path: '/x.iso' }, vnc: { kind: 'unix', path: '/s' }, boot: { kernel: '/k', initrd: '/i', append: 'a=1 b=2,3' } });
  const i = a.indexOf('-kernel');
  assert.deepEqual(a.slice(i, i + 6), ['-kernel', '/k', '-initrd', '/i', '-append', 'a=1 b=2,3']);
  assert.ok(!buildArgs({ iso: { kind: 'file', path: '/x.iso' }, vnc: { kind: 'unix', path: '/s' } }).includes('-kernel'));
});
