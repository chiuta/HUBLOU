[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="hu">

# HUBLOU

**Próbálja ki bármelyik Linux-disztribúciót a böngészőjében vagy natívan a saját gépén.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

A HUBLOU közvetlenül egy weboldalról indít Linux ISO-képeket: a böngészőben (WebAssembly), a saját számítógépén egy kis helyi segéddel hardveres gyorsítással (KVM, WHPX, HVF), vagy egy kiszolgálón. Szabad szoftver, „clean-room” módszerrel írva, külső futásidejű függőségek nélkül.

## Funkciók

- A böngészőben: a 32 bites disztribúciók helyben futnak WebAssembly-vel (v86).
- Natív sebesség: a helyi segéd KVM, WHPX vagy HVF mellett indítja a QEMU-t, és az ISO-t igény szerint olvassa a webről.
- Kiszolgálói mód: a QEMU egy kiszolgálón fut, a képet és a hangot a böngészőbe továbbítja.
- Hang, internetelérés és szövegbeillesztés a futó asztalon.
- Módosítások mentése: az egész gép pillanatképe, később folytatható, vagy újrakezdhető.
- Közvetlen indítás (első indítási kérdések nélkül) és 27 felületi nyelv.

## Gyors indulás

1. Nyissa meg a bemutató oldalt, és válasszon disztribúciót (például TROMjaro).
2. 64 bites rendszerekhez telepítse a helyi segédet a Releases oldalról, és engedélyezze a webhelyet.
3. Nyomja meg az Indítás gombot. Igény szerint kapcsolja be az Internetet és a módosítások mentését.

## Hivatkozások

- [Élő bemutató](https://chiuta.github.io/HUBLOU/)
- [Bemutatkozó oldal](https://chiuta.github.io/HUBLOU/about/?lang=hu)
- [A segéd letöltése](https://github.com/chiuta/HUBLOU/releases/latest)
- [Megnyitás Codespacesben](https://codespaces.new/chiuta/HUBLOU)
- [Műszaki dokumentáció](docs/TECHNICAL.en.md)

Licenc: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
