// Motor 1: emulare x86 pe 32 de biți direct în browser (v86, WebAssembly). Folosește procesorul local.
// Licență: Apache-2.0 (v86: BSD-2-Clause; SeaBIOS/VGABIOS: LGPL)

import { siteUrl } from '../api.js';
const CAD = [0x1d, 0x38, 0xe0, 0x53, 0xe0, 0xd3, 0xb8, 0x9d]; // Ctrl+Alt+Del make/break

/** Gazde pe care sistemul invitat nu are voie să le atingă prin fetch(): calculatorul local, rețeaua privată și HUBLOU. */
export function guestHostBlocked(url, ownHost = globalThis.location?.hostname || '') {
  let h;
  try { h = new URL(url).hostname.toLowerCase().replace(/\.+$/, ''); } catch { return true; }
  if (!h || h.startsWith('[') || h === ownHost.toLowerCase() || /(^|\.)(localhost|local)$/.test(h)) return true;
  const m = /^(\d+)\.(\d+)\.\d+\.\d+$/.exec(h);
  if (!m) return false;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 0 || a === 10 || a === 127 || (a === 172 && b >= 16 && b < 32) || (a === 192 && b === 168) || (a === 169 && b === 254);
}

export const v86Engine = {
  id: 'browser',
  /** v86 emulează doar x86 pe 32 de biți. */
  supports(distro) { return distro.arch === 'i686' && typeof WebAssembly === 'object'; },
  async probe() { return { ok: typeof WebAssembly === 'object' }; },

  async start({ container, iso, ramMB, onState, options = {} }) {
    const { V86 } = await import('../vendor/v86/libv86.mjs');
    container.replaceChildren();
    const screen = document.createElement('div');
    screen.className = 'v86-screen';
    screen.innerHTML = '<div style="white-space:pre;font:14px monospace;line-height:14px"></div><canvas style="display:none"></canvas>';
    container.append(screen);

    const cdrom = iso.file
      ? { buffer: iso.file }                                   // ISO ales de pe disc
      : { url: siteUrl(iso.url), size: iso.size, async: true };         // ISO de pe server, citit pe bucăți prin Range
    const emu = new V86({
      wasm_path: siteUrl('vendor/v86/v86.wasm'),
      memory_size: Math.min(Math.max(ramMB, 64), 2048) * 1024 * 1024,
      vga_memory_size: 16 * 1024 * 1024,
      screen_container: screen,
      bios: { url: siteUrl('vendor/v86/seabios.bin') },
      vga_bios: { url: siteUrl('vendor/v86/vgabios.bin') },
      cdrom,
      // rețea HTTP(S) prin fetch(), fără releu pe server; doar la cerere
      ...(options.net === true ? { net_device: { type: 'ne2k', relay_url: 'fetch' } } : {}),
      autostart: true,
      disable_speaker: true,
    });
    emu.add_listener('emulator-loaded', () => {
      const na = emu.network_adapter;
      if (!na?.fetch) return;
      const orig = na.fetch.bind(na);
      na.fetch = async (url, init = {}) => {
        if (guestHostBlocked(url)) {
          const body = new TextEncoder().encode('HUBLOU: adresă locală blocată').buffer;
          return [new Response(null, { status: 403, statusText: 'Forbidden' }), body];
        }
        // redirecționările cererilor care modifică date nu sunt urmate (ar ocoli filtrul)
        return orig(url, /^(GET|HEAD)$/i.test(init.method || 'GET') ? init : { ...init, redirect: 'error' });
      };
    });
    emu.add_listener('emulator-started', () => onState('running'));
    emu.add_listener('download-error', () => onState('error', 'download-error'));
    onState('starting');
    // isolinux/syslinux așteaptă ~60 s: dacă apare ecranul de boot, apasă Enter
    const skipWait = async () => {
      try {
        await Promise.race([
          emu.wait_until_vga_screen_contains('BIOS default device boot'),
          new Promise((_, no) => setTimeout(no, 120000)),
        ]);
        for (let i = 0; i < 3; i++) { emu.keyboard_send_scancodes([0x1c, 0x9c]); await new Promise((r) => setTimeout(r, 1500)); }
      } catch { /* alt încărcător: nu e nevoie */ }
    };
    emu.add_listener('emulator-started', skipWait);
    return {
      stop: () => { try { emu.destroy(); } catch { /* deja oprit */ } container.replaceChildren(); },
      pasteText: (txt) => emu.keyboard_send_text(txt.slice(0, 4000), 8),
      sendCAD: () => emu.keyboard_send_scancodes(CAD),
      screenshot: () => {
        const c = screen.querySelector('canvas');
        return c && c.style.display !== 'none' ? c.toDataURL('image/png') : null;
      },
      focus: () => screen.querySelector('canvas')?.focus(),
    };
  },
};
