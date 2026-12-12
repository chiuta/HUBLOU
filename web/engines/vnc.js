// Strat comun pentru motoarele care vorbesc VNC prin WebSocket (ajutor local și server).
// Folosește clientul RFB propriu (../rfb.js). Licență: Apache-2.0
import { RFB } from '../rfb.js';

export function attachVnc(container, url, { password, onState }) {
  container.replaceChildren();
  const holder = document.createElement('div');
  holder.className = 'vnc-screen';
  container.append(holder);
  const rfb = new RFB(holder, url, {
    password,
    onstate: (st, info) => {
      if (st === 'connected') onState('running');
      else onState(info?.clean ? 'stopped' : 'error', info?.reason || 'conexiune închisă');
    },
  });
  return {
    rfb,
    stop: () => { try { rfb.disconnect(); } catch { /* deja închis */ } container.replaceChildren(); },
    pasteText: (txt) => rfb.typeText(txt),
    setSound: (on) => rfb.setSound(on),
    sendCAD: () => rfb.sendCtrlAltDel(),
    screenshot: () => rfb.screenshot(),
    focus: () => rfb.focus(),
  };
}
