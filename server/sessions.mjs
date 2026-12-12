// Sesiuni QEMU pe server: o mașină efemeră per vizitator, expusă prin socket unix VNC. Licență: Apache-2.0
import { spawn, execFile } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import path from 'node:path';
import { buildArgs } from '../shared/qemu.mjs';
import { prepareBoot } from './boot.mjs';

const execFileP = promisify(execFile);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class SessionError extends Error {
  constructor(code, message, status = 500, extra = {}) {
    super(message);
    this.code = code;
    this.status = status;
    this.extra = extra;
  }
}

export class Sessions {
  /**
   * o: { qemu, qemuImg, tmpRoot, maxSessions, ttlMs, graceMs, maxRamMB, maxCpus,
   *      scratchGB, sandbox, perIpActive, perIpPerHour }
   */
  constructor(o) {
    this.o = o;
    this.map = new Map();
    this.hits = new Map(); // ip -> [timestamps]
  }

  get size() { return this.map.size; }
  get(id) { return this.map.get(id); }

  #rateLimit(ip) {
    const now = Date.now();
    const arr = (this.hits.get(ip) || []).filter((t) => now - t < 3600_000);
    if (arr.length >= this.o.perIpPerHour) {
      throw new SessionError('rate-limited', 'Prea multe sesiuni de la această adresă', 429,
        { retryAfter: Math.ceil((3600_000 - (now - arr[0])) / 1000) });
    }
    const active = [...this.map.values()].filter((s) => s.ip === ip).length;
    if (active >= this.o.perIpActive) {
      throw new SessionError('already-active', 'Ai deja o sesiune activă', 429);
    }
    arr.push(now);
    this.hits.set(ip, arr);
  }

  async create({ distro, iso, ramMB, ip }) {
    if (this.map.size >= this.o.maxSessions) {
      throw new SessionError('busy', 'Serverul este ocupat', 503, { retryAfter: 120 });
    }
    this.#rateLimit(ip);

    const id = randomBytes(18).toString('base64url');
    const dir = mkdtempSync(path.join(this.o.tmpRoot, 'hublou-')); // 0700
    const sock = path.join(dir, 'vnc.sock');
    const ram = Math.min(Math.max(Number(ramMB) || distro.ramMB || 1024, 128), this.o.maxRamMB);
    const cpus = Math.min(distro.cpus || 2, this.o.maxCpus);

    let scratch = null;
    try {
      if (this.o.qemuImg && this.o.scratchGB > 0) {
        scratch = path.join(dir, 'scratch.qcow2');
        await execFileP(this.o.qemuImg, ['create', '-f', 'qcow2', scratch, `${this.o.scratchGB}G`]);
      }
      let boot = null;
      try { boot = await prepareBoot(distro, iso); } catch (e) { console.warn(`boot direct indisponibil pentru ${distro.id}: ${e.message}`); }
      const args = buildArgs({
        name: `hublou-${id.slice(0, 6)}`,
        iso: iso.kind === 'file' ? { kind: 'file', path: iso.path } : { kind: 'url', url: iso.url },
        ramMB: ram, cpus, scratch, net: this.o.net || 'restrict', sandbox: this.o.sandbox,
        vnc: { kind: 'unix', path: sock },
        uefi: !!distro.uefi, boot, ...(this.o.accel ? { accel: this.o.accel } : {}),
      });

      const proc = spawn(this.o.qemu, args, { stdio: ['ignore', 'ignore', 'pipe'] });
      let stderr = '';
      proc.stderr.on('data', (d) => { stderr = (stderr + d).slice(-2000); });
      const exited = new Promise((res) => proc.once('exit', (code) => res(code)));

      const session = {
        id, ip, distro: distro.id, ramMB: ram, cpus, dir, sock, proc,
        createdAt: Date.now(), expiresAt: Date.now() + this.o.ttlMs,
        clients: 0, timers: [],
      };
      this.map.set(id, session);
      proc.once('exit', () => this.destroy(id));
      session.timers.push(setTimeout(() => this.destroy(id), this.o.ttlMs));

      // așteaptă socketul VNC sau ieșirea prematură a QEMU
      const deadline = Date.now() + 45_000;
      while (!existsSync(sock)) {
        if (proc.exitCode !== null) throw new SessionError('qemu-failed', `QEMU a ieșit: ${stderr.trim().split('\n').pop() || 'fără mesaj'}`, 500);
        if (Date.now() > deadline) throw new SessionError('qemu-timeout', 'QEMU nu a pornit la timp', 504);
        await Promise.race([sleep(100), exited]);
      }
      // dacă clientul nu se atașează în 60 s, eliberăm resursele
      session.timers.push(setTimeout(() => { if (session.clients === 0) this.destroy(id); }, 60_000));
      return session;
    } catch (e) {
      this.destroy(id);
      rmSync(dir, { recursive: true, force: true });
      throw e;
    }
  }

  attach(id) {
    const s = this.map.get(id);
    if (!s) return null;
    s.clients++;
    clearTimeout(s.graceTimer);
    return s;
  }

  detach(id) {
    const s = this.map.get(id);
    if (!s) return;
    s.clients = Math.max(0, s.clients - 1);
    if (s.clients === 0) {
      clearTimeout(s.graceTimer);
      s.graceTimer = setTimeout(() => this.destroy(id), this.o.graceMs);
    }
  }

  destroy(id) {
    const s = this.map.get(id);
    if (!s) return;
    this.map.delete(id);
    s.timers.forEach(clearTimeout);
    clearTimeout(s.graceTimer);
    if (s.proc.exitCode === null) s.proc.kill('SIGKILL');
    rmSync(s.dir, { recursive: true, force: true });
  }

  destroyAll() { for (const id of [...this.map.keys()]) this.destroy(id); }
}
