[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="sk">

# HUBLOU

**Vyskúšajte ľubovoľnú distribúciu Linuxu v prehliadači alebo natívne na vlastnom počítači.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU spúšťa obrazy ISO Linuxu priamo z webovej stránky: v prehliadači (WebAssembly), na vašom počítači cez malého lokálneho pomocníka s hardvérovou akceleráciou (KVM, WHPX, HVF) alebo na serveri. Slobodný softvér napísaný metódou „clean-room“, bez externých závislostí pri behu.

## Funkcie

- V prehliadači: 32-bitové distribúcie bežia lokálne cez WebAssembly (v86).
- Natívna rýchlosť: lokálny pomocník spustí QEMU s KVM, WHPX alebo HVF a ISO číta z webu podľa potreby.
- Serverový režim: QEMU na serveri, obraz a zvuk sa prenášajú do prehliadača.
- Zvuk, prístup na internet a vkladanie textu v spustenej ploche.
- Ukladanie zmien: snímka celého stroja, neskôr ju možno obnoviť alebo začať odznova.
- Priame zavedenie (bez otázok pri prvom spustení) a 27 jazykov rozhrania.

## Rýchly štart

1. Otvorte ukážkovú stránku a vyberte distribúciu (napríklad TROMjaro).
2. Pre 64-bitové systémy nainštalujte lokálneho pomocníka z Releases a schváľte stránku.
3. Stlačte Spustiť. Voliteľne zapnite Internet a ukladanie zmien.

## Odkazy

- [Živá ukážka](https://chiuta.github.io/HUBLOU/)
- [Prezentačná stránka](https://chiuta.github.io/HUBLOU/about/?lang=sk)
- [Stiahnuť pomocníka](https://github.com/chiuta/HUBLOU/releases/latest)
- [Otvoriť v Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Technická dokumentácia](docs/TECHNICAL.en.md)

Licencia: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
