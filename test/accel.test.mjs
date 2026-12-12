import test from 'node:test';
import assert from 'node:assert/strict';
import { accelCandidates, accelArgs, cpuFor, buildArgs, accelPlan } from '../shared/qemu.mjs';

const base = { iso: { kind: 'file', path: '/x.iso' }, vnc: { kind: 'ws', vncPort: 5901, wsPort: 6000, password: 'abcd1234' } };

test('candidate accelerators per platform', () => {
  assert.deepEqual(accelCandidates('linux', 'x64'), ['kvm', 'tcg']);
  assert.deepEqual(accelCandidates('win32', 'x64'), ['whpx', 'tcg']);
  assert.deepEqual(accelCandidates('darwin', 'x64'), ['hvf', 'tcg']);
  assert.deepEqual(accelCandidates('darwin', 'arm64'), ['tcg']); // HVF nu rulează oaspeți x86 pe Apple Silicon
});

test('cpu model follows the accelerator', () => {
  assert.equal(cpuFor('kvm'), 'host');
  assert.equal(cpuFor('hvf'), 'host');
  assert.match(cpuFor('whpx'), /^qemu64,.*\+sse4\.2/);
  assert.equal(cpuFor('tcg'), 'max');
});

test('buildArgs picks cpu and accel args', () => {
  const kvm = buildArgs({ ...base, accel: accelArgs(['kvm', 'tcg']) });
  assert.equal(kvm[kvm.indexOf('-cpu') + 1], 'host');
  const w = buildArgs({ ...base, accel: accelArgs(['whpx', 'tcg']) });
  assert.ok(w.includes('whpx,kernel-irqchip=off'));
  assert.match(w[w.indexOf('-cpu') + 1], /^qemu64/);
  const t = buildArgs({ ...base, accel: accelArgs(['tcg']) });
  assert.equal(t[t.indexOf('-cpu') + 1], 'max');
});

test('native audio drops the VNC audiodev', () => {
  const v = buildArgs(base).join(' ');
  assert.match(v, /-audiodev none,id=hsnd/);
  assert.match(v, /password-secret=vncpw,audiodev=hsnd/);
  const n = buildArgs({ ...base, audioBackend: 'pa' }).join(' ');
  assert.match(n, /-audiodev pa,id=hsnd/);
  assert.doesNotMatch(n, /password-secret=vncpw,audiodev/);
});

test('plan always ends with tcg', () => {
  const p = accelPlan(null);
  assert.equal(p.at(-1), 'tcg');
});
