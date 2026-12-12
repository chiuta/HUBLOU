//! Funcții de sistem fără crate-uri: aleatoriu, porturi, memorie, accelerare, QEMU, configurare. Licență: Apache-2.0
use std::collections::hash_map::RandomState;
use std::fs::File;
use std::hash::{BuildHasher, Hasher};
use std::io::Read;
use std::net::TcpListener;
use std::path::PathBuf;
use std::process::{Command, Stdio};
use std::time::{Duration, Instant};

/// Octeți aleatori din sistem (/dev/urandom); rezerva folosește cheile SipHash inițializate de sistemul de operare.
pub fn rand_bytes(n: usize) -> Vec<u8> {
    let mut out = vec![0u8; n];
    if let Ok(mut f) = File::open("/dev/urandom") {
        if f.read_exact(&mut out).is_ok() { return out; }
    }
    let mut i = 0;
    while i < n {
        let mut h = RandomState::new().build_hasher();
        h.write_usize(i);
        h.write_u128(std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0));
        for b in h.finish().to_le_bytes() { if i < n { out[i] = b; i += 1; } }
    }
    out
}

const ALPHA: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

/// Șir alfanumeric aleatoriu, fără caractere ambigue, fără părtinire (eșantionare cu respingere).
pub fn token(n: usize) -> String {
    let limit = 256 - (256 % ALPHA.len());
    let mut out = String::new();
    while out.len() < n {
        for b in rand_bytes(n * 2) {
            if (b as usize) < limit && out.len() < n { out.push(ALPHA[b as usize % ALPHA.len()] as char); }
        }
    }
    out
}

pub fn free_port() -> std::io::Result<u16> {
    let l = TcpListener::bind(("127.0.0.1", 0))?;
    Ok(l.local_addr()?.port())
}

fn run_stdout(cmd: &str, args: &[&str]) -> Option<String> {
    let out = Command::new(cmd).args(args).stdin(Stdio::null()).stderr(Stdio::null()).output().ok()?;
    if out.status.success() { String::from_utf8(out.stdout).ok() } else { None }
}

pub fn total_mem_mb() -> u64 {
    #[cfg(target_os = "linux")]
    {
        if let Ok(t) = std::fs::read_to_string("/proc/meminfo") {
            for l in t.lines() {
                if let Some(r) = l.strip_prefix("MemTotal:") {
                    if let Some(kb) = r.split_whitespace().next().and_then(|v| v.parse::<u64>().ok()) { return kb / 1024; }
                }
            }
        }
    }
    #[cfg(target_os = "macos")]
    {
        if let Some(b) = run_stdout("sysctl", &["-n", "hw.memsize"]).and_then(|s| s.trim().parse::<u64>().ok()) { return b / 1048576; }
    }
    #[cfg(target_os = "windows")]
    {
        if let Some(b) = run_stdout("powershell", &["-NoProfile", "-Command", "(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory"]).and_then(|s| s.trim().parse::<u64>().ok()) { return b / 1048576; }
    }
    let _ = run_stdout; // evită avertismentul pe platforme fără ramuri de mai sus
    4096
}

pub fn cpus() -> usize { std::thread::available_parallelism().map(|n| n.get()).unwrap_or(1) }

/// Candidații de accelerare pe platformă (neverificați); TCG e mereu rezerva.
#[allow(clippy::vec_init_then_push)]
pub fn accel_candidates() -> Vec<&'static str> {
    let mut v: Vec<&'static str> = Vec::new();
    #[cfg(target_os = "linux")]
    v.push("kvm");
    #[cfg(all(target_os = "macos", target_arch = "x86_64"))]
    v.push("hvf"); // pe Apple Silicon HVF nu poate rula oaspeți x86
    #[cfg(target_os = "windows")]
    v.push("whpx");
    v.push("tcg");
    v
}

pub fn accel_hint(name: &str) -> &'static str {
    match name {
        "kvm" => "KVM indisponibil: activează virtualizarea (VT-x/AMD-V) în BIOS, încarcă kvm_intel/kvm_amd și adaugă utilizatorul în grupul „kvm” (/dev/kvm).",
        "whpx" => "WHPX indisponibil: activează „Windows Hypervisor Platform” (Funcții Windows) și virtualizarea în BIOS, apoi repornește.",
        "hvf" => "HVF indisponibil: necesită macOS pe procesor Intel și QEMU cu suport HVF.",
        _ => "",
    }
}

/// Pornește efectiv o mașină goală cu acceleratorul cerut: dacă rămâne în viață 2,5 s, acceleratorul funcționează.
pub fn probe_accel(qemu: &str, name: &str) -> Result<(), String> {
    if name == "tcg" { return Ok(()); }
    let acc = if name == "whpx" { "whpx,kernel-irqchip=off" } else { name };
    let mut c = Command::new(qemu);
    c.args(["-machine", "none", "-accel", acc, "-display", "none", "-S", "-monitor", "none", "-serial", "none", "-nodefaults"])
        .stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::piped());
    let mut ch = c.spawn().map_err(|e| e.to_string())?;
    let end = Instant::now() + Duration::from_millis(2500);
    while Instant::now() < end {
        if let Ok(Some(_)) = ch.try_wait() {
            let mut err = String::new();
            if let Some(mut e) = ch.stderr.take() { let _ = e.read_to_string(&mut err); }
            return Err(err.trim().lines().last().unwrap_or(accel_hint(name)).to_string());
        }
        std::thread::sleep(Duration::from_millis(50));
    }
    let _ = ch.kill();
    let _ = ch.wait();
    Ok(())
}

/// Planul verificat; `issues` primește „accel: motiv” pentru fiecare accelerare respinsă.
pub fn accel_plan_for(qemu: Option<&str>, issues: &mut Vec<String>) -> Vec<&'static str> {
    let mut v = Vec::new();
    for name in accel_candidates() {
        if name == "kvm" && !std::fs::OpenOptions::new().read(true).write(true).open("/dev/kvm").is_ok() {
            issues.push(format!("{name}: {}", accel_hint(name)));
            continue;
        }
        if let Some(q) = qemu {
            if let Err(e) = probe_accel(q, name) { issues.push(format!("{name}: {e}")); continue; }
        }
        v.push(name);
    }
    v
}

/// Modelul de CPU potrivit acceleratorului.
pub fn cpu_for(accel0: &str) -> &'static str {
    match accel0 {
        "kvm" | "hvf" => "host",
        "whpx" => "qemu64,+ssse3,+sse4.1,+sse4.2,+popcnt,+cx16",
        _ => "max",
    }
}

/// Backendul de sunet nativ al platformei, dacă QEMU îl are compilat; altfel None (sunet prin VNC).
pub fn pick_native_audio(qemu: &str) -> Option<String> {
    match std::env::var("HUBLOU_AUDIO") {
        Ok(v) if v == "vnc" => return None,
        Ok(v) if !v.is_empty() => return Some(v.chars().filter(|c| c.is_ascii_alphanumeric()).collect()),
        _ => {}
    }
    let out = Command::new(qemu).args(["-audiodev", "help"]).stdin(Stdio::null()).output().ok()?;
    let txt = format!("{}\n{}", String::from_utf8_lossy(&out.stdout), String::from_utf8_lossy(&out.stderr));
    let have: Vec<&str> = txt.lines().map(|l| l.trim()).collect();
    let want: &[&str] = if cfg!(windows) { &["wasapi", "dsound"] } else if cfg!(target_os = "macos") { &["coreaudio"] } else { &["pipewire", "pa", "alsa"] };
    want.iter().find(|w| have.contains(w)).map(|w| w.to_string())
}

/// Numele platformei ca în Node (linux, darwin, win32), pentru compatibilitate cu interfața web.
pub fn platform() -> &'static str {
    match std::env::consts::OS { "macos" => "darwin", "windows" => "win32", o => o }
}

fn works(bin: &str) -> bool {
    Command::new(bin).arg("--version").stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).status().map(|s| s.success()).unwrap_or(false)
}

fn find_bin(name: &str, explicit: Option<&str>, env_var: &str) -> Option<String> {
    let mut c: Vec<String> = Vec::new();
    if let Some(e) = explicit { c.push(e.to_string()); }
    if let Ok(e) = std::env::var(env_var) { c.push(e); }
    let exe = if cfg!(windows) { format!("{name}.exe") } else { name.to_string() };
    c.push(exe.clone());
    if cfg!(windows) { c.push(format!("C:\\Program Files\\qemu\\{exe}")); }
    if cfg!(target_os = "macos") { c.push(format!("/opt/homebrew/bin/{name}")); c.push(format!("/usr/local/bin/{name}")); }
    c.into_iter().find(|b| works(b))
}

pub fn find_qemu(explicit: Option<&str>) -> Option<String> { find_bin("qemu-system-x86_64", explicit, "QEMU_BIN") }
pub fn find_qemu_img() -> Option<String> { find_bin("qemu-img", None, "QEMU_IMG_BIN") }

pub fn qemu_version(bin: &str) -> String {
    run_stdout(bin, &["--version"]).and_then(|s| s.lines().next().map(|l| l.to_string())).unwrap_or_default()
}

/// Același director de configurare ca ajutorul Node, ca lista de site-uri aprobate să fie comună.
pub fn config_dir() -> PathBuf {
    if cfg!(windows) {
        let base = std::env::var_os("APPDATA").or_else(|| std::env::var_os("USERPROFILE")).map(PathBuf::from).unwrap_or_else(std::env::temp_dir);
        return base.join("hublou");
    }
    if let Some(x) = std::env::var_os("XDG_CONFIG_HOME") { return PathBuf::from(x).join("hublou"); }
    let home = std::env::var_os("HOME").map(PathBuf::from).unwrap_or_else(std::env::temp_dir);
    home.join(".config").join("hublou")
}

pub fn unique_temp_dir() -> std::io::Result<PathBuf> {
    let d = std::env::temp_dir().join(format!("hublou-{}", token(10)));
    std::fs::create_dir(&d)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        std::fs::set_permissions(&d, std::fs::Permissions::from_mode(0o700))?;
    }
    Ok(d)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn token_shape() {
        let t = token(8);
        assert_eq!(t.len(), 8);
        assert!(t.bytes().all(|b| ALPHA.contains(&b)));
        assert_ne!(token(16), token(16));
    }
    #[test]
    fn ports_differ_when_held() {
        let a = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        let p = free_port().unwrap();
        assert_ne!(p, a.local_addr().unwrap().port());
    }
}
