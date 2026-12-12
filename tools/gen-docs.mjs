#!/usr/bin/env node
// Generează README.md (engleză), README.<cod>.md pentru cele 27 de limbi și pagina de prezentare web/about/index.html din docs/i18n/strings.mjs.
// Licență: Apache-2.0
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGS, RTL, STRINGS } from '../docs/i18n/strings.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO = process.env.GITHUB_REPOSITORY || 'chiuta/HUBLOU';
const [OWNER, NAME] = REPO.split('/');
const PAGES = `https://${OWNER}.github.io/${NAME}/`;
const readme = (c) => (c === 'en' ? 'README.md' : `README.${c}.md`);

const switcher = LANGS.map(([c, n]) => `[${n}](${readme(c)})`).join(' · ');

for (const [code, name] of LANGS) {
  const t = STRINGS[code];
  const tech = code === 'ro' ? 'docs/TECHNICAL.ro.md' : 'docs/TECHNICAL.en.md';
  const dir = RTL.has(code) ? ' dir="rtl"' : '';
  const body = `${switcher}

<div${dir} lang="${code}">

# HUBLOU

**${t.tagline}**

[![CI](https://github.com/${REPO}/actions/workflows/ci.yml/badge.svg)](https://github.com/${REPO}/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-GitHub%20Pages-blue)](${PAGES})
[![Codespaces](https://img.shields.io/badge/Codespaces-open-black?logo=github)](https://codespaces.new/${REPO})

${t.intro}

## ${t.h_features}

- ${t.f1}
- ${t.f2}
- ${t.f3}
- ${t.f4}
- ${t.f5}
- ${t.f6}

## ${t.h_start}

1. ${t.s1}
2. ${t.s2}
3. ${t.s3}

## ${t.h_links}

- [${t.l_demo}](${PAGES})
- [${t.l_about}](${PAGES}about/?lang=${code})
- [${t.l_dl}](https://github.com/${REPO}/releases/latest)
- [${t.l_cs}](https://codespaces.new/${REPO})
- [${t.l_docs}](${tech})

${t.license}

</div>
`;
  writeFileSync(path.join(root, readme(code)), body);
}

// ---- pagina de prezentare (un singur fișier, 27 de limbi, fără dependențe) ----
const data = JSON.stringify({ langs: LANGS, rtl: [...RTL], s: STRINGS });
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>About HUBLOU — try any Linux distribution in your browser</title>
<meta name="description" content="HUBLOU lets you try any Linux distribution in your browser, or natively on your own machine through a small local helper. Apache-2.0.">
<link rel="canonical" href="https://hublou.chiuta.ro/about/">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta property="og:type" content="website"><meta property="og:site_name" content="HUBLOU"><meta property="og:title" content="About HUBLOU — try any Linux distribution in your browser">
<meta property="og:description" content="HUBLOU lets you try any Linux distribution in your browser, or natively on your own machine through a small local helper. Apache-2.0."><meta property="og:url" content="https://hublou.chiuta.ro/about/"><meta property="og:locale" content="en_US">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">{"@context": "https://schema.org", "@type": "WebApplication", "name": "HUBLOU", "description": "HUBLOU lets you try any Linux distribution in your browser, or natively on your own machine through a small local helper. Apache-2.0.", "url": "https://hublou.chiuta.ro/about/", "applicationCategory": "UtilitiesApplication", "operatingSystem": "Any (modern web browser)", "inLanguage": "en", "isAccessibleForFree": true, "offers": {"@type": "Offer", "price": "0", "priceCurrency": "EUR"}, "license": "https://github.com/chiuta/HUBLOU/blob/main/LICENSE", "author": {"@type": "Person", "name": "Alexandru-Ionuț Chiuță", "alternateName": "Alexio", "url": "https://chiuta.ro/"}}</script>
<link rel="icon" href="data:,">
<style>
:root{--bg:#0e1420;--card:#16202f;--fg:#e8eef7;--mut:#9fb0c8;--acc:#5cc8ff;--acc2:#7cf0c2}
*{box-sizing:border-box}
body{margin:0;font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:radial-gradient(1200px 600px at 70% -10%,#1b2b46 0,var(--bg) 60%);color:var(--fg)}
a{color:var(--acc)}
header{display:flex;flex-wrap:wrap;gap:.8rem;align-items:center;justify-content:space-between;padding:1rem clamp(1rem,5vw,4rem)}
.brand{font-weight:700;letter-spacing:.08em;font-size:1.2rem;display:flex;gap:.5rem;align-items:center}
.brand svg{color:var(--acc)}
select{background:var(--card);color:var(--fg);border:1px solid #2a3a52;border-radius:8px;padding:.4rem .6rem;font:inherit}
main{max-width:980px;margin:0 auto;padding:1rem clamp(1rem,5vw,2rem) 4rem}
.hero{padding:3rem 0 2rem}
h1{font-size:clamp(2rem,6vw,3.4rem);line-height:1.1;margin:.2em 0}
.hero p.tag{font-size:1.25rem;color:var(--acc2);margin:0 0 1rem}
.hero p.intro{color:var(--mut);max-width:60ch}
.btns{display:flex;flex-wrap:wrap;gap:.7rem;margin-top:1.4rem}
.btn{display:inline-block;padding:.7rem 1.1rem;border-radius:10px;border:1px solid #2a3a52;text-decoration:none;color:var(--fg);background:var(--card)}
.btn.primary{background:linear-gradient(135deg,var(--acc),#4aa3ff);color:#04121f;border:0;font-weight:700}
h2{margin:2.4rem 0 1rem;font-size:1.4rem}
.grid{display:grid;gap:.9rem;grid-template-columns:repeat(auto-fit,minmax(260px,1fr))}
.card{background:var(--card);border:1px solid #223048;border-radius:12px;padding:1rem 1.1rem}
ol{padding-inline-start:1.4rem}
li{margin:.4rem 0}
footer{color:var(--mut);padding:2rem 0 0;font-size:.9rem}
[dir=rtl]{text-align:right}
</style>
</head>
<body>
<header>
  <div class="brand"><svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="16" cy="16" r="7" fill="currentColor" opacity=".25"/><path d="M6 22c4-4 8 4 12 0s6-2 8-4" fill="none" stroke="currentColor" stroke-width="2"/></svg> HUBLOU</div>
  <label><span id="langs-label"></span> <select id="lang" aria-label="Language"></select></label>
</header>
<main id="main">
  <section class="hero">
    <h1>HUBLOU</h1>
    <p class="tag" id="tagline"></p>
    <p class="intro" id="intro"></p>
    <div class="btns">
      <a class="btn primary" id="b-demo" href="../"></a>
      <a class="btn" id="b-dl" href="https://github.com/${REPO}/releases/latest"></a>
      <a class="btn" id="b-cs" href="https://codespaces.new/${REPO}"></a>
      <a class="btn" id="b-docs" href="https://github.com/${REPO}/blob/main/docs/TECHNICAL.en.md"></a>
    </div>
  </section>
  <h2 id="h-features"></h2>
  <div class="grid" id="features"></div>
  <h2 id="h-start"></h2>
  <ol id="steps"></ol>
  <footer id="license"></footer>
</main>
<noscript><main><p>${STRINGS.en.tagline}</p><p>${STRINGS.en.intro}</p></main></noscript>
<script>
const D = ${data};
const $ = (id) => document.getElementById(id);
const sel = $('lang');
for (const [c, n] of D.langs) sel.append(new Option(n, c));
function pick() {
  const q = new URLSearchParams(location.search).get('lang');
  let saved = null; try { saved = localStorage.getItem('hublou-lang'); } catch (e) {}
  const nav = (navigator.language || 'en').toLowerCase().split('-')[0];
  return [q, saved, nav].find((c) => c && D.s[c]) || 'en';
}
function render(c) {
  const t = D.s[c];
  document.documentElement.lang = c;
  document.documentElement.dir = D.rtl.includes(c) ? 'rtl' : 'ltr';
  document.title = 'HUBLOU – ' + t.tagline;
  sel.value = c;
  $('langs-label').textContent = t.langs;
  $('tagline').textContent = t.tagline;
  $('intro').textContent = t.intro;
  $('b-demo').textContent = t.l_demo;
  $('b-dl').textContent = t.l_dl;
  $('b-cs').textContent = t.l_cs;
  $('b-docs').textContent = t.l_docs;
  $('b-docs').href = 'https://github.com/${REPO}/blob/main/docs/TECHNICAL.' + (c === 'ro' ? 'ro' : 'en') + '.md';
  $('h-features').textContent = t.h_features;
  $('h-start').textContent = t.h_start;
  const f = $('features'); f.replaceChildren();
  for (const k of ['f1','f2','f3','f4','f5','f6']) { const d = document.createElement('div'); d.className = 'card'; d.textContent = t[k]; f.append(d); }
  const s = $('steps'); s.replaceChildren();
  for (const k of ['s1','s2','s3']) { const li = document.createElement('li'); li.textContent = t[k]; s.append(li); }
  $('license').textContent = t.license;
}
sel.addEventListener('change', () => { try { localStorage.setItem('hublou-lang', sel.value); } catch (e) {} const u = new URL(location.href); u.searchParams.set('lang', sel.value); history.replaceState(null, '', u); render(sel.value); });
render(pick());
</script>
</body>
</html>
`;
mkdirSync(path.join(root, 'web', 'about'), { recursive: true });
writeFileSync(path.join(root, 'web', 'about', 'index.html'), html);
console.log(`README ×${LANGS.length} + web/about/index.html`);
