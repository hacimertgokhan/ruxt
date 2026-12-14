mod scaffold;
use anyhow::{Result, bail};
use axum::{
    Router,
    extract::State,
    http::{HeaderMap, StatusCode, Uri, header},
    response::{IntoResponse, Response},
    routing::any,
};
use ruxt::Runtime;
use std::path::{Path, PathBuf};
const RESERVED: &str = "/__ruxt";
const SCRIPT: &str = "/__ruxt/reload.js";
const REVISION: &str = "/__ruxt/revision";

fn dev_site(root: &Path) -> Result<Runtime> {
    let site = Runtime::load(root)?;
    anyhow::ensure!(
        !site.site().uses_route_prefix(RESERVED),
        "{RESERVED} is reserved for local development"
    );
    Ok(site)
}

fn html(data: &[u8], revision: &str) -> Vec<u8> {
    let script = format!(r#"<script defer src="{SCRIPT}" data-revision="{revision}"></script>"#);
    let mut result = data.to_owned();
    let position = data
        .windows(7)
        .rposition(|v| v.eq_ignore_ascii_case(b"</body>"))
        .unwrap_or(data.len());
    result.splice(position..position, script.bytes());
    result
}

fn reply(content_type: &str, data: Vec<u8>) -> Response {
    (
        [
            (header::CONTENT_TYPE, content_type),
            (header::CACHE_CONTROL, "no-store"),
            (header::X_CONTENT_TYPE_OPTIONS, "nosniff"),
            (header::X_FRAME_OPTIONS, "DENY"),
            (
                header::HeaderName::from_static("cross-origin-resource-policy"),
                "same-origin",
            ),
        ],
        data,
    )
        .into_response()
}

async fn preview(
    State(root): State<PathBuf>,
    headers: HeaderMap,
    uri: Uri,
    method: axum::http::Method,
    body: axum::body::Bytes,
) -> Response {
    if !matches!(
        headers.get(header::HOST).and_then(|h| h.to_str().ok()),
        Some("127.0.0.1:3000" | "localhost:3000")
    ) {
        return StatusCode::FORBIDDEN.into_response();
    }
    if uri.path() == SCRIPT {
        return reply(
            "text/javascript; charset=utf-8",
            include_bytes!("reload.js").to_vec(),
        );
    }
    tokio::task::spawn_blocking(move || {
        let site = match dev_site(&root) {
            Ok(site) => site,
            Err(e) => {
                eprintln!("{e:#}");
                return StatusCode::INTERNAL_SERVER_ERROR.into_response();
            }
        };
        if uri.path() == REVISION {
            return reply("text/plain; charset=utf-8", site.revision().into_bytes());
        }
        let (status, name, data) = match site.dispatch(&uri, method.as_str(), &body) {
            Ok(value) => value,
            Err(e) => {
                eprintln!("{e:#}");
                return StatusCode::INTERNAL_SERVER_ERROR.into_response();
            }
        };
        let mime = mime_guess::from_path(name).first_or_octet_stream();
        let content_type = if mime.type_() == "text" {
            format!("{mime}; charset=utf-8")
        } else {
            mime.to_string()
        };
        let bytes = if mime.essence_str() == "text/html" {
            html(&data, &site.revision())
        } else {
            data
        };
        (status, reply(&content_type, bytes)).into_response()
    })
    .await
    .unwrap_or_else(|_| StatusCode::INTERNAL_SERVER_ERROR.into_response())
}

#[tokio::main]
async fn main() -> Result<()> {
    let mut args = std::env::args().skip(1);
    let command = args.next().unwrap_or_default();
    if matches!(command.as_str(), "--version" | "-V") {
        println!("ruxt {}", env!("CARGO_PKG_VERSION"));
        return Ok(());
    }
    if matches!(command.as_str(), "--help" | "-h" | "") {
        println!(
            "ruxt new <directory> [--ts|--js|--rust]\nruxt dev|serve|build|bundle|routes [project]\n  bundle  Prepare declared JS dependencies\n  routes  List registered paths\n  dev     Preview with live reload\n  serve   Serve static, SSR and API routes\n  build   Export static pages to dist"
        );
        return Ok(());
    }
    if command == "new" {
        let dir = args
            .next()
            .ok_or_else(|| anyhow::anyhow!("specify a new project directory"))?;
        let language = args.next().unwrap_or_else(|| "--ts".to_owned());
        anyhow::ensure!(args.next().is_none(), "unexpected arguments");
        return scaffold::create(Path::new(&dir), &language);
    }
    let root = PathBuf::from(args.next().unwrap_or_else(|| ".".into()));
    if args.next().is_some() {
        bail!("run ruxt --help for usage")
    }
    match command.as_str() {
        "bundle" => {
            ruxt::packages::bundle(&root)?;
            println!("Prepared .ruxt-packages.json");
        }
        "routes" => {
            for route in Runtime::load(root)?.paths() {
                println!("{route}");
            }
        }
        "build" => {
            if root.join("server").exists() || root.join("app").exists() {
                eprintln!(
                    "Static export excludes request-time routes. Use ruxt serve for SSR and APIs."
                );
            }
            Runtime::load(&root)?.export(&root)?;
            println!("Built {}", root.join("dist").display());
        }
        "serve" => {
            let app = Runtime::load(root)?.router();
            let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
            println!("Ruxt http://127.0.0.1:3000");
            axum::serve(listener, app).await?;
        }
        "dev" => {
            dev_site(&root)?;
            let app = ruxt::Firewall::load(&root)?
                .wrap(Router::new().fallback_service(any(preview).with_state(root)));
            let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
            println!("Ruxt dev http://127.0.0.1:3000");
            axum::serve(listener, app).await?;
        }
        _ => bail!("run ruxt --help for usage"),
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    #[test]
    fn injects_external_script_only_in_preview() {
        let dir = tempfile::tempdir_in(env!("CARGO_MANIFEST_DIR")).unwrap();
        let site = dev_site(Path::new("example")).unwrap();
        let (_, body) = site.site().lookup("/").unwrap();
        let preview = String::from_utf8(html(body, &site.revision())).unwrap();
        assert!(preview.contains(&format!(
            r#"<script defer src="{SCRIPT}" data-revision="{}"></script></body>"#,
            site.revision()
        )));
        site.site().write(dir.path()).unwrap();
        let out = dir.path().join("dist");
        assert_eq!(fs::read(out.join("index.html")).unwrap(), body);
        assert!(!out.join("__ruxt").exists());
    }

    #[test]
    fn disallow_dev_namespace_collisions() {
        let dir = tempfile::tempdir_in(env!("CARGO_MANIFEST_DIR")).unwrap();
        let root = dir.path();
        fs::create_dir(root.join("pages")).unwrap();
        fs::write(root.join("layout.html"), "{{content}}").unwrap();
        fs::write(root.join("pages/index.html"), "tr|Title\nHello").unwrap();
        fs::create_dir_all(root.join("public/__ruxt")).unwrap();
        fs::write(root.join("public/__ruxt/reload.js"), "untrusted").unwrap();
        assert!(dev_site(root).is_err());
    }

    #[tokio::test]
    async fn dev_endpoints_require_local_host() {
        for path in [SCRIPT, REVISION, "/__ruxt/unknown"] {
            let state = State(PathBuf::from("example"));
            let uri = path.parse::<Uri>().unwrap();
            let mut h = HeaderMap::new();
            h.insert(header::HOST, "bad.test".parse().unwrap());
            assert_eq!(
                preview(
                    state.clone(),
                    h.clone(),
                    uri.clone(),
                    axum::http::Method::GET,
                    Default::default()
                )
                .await
                .status(),
                StatusCode::FORBIDDEN
            );
            h.insert(header::HOST, "127.0.0.1:3000".parse().unwrap());
            let r = preview(state, h, uri, axum::http::Method::GET, Default::default()).await;
            if path == SCRIPT || path == REVISION {
                assert_eq!(r.status(), StatusCode::OK);
                assert_eq!(r.headers()[header::CACHE_CONTROL], "no-store");
            } else {
                assert_eq!(r.status(), StatusCode::NOT_FOUND)
            }
        }
    }
}
