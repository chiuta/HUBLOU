// Încorporare pe orice site:
//   <script src="https://HUBLOU.EXEMPLU/embed.js" data-distro="tromjaro" data-height="640"></script>
// Licență: Apache-2.0
(() => {
  const me = document.currentScript;
  if (!me) return;
  const origin = new URL(me.src).origin;
  const f = document.createElement('iframe');
  const q = new URLSearchParams({ distro: me.dataset.distro || 'tromjaro' });
  if (me.dataset.lang) q.set('lang', me.dataset.lang);
  if (me.dataset.autostart) q.set('autostart', '1');
  f.src = `${origin}/embed-frame.html?${q}`;
  // „local-network-access” permite cadrului să vorbească cu ajutorul local de pe 127.0.0.1
  f.allow = 'fullscreen; clipboard-write; local-network-access; local-network; loopback-network';
  f.style.cssText = `width:100%;height:${me.dataset.height || 640}px;border:0;border-radius:12px`;
  f.title = 'HUBLOU';
  me.after(f);
})();
