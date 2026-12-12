// Analiza antetului HTTP Range (un singur interval). Licență: Apache-2.0

/** Returnează null (fără Range), 'invalid' (416) sau { start, end } inclusiv. */
export function parseRange(header, size) {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(String(header).trim());
  if (!m) return null; // formă neacceptată (ex. multi-range): servim tot fișierul
  let [, a, b] = m;
  if (a === '' && b === '') return 'invalid';
  let start, end;
  if (a === '') {
    const n = Number(b);
    if (n === 0) return 'invalid';
    start = Math.max(0, size - n);
    end = size - 1;
  } else {
    start = Number(a);
    end = b === '' ? size - 1 : Math.min(Number(b), size - 1);
  }
  if (!Number.isFinite(start) || start >= size || start > end) return 'invalid';
  return { start, end };
}
