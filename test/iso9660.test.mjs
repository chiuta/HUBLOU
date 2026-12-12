import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openIso, fileReader } from '../shared/iso9660.mjs';
import { buildIso } from './iso-fixture.mjs';

const kernel = Buffer.from('KERNEL-'.repeat(1000));
const initrd = Buffer.from('INITRD-'.repeat(5000));
const iso = buildIso({ label: 'TROM_TEST_1', files: { '/boot/vmlinuz-x86_64': kernel, '/boot/initramfs-x86_64.img': initrd, '/readme.txt': Buffer.from('salut') } });
const mem = { readAt: async (o, l) => iso.subarray(o, o + l) };

test('ISO9660: etichetă și fișiere găsite prin Joliet (nume cu - și litere mici)', async () => {
  const fs = await openIso(mem);
  assert.equal(fs.label, 'TROM_TEST_1');
  assert.equal(fs.joliet, true);
  const k = await fs.find('/boot/vmlinuz-x86_64');
  assert.equal(k.size, kernel.length);
  assert.ok(iso.subarray(k.offset, k.offset + k.size).equals(kernel));
  const i = await fs.find('/BOOT/Initramfs-x86_64.img');
  assert.ok(iso.subarray(i.offset, i.offset + i.size).equals(initrd));
  assert.equal(await fs.find('/boot/lipsa'), null);
  assert.equal(await fs.find('/boot'), null, 'un director nu e fișier');
});

test('ISO9660: citire dintr-un fișier de pe disc și respingerea unui fișier care nu e ISO', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hublou-iso-'));
  try {
    writeFileSync(path.join(dir, 'a.iso'), iso);
    writeFileSync(path.join(dir, 'b.iso'), Buffer.alloc(80 * 2048));
    const r = await fileReader(path.join(dir, 'a.iso'));
    assert.equal((await (await openIso(r)).find('/readme.txt')).size, 5);
    await r.close();
    const bad = await fileReader(path.join(dir, 'b.iso'));
    await assert.rejects(openIso(bad), /ISO9660/);
    await bad.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
