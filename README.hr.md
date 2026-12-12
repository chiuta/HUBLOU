[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="hr">

# HUBLOU

**Isprobajte bilo koju Linux distribuciju u pregledniku ili izvorno na vlastitom računalu.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU pokreće Linux ISO slike izravno s web-stranice: u pregledniku (WebAssembly), na vašem računalu putem malog lokalnog pomoćnika s hardverskim ubrzanjem (KVM, WHPX, HVF) ili na poslužitelju. Slobodan softver napisan metodom „clean-room”, bez vanjskih ovisnosti tijekom rada.

## Mogućnosti

- U pregledniku: 32-bitne distribucije rade lokalno putem WebAssemblyja (v86).
- Izvorna brzina: lokalni pomoćnik pokreće QEMU s KVM-om, WHPX-om ili HVF-om i čita ISO s weba prema potrebi.
- Poslužiteljski način: QEMU na poslužitelju, slika i zvuk prenose se u preglednik.
- Zvuk, pristup internetu i lijepljenje teksta u pokrenutoj radnoj površini.
- Spremanje promjena: snimka cijelog stroja koju možete kasnije nastaviti ili početi ispočetka.
- Izravno pokretanje (bez pitanja pri prvom pokretanju) i 27 jezika sučelja.

## Brzi početak

1. Otvorite demo stranicu i odaberite distribuciju (na primjer TROMjaro).
2. Za 64-bitne sustave instalirajte lokalnog pomoćnika iz Releases i odobrite web-mjesto.
3. Pritisnite Pokreni. Po želji uključite Internet i spremanje promjena.

## Poveznice

- [Demo uživo](https://chiuta.github.io/HUBLOU/)
- [Stranica za predstavljanje](https://chiuta.github.io/HUBLOU/about/?lang=hr)
- [Preuzmi pomoćnika](https://github.com/chiuta/HUBLOU/releases/latest)
- [Otvori u Codespacesu](https://codespaces.new/chiuta/HUBLOU)
- [Tehnička dokumentacija](docs/TECHNICAL.en.md)

Licencija: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
