[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="cs">

# HUBLOU

**Vyzkoušejte libovolnou distribuci Linuxu v prohlížeči nebo nativně na vlastním počítači.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU spouští obrazy ISO Linuxu přímo z webové stránky: v prohlížeči (WebAssembly), na vašem počítači pomocí malého místního pomocníka s hardwarovou akcelerací (KVM, WHPX, HVF) nebo na serveru. Svobodný software napsaný metodou „clean-room“, bez vnějších závislostí za běhu.

## Funkce

- V prohlížeči: 32bitové distribuce běží lokálně přes WebAssembly (v86).
- Nativní rychlost: místní pomocník spustí QEMU s KVM, WHPX nebo HVF a ISO čte z webu podle potřeby.
- Serverový režim: QEMU na serveru, obraz a zvuk se přenášejí do prohlížeče.
- Zvuk, přístup k internetu a vkládání textu v běžící ploše.
- Ukládání změn: snímek celého stroje, později jej lze obnovit, nebo začít znovu.
- Přímé zavedení (bez dotazů při prvním spuštění) a 27 jazyků rozhraní.

## Rychlý start

1. Otevřete ukázkovou stránku a vyberte distribuci (například TROMjaro).
2. Pro 64bitové systémy nainstalujte místního pomocníka z Releases a schvalte web.
3. Stiskněte Spustit. Volitelně zapněte Internet a ukládání změn.

## Odkazy

- [Živá ukázka](https://chiuta.github.io/HUBLOU/)
- [Prezentační stránka](https://chiuta.github.io/HUBLOU/about/?lang=cs)
- [Stáhnout pomocníka](https://github.com/chiuta/HUBLOU/releases/latest)
- [Otevřít v Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Technická dokumentace](docs/TECHNICAL.en.md)

Licence: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
