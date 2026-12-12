# Instalare pe server

1. `apt install qemu-system-x86 qemu-utils qemu-block-extra ovmf` și Node.js 24 sau mai nou (fără `npm install`).
2. Pune depozitul în `/opt/hublou`, ISO-urile locale în `/opt/hublou/isos/` (de ex. `tromjaro.iso`).
3. `deploy/hublou.service` → `/etc/systemd/system/`, apoi `systemctl enable --now hublou`.
4. `deploy/Caddyfile` pentru HTTPS (sau echivalentul nginx: `proxy_http_version 1.1`, `Upgrade`/`Connection` pentru `/vnc/`, `proxy_buffering off`).
5. Variabile utile: `MAX_SESSIONS`, `SESSION_TTL_MIN`, `ALLOWED_ORIGINS` (site-urile care pot încorpora demo-ul), `EMBED_ANCESTORS`, `HELPER_URL`, `QEMU_SANDBOX=1`, `SERVER_MODE=0` (doar catalog și ISO-uri, fără QEMU pe server).
6. Docker: `docker build -f deploy/Dockerfile -t hublou .` și `docker run -p 8080:8080 --device /dev/kvm -v $PWD/isos:/app/isos hublou`.

Notă de securitate: mașinile de pe server rulează cu rețea restricționată (`restrict=on`), dar sunt procese QEMU pe gazda ta: folosește un utilizator dedicat, `QEMU_SANDBOX=1` și limite de sesiuni.
