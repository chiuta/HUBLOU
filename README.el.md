[English](README.md) · [Română](README.ro.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Português](README.pt.md) · [Deutsch](README.de.md) · [Magyar](README.hu.md) · [Українська](README.uk.md) · [Türkçe](README.tr.md) · [Qırımtatarca](README.crh.md) · [Русский](README.ru.md) · [Српски](README.sr.md) · [Slovenčina](README.sk.md) · [Български](README.bg.md) · [Hrvatski](README.hr.md) · [Ελληνικά](README.el.md) · [ייִדיש](README.yi.md) · [Čeština](README.cs.md) · [Polski](README.pl.md) · [Հայերեն](README.hy.md) · [Русиньскый](README.rue.md) · [Shqip](README.sq.md) · [Македонски](README.mk.md) · [Romani](README.rmy.md) · [Esperanto](README.eo.md) · [Latina](README.la.md)

<div lang="el">

# HUBLOU

**Δοκιμάστε οποιαδήποτε διανομή Linux στον περιηγητή σας ή εγγενώς στον δικό σας υπολογιστή.**

[![CI](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml/badge.svg)](https://github.com/chiuta/HUBLOU/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](https://chiuta.github.io/HUBLOU/)
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/chiuta/HUBLOU)

Το HUBLOU εκκινεί εικόνες ISO του Linux απευθείας από μια ιστοσελίδα: στον περιηγητή (WebAssembly), στον υπολογιστή σας μέσω ενός μικρού τοπικού βοηθού με επιτάχυνση υλικού (KVM, WHPX, HVF) ή σε διακομιστή. Ελεύθερο λογισμικό, γραμμένο με τη μέθοδο «clean-room», χωρίς εξωτερικές εξαρτήσεις κατά την εκτέλεση.

## Λειτουργίες

- Στον περιηγητή: οι διανομές 32 bit τρέχουν τοπικά με WebAssembly (v86).
- Εγγενής ταχύτητα: ένας τοπικός βοηθός εκκινεί το QEMU με KVM, WHPX ή HVF και διαβάζει το ISO από το διαδίκτυο κατά απαίτηση.
- Λειτουργία διακομιστή: το QEMU σε διακομιστή, με εικόνα και ήχο που μεταδίδονται στον περιηγητή.
- Ήχος, πρόσβαση στο διαδίκτυο και επικόλληση κειμένου στην επιφάνεια εργασίας που τρέχει.
- Αποθήκευση αλλαγών: στιγμιότυπο ολόκληρου του μηχανήματος, συνέχιση αργότερα ή νέα εκκίνηση.
- Άμεση εκκίνηση (χωρίς ερωτήσεις πρώτης εκκίνησης) και 27 γλώσσες διεπαφής.

## Γρήγορη εκκίνηση

1. Ανοίξτε τη σελίδα επίδειξης και επιλέξτε μια διανομή (για παράδειγμα TROMjaro).
2. Για συστήματα 64 bit, εγκαταστήστε τον τοπικό βοηθό από τα Releases και εγκρίνετε τον ιστότοπο.
3. Πατήστε Εκκίνηση. Προαιρετικά ενεργοποιήστε το Διαδίκτυο και την Αποθήκευση αλλαγών.

## Σύνδεσμοι

- [Ζωντανή επίδειξη](https://chiuta.github.io/HUBLOU/)
- [Σελίδα παρουσίασης](https://chiuta.github.io/HUBLOU/about/?lang=el)
- [Λήψη του βοηθού](https://github.com/chiuta/HUBLOU/releases/latest)
- [Άνοιγμα στο Codespaces](https://codespaces.new/chiuta/HUBLOU)
- [Τεχνική τεκμηρίωση](docs/TECHNICAL.en.md)

Άδεια: Apache-2.0. © Alexandru-Ionuț Chiuță (Alexio).

</div>
