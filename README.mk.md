[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="mk">

# HUBLOU

**Пробајте која било Linux дистрибуција во прелистувачот или природно на сопствениот компјутер.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU стартува Linux ISO слики директно од веб-страница: во прелистувачот (WebAssembly), на вашиот компјутер преку мал локален помошник со хардверско забрзување (KVM, WHPX, HVF) или на сервер. Слободен софтвер, напишан по методот „clean-room“, без надворешни зависности при работа.

## Можности

- Во прелистувачот: 32-битните дистрибуции работат локално преку WebAssembly (v86).
- Природна брзина: локалниот помошник го стартува QEMU со KVM, WHPX или HVF и го чита ISO од мрежата по потреба.
- Серверски режим: QEMU на сервер, сликата и звукот се пренесуваат во прелистувачот.
- Звук, пристап до интернет и залепување текст во стартуваната работна површина.
- Зачувување на промени: снимка на целата машина што можете да ја продолжите подоцна или да почнете одново.
- Директно подигање (без прашања при прво стартување) и 27 јазици на интерфејсот.

## Брз почеток

1. Отворете ја демо страницата и изберете дистрибуција (на пример TROMjaro).
2. За 64-битни системи, инсталирајте го локалниот помошник од Releases и одобрете го сајтот.
3. Притиснете Стартувај. По желба вклучете Интернет и зачувување на промените.

## Врски

- [Демо во живо](https://chiuta.github.io/HUBLOU/)
- [Страница за претставување](https://chiuta.github.io/HUBLOU/about/?lang=mk)
- [Преземи го помошникот](https://github.com/chiuta/HUBLOU/releases/latest)
- [Отвори во Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Техничка документација](docs/TECHNICAL.en.md)

Лиценца: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
