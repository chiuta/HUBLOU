[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="sq">

# HUBLOU

**Provoni çdo shpërndarje Linux në shfletues ose në mënyrë vendase në kompjuterin tuaj.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU nis imazhe ISO të Linux-it drejtpërdrejt nga një faqe uebi: në shfletues (WebAssembly), në kompjuterin tuaj përmes një ndihmësi të vogël lokal me përshpejtim hardueri (KVM, WHPX, HVF), ose në një server. Softuer i lirë, i shkruar me metodën «clean-room», pa varësi të jashtme gjatë ekzekutimit.

## Veçoritë

- Në shfletues: shpërndarjet 32-bitëshe ekzekutohen lokalisht me WebAssembly (v86).
- Shpejtësi vendase: një ndihmës lokal nis QEMU-n me KVM, WHPX ose HVF dhe e lexon ISO-n nga uebi sipas nevojës.
- Mënyra server: QEMU në një server, ndërsa ekrani dhe zëri transmetohen te shfletuesi.
- Zë, qasje në internet dhe ngjitje teksti në desktopin që po ekzekutohet.
- Ruajtja e ndryshimeve: fotografi e gjithë makinës, që mund të rifillohet më vonë ose të nisni nga e para.
- Nisje e drejtpërdrejtë (pa pyetje në nisjen e parë) dhe 27 gjuhë për ndërfaqen.

## Fillim i shpejtë

1. Hapni faqen demo dhe zgjidhni një shpërndarje (për shembull TROMjaro).
2. Për sistemet 64-bitëshe, instaloni ndihmësin lokal nga Releases dhe miratoni sajtin.
3. Shtypni Nis. Si zgjedhje, aktivizoni Internetin dhe Ruajtjen e ndryshimeve.

## Lidhje

- [Demo drejtpërdrejt](https://chiuta.github.io/HUBLOU/)
- [Faqja e prezantimit](https://chiuta.github.io/HUBLOU/about/?lang=sq)
- [Shkarko ndihmësin](https://github.com/chiuta/HUBLOU/releases/latest)
- [Hap në Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Dokumentacioni teknik](docs/TECHNICAL.en.md)

Licenca: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
