[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="en">

# HUBLOU

**Try any Linux distribution in your browser, or natively on your own machine.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU boots Linux ISO images straight from a web page: in the browser (WebAssembly), on your own computer through a small local helper with hardware acceleration (KVM, WHPX, HVF), or on a server. Free software, written clean-room, with no external runtime dependencies.

## Features

- In the browser: 32-bit distributions run locally with WebAssembly (v86).
- Native speed: a local helper starts QEMU with KVM, WHPX or HVF and reads the ISO from the web on demand.
- Server mode: QEMU on a server, with screen and sound streamed to the browser.
- Sound, internet access and text paste inside the running desktop.
- Save changes: snapshot the whole machine and resume it later, or start fresh.
- Direct boot (no first-boot prompts) and 27 interface languages.

## Quick start

1. Open the demo page and pick a distribution (for example TROMjaro).
2. For 64-bit systems, install the local helper from Releases and approve the site.
3. Press Start. Optionally turn on Internet and Save changes.

## Links

- [Live demo](https://chiuta.github.io/HUBLOU/)
- [Presentation page](https://chiuta.github.io/HUBLOU/about/?lang=en)
- [Download the helper](https://github.com/chiuta/HUBLOU/releases/latest)
- [Open in Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Technical documentation](docs/TECHNICAL.en.md)

License: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>

## Calitate și securitate

- `npm test` și verificările `cargo`: nerulate (mașină supraîncărcată).

- Raportarea vulnerabilităților: vezi [SECURITY.md](SECURITY.md) (alexio@trom.tf).
- Dependențele sunt urmărite de Dependabot (`.github/dependabot.yml`); actualizările de versiune majoră sunt excluse automat.
- Licență: Apache-2.0.
