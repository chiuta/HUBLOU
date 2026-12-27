// Pagină demo / cadru încorporabil pentru o singură distribuție (ex. TROMjaro). Licență: Apache-2.0
import { apiUrl } from './api.js';
import { t, setLang, lang, LANGS, applyI18n } from './i18n.js';
import { Player, detectContext } from './player.js';

const params = new URLSearchParams(location.search);
const id = params.get('distro') || document.body.dataset.distro || 'tromjaro';
if (params.get('lang')) setLang(params.get('lang'));

let player = null;
const sel = document.querySelector('#lang');
if (sel) {
  for (const [k, v] of Object.entries(LANGS)) sel.append(new Option(v, k, false, k === lang));
  sel.addEventListener('change', () => { setLang(sel.value); applyI18n(); player?.retranslate(); });
}
applyI18n();

const [cat, ctx] = await Promise.all([fetch(apiUrl('catalog')).then((r) => r.json()), detectContext()]);
const distro = cat.distros.find((d) => d.id === id);
const root = document.querySelector('#player');
if (!distro) {
  root.textContent = `? ${id}`;
} else {
  const title = document.querySelector('#d-title');
  if (title) title.textContent = distro.name;
  player = new Player(root, ctx);
  player.setDistro(distro);
  if (params.get('autostart') === '1') player.start();
}
