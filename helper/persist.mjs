// Persistența stărilor mașinilor în ajutorul local: disc qcow2 + instantaneu complet (RAM, dispozitive, disc) prin QMP `savevm`.
// Starea se poate detecta după repornirea calculatorului (`qemu-img snapshot -l`) și reluarea ei este opțională. Licență: Apache-2.0
import net from 'node:net';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync, statSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);
export const TAG = 'hublou';

/** Directorul stării: cheia depinde de site (gazdă) și de distribuție, ca alte site-uri să nu vadă stările. */
export function stateDir(root, origin, distro) {
  const key = createHash('sha256').update(`${new URL(origin).host}|${distro}`).digest('hex').slice(0, 20);
  return path.join(root, key);
}

export const validDistro = (d) => typeof d === 'string' && /^[a-z0-9][a-z0-9._-]{0,62}$/i.test(d);

export function readMeta(dir) {
  try { return JSON.parse(readFileSync(path.join(dir, 'meta.json'), 'utf8')); } catch { return null; }
}
export function writeMeta(dir, meta) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2));
}

/** Instantaneele din discul qcow2 (sursa de adevăr; meta.json poate rămâne în urmă dacă procesul a fost oprit). */
export async function listSnapshots(qemuImg, disk) {
  if (!qemuImg || !existsSync(disk)) return [];
  try {
    const { stdout } = await execFileP(qemuImg, ['snapshot', '-l', '-U', disk], { timeout: 15000 });
    return stdout.split('\n').slice(2).map((l) => l.trim().split(/\s+/)[1]).filter(Boolean);
  } catch { return []; }
}

/** Starea salvată a unei distribuții: { exists, compatible, savedAt, sizeMB, ramMB, cpus } */
export async function inspect(qemuImg, dir, planFirst) {
  const disk = path.join(dir, 'disk.qcow2');
  const meta = readMeta(dir);
  if (!meta || !existsSync(disk)) return { exists: false };
  const has = (await listSnapshots(qemuImg, disk)).includes(TAG);
  if (!has) return { exists: false, diskOnly: true };
  const needsHw = meta.cpu === 'host' && !['kvm', 'hvf'].includes(planFirst);
  return {
    exists: true, compatible: !needsHw, reason: needsHw ? 'cpu-host-needs-hardware-accel' : null,
    savedAt: meta.savedAt, ramMB: meta.ramMB, cpus: meta.cpus, sizeMB: Math.round(statSync(disk).size / 1048576),
  };
}

export function removeState(dir) { rmSync(dir, { recursive: true, force: true }); }

/** Execută o comandă HMP prin QMP (`human-monitor-command`) și întoarce textul răspunsului. */
export function qmpHuman(conn, command, timeoutMs = 600_000) {
  return new Promise((resolve, reject) => {
    const sock = conn.kind === 'unix' ? net.connect(conn.path) : net.connect(conn.port, '127.0.0.1');
    let buf = '';
    let stage = 0;
    const timer = setTimeout(() => { sock.destroy(); reject(new Error('QMP: timp expirat')); }, timeoutMs);
    const fail = (e) => { clearTimeout(timer); sock.destroy(); reject(e); };
    sock.on('error', fail);
    sock.on('close', () => { clearTimeout(timer); if (stage < 3) reject(new Error('QMP: conexiune închisă')); });
    sock.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i); buf = buf.slice(i + 1);
        let m; try { m = JSON.parse(line); } catch { continue; }
        if (m.QMP && stage === 0) { stage = 1; sock.write('{"execute":"qmp_capabilities"}\n'); }
        else if (m.return !== undefined && stage === 1) {
          stage = 2;
          sock.write(`${JSON.stringify({ execute: 'human-monitor-command', arguments: { 'command-line': command } })}\n`);
        } else if (m.return !== undefined && stage === 2) { stage = 3; clearTimeout(timer); sock.end(); resolve(String(m.return).trim()); }
        else if (m.error) return fail(new Error(m.error.desc || 'eroare QMP'));
      }
    });
  });
}

export async function saveState(conn) {
  const out = await qmpHuman(conn, `savevm ${TAG}`);
  if (/error|cannot|failed|not support/i.test(out)) throw new Error(out || 'savevm a eșuat');
  return out;
}
