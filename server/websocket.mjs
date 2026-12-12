// Server WebSocket propriu, clean-room, după RFC 6455 (fără pachete externe).
// Acoperă: handshake, cadre mascate de client, fragmentare, ping/pong, închidere, limite de dimensiune.
// Licență: Apache-2.0
import { createHash } from 'node:crypto';
import { EventEmitter } from 'node:events';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const OP = { CONT: 0x0, TEXT: 0x1, BIN: 0x2, CLOSE: 0x8, PING: 0x9, PONG: 0xa };

export const acceptKey = (key) => createHash('sha1').update(key + GUID).digest('base64');

function refuse(socket, status, text) {
  socket.write(`HTTP/1.1 ${status} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  socket.destroy();
  return null;
}

/**
 * Încheie handshake-ul pe un eveniment `upgrade` al serverului HTTP.
 * Returnează un WebSocketConn sau null (cererea a fost respinsă și socketul închis).
 */
export function acceptWebSocket(req, socket, head, { protocols = [], maxPayload = 1 << 20 } = {}) {
  const key = req.headers['sec-websocket-key'];
  const okUpgrade = /(^|,)\s*upgrade\s*(,|$)/i.test(req.headers.connection || '')
    && (req.headers.upgrade || '').toLowerCase() === 'websocket';
  if (req.method !== 'GET' || !okUpgrade || !key || Buffer.from(key, 'base64').length !== 16) return refuse(socket, 400, 'Bad Request');
  if (req.headers['sec-websocket-version'] !== '13') return refuse(socket, 426, 'Upgrade Required');

  const offered = String(req.headers['sec-websocket-protocol'] || '').split(',').map((s) => s.trim()).filter(Boolean);
  const proto = protocols.find((p) => offered.includes(p));
  socket.write([
    'HTTP/1.1 101 Switching Protocols', 'Upgrade: websocket', 'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${acceptKey(key)}`, ...(proto ? [`Sec-WebSocket-Protocol: ${proto}`] : []), '', '',
  ].join('\r\n'));
  return new WebSocketConn(socket, head, maxPayload);
}

export class WebSocketConn extends EventEmitter {
  readyState = 1; // 1 deschis, 2 se închide, 3 închis
  #buf = Buffer.alloc(0);
  #frags = [];
  #fragBytes = 0;
  #fragOp = 0;
  #closeTimer = null;

  constructor(socket, head, maxPayload) {
    super();
    this.socket = socket;
    this.maxPayload = maxPayload;
    socket.setNoDelay(true);
    socket.on('data', (c) => this.#feed(c));
    socket.on('drain', () => this.emit('drain'));
    socket.on('error', () => socket.destroy());
    socket.on('close', () => {
      clearTimeout(this.#closeTimer);
      if (this.readyState !== 3) { this.readyState = 3; this.emit('close'); }
    });
    if (head?.length) this.#feed(head);
  }

  get bufferedAmount() { return this.socket.writableLength; }

  /** Trimite un mesaj. Returnează false dacă tamponul socketului e plin (așteaptă 'drain'). */
  send(data, { binary = true } = {}) {
    if (this.readyState !== 1) return false;
    return this.#frame(binary ? OP.BIN : OP.TEXT, Buffer.isBuffer(data) ? data : Buffer.from(data));
  }

  ping(payload = Buffer.alloc(0)) { if (this.readyState === 1) this.#frame(OP.PING, payload); }

  close(code = 1000, reason = '') {
    if (this.readyState !== 1) return;
    this.readyState = 2;
    const r = Buffer.from(reason);
    const body = Buffer.alloc(2 + r.length);
    body.writeUInt16BE(code, 0);
    r.copy(body, 2);
    this.#frame(OP.CLOSE, body);
    this.#closeTimer = setTimeout(() => this.socket.destroy(), 3000); // clientul nu a răspuns la închidere
    this.#closeTimer.unref?.();
  }

  terminate() { this.socket.destroy(); }

  #frame(opcode, payload) {
    const n = payload.length;
    let head;
    if (n < 126) head = Buffer.from([0x80 | opcode, n]);
    else if (n < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | opcode; head[1] = 126; head.writeUInt16BE(n, 2); }
    else { head = Buffer.alloc(10); head[0] = 0x80 | opcode; head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
    return this.socket.write(Buffer.concat([head, payload]));
  }

  #fail(code, reason) {
    this.close(code, reason);
    this.#buf = Buffer.alloc(0);
    this.socket.end();
  }

  #feed(chunk) {
    this.#buf = this.#buf.length ? Buffer.concat([this.#buf, chunk]) : chunk;
    for (;;) {
      const b = this.#buf;
      if (b.length < 2 || this.readyState === 3) return;
      const fin = (b[0] & 0x80) !== 0;
      const rsv = b[0] & 0x70;
      const op = b[0] & 0x0f;
      const masked = (b[1] & 0x80) !== 0;
      let len = b[1] & 0x7f;
      let off = 2;
      if (rsv) return this.#fail(1002, 'RSV');
      if (!masked) return this.#fail(1002, 'frame nemascat');
      if (len === 126) {
        if (b.length < 4) return;
        len = b.readUInt16BE(2); off = 4;
      } else if (len === 127) {
        if (b.length < 10) return;
        const big = b.readBigUInt64BE(2);
        if (big > BigInt(this.maxPayload)) return this.#fail(1009, 'prea mare');
        len = Number(big); off = 10;
      }
      const isControl = op >= 8;
      if (isControl && (!fin || len > 125)) return this.#fail(1002, 'control invalid');
      if (len > this.maxPayload) return this.#fail(1009, 'prea mare');
      if (b.length < off + 4 + len) return;

      const mask = b.subarray(off, off + 4);
      const payload = Buffer.allocUnsafe(len);
      const src = b.subarray(off + 4, off + 4 + len);
      for (let i = 0; i < len; i++) payload[i] = src[i] ^ mask[i & 3];
      this.#buf = b.subarray(off + 4 + len);

      if (isControl) {
        if (op === OP.PING) this.#frame(OP.PONG, payload);
        else if (op === OP.PONG) this.emit('pong', payload);
        else if (op === OP.CLOSE) {
          if (this.readyState === 1) { this.readyState = 2; this.#frame(OP.CLOSE, payload.subarray(0, 2)); }
          this.socket.end();
          return;
        } else return this.#fail(1002, 'opcode necunoscut');
        continue;
      }
      // cadre de date
      if (op === OP.CONT) {
        if (!this.#frags.length) return this.#fail(1002, 'continuare fără început');
      } else if (op === OP.TEXT || op === OP.BIN) {
        if (this.#frags.length) return this.#fail(1002, 'mesaj nou în timpul fragmentării');
        this.#fragOp = op;
      } else return this.#fail(1002, 'opcode necunoscut');
      this.#frags.push(payload);
      this.#fragBytes += len;
      if (this.#fragBytes > this.maxPayload) return this.#fail(1009, 'prea mare');
      if (fin) {
        const msg = this.#frags.length === 1 ? this.#frags[0] : Buffer.concat(this.#frags);
        const isBinary = this.#fragOp === OP.BIN;
        this.#frags = []; this.#fragBytes = 0;
        this.emit('message', msg, isBinary);
      }
    }
  }
}
