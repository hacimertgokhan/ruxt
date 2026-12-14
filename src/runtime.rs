//! Request-time rendering. Templates are loaded only from trusted project files.
use crate::Site;
use anyhow::{Context, Result, ensure};
use axum::{
    Router,
    extract::{DefaultBodyLimit, Query, State},
    http::{StatusCode, Uri, header},
    response::{IntoResponse, Response},
    routing::get,
};
use serde_json::Value;
use std::{
    collections::BTreeMap,
    fs,
    hash::{DefaultHasher, Hash, Hasher},
    path::Path,
    sync::Arc,
};

enum View {
    Html(Vec<u8>),
    Json(Value),
}
/// Immutable snapshot of a project. Reuse it across requests.
pub struct Runtime {
    site: Site,
    routes: matchit::Router<View>,
    sources: BTreeMap<String, String>,
}
type Fields = BTreeMap<String, String>;

fn route(key: &str) -> Result<String> {
    let mut result = String::new();
    let mut fields = std::collections::HashSet::new();
    for part in key.split('/') {
        result.push('/');
        if let Some(param) = part.strip_prefix('[').and_then(|s| s.strip_suffix(']')) {
            let (name, star) = param.strip_prefix("...").map_or((param, ""), |v| (v, "*"));
            ensure!(
                !name.is_empty()
                    && name.bytes().all(|c| c.is_ascii_alphanumeric() || c == b'_')
                    && fields.insert(name),
                "invalid or duplicate parameter in {key}"
            );
            result.push_str(&format!("{{{star}{name}}}"));
        } else {
            ensure!(
                part.bytes()
                    .all(|c| c.is_ascii_alphanumeric() || b"_-.".contains(&c)),
                "invalid route {key}"
            );
            result.push_str(part);
        }
    }
    Ok(result)
}

// Insert values once, without treating input as template source.
fn fill(template: &str, values: &Fields, html: bool) -> String {
    let mut out = String::new();
    let mut rest = template;
    while let Some((before, tail)) = rest.split_once("{{") {
        out.push_str(before);
        let Some((key, after)) = tail.split_once("}}") else {
            out.push_str("{{");
            rest = tail;
            break;
        };
        if let Some(value) = values.get(key.trim()) {
            if html {
                for c in value.chars() {
                    match c {
                        '&' => out.push_str("&amp;"),
                        '<' => out.push_str("&lt;"),
                        '>' => out.push_str("&gt;"),
                        '"' => out.push_str("&quot;"),
                        '\'' => out.push_str("&#39;"),
                        _ => out.push(c),
                    }
                }
            } else {
                out.push_str(value)
            }
        }
        rest = after;
    }
    out.push_str(rest);
    out
}
fn interpolate(v: &mut Value, values: &Fields) {
    match v {
        Value::String(s) => *s = fill(s, values, false),
        Value::Object(map) => map.values_mut().for_each(|v| interpolate(v, values)),
        Value::Array(a) => a.iter_mut().for_each(|v| interpolate(v, values)),
        _ => {}
    }
}
impl Runtime {
    pub fn load(root: impl AsRef<Path>) -> Result<Self> {
        let root = root.as_ref();
        let site = Site::from_root(root)?;
        let mut app = Self {
            site,
            routes: matchit::Router::new(),
            sources: BTreeMap::new(),
        };
        let dir = root.join("server");
        if dir.try_exists()? {
            ensure!(
                dir.symlink_metadata()?.is_dir(),
                "expected a server directory"
            );
            let layout = fs::read_to_string(root.join("layout.html"))?;
            for kind in ["pages", "api"] {
                let path = dir.join(kind);
                if path.try_exists()? {
                    app.collect(&path, "", kind == "api", &layout)?
                }
            }
        }
        ensure!(
            app.site.lookup("/").is_some() || app.sources.contains_key("/"),
            "a static or server index.html is required"
        );
        Ok(app)
    }
    fn collect(&mut self, dir: &Path, prefix: &str, api: bool, layout: &str) -> Result<()> {
        ensure!(dir.symlink_metadata()?.is_dir(), "expected a directory");
        for entry in fs::read_dir(dir)? {
            let item = entry?;
            let name = item
                .file_name()
                .into_string()
                .map_err(|_| anyhow::anyhow!("non UTF-8 filename"))?;
            if name.starts_with('.') {
                continue;
            }
            let kind = item.file_type()?;
            if kind.is_dir() {
                self.collect(&item.path(), &format!("{prefix}{name}/"), api, layout)?;
                continue;
            }
            if !kind.is_file() {
                continue;
            }
            let Some(stem) = name.strip_suffix(if api { ".json" } else { ".html" }) else {
                continue;
            };
            ensure!(!stem.is_empty(), "empty route");
            let key = if stem == "index" {
                prefix.trim_end_matches('/').to_string()
            } else {
                format!("{prefix}{stem}")
            };
            let mut url = route(&key)?;
            if api {
                url = format!("/api{}", url.trim_end_matches('/'))
            }
            ensure!(
                self.site.lookup(&url).is_none() && !url.starts_with("/__ruxt"),
                "reserved or duplicate route {url}"
            );
            let source = fs::read_to_string(item.path())?;
            let view = if api {
                View::Json(serde_json::from_str(&source).with_context(|| url.clone())?)
            } else {
                View::Html(crate::render(layout, &source)?)
            };
            self.routes
                .insert(url.clone(), view)
                .with_context(|| format!("conflicting server route {url}"))?;
            self.sources.insert(url, source);
        }
        Ok(())
    }
    pub fn site(&self) -> &Site {
        &self.site
    }
    pub fn revision(&self) -> String {
        let mut hash = DefaultHasher::new();
        self.site.revision().hash(&mut hash);
        self.sources.hash(&mut hash);
        format!("{:016x}", hash.finish())
    }
    pub fn resolve(&self, uri: &Uri) -> Result<Option<(String, Vec<u8>)>> {
        let path = uri.path();
        if let Some((key, bytes)) = self.site.lookup(path) {
            return Ok(Some((key.to_string(), bytes.to_owned())));
        }
        if path.starts_with("/__ruxt/") || path == "/__ruxt" {
            return Ok(None);
        }
        let Ok(found) = self.routes.at(if path == "/" {
            path
        } else {
            path.strip_suffix('/').unwrap_or(path)
        }) else {
            return Ok(None);
        };
        let mut values = Fields::new();
        for (k, v) in found.params.iter() {
            let value = percent_encoding::percent_decode_str(v).decode_utf8()?;
            values.insert(format!("params.{k}"), value.into_owned());
        }
        let Query(query) = Query::<Fields>::try_from_uri(uri)?;
        for (k, v) in query {
            values.insert(format!("query.{k}"), v);
        }
        match found.value {
            View::Html(s) => Ok(Some((
                "page.html".into(),
                fill(std::str::from_utf8(s)?, &values, true).into_bytes(),
            ))),
            View::Json(data) => {
                let mut value = data.clone();
                interpolate(&mut value, &values);
                Ok(Some(("response.json".into(), serde_json::to_vec(&value)?)))
            }
        }
    }
    /// Register native handlers before applying standard Axum middleware.
    pub fn router(self) -> Router {
        Router::new()
            .fallback_service(get(serve).with_state(Arc::new(self)))
            .layer(DefaultBodyLimit::max(1024 * 1024))
    }
}
async fn serve(State(app): State<Arc<Runtime>>, uri: Uri) -> Response {
    let (name, data) = match app.resolve(&uri) {
        Ok(Some(pair)) => pair,
        Ok(None) => return StatusCode::NOT_FOUND.into_response(),
        Err(_) => return StatusCode::BAD_REQUEST.into_response(),
    };
    let mime = mime_guess::from_path(name).first_or_octet_stream();
    let content_type = if mime.type_() == "text" {
        format!("{mime}; charset=utf-8")
    } else {
        mime.to_string()
    };
    (
        [
            (header::CONTENT_TYPE, content_type.as_str()),
            (header::CACHE_CONTROL, "no-store"),
            (header::X_CONTENT_TYPE_OPTIONS, "nosniff"),
        ],
        data,
    )
        .into_response()
}
