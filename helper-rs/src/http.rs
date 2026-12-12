//! HTTP/1.1 minimal (clean-room) pe std::net: citire cerere cu limite și scriere răspuns. Licență: Apache-2.0
use std::io::{Read, Write};
use std::net::TcpStream;
use std::time::Duration;

pub struct Request {
    pub method: String,
    pub path: String,
    pub headers: Vec<(String, String)>,
    pub body: Vec<u8>,
}

impl Request {
    pub fn header(&self, name: &str) -> Option<&str> {
        self.headers.iter().find(|(k, _)| k == name).map(|(_, v)| v.as_str())
    }
}

const MAX_HEAD: usize = 16 * 1024;
const MAX_BODY: usize = 8 * 1024;

fn find(h: &[u8], n: &[u8]) -> Option<usize> { h.windows(n.len()).position(|w| w == n) }

pub fn read_request(s: &mut TcpStream) -> Result<Request, String> {
    s.set_read_timeout(Some(Duration::from_secs(10))).ok();
    let mut buf: Vec<u8> = Vec::with_capacity(2048);
    let mut tmp = [0u8; 2048];
    let head_end = loop {
        if let Some(p) = find(&buf, b"\r\n\r\n") { break p; }
        if buf.len() > MAX_HEAD { return Err("antet prea mare".into()); }
        let n = s.read(&mut tmp).map_err(|e| e.to_string())?;
        if n == 0 { return Err("conexiune închisă".into()); }
        buf.extend_from_slice(&tmp[..n]);
    };
    let head = std::str::from_utf8(&buf[..head_end]).map_err(|_| "antet non-UTF-8".to_string())?;
    let mut lines = head.split("\r\n");
    let first = lines.next().ok_or("cerere goală")?;
    let mut parts = first.split_whitespace();
    let method = parts.next().ok_or("metodă lipsă")?.to_string();
    let target = parts.next().ok_or("cale lipsă")?;
    let version = parts.next().ok_or("versiune lipsă")?;
    if !version.starts_with("HTTP/1.") { return Err("versiune HTTP neacceptată".into()); }
    let path = target.split(['?', '#']).next().unwrap_or("/").to_string();
    let mut headers = Vec::new();
    for l in lines {
        if let Some((k, v)) = l.split_once(':') { headers.push((k.trim().to_ascii_lowercase(), v.trim().to_string())); }
    }
    let cl = headers.iter().find(|(k, _)| k == "content-length").and_then(|(_, v)| v.parse::<usize>().ok()).unwrap_or(0);
    if cl > MAX_BODY { return Err("corp prea mare".into()); }
    let mut body = buf[head_end + 4..].to_vec();
    while body.len() < cl {
        let n = s.read(&mut tmp).map_err(|e| e.to_string())?;
        if n == 0 { return Err("corp incomplet".into()); }
        body.extend_from_slice(&tmp[..n]);
    }
    body.truncate(cl);
    Ok(Request { method, path, headers, body })
}

pub fn respond(s: &mut TcpStream, status: u16, headers: &[(String, String)], body: &[u8]) {
    let reason = match status {
        200 => "OK", 201 => "Created", 204 => "No Content", 400 => "Bad Request", 403 => "Forbidden", 404 => "Not Found",
        409 => "Conflict", 413 => "Payload Too Large", 429 => "Too Many Requests", 500 => "Internal Server Error", 503 => "Service Unavailable",
        _ => "OK",
    };
    let mut h = format!("HTTP/1.1 {status} {reason}\r\n");
    for (k, v) in headers {
        if v.contains('\r') || v.contains('\n') { continue; } // nu lăsăm valori cu salt de linie în antete
        h.push_str(&format!("{k}: {v}\r\n"));
    }
    h.push_str(&format!("Content-Length: {}\r\nConnection: close\r\n\r\n", body.len()));
    let _ = s.write_all(h.as_bytes());
    let _ = s.write_all(body);
    let _ = s.flush();
}
