# HUBLOU pe server: fără npm install (zero dependențe la rulare). Nu a fost construit în sandbox (fără Docker).
FROM node:current-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends qemu-system-x86 qemu-utils qemu-block-extra ovmf \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY . .
RUN useradd -r -m hublou && mkdir -p /app/isos && chown -R hublou /app/isos
USER hublou
ENV HOST=0.0.0.0 PORT=8080
EXPOSE 8080
# adaugă --device /dev/kvm la `docker run` pentru viteză nativă
CMD ["node", "server/server.mjs"]
