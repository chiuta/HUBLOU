// Server RFB de test (mic, doar pentru teste): handshake 3.8 cu None sau VNC auth, ServerInit, înregistrează mesajele clientului
// și poate trimite o actualizare de ecran cu Raw, Hextile, CopyRect, Cursor și DesktopSize.
import { desEncryptBlock } from '../web/des.js';

const be16 = (n) => [n >> 8, n & 255];
const be32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const rect = (x, y, w, h, e) => [...be16(x), ...be16(y), ...be16(w), ...be16(h), ...be32(e >>> 0)];
const update = (rects) => Uint8Array.from([0, 0, ...be16(rects.length), ...rects.flat()]);

// cheia VNC calculată aici independent: biții fiecărui octet inversați
function revBits(v) { let r = 0; for (let i = 0; i < 8; i++) { r = (r << 1) | ((v >> i) & 1); } return r; }
export function expectedAuth(challenge, password) {
  const key = new Uint8Array(8);
  [...Buffer.from(password)].slice(0, 8).forEach((b, i) => { key[i] = revBits(b); });
  return Buffer.concat([desEncryptBlock(key, challenge.slice(0, 8)), desEncryptBlock(key, challenge.slice(8))]);
}

/** Actualizarea de probă (64×32 inițial) și framebuffer-ul așteptat, calculat de mână. */
export function demoUpdate() {
  const rawPx = [[255,0,0],[0,255,0],[0,0,255],[255,255,255],[0,0,0],[255,255,0],[0,255,255],[255,0,255]];
  const raw = rect(0, 0, 4, 2, 0).concat(rawPx.flatMap((p) => [...p, 0]));

  const ht = [];
  ht.push(2 | 4 | 8, 10, 20, 30, 0, 200, 100, 50, 0, 1, 0x23, 0x31);           // tile(16,0): bg, fg, 1 subrect fără culoare
  ht.push(0);                                                                   // tile(32,0): doar fundalul vechi
  ht.push(8 | 16, 1, 1, 2, 3, 0, 0x00, 0x22);                                   // tile(48,0): subrect colorat 3×3 la (0,0)
  const rawTile = []; for (let i = 0; i < 64; i++) rawTile.push(i & 255, 7, 9, 0);
  ht.push(1, ...rawTile);                                                       // tile(16,16) 16×4: raw
  ht.push(2, 99, 98, 97, 0);                                                    // tile(32,16): bg nou
  ht.push(4 | 8, 5, 6, 7, 0, 1, 0x73, 0x00);                                    // tile(48,16) 8×4: fg nou + 1 subrect 1×1 la (7,3)
  const hex = rect(16, 0, 40, 20, 5).concat(ht);

  const copy = rect(0, 8, 4, 2, 1).concat(be16(0), be16(0));
  const cur = rect(1, 1, 2, 2, -239).concat(
    [10, 11, 12, 0, 20, 21, 22, 0, 30, 31, 32, 0, 40, 41, 42, 0], [0b11000000, 0b10000000]);
  return update([raw, hex, copy, cur]);
}

export function demoExpected(w = 64, h = 32) {
  const fb = new Uint8Array(w * h * 3);
  const set = (x, y, r, g, b) => { const o = (y * w + x) * 3; fb[o] = r; fb[o + 1] = g; fb[o + 2] = b; };
  const fill = (x, y, ww, hh, c) => { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) set(x + i, y + j, ...c); };
  const rawPx = [[255,0,0],[0,255,0],[0,0,255],[255,255,255],[0,0,0],[255,255,0],[0,255,255],[255,0,255]];
  rawPx.forEach((c, i) => set(i % 4, i >> 2, ...c));
  fill(16, 0, 16, 16, [10, 20, 30]); fill(18, 3, 4, 2, [200, 100, 50]);          // tile 1
  fill(32, 0, 16, 16, [10, 20, 30]);                                              // tile 2
  fill(48, 0, 8, 16, [10, 20, 30]); fill(48, 0, 3, 3, [1, 2, 3]);                 // tile 3
  for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) set(16 + i, 16 + j, (j * 16 + i) & 255, 7, 9); // tile 4 raw
  fill(32, 16, 16, 4, [99, 98, 97]);                                              // tile 5
  fill(48, 16, 8, 4, [99, 98, 97]); fill(55, 19, 1, 1, [5, 6, 7]);                // tile 6
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const o = (j * w + i) * 3; set(i, 8 + j, fb[o], fb[o + 1], fb[o + 2]); } // CopyRect
  return fb;
}
export const demoCursor = { w: 2, h: 2, hx: 1, hy: 1, rgba: [10,11,12,255, 20,21,22,255, 30,31,32,255, 40,41,42,0] };
export const desktopSizeUpdate = (w, h) => update([rect(0, 0, w, h, -223)]);

/**
 * Rulează serverul RFB peste un canal { reader, send }.
 * opts: { password, secTypes, width, height } → returnează { got, sendUpdate, done }.
 */
export function serveRfb({ reader, send }, { password = null, secTypes = null, width = 64, height = 32 } = {}) {
  const got = { requests: [], keys: [], pointers: [], clip: [], encodings: [], pixelFormat: null, authOk: null, audio: [] };
  const api = {
    got,
    sendUpdate: (bytes) => send(bytes),
    waitFor: (pred, ms = 3000) => new Promise((resolve, reject) => {
      const t0 = Date.now();
      const tick = () => { if (pred()) return resolve(); if (Date.now() - t0 > ms) return reject(new Error('timeout')); setTimeout(tick, 5); };
      tick();
    }),
  };
  api.done = (async () => {
    send(Buffer.from('RFB 003.008\n'));
    await reader.read(12);
    const types = secTypes ?? (password ? [2] : [1]);
    send(Uint8Array.from([types.length, ...types]));
    const chosen = (await reader.read(1))[0];
    if (chosen === 2) {
      const ch = Uint8Array.from({ length: 16 }, (_, i) => (i * 17 + 3) & 255);
      send(ch);
      const resp = Buffer.from(await reader.read(16));
      got.authOk = resp.equals(expectedAuth(ch, password));
      if (!got.authOk) { const m = Buffer.from('parola este greșită'); send(Uint8Array.from([0, 0, 0, 1, ...be32(m.length), ...m])); return; }
    }
    send(Uint8Array.from([0, 0, 0, 0]));
    await reader.read(1); // ClientInit
    const name = Buffer.from('proba');
    send(Uint8Array.from([...be16(width), ...be16(height), 32, 24, 0, 1, 0, 255, 0, 255, 0, 255, 0, 8, 16, 0, 0, 0, ...be32(name.length), ...name]));
    for (;;) {
      const t = (await reader.read(1))[0];
      if (t === 0) got.pixelFormat = [...(await reader.read(19))];
      else if (t === 2) { const h = await reader.read(3); const n = (h[1] << 8) | h[2]; const b = await reader.read(n * 4); for (let i = 0; i < n; i++) got.encodings.push(new DataView(b.buffer, b.byteOffset).getInt32(i * 4)); }
      else if (t === 3) { const b = await reader.read(9); got.requests.push({ inc: b[0], x: (b[1] << 8) | b[2], y: (b[3] << 8) | b[4], w: (b[5] << 8) | b[6], h: (b[7] << 8) | b[8] }); }
      else if (t === 4) { const b = await reader.read(7); got.keys.push({ down: b[0], keysym: ((b[3] << 24) | (b[4] << 16) | (b[5] << 8) | b[6]) >>> 0 }); }
      else if (t === 5) { const b = await reader.read(5); got.pointers.push({ mask: b[0], x: (b[1] << 8) | b[2], y: (b[3] << 8) | b[4] }); }
      else if (t === 6) { const h = await reader.read(7); const n = (h[3] << 24 | h[4] << 16 | h[5] << 8 | h[6]) >>> 0; got.clip.push(Buffer.from(await reader.read(n)).toString('latin1')); }
      else if (t === 255) { // extensie QEMU: audio
        const sub = (await reader.read(1))[0]; const op = (await reader.read(2)); const o = (op[0] << 8) | op[1];
        if (o === 2) { const f = await reader.read(6); got.audio.push({ op: o, fmt: f[0], ch: f[1], freq: ((f[2] << 24) | (f[3] << 16) | (f[4] << 8) | f[5]) >>> 0 }); }
        else got.audio.push({ op: o, sub });
      }
      else throw new Error(`mesaj client necunoscut ${t}`);
    }
  })().catch((e) => { if (!/închisă/.test(e.message)) throw e; });
  return api;
}
