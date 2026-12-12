[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="ro">

# HUBLOU

**Încearcă orice distribuție Linux în browser sau nativ, pe propriul calculator.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU pornește imagini ISO Linux direct dintr-o pagină web: în browser (WebAssembly), pe calculatorul tău printr-un mic ajutor local cu accelerare hardware (KVM, WHPX, HVF) sau pe un server. Software liber, scris clean-room, fără dependențe externe la rulare.

## Funcții

- În browser: distribuțiile pe 32 de biți rulează local cu WebAssembly (v86).
- Viteză nativă: un ajutor local pornește QEMU cu KVM, WHPX sau HVF și citește ISO-ul de pe web, la cerere.
- Mod server: QEMU pe un server, cu ecranul și sunetul transmise în browser.
- Sunet, acces la internet și lipire de text în desktopul pornit.
- Salvarea modificărilor: instantaneu al întregii mașini, reluat mai târziu sau pornire de la zero.
- Boot direct (fără prompturi de primă pornire) și 27 de limbi pentru interfață.

## Pornire rapidă

1. Deschide pagina demo și alege o distribuție (de exemplu TROMjaro).
2. Pentru sistemele pe 64 de biți, instalează ajutorul local din Releases și aprobă site-ul.
3. Apasă Pornește. Opțional, activează Internet și Salvarea modificărilor.

## Legături

- [Demo online](https://chiuta.github.io/HUBLOU/)
- [Pagina de prezentare](https://chiuta.github.io/HUBLOU/about/?lang=ro)
- [Descarcă ajutorul](https://github.com/chiuta/HUBLOU/releases/latest)
- [Deschide în Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Documentație tehnică](docs/TECHNICAL.ro.md)

Licență: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
