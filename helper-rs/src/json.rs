//! JSON minimal (clean-room): parser și serializare, suficient pentru cererile ajutorului. Licență: Apache-2.0
use std::fmt;

#[derive(Debug, Clone, PartialEq)]
pub enum Json {
    Null,
    Bool(bool),
    Num(f64),
    Str(String),
    Arr(Vec<Json>),
    Obj(Vec<(String, Json)>),
}

impl Json {
    pub fn parse(s: &str) -> Result<Json, String> {
        let mut p = Parser { b: s.as_bytes(), i: 0 };
        p.ws();
        let v = p.value(0)?;
        p.ws();
        if p.i != p.b.len() {
            return Err("date în plus după JSON".into());
        }
        Ok(v)
    }
    pub fn get(&self, k: &str) -> Option<&Json> {
        match self {
            Json::Obj(o) => o.iter().find(|(kk, _)| kk == k).map(|(_, v)| v),
            _ => None,
        }
    }
    pub fn as_str(&self) -> Option<&str> {
        if let Json::Str(s) = self { Some(s) } else { None }
    }
    pub fn as_f64(&self) -> Option<f64> {
        if let Json::Num(n) = self { Some(*n) } else { None }
    }
    pub fn as_bool(&self) -> Option<bool> {
        if let Json::Bool(b) = self { Some(*b) } else { None }
    }
    pub fn as_array(&self) -> Option<&[Json]> {
        if let Json::Arr(a) = self { Some(a) } else { None }
    }
}

pub fn obj(items: Vec<(&str, Json)>) -> Json {
    Json::Obj(items.into_iter().map(|(k, v)| (k.to_string(), v)).collect())
}
pub fn s(v: &str) -> Json { Json::Str(v.to_string()) }
pub fn n(v: f64) -> Json { Json::Num(v) }

fn escape_into(out: &mut String, s: &str) {
    out.push('"');
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
}

impl fmt::Display for Json {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Json::Null => f.write_str("null"),
            Json::Bool(b) => write!(f, "{b}"),
            Json::Num(n) => {
                if n.is_finite() && n.fract() == 0.0 && n.abs() < 9e15 { write!(f, "{}", *n as i64) } else if n.is_finite() { write!(f, "{n}") } else { f.write_str("null") }
            }
            Json::Str(s) => { let mut o = String::new(); escape_into(&mut o, s); f.write_str(&o) }
            Json::Arr(a) => {
                f.write_str("[")?;
                for (i, v) in a.iter().enumerate() { if i > 0 { f.write_str(",")?; } write!(f, "{v}")?; }
                f.write_str("]")
            }
            Json::Obj(o) => {
                f.write_str("{")?;
                for (i, (k, v)) in o.iter().enumerate() {
                    if i > 0 { f.write_str(",")?; }
                    let mut e = String::new();
                    escape_into(&mut e, k);
                    write!(f, "{e}:{v}")?;
                }
                f.write_str("}")
            }
        }
    }
}

struct Parser<'a> { b: &'a [u8], i: usize }

impl<'a> Parser<'a> {
    fn ws(&mut self) { while self.i < self.b.len() && matches!(self.b[self.i], b' ' | b'\t' | b'\n' | b'\r') { self.i += 1; } }
    fn peek(&self) -> Option<u8> { self.b.get(self.i).copied() }
    fn eat(&mut self, c: u8) -> Result<(), String> {
        if self.peek() == Some(c) { self.i += 1; Ok(()) } else { Err(format!("se aștepta '{}' la poziția {}", c as char, self.i)) }
    }
    fn lit(&mut self, word: &str, v: Json) -> Result<Json, String> {
        if self.b[self.i..].starts_with(word.as_bytes()) { self.i += word.len(); Ok(v) } else { Err(format!("literal invalid la {}", self.i)) }
    }
    fn value(&mut self, depth: usize) -> Result<Json, String> {
        if depth > 32 { return Err("JSON prea adânc".into()); }
        match self.peek() {
            Some(b'{') => {
                self.i += 1;
                let mut items = Vec::new();
                self.ws();
                if self.peek() == Some(b'}') { self.i += 1; return Ok(Json::Obj(items)); }
                loop {
                    self.ws();
                    let k = self.string()?;
                    self.ws();
                    self.eat(b':')?;
                    self.ws();
                    items.push((k, self.value(depth + 1)?));
                    self.ws();
                    match self.peek() {
                        Some(b',') => self.i += 1,
                        Some(b'}') => { self.i += 1; return Ok(Json::Obj(items)); }
                        _ => return Err(format!("se aștepta ',' sau '}}' la {}", self.i)),
                    }
                }
            }
            Some(b'[') => {
                self.i += 1;
                let mut items = Vec::new();
                self.ws();
                if self.peek() == Some(b']') { self.i += 1; return Ok(Json::Arr(items)); }
                loop {
                    self.ws();
                    items.push(self.value(depth + 1)?);
                    self.ws();
                    match self.peek() {
                        Some(b',') => self.i += 1,
                        Some(b']') => { self.i += 1; return Ok(Json::Arr(items)); }
                        _ => return Err(format!("se aștepta ',' sau ']' la {}", self.i)),
                    }
                }
            }
            Some(b'"') => Ok(Json::Str(self.string()?)),
            Some(b't') => self.lit("true", Json::Bool(true)),
            Some(b'f') => self.lit("false", Json::Bool(false)),
            Some(b'n') => self.lit("null", Json::Null),
            Some(c) if c == b'-' || c.is_ascii_digit() => {
                let st = self.i;
                self.i += 1;
                while self.i < self.b.len() && matches!(self.b[self.i], b'0'..=b'9' | b'.' | b'e' | b'E' | b'+' | b'-') { self.i += 1; }
                std::str::from_utf8(&self.b[st..self.i]).ok().and_then(|t| t.parse::<f64>().ok()).map(Json::Num).ok_or_else(|| "număr invalid".to_string())
            }
            _ => Err(format!("valoare neașteptată la {}", self.i)),
        }
    }
    fn hex4(&mut self) -> Result<u32, String> {
        if self.i + 4 > self.b.len() { return Err("\\u incomplet".into()); }
        let t = std::str::from_utf8(&self.b[self.i..self.i + 4]).map_err(|_| "\\u invalid")?;
        self.i += 4;
        u32::from_str_radix(t, 16).map_err(|_| "\\u invalid".to_string())
    }
    fn string(&mut self) -> Result<String, String> {
        self.eat(b'"')?;
        let mut out: Vec<u8> = Vec::new();
        loop {
            let c = self.peek().ok_or("șir neterminat")?;
            self.i += 1;
            match c {
                b'"' => return String::from_utf8(out).map_err(|_| "UTF-8 invalid".to_string()),
                b'\\' => {
                    let e = self.peek().ok_or("escape neterminat")?;
                    self.i += 1;
                    let ch = match e {
                        b'"' => '"', b'\\' => '\\', b'/' => '/', b'b' => '\u{8}', b'f' => '\u{c}', b'n' => '\n', b'r' => '\r', b't' => '\t',
                        b'u' => {
                            let mut cp = self.hex4()?;
                            if (0xD800..0xDC00).contains(&cp) {
                                if self.b[self.i..].starts_with(b"\\u") {
                                    self.i += 2;
                                    let lo = self.hex4()?;
                                    if !(0xDC00..0xE000).contains(&lo) { return Err("surogat invalid".into()); }
                                    cp = 0x10000 + ((cp - 0xD800) << 10) + (lo - 0xDC00);
                                } else { return Err("surogat invalid".into()); }
                            }
                            char::from_u32(cp).ok_or("cod Unicode invalid")?
                        }
                        _ => return Err("escape necunoscut".into()),
                    };
                    let mut buf = [0u8; 4];
                    out.extend_from_slice(ch.encode_utf8(&mut buf).as_bytes());
                }
                c if c < 0x20 => return Err("caracter de control în șir".into()),
                c => out.push(c),
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn parse_and_get() {
        let j = Json::parse(r#" {"isoUrl":"http://a/b","ramMB":512,"uefi":true,"x":null,"l":[1,2,{"k":"v"}]} "#).unwrap();
        assert_eq!(j.get("isoUrl").unwrap().as_str(), Some("http://a/b"));
        assert_eq!(j.get("ramMB").unwrap().as_f64(), Some(512.0));
        assert_eq!(j.get("uefi").unwrap().as_bool(), Some(true));
        assert_eq!(j.get("l").unwrap().as_array().unwrap().len(), 3);
    }
    #[test]
    fn escapes_and_unicode() {
        let j = Json::parse(r#""a\n\"é😀""#).unwrap();
        assert_eq!(j.as_str(), Some("a\n\"é😀"));
        assert_eq!(s("a\"\n\u{1}").to_string(), "\"a\\\"\\n\\u0001\"");
    }
    #[test]
    fn rejects_garbage() {
        for bad in ["", "{", "{\"a\":}", "[1,]", "{\"a\":1} x", "\"\u{1}\"", "nul"] { assert!(Json::parse(bad).is_err(), "{bad:?}"); }
        let deep = "[".repeat(100) + &"]".repeat(100);
        assert!(Json::parse(&deep).is_err());
    }
    #[test]
    fn roundtrip() {
        let j = obj(vec![("a", n(1.0)), ("b", s("x\"y")), ("c", Json::Bool(false))]);
        assert_eq!(Json::parse(&j.to_string()).unwrap(), j);
        assert_eq!(j.to_string(), r#"{"a":1,"b":"x\"y","c":false}"#);
    }
}
