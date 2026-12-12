# HUBLOU pe GitHub

Totul pornește din depozitul `chiuta/HUBLOU` (schimbă numele în fișierele de mai jos dacă îl pui în alt cont). Nimic nu cere server propriu.

## 1. Demo public pe GitHub Pages

1. În depozit: **Settings → Pages → Source: GitHub Actions**.
2. Împinge pe `main`: fluxul `.github/workflows/pages.yml` rulează testele, apoi `tools/build-pages.mjs --download` și publică `https://chiuta.github.io/HUBLOU/`.
3. Cum funcționează site-ul static (fără server, fără QEMU pe server):
   - un „API” din fișiere (`api/catalog`, `api/health`, `api/distro/<id>/iso`, `api/distro/<id>/boot`), generat la construire; adresele sunt relative, deci merge și sub `/HUBLOU/`;
   - **în browser (v86)** rulează distribuțiile pe 32 de biți ale căror ISO-uri mici sunt incluse în site (acum Tiny Core, marcat `"pages": {"bundle": true}` în catalog);
   - **TROMjaro și celelalte 64 de biți** rulează prin **ajutorul local**: pagina îi dă adresa publică a ISO-ului (`iso.publicUrl`, de ex. arhiva archive.org), iar QEMU-ul local îl citește direct de acolo pe bucăți, cu KVM/WHPX/HVF. Poziția nucleului și a initrd (boot direct, fără promptul „Initial Setup”) este calculată la construire.
4. Ajutorul acceptă un ISO de pe altă gazdă doar dacă este `https` pe o gazdă publică (nu `localhost`, nu IP privat, nu `.local`) și site-ul a fost aprobat de utilizator.

## 2. Ajutorul local din GitHub Releases

Pune o etichetă (`git tag v0.1.0 && git push --tags`): `.github/workflows/release.yml` construiește `hublou-helper-*` și `hublou-server-*` pentru Linux (x86_64, aarch64), macOS (Intel, Apple Silicon) și Windows, le publică cu `SHA256SUMS.txt` și împinge imaginea Docker în `ghcr.io/chiuta/hublou`. Pagina trimite utilizatorul la `releases/latest` când nu găsește ajutorul.

Rulare (cere QEMU instalat): `./hublou-helper-linux-x86_64 --allow-origin https://chiuta.github.io`.

## 3. Mod server în GitHub Codespaces

Buton: `https://codespaces.new/chiuta/HUBLOU`. `.devcontainer/devcontainer.json` instalează QEMU, pornește serverul pe portul 8080 și îl redirecționează. În Codespaces, TROMjaro se citește de la adresa publică (fără descărcare de 6 GB). Dacă mașina are `/dev/kvm`, se folosește automat; altfel TCG (lent). Portul este privat implicit: nu îl face public fără să știi ce faci (oaspeții rulează pe contul tău).

## 4. Imaginea Docker

`docker run --device /dev/kvm -p 8080:8080 ghcr.io/chiuta/hublou:latest`
