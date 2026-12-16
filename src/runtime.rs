//! Request-time rendering. Templates are loaded only from trusted project files.
use crate::Site;
use anyhow::{Context, Result, ensure};
use axum::{
    Router,
    extract::{DefaultBodyLimit, Query, State},
    http::{StatusCode, Uri, header},
    response::{IntoResponse, Response},
    routing::any,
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
    Script(String),
    Html(Vec<u8>),
    Json(Value),
}
/// Immutable snapshot of a project. Reuse it across requests.
pub struct Runtime {
    site: Site,
    reload: Option<String>,
    workers: Arc<tokio::sync::Semaphore>,
    firewall: crate::Firewall,
    scripts: crate::script::Scripts,
    routes: matchit::Router<View>,
    sources: BTreeMap<String, String>,
}
type Fields = BTreeMap<String, String>;

pub(crate) fn route(key: &str) -> Result<String> {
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
            reload: None,
            workers: Arc::new(tokio::sync::Semaphore::new(8)),
            firewall: crate::Firewall::load(root)?,
            routes: matchit::Router::new(),
            scripts: Default::default(),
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
        let modules = root.join("app");
        if modules.try_exists()? {
            app.scripts.collect(&modules, "")?;
            app.scripts.link()?;
            let packages = root.join(".ruxt-packages.json");
            if packages.try_exists()? {
                ensure!(
                    packages.symlink_metadata()?.is_file()
                        && packages.metadata()?.len() <= 64 * 1024 * 1024,
                    "expected a regular bundle"
                );
                let map: BTreeMap<String, String> = serde_json::from_slice(&fs::read(packages)?)?;
                for (name, source) in map {
                    ensure!(crate::packages::valid_name(&name), "invalid package name");
                    app.scripts.modules.insert(name, source);
                }
            }
            for url in app.scripts.routes.keys() {
                ensure!(
                    app.site.lookup(url).is_none(),
                    "static route collision: {url}"
                );
                app.routes
                    .insert(url.clone(), View::Script(url.clone()))
                    .with_context(|| format!("conflicting app route {url}"))?;
            }
        }
        ensure!(
            app.scripts.routes.contains_key("/")
                || app.site.lookup("/").is_some()
                || app.sources.contains_key("/"),
            "a static or server index.html is required"
        );
        if app.firewall.agent_index() {
            let mut seen = std::collections::HashSet::new();
            for url in app.firewall.static_routes() {
                ensure!(
                    app.scripts.exportable.contains(url)
                        && !app.firewall.hidden(url)
                        && seen.insert(url),
                    "invalid agent page {url}"
                );
            }
            for (url, data) in
                crate::discovery::generate(&app, app.firewall.static_routes().iter())?
            {
                ensure!(
                    !app.firewall.hidden(url)
                        && app.routes.at(url).is_err()
                        && app.site.lookup(url).is_none(),
                    "agent index conflicts with {url}"
                );
                app.site.route(url.into(), &url[1..])?;
                app.site.files.insert(url[1..].into(), data);
            }
        }
        Ok(app)
    }
    /// Configured public probes plus the homepage and static pages.
    pub fn check_paths(&self) -> Vec<String> {
        let mut paths = vec!["/".to_owned()];
        paths.extend_from_slice(self.firewall.static_routes());
        paths.extend_from_slice(self.firewall.check_paths());
        paths.sort();
        paths.dedup();
        paths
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
    pub fn paths(&self) -> Vec<&str> {
        let mut paths: Vec<_> = self
            .site
            .routes
            .keys()
            .chain(self.sources.keys())
            .chain(self.scripts.routes.keys())
            .map(String::as_str)
            .collect();
        paths.sort_unstable();
        paths
    }
    pub fn site(&self) -> &Site {
        &self.site
    }
    pub fn revision(&self) -> String {
        let mut hash = DefaultHasher::new();
        self.site.revision().hash(&mut hash);
        self.sources.hash(&mut hash);
        self.scripts.modules.hash(&mut hash);
        format!("{:016x}", hash.finish())
    }
    pub fn export(self, root: &Path) -> Result<()> {
        self.compile_static()?.write(root)
    }

    /// Validate policy and render the full static artifact in memory before writing.
    pub fn compile_static(mut self) -> Result<crate::Site> {
        for path in self.site.routes.keys() {
            ensure!(
                !self.firewall.hidden(path),
                "static export conflicts with policy: {path}"
            );
        }
        for url in self.firewall.static_routes() {
            ensure!(
                self.scripts.exportable.contains(url) && !self.firewall.hidden(url),
                "cannot export a guarded or non-static page: {url}"
            );
            let (status, name, bytes) = self.dispatch(&url.parse()?, "GET", &[])?;
            ensure!(
                status == StatusCode::OK && name == "page.html",
                "failed to export {url}"
            );
            let key = if url == "/" {
                "index.html".to_string()
            } else {
                format!("{}/index.html", &url[1..])
            };
            ensure!(
                self.site.lookup(&format!("/{key}")).is_none()
                    && !self.site.files.contains_key(&key),
                "conflicting output {key}"
            );
            for alias in [
                format!("/{key}"),
                format!("/{}", key.trim_end_matches(".html")),
            ] {
                ensure!(
                    !self.firewall.hidden(&alias) && self.site.lookup(&alias).is_none(),
                    "conflicting export alias {alias}"
                );
            }
            self.site.files.insert(key, bytes);
        }
        ensure!(
            self.site.files.contains_key("index.html"),
            "No static homepage. Use ruxt serve for guarded or dynamic pages."
        );
        Ok(self.site)
    }
    pub fn resolve(&self, uri: &Uri) -> Result<Option<(String, Vec<u8>)>> {
        let (status, name, data) = self.dispatch(uri, "GET", &[])?;
        if status == StatusCode::NOT_FOUND {
            return Ok(None);
        }
        ensure!(status.is_success(), "route returned {status}");
        Ok(Some((name, data)))
    }
    pub fn dispatch(
        &self,
        uri: &Uri,
        method: &str,
        body: &[u8],
    ) -> Result<(StatusCode, String, Vec<u8>)> {
        let path = uri.path();
        let path = if path == "/" {
            path
        } else {
            path.strip_suffix('/').unwrap_or(path)
        };
        if !matches!(
            method,
            "GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS"
        ) {
            return Ok((
                StatusCode::METHOD_NOT_ALLOWED,
                "error.txt".into(),
                Vec::new(),
            ));
        }
        let method = if method == "HEAD" { "GET" } else { method };
        let error =
            |status: StatusCode| Ok((status, "error.txt".into(), status.to_string().into_bytes()));
        if self.site.lookup(uri.path()).is_none()
            && !path.starts_with("/__ruxt")
            && let Ok(found) = self.routes.at(path)
            && let View::Script(key) = found.value
        {
            let mut params = Fields::new();
            for (k, v) in found.params.iter() {
                let Ok(value) = percent_encoding::percent_decode_str(v).decode_utf8() else {
                    return error(StatusCode::BAD_REQUEST);
                };
                params.insert(k.to_owned(), value.into_owned());
            }
            let Ok(Query(query)) = Query::<Fields>::try_from_uri(uri) else {
                return error(StatusCode::BAD_REQUEST);
            };
            let data: Value = if body.is_empty() {
                Value::Null
            } else {
                let Ok(v) = serde_json::from_slice(body) else {
                    return error(StatusCode::BAD_REQUEST);
                };
                v
            };
            let req = serde_json::json!({"params":params,"query":query,"path":path,"method":method,"body":data,"clientModule":self.site.lookup("/client.js").is_some(),"stylesheet":self.site.lookup("/style.css").is_some()});
            let out = self.scripts.run(key, req)?;
            ensure!((200..=599).contains(&out.status), "invalid response status");
            return Ok((
                StatusCode::from_u16(out.status)?,
                if out.html {
                    "page.html"
                } else {
                    "response.json"
                }
                .to_owned(),
                out.body.into_bytes(),
            ));
        }
        if method != "GET" {
            return error(StatusCode::METHOD_NOT_ALLOWED);
        }
        match self.legacy(uri) {
            Ok(Some((name, bytes))) => Ok((StatusCode::OK, name, bytes)),
            Ok(None) => error(StatusCode::NOT_FOUND),
            Err(_) => error(StatusCode::BAD_REQUEST),
        }
    }
    fn legacy(&self, uri: &Uri) -> Result<Option<(String, Vec<u8>)>> {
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
            View::Script(_) => Ok(None),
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
    pub fn firewall(&self) -> &crate::Firewall {
        &self.firewall
    }
    /// Opt in to the same-origin browser reload client for a watched snapshot.
    pub fn live_router(mut self, revision: u64) -> Result<Router> {
        use axum::routing::get;
        ensure!(
            !self.site.uses_route_prefix("/__ruxt"),
            "reserved live prefix"
        );
        let revision = format!("{revision:016x}");
        self.reload = Some(revision.clone());
        Ok(self.with_native(
            Router::new()
                .route("/__ruxt/revision", get(move || async move { revision }))
                .route(
                    "/__ruxt/reload.js",
                    get(|| async {
                        (
                            [(header::CONTENT_TYPE, "text/javascript; charset=utf-8")],
                            include_str!("reload.js"),
                        )
                    }),
                ),
        ))
    }
    /// Return a router with the project firewall already applied.
    pub fn router(self) -> Router {
        self.with_native(Router::new())
    }
    /// Add native Axum routes *inside* this project's HTTP policy.
    pub fn with_native(self, native: Router) -> Router {
        let policy = self.firewall.clone();
        policy.wrap(
            native
                .fallback_service(any(serve).with_state(Arc::new(self)))
                .layer(DefaultBodyLimit::max(1024 * 1024)),
        )
    }
}
async fn serve(
    State(app): State<Arc<Runtime>>,
    uri: Uri,
    method: axum::http::Method,
    body: axum::body::Bytes,
) -> Response {
    let Ok(permit) = app.workers.clone().try_acquire_owned() else {
        return StatusCode::SERVICE_UNAVAILABLE.into_response();
    };
    let result = tokio::task::spawn_blocking(move || {
        let _guard = permit;
        let (status, name, mut bytes) = app.dispatch(&uri, method.as_str(), &body)?;
        if let Some(revision) = &app.reload
            && name.ends_with(".html")
            && status == StatusCode::OK
        {
            let script = format!(
                r#"<script defer src="/__ruxt/reload.js" data-revision="{revision}"></script>"#
            );
            let pos = bytes
                .windows(7)
                .rposition(|s| s.eq_ignore_ascii_case(b"</body>"))
                .unwrap_or(bytes.len());
            bytes.splice(pos..pos, script.bytes());
        }
        Ok::<_, anyhow::Error>((status, name, bytes))
    })
    .await;
    let (status, name, data) = match result {
        Ok(Ok(out)) => out,
        _ => return StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    };
    let mime = mime_guess::from_path(name).first_or_octet_stream();
    let content_type = if mime.type_() == "text" {
        format!("{mime}; charset=utf-8")
    } else {
        mime.to_string()
    };
    (
        status,
        [
            (header::CONTENT_TYPE, content_type.as_str()),
            (header::CACHE_CONTROL, "no-store"),
            (header::X_CONTENT_TYPE_OPTIONS, "nosniff"),
        ],
        data,
    )
        .into_response()
}
