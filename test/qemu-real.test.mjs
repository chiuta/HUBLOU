// Test cu QEMU real: pornește o mașină fără sistem de operare (ISO gol), se conectează cu clientul RFB propriu
// și verifică că ecranul BIOS apare. Se sare automat dacă QEMU nu e instalat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { findQemu, buildArgs } from '../shared/qemu.mjs';
import { Reader, RFBSession } from '../web/rfb.js';

const qemu = findQemu();

test('QEMU real: ecran BIOS prin VNC (unix socket → client RFB propriu)', { skip: !qemu && 'QEMU nu e instalat', timeout: 60000 }, async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hublou-real-'));
  const iso = path.join(dir, 'gol.iso');
  writeFileSync(iso, Buffer.alloc(1 << 20));
  const sock = path.join(dir, 'vnc.sock');
  const args = buildArgs({ iso: { kind: 'file', path: iso }, vnc: { kind: 'unix', path: sock }, ramMB: 128, cpus: 1, audio: true });
  const child = spawn(qemu, args, { stdio: 'ignore' });
  try {
    const { connect } = await import('node:net');
    let sk;
    for (let i = 0; i < 100 && !sk; i++) {
      sk = await new Promise((ok) => { const c = connect(sock); c.once('connect', () => ok(c)); c.once('error', () => { c.destroy(); setTimeout(() => ok(null), 150); }); });
    }
    assert.ok(sk, 'socketul VNC nu s-a deschis');
    const reader = new Reader();
    sk.on('data', (d) => reader.push(new Uint8Array(d)));
    sk.on('close', () => reader.close());
    let w = 0, h = 0, fb, pixels = 0;
    const surface = {
      resize(a, b) { w = a; h = b; fb = new Uint8Array(a * b * 3); },
      putRaw(x, y, ww, hh, b) { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) { const k = (j * ww + i) * 4, o = ((y + j) * w + x + i) * 3; fb[o] = b[k]; fb[o + 1] = b[k + 1]; fb[o + 2] = b[k + 2]; } },
      fill(x, y, ww, hh, r, g, b) { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) { const o = ((y + j) * w + x + i) * 3; fb[o] = r; fb[o + 1] = g; fb[o + 2] = b; } },
      copy() {}, cursor() {},
    };
    const session = new RFBSession({ reader, send: (b) => sk.write(Buffer.from(b)), surface, onaudio: () => {} });
    session.run().catch(() => {});
    for (let i = 0; i < 60 && !pixels; i++) {
      await new Promise((r) => setTimeout(r, 500));
      if (fb) for (let k = 0; k < fb.length; k += 3) if (fb[k] | fb[k + 1] | fb[k + 2]) pixels++;
    }
    assert.ok(w >= 640 && h >= 400, `rezoluție neașteptată ${w}x${h}`);
    assert.ok(pixels > 500, `ecranul BIOS nu a fost desenat (${pixels} pixeli)`);
    sk.destroy();
  } finally {
    child.kill('SIGKILL');
    rmSync(dir, { recursive: true, force: true });
  }
});
