import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGS, STRINGS } from '../docs/i18n/strings.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('27 limbi, aceleași chei, niciun text gol', () => {
  assert.equal(LANGS.length, 27);
  const keys = Object.keys(STRINGS.en).sort();
  for (const [c] of LANGS) {
    assert.deepEqual(Object.keys(STRINGS[c]).sort(), keys, c);
    for (const k of keys) assert.ok(STRINGS[c][k].trim().length > 3, `${c}.${k}`);
  }
});

test('README-urile și pagina de prezentare sunt generate (rulează: node tools/gen-docs.mjs)', () => {
  for (const [c] of LANGS) {
    const f = path.join(root, c === 'en' ? 'README.md' : `README.${c}.md`);
    assert.ok(existsSync(f), f);
    assert.ok(readFileSync(f, 'utf8').includes(STRINGS[c].tagline), `${c}: README nu mai corespunde cu strings.mjs`);
  }
  const about = readFileSync(path.join(root, 'web', 'about', 'index.html'), 'utf8');
  for (const [c] of LANGS) assert.ok(about.includes(`"${c}"`), c);
});
