// Cititor ISO9660 (cu Joliet) scris de la zero: găsește un fișier în imagine și întoarce poziția și mărimea lui.
// Nu extrage nimic: serverul și ajutorul folosesc (offset, size) ca să copieze exact octeții fișierului.
// Licență: Apache-2.0
import { open } from 'node:fs/promises';

const SECTOR = 2048;
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

/** Cititor de pe fișier local: readAt(offset, length) → Uint8Array. */
export async function fileReader(path) {
  const fh = await open(path, 'r');
  return {
    async readAt(offset, length) {
      const buf = Buffer.alloc(length);
      const { bytesRead } = await fh.read(buf, 0, length, offset);
      return buf.subarray(0, bytesRead);
    },
    close: () => fh.close(),
  };
}

/** Cititor prin HTTP Range (doar octeții cerși sunt descărcați). */
export function httpReader(url, fetchFn = fetch) {
  return {
    async readAt(offset, length) {
      const r = await fetchFn(url, { headers: { range: `bytes=${offset}-${offset + length - 1}` } });
      if (r.status !== 206 && !(r.status === 200 && offset === 0)) throw new Error(`HTTP ${r.status} la citirea ISO`);
      return new Uint8Array(await r.arrayBuffer()).subarray(0, length);
    },
    close: async () => {},
  };
}

function decodeName(raw, joliet) {
  let s;
  if (joliet) {
    const chars = [];
    for (let i = 0; i + 1 < raw.length; i += 2) chars.push((raw[i] << 8) | raw[i + 1]);
    s = String.fromCharCode(...chars);
  } else {
    s = String.fromCharCode(...raw);
  }
  return s.replace(/;\d+$/, '').replace(/\.$/, '');
}

async function listDir(reader, ext, joliet) {
  const data = await reader.readAt(ext.lba * SECTOR, ext.size);
  const out = [];
  let i = 0;
  while (i < data.length) {
    const len = data[i];
    if (len === 0) { i = Math.floor(i / SECTOR + 1) * SECTOR; continue; }
    const nameLen = data[i + 32];
    const raw = data.subarray(i + 33, i + 33 + nameLen);
    if (!(nameLen === 1 && (raw[0] === 0 || raw[0] === 1))) {
      out.push({ name: decodeName(raw, joliet), lba: u32(data, i + 2), size: u32(data, i + 10), dir: (data[i + 25] & 2) !== 0 });
    }
    i += len;
  }
  return out;
}

/**
 * Deschide o imagine ISO9660. Folosește arborele Joliet (nume reale, cu litere mici) dacă există, altfel pe cel de bază.
 * Întoarce { label, find(path) } unde find dă { offset, size } sau null.
 */
export async function openIso(reader) {
  let pvd = null, svd = null;
  for (let s = 16; s < 40; s++) {
    const d = await reader.readAt(s * SECTOR, SECTOR);
    if (d.length < SECTOR || String.fromCharCode(...d.subarray(1, 6)) !== 'CD001') throw new Error('nu este o imagine ISO9660');
    if (d[0] === 255) break;
    if (d[0] === 1 && !pvd) pvd = d;
    if (d[0] === 2 && d[88] === 0x25 && d[89] === 0x2f && [0x40, 0x43, 0x45].includes(d[90]) && !svd) svd = d;
  }
  if (!pvd) throw new Error('descriptor de volum lipsă');
  const label = String.fromCharCode(...pvd.subarray(40, 72)).trim();
  const useJoliet = !!svd;
  const rootRec = (useJoliet ? svd : pvd).subarray(156, 190);
  const root = { lba: u32(rootRec, 2), size: u32(rootRec, 10) };
  return {
    label,
    joliet: useJoliet,
    async find(path) {
      let cur = root;
      const parts = path.split('/').filter(Boolean);
      for (let k = 0; k < parts.length; k++) {
        const hit = (await listDir(reader, cur, useJoliet)).find((e) => e.name.toLowerCase() === parts[k].toLowerCase());
        if (!hit) return null;
        if (k === parts.length - 1) return hit.dir ? null : { offset: hit.lba * SECTOR, size: hit.size };
        if (!hit.dir) return null;
        cur = { lba: hit.lba, size: hit.size };
      }
      return null;
    },
  };
}
