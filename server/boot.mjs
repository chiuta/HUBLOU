// Boot direct (-kernel/-initrd/-append): citește nucleul și initramfs-ul din ISO cu cititorul propriu și le pune în cache.
// Soluția curată pentru live-uri care cer configurare în consolă când meniul GRUB nu a trecut lang/tz/keytable.
// Licență: Apache-2.0
import { createReadStream, createWriteStream, existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import os from 'node:os';
import path from 'node:path';
import { openIso, fileReader, httpReader } from '../shared/iso9660.mjs';

const memo = new Map(); // cheie sursă → { at, value }
const inflight = new Map();
const TTL = 3600_000;

const srcKey = (iso) => (iso.kind === 'file' ? `f:${iso.path}:${iso.size}:${statSync(iso.path).mtimeMs}` : `u:${iso.url}:${iso.size}`);
const makeReader = (iso) => (iso.kind === 'file' ? fileReader(iso.path) : Promise.resolve(httpReader(iso.url)));

/** Pozițiile în ISO ale nucleului și initrd + linia de comandă. Întoarce null dacă distribuția nu are `boot` în catalog. */
export async function resolveBoot(distro, iso) {
  const b = distro.boot;
  if (!b) return null;
  const key = `${distro.id}|${srcKey(iso)}`;
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;
  const reader = await makeReader(iso);
  try {
    const fs = await openIso(reader);
    const kernel = await fs.find(b.kernel);
    const initrd = await fs.find(b.initrd);
    if (!kernel || !initrd) throw Object.assign(new Error('nucleul sau initrd nu au fost găsite în ISO'), { code: 'BOOT_FILES_MISSING' });
    const append = String(b.append || '').replaceAll('{label}', fs.label);
    const value = { label: fs.label, kernel, initrd, append };
    memo.set(key, { at: Date.now(), value });
    return value;
  } finally { await reader.close(); }
}

async function copyRange(iso, { offset, size }, dest) {
  const tmp = `${dest}.part${process.pid}`;
  if (iso.kind === 'file') {
    await pipeline(createReadStream(iso.path, { start: offset, end: offset + size - 1 }), createWriteStream(tmp));
  } else {
    const r = await fetch(iso.url, { headers: { range: `bytes=${offset}-${offset + size - 1}` } });
    if (r.status !== 206) throw new Error(`HTTP ${r.status} la extragerea din ISO`);
    await pipeline(Readable.fromWeb(r.body), createWriteStream(tmp));
  }
  if (statSync(tmp).size !== size) throw new Error('extragere incompletă');
  renameSync(tmp, dest);
}

/**
 * Extrage (o singură dată, cu cache) nucleul și initrd. Întoarce { kernel, initrd, append } cu căi locale.
 * Cache: BOOT_CACHE sau <tmp>/hublou-boot-cache; cheia depinde de ISO (cale/mărime/dată sau URL) și de poziții.
 */
export async function prepareBoot(distro, iso, cacheRoot = process.env.BOOT_CACHE || path.join(os.tmpdir(), 'hublou-boot-cache')) {
  const info = await resolveBoot(distro, iso);
  if (!info) return null;
  const h = createHash('sha256').update(`${srcKey(iso)}|${info.kernel.offset}|${info.initrd.offset}`).digest('hex').slice(0, 20);
  const dir = path.join(cacheRoot, `${distro.id}-${h}`);
  const kernel = path.join(dir, 'kernel');
  const initrd = path.join(dir, 'initrd');
  if (!(existsSync(kernel) && existsSync(initrd))) {
    let job = inflight.get(dir);
    if (!job) {
      mkdirSync(dir, { recursive: true, mode: 0o700 });
      job = (async () => {
        await copyRange(iso, info.kernel, kernel);
        await copyRange(iso, info.initrd, initrd);
      })().finally(() => inflight.delete(dir));
      inflight.set(dir, job);
    }
    await job;
  }
  return { kernel, initrd, append: info.append };
}
