//! HUBLOU server (Rust, doar std). Alternativă opțională la server/server.mjs, într-un singur binar.
//! Limite față de varianta Node: doar ISO-uri locale (`iso.file`) sau URL-uri directe (`iso.url`, citite de QEMU, care face singur TLS);
//! fără rezolvatori de index și fără proxy HTTPS pentru browser. WebSocket-ul VNC este un tunel direct către WebSocket-ul propriu al QEMU.
//! Licență: Apache-2.0
#![allow(dead_code)]
#[path = "../../helper-rs/src/http.rs"]
mod http;
#[path = "../../helper-rs/src/json.rs"]
mod json;
#[path = "../../helper-rs/src/sys.rs"]
mod sys;
#[path = "../../helper-rs/src/isofs.rs"]
mod isofs;

use json::{n, obj, s, Json};
use std::collections::HashMap;
use std::fs::{File, OpenOptions};
use std::io::{Read, Seek, SeekFrom, Write};
use std::net::{Shutdown, SocketAddr, TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::sync::{mpsc, Arc, Mutex, OnceLock};
use std::thread;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

struct Cfg {
    web: PathBuf,
    iso_dir: PathBuf,
    max_sessions: usize,
    ttl: Duration,
    server_mode: bool,
    allowed_origins: Vec<String>,
    embed_ancestors: String,
    trust_proxy: bool,
    helper_url: String,
    per_ip: usize,
}

struct Session {
    child: Child,
    dir: PathBuf,
    ws_port: u16,
    ip: String,
    expires: Instant,
    attached: usize,
    idle_since: Option<Instant>,
}

struct App {
    cfg: Cfg,
    catalog: Json,
    qemu: Option<String>,
    qemu_img: Option<String>,
    plan: Vec<&'static str>,
    sessions: Mutex<HashMap<String, Session>>,
}

fn env_n(k: &str, d: u64) -> u64 { std::env::var(k).ok().and_then(|v| v.parse().ok()).unwrap_or(d) }

type SpawnReq = (Command, mpsc::Sender<std::io::Result<Child>>);
/// QEMU se pornește dintr-un fir de lungă durată (PR_SET_PDEATHSIG se leagă de firul părinte).
fn spawn_long_lived(cmd: Command) -> std::io::Result<Child> {
    static SPAWNER: OnceLock<Mutex<mpsc::Sender<SpawnReq>>> = OnceLock::new();
    let tx = SPAWNER.get_or_init(|| {
        let (tx, rx) = mpsc::channel::<SpawnReq>();
        thread::spawn(move || { for (mut c, reply) in rx { let _ = reply.send(c.spawn()); } });
        Mutex::new(tx)
    });
    let (rtx, rrx) = mpsc::channel();
    let broken = || std::io::Error::other("firul de pornire a dispărut");
    tx.lock().unwrap().send((cmd, rtx)).map_err(|_| broken())?;
    rrx.recv().map_err(|_| broken())?
}

fn json_resp(st: &mut TcpStream, status: u16, v: Json, extra: &[(String, String)]) {
    let mut h = vec![("Content-Type".to_string(), "application/json; charset=utf-8".to_string()), ("Cache-Control".into(), "no-store".into())];
    h.extend_from_slice(extra);
    http::respond(st, status, &h, v.to_string().as_bytes());
}
fn error(st: &mut TcpStream, status: u16, code: &str, msg: &str) { json_resp(st, status, obj(vec![("error", s(code)), ("message", s(msg))]), &[]); }

fn mime(p: &Path) -> &'static str {
    match p.extension().and_then(|e| e.to_str()).unwrap_or("") {
        "html" => "text/html; charset=utf-8", "js" | "mjs" => "text/javascript; charset=utf-8", "css" => "text/css; charset=utf-8",
        "json" => "application/json", "wasm" => "application/wasm", "svg" => "image/svg+xml", "png" => "image/png",
        "ico" => "image/x-icon", "bin" | "iso" => "application/octet-stream", "txt" | "md" => "text/plain; charset=utf-8", _ => "application/octet-stream",
    }
}

impl App {
    fn distros(&self) -> &[Json] { self.catalog.get("distros").and_then(|d| d.as_array()).unwrap_or(&[]) }
    fn distro(&self, id: &str) -> Option<&Json> { self.distros().iter().find(|d| d.get("id").and_then(|v| v.as_str()) == Some(id)) }
    fn iso_file(&self, d: &Json) -> Option<PathBuf> {
        let f = d.get("iso")?.get("file")?.as_str()?;
        if f.contains("..") || f.contains('/') || f.contains('\\') { return None; }
        Some(self.cfg.iso_dir.join(f))
    }
    fn ip(&self, req: &http::Request, peer: &SocketAddr) -> String {
        if self.cfg.trust_proxy {
            if let Some(x) = req.header("x-forwarded-for") { if let Some(f) = x.split(',').next() { return f.trim().to_string(); } }
        }
        peer.ip().to_string()
    }
    fn origin_ok(&self, req: &http::Request) -> bool {
        match req.header("origin") {
            None => true,
            Some(o) => {
                let host = req.header("host").unwrap_or("");
                o.split("://").nth(1) == Some(host) || self.cfg.allowed_origins.iter().any(|a| a == o)
            }
        }
    }
    fn kill(&self, id: &str) {
        if let Some(mut s) = self.sessions.lock().unwrap().remove(id) {
            let _ = s.child.kill();
            let _ = s.child.wait();
            let _ = std::fs::remove_dir_all(&s.dir);
        }
    }
}

fn now_ms() -> f64 { SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as f64).unwrap_or(0.0) }

fn handle(app: &Arc<App>, mut st: TcpStream, peer: SocketAddr) {
    let req = match http::read_request(&mut st) { Ok(r) => r, Err(_) => return };
    let p = req.path.as_str();
    let m = req.method.as_str();

    if m == "GET" && p == "/api/health" {
        let n_s = app.sessions.lock().unwrap().len();
        return json_resp(&mut st, 200, obj(vec![
            ("name", s("hublou")), ("version", s(env!("CARGO_PKG_VERSION"))), ("impl", s("rust")),
            ("serverMode", Json::Bool(app.qemu.is_some() && app.cfg.server_mode)),
            ("accel", app.qemu.as_ref().map(|_| s(app.plan[0])).unwrap_or(Json::Null)),
            ("sessions", n(n_s as f64)), ("maxSessions", n(app.cfg.max_sessions as f64)),
            ("ttlMin", n((app.cfg.ttl.as_secs() / 60) as f64)), ("helperDownloads", s(&app.cfg.helper_url)),
        ]), &[]);
    }
    if m == "GET" && p == "/api/catalog" {
        let list: Vec<Json> = app.distros().iter().map(|d| {
            let Json::Obj(items) = d else { return d.clone() };
            let mut out: Vec<(String, Json)> = items.iter().filter(|(k, _)| k != "iso" && k != "boot").cloned().collect();
            out.push(("directBoot".into(), Json::Bool(d.get("boot").is_some() && app.iso_file(d).is_some())));
            let avail = match app.iso_file(d) { Some(f) => f.is_file(), None => d.get("iso").and_then(|i| i.get("url")).is_some() };
            out.push(("available".into(), Json::Bool(avail)));
            Json::Obj(out)
        }).collect();
        return json_resp(&mut st, 200, obj(vec![("version", app.catalog.get("version").cloned().unwrap_or(n(1.0))), ("distros", Json::Arr(list))]), &[]);
    }
    if m == "GET" && p.starts_with("/api/distro/") && p.ends_with("/iso") {
        let Some(id) = p.strip_prefix("/api/distro/").and_then(|r| r.strip_suffix("/iso")) else { return error(&mut st, 404, "not-found", "") };
        let Some(d) = app.distro(id) else { return error(&mut st, 404, "unknown-distro", "") };
        return match app.iso_file(d).and_then(|f| std::fs::metadata(&f).ok().filter(|m| m.is_file()).map(|m| (f, m.len()))) {
            Some((f, size)) => json_resp(&mut st, 200, obj(vec![("url", s(&format!("/iso/{id}"))), ("size", n(size as f64)), ("name", s(&f.file_name().unwrap_or_default().to_string_lossy()))]), &[]),
            None => error(&mut st, if d.get("iso").and_then(|i| i.get("file")).is_some() { 404 } else { 501 }, if d.get("iso").and_then(|i| i.get("file")).is_some() { "ISO_MISSING" } else { "remote-iso-unsupported" }, "serverul Rust servește doar ISO-uri locale"),
        };
    }
    if (m == "GET" || m == "HEAD") && p.starts_with("/iso/") {
        return serve_iso(app, &mut st, &req, &p[5..], m == "HEAD");
    }
    if m == "POST" && p == "/api/sessions" { return create_session(app, &mut st, &req, &peer); }
    if let Some(id) = p.strip_prefix("/api/sessions/") {
        if m == "GET" {
            let ss = app.sessions.lock().unwrap();
            return match ss.get(id) {
                Some(x) => { let left = x.expires.saturating_duration_since(Instant::now()).as_millis() as f64; drop_json(&mut st, obj(vec![("id", s(id)), ("expiresAt", n(now_ms() + left))])) }
                None => error(&mut st, 404, "no-such-session", ""),
            };
        }
        if m == "DELETE" {
            if !app.origin_ok(&req) { return error(&mut st, 403, "bad-origin", ""); }
            app.kill(id);
            return json_resp(&mut st, 200, obj(vec![("ok", Json::Bool(true))]), &[]);
        }
    }
    if m == "GET" && p.starts_with("/vnc/") && req.header("upgrade").map(|u| u.eq_ignore_ascii_case("websocket")).unwrap_or(false) {
        return tunnel(app, st, &req, &p[5..]);
    }
    if m == "GET" || m == "HEAD" { return serve_static(app, &mut st, p, m == "HEAD"); }
    error(&mut st, 404, "not-found", "");
}

fn drop_json(st: &mut TcpStream, v: Json) { json_resp(st, 200, v, &[]) }

fn serve_static(app: &App, st: &mut TcpStream, p: &str, head: bool) {
    let rel = p.trim_start_matches('/');
    if rel.split('/').any(|c| c == ".." || c.contains('\\') || c.contains('\0')) { return error(st, 403, "forbidden", ""); }
    let mut f = app.cfg.web.join(if rel.is_empty() { "index.html" } else { rel });
    if f.is_dir() { f = f.join("index.html"); }
    if !f.exists() && f.extension().is_none() { f.set_extension("html"); }
    let ok = match (f.canonicalize(), app.cfg.web.canonicalize()) { (Ok(a), Ok(b)) => a.starts_with(b) && a.is_file(), _ => false };
    if !ok { return error(st, 404, "not-found", ""); }
    let body = std::fs::read(&f).unwrap_or_default();
    let h = vec![
        ("Content-Type".to_string(), mime(&f).to_string()),
        ("X-Content-Type-Options".into(), "nosniff".into()),
        ("Content-Security-Policy".into(), format!("frame-ancestors {}", app.cfg.embed_ancestors)),
    ];
    http::respond(st, 200, &h, if head { b"" } else { &body });
}

fn parse_range(h: &str, size: u64) -> Option<(u64, u64)> {
    let r = h.strip_prefix("bytes=")?;
    if r.contains(',') || size == 0 { return None; }
    let (a, b) = r.split_once('-')?;
    if a.is_empty() { let n: u64 = b.parse().ok()?; if n == 0 { return None; } return Some((size.saturating_sub(n), size - 1)); }
    let start: u64 = a.parse().ok()?;
    let end: u64 = if b.is_empty() { size - 1 } else { b.parse::<u64>().ok()?.min(size - 1) };
    if start > end || start >= size { None } else { Some((start, end)) }
}

fn serve_iso(app: &App, st: &mut TcpStream, req: &http::Request, id: &str, head: bool) {
    let Some(f) = app.distro(id).and_then(|d| app.iso_file(d)) else { return error(st, 404, "unknown-iso", "") };
    let Ok(mut file) = File::open(&f) else { return error(st, 404, "ISO_MISSING", "") };
    let size = file.metadata().map(|m| m.len()).unwrap_or(0);
    let mut hdr = vec![
        ("Accept-Ranges".to_string(), "bytes".to_string()), ("Content-Type".into(), "application/octet-stream".into()),
        ("Access-Control-Allow-Origin".into(), "*".into()), ("Access-Control-Expose-Headers".into(), "Content-Range, Content-Length, Accept-Ranges".into()),
    ];
    let (status, start, end) = match req.header("range") {
        None => (200u16, 0, size.saturating_sub(1)),
        Some(r) => match parse_range(r, size) {
            Some((a, b)) => { hdr.push(("Content-Range".into(), format!("bytes {a}-{b}/{size}"))); (206, a, b) }
            None => { hdr.push(("Content-Range".into(), format!("bytes */{size}"))); return http::respond(st, 416, &hdr, b""); }
        },
    };
    let len = if size == 0 { 0 } else { end - start + 1 };
    let mut out = format!("HTTP/1.1 {} {}\r\n", status, if status == 206 { "Partial Content" } else { "OK" });
    for (k, v) in &hdr { out.push_str(&format!("{k}: {v}\r\n")); }
    out.push_str(&format!("Content-Length: {len}\r\nConnection: close\r\n\r\n"));
    if st.write_all(out.as_bytes()).is_err() || head { return; }
    if file.seek(SeekFrom::Start(start)).is_err() { return; }
    let mut left = len;
    let mut buf = vec![0u8; 256 * 1024];
    st.set_write_timeout(Some(Duration::from_secs(60))).ok();
    while left > 0 {
        let want = buf.len().min(left as usize);
        match file.read(&mut buf[..want]) { Ok(0) | Err(_) => break, Ok(k) => { if st.write_all(&buf[..k]).is_err() { break; } left -= k as u64; } }
    }
}

/// Boot direct: extrage nucleul și initrd din ISO-ul local (cache în BOOT_CACHE), întoarce (kernel, initrd, append).
fn prepare_boot(app: &App, d: &Json, iso: &Path) -> Option<(PathBuf, PathBuf, String)> {
    let b = d.get("boot")?;
    let id = d.get("id")?.as_str()?;
    let mut f = isofs::Iso::open(iso).ok()?;
    let kp = b.get("kernel")?.as_str()?;
    let ip = b.get("initrd")?.as_str()?;
    let (ko, ks) = f.find(kp).ok()??;
    let (io, is) = f.find(ip).ok()??;
    let append = b.get("append").and_then(|a| a.as_str()).unwrap_or("").replace("{label}", &f.label);
    let root = std::env::var("BOOT_CACHE").map(PathBuf::from).unwrap_or_else(|_| std::env::temp_dir().join("hublou-boot-cache"));
    let dir = root.join(format!("{id}-rs-{ko:x}-{io:x}-{ks:x}-{is:x}"));
    let (kout, iout) = (dir.join("kernel"), dir.join("initrd"));
    if !(kout.is_file() && iout.is_file()) {
        std::fs::create_dir_all(&dir).ok()?;
        for (out, off, size) in [(&kout, ko, ks), (&iout, io, is)] {
            let tmp = out.with_extension("part");
            let mut src = File::open(iso).ok()?;
            src.seek(SeekFrom::Start(off)).ok()?;
            let mut dst = File::create(&tmp).ok()?;
            std::io::copy(&mut src.take(size), &mut dst).ok()?;
            std::fs::rename(&tmp, out).ok()?;
        }
    }
    let _ = app;
    Some((kout, iout, append))
}

fn create_session(app: &Arc<App>, st: &mut TcpStream, req: &http::Request, peer: &SocketAddr) {
    if !app.origin_ok(req) { return error(st, 403, "bad-origin", ""); }
    let (Some(qemu), true) = (app.qemu.as_ref(), app.cfg.server_mode) else { return error(st, 503, "server-mode-off", "") };
    let Ok(body) = Json::parse(std::str::from_utf8(&req.body).unwrap_or("")) else { return error(st, 400, "bad-json", "") };
    let Some(d) = body.get("distro").and_then(|v| v.as_str()).and_then(|id| app.distro(id)) else { return error(st, 404, "unknown-distro", "") };
    let listed = d.get("modes").and_then(|m| m.as_array()).map(|a| a.iter().any(|x| x.as_str() == Some("server"))).unwrap_or(false);
    if !listed { return error(st, 400, "not-offered", "distribuția nu e oferită în modul server"); }
    let iso = if let Some(f) = app.iso_file(d) {
        if !f.is_file() { return error(st, 404, "ISO_MISSING", ""); }
        ("file", f.to_string_lossy().to_string())
    } else if let Some(u) = d.get("iso").and_then(|i| i.get("url")).and_then(|u| u.as_str()) {
        ("url", u.to_string())
    } else { return error(st, 501, "remote-iso-unsupported", "serverul Rust nu rezolvă ISO-uri din index"); };
    let ip = app.ip(req, peer);
    {
        let ss = app.sessions.lock().unwrap();
        if ss.len() >= app.cfg.max_sessions { return error(st, 503, "busy", "serverul este ocupat"); }
        if ss.values().filter(|x| x.ip == ip).count() >= app.cfg.per_ip { return error(st, 429, "rate-limit", ""); }
    }
    let max_ram = (sys::total_mem_mb() * 60 / 100).clamp(128, 8192);
    let dflt = d.get("ramMB").and_then(|v| v.as_f64()).unwrap_or(1024.0);
    let ram = (body.get("ramMB").and_then(|v| v.as_f64()).unwrap_or(dflt) as u64).clamp(128, max_ram);
    let cpus = (d.get("cpus").and_then(|v| v.as_f64()).unwrap_or(2.0) as usize).clamp(1, sys::cpus().min(4));
    let id = sys::token(16);
    let Ok(dir) = sys::unique_temp_dir() else { return error(st, 500, "tmp-failed", "") };
    let scratch = app.qemu_img.as_ref().and_then(|img| {
        let p = dir.join("scratch.qcow2");
        Command::new(img).args(["create", "-f", "qcow2"]).arg(&p).arg("4G").stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null()).status().ok().filter(|s| s.success()).map(|_| p)
    });
    let (Ok(vnc_port), Ok(ws_port)) = (sys::free_port(), sys::free_port()) else { let _ = std::fs::remove_dir_all(&dir); return error(st, 500, "no-free-port", "") };
    let password = sys::token(8);
    let esc = |x: &str| x.replace(',', ",,");
    let mut a: Vec<String> = Vec::new();
    let mut p = |items: &[&str]| a.extend(items.iter().map(|x| x.to_string()));
    p(&["-name", &esc(&format!("hublou-{}", &id[..5])), "-machine", "q35"]);
    for x in app.plan.iter() { match *x { "whpx" => p(&["-accel", "whpx,kernel-irqchip=off"]), "tcg" => p(&["-accel", "tcg,thread=multi"]), other => p(&["-accel", other]) } }
    p(&["-cpu", sys::cpu_for(app.plan.first().copied().unwrap_or("tcg")), "-m", &ram.to_string(), "-smp", &cpus.to_string(), "-display", "none", "-vga", "std", "-monitor", "none", "-serial", "none", "-parallel", "none", "-boot", "menu=off"]);
    p(&["-device", "qemu-xhci", "-device", "usb-tablet"]);
    match iso.0 {
        "file" => p(&["-blockdev", &format!("driver=file,filename={},node-name=isof,read-only=on", esc(&iso.1))]),
        _ => p(&["-blockdev", &format!("driver={},url={},node-name=isof,read-only=on,readahead=2097152", if iso.1.starts_with("https:") { "https" } else { "http" }, esc(&iso.1))]),
    }
    p(&["-blockdev", "driver=raw,file=isof,node-name=iso0,read-only=on", "-device", "ide-cd,drive=iso0,bootindex=1"]);
    if iso.0 == "file" {
        if let Some((k, i, ap)) = prepare_boot(app, d, Path::new(&iso.1)) {
            p(&["-kernel", &k.to_string_lossy(), "-initrd", &i.to_string_lossy()]);
            if !ap.is_empty() { p(&["-append", &ap]); }
        }
    }
    if let Some(sc) = &scratch { p(&["-blockdev", &format!("driver=qcow2,file.driver=file,file.filename={},node-name=hd0", esc(&sc.to_string_lossy())), "-device", "virtio-blk-pci,drive=hd0,bootindex=2"]); }
    let nic = match std::env::var("NET_MODE").as_deref() { Ok("internet") => "user", Ok("none") => "none", _ => "user,restrict=on" };
    p(&["-nic", nic, "-audiodev", "none,id=hsnd", "-device", "intel-hda", "-device", "hda-output,audiodev=hsnd"]);
    p(&["-object", &format!("secret,id=vncpw,data={}", esc(&password))]);
    p(&["-vnc", &format!("127.0.0.1:{},websocket={},password-secret=vncpw,audiodev=hsnd", vnc_port as i32 - 5900, ws_port)]);
    let log = dir.join("qemu.log");
    let mut cmd = Command::new(qemu);
    cmd.args(&a).stdin(Stdio::null()).stdout(Stdio::null());
    cmd.stderr(OpenOptions::new().create(true).append(true).open(&log).map(Stdio::from).unwrap_or_else(|_| Stdio::null()));
    #[cfg(target_os = "linux")]
    unsafe {
        use std::os::unix::process::CommandExt;
        extern "C" { fn prctl(option: i32, a2: u64, a3: u64, a4: u64, a5: u64) -> i32; }
        cmd.pre_exec(|| { prctl(1, 9, 0, 0, 0); Ok(()) });
    }
    let Ok(mut child) = spawn_long_lived(cmd) else { let _ = std::fs::remove_dir_all(&dir); return error(st, 500, "spawn-failed", "") };
    let addr: SocketAddr = format!("127.0.0.1:{ws_port}").parse().unwrap();
    let deadline = Instant::now() + Duration::from_secs(30);
    let mut up = false;
    while Instant::now() < deadline {
        if let Ok(Some(_)) = child.try_wait() { break; }
        if TcpStream::connect_timeout(&addr, Duration::from_millis(200)).is_ok() { up = true; break; }
        thread::sleep(Duration::from_millis(150));
    }
    if !up {
        let _ = child.kill(); let _ = child.wait();
        let tail = std::fs::read_to_string(&log).unwrap_or_default();
        let hint = if tail.contains("Unknown driver 'http") { "instalează qemu-block-extra" } else { "QEMU nu a pornit" };
        let _ = std::fs::remove_dir_all(&dir);
        return error(st, 500, "qemu-failed", hint);
    }
    let ttl = app.cfg.ttl;
    app.sessions.lock().unwrap().insert(id.clone(), Session { child, dir, ws_port, ip, expires: Instant::now() + ttl, attached: 0, idle_since: Some(Instant::now()) });
    json_resp(st, 201, obj(vec![
        ("id", s(&id)), ("ws", s(&format!("/vnc/{id}"))), ("password", s(&password)),
        ("expiresAt", n(now_ms() + ttl.as_millis() as f64)), ("ramMB", n(ram as f64)), ("accel", s(app.plan[0])),
    ]), &[]);
}

/// Tunel TCP către WebSocket-ul propriu al QEMU: nu analizăm cadrele, doar retrimitem baiții.
fn tunnel(app: &Arc<App>, mut st: TcpStream, req: &http::Request, id: &str) {
    if !app.origin_ok(req) { return error(&mut st, 403, "bad-origin", ""); }
    let Some(key) = req.header("sec-websocket-key") else { return error(&mut st, 400, "bad-handshake", "") };
    if key.len() > 64 || key.contains(['\r', '\n']) { return error(&mut st, 400, "bad-handshake", ""); }
    let port = {
        let mut ss = app.sessions.lock().unwrap();
        match ss.get_mut(id) { Some(x) => { x.attached += 1; x.idle_since = None; x.ws_port } None => { drop(ss); return error(&mut st, 404, "no-such-session", ""); } }
    };
    let done = |app: &App| { if let Some(x) = app.sessions.lock().unwrap().get_mut(id) { x.attached = x.attached.saturating_sub(1); if x.attached == 0 { x.idle_since = Some(Instant::now()); } } };
    let Ok(mut q) = TcpStream::connect(("127.0.0.1", port)) else { done(app); return error(&mut st, 502, "vm-unreachable", "") };
    let hs = format!("GET / HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: {key}\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Protocol: binary\r\n\r\n");
    if q.write_all(hs.as_bytes()).is_err() { done(app); return; }
    st.set_read_timeout(None).ok();
    let (mut c2, mut q2) = match (st.try_clone(), q.try_clone()) { (Ok(a), Ok(b)) => (a, b), _ => { done(app); return } };
    let up = thread::spawn(move || { let _ = std::io::copy(&mut c2, &mut q2); let _ = q2.shutdown(Shutdown::Both); });
    let _ = std::io::copy(&mut q, &mut st);
    let _ = st.shutdown(Shutdown::Both);
    let _ = up.join();
    done(app);
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.iter().any(|a| a == "--help" || a == "-h") {
        println!("hublou-server (Rust, std only)\nMediu: HOST PORT ISO_DIR WEB_DIR CATALOG MAX_SESSIONS SESSION_TTL_MIN SERVER_MODE ALLOWED_ORIGINS EMBED_ANCESTORS TRUST_PROXY QEMU_BIN HELPER_URL\nRulează din rădăcina depozitului HUBLOU.");
        return;
    }
    let root = std::env::var("HUBLOU_ROOT").map(PathBuf::from).unwrap_or_else(|_| std::env::current_dir().unwrap());
    let cat_path = std::env::var("CATALOG").map(PathBuf::from).unwrap_or_else(|_| root.join("catalog/distros.json"));
    let catalog = match std::fs::read_to_string(&cat_path).map_err(|e| e.to_string()).and_then(|t| Json::parse(&t)) {
        Ok(c) => c, Err(e) => { eprintln!("catalog ilizibil ({}): {e}", cat_path.display()); std::process::exit(1); }
    };
    let qemu = sys::find_qemu(None);
    let cfg = Cfg {
        web: std::env::var("WEB_DIR").map(PathBuf::from).unwrap_or_else(|_| root.join("web")),
        iso_dir: std::env::var("ISO_DIR").map(PathBuf::from).unwrap_or_else(|_| root.join("isos")),
        max_sessions: env_n("MAX_SESSIONS", 4) as usize,
        ttl: Duration::from_secs(env_n("SESSION_TTL_MIN", 20) * 60),
        server_mode: std::env::var("SERVER_MODE").map(|v| v != "0").unwrap_or(true),
        allowed_origins: std::env::var("ALLOWED_ORIGINS").unwrap_or_default().split(',').map(|x| x.trim().to_string()).filter(|x| !x.is_empty()).collect(),
        embed_ancestors: std::env::var("EMBED_ANCESTORS").unwrap_or_else(|_| "*".into()),
        trust_proxy: std::env::var("TRUST_PROXY").map(|v| v == "1").unwrap_or(false),
        helper_url: std::env::var("HELPER_URL").unwrap_or_else(|_| "https://github.com/chiuta/HUBLOU/releases/latest".into()),
        per_ip: 2,
    };
    let host = std::env::var("HOST").unwrap_or_else(|_| "0.0.0.0".into());
    let port = env_n("PORT", 8080);
    let app = Arc::new(App { qemu_img: sys::find_qemu_img(), plan: { let mut iss = Vec::new(); let pl = sys::accel_plan_for(qemu.as_deref(), &mut iss); for i in &iss { eprintln!("accelerare indisponibilă: {i}"); } pl }, cfg, catalog, qemu, sessions: Mutex::new(HashMap::new()) });
    let listener = match TcpListener::bind(format!("{host}:{port}")) { Ok(l) => l, Err(e) => { eprintln!("nu pot asculta pe {host}:{port}: {e}"); std::process::exit(1); } };
    println!("HUBLOU (Rust) pornit pe http://{host}:{port}");
    println!("  ISO-uri locale: {}", app.cfg.iso_dir.display());
    println!("  Mod server: {}", match &app.qemu { Some(q) if app.cfg.server_mode => format!("activ ({q}, accel {})", app.plan[0]), _ => "dezactivat".into() });
    // supraveghetor: TTL, sesiuni fără client mai mult de 30 s, procese QEMU căzute
    let sup = Arc::clone(&app);
    thread::spawn(move || loop {
        thread::sleep(Duration::from_secs(1));
        let dead: Vec<String> = {
            let mut ss = sup.sessions.lock().unwrap();
            ss.iter_mut().filter_map(|(id, x)| {
                let gone = matches!(x.child.try_wait(), Ok(Some(_)));
                let idle = x.idle_since.map(|t| t.elapsed() > Duration::from_secs(30)).unwrap_or(false);
                (gone || idle || Instant::now() > x.expires).then(|| id.clone())
            }).collect()
        };
        for id in dead { sup.kill(&id); }
    });
    for conn in listener.incoming() {
        let Ok(st) = conn else { continue };
        let Ok(peer) = st.peer_addr() else { continue };
        let a = Arc::clone(&app);
        thread::spawn(move || handle(&a, st, peer));
    }
}
