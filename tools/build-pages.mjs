#!/usr/bin/env node
// Construiește site-ul static pentru GitHub Pages: interfața, un API „fals” din fișiere (api/catalog, api/health, api/distro/<id>/iso|boot)
// și, cu --download, o copie a ISO-urilor mici marcate `pages.bundle` (pentru motorul din browser, care cere același site sau CORS).
// Mașinile mari (ex. TROMjaro) rulează prin ajutorul local, care citește ISO-ul direct de pe adresa lui publică.
// Folosire: node tools/build-pages.mjs [--out _site] [--repo owner/nume] [--download]
// Licență: Apache-2.0
import { cpSync, mkdirSync, writeFileSync, existsSync, statSync, createWriteStream, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { loadCatalog, resolveIso } from '../server/resolve.mjs';
import { resolveBoot } from '../server/boot.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const out = path.resolve(opt('--out', path.join(root, '_site')));
const repo = opt('--repo', process.env.GITHUB_REPOSITORY || 'chiuta/HUBLOU');
const download = argv.includes('--download');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(path.join(root, 'web'), out, { recursive: true });
writeFileSync(path.join(out, '.nojekyll'), '');
const write = (rel, data) => {
  const f = path.join(out, rel);
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(f, typeof data === 'string' ? data : JSON.stringify(data));
};

const catalog = loadCatalog(path.join(root, 'catalog', 'distros.json'));
const list = [];
for (const d of catalog.distros) {
  const pub = { ...d };
  delete pub.iso; delete pub.boot; delete pub.pages;
  let info = null;
  try {
    const src = { ...d.iso };
    if (src.file && src.publicUrl) { delete src.file; src.url = src.publicUrl; } // ISO local pe server → adresa publică
    const r = await resolveIso({ ...d, iso: src }, { isoDir: path.join(root, 'isos') });
    // adresa din catalog (stabilă) rămâne cea publică; URL-ul după redirecționări (oglindă temporară) e folosit doar la citirea ISO-ului acum
    info = { url: src.url || r.url, size: r.size, name: r.name, probeUrl: r.url };
  } catch (e) { console.warn(`! ${d.id}: ISO nerezolvat (${e.message})`); }

  let modes = (d.modes || []).filter((m) => m !== 'server'); // pe Pages nu rulează QEMU
  if (info && d.pages?.bundle && download) {
    const rel = `isos/${d.id}.iso`;
    const dest = path.join(out, rel);
    mkdirSync(path.dirname(dest), { recursive: true });
    console.log(`↓ ${d.id}: ${info.url}`);
    const res = await fetch(info.url);
    if (!res.ok) throw new Error(`${d.id}: HTTP ${res.status}`);
    await pipeline(Readable.fromWeb(res.body), createWriteStream(dest));
    info = { url: rel, size: statSync(dest).size, name: path.basename(dest) }; // adresă relativă la rădăcina site-ului
  } else if (!(info && existsSync(path.join(out, 'isos', `${d.id}.iso`)))) {
    modes = modes.filter((m) => m !== 'browser'); // fără copie locală, browserul nu poate citi ISO-ul (CORS)
  }
  if (!info) modes = [];
  if (info) { const { probeUrl, ...pubInfo } = info; write(`api/distro/${d.id}/iso`, pubInfo); }

  let directBoot = false;
  if (d.boot && info && /^https:/.test(info.probeUrl || info.url)) {
    try {
      const b = await resolveBoot(d, { kind: 'url', url: info.probeUrl || info.url, size: info.size });
      write(`api/distro/${d.id}/boot`, b);
      directBoot = true;
    } catch (e) { console.warn(`! ${d.id}: boot direct indisponibil (${e.message})`); }
  }
  list.push({ ...pub, modes, available: !!info, directBoot });
}

write('api/catalog', { version: catalog.version ?? 1, distros: list, static: true });
write('api/health', { ok: true, static: true, serverMode: false, sessions: 0, maxSessions: 0, helperDownloads: `https://github.com/${repo}/releases/latest` });
write('404.html', '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./"><a href="./">HUBLOU</a>');
console.log(`Gata: ${out} (${list.length} distribuții, ${list.filter((x) => x.directBoot).length} cu boot direct)`);
