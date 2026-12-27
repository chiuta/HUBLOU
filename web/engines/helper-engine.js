// Motor 2: QEMU nativ pe calculatorul utilizatorului (KVM/WHPX/HVF), pornit de ajutorul local.
// ISO-ul rămâne pe server; QEMU îl citește pe bucăți (HTTP Range). Licență: Apache-2.0
import { apiUrl, siteUrl } from '../api.js';
import { attachVnc } from './vnc.js';

const BASE = 'http://127.0.0.1:47800';

async function call(path, init = {}, timeout = 5000) {
  const res = await fetch(BASE + path, { ...init, cache: 'no-store', signal: AbortSignal.timeout(timeout) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { data, status: res.status });
  return data;
}

export const helperEngine = {
  id: 'helper',
  supports() { return true; },
  /** Ajutorul local răspunde? Returnează informații despre accelerare și aprobare. */
  async probe() {
    try {
      const info = await call('/ping', {}, 1500);
      return { ok: info.name === 'hublou-helper' && info.qemu, info };
    } catch { return { ok: false }; }
  },

  /** Starea salvată local pentru o distribuție: { approved, state: { exists, compatible, savedAt, ... } } */
  async state(distroId) {
    try { return await call(`/states?distro=${encodeURIComponent(distroId)}`, {}, 2000); } catch { return { approved: false, state: { exists: false } }; }
  },
  async forget(distroId) { return call(`/states/${encodeURIComponent(distroId)}`, { method: 'DELETE' }, 5000); },

  async start({ container, iso, ramMB, distro, onState, onNotice, options = {} }) {
    onState('starting');
    // la prima cerere, helperul întreabă utilizatorul în terminal; cererea așteaptă răspunsul
    onNotice?.('helper_approve');
    const abs = siteUrl(iso.url);
    let boot = null;
    if (distro.directBoot) {
      try { const r = await fetch(apiUrl(`distro/${encodeURIComponent(distro.id)}/boot`), { cache: 'no-store' }); if (r.ok) boot = await r.json(); } catch {}
    }
    const vm = await call('/vm', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ isoUrl: abs, ramMB, cpus: distro.cpus || 2, uefi: !!distro.uefi, boot, net: options.net !== false,
        ...(options.persist ? { persist: { distro: distro.id, resume: !!options.resume, discard: !!options.discard } } : {}) }),
    }, 90_000);
    onNotice?.(null);
    const view = attachVnc(container, vm.ws, { password: vm.password, onState });
    const beat = setInterval(() => call(`/vm/${vm.id}/ping`, { method: 'POST' }).catch(() => {}), 10_000);
    const stopAll = () => { clearInterval(beat); fetch(`${BASE}/vm/${vm.id}`, { method: 'DELETE', keepalive: true }).catch(() => {}); };
    addEventListener('pagehide', stopAll, { once: true });
    const save = vm.persist ? async () => call(`/vm/${vm.id}/save`, { method: 'POST' }, 600_000) : null;
    return { ...view, save, stop: () => { stopAll(); view.stop(); }, meta: { accel: vm.accel, audio: vm.audio }, nativeAudio: !!vm.audio && vm.audio !== 'vnc' };
  },
};
