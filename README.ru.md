[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="ru">

# HUBLOU

**Попробуйте любой дистрибутив Linux в браузере или нативно на своём компьютере.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU запускает образы ISO Linux прямо с веб-страницы: в браузере (WebAssembly), на вашем компьютере через небольшой локальный помощник с аппаратным ускорением (KVM, WHPX, HVF) или на сервере. Свободное программное обеспечение, написанное методом «clean-room», без внешних зависимостей во время работы.

## Возможности

- В браузере: 32-разрядные дистрибутивы работают локально через WebAssembly (v86).
- Нативная скорость: локальный помощник запускает QEMU с KVM, WHPX или HVF и читает ISO из сети по мере необходимости.
- Серверный режим: QEMU на сервере, изображение и звук передаются в браузер.
- Звук, доступ в интернет и вставка текста в запущенном рабочем столе.
- Сохранение изменений: снимок всей машины, который можно восстановить позже, или запуск с нуля.
- Прямая загрузка (без вопросов первого запуска) и 27 языков интерфейса.

## Быстрый старт

1. Откройте демо-страницу и выберите дистрибутив (например, TROMjaro).
2. Для 64-разрядных систем установите локального помощника из Releases и одобрите сайт.
3. Нажмите «Запустить». При желании включите Интернет и сохранение изменений.

## Ссылки

- [Живая демонстрация](https://chiuta.github.io/HUBLOU/)
- [Страница презентации](https://chiuta.github.io/HUBLOU/about/?lang=ru)
- [Скачать помощника](https://github.com/chiuta/HUBLOU/releases/latest)
- [Открыть в Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Техническая документация](docs/TECHNICAL.en.md)

Лицензия: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
