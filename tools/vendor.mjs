// Reîmprospătează fișierele din web/vendor din node_modules (doar v86) și descarcă BIOS-urile v86.
// Singurul fișier terț servit utilizatorilor; rulează cu `npm install` prealabil (v86 e dependență de dezvoltare).
// Licență: Apache-2.0
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const nm = (p) => path.join(root, 'node_modules', p);
const out = (p) => path.join(root, 'web', 'vendor', p);

mkdirSync(out('v86'), { recursive: true });
for (const f of ['libv86.mjs', 'v86.wasm', 'v86-fallback.wasm']) cpSync(nm(`v86/build/${f}`), out(`v86/${f}`));
cpSync(nm('v86/LICENSE'), out('v86/LICENSE'));

for (const f of ['seabios.bin', 'vgabios.bin']) {
  const res = await fetch(`https://raw.githubusercontent.com/copy/v86/master/bios/${f}`);
  if (!res.ok) throw new Error(`${f}: HTTP ${res.status}`);
  writeFileSync(out(`v86/${f}`), Buffer.from(await res.arrayBuffer()));
}
console.log('vendor actualizat');
