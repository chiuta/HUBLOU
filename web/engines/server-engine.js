// Motor 3: mașină QEMU pe serverul HUBLOU, cu ecranul transmis prin VNC/WebSocket (ca distrosea.com).
// Licență: Apache-2.0
import { apiUrl } from '../api.js';
import { attachVnc } from './vnc.js';

export class ServerError extends Error {
  constructor(code, status, data) { super(code); this.code = code; this.status = status; this.data = data; }
}

export const serverEngine = {
  id: 'server',
  supports() { return true; },
  async probe() {
    try {
      const h = await (await fetch(apiUrl('health'), { cache: 'no-store' })).json();
      return { ok: !!h.serverMode && h.sessions < h.maxSessions, health: h };
    } catch { return { ok: false }; }
  },

  async start({ container, distro, ramMB, onState }) {
    onState('starting');
    const res = await fetch(apiUrl('sessions'), {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ distro: distro.id, ramMB }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new ServerError(data.error || 'server-error', res.status, data);
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${data.ws}`;
    const view = attachVnc(container, url, { password: data.password, onState });
    const stopAll = () => fetch(apiUrl(`sessions/${data.id}`), { method: 'DELETE', keepalive: true }).catch(() => {});
    addEventListener('pagehide', stopAll, { once: true });
    return { ...view, stop: () => { stopAll(); view.stop(); }, meta: { expiresAt: data.expiresAt, accel: data.accel } };
  },
};
