// Controlul unei mașini virtuale în pagină: alege motorul, pornește, oprește, afișează starea. Licență: Apache-2.0
import { apiUrl } from './api.js';
import { t, applyI18n } from './i18n.js';
import { v86Engine } from './engines/v86-engine.js';
import { helperEngine } from './engines/helper-engine.js';
import { serverEngine } from './engines/server-engine.js';

const ENGINES = { helper: helperEngine, browser: v86Engine, server: serverEngine };
const ORDER = ['helper', 'browser', 'server']; // nativ local > browser local > server
const LABEL = { helper: 'eng_helper', browser: 'eng_browser', server: 'eng_server' };

export async function detectContext() {
  const [helper, server, browser] = await Promise.all([helperEngine.probe(), serverEngine.probe(), v86Engine.probe()]);
  return { helper, server, browser };
}

/** Motoare posibile pentru o distribuție, în ordinea preferinței. */
export function enginePlan(distro, ctx, { custom = false } = {}) {
  return ORDER.map((id) => {
    const modes = custom ? ['browser'] : distro.modes || [];
    const listed = modes.includes(id);
    const probe = ctx[id];
    const usable = listed && ENGINES[id].supports(distro) && !!probe?.ok;
    return { id, listed, usable };
  });
}

export class Player {
  constructor(root, ctx) {
    this.root = root;
    this.ctx = ctx;
    this.session = null;
    this.timer = null;
    root.innerHTML = `
      <div class="p-bar">
        <label>${'<span data-i18n="engine"></span>'}
          <select class="p-engine"></select></label>
        <label class="p-ramwrap"><span data-i18n="ram"></span>
          <input class="p-ram" type="range" min="128" max="8192" step="128"><output class="p-ramv"></output></label>
        <span class="p-sp"></span>
        <button class="p-start primary" data-i18n="start"></button>
        <button class="p-stop" data-i18n="stop" hidden></button>
        <button class="p-cad" data-i18n="cad" hidden></button>
        <button class="p-sound" data-i18n="sound" hidden></button>
        <button class="p-save" data-i18n="save_now" hidden></button>
        <button class="p-paste" data-i18n="paste" hidden></button>
        <button class="p-shot" data-i18n="shot" hidden></button>
        <button class="p-full" data-i18n="fullscreen" hidden></button>
      </div>
      <div class="p-opts" hidden>
        <label><input type="checkbox" class="p-net" checked> <span data-i18n="internet"></span></label>
        <label><input type="checkbox" class="p-persist"> <span data-i18n="persist"></span></label>
        <select class="p-resume" hidden>
          <option value="1" data-i18n="resume_saved"></option>
          <option value="0" data-i18n="fresh"></option>
        </select>
        <span class="p-savedat"></span>
        <button class="p-forget" data-i18n="forget" hidden></button>
      </div>
      <div class="p-status"><span class="p-dot"></span><span class="p-stext"></span><span class="p-left"></span></div>
      <div class="p-notice" hidden></div>
      <div class="p-view"></div>`;
    const q = (s) => root.querySelector(s);
    this.el = {
      engine: q('.p-engine'), ram: q('.p-ram'), ramv: q('.p-ramv'), start: q('.p-start'), stop: q('.p-stop'),
      cad: q('.p-cad'), paste: q('.p-paste'), sound: q('.p-sound'), shot: q('.p-shot'), full: q('.p-full'), dot: q('.p-dot'), stext: q('.p-stext'),
      left: q('.p-left'), opts: q('.p-opts'), net: q('.p-net'), persist: q('.p-persist'), resume: q('.p-resume'), savedat: q('.p-savedat'), forget: q('.p-forget'), save: q('.p-save'), notice: q('.p-notice'), view: q('.p-view'), ramwrap: q('.p-ramwrap'),
    };
    this.el.ram.addEventListener('input', () => { this.el.ramv.textContent = `${this.el.ram.value} MB`; });
    this.el.start.addEventListener('click', () => this.start());
    this.el.stop.addEventListener('click', () => this.stop());
    this.el.cad.addEventListener('click', () => this.session?.sendCAD());
    this.el.paste.addEventListener('click', async () => {
      try { const txt = await navigator.clipboard.readText(); if (txt) this.session?.pasteText?.(txt); } catch { /* clipboard refuzat */ }
      this.session?.focus?.();
    });
    this.el.sound.addEventListener('click', () => {
      this.soundOn = !this.soundOn;
      this.session?.setSound?.(this.soundOn);
      this.el.sound.classList.toggle('on', this.soundOn);
    });
    this.el.persist.addEventListener('change', () => this.#syncOpts());
    this.el.engine.addEventListener('change', () => { this.#netDefault(); this.#refreshSaved(); });
    this.el.forget.addEventListener('click', async () => {
      try { await ENGINES.helper.forget(this.distro.id); } catch { /* în uz sau indisponibil */ }
      this.#refreshSaved();
    });
    this.el.save.addEventListener('click', async () => {
      if (!this.session?.save) return;
      const b = this.el.save; b.disabled = true; b.textContent = t('saving');
      try { await this.session.save(); b.textContent = t('saved'); this.#refreshSaved(); }
      catch (e) { b.textContent = t('save_failed'); this.#notice(e.data?.message || t('save_failed')); }
      setTimeout(() => { b.disabled = false; b.textContent = t('save_now'); }, 2500);
    });
    this.el.full.addEventListener('click', () => this.el.view.requestFullscreen?.());
    this.el.shot.addEventListener('click', () => {
      const url = this.session?.screenshot();
      if (!url) return;
      const a = document.createElement('a');
      a.href = url; a.download = `hublou-${this.distro?.id || 'vm'}-${Date.now()}.png`; a.click();
    });
    applyI18n(root);
    this.#state('idle');
  }

  setDistro(distro, { custom = null } = {}) {
    this.stop();
    this.distro = distro;
    this.custom = custom; // File | null
    const plan = enginePlan(distro, this.ctx, { custom: !!custom });
    this.plan = plan;
    const sel = this.el.engine;
    sel.replaceChildren();
    const auto = new Option(t('auto'), 'auto');
    sel.append(auto);
    for (const p of plan) {
      if (!p.listed) continue;
      const o = new Option(t(LABEL[p.id]) + (p.usable ? '' : ' ✕'), p.id);
      o.disabled = !p.usable;
      sel.append(o);
    }
    const usable = plan.filter((p) => p.usable);
    this.el.resume.value = '1';
    this.#netDefault();
    const max = usable.some((p) => p.id === 'browser') && usable.length === 1 ? 1024 : 8192;
    this.el.ram.max = max;
    this.el.ram.value = Math.min(distro.ramMB || 1024, max);
    this.el.ramv.textContent = `${this.el.ram.value} MB`;
    this.el.start.disabled = usable.length === 0;
    this.#state('idle');
    this.#notice(distro.hint === 'firstboot' ? 'hint_firstboot' : null);
    if (usable.length === 0) this.#explainUnavailable(distro, plan);
    this.#refreshSaved();
  }

  /** În browser rețeaua e oprită implicit; în QEMU e pornită. */
  #netDefault() { this.el.net.checked = this.#pick() !== 'browser'; }

  /** Ce știe ajutorul; binarele Rust mai vechi nu anunță nimic și ignoră persistența. */
  #caps() {
    const info = this.ctx.helper?.info || {};
    return info.capabilities || (info.impl === 'rust' ? { persist: false, net: false } : { persist: true, net: true });
  }

  #lockOpts(live) {
    const helper = !!this.plan && this.#pick() === 'helper';
    const caps = this.#caps();
    this.el.net.disabled = live || (helper && !caps.net);
    this.el.persist.disabled = live || (helper && !caps.persist);
    this.el.resume.disabled = live;
    if (helper && !caps.persist) this.el.persist.checked = false;
    if (helper && !caps.net) this.el.net.checked = true;
  }

  /** Internet: ajutor local și browser. Persistența: doar ajutorul local. */
  async #refreshSaved() {
    const eng = this.plan?.find((p) => p.id === this.#pick() && p.usable)?.id;
    const local = eng === 'helper' && !this.custom;
    this.el.opts.hidden = !(local || eng === 'browser');
    this.el.persist.closest('label').hidden = !local;
    this.saved = null;
    this.el.resume.hidden = true; this.el.forget.hidden = true; this.el.savedat.textContent = '';
    this.#lockOpts(this.status === 'starting' || this.status === 'running');
    const seq = (this.seq = (this.seq || 0) + 1);
    if (this.plan) this.el.start.disabled = !this.plan.some((p) => p.usable);
    if (!local) return;
    if (!this.#caps().persist) { this.el.savedat.textContent = t('persist_unsupported'); return; }
    const id = this.distro?.id;
    this.el.start.disabled = true; // până aflăm dacă există o stare salvată
    const r = await ENGINES.helper.state(id);
    if (this.seq !== seq || this.distro?.id !== id) return; // între timp s-a schimbat ceva
    this.el.start.disabled = false;
    this.saved = r.state?.exists ? r.state : null;
    this.#syncOpts();
  }

  retranslate() {
    applyI18n(this.root);
    for (const o of this.el.engine.options) o.textContent = o.value === 'auto' ? t('auto') : t(LABEL[o.value]) + (o.disabled ? ' ✕' : '');
    const map = { idle: 'st_idle', starting: 'st_starting', running: 'st_running', stopped: 'st_stopped', error: 'st_error' };
    this.el.stext.textContent = t(map[this.status]) + (this.status === 'error' && this.detail ? ` · ${this.detail}` : '');
    if (this.plan && !this.plan.some((p) => p.usable)) this.#explainUnavailable(this.distro, this.plan);
    else if (!this.el.notice.hidden && this.noticeKey) this.#notice(this.noticeKey, this.noticeHtml);
    if (this.saved) this.#syncOpts();
    else if (this.el.savedat.textContent) this.el.savedat.textContent = t('persist_unsupported');
  }

  #syncOpts() {
    const st = this.saved;
    this.el.forget.hidden = !st;
    this.el.resume.hidden = !st || !this.el.persist.checked;
    if (st) {
      this.el.savedat.textContent = `${t('saved_at')}: ${new Date(st.savedAt).toLocaleString()}`;
      this.el.resume.querySelector('option[value="1"]').disabled = !st.compatible;
      if (!st.compatible) { this.el.resume.value = '0'; this.el.savedat.textContent += ` — ${t('state_incompatible')}`; }
    }
  }

  #explainUnavailable(distro, plan) {
    const lines = [];
    if (distro.arch !== 'i686' && !this.custom) lines.push(t('need64'));
    if (!plan.find((p) => p.id === 'helper')?.usable) {
      lines.push(`${t('helper_missing')}`);
    }
    if (!plan.find((p) => p.id === 'server')?.usable && plan.find((p) => p.id === 'server')?.listed) lines.push(t('server_off'));
    this.#notice(lines.join(' '), true);
  }

  #notice(msg, html = false) {
    this.noticeKey = msg; this.noticeHtml = html;
    const n = this.el.notice;
    if (!msg) { n.hidden = true; n.textContent = ''; return; }
    n.hidden = false;
    n.textContent = t(msg); // t() întoarce cheia nemodificată dacă nu e traducere, deci merge și cu text brut
    if (html && this.ctx.server?.health?.helperDownloads) {
      const a = document.createElement('a');
      a.href = this.ctx.server.health.helperDownloads; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = ` ${t('get_helper')} →`;
      n.append(a);
    }
  }

  #state(st, detail) {
    const map = { idle: 'st_idle', starting: 'st_starting', running: 'st_running', stopped: 'st_stopped', error: 'st_error' };
    this.status = st;
    this.detail = detail;
    this.el.dot.dataset.s = st;
    this.el.stext.textContent = t(map[st]) + (st === 'error' && detail ? ` · ${detail}` : '');
    const live = st === 'starting' || st === 'running';
    this.el.start.hidden = live;
    this.el.stop.hidden = !live;
    for (const k of ['cad', 'paste', 'shot', 'full']) this.el[k].hidden = st !== 'running';
    this.el.sound.hidden = st !== 'running' || this.engineId === 'browser' || !!this.session?.nativeAudio; // cu sunet nativ, QEMU cântă direct pe mașina locală
    if (st !== 'running') { this.soundOn = false; this.el.sound.classList.remove('on'); }
    this.el.engine.disabled = live;
    this.#lockOpts(live);
    if (!live || st === 'starting') this.el.save.hidden = true;
    if (st === 'idle' || st === 'stopped') this.#refreshSaved?.();
    this.el.ram.disabled = live;
    if (st !== 'running') { clearInterval(this.timer); this.el.left.textContent = ''; }
  }

  #pick() {
    const choice = this.el.engine.value;
    if (choice !== 'auto') return choice;
    return this.plan.find((p) => p.usable)?.id;
  }

  async start() {
    if (this.distro?.id === 'custom' && !this.custom) return this.#notice('custom_hint');
    const engId = this.#pick();
    if (!engId) return this.#notice(t('no_engine'));
    const engine = ENGINES[engId];
    const ramMB = Number(this.el.ram.value);
    const persist = engId === 'helper' && !this.custom && this.el.persist.checked;
    const resume = persist && !!this.saved && this.el.resume.value === '1' && !this.el.resume.hidden;
    const discard = persist && !!this.saved && !resume;
    if (discard && !confirm(`${t('discard_confirm')}\n${new Date(this.saved.savedAt).toLocaleString()}`)) return;
    this.#notice(this.distro?.hint === 'firstboot' ? 'hint_firstboot' : null);
    this.#state('starting');
    try {
      let iso;
      if (this.custom) iso = { file: this.custom };
      else {
        const r = await fetch(apiUrl(`distro/${this.distro.id}/iso`));
        if (!r.ok) throw Object.assign(new Error('noiso'), { code: 'noiso' });
        iso = await r.json();
      }
      const opts = {
        container: this.el.view, iso, ramMB, distro: this.distro,
        onState: (st, d) => this.#onEngineState(st, d),
        onNotice: (k) => this.#notice(k),
        options: {
          net: this.el.net.checked,
          persist, resume, discard,
        },
      };
      this.session = await engine.start(opts);
      this.engineId = engId;
      if (this.session.nativeAudio) this.el.sound.hidden = true;
      this.el.save.hidden = !this.session.save;
      const exp = this.session.meta?.expiresAt;
      if (exp) {
        const tick = () => {
          const s = Math.max(0, Math.round((exp - Date.now()) / 1000));
          this.el.left.textContent = `${t('left')}: ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
        };
        tick(); this.timer = setInterval(tick, 1000);
      }
      this.session.focus?.();
    } catch (e) {
      this.session = null;
      this.#fail(e);
    }
  }

  #onEngineState(st, detail) {
    if (st === 'error' || st === 'stopped') this.session = null;
    this.#state(st, st === 'error' ? detail : undefined);
  }

  #fail(e) {
    const code = e.code || e.data?.error || e.message;
    const msg = {
      busy: 'server_busy', 'state-exists': 'state_exists', 'persist-unsupported': 'persist_unsupported', 'server-mode-off': 'server_off', noiso: 'noiso', ISO_MISSING: 'noiso',
    }[code];
    this.#state('error', msg ? '' : code);
    if (e.name === 'TimeoutError' || e instanceof TypeError) this.#notice('helper_missing', true);
    else if (code === 'origin-not-approved') this.#notice('helper_approve');
    else if (msg) this.#notice(msg);
    else this.#notice(e.data?.message || String(code));
  }

  stop() {
    if (this.session) { try { this.session.stop(); } catch { /* ignorat */ } this.session = null; }
    this.el.view.replaceChildren();
    if (this.status !== 'idle') this.#state('stopped');
  }
}
