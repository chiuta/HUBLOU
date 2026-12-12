import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { acceptWebSocket, acceptKey } from '../server/websocket.mjs';

test('acceptKey: vectorul din RFC 6455', () => {
  assert.equal(acceptKey('dGhlIHNhbXBsZSBub25jZQ=='), 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=');
});

function startEcho(opts = {}) {
  const server = http.createServer();
  const events = [];
  server.on('upgrade', (req, socket, head) => {
    const ws = acceptWebSocket(req, socket, head, { protocols: ['binary'], maxPayload: 300_000, ...opts });
    if (!ws) return;
    ws.on('message', (m, bin) => { events.push(['msg', m.length, bin]); ws.send(m, { binary: bin }); });
    ws.on('close', () => events.push(['close']));
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r({ server, port: server.address().port, events })));
}

// client brut: handshake manual + cadre mascate construite de mână
function rawClient(port) {
  return new Promise((resolve) => {
    const s = net.connect(port, '127.0.0.1');
    let buf = Buffer.alloc(0);
    let upgraded = false;
    const waiters = [];
    const pump = () => {
      if (!upgraded) {
        const i = buf.indexOf('\r\n\r\n');
        if (i < 0) return;
        upgraded = true;
        const head = buf.subarray(0, i).toString();
        buf = buf.subarray(i + 4);
        resolve({ s, head, frame, next });
      }
      while (waiters.length && buf.length >= 2) {
        let len = buf[1] & 0x7f, off = 2;
        if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); off = 4; }
        else if (len === 127) { if (buf.length < 10) return; len = Number(buf.readBigUInt64BE(2)); off = 10; }
        if (buf.length < off + len) return;
        const f = { fin: !!(buf[0] & 0x80), op: buf[0] & 15, payload: buf.subarray(off, off + len) };
        buf = buf.subarray(off + len);
        waiters.shift()(f);
      }
    };
    s.on('data', (d) => { buf = Buffer.concat([buf, d]); pump(); });
    const next = () => new Promise((r) => { waiters.push(r); pump(); });
    s.write(['GET / HTTP/1.1', `Host: 127.0.0.1:${port}`, 'Connection: Upgrade', 'Upgrade: websocket',
      'Sec-WebSocket-Version: 13', 'Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==', 'Sec-WebSocket-Protocol: binary, x', '', ''].join('\r\n'));
  });
}
const mask = Buffer.from([1, 2, 3, 4]);
function frame(op, payload, { fin = true, masked = true } = {}) {
  const n = payload.length;
  const h = n < 126 ? Buffer.from([(fin ? 0x80 : 0) | op, (masked ? 0x80 : 0) | n])
    : n < 65536 ? Buffer.from([(fin ? 0x80 : 0) | op, (masked ? 0x80 : 0) | 126, n >> 8, n & 255])
    : (() => { const b = Buffer.alloc(10); b[0] = (fin ? 0x80 : 0) | op; b[1] = (masked ? 0x80 : 0) | 127; b.writeBigUInt64BE(BigInt(n), 2); return b; })();
  if (!masked) return Buffer.concat([h, payload]);
  const body = Buffer.from(payload).map((v, i) => v ^ mask[i & 3]);
  return Buffer.concat([h, mask, body]);
}

test('handshake: subprotocolul "binary" e ales, apoi echo, ping/pong, fragmentare, 16 și 64 de biți', async (t) => {
  const { server, port, events } = await startEcho();
  t.after(() => server.close());
  const c = await rawClient(port);
  t.after(() => c.s.destroy());
  assert.match(c.head, /101 Switching Protocols/);
  assert.match(c.head, /Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK\+xOo=/);
  assert.match(c.head, /Sec-WebSocket-Protocol: binary/);

  c.s.write(frame(2, Buffer.from('salut')));
  let f = await c.next();
  assert.deepEqual([f.op, f.payload.toString()], [2, 'salut']);

  c.s.write(frame(9, Buffer.from('p')));
  f = await c.next();
  assert.deepEqual([f.op, f.payload.toString()], [10, 'p']);

  // mesaj fragmentat în 3 cadre, cu un ping între ele
  c.s.write(frame(2, Buffer.from('ab'), { fin: false }));
  c.s.write(frame(9, Buffer.from('x')));
  c.s.write(frame(0, Buffer.from('cd'), { fin: false }));
  c.s.write(frame(0, Buffer.from('ef')));
  f = await c.next(); assert.equal(f.op, 10);
  f = await c.next(); assert.equal(f.payload.toString(), 'abcdef');

  const mid = Buffer.alloc(1000, 7);
  c.s.write(frame(2, mid)); f = await c.next();
  assert.equal(f.payload.length, 1000);
  const big = Buffer.alloc(70_000, 9);
  c.s.write(frame(2, big)); f = await c.next();
  assert.equal(f.payload.length, 70_000);
  assert.ok(f.payload.every((v) => v === 9));
});

test('respinge frame nemascat și mesaje peste limită cu cod de închidere', async (t) => {
  const { server, port } = await startEcho();
  t.after(() => server.close());
  let c = await rawClient(port);
  c.s.write(frame(2, Buffer.from('x'), { masked: false }));
  let f = await c.next();
  assert.equal(f.op, 8);
  assert.equal(f.payload.readUInt16BE(0), 1002);
  c.s.destroy();

  c = await rawClient(port);
  c.s.write(frame(2, Buffer.alloc(400_000)));
  f = await c.next();
  assert.equal(f.op, 8);
  assert.equal(f.payload.readUInt16BE(0), 1009);
  c.s.destroy();
});

test('client WebSocket nativ din Node: echo de 200 KB', async (t) => {
  const { server, port } = await startEcho({ maxPayload: 1 << 20 });
  t.after(() => server.close());
  const got = await new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/`, ['binary']);
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => ws.send(new Uint8Array(200_000).fill(5));
    ws.onmessage = (e) => { resolve(e.data.byteLength); ws.close(); };
    ws.onerror = () => reject(new Error('ws'));
  });
  assert.equal(got, 200_000);
});
