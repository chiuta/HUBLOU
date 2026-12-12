// Verifică dacă fiecare intrare din catalog se rezolvă și răspunde (HEAD + dimensiune). Licență: Apache-2.0
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalog, resolveIso } from '../server/resolve.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cat = loadCatalog(process.env.CATALOG || path.join(root, 'catalog', 'distros.json'));
const isoDir = path.resolve(process.env.ISO_DIR || path.join(root, 'isos'));
let bad = 0;
for (const d of cat.distros) {
  try {
    const iso = await resolveIso(d, { isoDir });
    console.log(`OK    ${d.id.padEnd(14)} ${(iso.size / 1048576).toFixed(0).padStart(6)} MB  ${iso.url || iso.path}`);
  } catch (e) {
    bad++;
    console.log(`FAIL  ${d.id.padEnd(14)} ${e.message}`);
  }
}
process.exit(bad ? 1 : 0);
