// Construiește o imagine ISO9660 mică (cu Joliet) pentru teste: { files: { '/boot/vmlinuz-x': Buffer } }.
const SEC = 2048;
const pad = (b, n) => { const o = Buffer.alloc(n); b.copy(o); return o; };
const u32both = (v) => { const b = Buffer.alloc(8); b.writeUInt32LE(v, 0); b.writeUInt32BE(v, 4); return b; };
const u16both = (v) => { const b = Buffer.alloc(4); b.writeUInt16LE(v, 0); b.writeUInt16BE(v, 2); return b; };
function nameBytes(n, joliet) {
  if (!joliet) return Buffer.from(n.toUpperCase().replace(/[^A-Z0-9_.]/g, '_'), 'latin1');
  const b = Buffer.alloc(n.length * 2); for (let i = 0; i < n.length; i++) b.writeUInt16BE(n.charCodeAt(i), i * 2); return b;
}
function record(name, lba, size, dir, joliet, special) {
  const nb = special !== undefined ? Buffer.from([special]) : nameBytes(name + (dir || special !== undefined ? '' : ';1'), joliet);
  let len = 33 + nb.length; if (len % 2) len++;
  const r = Buffer.alloc(len);
  r[0] = len; u32both(lba).copy(r, 2); u32both(size).copy(r, 10); r[25] = dir ? 2 : 0; u16both(1).copy(r, 28); r[32] = nb.length; nb.copy(r, 33);
  return r;
}
export function buildIso({ label = 'TESTLABEL', files }) {
  // arbore: { dirs: Map(name -> node), files: [{name, data}] }
  const tree = { dirs: new Map(), files: [] };
  for (const [p, data] of Object.entries(files)) {
    const parts = p.split('/').filter(Boolean); let n = tree;
    for (const d of parts.slice(0, -1)) { if (!n.dirs.has(d)) n.dirs.set(d, { dirs: new Map(), files: [] }); n = n.dirs.get(d); }
    n.files.push({ name: parts.at(-1), data });
  }
  let next = 20; // primul sector liber după descriptori
  const chunks = new Map(); // lba -> Buffer
  function layout(node, joliet, parentLba) {
    const dirLba = next++; node.lba = node.lba ?? {}; node.lba[joliet] = dirLba;
    const entries = [];
    for (const [name, child] of node.dirs) { layout(child, joliet, dirLba); entries.push({ name, child, dir: true }); }
    for (const f of node.files) {
      if (f.lba === undefined) { f.lba = next; next += Math.ceil(f.data.length / SEC) || 1; chunks.set(f.lba, f.data); }
      entries.push({ name: f.name, f, dir: false });
    }
    node.entries = entries; node.parent = parentLba ?? dirLba;
  }
  function emit(node, joliet) {
    const recs = [record('', node.lba[joliet], SEC, true, joliet, 0), record('', node.parent, SEC, true, joliet, 1)];
    for (const e of node.entries) recs.push(e.dir ? record(e.name, e.child.lba[joliet], SEC, true, joliet) : record(e.name, e.f.lba, e.f.data.length, false, joliet));
    chunks.set(node.lba[joliet], pad(Buffer.concat(recs), SEC));
    for (const e of node.entries) if (e.dir) emit(e.child, joliet);
  }
  layout(tree, false); emit(tree, false);
  layout(tree, true); emit(tree, true);
  const total = next;
  const iso = Buffer.alloc(total * SEC);
  for (const [lba, data] of chunks) data.copy(iso, lba * SEC);
  const vd = (type, escapes, rootLba, name) => {
    const d = Buffer.alloc(SEC); d[0] = type; d.write('CD001', 1, 'latin1'); d[6] = 1;
    const lab = Buffer.alloc(32, type === 2 ? 0 : 0x20);
    if (type === 2) { for (let i = 0; i < label.length && i < 16; i++) lab.writeUInt16BE(label.charCodeAt(i), i * 2); } else lab.write(label, 'latin1');
    lab.copy(d, 40); if (escapes) Buffer.from(escapes, 'latin1').copy(d, 88);
    u32both(total).copy(d, 80); u16both(1).copy(d, 120); u16both(1).copy(d, 124); u16both(SEC).copy(d, 128);
    record('', rootLba, SEC, true, type === 2, 0).copy(d, 156);
    return d;
  };
  vd(1, '', tree.lba[false]).copy(iso, 16 * SEC);
  vd(2, '%/E', tree.lba[true]).copy(iso, 17 * SEC);
  const term = Buffer.alloc(SEC); term[0] = 255; term.write('CD001', 1, 'latin1'); term[6] = 1; term.copy(iso, 18 * SEC);
  return iso;
}
