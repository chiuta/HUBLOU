[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="sr">

# HUBLOU

**Испробајте било коју Linux дистрибуцију у прегледачу или изворно на свом рачунару.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU покреће Linux ISO слике директно са веб-странице: у прегледачу (WebAssembly), на вашем рачунару помоћу малог локалног помоћника са хардверским убрзањем (KVM, WHPX, HVF) или на серверу. Слободан софтвер, написан методом „clean-room“, без спољних зависности током рада.

## Могућности

- У прегледачу: 32-битне дистрибуције раде локално преко WebAssembly-ја (v86).
- Изворна брзина: локални помоћник покреће QEMU са KVM, WHPX или HVF и чита ISO са веба по потреби.
- Серверски режим: QEMU на серверу, слика и звук се преносе у прегледач.
- Звук, приступ интернету и убацивање текста у покренутој радној површини.
- Чување измена: снимак целе машине који можете касније наставити или почети испочетка.
- Директно покретање (без питања при првом покретању) и 27 језика интерфејса.

## Брзи почетак

1. Отворите демо страницу и изаберите дистрибуцију (на пример TROMjaro).
2. За 64-битне системе инсталирајте локалног помоћника из Releases и одобрите сајт.
3. Притисните Покрени. По жељи укључите Интернет и чување измена.

## Везе

- [Демо уживо](https://chiuta.github.io/HUBLOU/)
- [Страница за представљање](https://chiuta.github.io/HUBLOU/about/?lang=sr)
- [Преузми помоћника](https://github.com/chiuta/HUBLOU/releases/latest)
- [Отвори у Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Техничка документација](docs/TECHNICAL.en.md)

Лиценца: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
