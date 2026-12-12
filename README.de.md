[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="de">

# HUBLOU

**Probieren Sie jede Linux-Distribution im Browser oder nativ auf Ihrem eigenen Rechner aus.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU startet Linux-ISO-Abbilder direkt aus einer Webseite: im Browser (WebAssembly), auf Ihrem Computer über einen kleinen lokalen Helfer mit Hardwarebeschleunigung (KVM, WHPX, HVF) oder auf einem Server. Freie Software, im Clean-Room-Verfahren geschrieben, ohne externe Laufzeitabhängigkeiten.

## Funktionen

- Im Browser: 32-Bit-Distributionen laufen lokal mit WebAssembly (v86).
- Native Geschwindigkeit: Ein lokaler Helfer startet QEMU mit KVM, WHPX oder HVF und liest das ISO bei Bedarf aus dem Web.
- Servermodus: QEMU auf einem Server, Bild und Ton werden in den Browser übertragen.
- Ton, Internetzugang und Texteinfügen im laufenden Desktop.
- Änderungen speichern: Momentaufnahme der ganzen Maschine, später fortsetzen oder neu starten.
- Direktstart (ohne Erststart-Abfragen) und 27 Oberflächensprachen.

## Schnellstart

1. Öffnen Sie die Demoseite und wählen Sie eine Distribution (zum Beispiel TROMjaro).
2. Für 64-Bit-Systeme installieren Sie den lokalen Helfer aus den Releases und genehmigen die Seite.
3. Klicken Sie auf Start. Auf Wunsch aktivieren Sie Internet und Änderungen speichern.

## Links

- [Live-Demo](https://chiuta.github.io/HUBLOU/)
- [Präsentationsseite](https://chiuta.github.io/HUBLOU/about/?lang=de)
- [Helfer herunterladen](https://github.com/chiuta/HUBLOU/releases/latest)
- [In Codespaces öffnen](https://codespaces.new/chiuta/HUBLOU)
- [Technische Dokumentation](docs/TECHNICAL.en.md)

Lizenz: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
