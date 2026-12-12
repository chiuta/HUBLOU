[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="uk">

# HUBLOU

**Спробуйте будь-який дистрибутив Linux у браузері або нативно на власному комп’ютері.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU запускає образи ISO Linux прямо з вебсторінки: у браузері (WebAssembly), на вашому комп’ютері через невеликий локальний помічник з апаратним прискоренням (KVM, WHPX, HVF) або на сервері. Вільне програмне забезпечення, написане за методом «clean-room», без зовнішніх залежностей під час роботи.

## Можливості

- У браузері: 32-бітні дистрибутиви працюють локально через WebAssembly (v86).
- Нативна швидкість: локальний помічник запускає QEMU з KVM, WHPX або HVF і читає ISO з вебу за потреби.
- Серверний режим: QEMU на сервері, зображення та звук передаються в браузер.
- Звук, доступ до інтернету та вставлення тексту в запущеному робочому столі.
- Збереження змін: знімок усієї машини, який можна відновити пізніше, або запуск з нуля.
- Прямий запуск (без запитів першого запуску) та 27 мов інтерфейсу.

## Швидкий старт

1. Відкрийте демосторінку та виберіть дистрибутив (наприклад, TROMjaro).
2. Для 64-бітних систем установіть локального помічника з Releases і схваліть сайт.
3. Натисніть «Запустити». За бажання ввімкніть Інтернет і збереження змін.

## Посилання

- [Жива демонстрація](https://chiuta.github.io/HUBLOU/)
- [Сторінка презентації](https://chiuta.github.io/HUBLOU/about/?lang=uk)
- [Завантажити помічника](https://github.com/chiuta/HUBLOU/releases/latest)
- [Відкрити в Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Технічна документація](docs/TECHNICAL.en.md)

Ліцензія: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
