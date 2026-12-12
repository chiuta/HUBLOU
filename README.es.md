[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="es">

# HUBLOU

**Prueba cualquier distribución de Linux en tu navegador o de forma nativa en tu equipo.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU arranca imágenes ISO de Linux directamente desde una página web: en el navegador (WebAssembly), en tu ordenador mediante un pequeño asistente local con aceleración por hardware (KVM, WHPX, HVF) o en un servidor. Software libre, escrito «clean-room», sin dependencias externas en tiempo de ejecución.

## Características

- En el navegador: las distribuciones de 32 bits se ejecutan en local con WebAssembly (v86).
- Velocidad nativa: un asistente local inicia QEMU con KVM, WHPX o HVF y lee la ISO de la web bajo demanda.
- Modo servidor: QEMU en un servidor, con pantalla y sonido transmitidos al navegador.
- Sonido, acceso a Internet y pegado de texto en el escritorio en ejecución.
- Guardar los cambios: instantánea de toda la máquina para reanudarla más tarde o empezar de cero.
- Arranque directo (sin preguntas de primer arranque) y 27 idiomas de interfaz.

## Inicio rápido

1. Abre la página de demostración y elige una distribución (por ejemplo, TROMjaro).
2. Para sistemas de 64 bits, instala el asistente local desde Releases y aprueba el sitio.
3. Pulsa Iniciar. Si quieres, activa Internet y Guardar los cambios.

## Enlaces

- [Demostración en línea](https://chiuta.github.io/HUBLOU/)
- [Página de presentación](https://chiuta.github.io/HUBLOU/about/?lang=es)
- [Descargar el asistente](https://github.com/chiuta/HUBLOU/releases/latest)
- [Abrir en Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Documentación técnica](docs/TECHNICAL.en.md)

Licencia: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
