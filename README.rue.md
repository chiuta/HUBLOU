[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="rue">

# HUBLOU

**Спробуйте будь-яку дістрібуцію Linux в браузері або нативно на властнім компʼутері.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU стартує ISO образы Linux просто з веб-сторінкы: в браузері (WebAssembly), на вашім компʼутері через малого локалного помічника з апаратным пріспішіньом (KVM, WHPX, HVF) або на серверi. Вільне програмне забезпечіня, написане методом «clean-room», без зовнішнїх залежностей під час роботы.

## Можности

- В браузері: 32-бітны дістрібуції ходять локално через WebAssembly (v86).
- Нативна скорость: локалный помічник стартує QEMU з KVM, WHPX або HVF і чітать ISO з веба подля потребы.
- Серверный режім: QEMU на серверї, образ і звук ся передавають до браузера.
- Звук, доступ до інтернету і вкладаня тексту в стартованім робочім столї.
- Зберіганя змін: снімок цілой машины, котрый можна пізнїше обновити, або почати знова.
- Прямый старт (без вопросів першого стартованя) і 27 языків інтерфейсу.

## Скорый початок

1. Одкрийте демо-сторінку і выберьте дістрібуцію (напр. TROMjaro).
2. Про 64-бітны сістемы встановте локалного помічника з Releases і схвалте сайт.
3. Тисньте «Стартовати». Подля желаня включте Інтернет і зберіганя змін.

## Одкликы

- [Жива демонстрація](https://chiuta.github.io/HUBLOU/)
- [Сторінка презентації](https://chiuta.github.io/HUBLOU/about/?lang=rue)
- [Загрузити помічника](https://github.com/chiuta/HUBLOU/releases/latest)
- [Одкрити в Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Технічна документація](docs/TECHNICAL.en.md)

Ліцензія: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
