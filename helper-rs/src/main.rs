//! HUBLOU helper (Rust, doar std): agent local pe 127.0.0.1 care pornește QEMU nativ pentru un site aprobat de utilizator.
//! ISO-ul se citește de pe site prin HTTP Range (driverul curl din QEMU). Licență: Apache-2.0
mod http;
mod json;
mod qemu;
mod sys;

use json::{n, obj, s, Json};
use std::collections::{BTreeSet, HashMap};
use std::fs::OpenOptions;
use std::io::{BufRead, IsTerminal, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::{mpsc, Arc, Mutex, OnceLock};
use std::thread;
use std::time::{Duration, Instant};

const VERSION: &str = env!("CARGO_PKG_VERSION");

struct Vm {
    child: Child,
    dir: PathBuf,
    origin: String,
    last_ping: Instant,
}

struct Shared {
    qemu: Option<String>,
    qemu_img: Option<String>,
    plan: Vec<&'static str>,
    issues: Vec<String>,
    audio: Mutex<Option<String>>,
    port: u16,
    max_ram_pct: u64,
    allowed: Mutex<BTreeSet<String>>,
    once: Mutex<BTreeSet<String>>,
    prompt: Mutex<()>,
    vms: Mutex<HashMap<String, Vm>>,
    config_file: PathBuf,
}

fn load_allowed(path: &PathBuf) -> BTreeSet<String> {
    std::fs::read_to_string(path).ok().and_then(|t| Json::parse(&t).ok()).and_then(|j| j.as_array().map(|a| a.iter().filter_map(|v| v.as_str().map(String::from)).collect())).unwrap_or_default()
}

impl Shared {
    fn persist(&self) {
        let set = self.allowed.lock().unwrap();
        if let Some(dir) = self.config_file.parent() { let _ = std::fs::create_dir_all(dir); }
        let arr = Json::Arr(set.iter().map(|o| s(o)).collect());
        let _ = std::fs::write(&self.config_file, arr.to_string());
    }

    fn is_approved(&self, origin: &str) -> bool {
        self.allowed.lock().unwrap().contains(origin) || self.once.lock().unwrap().contains(origin)
    }

    /// Cere confirmarea utilizatorului în terminal (o singură întrebare odată); fără terminal, refuză.
    fn approve(&self, origin: &str) -> bool {
        if self.is_approved(origin) { return true; }
        let _g = self.prompt.lock().unwrap();
        if self.is_approved(origin) { return true; }
        if !std::io::stdin().is_terminal() { return false; }
        print!("\nSite-ul {origin} vrea să pornească o mașină virtuală pe acest calculator.\nPermiți? [d]a o dată / [m]ereu / [N]u: ");
        let _ = std::io::stdout().flush();
        let (tx, rx) = mpsc::channel();
        thread::spawn(move || {
            let mut l = String::new();
            let _ = std::io::stdin().lock().read_line(&mut l);
            let _ = tx.send(l);
        });
        match rx.recv_timeout(Duration::from_secs(60)).map(|l| l.trim().to_lowercase()) {
            Ok(a) if a == "m" => { self.allowed.lock().unwrap().insert(origin.to_string()); self.persist(); true }
            Ok(a) if a == "d" || a == "y" => { self.once.lock().unwrap().insert(origin.to_string()); true }
            _ => false,
        }
    }

    fn kill_vm(&self, id: &str) {
        let vm = self.vms.lock().unwrap().remove(id);
        if let Some(mut vm) = vm { stop_vm(&mut vm); }
    }
}

type SpawnReq = (Command, mpsc::Sender<std::io::Result<Child>>);

/// QEMU se pornește mereu din același fir de lungă durată: PR_SET_PDEATHSIG se leagă de firul părinte,
/// deci un fir de conexiune care se termină ar ucide mașina imediat după răspuns.
fn spawn_long_lived(cmd: Command) -> std::io::Result<Child> {
    static SPAWNER: OnceLock<Mutex<mpsc::Sender<SpawnReq>>> = OnceLock::new();
    let tx = SPAWNER.get_or_init(|| {
        let (tx, rx) = mpsc::channel::<SpawnReq>();
        thread::spawn(move || {
            for (mut c, reply) in rx { let _ = reply.send(c.spawn()); }
        });
        Mutex::new(tx)
    });
    let (rtx, rrx) = mpsc::channel();
    let broken = |m: &str| std::io::Error::other(m.to_string());
    tx.lock().unwrap().send((cmd, rtx)).map_err(|_| broken("firul de pornire a dispărut"))?;
    rrx.recv().map_err(|_| broken("firul de pornire a dispărut"))?
}

fn stop_vm(vm: &mut Vm) {
    let _ = vm.child.kill();
    let _ = vm.child.wait();
    let _ = std::fs::remove_dir_all(&vm.dir);
}

fn cors_headers(origin: Option<&str>) -> Vec<(String, String)> {
    let mut h = Vec::new();
    if let Some(o) = origin {
        h.push(("Access-Control-Allow-Origin".into(), o.to_string()));
        h.push(("Vary".into(), "Origin".into()));
    }
    h.push(("Access-Control-Allow-Private-Network".into(), "true".into()));
    h.push(("Access-Control-Allow-Methods".into(), "GET, POST, DELETE, OPTIONS".into()));
    h.push(("Access-Control-Allow-Headers".into(), "content-type".into()));
    h.push(("Access-Control-Max-Age".into(), "600".into()));
    h
}

fn send_json(stream: &mut TcpStream, origin: Option<&str>, status: u16, body: Json) {
    let mut h = cors_headers(origin);
    h.push(("Content-Type".into(), "application/json".into()));
    h.push(("Cache-Control".into(), "no-store".into()));
    http::respond(stream, status, &h, body.to_string().as_bytes());
}

/// Host acceptat doar de loopback (protecție împotriva DNS rebinding).
fn host_ok(host: &str, _port: u16) -> bool {
    match host.rsplit_once(':') {
        Some((h, p)) => matches!(h, "127.0.0.1" | "localhost" | "[::1]") && !p.is_empty() && p.bytes().all(|b| b.is_ascii_digit()),
        None => false,
    }
}

/// Partea „host[:port]” dintr-un URL http(s), minusculă; None dacă URL-ul e suspect.
fn authority(url: &str) -> Option<String> {
    let rest = url.strip_prefix("https://").or_else(|| url.strip_prefix("http://"))?;
    if url.bytes().any(|b| b <= 0x20 || b == 0x7f) { return None; }
    let end = rest.find(['/', '?', '#']).unwrap_or(rest.len());
    let a = &rest[..end];
    if a.is_empty() || a.contains('@') { return None; }
    Some(a.to_ascii_lowercase())
}

/// ISO de pe o gazdă publică în https (ex. arhiva oficială a distribuției): refuză nume locale, adrese IP private și IPv6 literal.
fn public_https(url: &str) -> bool {
    if !url.starts_with("https://") { return false; }
    let Some(a) = authority(url) else { return false };
    let host = a.rsplit_once(':').filter(|(_, p)| p.bytes().all(|b| b.is_ascii_digit())).map(|(h, _)| h.to_string()).unwrap_or(a.clone());
    if host.starts_with('[') || !host.contains('.') { return false; }
    if host.ends_with(".local") || host.ends_with(".internal") || host.ends_with(".localhost") || host.ends_with(".lan") { return false; }
    // forme numerice ne-canonice (127.1, 0x7f.0.0.1, 0177.0.0.1) sunt interpretate de curl ca IPv4: refuzate (un TLD nu e numeric)
    let tld = host.rsplit('.').next().unwrap_or("");
    let parts: Vec<&str> = host.split('.').collect();
    if parts.len() != 4 && (tld.is_empty() || tld.bytes().all(|b| b.is_ascii_digit()) || tld.starts_with("0x")) { return false; }
    if parts.len() == 4 && !parts.iter().all(|p| p.parse::<u8>().is_ok()) && (tld.bytes().all(|b| b.is_ascii_digit()) || tld.starts_with("0x")) { return false; }
    if parts.len() == 4 && parts.iter().all(|p| p.parse::<u8>().is_ok()) {
        let o: Vec<u8> = parts.iter().filter_map(|p| p.parse().ok()).collect();
        let private = o[0] == 10 || o[0] == 127 || o[0] == 0 || (o[0] == 169 && o[1] == 254) || (o[0] == 172 && (16..32).contains(&o[1])) || (o[0] == 192 && o[1] == 168) || (o[0] == 100 && (64..128).contains(&o[1]));
        return !private;
    }
    true
}

fn handle(mut stream: TcpStream, sh: Arc<Shared>) {
    let req = match http::read_request(&mut stream) {
        Ok(r) => r,
        Err(_) => return,
    };
    let origin = req.header("origin").map(String::from);
    let o = origin.as_deref();
    if !host_ok(req.header("host").unwrap_or(""), sh.port) {
        return send_json(&mut stream, o, 403, obj(vec![("error", s("bad-host"))]));
    }
    if req.method == "OPTIONS" {
        return http::respond(&mut stream, 204, &cors_headers(o), b"");
    }
    match (req.method.as_str(), req.path.as_str()) {
        ("GET", "/ping") => {
            let approved = o.map(|x| sh.is_approved(x)).unwrap_or(false);
            send_json(&mut stream, o, 200, obj(vec![
                ("name", s("hublou-helper")), ("version", s(VERSION)), ("impl", s("rust")),
                ("qemu", Json::Bool(sh.qemu.is_some())), ("qemuImg", Json::Bool(sh.qemu_img.is_some())),
                ("accel", s(sh.plan[0])), ("platform", s(sys::platform())),
                ("accelPlan", Json::Arr(sh.plan.iter().map(|x| s(x)).collect())), ("accelIssues", Json::Arr(sh.issues.iter().map(|x| s(x)).collect())),
                ("audio", s(sh.audio.lock().unwrap().as_deref().unwrap_or("vnc"))),
                ("cpus", n(sys::cpus() as f64)), ("memMB", n(sys::total_mem_mb() as f64)), ("approved", Json::Bool(approved)),
            ]));
        }
        ("POST", "/vm") => start_vm(&mut stream, &sh, &req, o),
        (m, p) if p.starts_with("/vm/") => {
            let rest = &p[4..];
            let (id, ping) = match rest.strip_suffix("/ping") { Some(i) => (i, true), None => (rest, false) };
            let owner_ok = {
                let vms = sh.vms.lock().unwrap();
                vms.get(id).map(|v| Some(v.origin.as_str()) == o).unwrap_or(false)
            };
            if !owner_ok { return send_json(&mut stream, o, 404, obj(vec![("error", s("no-vm"))])); }
            match (m, ping) {
                ("POST", true) => {
                    if let Some(v) = sh.vms.lock().unwrap().get_mut(id) { v.last_ping = Instant::now(); }
                    send_json(&mut stream, o, 200, obj(vec![("ok", Json::Bool(true))]));
                }
                ("GET", false) => {
                    let running = sh.vms.lock().unwrap().get_mut(id).map(|v| v.child.try_wait().ok().flatten().is_none()).unwrap_or(false);
                    send_json(&mut stream, o, 200, obj(vec![("id", s(id)), ("running", Json::Bool(running))]));
                }
                ("DELETE", false) => {
                    sh.kill_vm(id);
                    send_json(&mut stream, o, 200, obj(vec![("ok", Json::Bool(true))]));
                }
                _ => send_json(&mut stream, o, 404, obj(vec![("error", s("not-found"))])),
            }
        }
        _ => send_json(&mut stream, o, 404, obj(vec![("error", s("not-found"))])),
    }
}

fn start_vm(stream: &mut TcpStream, sh: &Arc<Shared>, req: &http::Request, o: Option<&str>) {
    let err = |stream: &mut TcpStream, status: u16, code: &str, extra: Vec<(&str, Json)>| {
        let mut items = vec![("error", s(code))];
        items.extend(extra);
        send_json(stream, o, status, obj(items));
    };
    let qemu = match &sh.qemu {
        Some(q) => q.clone(),
        None => return err(stream, 503, "no-qemu", vec![("hint", s("Instalează QEMU (qemu-system-x86_64) sau pornește helperul cu --qemu CALE; vezi `hublou-helper doctor`"))]),
    };
    let origin = match o { Some(x) => x.to_string(), None => return err(stream, 403, "no-origin", vec![]) };
    if !sh.approve(&origin) { return err(stream, 403, "origin-not-approved", vec![]); }

    let body = match std::str::from_utf8(&req.body).ok().and_then(|t| Json::parse(t).ok()) {
        Some(b) => b,
        None => return err(stream, 400, "bad-json", vec![]),
    };
    let iso = body.get("isoUrl").and_then(|v| v.as_str()).unwrap_or("").to_string();
    match (authority(&iso), authority(&origin)) {
        (Some(a), Some(b)) if a == b => {}
        (None, _) | (_, None) => return err(stream, 400, "bad-iso-url", vec![]),
        _ if public_https(&iso) => {}
        _ => return err(stream, 400, "iso-host-mismatch", vec![]),
    }
    if sh.vms.lock().unwrap().len() >= 2 { return err(stream, 429, "too-many-vms", vec![]); }

    let max_ram = (sys::total_mem_mb() * sh.max_ram_pct / 100).max(128);
    let ram = (body.get("ramMB").and_then(|v| v.as_f64()).unwrap_or(2048.0) as u64).clamp(128, max_ram.min(32768));
    let cpus = (body.get("cpus").and_then(|v| v.as_f64()).unwrap_or(2.0) as usize).clamp(1, sys::cpus());
    let uefi = body.get("uefi").and_then(|v| v.as_bool()).unwrap_or(false);
    let scratch_gb = body.get("scratchGB").and_then(|v| v.as_f64()).unwrap_or(8.0).clamp(0.0, 64.0) as u64;

    let id = sys::token(12);
    let dir = match sys::unique_temp_dir() { Ok(d) => d, Err(e) => return err(stream, 500, "tmp-failed", vec![("message", s(&e.to_string()))]) };
    let cleanup = |dir: &PathBuf| { let _ = std::fs::remove_dir_all(dir); };

    let scratch = match (&sh.qemu_img, scratch_gb > 0) {
        (Some(img), true) => {
            let p = dir.join("scratch.qcow2");
            let ok = Command::new(img).args(["create", "-f", "qcow2"]).arg(&p).arg(format!("{scratch_gb}G"))
                .stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).status().map(|s| s.success()).unwrap_or(false);
            if ok { Some(p.to_string_lossy().to_string()) } else { None }
        }
        _ => None,
    };

    let mut ports = (0u16, 0u16);
    for _ in 0..20 {
        match (sys::free_port(), sys::free_port()) {
            (Ok(a), Ok(b)) if a >= 5900 && b != a => { ports = (a, b); break; }
            _ => {}
        }
    }
    if ports.0 == 0 { cleanup(&dir); return err(stream, 500, "no-free-port", vec![]); }
    let password = sys::token(8); // VNC folosește doar primele 8 caractere
    let name = format!("hublou-{}", &id[..5]);
    let log = dir.join("qemu.log");
    let mut audio = sh.audio.lock().unwrap().clone();
    let mut attempt = 0;
    let mut child = loop {
        attempt += 1;
        let args = qemu::build_args(&qemu::Opts {
            name: &name, iso_url: &iso, ram_mb: ram, cpus, scratch: scratch.as_deref(), uefi,
            vnc_port: ports.0, ws_port: ports.1, password: &password, accel: &sh.plan, audio: audio.as_deref(),
        });
        let _ = std::fs::remove_file(&log);
        let log_file = OpenOptions::new().create(true).append(true).open(&log);
        let mut cmd = Command::new(&qemu);
        cmd.args(&args).stdin(Stdio::null()).stdout(Stdio::null());
        cmd.stderr(match log_file { Ok(f) => Stdio::from(f), Err(_) => Stdio::null() });
        #[cfg(target_os = "linux")]
        unsafe {
            // dacă helperul dispare, QEMU primește SIGKILL (nu rămân mașini orfane)
            use std::os::unix::process::CommandExt;
            extern "C" { fn prctl(option: i32, arg2: u64, arg3: u64, arg4: u64, arg5: u64) -> i32; }
            cmd.pre_exec(|| { prctl(1 /* PR_SET_PDEATHSIG */, 9, 0, 0, 0); Ok(()) });
        }
        let mut child = match spawn_long_lived(cmd) {
            Ok(c) => c,
            Err(e) => { cleanup(&dir); return err(stream, 500, "spawn-failed", vec![("message", s(&e.to_string()))]); }
        };
        // așteaptă portul WebSocket al QEMU
        let addr: SocketAddr = format!("127.0.0.1:{}", ports.1).parse().unwrap();
        let deadline = Instant::now() + Duration::from_secs(20);
        let mut up = false;
        while Instant::now() < deadline {
            if let Ok(Some(_)) = child.try_wait() { break; }
            if TcpStream::connect_timeout(&addr, Duration::from_millis(200)).is_ok() { up = true; break; }
            thread::sleep(Duration::from_millis(150));
        }
        if up { break child; }
        let _ = child.kill();
        let _ = child.wait();
        let tail = std::fs::read_to_string(&log).unwrap_or_default();
        if audio.is_some() && attempt == 1 {
            eprintln!("sunet nativ ({}) indisponibil, folosesc sunetul prin VNC: {}", audio.as_deref().unwrap_or(""), tail.trim().lines().last().unwrap_or(""));
            *sh.audio.lock().unwrap() = None; // nu mai încerca la următoarele mașini
            audio = None;
            thread::sleep(Duration::from_millis(300));
            continue;
        }
        let tail_has_http_missing = tail.contains("Unknown driver 'http");
        let tail: Vec<&str> = tail.trim().lines().rev().take(3).collect();
        cleanup(&dir);
        return err(stream, 500, "qemu-failed", vec![("message", s(if tail_has_http_missing { "QEMU nu are driverul http: instalează pachetul qemu-block-extra (Debian/Ubuntu)" } else { "QEMU nu a deschis portul VNC" })), ("stderr", s(&tail.into_iter().rev().collect::<Vec<_>>().join(" | ")))]);
    };
    let _ = &mut child;
    println!("VM {id} pentru {origin}: {ram} MB, {cpus} CPU, accel={}, sunet={}", sh.plan[0], audio.as_deref().unwrap_or("vnc"));
    sh.vms.lock().unwrap().insert(id.clone(), Vm { child, dir, origin, last_ping: Instant::now() });
    send_json(stream, o, 201, obj(vec![
        ("id", s(&id)), ("ws", s(&format!("ws://127.0.0.1:{}", ports.1))), ("password", s(&password)),
        ("ramMB", n(ram as f64)), ("cpus", n(cpus as f64)), ("accel", s(sh.plan[0])), ("audio", s(audio.as_deref().unwrap_or("vnc"))),
    ]));
}

fn doctor(qemu_arg: Option<&str>) {
    println!("HUBLOU helper {VERSION} (Rust)");
    println!("Sistem: {} / {}  ·  {} CPU  ·  {} MB RAM", std::env::consts::OS, std::env::consts::ARCH, sys::cpus(), sys::total_mem_mb());
    match sys::find_qemu(qemu_arg) {
        Some(q) => println!("QEMU: {q}  ({})", sys::qemu_version(&q)),
        None => {
            println!("QEMU: NEGĂSIT. Instalează-l:");
            match std::env::consts::OS {
                "linux" => println!("  Debian/Ubuntu: sudo apt install qemu-system-x86 qemu-utils qemu-block-extra   (qemu-block-extra aduce driverul http)\n  Fedora:        sudo dnf install qemu-system-x86 qemu-img\n  Arch/Manjaro:  sudo pacman -S qemu-desktop"),
                "macos" => println!("  brew install qemu"),
                "windows" => println!("  winget install SoftwareFreedomConservancy.QEMU   (apoi redeschide terminalul)"),
                _ => println!("  vezi https://www.qemu.org/download/"),
            }
        }
    }
    println!("qemu-img: {}", sys::find_qemu_img().unwrap_or_else(|| "negăsit (fără disc virtual pentru instalări)".into()));
    let q = sys::find_qemu(None);
    let mut issues = Vec::new();
    let plan = sys::accel_plan_for(q.as_deref(), &mut issues);
    println!("Accelerare: {}", plan.join(" → "));
    for i in &issues { println!("  - {i}"); }
    println!("Sunet: {}", q.as_deref().and_then(sys::pick_native_audio).map(|a| format!("nativ ({a})")).unwrap_or_else(|| "prin browser (VNC)".into()));
    if plan[0] == "tcg" {
        println!("  Fără accelerare hardware, mașinile vor fi lente.");
        if cfg!(target_os = "linux") { println!("  Linux: verifică /dev/kvm și grupul kvm (sudo usermod -aG kvm $USER, apoi relogare)."); }
        if cfg!(windows) { println!("  Windows: activează „Windows Hypervisor Platform” din Funcționalități Windows."); }
    }
    println!("Config: {}", sys::config_dir().display());
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let opt = |name: &str| args.iter().position(|a| a == name).and_then(|i| args.get(i + 1)).cloned();
    if args.iter().any(|a| a == "--help" || a == "-h") {
        println!("hublou-helper {VERSION}\n  hublou-helper [opțiuni]      pornește agentul local\n  hublou-helper doctor         verifică QEMU și accelerarea\n\n  --port N             port (implicit 47800)\n  --qemu CALE          executabilul qemu-system-x86_64\n  --allow-origin URL   aprobă dinainte un site (repetabil)\n  --max-ram-percent N  plafon RAM pentru VM, % din memorie (implicit 60)");
        return;
    }
    if args.first().map(|a| a == "doctor").unwrap_or(false) { return doctor(opt("--qemu").as_deref()); }

    let port: u16 = opt("--port").or_else(|| std::env::var("HUBLOU_PORT").ok()).and_then(|v| v.parse().ok()).unwrap_or(47800);
    let config_file = sys::config_dir().join("allowed.json");
    let mut allowed = load_allowed(&config_file);
    for (i, a) in args.iter().enumerate() { if a == "--allow-origin" { if let Some(v) = args.get(i + 1) { allowed.insert(v.clone()); } } }
    let qemu_bin = sys::find_qemu(opt("--qemu").as_deref());
    let mut issues = Vec::new();
    let plan = sys::accel_plan_for(qemu_bin.as_deref(), &mut issues);
    let audio = qemu_bin.as_deref().and_then(sys::pick_native_audio);
    let sh = Arc::new(Shared {
        qemu: qemu_bin,
        qemu_img: sys::find_qemu_img(),
        plan,
        issues,
        audio: Mutex::new(audio),
        port,
        max_ram_pct: opt("--max-ram-percent").and_then(|v| v.parse().ok()).unwrap_or(60),
        allowed: Mutex::new(allowed),
        once: Mutex::new(BTreeSet::new()),
        prompt: Mutex::new(()),
        vms: Mutex::new(HashMap::new()),
        config_file,
    });

    let listener = match TcpListener::bind(("127.0.0.1", port)) {
        Ok(l) => l,
        Err(e) => { eprintln!("Nu pot asculta pe 127.0.0.1:{port}: {e} (rulează deja helperul?)"); std::process::exit(1); }
    };
    println!("HUBLOU helper {VERSION} (Rust) ascultă pe http://127.0.0.1:{port}");
    println!("  QEMU: {}", sh.qemu.as_deref().unwrap_or("NEGĂSIT (rulează `hublou-helper doctor`)"));
    println!("  Accelerare: {}{}", sh.plan.join(" → "), if sh.plan[0] == "tcg" { "  (fără accelerare hardware: va fi lent)" } else { "" });
    for i in &sh.issues { println!("    - {i}"); }
    println!("  Sunet: {}", match sh.audio.lock().unwrap().as_deref() { Some(a) => format!("nativ ({a})"), None => "prin browser (VNC)".into() });
    let list: Vec<String> = sh.allowed.lock().unwrap().iter().cloned().collect();
    println!("  Site-uri aprobate: {}", if list.is_empty() { "(niciunul; vei fi întrebat la prima cerere)".to_string() } else { list.join(", ") });

    // supraveghetor: oprește mașinile fără semnal de viață de 60 s sau deja terminate
    {
        let sh = sh.clone();
        thread::spawn(move || loop {
            thread::sleep(Duration::from_secs(10));
            let dead: Vec<String> = {
                let mut vms = sh.vms.lock().unwrap();
                vms.iter_mut().filter_map(|(id, v)| {
                    let exited = v.child.try_wait().ok().flatten().is_some();
                    if exited || v.last_ping.elapsed() > Duration::from_secs(60) { Some(id.clone()) } else { None }
                }).collect()
            };
            for id in dead { sh.kill_vm(&id); }
        });
    }

    let active = Arc::new(AtomicUsize::new(0));
    for conn in listener.incoming() {
        let Ok(stream) = conn else { continue };
        if active.load(Ordering::Relaxed) >= 64 { continue; }
        active.fetch_add(1, Ordering::Relaxed);
        let (sh, active) = (sh.clone(), active.clone());
        thread::spawn(move || {
            handle(stream, sh);
            active.fetch_sub(1, Ordering::Relaxed);
        });
    }
}

#[cfg(test)]
mod iso_host_tests {
    use super::*;
    #[test]
    fn public_https_rules() {
        assert!(public_https("https://archive.org/download/x/y.iso"));
        assert!(!public_https("http://archive.org/y.iso"));
        assert!(!public_https("https://localhost/y.iso"));
        assert!(!public_https("https://192.168.1.5/y.iso"));
        assert!(!public_https("https://10.0.0.1/y.iso"));
        assert!(!public_https("https://[::1]/y.iso"));
        assert!(!public_https("https://nas.local/y.iso"));
        assert!(!public_https("https://u:p@archive.org/y.iso"));
        assert!(public_https("https://8.8.8.8/y.iso"));
    }
}
