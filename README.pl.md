[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="pl">

# HUBLOU

**Wypróbuj dowolną dystrybucję Linuksa w przeglądarce lub natywnie na własnym komputerze.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU uruchamia obrazy ISO Linuksa prosto ze strony internetowej: w przeglądarce (WebAssembly), na Twoim komputerze za pomocą niewielkiego lokalnego pomocnika ze sprzętowym przyspieszeniem (KVM, WHPX, HVF) lub na serwerze. Wolne oprogramowanie napisane metodą „clean-room”, bez zewnętrznych zależności w czasie działania.

## Funkcje

- W przeglądarce: dystrybucje 32-bitowe działają lokalnie dzięki WebAssembly (v86).
- Natywna szybkość: lokalny pomocnik uruchamia QEMU z KVM, WHPX lub HVF i czyta ISO z sieci w miarę potrzeby.
- Tryb serwerowy: QEMU na serwerze, obraz i dźwięk przesyłane do przeglądarki.
- Dźwięk, dostęp do internetu i wklejanie tekstu w uruchomionym pulpicie.
- Zapisywanie zmian: migawka całej maszyny, którą można później wznowić lub zacząć od nowa.
- Bezpośredni rozruch (bez pytań przy pierwszym uruchomieniu) i 27 języków interfejsu.

## Szybki start

1. Otwórz stronę demo i wybierz dystrybucję (na przykład TROMjaro).
2. W przypadku systemów 64-bitowych zainstaluj lokalnego pomocnika z Releases i zatwierdź witrynę.
3. Naciśnij Uruchom. Opcjonalnie włącz Internet i zapisywanie zmian.

## Odnośniki

- [Demo na żywo](https://chiuta.github.io/HUBLOU/)
- [Strona prezentacyjna](https://chiuta.github.io/HUBLOU/about/?lang=pl)
- [Pobierz pomocnika](https://github.com/chiuta/HUBLOU/releases/latest)
- [Otwórz w Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Dokumentacja techniczna](docs/TECHNICAL.en.md)

Licencja: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
