// Galeria HUBLOU: listă de distribuții, căutare, filtre, pagina de rulare. Licență: Apache-2.0
import { apiUrl } from './api.js';
import { t, pick, setLang, lang, LANGS, applyI18n } from './i18n.js';
import { Player, detectContext, enginePlan } from './player.js';

const $ = (s) => document.querySelector(s);
let catalog = [];
let ctx = { helper: { ok: false }, server: { ok: false }, browser: { ok: false } };
let player = null;
let filter = 'all';

const CUSTOM = { id: 'custom', name: '', family: '', arch: 'i686', ramMB: 256, cpus: 1, modes: ['browser'], desc: {} };

function badges(d) {
  const b = [];
  if ((d.modes || []).includes('browser')) b.push('Browser');
  if ((d.modes || []).includes('helper')) b.push('Local');
  if ((d.modes || []).includes('server')) b.push('Server');
  return b.map((x) => `<span class="badge b-${x.toLowerCase()}">${x}</span>`).join('');
}

function matches(d, q) {
  if (filter === 'browser' && !(d.modes || []).includes('browser')) return false;
  if (filter === 'x86_64' && d.arch !== 'x86_64') return false;
  if (!q) return true;
  return `${d.name} ${d.family} ${d.arch}`.toLowerCase().includes(q);
}

function renderGrid() {
  const q = $('#q').value.trim().toLowerCase();
  const grid = $('#grid');
  grid.replaceChildren();
  for (const d of catalog.filter((x) => matches(x, q))) {
    const card = document.createElement('article');
    card.className = 'card' + (d.featured ? ' featured' : '') + (d.available === false ? ' off' : '');
    card.tabIndex = 0;
    card.innerHTML = `<h3></h3><p class="fam"></p><p class="desc"></p><div class="meta"><span class="arch"></span>${badges(d)}</div>`;
    card.querySelector('h3').textContent = d.name;
    card.querySelector('.fam').textContent = d.family;
    card.querySelector('.desc').textContent = pick(d.desc);
    card.querySelector('.arch').textContent = `${d.arch} · ${d.ramMB} MB`;
    const open = () => { location.hash = `#/d/${d.id}`; };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    grid.append(card);
  }
}

function showDistro(id) {
  const d = id === 'custom' ? { ...CUSTOM, name: t('custom') } : catalog.find((x) => x.id === id);
  if (!d) { location.hash = '#/'; return; }
  $('#home').hidden = true;
  $('#detail').hidden = false;
  $('#d-name').textContent = d.name;
  $('#d-desc').textContent = pick(d.desc);
  $('#d-meta').textContent = `${d.family ? d.family + ' · ' : ''}${d.arch}`;
  $('#d-web').hidden = !d.web;
  if (d.web) $('#d-web').href = d.web;
  $('#d-note').textContent = id === 'custom' ? '' : t('range_note');
  const file = $('#d-file');
  file.hidden = id !== 'custom';
  $('#d-filehint').hidden = id !== 'custom';
  player ??= new Player($('#player'), ctx);
  player.setDistro(d, { custom: null });
  file.onchange = () => { if (file.files[0]) player.setDistro(d, { custom: file.files[0] }); };
  document.title = `${d.name} · HUBLOU`;
}

// doar textele: route() ar reporni pagina și ar opri mașina virtuală
function retranslateDetail() {
  const id = /^#\/d\/([a-z0-9-]+)$/.exec(location.hash)?.[1];
  const d = id === 'custom' ? { name: t('custom'), desc: {} } : catalog.find((x) => x.id === id);
  if (!d) return;
  $('#d-name').textContent = d.name;
  $('#d-desc').textContent = pick(d.desc);
  $('#d-note').textContent = id === 'custom' ? '' : t('range_note');
  document.title = `${d.name} · HUBLOU`;
  player?.retranslate();
}

function route() {
  const m = /^#\/d\/([a-z0-9-]+)$/.exec(location.hash);
  if (m) return showDistro(m[1]);
  player?.stop();
  $('#detail').hidden = true;
  $('#home').hidden = false;
  document.title = 'HUBLOU';
}

function paintStatus() {
  const bits = [];
  bits.push(ctx.helper.ok ? `✔ ${t('eng_helper')} (${ctx.helper.info.accel})` : `✕ ${t('eng_helper')}`);
  bits.push(ctx.browser.ok ? `✔ ${t('eng_browser')}` : `✕ ${t('eng_browser')}`);
  bits.push(ctx.server.ok ? `✔ ${t('eng_server')}` : `✕ ${t('eng_server')}`);
  $('#engines').textContent = bits.join('   ');
}

function paintStatic() {
  applyI18n();
  $('#d-custom').textContent = t('custom');
  $('#d-filehint').textContent = t('custom_hint');
  paintStatus();
}

async function boot() {
  const sel = $('#lang');
  for (const [k, v] of Object.entries(LANGS)) sel.append(new Option(v, k, false, k === lang));
  sel.addEventListener('change', () => { setLang(sel.value); paintStatic(); renderGrid(); retranslateDetail(); });
  $('#q').addEventListener('input', renderGrid);
  document.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach((x) => x.classList.toggle('on', x === b));
    renderGrid();
  }));
  $('#d-custom').addEventListener('click', () => { location.hash = '#/d/custom'; });
  $('#back').addEventListener('click', () => { location.hash = '#/'; });

  paintStatic();
  const [cat, c] = await Promise.all([fetch(apiUrl('catalog')).then((r) => r.json()), detectContext()]);
  catalog = cat.distros;
  ctx = c;
  paintStatic();
  renderGrid();
  addEventListener('hashchange', route);
  route();
}

boot();
export { enginePlan };
