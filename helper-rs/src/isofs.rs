//! Cititor minimal ISO9660 / Joliet (doar std): găsește (offset, dimensiune) pentru un fișier din ISO. Licență: Apache-2.0
use std::fs::File;
use std::io::{Read, Seek, SeekFrom};

const SECTOR: u64 = 2048;

pub struct Iso {
    f: File,
    root_lba: u64,
    root_len: u64,
    joliet: bool,
    pub label: String,
}

fn u32le(b: &[u8], o: usize) -> u64 { u32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]) as u64 }

fn decode_name(raw: &[u8], joliet: bool) -> String {
    let mut s = if joliet {
        let u: Vec<u16> = raw.chunks_exact(2).map(|c| u16::from_be_bytes([c[0], c[1]])).collect();
        String::from_utf16_lossy(&u)
    } else {
        String::from_utf8_lossy(raw).to_string()
    };
    if let Some(i) = s.find(';') { s.truncate(i); }
    if s.ends_with('.') { s.pop(); }
    s.to_lowercase()
}

impl Iso {
    pub fn open(path: &std::path::Path) -> std::io::Result<Iso> {
        let mut f = File::open(path)?;
        let mut best: Option<(u64, u64, bool, String)> = None;
        let mut buf = [0u8; SECTOR as usize];
        for lba in 16..64u64 {
            f.seek(SeekFrom::Start(lba * SECTOR))?;
            f.read_exact(&mut buf)?;
            if &buf[1..6] != b"CD001" { continue; }
            match buf[0] {
                255 => break,
                1 | 2 => {
                    let joliet = buf[0] == 2 && matches!(&buf[88..91], b"%/@" | b"%/C" | b"%/E");
                    if buf[0] == 2 && !joliet { continue; }
                    let label = if joliet {
                        decode_name(&buf[40..72], true)
                    } else {
                        String::from_utf8_lossy(&buf[40..72]).trim().to_string()
                    };
                    // eticheta păstrează majusculele originale
                    let label = if joliet {
                        let u: Vec<u16> = buf[40..72].chunks_exact(2).map(|c| u16::from_be_bytes([c[0], c[1]])).collect();
                        String::from_utf16_lossy(&u).trim().to_string()
                    } else { label };
                    let rec = (u32le(&buf, 158), u32le(&buf, 166), joliet, label);
                    if joliet || best.is_none() { best = Some(rec); }
                }
                _ => {}
            }
        }
        let (root_lba, root_len, joliet, label) = best.ok_or_else(|| std::io::Error::new(std::io::ErrorKind::InvalidData, "nu e ISO9660"))?;
        Ok(Iso { f, root_lba, root_len, joliet, label })
    }

    fn list(&mut self, lba: u64, len: u64) -> std::io::Result<Vec<(String, bool, u64, u64)>> {
        if len > 64 * 1024 * 1024 { return Err(std::io::Error::new(std::io::ErrorKind::InvalidData, "director ISO prea mare")); }
        let mut data = vec![0u8; len as usize];
        self.f.seek(SeekFrom::Start(lba * SECTOR))?;
        self.f.read_exact(&mut data)?;
        let mut out = Vec::new();
        let mut o = 0usize;
        while o < data.len() {
            let l = data[o] as usize;
            if l == 0 { o = (o / SECTOR as usize + 1) * SECTOR as usize; continue; }
            if o + l > data.len() || l < 34 { break; }
            let nl = data[o + 32] as usize;
            if o + 33 + nl <= data.len() {
                let is_dir = data[o + 25] & 2 != 0;
                if !(nl == 1 && data[o + 33] <= 1) {
                    out.push((decode_name(&data[o + 33..o + 33 + nl], self.joliet), is_dir, u32le(&data, o + 2), u32le(&data, o + 10)));
                }
            }
            o += l;
        }
        Ok(out)
    }

    /// Caută o cale precum `/boot/vmlinuz-x86_64`; întoarce (offset, size) în octeți.
    pub fn find(&mut self, path: &str) -> std::io::Result<Option<(u64, u64)>> {
        let parts: Vec<String> = path.split('/').filter(|p| !p.is_empty()).map(|p| p.to_lowercase()).collect();
        let (mut lba, mut len) = (self.root_lba, self.root_len);
        for (i, part) in parts.iter().enumerate() {
            let last = i + 1 == parts.len();
            let Some(e) = self.list(lba, len)?.into_iter().find(|e| &e.0 == part && e.1 == !last) else { return Ok(None) };
            if last { return Ok(Some((e.2 * SECTOR, e.3))); }
            lba = e.2;
            len = e.3;
        }
        Ok(None)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn decodes_names() {
        assert_eq!(decode_name(b"VMLINUZ.;1", false), "vmlinuz");
        assert_eq!(decode_name(&[0, b'A', 0, b'b'], true), "ab");
    }
}
