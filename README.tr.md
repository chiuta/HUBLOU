[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="tr">

# HUBLOU

**Herhangi bir Linux dağıtımını tarayıcınızda ya da kendi bilgisayarınızda yerel olarak deneyin.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

HUBLOU, Linux ISO görüntülerini doğrudan bir web sayfasından başlatır: tarayıcıda (WebAssembly), bilgisayarınızda donanım hızlandırmalı (KVM, WHPX, HVF) küçük bir yerel yardımcı aracılığıyla ya da bir sunucuda. Özgür yazılım, «clean-room» yöntemiyle yazıldı, çalışma zamanında dış bağımlılığı yok.

## Özellikler

- Tarayıcıda: 32 bit dağıtımlar WebAssembly (v86) ile yerelde çalışır.
- Yerel hız: yerel yardımcı QEMU’yu KVM, WHPX veya HVF ile başlatır ve ISO’yu gerektiğinde web’den okur.
- Sunucu modu: QEMU bir sunucuda çalışır, ekran ve ses tarayıcıya aktarılır.
- Çalışan masaüstünde ses, internet erişimi ve metin yapıştırma.
- Değişiklikleri kaydetme: makinenin tamamının anlık görüntüsü; sonra devam edin ya da sıfırdan başlayın.
- Doğrudan önyükleme (ilk açılış soruları olmadan) ve 27 arayüz dili.

## Hızlı başlangıç

1. Demo sayfasını açın ve bir dağıtım seçin (örneğin TROMjaro).
2. 64 bit sistemler için yerel yardımcıyı Releases bölümünden kurun ve siteyi onaylayın.
3. Başlat’a basın. İsterseniz İnternet’i ve değişiklikleri kaydetmeyi açın.

## Bağlantılar

- [Canlı demo](https://chiuta.github.io/HUBLOU/)
- [Tanıtım sayfası](https://chiuta.github.io/HUBLOU/about/?lang=tr)
- [Yardımcıyı indir](https://github.com/chiuta/HUBLOU/releases/latest)
- [Codespaces’te aç](https://codespaces.new/chiuta/HUBLOU)
- [Teknik belgeler](docs/TECHNICAL.en.md)

Lisans: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
