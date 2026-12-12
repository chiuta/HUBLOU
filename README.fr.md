[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="fr">

# HUBLOU

**Essayez n’importe quelle distribution Linux dans votre navigateur, ou en natif sur votre machine.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU démarre des images ISO Linux directement depuis une page web : dans le navigateur (WebAssembly), sur votre ordinateur grâce à un petit assistant local avec accélération matérielle (KVM, WHPX, HVF), ou sur un serveur. Logiciel libre, écrit en « clean-room », sans dépendance externe à l’exécution.

## Fonctionnalités

- Dans le navigateur : les distributions 32 bits s’exécutent localement avec WebAssembly (v86).
- Vitesse native : un assistant local lance QEMU avec KVM, WHPX ou HVF et lit l’ISO sur le web à la demande.
- Mode serveur : QEMU sur un serveur, écran et son diffusés vers le navigateur.
- Son, accès à Internet et collage de texte dans le bureau en cours d’exécution.
- Enregistrer les modifications : instantané de toute la machine, repris plus tard ou redémarrage à zéro.
- Démarrage direct (sans questions de premier démarrage) et 27 langues d’interface.

## Démarrage rapide

1. Ouvrez la page de démo et choisissez une distribution (par exemple TROMjaro).
2. Pour les systèmes 64 bits, installez l’assistant local depuis les Releases et approuvez le site.
3. Cliquez sur Démarrer. Activez au besoin Internet et l’enregistrement des modifications.

## Liens

- [Démo en ligne](https://chiuta.github.io/HUBLOU/)
- [Page de présentation](https://chiuta.github.io/HUBLOU/about/?lang=fr)
- [Télécharger l’assistant](https://github.com/chiuta/HUBLOU/releases/latest)
- [Ouvrir dans Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Documentation technique](docs/TECHNICAL.en.md)

Licence : Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
