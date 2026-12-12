// Adrese relative la rădăcina aplicației: merge atât pe un server HUBLOU (/api/...), cât și pe GitHub Pages sub /<depozit>/.
// Licență: Apache-2.0
const ROOT = new URL('./', import.meta.url);
export const siteUrl = (rel) => new URL(rel, ROOT).href;
export const apiUrl = (path) => new URL(`api/${String(path).replace(/^\/+/, '')}`, ROOT).href;
