[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="it">

# HUBLOU

**Prova qualsiasi distribuzione Linux nel browser, o in modo nativo sul tuo computer.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU avvia immagini ISO di Linux direttamente da una pagina web: nel browser (WebAssembly), sul tuo computer tramite un piccolo assistente locale con accelerazione hardware (KVM, WHPX, HVF), oppure su un server. Software libero, scritto in modalità clean-room, senza dipendenze esterne in esecuzione.

## Funzionalità

- Nel browser: le distribuzioni a 32 bit girano in locale con WebAssembly (v86).
- Velocità nativa: un assistente locale avvia QEMU con KVM, WHPX o HVF e legge l’ISO dal web su richiesta.
- Modalità server: QEMU su un server, con schermo e audio trasmessi al browser.
- Audio, accesso a Internet e incolla del testo nel desktop in esecuzione.
- Salva le modifiche: istantanea dell’intera macchina, ripresa più tardi o avvio da zero.
- Avvio diretto (senza richieste al primo avvio) e 27 lingue per l’interfaccia.

## Avvio rapido

1. Apri la pagina demo e scegli una distribuzione (ad esempio TROMjaro).
2. Per i sistemi a 64 bit, installa l’assistente locale dalle Releases e approva il sito.
3. Premi Avvia. Se vuoi, attiva Internet e il salvataggio delle modifiche.

## Collegamenti

- [Demo online](https://chiuta.github.io/HUBLOU/)
- [Pagina di presentazione](https://chiuta.github.io/HUBLOU/about/?lang=it)
- [Scarica l’assistente](https://github.com/chiuta/HUBLOU/releases/latest)
- [Apri in Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Documentazione tecnica](docs/TECHNICAL.en.md)

Licenza: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
