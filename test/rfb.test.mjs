import test from 'node:test';
import assert from 'node:assert/strict';
import { Reader, RFBSession, keysymFor } from '../web/rfb.js';
import { serveRfb, demoUpdate, demoExpected, demoCursor, desktopSizeUpdate } from './rfb-mock.mjs';

class FakeSurface {
  resizes = [];
  cursorArgs = null;
  resize(w, h) { this.w = w; this.h = h; this.fb = new Uint8Array(w * h * 3); this.resizes.push([w, h]); }
  set(x, y, r, g, b) { const o = (y * this.w + x) * 3; this.fb[o] = r; this.fb[o + 1] = g; this.fb[o + 2] = b; }
  putRaw(x, y, w, h, b) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (j * w + i) * 4; this.set(x + i, y + j, b[k], b[k + 1], b[k + 2]); } }
  fill(x, y, w, h, r, g, b) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, r, g, b); }
  copy(sx, sy, w, h, dx, dy) {
    const tmp = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = ((sy + j) * this.w + sx + i) * 3; tmp.push([this.fb[o], this.fb[o + 1], this.fb[o + 2]]); }
    let k = 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(dx + i, dy + j, ...tmp[k++]);
  }
  cursor(w, h, rgba, hx, hy) { this.cursorArgs = { w, h, rgba: rgba && [...rgba], hx, hy }; }
}

function pair(serverOpts, clientOpts) {
  const clientReader = new Reader();
  const serverReader = new Reader();
  const server = serveRfb({ reader: serverReader, send: (b) => clientReader.push(Uint8Array.from(b)) }, serverOpts);
  const surface = new FakeSurface();
  const connected = new Promise((res) => { clientOpts.onconnect = res; });
  const session = new RFBSession({ reader: clientReader, send: (b) => serverReader.push(Uint8Array.from(b)), surface, ...clientOpts });
  const run = session.run().then(() => null, (e) => e);
  return { server, surface, session, connected, run, close: () => { clientReader.close(); serverReader.close(); } };
}

test('RFB: autentificare VNC, Raw + Hextile + CopyRect + Cursor, apoi DesktopSize', async () => {
  const t = pair({ password: 'secret' }, { password: 'secret' });
  const info = await t.connected;
  assert.deepEqual([info.width, info.height, info.name], [64, 32, 'proba']);
  await t.server.waitFor(() => t.server.got.requests.length >= 1);
  assert.equal(t.server.got.authOk, true);
  assert.deepEqual(t.server.got.requests[0], { inc: 0, x: 0, y: 0, w: 64, h: 32 });
  assert.deepEqual(t.server.got.encodings, [5, 1, 0, -239, -223]);
  assert.deepEqual(t.server.got.pixelFormat.slice(3, 4), [32]); // bpp

  t.server.sendUpdate(demoUpdate());
  await t.server.waitFor(() => t.server.got.requests.length >= 2);
  assert.equal(t.server.got.requests[1].inc, 1);
  const want = demoExpected();
  assert.deepEqual(Buffer.from(t.surface.fb), Buffer.from(want));
  const c = demoCursor;
  assert.deepEqual(t.surface.cursorArgs, { w: c.w, h: c.h, rgba: c.rgba, hx: c.hx, hy: c.hy });

  t.server.sendUpdate(desktopSizeUpdate(32, 16));
  await t.server.waitFor(() => t.server.got.requests.length >= 3);
  assert.deepEqual(t.surface.resizes.at(-1), [32, 16]);
  assert.deepEqual(t.server.got.requests[2], { inc: 0, x: 0, y: 0, w: 32, h: 16 }); // cere ecranul complet după redimensionare

  // intrări
  t.session.key(0x61, true); t.session.key(0x61, false);
  t.session.pointer(10, 20, 5);
  t.session.clipboard('salut');
  t.session.ctrlAltDel();
  await t.server.waitFor(() => t.server.got.keys.length >= 8 && t.server.got.clip.length === 1 && t.server.got.pointers.length === 1);
  assert.deepEqual(t.server.got.keys.slice(0, 2), [{ down: 1, keysym: 0x61 }, { down: 0, keysym: 0x61 }]);
  assert.deepEqual(t.server.got.keys.slice(2).map((k) => `${k.down}:${k.keysym.toString(16)}`),
    ['1:ffe3', '1:ffe9', '1:ffff', '0:ffff', '0:ffe9', '0:ffe3']);
  assert.deepEqual(t.server.got.pointers[0], { mask: 5, x: 10, y: 20 });
  assert.equal(t.server.got.clip[0], 'salut');
  t.close();
  await t.run;
});

test('RFB: fără parolă (securitate None)', async () => {
  const t = pair({}, {});
  await t.connected;
  await t.server.waitFor(() => t.server.got.requests.length >= 1);
  t.close();
  await t.run;
});

test('RFB: parolă greșită → eroare cu motivul serverului', async () => {
  const t = pair({ password: 'corect' }, { password: 'gresit' });
  const err = await t.run;
  assert.equal(err.code, 'auth');
  assert.match(err.message, /greșită/);
  assert.equal(t.server.got.authOk, false);
});

test('RFB: server cu parolă, client fără → cod „credentials”', async () => {
  const t = pair({ password: 'x' }, { password: '' });
  const err = await t.run;
  assert.equal(err.code, 'credentials');
});

test('RFB: parolă lungă folosește doar primele 8 caractere (ca QEMU/VNC)', async () => {
  const t = pair({ password: 'abcdefgh' }, { password: 'abcdefghIJKL' });
  await t.connected;
  assert.equal(t.server.got.authOk, true);
  t.close(); await t.run;
});

test('keysymFor: litere, Latin-1, Unicode, taste speciale', () => {
  const k = (key, code = '') => keysymFor({ key, code });
  assert.equal(k('a'), 0x61);
  assert.equal(k('é'), 0xe9);
  assert.equal(k('ț'), 0x01000000 + 0x21b);
  assert.equal(k('Enter'), 0xff0d);
  assert.equal(k('F5'), 0xffc2);
  assert.equal(k('Shift', 'ShiftRight'), 0xffe2);
  assert.equal(k('Dead'), null);
  assert.equal(k('ArrowLeft'), 0xff51);
});

test('RFB: audio QEMU (cerere format + primire PCM)', async () => {
  const chunks = [];
  const t = pair({}, { onaudio: (pcm) => chunks.push([...pcm]) });
  await t.connected;
  await t.server.waitFor(() => t.server.got.encodings.length > 0);
  assert.ok(t.server.got.encodings.includes(-259));
  t.session.audio(true, { channels: 2, freq: 44100 });
  await t.server.waitFor(() => t.server.got.audio.length >= 2);
  assert.deepEqual(t.server.got.audio[0], { op: 2, fmt: 3, ch: 2, freq: 44100 });
  assert.deepEqual(t.server.got.audio[1], { op: 0, sub: 1 });
  // server: început (1), date (2) cu 4 octeți PCM, sfârșit (0)
  t.server.sendUpdate(Uint8Array.from([0, 0, 0, 1, 0,0,0,0,0,0,0,0, 0xff,0xff,0xfe,0xfd]));    // pseudo-dreptunghi -259 (confirmare)
  t.server.sendUpdate(Uint8Array.from([255, 1, 0, 1,  255, 1, 0, 2, 0, 0, 0, 4, 1, 2, 3, 4,  255, 1, 0, 0]));
  await t.server.waitFor(() => chunks.length >= 1);
  assert.deepEqual(chunks[0], [1, 2, 3, 4]);
  t.session.audio(false);
  await t.server.waitFor(() => t.server.got.audio.length >= 3);
  assert.deepEqual(t.server.got.audio[2], { op: 1, sub: 1 });
  t.close();
});

test('RFB: typeText trimite Shift explicit pentru majuscule și simboluri', async () => {
  const t = pair({}, {});
  await t.connected;
  await t.session.typeText('a_B\n', 0);
  await t.server.waitFor(() => t.server.got.keys.length >= 11);
  const seq = t.server.got.keys.map((k) => `${k.down ? '+' : '-'}${k.keysym.toString(16)}`);
  assert.deepEqual(seq, ['+61', '-61', '+ffe1', '+5f', '-5f', '-ffe1', '+ffe1', '+42', '-42', '-ffe1', '+ff0d', '-ff0d'].slice(0, seq.length));
  assert.equal(seq.length, 12);
  t.close();
});
