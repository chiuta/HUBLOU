[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="pt">

# HUBLOU

**Experimente qualquer distribuição Linux no navegador ou de forma nativa no seu computador.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

O HUBLOU inicia imagens ISO de Linux diretamente a partir de uma página web: no navegador (WebAssembly), no seu computador através de um pequeno assistente local com aceleração por hardware (KVM, WHPX, HVF) ou num servidor. Software livre, escrito em «clean-room», sem dependências externas em execução.

## Funcionalidades

- No navegador: as distribuições de 32 bits correm localmente com WebAssembly (v86).
- Velocidade nativa: um assistente local inicia o QEMU com KVM, WHPX ou HVF e lê a ISO da web sob pedido.
- Modo servidor: QEMU num servidor, com ecrã e som transmitidos para o navegador.
- Som, acesso à Internet e colagem de texto no ambiente de trabalho em execução.
- Guardar as alterações: instantâneo de toda a máquina, retomado mais tarde ou arranque do zero.
- Arranque direto (sem perguntas de primeiro arranque) e 27 idiomas de interface.

## Início rápido

1. Abra a página de demonstração e escolha uma distribuição (por exemplo, TROMjaro).
2. Para sistemas de 64 bits, instale o assistente local a partir de Releases e aprove o site.
3. Prima Iniciar. Opcionalmente, ative a Internet e Guardar as alterações.

## Ligações

- [Demonstração em linha](https://chiuta.github.io/HUBLOU/)
- [Página de apresentação](https://chiuta.github.io/HUBLOU/about/?lang=pt)
- [Transferir o assistente](https://github.com/chiuta/HUBLOU/releases/latest)
- [Abrir no Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Documentação técnica](docs/TECHNICAL.en.md)

Licença: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
