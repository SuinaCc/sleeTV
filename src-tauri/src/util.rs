use serde_json::Value;
use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};
use std::time::{SystemTime, UNIX_EPOCH};

pub fn now_ts() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0)
}

pub fn now_ms() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as i64).unwrap_or(0)
}

pub fn short_hash(input: &str) -> String {
    let mut h = DefaultHasher::new();
    input.hash(&mut h);
    format!("{:016x}", h.finish())[..16].to_string()
}

pub fn json_str(v: &Value) -> String {
    match v {
        Value::String(s) => s.clone(),
        Value::Number(n) => n.to_string(),
        Value::Bool(b) => b.to_string(),
        _ => String::new(),
    }
}

pub fn json_i64(v: &Value) -> Option<i64> {
    match v {
        Value::Number(n) => n.as_i64().or_else(|| n.as_f64().map(|f| f as i64)),
        Value::String(s) => s.trim().parse::<i64>().ok(),
        Value::Bool(b) => Some(if *b { 1 } else { 0 }),
        _ => None,
    }
}

pub fn json_bool(v: &Value, default: bool) -> bool {
    match v {
        Value::Bool(b) => *b,
        Value::Number(n) => n.as_i64().map(|i| i != 0).unwrap_or(default),
        Value::String(s) => {
            let s = s.trim().to_ascii_lowercase();
            if s.is_empty() { default } else { matches!(s.as_str(), "1" | "true" | "yes" | "on") }
        }
        _ => default,
    }
}

pub fn value_field_str(v: &Value, keys: &[&str]) -> String {
    for k in keys {
        if let Some(val) = v.get(*k) {
            let s = json_str(val);
            if !s.trim().is_empty() {
                return s.trim().to_string();
            }
        }
    }
    String::new()
}

/// Resolve a possibly-relative URL against a base URL.
pub fn resolve_url(base: &str, path: &str) -> String {
    let path = path.trim();
    if path.is_empty() {
        return String::new();
    }
    if path.starts_with("http://") || path.starts_with("https://") {
        return path.to_string();
    }
    if let Ok(base_url) = url::Url::parse(base) {
        if let Ok(joined) = base_url.join(path) {
            return joined.to_string();
        }
    }
    path.to_string()
}

/// Origin (scheme://host[:port]) for Referer purposes.
pub fn origin_of(raw: &str) -> String {
    match url::Url::parse(raw) {
        Ok(u) => match (u.scheme(), u.host_str()) {
            (s, Some(h)) => {
                if let Some(p) = u.port() {
                    format!("{}://{}:{}", s, h, p)
                } else {
                    format!("{}://{}", s, h)
                }
            }
            _ => String::new(),
        },
        Err(_) => String::new(),
    }
}

pub fn percent_encode(s: &str) -> String {
    let mut out = String::with_capacity(s.len() * 2);
    for b in s.bytes() {
        if b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.' | b'~') {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{:02X}", b));
        }
    }
    out
}

pub fn percent_decode(s: &str) -> Option<String> {
    let bytes = s.as_bytes();
    let mut out: Vec<u8> = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            let hi = (bytes[i + 1] as char).to_digit(16)?;
            let lo = (bytes[i + 2] as char).to_digit(16)?;
            out.push((hi * 16 + lo) as u8);
            i += 3;
        } else if bytes[i] == b'+' {
            out.push(b' ');
            i += 1;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8(out).ok()
}

fn decode_entities(input: &str) -> String {
    let mut out = input
        .replace("&nbsp;", " ")
        .replace("&amp;", "&")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&apos;", "'")
        .replace("&ldquo;", "“")
        .replace("&rdquo;", "”");
    // numeric entities: &#123; and &#x1F600;
    let mut result = String::with_capacity(out.len());
    let chars: Vec<char> = out.chars().collect();
    let mut i = 0;
    while i < chars.len() {
        if chars[i] == '&' && i + 2 < chars.len() && chars[i + 1] == '#' {
            let mut j = i + 2;
            let hex = chars.get(j) == Some(&'x') || chars.get(j) == Some(&'X');
            if hex {
                j += 1;
            }
            let start = j;
            while j < chars.len() && chars[j] != ';' && j - start < 8 {
                j += 1;
            }
            if j < chars.len() && chars[j] == ';' && j > start {
                let num: String = chars[start..j].iter().collect();
                if let Ok(cp) = u32::from_str_radix(&num, if hex { 16 } else { 10 }) {
                    if let Some(ch) = char::from_u32(cp) {
                        result.push(ch);
                        i = j + 1;
                        continue;
                    }
                }
            }
        }
        result.push(chars[i]);
        i += 1;
    }
    out = result;
    out
}

/// Convert a possibly-HTML description into safe plain text.
pub fn html_to_text(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut in_tag = false;
    let mut tag = String::new();
    for ch in input.chars() {
        match ch {
            '<' => {
                in_tag = true;
                tag.clear();
            }
            '>' => {
                in_tag = false;
                let t = tag.trim().to_ascii_lowercase();
                if t.starts_with("br") || t == "/p" || t == "p" || t == "/div" || t == "div" || t.starts_with("p ") || t.starts_with("/p ") || t == "li" || t == "/li" {
                    if !out.ends_with('\n') {
                        out.push('\n');
                    }
                }
            }
            c => {
                if in_tag {
                    if tag.len() < 32 {
                        tag.push(c);
                    }
                } else {
                    out.push(c);
                }
            }
        }
    }
    let decoded = decode_entities(&out);
    let mut cleaned = String::with_capacity(decoded.len());
    let mut last_blank = false;
    for line in decoded.lines() {
        let l = line.trim();
        if l.is_empty() {
            if !last_blank && !cleaned.is_empty() {
                cleaned.push('\n');
            }
            last_blank = true;
        } else {
            cleaned.push_str(l);
            cleaned.push('\n');
            last_blank = false;
        }
    }
    cleaned.trim().to_string()
}

/// Classify a playable URL for the built-in player.
pub fn guess_kind(raw: &str) -> &'static str {
    let lower = raw.to_ascii_lowercase();
    let path = lower.split('?').next().unwrap_or(&lower);
    let path = path.split('#').next().unwrap_or(path);
    if path.ends_with(".m3u8") || lower.contains(".m3u8?") || lower.contains("/m3u8") {
        "hls"
    } else if path.ends_with(".flv") || lower.contains(".flv?") {
        "unsupported"
    } else if path.ends_with(".mp4") || path.ends_with(".m4v") || path.ends_with(".mov") || path.ends_with(".webm") {
        "mp4"
    } else if path.ends_with(".mp3") || path.ends_with(".aac") || path.ends_with(".m4a") {
        "mp4"
    } else {
        // Common direct links without extension: let the media element try progressive playback.
        "mp4"
    }
}

pub fn extension_from_url(raw: &str) -> Option<String> {
    let parsed = url::Url::parse(raw).ok()?;
    let path = parsed.path();
    let name = path.rsplit('/').next()?;
    let ext = name.rsplit_once('.')?.1.to_ascii_lowercase();
    if ext.len() >= 2 && ext.len() <= 5 && ext.chars().all(|c| c.is_ascii_alphanumeric()) {
        Some(ext)
    } else {
        None
    }
}

pub fn truncate(s: &str, max: usize) -> String {
    if s.chars().count() <= max {
        s.to_string()
    } else {
        let mut out: String = s.chars().take(max).collect();
        out.push('…');
        out
    }
}

pub fn sanitize_filename(name: &str) -> String {
    name.chars()
        .map(|c| if c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.') { c } else { '_' })
        .collect()
}
