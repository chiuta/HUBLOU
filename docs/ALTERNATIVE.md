# Alternative cercetate (12 decembrie 2026)

Scop: ce se poate rula din browser pentru o distribuție Linux de desktop (ISO), folosind resursele utilizatorului, cu cât mai puține dependențe.

## Ce face distrosea.com
Rulează mașinile pe serverul lui: descarcă ISO-urile cu scriptul `quickget` din Quickemu și afișează ecranul în browser cu noVNC. Este exact modelul „motor server” din HUBLOU, doar că aici clientul VNC și WebSocket-ul sunt scrise de la zero.
Sursă: https://tech.yahoo.com/general/articles/not-sure-youll-linux-try-200014628.html (DistroTest, predecesorul lui, nu mai există).

## Variante care rulează în browserul utilizatorului

| Soluție | Ce poate | De ce nu rezolvă singură cazul TROMjaro |
|---|---|---|
| **v86** (BSD-2) | PC x86 pe 32 de biți, JIT în WebAssembly, activ în 2026 | doar 32 de biți; folosit în HUBLOU ca motor „browser” |
| **qemu-wasm** (ktock, NTT) | QEMU portat cu Emscripten; x86_64, AArch64, RISC-V; demo cu Alpine x86_64 | experimental; emulare lentă; trebuie compilat QEMU cu Emscripten (nu se poate aici); nu există ISO desktop care să bootze într-un timp rezonabil |
| **JSLinux** (Bellard) | x86_64 din martie 2026 | sursă închisă; un utilizator raportează 7 min 38 s pentru un test care durează secunde pe nativ |
| **CheerpX / WebVM** | virtualizare x86 în WebAssembly, rulează sisteme Linux | CheerpX e proprietar; găzduirea lui de către organizații cere licență comercială; nu bootează ISO-uri de desktop |
| **container2wasm** | containere în WebAssembly (x86_64, riscv64, aarch64) | pornește imagini de container, nu ISO-uri |

Concluzie: pentru o imagine de desktop pe 64 de biți nu există azi o cale în browser care să fie și utilizabilă, și liberă. Singura cale care folosește cu adevărat procesorul utilizatorului la viteză nativă este **QEMU nativ cu KVM/WHPX/HVF**, pornit de un ajutor local. De aici arhitectura HUBLOU.

## Ce am înlocuit cu cod propriu (clean-room)
- `ws` → `server/websocket.mjs` (RFC 6455)
- noVNC → `web/rfb.js` + `web/des.js` (RFB 3.8: None/VNC auth, Raw, CopyRect, Hextile, Cursor, DesktopSize)
- ajutor Node → ajutor Rust fără crate-uri (`helper-rs/`)

## Ce nu se poate înlocui realist
- **QEMU**: nu există alt hipervizor liber, multiplatformă, cu grafică și ISO de desktop. Alternativele (Firecracker, Cloud Hypervisor, crosvm) sunt Linux-only și orientate spre servere fără ecran.
- **v86 + SeaBIOS/VGABIOS**: un emulator x86 propriu înseamnă luni de muncă; rămân ca fișiere statice incluse în `web/vendor` (fără descărcări la rulare).

## Surse
- https://github.com/ktock/qemu-wasm și https://ktock.github.io/qemu-wasm-demo/
- https://fosdem.org/2025/events/attachments/fosdem-2025-6290-running-qemu-inside-browser/slides/237638/slides_1dDtpcS.pdf
- https://bellard.org/jslinux/ și discuția https://alt-hn.vercel.app/item/47311484
- https://github.com/leaningtech/webvm (secțiunea despre licențiere CheerpX)
- https://github.com/container2wasm/container2wasm
- https://github.com/copy/v86
