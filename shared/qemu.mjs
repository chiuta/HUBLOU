// Cod comun pentru server și ajutorul local: găsește QEMU, alege accelerarea, construiește argumentele.
// Licență: Apache-2.0
import { accessSync, constants, existsSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';

/** În opțiunile QEMU, virgula se dublează. Previne injectarea de sub-opțiuni din URL-uri/căi. */
export const esc = (s) => String(s).replaceAll(',', ',,');

export function findBinary(names, explicit) {
  const cands = [];
  if (explicit) cands.push(explicit);
  cands.push(...names);
  if (process.platform === 'win32') {
    for (const n of names) cands.push(`C:\\Program Files\\qemu\\${n}.exe`);
  } else if (process.platform === 'darwin') {
    for (const n of names) cands.push(`/opt/homebrew/bin/${n}`, `/usr/local/bin/${n}`);
  }
  for (const c of cands) {
    try {
      execFileSync(c, ['--version'], { stdio: 'ignore', timeout: 5000 });
      return c;
    } catch { /* încearcă următorul */ }
  }
  return null;
}

export const findQemu = (explicit) =>
  findBinary(['qemu-system-x86_64'], explicit || process.env.QEMU_BIN);
export const findQemuImg = (explicit) =>
  findBinary(['qemu-img'], explicit || process.env.QEMU_IMG_BIN);

/** Lista de accelerări candidate pe platformă (fără verificare); TCG e mereu rezerva. */
export function accelCandidates(platform = process.platform, arch = process.arch) {
  const c = [];
  if (platform === 'linux') c.push('kvm');
  else if (platform === 'darwin' && arch === 'x64') c.push('hvf'); // pe Apple Silicon HVF nu poate rula oaspeți x86
  else if (platform === 'win32') c.push('whpx');
  c.push('tcg');
  return c;
}

/** Motivul pentru care o accelerare nu e disponibilă, ca utilizatorul să știe ce să repare. */
export function accelHint(name, platform = process.platform) {
  if (name === 'kvm') return 'KVM indisponibil: activează virtualizarea (VT-x/AMD-V) în BIOS, încarcă kvm_intel/kvm_amd și adaugă utilizatorul în grupul „kvm” (/dev/kvm).';
  if (name === 'whpx') return 'WHPX indisponibil: activează „Windows Hypervisor Platform” (Funcții Windows) și virtualizarea în BIOS, apoi repornește.';
  if (name === 'hvf') return 'HVF indisponibil: necesită macOS pe procesor Intel și QEMU cu suport HVF.';
  return platform === 'darwin' ? 'Pe Apple Silicon oaspeții x86 rulează doar prin emulare (TCG), mai lent.' : '';
}

/** Verifică efectiv că QEMU pornește cu acceleratorul cerut (o mașină goală, oprită imediat). */
export function probeAccel(qemu, name) {
  if (name === 'tcg') return { ok: true };
  if (!qemu) return { ok: false, reason: 'QEMU lipsește' };
  const r = spawnSync(qemu, ['-machine', 'none', '-accel', name === 'whpx' ? 'whpx,kernel-irqchip=off' : name,
    '-display', 'none', '-S', '-monitor', 'none', '-serial', 'none', '-nodefaults'], { timeout: 2500, stdio: ['ignore', 'ignore', 'pipe'], encoding: 'utf8' });
  // rămâne în viață (oprit de timeout) = acceleratorul a pornit; cod nenul = a eșuat
  if (r.error && r.error.code === 'ETIMEDOUT') return { ok: true };
  if (r.status === null && r.signal) return { ok: true };
  return { ok: false, reason: String(r.stderr || '').trim().split('\n').pop() || accelHint(name) };
}

/** Planul verificat: accelerările care chiar funcționează, apoi TCG. `report` primește motivele eșecurilor. */
export function accelPlan(qemu = null, report = null, platform = process.platform) {
  const plan = [];
  for (const name of accelCandidates(platform)) {
    if (name === 'kvm') {
      try { accessSync('/dev/kvm', constants.R_OK | constants.W_OK); } catch { report?.push({ accel: name, reason: accelHint(name, platform) }); continue; }
    }
    if (qemu) {
      const pr = probeAccel(qemu, name);
      if (!pr.ok) { report?.push({ accel: name, reason: `${pr.reason}` }); continue; }
    }
    plan.push(name);
  }
  return plan;
}

/** Modelul de CPU potrivit acceleratorului: „host” cu KVM/HVF, o bază sigură pe WHPX, „max” pe TCG. */
export function cpuFor(accel0) {
  if (accel0 === 'kvm' || accel0 === 'hvf') return 'host';
  if (accel0 === 'whpx') return 'qemu64,+ssse3,+sse4.1,+sse4.2,+popcnt,+cx16';
  return 'max';
}

export function accelArgs(plan = accelPlan()) {
  const out = [];
  for (const a of plan) {
    if (a === 'whpx') out.push('-accel', 'whpx,kernel-irqchip=off');
    else if (a === 'tcg') out.push('-accel', 'tcg,thread=multi');
    else out.push('-accel', a);
  }
  return out;
}

/** Driverele audio compilate în acest QEMU (`-audiodev help`). */
export function audioDrivers(qemu) {
  const r = spawnSync(qemu, ['-audiodev', 'help'], { encoding: 'utf8', timeout: 5000 });
  const txt = `${r.stdout || ''}\n${r.stderr || ''}`;
  return txt.split('\n').map((l) => l.trim()).filter((l) => /^[a-z0-9]+$/.test(l));
}

/** Backendul de sunet nativ al platformei, dacă există; altfel null (sunetul merge prin VNC). */
export function pickNativeAudio(qemu, platform = process.platform) {
  if (!qemu || process.env.HUBLOU_AUDIO === 'vnc') return null;
  if (process.env.HUBLOU_AUDIO) return process.env.HUBLOU_AUDIO.replace(/[^a-z0-9]/g, ''); // forțat de utilizator
  const want = platform === 'win32' ? ['wasapi', 'dsound'] : platform === 'darwin' ? ['coreaudio'] : ['pipewire', 'pa', 'alsa'];
  const have = new Set(audioDrivers(qemu));
  return want.find((d) => have.has(d)) || null;
}

export function findOvmf() {
  const paths = [
    '/usr/share/ovmf/OVMF.fd',
    '/usr/share/qemu/OVMF.fd',
    '/usr/share/OVMF/OVMF.fd',
    '/opt/homebrew/share/qemu/edk2-x86_64-code.fd',
    'C:\\Program Files\\qemu\\share\\edk2-x86_64-code.fd',
  ];
  return paths.find((p) => existsSync(p)) || null;
}

/**
 * Construiește linia de comandă QEMU.
 * o.iso   : { kind: 'file', path } | { kind: 'url', url }
 * o.vnc   : { kind: 'unix', path } | { kind: 'ws', vncPort, wsPort, password }
 * o.net   : 'user' | 'restrict' | 'none'
 * o.audioBackend : driver audio nativ (pa, pipewire, coreaudio, wasapi…) sau null = sunet prin VNC
 * o.qmp   : { kind: 'unix', path } | { kind: 'tcp', port } — canal QMP local (salvarea stării mașinii)
 * o.loadvm: eticheta instantaneului de reluat la pornire (-loadvm)
 * o.boot  : { kernel, initrd, append } (căi locale) pentru boot direct, sau null
 */
export function buildArgs(o) {
  const {
    name = 'hublou', iso, ramMB = 2048, cpus = 2, vnc, scratch = null, audio = true,
    net = 'user', uefi = false, boot = null, audioBackend = null, qmp = null, loadvm = null, vga = 'std', sandbox = false, accel = accelArgs(), cpu = null,
  } = o;
  const firstAccel = accel[1] ? accel[1].split(',')[0] : 'tcg';

  const a = ['-name', esc(name), '-machine', 'q35', ...accel, '-cpu', cpu || cpuFor(firstAccel),
    '-m', String(Math.trunc(ramMB)), '-smp', String(Math.trunc(cpus)),
    '-display', 'none', '-vga', vga, '-monitor', 'none', '-serial', 'none', '-parallel', 'none',
    '-boot', 'menu=off', '-device', 'qemu-xhci', '-device', 'usb-tablet'];

  // ISO: nod „file” sau „http(s)” (driverul curl citește doar blocurile cerute, prin HTTP Range)
  if (iso.kind === 'file') {
    a.push('-blockdev', `driver=file,filename=${esc(iso.path)},node-name=isof,read-only=on`);
  } else {
    const drv = iso.url.startsWith('https:') ? 'https' : 'http';
    a.push('-blockdev', `driver=${drv},url=${esc(iso.url)},node-name=isof,read-only=on,readahead=2097152`);
  }
  a.push('-blockdev', 'driver=raw,file=isof,node-name=iso0,read-only=on',
    '-device', 'ide-cd,drive=iso0,bootindex=1');

  // boot direct: nucleu + initrd + linie de comandă (ISO-ul rămâne atașat ca CD pentru sistemul live)
  if (boot) {
    a.push('-kernel', boot.kernel, '-initrd', boot.initrd);
    if (boot.append) a.push('-append', boot.append);
  }

  if (scratch) {
    a.push('-blockdev', `driver=qcow2,file.driver=file,file.filename=${esc(scratch)},node-name=hd0,cache.direct=off`,
      '-device', 'virtio-blk-pci,drive=hd0,bootindex=2');
  }

  if (net === 'none') a.push('-nic', 'none');
  else if (net === 'restrict') a.push('-nic', 'user,restrict=on');
  else a.push('-nic', 'user');

  if (uefi) {
    const fw = findOvmf();
    if (fw) a.push('-bios', fw);
  }

  if (audio) a.push('-audiodev', audioBackend ? `${audioBackend},id=hsnd` : 'none,id=hsnd', '-device', 'intel-hda', '-device', 'hda-output,audiodev=hsnd');
  const aud = audio && !audioBackend ? ',audiodev=hsnd' : '';
  if (vnc.kind === 'unix') {
    a.push('-vnc', `unix:${esc(vnc.path)}${aud}`);
  } else {
    a.push('-object', `secret,id=vncpw,data=${esc(vnc.password)}`,
      '-vnc', `127.0.0.1:${vnc.vncPort - 5900},websocket=${vnc.wsPort},password-secret=vncpw${aud}`);
  }

  if (qmp) a.push('-qmp', qmp.kind === 'unix' ? `unix:${esc(qmp.path)},server=on,wait=off` : `tcp:127.0.0.1:${qmp.port},server=on,wait=off`);
  if (loadvm) a.push('-loadvm', loadvm);

  if (sandbox) a.push('-sandbox', 'on,obsolete=deny,elevateprivileges=deny,spawn=deny,resourcecontrol=deny');
  return a;
}
