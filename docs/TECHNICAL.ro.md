# HUBLOU

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-deschide-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

**Direct din GitHub:** demo pe Pages, ajutor local în Releases, mod server în Codespaces: vezi [docs/GITHUB.md](GITHUB.md).


Testează în browser orice distribuție Linux, ca pe distrosea.com, dar cu trei motoare, ca resursele utilizatorului să fie folosite pe cât se poate.

Versiune: 0.1.0 · Ultima actualizare: 12 decembrie 2026 · Licență: Apache-2.0 · [English](TECHNICAL.en.md)

## Ce rulează unde (adevărul scurt)

Un browser nu poate folosi virtualizarea hardware (KVM, WHPX, HVF). De aici vin cele trei motoare:

| Motor | Unde rulează mașina | Imagini | Viteză | Instalare la utilizator |
|---|---|---|---|---|
| **Browser** (v86, WebAssembly) | procesorul și RAM-ul utilizatorului, în pagină | doar 32 de biți (i686) | modestă, dar utilă pentru distribuții mici | niciuna |
| **Ajutor local** (`hublou-helper` + QEMU) | procesorul și RAM-ul utilizatorului, nativ, cu KVM/WHPX/HVF | orice x86_64 | aproape nativă | binarul Rust (566 KB) și QEMU, o singură dată |
| **Server** (QEMU + VNC prin WebSocket) | serverul tău, ca pe distrosea.com | orice x86_64 | cea a serverului | niciuna |

TROMjaro este pe 64 de biți, deci nu poate rula în motorul din browser. Pentru demo-ul TROMjaro ordinea este: ajutor local → server. Imaginea ISO rămâne pe serverul tău în ambele cazuri și este citită **pe bucăți** (HTTP Range): nu se descarcă cei câțiva GB înainte de pornire. Ajutorul local lasă QEMU să ceară de pe site doar blocurile de care are nevoie.

Selecția este automată (ajutor local > browser > server), iar utilizatorul poate alege motorul manual.

## Pornire rapidă

Cerințe: Node.js 24 sau mai nou (nu e nevoie de `npm install`). Pentru motoarele cu QEMU: `qemu-system-x86_64` (și opțional `qemu-img`).

```sh
npm test
npm start             # http://localhost:8080
npm install && npm run vendor   # opțional: doar pentru a reîmprospăta v86 din web/vendor
```

Verifică dacă linkurile din catalog încă merg: `npm run verify-catalog`.

## Demo public pentru TROMjaro

1. Pune imaginea pe server: `isos/tromjaro.iso` (sau schimbă în `catalog/distros.json` intrarea `iso` în `{ "url": "https://…" }`).
2. Pornește serverul (vezi „Instalare pe server”).
3. Pagina demo este `/demo/tromjaro`. Pe orice alt site o poți încorpora cu:

```html
<script src="https://hublou.exemplu.ro/embed.js" data-distro="tromjaro" data-height="640"></script>
```

Parametri pagină/cadru: `?distro=ID`, `&lang=ro`, `&autostart=1`.

Pentru cadrele încorporate pe alte domenii, setează `EMBED_ANCESTORS` (implicit `*`) și, dacă e nevoie, `ALLOWED_ORIGINS` pentru WebSocket.

## Ajutorul local

Există două implementări cu același protocol și aceleași teste: **Rust** (recomandată: un singur executabil de ~570 KB, fără Node, fără crate-uri externe) și **Node** (de rezervă).

```sh
cd helper-rs && cargo build --release      # rezultat: target/release/hublou-helper
./target/release/hublou-helper doctor      # verifică QEMU, accelerarea și dă comenzile de instalare
./target/release/hublou-helper             # pornește agentul
# rezervă: node helper/hublou-helper.mjs
```

- Ascultă doar pe `127.0.0.1:47800` și acceptă doar `Host` de loopback (protecție la DNS rebinding).
- La prima cerere a unui site, cere confirmarea în terminal (`d`a o dată, `m`ereu, `N`u). Site-urile aprobate se rețin în `~/.config/hublou/allowed.json` (pe Windows: `%APPDATA%\hublou`), listă comună celor două implementări. Poți aproba dinainte cu `--allow-origin https://site.exemplu`. Fără terminal, orice site neaprobat este refuzat.
- Acceptă ISO doar de pe același host ca site-ul care cere; nu citește niciodată căi de pe disc din cereri web.
- Plafonează memoria (`--max-ram-percent`, implicit 60%) și procesoarele; maximum 2 mașini; oprește mașina dacă pagina nu mai trimite semnal de viață timp de 60 s.
- Pe Linux, QEMU primește SIGKILL dacă ajutorul dispare (`PR_SET_PDEATHSIG`), deci nu rămân mașini orfane. Pe Windows și macOS mașinile se opresc la ieșire normală sau după 60 s fără semnal de viață, dar nu și dacă procesul e ucis brusc.
- Ecranul se servește prin portul WebSocket al QEMU, protejat cu o parolă aleatorie de 8 caractere pe sesiune (VNC folosește oricum doar primele 8).
- Accelerare: KVM pe Linux (dacă `/dev/kvm` e accesibil), WHPX pe Windows, HVF pe macOS; altfel TCG (lent). Pe Apple Silicon, un guest x86 rulează doar în TCG.

Limite de browser: Chrome cere permisiunea „acces la rețeaua locală” când un site public vorbește cu `127.0.0.1`; cadrele încorporate primesc permisiunea prin atributul `allow` pus de `embed.js`. Safari blochează `ws://127.0.0.1` din pagini HTTPS: acolo rămâne motorul de server.

## Instalare pe server

Variabile de mediu (toate opționale):

| Variabilă | Implicit | Rol |
|---|---|---|
| `PORT`, `HOST` | `8080`, `0.0.0.0` | adresa de ascultare |
| `ISO_DIR` | `./isos` | unde stau ISO-urile locale |
| `SERVER_MODE` | activ | `0` dezactivează motorul de server |
| `MAX_SESSIONS` | `4` | mașini simultane |
| `SESSION_TTL_MIN` | `20` | durata maximă a unei sesiuni |
| `SESSION_GRACE_SEC` | `90` | cât așteaptă după închiderea paginii |
| `MAX_RAM_MB`, `MAX_CPUS` | `4096`, `2` | plafon per mașină |
| `SCRATCH_GB` | `4` | disc virtual gol (rar) pentru teste de instalare; `0` îl elimină |
| `PER_IP_ACTIVE`, `PER_IP_PER_HOUR` | `1`, `6` | limite per adresă |
| `TRUST_PROXY` | nu | `1` ca să se folosească `X-Forwarded-For` |
| `QEMU_SANDBOX` | nu | `1` activează `-sandbox` din QEMU |
| `QEMU_BIN`, `QEMU_IMG_BIN` | din PATH | căi explicite |
| `ALLOWED_ORIGINS` | gol | origini permise pentru WebSocket, separate prin virgulă |
| `EMBED_ANCESTORS` | `*` | `frame-ancestors` pentru `embed-frame.html` |
| `HELPER_URL` | pagina de versiuni GitHub | linkul „Descarcă ajutorul” |

Sesiunile de server pornesc QEMU cu rețea restricționată (`restrict=on`: fără acces la internet și la rețeaua internă), fără monitor, cu ISO read-only și cu fișiere temporare șterse la sfârșit. Totuși, rulează serverul ca **utilizator fără privilegii**, într-un serviciu systemd cu limite:

```ini
[Service]
User=hublou
ExecStart=/usr/bin/node /opt/hublou/server/server.mjs
Environment=PORT=8080 HOST=127.0.0.1 TRUST_PROXY=1 ISO_DIR=/srv/hublou/isos
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=no
CPUQuota=400%
MemoryMax=12G
TasksMax=512
SupplementaryGroups=kvm
```

În spatele nginx, WebSocket-ul și ISO-ul au nevoie de:

```nginx
location /vnc/ { proxy_pass http://127.0.0.1:8080; proxy_http_version 1.1;
  proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade"; proxy_read_timeout 3600s; }
location /iso/ { proxy_pass http://127.0.0.1:8080; proxy_buffering off; proxy_request_buffering off; }
```

Cum e un serviciu public care pornește procese pe serverul tău, ia în calcul: monitorizare, un host dedicat sau VM pentru sesiuni, și limitarea lățimii de bandă pentru `/iso/`.

## Catalog

`catalog/distros.json`. Sursa ISO poate fi `{ "file": "nume.iso" }` (în `ISO_DIR`), `{ "url": "…" }` sau `{ "resolve": { "indexUrl", "pattern" } }` (găsește cea mai nouă imagine dintr-un index, folosit pentru Alpine și Debian). Câmpul `modes` spune ce motoare sunt permise (`browser`, `helper`, `server`). ISO-urile de pe mirrorurile externe trec prin serverul tău (proxy cu Range), pentru că mirrorurile nu trimit antete CORS; `/api/catalog` nu dezvăluie sursa ISO.

Alt ISO, de pe discul utilizatorului: butonul „ISO propriu” (doar motorul din browser, 32 de biți).

## Dependențe

| Piesă | Cum e acoperită |
|---|---|
| Server HTTP | `node:http` (inclus în Node 24+); **zero pachete npm la rulare** |
| WebSocket | cod propriu, RFC 6455 (`server/websocket.mjs`) |
| Client VNC în browser | cod propriu (`web/rfb.js`, `web/des.js`): nu mai folosim noVNC |
| Ajutor local | Rust, doar biblioteca standard, **zero crate-uri** (`helper-rs/`) |
| Emulator x86 în browser | v86 (BSD-2), fișiere statice în `web/vendor/`, fără descărcări la rulare |
| Hipervizor | QEMU, extern; nu există un înlocuitor realist |

Detalii despre alternativele analizate (qemu-wasm, JSLinux, CheerpX, container2wasm): [docs/ALTERNATIVE.md](ALTERNATIVE.md).

## Structură

```
catalog/distros.json     catalogul
server/                  HTTP, sesiuni QEMU, punte WebSocket↔VNC, websocket.mjs propriu
helper-rs/               ajutorul local în Rust (std-only)
server-rs/               serverul opțional într-un singur binar Rust (std-only; doar ISO-uri locale sau URL direct)
helper/hublou-helper.mjs ajutorul local în Node (rezervă)
shared/qemu.mjs          linia de comandă QEMU și accelerarea (server și ajutorul Node)
web/                     interfața: galerie, player, motoare, rfb.js, des.js, demo, embed, 8 limbi
web/vendor/v86/          v86 + BIOS-uri (vezi NOTICE)
test/                    teste node:test; rfb-mock.mjs = server RFB de probă; fake-qemu.mjs
tools/                   vendor.mjs, verify-catalog.mjs
docs/ALTERNATIVE.md      soluții alternative cercetate
docs/DEPLOY.md, deploy/  instalare pe server (systemd, Caddy, Docker)
```

## Server Rust (opțional)

`cargo build --release --manifest-path server-rs/Cargo.toml`, apoi rulezi `server-rs/target/release/hublou-server` din rădăcina depozitului (aceleași variabile de mediu ca serverul Node). Un singur binar de ~570 KB, fără Node și fără crate-uri. Diferențe: servește doar ISO-uri locale (`iso.file`) sau URL-uri directe (`iso.url`, pe care QEMU le citește singur, cu TLS propriu); nu rezolvă intrările cu index (Alpine, Debian) și nu are proxy pentru motorul din browser. Tunelul VNC trimite baiții direct către WebSocket-ul propriu al QEMU, protejat cu parolă pe sesiune. Pentru catalogul complet rămâne serverul Node.

## Teste

```sh
cargo build --release --manifest-path helper-rs/Cargo.toml   # opțional: activează și testul ajutorului Rust
npm test                                                     # Node: server, WebSocket, DES, RFB, ajutoare
cargo test --manifest-path helper-rs/Cargo.toml              # Rust: JSON, argumente QEMU, utilitare
```

Interfața completă a fost verificată în Chrome cu QEMU real pe motoarele „server” și „ajutor local” (`test/e2e-ui.py`, manual): starea „Rulează”, ecranul desenat în canvas, butoanele Ctrl+Alt+Del, Sunet, Lipește text, Captură, Ecran complet, fără erori în consolă.

Clientul RFB este verificat pe un server RFB de probă (autentificare VNC, Raw, Hextile, CopyRect, cursor, redimensionare, tastatură, mouse) și, o dată, în Chrome peste WebSocket real (`node test/e2e-rfb-server.mjs`).

## Stare și limite cunoscute

- Verificat: testele automate de mai sus; pornirea reală a Tiny Core în motorul din browser; **QEMU 8.2 real** (Ubuntu), atât prin motorul de server, cât și prin ajutorul Rust (ISO citit prin HTTP Range de pe server), cu clientul RFB propriu, care afișează meniul de boot (peste 80.000 de pixeli desenați, fără erori). Pe Debian/Ubuntu ajutorul are nevoie de pachetul `qemu-block-extra` (driverul `http`); fără el, ajutorul spune explicit asta. **TROMjaro 2026.11.28** (6,0 GB, imaginea oficială de pe archive.org) a fost pornit din `isos/tromjaro.iso` prin serverul Rust: după ~3,5 minute (emulare TCG, fără KVM) a apărut configurarea inițială, iar după tastarea fusului orar și câteva Enter, desktopul cu instalatorul; tastatura și cursorul funcționează prin clientul RFB propriu. Fluxul public al demo-ului (pagina `/demo/tromjaro.html` → ajutor Rust → QEMU citind ISO-ul prin HTTP Range de pe server) a dus TROMjaro, cu 4096 MB RAM, la același ecran „Initial Setup” al sesiunii live; pagina arată o indicație în 8 limbi despre cum se răspunde. Neverificat: sunetul cu un guest care chiar emite sunet, accelerarea KVM/WHPX/HVF (aici doar TCG, deci mult mai lent decât pe o mașină reală), ajutorul local cu TROMjaro (doar cu Tiny Core).
- Promptul de aprobare din terminal (`d/m/N`) nu e acoperit de teste automate (cere un terminal interactiv).
- v86: rețea doar HTTP(S) prin adaptorul `fetch` al lui v86 (supusă CORS; fără ping/SSH/UDP) și nu poate rula 64 de biți.
- Sunet în motoarele VNC: extensia audio QEMU (PCM S16 stereo) este implementată în client și în argumentele QEMU (`-audiodev none` + `audiodev=` la `-vnc`), verificată doar cu servere de probă, nu cu QEMU real. Butonul „Lipește text” tastează clipboard-ul în VM (fără agent în guest). Motorul din browser nu are sunet.
- Pentru Windows și macOS, ajutorul Rust se compilează în CI, dar nu a fost rulat acolo.

## Boot direct (fără prompturi de primă pornire)

O intrare din `catalog/distros.json` poate avea `"boot": {"kernel", "initrd", "append"}` (căi din ISO; `{label}` = eticheta volumului).
Serverul extrage nucleul și initrd din ISO (cititor ISO9660/Joliet propriu, cache în `BOOT_CACHE`) și pornește QEMU cu `-kernel/-initrd/-append`,
ISO-ul rămânând atașat ca CD. Pentru TROMjaro, `systemd.condition-first-boot=no` elimină promptul „Initial Setup" (verificat: desktopul apare fără nicio tastă).
Helperul local (Node) face aceeași extragere cu `qemu-img` (`HUBLOU_CACHE`), deci are nevoie de `qemu-img`; fără el, pornește normal.
Serverul Rust aplică boot direct doar pentru ISO-uri locale (`iso.file`).

## Accelerare hardware și sunet

- **Accelerare:** KVM (Linux), HVF (macOS Intel) și WHPX (Windows) sunt *verificate efectiv* la pornire (QEMU pornește o mașină goală cu acceleratorul respectiv); dacă nu merge, se afișează motivul și remedierea, iar TCG rămâne rezerva. Modelul CPU urmează acceleratorul (`host` pe KVM/HVF, bază x86-64-v2 pe WHPX, `max` pe TCG). `hublou-helper doctor` și `/ping` (`accelPlan`, `accelIssues`) arată starea. Pe Apple Silicon oaspeții x86 rulează doar prin TCG.
- **Sunet:** helperul local folosește backendul nativ al platformei (PipeWire/PulseAudio/ALSA, CoreAudio, WASAPI/DirectSound) dacă QEMU îl are; dacă pornirea cu el eșuează, trece automat pe sunet prin VNC (butonul „Sound” din pagină, redat cu Web Audio). Serverul trimite mereu sunetul prin VNC. `HUBLOU_AUDIO=vnc` forțează VNC, `HUBLOU_AUDIO=<driver>` forțează un driver.

## Internet și persistență

- **Internet în desktopul pornit:** în helperul local oaspetele are acces la internet prin NAT (QEMU `-nic user`); caseta „Internet” din pagină îl poate opri. Pe server, rețeaua oaspeților e `restrict` (fără ieșire) implicit; `NET_MODE=internet` îi dă internet, `NET_MODE=none` îl oprește. Atenție: în modul `internet`, oaspetele ajunge și la gazda serverului prin gateway-ul NAT (10.0.2.2), deci pune serverul într-o rețea izolată.
- **Salvarea modificărilor (helper local, Node):** caseta „Salvează modificările” atașează un disc qcow2 persistent (în `~/.config/hublou/states/`, izolat per site și distribuție) iar butonul „Salvează acum” face un instantaneu complet al mașinii (RAM, dispozitive, disc) cu `savevm`. Starea se detectează după repornirea calculatorului (`qemu-img snapshot -l`) și pagina oferă *Reia starea salvată* sau *Pornește de la zero*; starea poate fi ștearsă. Reluarea cere aceeași configurație (ISO, RAM, CPU); cu modelul CPU `host` (KVM/HVF) starea nu se poate relua pe emulare. Nu e disponibilă în helperul Rust și nici pe server (nu are conturi de utilizator).
