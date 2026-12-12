import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { mkdtempSync, rmSync } from 'node:fs';
import { stateDir, validDistro, qmpHuman, saveState, inspect, writeMeta, readMeta } from '../helper/persist.mjs';
import { buildArgs } from '../shared/qemu.mjs';

const base = { iso: { kind: 'file', path: '/x.iso' }, vnc: { kind: 'ws', vncPort: 5901, wsPort: 6000, password: 'abcd1234' } };

test('state directories are isolated per site and distro', () => {
  const a = stateDir('/r', 'https://a.example', 'tromjaro');
  assert.notEqual(a, stateDir('/r', 'https://b.example', 'tromjaro'));
  assert.notEqual(a, stateDir('/r', 'https://a.example', 'other'));
  assert.equal(a, stateDir('/r', 'https://a.example', 'tromjaro'));
});

test('distro ids are validated', () => {
  assert.ok(validDistro('tromjaro'));
  assert.ok(!validDistro('../etc'));
  assert.ok(!validDistro(''));
});

test('qmp: savevm through human-monitor-command', async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'pt-'));
  const sock = path.join(dir, 'q.sock');
  const seen = [];
  const srv = net.createServer((c) => {
    c.write('{"QMP":{"version":{}}}\n');
    let buf = '';
    c.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1);
        seen.push(m.execute);
        if (m.execute === 'qmp_capabilities') c.write('{"return":{}}\n');
        else c.write(`${JSON.stringify({ return: m.arguments['command-line'].startsWith('savevm') ? '' : 'x' })}\n`);
        if (m.arguments) seen.push(m.arguments['command-line']);
      }
    });
  });
  await new Promise((r) => srv.listen(sock, r));
  await saveState({ kind: 'unix', path: sock });
  assert.deepEqual(seen, ['qmp_capabilities', 'human-monitor-command', 'savevm hublou']);
  srv.close(); rmSync(dir, { recursive: true, force: true });
});

test('qmp: error text from savevm is reported', async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'pt-'));
  const sock = path.join(dir, 'q.sock');
  const srv = net.createServer((c) => {
    c.write('{"QMP":{}}\n');
    c.on('data', (d) => { for (const l of String(d).split('\n').filter(Boolean)) { const m = JSON.parse(l); c.write(m.execute === 'qmp_capabilities' ? '{"return":{}}\n' : '{"return":"Error: Device \'x\' is writable but does not support snapshots"}\n'); } });
  });
  await new Promise((r) => srv.listen(sock, r));
  await assert.rejects(saveState({ kind: 'unix', path: sock }), /snapshots/);
  srv.close(); rmSync(dir, { recursive: true, force: true });
});

test('no saved state without disk or qemu-img', async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'pt-'));
  writeMeta(dir, { savedAt: 'now' });
  assert.equal(readMeta(dir).savedAt, 'now');
  assert.deepEqual(await inspect(null, dir, 'tcg'), { exists: false });
  rmSync(dir, { recursive: true, force: true });
});

test('buildArgs: qmp, loadvm and net modes', () => {
  const a = buildArgs({ ...base, qmp: { kind: 'unix', path: '/tmp/q.sock' }, loadvm: 'hublou', net: 'none' });
  assert.ok(a.includes('unix:/tmp/q.sock,server=on,wait=off'));
  assert.equal(a[a.indexOf('-loadvm') + 1], 'hublou');
  assert.equal(a[a.indexOf('-nic') + 1], 'none');
  assert.equal(buildArgs({ ...base, qmp: { kind: 'tcp', port: 4444 } }).find((x) => x.startsWith('tcp:')), 'tcp:127.0.0.1:4444,server=on,wait=off');
  assert.equal(buildArgs({ ...base, net: 'user' })[buildArgs({ ...base, net: 'user' }).indexOf('-nic') + 1], 'user');
});
