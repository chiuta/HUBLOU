[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="bg">

# HUBLOU

**Опитайте всяка Linux дистрибуция в браузъра или нативно на собствения си компютър.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU стартира ISO образи на Linux директно от уеб страница: в браузъра (WebAssembly), на вашия компютър чрез малък локален помощник с хардуерно ускорение (KVM, WHPX, HVF) или на сървър. Свободен софтуер, написан по метода „clean-room“, без външни зависимости по време на работа.

## Възможности

- В браузъра: 32-битовите дистрибуции работят локално чрез WebAssembly (v86).
- Нативна скорост: локалният помощник стартира QEMU с KVM, WHPX или HVF и чете ISO от мрежата при нужда.
- Сървърен режим: QEMU на сървър, образът и звукът се предават към браузъра.
- Звук, достъп до интернет и поставяне на текст в работещия работен плот.
- Запазване на промените: снимка на цялата машина, която може да се възобнови по-късно или да започнете отначало.
- Директно зареждане (без въпроси при първо стартиране) и 27 езика на интерфейса.

## Бърз старт

1. Отворете демо страницата и изберете дистрибуция (например TROMjaro).
2. За 64-битови системи инсталирайте локалния помощник от Releases и одобрете сайта.
3. Натиснете Старт. По желание включете Интернет и запазване на промените.

## Връзки

- [Демо на живо](https://chiuta.github.io/HUBLOU/)
- [Страница за представяне](https://chiuta.github.io/HUBLOU/about/?lang=bg)
- [Изтегляне на помощника](https://github.com/chiuta/HUBLOU/releases/latest)
- [Отваряне в Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Техническа документация](docs/TECHNICAL.en.md)

Лиценз: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
