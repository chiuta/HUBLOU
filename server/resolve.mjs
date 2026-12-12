// Catalog și rezolvarea imaginilor ISO (fișier local, URL fix sau URL găsit dintr-un index). Licență: Apache-2.0
import { readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';

export function loadCatalog(file) {
  const cat = JSON.parse(readFileSync(file, 'utf8'));
  if (!Array.isArray(cat.distros)) throw new Error('catalog invalid: lipsește "distros"');
  const ids = new Set();
  for (const d of cat.distros) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(d.id)) throw new Error(`id invalid: ${d.id}`);
    if (ids.has(d.id)) throw new Error(`id duplicat: ${d.id}`);
    ids.add(d.id);
    if (!d.iso || (!d.iso.file && !d.iso.url && !d.iso.resolve)) throw new Error(`${d.id}: lipsește sursa ISO`);
  }
  return cat;
}

/** Calea rămâne mereu în interiorul directorului de ISO-uri. */
export function safeJoin(root, rel) {
  const full = path.resolve(root, rel);
  if (full !== root && !full.startsWith(root + path.sep)) throw new Error('cale în afara directorului');
  return full;
}

const cache = new Map(); // id -> { at, value }
const TTL = 60 * 60 * 1000;
const FETCH_TIMEOUT = 20_000;

async function headSize(url) {
  const opt = { redirect: 'follow', signal: AbortSignal.timeout(FETCH_TIMEOUT) };
  let res = await fetch(url, { ...opt, method: 'HEAD' });
  let len = Number(res.headers.get('content-length'));
  if (!res.ok || !len) {
    res = await fetch(url, { ...opt, headers: { Range: 'bytes=0-0' } });
    const cr = /\/(\d+)$/.exec(res.headers.get('content-range') || '');
    len = cr ? Number(cr[1]) : Number(res.headers.get('content-length'));
    await res.body?.cancel();
  }
  if (!len) throw new Error('nu pot afla dimensiunea ISO');
  return { size: len, finalUrl: res.url || url };
}

async function resolveIndex({ indexUrl, pattern, baseUrl }) {
  const res = await fetch(indexUrl, { signal: AbortSignal.timeout(FETCH_TIMEOUT) });
  if (!res.ok) throw new Error(`index ${indexUrl}: HTTP ${res.status}`);
  const text = await res.text();
  const found = [...new Set(text.match(new RegExp(pattern, 'g')) || [])].sort();
  if (!found.length) throw new Error(`index ${indexUrl}: nicio potrivire pentru ${pattern}`);
  return new URL(found.at(-1), baseUrl || indexUrl).href;
}

/** @returns {Promise<{kind:'file',path,size,name}|{kind:'url',url,size,name}>} */
export async function resolveIso(distro, { isoDir }) {
  const src = distro.iso;
  if (src.file) {
    const p = safeJoin(isoDir, src.file);
    if (!existsSync(p) && src.publicUrl) {
      // fără fișier local, se folosește adresa publică (QEMU o citește pe bucăți prin HTTP Range)
      return resolveIso({ ...distro, iso: { url: src.publicUrl } }, { isoDir });
    }
    if (!existsSync(p)) {
      const e = new Error('ISO lipsă pe server');
      e.code = 'ISO_MISSING';
      throw e;
    }
    return { kind: 'file', path: p, size: statSync(p).size, name: path.basename(p) };
  }
  const hit = cache.get(distro.id);
  if (hit && Date.now() - hit.at < TTL) return hit.value;

  let url = src.url;
  if (src.resolve) url = await resolveIndex(src.resolve);
  const { size, finalUrl } = await headSize(url);
  const value = { kind: 'url', url: finalUrl, size, name: decodeURIComponent(finalUrl.split('/').pop().split('?')[0]) };
  cache.set(distro.id, { at: Date.now(), value });
  return value;
}

/** Disponibilitate ieftină pentru listă (fără rețea). */
export function quickAvailable(distro, { isoDir }) {
  if (!distro.iso.file || distro.iso.publicUrl) return true;
  try { return existsSync(safeJoin(isoDir, distro.iso.file)); } catch { return false; }
}
