# HUBLOU

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

**Straight from GitHub:** demo on Pages, local helper in Releases, server mode in Codespaces: see [docs/GITHUB.md](GITHUB.md) (Romanian).


Try any Linux distribution in the browser, like distrosea.com, with three engines so the user's own resources are used whenever possible.

Version: 0.1.0 · Last updated: 12 December 2026 · License: Apache-2.0 · [Română](TECHNICAL.ro.md)

| Engine | Where the VM runs | Images | Install for the user |
|---|---|---|---|
| **Browser** (v86, WebAssembly) | user's CPU/RAM, inside the page | 32-bit only | none |
| **Local helper** (`hublou-helper` + QEMU) | user's CPU/RAM, native, KVM/WHPX/HVF | any x86_64 | a 570 KB Rust binary and QEMU, once |
| **Server** (QEMU + VNC over WebSocket) | your server, as on distrosea.com | any x86_64 | none |

A browser cannot use hardware virtualisation, hence the helper. ISOs stay on your server and are read in chunks (HTTP Range), never downloaded in full up front.

```sh
npm test && npm start                    # http://localhost:8080, Node 24+, no npm install needed
cd helper-rs && cargo build --release    # local helper: Rust std only, zero crates (Node fallback: helper/hublou-helper.mjs)
./target/release/hublou-helper doctor    # checks QEMU and acceleration
```

TROMjaro demo: put the image at `isos/tromjaro.iso`, then open `/demo/tromjaro`, or embed it with
`<script src="https://your.host/embed.js" data-distro="tromjaro"></script>`.

Dependencies: zero npm packages at runtime (own WebSocket server, own VNC/RFB client with DES, own Rust helper); only v86 (static files) and QEMU are external. Alternatives researched: `docs/ALTERNATIVE.md`.

See the Romanian technical document (TECHNICAL.ro.md) for configuration, security notes, systemd/nginx examples and known limits. Third-party components are listed in `NOTICE`.

## Direct boot (no first-boot prompts)

A catalog entry may carry `"boot": {"kernel", "initrd", "append"}` (paths inside the ISO; `{label}` = volume label). The server extracts kernel and initrd
with its own ISO9660/Joliet reader (cache in `BOOT_CACHE`) and starts QEMU with `-kernel/-initrd/-append`, keeping the ISO attached as CD.
For TROMjaro, `systemd.condition-first-boot=no` removes the "Initial Setup" prompt (verified: desktop shows up with no key pressed).
The Node helper does the same through `qemu-img` (`HUBLOU_CACHE`) and falls back to a normal boot without it. The Rust server supports direct boot for local ISOs only.

## Hardware acceleration and sound

- **Acceleration:** KVM (Linux), HVF (Intel macOS) and WHPX (Windows) are verified for real at startup (QEMU boots an empty machine with that accelerator); on failure the reason and fix are shown and TCG is the fallback. The CPU model follows the accelerator (`host` on KVM/HVF, an x86-64-v2 baseline on WHPX, `max` on TCG). `hublou-helper doctor` and `/ping` (`accelPlan`, `accelIssues`) report the state. On Apple Silicon x86 guests run through TCG only.
- **Sound:** the local helper uses the platform's native backend (PipeWire/PulseAudio/ALSA, CoreAudio, WASAPI/DirectSound) when QEMU has it, falling back automatically to sound over VNC (the page's "Sound" button, played with Web Audio). The server always sends sound over VNC. `HUBLOU_AUDIO=vnc` forces VNC, `HUBLOU_AUDIO=<driver>` forces a driver.

## Internet and persistence

- **Internet in the booted desktop:** with the local helper the guest reaches the internet through NAT (QEMU `-nic user`); the page's "Internet" checkbox turns it off. On the server, guest networking is `restrict` (no outbound) by default; `NET_MODE=internet` gives internet, `NET_MODE=none` disables it. Note: in `internet` mode the guest can also reach the server host through the NAT gateway (10.0.2.2), so run the server in an isolated network.
- **Saving changes (local Node helper):** the "Save changes" checkbox attaches a persistent qcow2 disk (in `~/.config/hublou/states/`, isolated per site and distro) and the "Save now" button takes a full machine snapshot (RAM, devices, disk) with `savevm`. The state is detected after the computer reboots (`qemu-img snapshot -l`) and the page offers *Resume saved state* or *Start fresh*; the state can be deleted. Resuming needs the same configuration (ISO, RAM, CPU); with the `host` CPU model (KVM/HVF) a state cannot be resumed under emulation. Not available in the Rust helper or on the server (no user accounts).
