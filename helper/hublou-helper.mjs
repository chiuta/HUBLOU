#!/usr/bin/env node
// HUBLOU helper: agent local (127.0.0.1) care pornește QEMU nativ, cu KVM/WHPX/HVF, la cererea unui site aprobat.
// ISO-ul se citește de pe site prin HTTP Range (driverul curl din QEMU); nu se descarcă integral.
// Licență: Apache-2.0
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { spawn, execFile } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { randomBytes, createHash } from 'node:crypto';
import { existsSync, renameSync } from 'node:fs';
import { promisify } from 'node:util';
import * as P from './persist.mjs';
import { buildArgs, findQemu, findQemuImg, accelPlan, accelArgs, pickNativeAudio, cpuFor } from '../shared/qemu.mjs';


// Boot direct: extrage nucleul și initrd din ISO (interval de octeți, prin HTTP Range) cu qemu-img și le ține în cache.
const BOOT_CACHE = process.env.HUBLOU_CACHE || path.join(os.tmpdir(), 'hublou-helper-cache');
async function prepareBoot(qemuImg, isoHref, boot) {
  if (!qemuImg || !boot || !boot.kernel || !boot.initrd) return null;
  const okRange = (r) => r && Number.isSafeInteger(r.offset) && Number.isSafeInteger(r.size) && r.offset >= 0 && r.size > 0 && r.size < 2 ** 31;
  if (!okRange(boot.kernel) || !okRange(boot.initrd)) return null;
  const append = typeof boot.append === 'string' ? boot.append.slice(0, 4096) : '';
  const key = createHash('sha256').update(JSON.stringify([isoHref, boot.kernel, boot.initrd])).digest('hex').slice(0, 20);
  const dir = path.join(BOOT_CACHE, key);
  const out = { kernel: path.join(dir, 'kernel'), initrd: path.join(dir, 'initrd'), append };
  if (existsSync(out.kernel) && existsSync(out.initrd)) return out;
  mkdirSync(dir, { recursive: true });
  for (const [name, r] of [['kernel', boot.kernel], ['initrd', boot.initrd]]) {
    const spec = JSON.stringify({ driver: 'raw', offset: r.offset, size: r.size, file: { driver: iso_driver(isoHref), url: isoHref } });
    const tmp = path.join(dir, `${name}.part`);
    await execFileP(qemuImg, ['convert', '-f', 'raw', '-O', 'raw', `json:${spec}`, tmp], { timeout: 600_000 });
    renameSync(tmp, path.join(dir, name));
  }
  return out;
}
const iso_driver = (href) => (href.startsWith('https:') ? 'https' : 'http');

const VERSION = '0.1.0';
const execFileP = promisify(execFile);

// ---- argumente ----
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : def; };
const multi = (name) => argv.flatMap((a, i) => (a === name ? [argv[i + 1]] : []));
if (argv.includes('--help')) {
  console.log(`hublou-helper ${VERSION}
  --port N            port (implicit 47800)
  --qemu CALE         executabilul qemu-system-x86_64
  --allow-origin URL  aprobă dinainte un site (repetabil), ex. https://demo.example.org
  --max-ram-percent N plafon RAM pentru VM, % din memoria sistemului (implicit 60)`);
  process.exit(0);
}
const PORT = Number(opt('--port', process.env.HUBLOU_PORT || 47800));
const MAX_RAM_PCT = Number(opt('--max-ram-percent', 60));
const qemu = findQemu(opt('--qemu'));
const qemuImg = findQemuImg();
const accelReport = [];
const plan = accelPlan(qemu, accelReport);
let nativeAudio = pickNativeAudio(qemu); // se dezactivează automat dacă pornirea cu el eșuează

// ---- origini aprobate ----
const cfgDir = process.platform === 'win32'
  ? path.join(process.env.APPDATA || os.homedir(), 'hublou')
  : path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'hublou');
const allowFile = path.join(cfgDir, 'allowed.json');
const allowed = new Set(multi('--allow-origin'));
try { for (const o of JSON.parse(readFileSync(allowFile, 'utf8'))) allowed.add(o); } catch { /* prima rulare */ }
const statesRoot = path.join(cfgDir, 'states');
const persist = () => { mkdirSync(cfgDir, { recursive: true }); writeFileSync(allowFile, JSON.stringify([...allowed], null, 2)); };

let promptChain = Promise.resolve();
function askUser(origin) {
  if (!process.stdin.isTTY) return Promise.resolve(false);
  promptChain = promptChain.then(() => new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const timer = setTimeout(() => { rl.close(); resolve(false); }, 60_000);
    rl.question(`\nSite-ul ${origin} vrea să pornească o mașină virtuală pe acest calculator.\nPermiți? [d]a o dată / [m]ereu / [N]u: `, (ans) => {
      clearTimeout(timer); rl.close();
      const a = ans.trim().toLowerCase();
      if (a === 'm') { allowed.add(origin); persist(); resolve(true); } else resolve(a === 'd' || a === 'y');
    });
  }));
  return promptChain;
}
const sessionOk = new Set(); // origini aprobate „o dată”, valabile cât rulează helperul
async function approve(origin) {
  if (allowed.has(origin) || sessionOk.has(origin)) return true;
  const yes = await askUser(origin);
  if (yes) sessionOk.add(origin);
  return yes;
}

// ---- mașini virtuale ----
const vms = new Map();
const freePort = () => new Promise((res, rej) => {
  const s = net.createServer();
  s.once('error', rej);
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); });
});
/** ISO de pe o gazdă publică în https (ex. arhiva oficială a distribuției): refuză nume locale, adrese IP private și IPv6 literal. */
function publicHttps(u) {
  if (u.protocol !== 'https:' || u.username || u.password) return false;
  const h = u.hostname.toLowerCase();
  if (h.startsWith('[') || !h.includes('.') || /\.(local|internal|localhost|lan)$/.test(h)) return false;
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    return !(a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b < 128));
  }
  return true;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitPort(port, proc, ms = 20_000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (proc.exitCode !== null) throw new Error('QEMU a ieșit');
    const ok = await new Promise((r) => { const c = net.connect(port, '127.0.0.1', () => { c.destroy(); r(true); }); c.on('error', () => r(false)); });
    if (ok) return;
    await sleep(150);
  }
  throw new Error('QEMU nu a deschis portul VNC la timp');
}
function killVm(id) {
  const vm = vms.get(id);
  if (!vm) return;
  vms.delete(id);
  if (vm.proc.exitCode === null) {
    vm.proc.kill('SIGTERM');
    setTimeout(() => { if (vm.proc.exitCode === null) vm.proc.kill('SIGKILL'); }, 3000).unref();
  }
  setTimeout(() => rmSync(vm.dir, { recursive: true, force: true }), 3500).unref();
}
setInterval(() => { for (const [id, vm] of vms) if (Date.now() - vm.lastPing > 60_000) killVm(id); }, 10_000).unref();

// ---- HTTP ----
function cors(req, res) {
  const o = req.headers.origin;
  if (o) { res.setHeader('access-control-allow-origin', o); res.setHeader('vary', 'origin'); }
  res.setHeader('access-control-allow-private-network', 'true');
  res.setHeader('access-control-allow-methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('access-control-allow-headers', 'content-type');
  res.setHeader('access-control-max-age', '600');
}
const send = (res, status, obj) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(obj)); };
async function body(req) {
  let n = 0; const ch = [];
  for await (const c of req) { n += c.length; if (n > 8192) throw new Error('prea mare'); ch.push(c); }
  return ch.length ? JSON.parse(Buffer.concat(ch).toString()) : {};
}

const server = http.createServer(async (req, res) => {
  cors(req, res);
  // protecție DNS-rebinding: acceptăm doar Host 127.0.0.1 (adresa folosită de pagină)
  if (!/^127\.0\.0\.1:\d+$/.test(req.headers.host || '')) return send(res, 403, { error: 'bad-host' });
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const url = new URL(req.url, 'http://x');
  const origin = req.headers.origin || '';
  try {
    if (req.method === 'GET' && url.pathname === '/ping') {
      return send(res, 200, {
        name: 'hublou-helper', version: VERSION, capabilities: { persist: !!qemuImg, net: true, boot: !!qemuImg }, qemu: !!qemu, qemuImg: !!qemuImg, accel: plan[0], accelPlan: plan, accelIssues: accelReport, audio: nativeAudio || 'vnc', platform: process.platform,
        cpus: os.cpus().length, memMB: Math.round(os.totalmem() / 1048576), approved: allowed.has(origin) || sessionOk.has(origin),
      });
    }
    if (url.pathname === '/states' || url.pathname.startsWith('/states/')) {
      if (!origin) return send(res, 403, { error: 'no-origin' });
      if (!(allowed.has(origin) || sessionOk.has(origin))) return send(res, 200, { approved: false, state: { exists: false } });
      const distro = url.pathname === '/states' ? url.searchParams.get('distro') : decodeURIComponent(url.pathname.slice(8));
      if (!P.validDistro(distro)) return send(res, 400, { error: 'bad-distro' });
      const dir = P.stateDir(statesRoot, origin, distro);
      if (req.method === 'GET') return send(res, 200, { approved: true, state: await P.inspect(qemuImg, dir, plan[0]) });
      if (req.method === 'DELETE') {
        if ([...vms.values()].some((v) => v.pdir === dir)) return send(res, 409, { error: 'state-in-use' });
        P.removeState(dir);
        return send(res, 200, { ok: true });
      }
    }
    if (req.method === 'POST' && url.pathname === '/vm') {
      if (!qemu) return send(res, 503, { error: 'no-qemu', hint: 'Instalează QEMU (qemu-system-x86_64) sau pornește helperul cu --qemu CALE' });
      if (!origin) return send(res, 403, { error: 'no-origin' });
      if (!(await approve(origin))) return send(res, 403, { error: 'origin-not-approved' });
      const b = await body(req);
      let iso;
      try { iso = new URL(String(b.isoUrl)); } catch { return send(res, 400, { error: 'bad-iso-url' }); }
      if (!/^https?:$/.test(iso.protocol) || (iso.host !== new URL(origin).host && !publicHttps(iso))) return send(res, 400, { error: 'iso-host-mismatch' });
      if (vms.size >= 2) return send(res, 429, { error: 'too-many-vms' });

      const maxRam = Math.floor((os.totalmem() / 1048576) * MAX_RAM_PCT / 100);
      let ramMB = Math.min(Math.max(Number(b.ramMB) || 2048, 128), maxRam, 32768);
      let cpus = Math.min(Math.max(Number(b.cpus) || 2, 1), os.cpus().length);
      const id = randomBytes(9).toString('base64url');
      const dir = mkdtempSync(path.join(os.tmpdir(), 'hublou-'));
      const [vncPort, wsPort] = [await freePort(), await freePort()];
      // VNC folosește doar primele 8 caractere ale parolei, deci generăm exact 8, alfanumerice
      const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
      const password = Array.from(randomBytes(8), (v) => ALPHA[v % ALPHA.length]).join('');
      let scratch = null;
      // persistență: disc qcow2 păstrat în configurația utilizatorului + instantaneu complet al mașinii (savevm)
      const want = b.persist && P.validDistro(b.persist.distro) ? b.persist : null;
      let pdir = null; let loadvm = null; let cpuOverride = null; let pmeta = null;
      if (want) {
        const fail = (st, code) => { rmSync(dir, { recursive: true, force: true }); return send(res, st, { error: code }); };
        if (!qemuImg) return fail(400, 'persist-needs-qemu-img');
        pdir = P.stateDir(statesRoot, origin, want.distro);
        if ([...vms.values()].some((v) => v.pdir === pdir)) return fail(409, 'state-in-use');
        if (want.resume) {
          const st = await P.inspect(qemuImg, pdir, plan[0]);
          if (!st.exists) return fail(404, 'no-state');
          if (!st.compatible) return fail(409, 'state-incompatible');
          pmeta = P.readMeta(pdir);
          if (pmeta.iso !== iso.pathname) return fail(409, 'state-incompatible');
          ramMB = pmeta.ramMB; cpus = pmeta.cpus; cpuOverride = pmeta.cpu; loadvm = P.TAG;
        } else {
          if (!want.discard && (await P.inspect(qemuImg, pdir, plan[0])).exists) return fail(409, 'state-exists');
          P.removeState(pdir);
        }
        mkdirSync(pdir, { recursive: true });
        scratch = path.join(pdir, 'disk.qcow2');
        if (!existsSync(scratch)) await execFileP(qemuImg, ['create', '-f', 'qcow2', scratch, `${Math.min(Number(b.scratchGB) || 16, 128)}G`]);
      } else if (qemuImg && b.scratchGB !== 0) {
        scratch = path.join(dir, 'scratch.qcow2');
        await execFileP(qemuImg, ['create', '-f', 'qcow2', scratch, `${Math.min(Number(b.scratchGB) || 8, 64)}G`]);
      }
      let bootArgs = null;
      try { bootArgs = await prepareBoot(qemuImg, iso.href, b.boot); } catch (e) { console.warn('boot direct indisponibil, pornesc normal:', e.message); }
      const qmpConn = pdir ? (process.platform === 'win32' ? { kind: 'tcp', port: await freePort() } : { kind: 'unix', path: path.join(dir, 'qmp.sock') }) : null;
      const start = async (audioBackend) => {
        const args = buildArgs({
          name: `hublou-${id.slice(0, 5)}`, iso: { kind: 'url', url: iso.href }, ramMB, cpus, scratch, net: b.net === false ? 'none' : 'user', loadvm, ...(cpuOverride ? { cpu: cpuOverride } : {}), qmp: pdir ? qmpConn : null,
          uefi: !!b.uefi, boot: bootArgs, audioBackend, accel: accelArgs(plan), vnc: { kind: 'ws', vncPort: Math.max(vncPort, 5900), wsPort, password },
        });
        const proc = spawn(qemu, args, { stdio: ['ignore', 'ignore', 'pipe'] });
        let err = '';
        proc.stderr.on('data', (d) => { err = (err + d).slice(-2000); });
        const vm = { id, proc, dir, origin, lastPing: Date.now() };
        vms.set(id, vm);
        proc.once('exit', () => { if (vms.get(id) === vm) { vms.delete(id); setTimeout(() => rmSync(dir, { recursive: true, force: true }), 500).unref(); } });
        try { await waitPort(wsPort, proc); return { vm }; } catch (e) {
          vms.delete(id);
          if (proc.exitCode === null) proc.kill('SIGKILL');
          return { error: e, err };
        }
      };
      let audioUsed = nativeAudio;
      const cpuModel = cpuOverride || cpuFor(plan[0]);
      let r = await start(audioUsed);
      if (r.error && audioUsed) {
        console.warn(`sunet nativ (${audioUsed}) indisponibil, folosesc sunetul prin VNC: ${(r.err || '').trim().split('\n').pop()}`);
        nativeAudio = null; audioUsed = null; // nu mai încerca la următoarele mașini
        await sleep(300);
        r = await start(null);
      }
      if (r.error) {
        rmSync(dir, { recursive: true, force: true });
        return send(res, 500, { error: 'qemu-failed', message: r.error.message, stderr: (r.err || '').trim().split('\n').slice(-3).join(' | ') });
      }
      Object.assign(r.vm, pdir ? { pdir, qmp: qmpConn, persistMeta: { distro: want.distro, iso: iso.pathname, ramMB, cpus, cpu: cpuModel, uefi: !!b.uefi, accel: plan[0] } } : {});
      console.log(`[${new Date().toISOString()}] VM ${id} pentru ${origin}: ${ramMB} MB, ${cpus} CPU, accel=${plan[0]}`);
      return send(res, 201, { id, ws: `ws://127.0.0.1:${wsPort}`, password, ramMB, cpus, accel: plan[0], audio: audioUsed || 'vnc', net: b.net !== false, persist: !!pdir, resumed: !!loadvm });
    }
    const m = /^\/vm\/([\w-]+)(\/ping|\/save)?$/.exec(url.pathname);
    if (m) {
      const vm = vms.get(m[1]);
      if (!vm || vm.origin !== origin) return send(res, 404, { error: 'no-vm' });
      if (req.method === 'POST' && m[2] === '/ping') { vm.lastPing = Date.now(); return send(res, 200, { ok: true }); }
      if (req.method === 'POST' && m[2] === '/save') {
        if (!vm.pdir) return send(res, 400, { error: 'not-persistent' });
        try { await P.saveState(vm.qmp); } catch (e) { return send(res, 500, { error: 'save-failed', message: e.message }); }
        const savedAt = new Date().toISOString();
        P.writeMeta(vm.pdir, { ...vm.persistMeta, savedAt });
        return send(res, 200, { ok: true, savedAt });
      }
      if (req.method === 'GET') return send(res, 200, { id: vm.id, running: vm.proc.exitCode === null });
      if (req.method === 'DELETE') { killVm(vm.id); return send(res, 200, { ok: true }); }
    }
    send(res, 404, { error: 'not-found' });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'internal', message: e.message });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`HUBLOU helper ${VERSION} ascultă pe http://127.0.0.1:${PORT}`);
  console.log(`  QEMU: ${qemu || 'NEGĂSIT (instalează qemu-system-x86_64 sau folosește --qemu)'}`);
  console.log(`  Accelerare: ${plan.join(' → ')}${plan[0] === 'tcg' ? '  (fără accelerare hardware: va fi lent)' : ''}`);
  for (const i of accelReport) console.log(`    - ${i.accel}: ${i.reason}`);
  console.log(`  Sunet: ${nativeAudio ? `nativ (${nativeAudio})` : 'prin browser (VNC)'}`);
  console.log(`  Site-uri aprobate: ${[...allowed].join(', ') || '(niciunul; vei fi întrebat la prima cerere)'}`);
});
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Portul ${PORT} e ocupat (rulează deja helperul?)` : e); process.exit(1); });
const bye = () => { for (const id of [...vms.keys()]) killVm(id); setTimeout(() => process.exit(0), 200); };
process.on('SIGINT', bye);
process.on('SIGTERM', bye);
