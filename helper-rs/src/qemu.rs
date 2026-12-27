//! Linia de comandă QEMU (oglindă a shared/qemu.mjs). Licență: Apache-2.0
use std::path::Path;

/// În opțiunile QEMU virgula se dublează: previne injectarea de sub-opțiuni din URL-uri/căi.
pub fn esc(s: &str) -> String { s.replace(',', ",,") }

pub struct Opts<'a> {
    pub name: &'a str,
    pub iso_url: &'a str,
    pub ram_mb: u64,
    pub cpus: usize,
    pub scratch: Option<&'a str>,
    pub uefi: bool,
    pub net: bool,
    pub vnc_port: u16,
    pub ws_port: u16,
    pub password: &'a str,
    pub accel: &'a [&'static str],
    /// backend audio nativ (pa, coreaudio…); None = sunet prin VNC
    pub audio: Option<&'a str>,
}

pub fn accel_args(plan: &[&str]) -> Vec<String> {
    let mut v = Vec::new();
    for a in plan {
        v.push("-accel".to_string());
        v.push(match *a {
            "whpx" => "whpx,kernel-irqchip=off".to_string(),
            "tcg" => "tcg,thread=multi".to_string(),
            other => other.to_string(),
        });
    }
    v
}

pub fn find_ovmf() -> Option<String> {
    [
        "/usr/share/ovmf/OVMF.fd",
        "/usr/share/qemu/OVMF.fd",
        "/usr/share/OVMF/OVMF.fd",
        "/opt/homebrew/share/qemu/edk2-x86_64-code.fd",
        "C:\\Program Files\\qemu\\share\\edk2-x86_64-code.fd",
    ]
    .iter()
    .find(|p| Path::new(p).exists())
    .map(|p| p.to_string())
}

pub fn build_args(o: &Opts) -> Vec<String> {
    let mut a: Vec<String> = Vec::new();
    let mut p = |items: &[&str]| a.extend(items.iter().map(|s| s.to_string()));
    p(&["-name", &esc(o.name), "-machine", "q35"]);
    let acc = accel_args(o.accel);
    a.extend(acc);
    let mut p = |items: &[&str]| a.extend(items.iter().map(|s| s.to_string()));
    p(&["-cpu", crate::sys::cpu_for(o.accel.first().copied().unwrap_or("tcg")), "-m", &o.ram_mb.to_string(), "-smp", &o.cpus.to_string()]);
    p(&["-display", "none", "-vga", "std", "-monitor", "none", "-serial", "none", "-parallel", "none", "-boot", "menu=off"]);
    p(&["-device", "qemu-xhci", "-device", "usb-tablet"]);
    let drv = if o.iso_url.starts_with("https:") { "https" } else { "http" };
    p(&["-blockdev", &format!("driver={drv},url={},node-name=isof,read-only=on,readahead=2097152", esc(o.iso_url))]);
    p(&["-blockdev", "driver=raw,file=isof,node-name=iso0,read-only=on", "-device", "ide-cd,drive=iso0,bootindex=1"]);
    if let Some(sc) = o.scratch {
        p(&["-blockdev", &format!("driver=qcow2,file.driver=file,file.filename={},node-name=hd0,cache.direct=off", esc(sc)), "-device", "virtio-blk-pci,drive=hd0,bootindex=2"]);
    }
    p(&["-nic", if o.net { "user" } else { "none" }]);
    if o.uefi {
        if let Some(fw) = find_ovmf() { p(&["-bios", &fw]); }
    }
    p(&["-audiodev", &format!("{},id=hsnd", o.audio.unwrap_or("none")), "-device", "intel-hda", "-device", "hda-output,audiodev=hsnd"]);
    p(&["-object", &format!("secret,id=vncpw,data={}", esc(o.password))]);
    p(&["-vnc", &format!("127.0.0.1:{},websocket={},password-secret=vncpw{}", o.vnc_port as i32 - 5900, o.ws_port, if o.audio.is_none() { ",audiodev=hsnd" } else { "" })]);
    a
}

#[cfg(test)]
mod tests {
    use super::*;
    fn opts<'a>(url: &'a str) -> Opts<'a> {
        Opts { name: "t", iso_url: url, ram_mb: 512, cpus: 2, scratch: None, uefi: false, net: true, vnc_port: 40000, ws_port: 40001, password: "Ab3dEf7h", accel: &["kvm", "tcg"], audio: None }
    }
    #[test]
    fn escapes_commas_everywhere() {
        let a = build_args(&opts("https://x/y.iso?a=1,readonly=off"));
        assert!(a.iter().any(|s| s.contains("a=1,,readonly=off")));
        assert_eq!(esc("a,b"), "a,,b");
    }
    #[test]
    fn native_audio_and_cpu() {
        let mut o = opts("http://x/y.iso");
        o.audio = Some("pa");
        let a = build_args(&o);
        assert!(a.contains(&"pa,id=hsnd".to_string()));
        assert!(a.contains(&"127.0.0.1:34100,websocket=40001,password-secret=vncpw".to_string()));
        let i = a.iter().position(|s| s == "-cpu").unwrap();
        assert_eq!(a[i + 1], "host");
        o.accel = &["tcg"];
        let a = build_args(&o);
        assert_eq!(a[a.iter().position(|s| s == "-cpu").unwrap() + 1], "max");
    }
    #[test]
    fn vnc_display_and_accel() {
        let a = build_args(&opts("http://x/y.iso"));
        assert!(a.contains(&"127.0.0.1:34100,websocket=40001,password-secret=vncpw,audiodev=hsnd".to_string()));
        let i = a.iter().position(|s| s == "-accel").unwrap();
        assert_eq!(a[i + 1], "kvm");
        assert_eq!(a[i + 3], "tcg,thread=multi");
        assert!(a.iter().any(|s| s.starts_with("driver=http,url=http://x/y.iso")));
    }
}
