// Client RFB/VNC (RFC 6143) propriu, clean-room. Înlocuiește noVNC.
// Autentificare: None și VNC (DES). Codificări: Raw, CopyRect, Hextile, Cursor, DesktopSize.
// Nucleul (RFBSession) nu atinge DOM-ul, deci se testează în Node; clasa RFB îl leagă de <canvas>, tastatură și mouse.
// Licență: Apache-2.0
import { vncAuthResponse } from './des.js';

const enc = new TextEncoder();
const dec = new TextDecoder('latin1');
const decUtf8 = new TextDecoder('utf-8');

/** Coadă de octeți cu citire asincronă de n octeți. */
export class Reader {
  #q = [];
  #len = 0;
  #wait = null;
  closed = false;

  push(u8) { this.#q.push(u8); this.#len += u8.length; this.#wake(); }
  close() { this.closed = true; this.#wake(); }
  #wake() {
    if (this.#wait && (this.#len >= this.#wait.n || this.closed)) { const w = this.#wait; this.#wait = null; w.resolve(); }
  }
  async read(n) {
    while (this.#len < n) {
      if (this.closed) throw new Error('conexiune închisă');
      await new Promise((resolve) => { this.#wait = { n, resolve }; });
    }
    const out = new Uint8Array(n);
    let o = 0;
    while (o < n) {
      const c = this.#q[0];
      const k = Math.min(c.length, n - o);
      out.set(c.subarray(0, k), o);
      o += k;
      if (k === c.length) this.#q.shift(); else this.#q[0] = c.subarray(k);
    }
    this.#len -= n;
    return out;
  }
}

const u16 = (b, o) => (b[o] << 8) | b[o + 1];
const u32 = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const s32 = (b, o) => (b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3];

const ENC = { RAW: 0, COPYRECT: 1, HEXTILE: 5, CURSOR: -239, AUDIO: -259, DESKTOPSIZE: -223 };

/**
 * Sesiune RFB independentă de transport și de ecran.
 * surface: { resize(w,h), putRaw(x,y,w,h,bytesRGBX), fill(x,y,w,h,r,g,b), copy(sx,sy,w,h,dx,dy), cursor(w,h,rgba|null,hx,hy) }
 * send(Uint8Array): trimite octeți către server.
 */
export class RFBSession {
  constructor({ reader, send, surface, password = '', onconnect, onbell, onclipboard, onaudio }) {
    Object.assign(this, { reader, surface, password, onconnect, onbell, onclipboard, onaudio });
    this._send = send;
    this.width = 0;
    this.height = 0;
    this.connected = false;
  }

  async run() {
    const r = this.reader;
    const ver = dec.decode(await r.read(12));
    if (!/^RFB 00\d\.\d{3}\n$/.test(ver)) throw new Error('serverul nu vorbește RFB');
    this._send(enc.encode('RFB 003.008\n'));

    const n = (await r.read(1))[0];
    if (n === 0) throw new Error(await this.#readReason());
    const types = [...(await r.read(n))];
    let sec;
    if (this.password && types.includes(2)) sec = 2;
    else if (types.includes(1)) sec = 1;
    else if (types.includes(2)) throw Object.assign(new Error('credentials'), { code: 'credentials' });
    else throw new Error(`tipuri de securitate neacceptate: ${types.join(',')}`);
    this._send(Uint8Array.of(sec));
    if (sec === 2) this._send(vncAuthResponse(await r.read(16), this.password));
    if (u32(await r.read(4), 0) !== 0) throw Object.assign(new Error(await this.#readReason() || 'autentificare respinsă'), { code: 'auth' });

    this._send(Uint8Array.of(1)); // ClientInit: shared
    const init = await r.read(24);
    this.width = u16(init, 0);
    this.height = u16(init, 2);
    const name = dec.decode(await r.read(u32(init, 20)));
    this.surface.resize(this.width, this.height);
    this.#setPixelFormat();
    this.#setEncodings([ENC.HEXTILE, ENC.COPYRECT, ENC.RAW, ENC.CURSOR, ENC.DESKTOPSIZE, ...(this.onaudio ? [ENC.AUDIO] : [])]);
    this.#request(false);
    this.connected = true;
    this.onconnect?.({ width: this.width, height: this.height, name });

    for (;;) {
      const type = (await r.read(1))[0];
      if (type === 0) { await this.#update(); }
      else if (type === 1) { const h = await r.read(5); await r.read(u16(h, 3) * 6); }          // paletă (nefolosită)
      else if (type === 2) this.onbell?.();
      else if (type === 3) { const h = await r.read(7); this.onclipboard?.(dec.decode(await r.read(u32(h, 3)))); }
      else if (type === 255) await this.#qemuMessage();
      else throw new Error(`mesaj server necunoscut: ${type}`);
    }
  }

  /** Extensia QEMU (tip 255): subtipul 1 = audio; operații 0 sfârșit, 1 început, 2 date PCM. */
  async #qemuMessage() {
    const sub = (await this.reader.read(1))[0];
    if (sub !== 1) throw new Error(`extensie QEMU necunoscută: ${sub}`);
    const op = u16(await this.reader.read(2), 0);
    if (op === 2) {
      const len = u32(await this.reader.read(4), 0);
      if (len > 1 << 20) throw new Error('bloc audio prea mare');
      const pcm = await this.reader.read(len);
      this.onaudio?.(pcm);
    }
  }

  /** Cere sunet PCM S16 stereo (QEMU trebuie pornit cu audiodev pentru VNC). */
  audio(enable, { channels = 2, freq = 44100 } = {}) {
    if (enable) {
      const f = new Uint8Array(10);
      f[0] = 255; f[1] = 1; f[3] = 2; f[4] = 3; f[5] = channels; // set format: S16
      new DataView(f.buffer).setUint32(6, freq);
      this._send(f);
    }
    this._send(Uint8Array.of(255, 1, 0, enable ? 0 : 1)); // enable / disable
  }

  async #readReason() {
    const len = u32(await this.reader.read(4), 0);
    return len < 4096 ? decUtf8.decode(await this.reader.read(len)) : '';
  }

  // ---- mesaje client ----
  #setPixelFormat() {
    const m = new Uint8Array(20);
    m[0] = 0;
    m[4] = 32; m[5] = 24; m[6] = 0; m[7] = 1;      // bpp, depth, little-endian, true-colour
    m[8] = 0; m[9] = 255; m[10] = 0; m[11] = 255; m[12] = 0; m[13] = 255;
    m[14] = 0; m[15] = 8; m[16] = 16;               // shift R=0, G=8, B=16: octeții sosesc ca R,G,B,pad
    this._send(m);
  }
  #setEncodings(list) {
    const m = new Uint8Array(4 + list.length * 4);
    m[0] = 2;
    m[2] = list.length >> 8; m[3] = list.length & 255;
    const dv = new DataView(m.buffer);
    list.forEach((e, i) => dv.setInt32(4 + i * 4, e));
    this._send(m);
  }
  #request(incremental) {
    const m = new Uint8Array(10);
    const dv = new DataView(m.buffer);
    m[0] = 3; m[1] = incremental ? 1 : 0;
    dv.setUint16(6, this.width); dv.setUint16(8, this.height);
    this._send(m);
  }
  key(keysym, down) {
    const m = new Uint8Array(8);
    m[0] = 4; m[1] = down ? 1 : 0;
    new DataView(m.buffer).setUint32(4, keysym);
    this._send(m);
  }
  pointer(x, y, mask) {
    const m = new Uint8Array(6);
    m[0] = 5; m[1] = mask;
    new DataView(m.buffer).setUint16(2, x); new DataView(m.buffer).setUint16(4, y);
    this._send(m);
  }
  /** Tastează text (aranjament US): caracterele cu Shift primesc Shift explicit; \n devine Enter, \t Tab. */
  async typeText(text, delay = 6) {
    const SHIFT = 0xffe1;
    for (const ch of [...text].slice(0, 4000)) {
      const cp = ch.codePointAt(0);
      const ks = ch === '\n' ? 0xff0d : ch === '\t' ? 0xff09 : cp < 0x100 ? cp : 0x01000000 + cp;
      const shift = /[A-Z~!@#$%^&*()_+{}|:"<>?]/.test(ch);
      if (shift) this.key(SHIFT, true);
      this.key(ks, true); this.key(ks, false);
      if (shift) this.key(SHIFT, false);
      if (delay) await new Promise((ok) => setTimeout(ok, delay));
    }
  }
  clipboard(text) {
    const bytes = Uint8Array.from(text, (c) => (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63)); // doar Latin-1
    const m = new Uint8Array(8 + bytes.length);
    m[0] = 6;
    new DataView(m.buffer).setUint32(4, bytes.length);
    m.set(bytes, 8);
    this._send(m);
  }
  ctrlAltDel() {
    const ks = [0xffe3, 0xffe9, 0xffff];
    ks.forEach((k) => this.key(k, true));
    [...ks].reverse().forEach((k) => this.key(k, false));
  }

  // ---- actualizări ecran ----
  async #update() {
    const r = this.reader;
    const head = await r.read(3);
    const count = u16(head, 1);
    let resized = false;
    for (let i = 0; i < count; i++) {
      const h = await r.read(12);
      const x = u16(h, 0), y = u16(h, 2), w = u16(h, 4), hh = u16(h, 6), e = s32(h, 8);
      if (e === ENC.RAW) this.surface.putRaw(x, y, w, hh, await r.read(w * hh * 4));
      else if (e === ENC.COPYRECT) { const s = await r.read(4); this.surface.copy(u16(s, 0), u16(s, 2), w, hh, x, y); }
      else if (e === ENC.HEXTILE) await this.#hextile(x, y, w, hh);
      else if (e === ENC.CURSOR) await this.#cursor(x, y, w, hh);
      else if (e === ENC.DESKTOPSIZE) { this.width = w; this.height = hh; this.surface.resize(w, hh); resized = true; }
      else if (e === ENC.AUDIO) { /* confirmare QEMU: fără date */ }
      else throw new Error(`codificare necunoscută: ${e}`);
    }
    this.#request(!resized);
  }

  async #hextile(x, y, w, h) {
    const r = this.reader;
    let bg = [0, 0, 0];
    let fg = [255, 255, 255];
    for (let ty = y; ty < y + h; ty += 16) {
      const th = Math.min(16, y + h - ty);
      for (let tx = x; tx < x + w; tx += 16) {
        const tw = Math.min(16, x + w - tx);
        const sub = (await r.read(1))[0];
        if (sub & 1) { this.surface.putRaw(tx, ty, tw, th, await r.read(tw * th * 4)); continue; }
        if (sub & 2) { const p = await r.read(4); bg = [p[0], p[1], p[2]]; }
        if (sub & 4) { const p = await r.read(4); fg = [p[0], p[1], p[2]]; }
        this.surface.fill(tx, ty, tw, th, bg[0], bg[1], bg[2]);
        if (sub & 8) {
          const coloured = (sub & 16) !== 0;
          const cnt = (await r.read(1))[0];
          const size = coloured ? 6 : 2;
          const data = await r.read(cnt * size);
          for (let i = 0; i < cnt; i++) {
            const o = i * size;
            const c = coloured ? [data[o], data[o + 1], data[o + 2]] : fg;
            const xy = data[o + size - 2], wh = data[o + size - 1];
            this.surface.fill(tx + (xy >> 4), ty + (xy & 15), (wh >> 4) + 1, (wh & 15) + 1, c[0], c[1], c[2]);
          }
        }
      }
    }
  }

  async #cursor(hx, hy, w, h) {
    const r = this.reader;
    if (!w || !h) { this.surface.cursor(0, 0, null, 0, 0); return; }
    const px = await r.read(w * h * 4);
    const stride = (w + 7) >> 3;
    const mask = await r.read(stride * h);
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const k = (j * w + i) * 4;
        rgba[k] = px[k]; rgba[k + 1] = px[k + 1]; rgba[k + 2] = px[k + 2];
        rgba[k + 3] = (mask[j * stride + (i >> 3)] >> (7 - (i & 7))) & 1 ? 255 : 0;
      }
    }
    this.surface.cursor(w, h, rgba, hx, hy);
  }
}

// ---------------- tastatură ----------------
const MOD = { ShiftLeft: 0xffe1, ShiftRight: 0xffe2, ControlLeft: 0xffe3, ControlRight: 0xffe4, AltLeft: 0xffe9, AltRight: 0xffea, MetaLeft: 0xffeb, MetaRight: 0xffec };
const NAMED = {
  Backspace: 0xff08, Tab: 0xff09, Enter: 0xff0d, Escape: 0xff1b, Delete: 0xffff, Home: 0xff50, ArrowLeft: 0xff51, ArrowUp: 0xff52,
  ArrowRight: 0xff53, ArrowDown: 0xff54, PageUp: 0xff55, PageDown: 0xff56, End: 0xff57, Insert: 0xff63, ContextMenu: 0xff67,
  Pause: 0xff13, PrintScreen: 0xff61, ScrollLock: 0xff14, NumLock: 0xff7f, CapsLock: 0xffe5, AltGraph: 0xfe03,
};

/** Cod de tastă X11 (keysym) pentru un eveniment de tastatură, sau null dacă nu are corespondent. */
export function keysymFor(e) {
  if (MOD[e.code]) return MOD[e.code];
  if (NAMED[e.key]) return NAMED[e.key];
  const f = /^F(\d{1,2})$/.exec(e.key);
  if (f && +f[1] >= 1 && +f[1] <= 24) return 0xffbe + (+f[1] - 1);
  if (e.key && [...e.key].length === 1) {
    const cp = e.key.codePointAt(0);
    return cp < 0x100 ? cp : 0x01000000 + cp;
  }
  return null;
}

// ---------------- legătura cu pagina ----------------
export class RFB {
  /**
   * container: element DOM; url: ws(s)://...; opts: { password, onstate(state, info), onbell, onclipboard }
   * Stări: 'connected', 'disconnected' (info.clean, info.reason).
   */
  constructor(container, url, opts = {}) {
    this.opts = opts;
    this.canvas = document.createElement('canvas');
    Object.assign(this.canvas.style, { width: '100%', height: '100%', objectFit: 'contain', background: '#000', outline: 'none', touchAction: 'none' });
    this.canvas.tabIndex = 0;
    container.append(this.canvas);
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.pressed = new Map(); // code -> keysym
    this.userClosed = false;

    const reader = new Reader();
    this.ws = new WebSocket(url, ['binary']);
    this.ws.binaryType = 'arraybuffer';
    this.session = new RFBSession({
      reader, password: opts.password || '', surface: this.#surface(),
      send: (b) => { if (this.ws.readyState === 1) this.ws.send(b); },
      onconnect: () => { this.#bindInput(); opts.onstate?.('connected'); },
      onbell: opts.onbell, onclipboard: opts.onclipboard,
      onaudio: (pcm) => this.#playPcm(pcm),
    });
    this.ws.onmessage = (ev) => reader.push(new Uint8Array(ev.data));
    this.ws.onclose = (ev) => { reader.close(); this.#end(this.userClosed || (this.session.connected && ev.wasClean), this.lastError?.message); };
    this.ws.onerror = () => {};
    this.session.run().catch((err) => { this.lastError = err; if (this.ws.readyState <= 1) this.ws.close(); });
  }

  #end(clean, reason) {
    if (this.ended) return;
    this.ended = true;
    this.#unbindInput?.();
    this.opts.onstate?.('disconnected', { clean: !!clean, reason });
  }

  #surface() {
    const self = this;
    return {
      resize(w, h) { self.canvas.width = w; self.canvas.height = h; self.ctx.fillStyle = '#000'; self.ctx.fillRect(0, 0, w, h); self.opts.onresize?.(w, h); },
      putRaw(x, y, w, h, bytes) {
        const img = new ImageData(w, h);
        const d = img.data;
        for (let i = 0, n = w * h; i < n; i++) { d[i * 4] = bytes[i * 4]; d[i * 4 + 1] = bytes[i * 4 + 1]; d[i * 4 + 2] = bytes[i * 4 + 2]; d[i * 4 + 3] = 255; }
        self.ctx.putImageData(img, x, y);
      },
      fill(x, y, w, h, r, g, b) { self.ctx.fillStyle = `rgb(${r},${g},${b})`; self.ctx.fillRect(x, y, w, h); },
      copy(sx, sy, w, h, dx, dy) { self.ctx.drawImage(self.canvas, sx, sy, w, h, dx, dy, w, h); },
      cursor(w, h, rgba, hx, hy) {
        if (!rgba) { self.canvas.style.cursor = 'none'; return; }
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').putImageData(new ImageData(rgba, w, h), 0, 0);
        self.canvas.style.cursor = w <= 128 && h <= 128 ? `url(${c.toDataURL()}) ${hx} ${hy}, default` : 'default';
      },
    };
  }

  #unbindInput = null;
  #bindInput() {
    const cv = this.canvas;
    const send = this.session;
    const on = (t, f, o) => { cv.addEventListener(t, f, o); return () => cv.removeEventListener(t, f, o); };
    const releaseAll = () => { for (const [, ks] of this.pressed) send.key(ks, false); this.pressed.clear(); };
    const pos = (ev) => {
      const r = cv.getBoundingClientRect();
      const s = Math.min(r.width / cv.width, r.height / cv.height) || 1;
      const ox = (r.width - cv.width * s) / 2, oy = (r.height - cv.height * s) / 2;
      const cl = (v, m) => Math.max(0, Math.min(m - 1, Math.round(v)));
      return [cl((ev.clientX - r.left - ox) / s, cv.width), cl((ev.clientY - r.top - oy) / s, cv.height)];
    };
    const maskOf = (b) => (b & 1) | ((b & 4) ? 2 : 0) | ((b & 2) ? 4 : 0);
    const offs = [
      on('keydown', (e) => {
        const ks = keysymFor(e);
        if (ks == null) return;
        e.preventDefault(); e.stopPropagation();
        this.pressed.set(e.code, ks);
        send.key(ks, true);
      }),
      on('keyup', (e) => {
        const ks = this.pressed.get(e.code);
        if (ks == null) return;
        e.preventDefault(); e.stopPropagation();
        this.pressed.delete(e.code);
        send.key(ks, false);
      }),
      on('blur', releaseAll),
      on('contextmenu', (e) => e.preventDefault()),
      on('pointerdown', (e) => { cv.focus(); cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); send.pointer(x, y, maskOf(e.buttons)); e.preventDefault(); }),
      on('pointermove', (e) => { const [x, y] = pos(e); send.pointer(x, y, maskOf(e.buttons)); }),
      on('pointerup', (e) => { const [x, y] = pos(e); send.pointer(x, y, maskOf(e.buttons)); }),
      on('pointercancel', (e) => { const [x, y] = pos(e); send.pointer(x, y, 0); }),
      on('wheel', (e) => {
        e.preventDefault();
        const [x, y] = pos(e);
        const m = maskOf(e.buttons);
        const wheel = e.deltaY < 0 ? 8 : e.deltaY > 0 ? 16 : e.deltaX < 0 ? 32 : 64;
        send.pointer(x, y, m | wheel); send.pointer(x, y, m);
      }, { passive: false }),
    ];
    this.#unbindInput = () => { releaseAll(); offs.forEach((f) => f()); };
  }

  focus() { this.canvas.focus(); }
  /** Pornește/oprește sunetul (apelat dintr-un gest al utilizatorului, cerință a browserului). */
  setSound(on) {
    this.sound = on;
    if (on && !this.actx) { this.actx = new AudioContext({ sampleRate: 44100 }); this.nextAt = 0; }
    if (on) this.actx.resume();
    this.session.audio(on);
  }
  #playPcm(pcm) {
    if (!this.sound || !this.actx) return;
    const n = pcm.length >> 2; // 2 canale × 16 biți
    if (!n) return;
    const buf = this.actx.createBuffer(2, n, 44100);
    const dv = new DataView(pcm.buffer, pcm.byteOffset, n * 4);
    const L = buf.getChannelData(0), R = buf.getChannelData(1);
    for (let i = 0; i < n; i++) { L[i] = dv.getInt16(i * 4, true) / 32768; R[i] = dv.getInt16(i * 4 + 2, true) / 32768; }
    const src = this.actx.createBufferSource();
    src.buffer = buf; src.connect(this.actx.destination);
    const now = this.actx.currentTime;
    if (this.nextAt < now + 0.02) this.nextAt = now + 0.08; // mic tampon contra întreruperilor
    if (this.nextAt > now + 0.6) return; // întârziere prea mare (tab în fundal): sar peste bloc ca sunetul să rămână sincron
    src.start(this.nextAt); this.nextAt += buf.duration;
  }
  sendCtrlAltDel() { this.session.ctrlAltDel(); }
  typeText(text, delay) { return this.session.typeText(text, delay); }
  sendClipboard(text) { this.session.clipboard(text); }
  screenshot() { return this.canvas.toDataURL('image/png'); }
  disconnect() { this.userClosed = true; try { this.actx?.close(); } catch { /* deja închis */ } if (this.ws.readyState <= 1) this.ws.close(1000); }
}
