mod live;
mod platform;
mod releases;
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
    let mut args = std::env::args().skip(1).peekable();
    let command = args.next().unwrap_or_default();
    if matches!(command.as_str(), "--version" | "-V") {
        println!("ruxt {}", env!("CARGO_PKG_VERSION"));
        return Ok(());
    }
    if matches!(command.as_str(), "--help" | "-h" | "") {
        println!(
            "ruxt new <directory> [--ts|--js|--rust|--live|--app] [--git]\nruxt app --help   Desktop, Android and iOS packaging\nruxt dev|serve|build|preview|bundle|routes|check [project]\nruxt build <project> --server <new-release-directory>\nruxt live <project> [--interval-ms 1000] [--no-reload]\nruxt promote <pool> <name>\nruxt blue-green <pool>\nruxt rollback <pool>\n  bundle  Prepare declared JS dependencies\n  routes  List registered paths\n  dev     Preview with live reload\n  serve   Serve static, SSR and API routes\n  build   Export static pages to dist\n  preview Serve the last static build on loopback"
        );
        return Ok(());
    }
    if command == "app" {
        return platform::run(args.collect());
    }
    if command == "new" {
        let dir = args
            .next()
            .ok_or_else(|| anyhow::anyhow!("specify a new project directory"))?;
        if matches!(dir.as_str(), "--help" | "-h") {
            println!(
                "ruxt new <directory> [--ts|--js|--rust|--live|--app] [--git]\n  --ts    TypeScript and TSX (default)\n  --js    JavaScript and JSX\n  --rust  Native Rust server\n  --live  TSX dashboard, browser module and Rust event stream\n  --app   Offline cross-platform starter\n  --git   Initialize a local repository on main"
            );
            return Ok(());
        }
        anyhow::ensure!(
            !dir.starts_with('-'),
            "provide a new project directory before flags"
        );
        let mut language = None;
        let mut git = false;
        for flag in args {
            match flag.as_str() {
                "--git" if !git => git = true,
                "--ts" | "--js" | "--rust" | "--live" | "--app" if language.is_none() => {
                    language = Some(flag)
                }
                _ => bail!("choose one template and optionally --git"),
            }
        }
        let root = Path::new(&dir);
        scaffold::create(root, language.as_deref().unwrap_or("--ts"))?;
        if git {
            let status = std::process::Command::new("git")
                .current_dir(root)
                .env_remove("GIT_DIR")
                .env_remove("GIT_WORK_TREE")
                .args(["init", "--quiet", "--initial-branch=main"])
                .status()?;
            anyhow::ensure!(
                status.success(),
                "project created, Git initialization failed"
            );
            println!("Initialized local repository on main");
        }
        return Ok(());
    }
    if matches!(
        command.as_str(),
        "live" | "blue-green" | "promote" | "rollback" | "check" | "build"
    ) && matches!(args.peek().map(String::as_str), Some("--help" | "-h"))
    {
        println!(
            "ruxt live <project> [--interval-ms 250..60000] [--no-reload]\nruxt check <project>\nruxt build <project> [--server <new-release-directory>]\nruxt promote <pool> <name>\nruxt blue-green <pool>\nruxt rollback <pool>"
        );
        return Ok(());
    }
    if command == "live" {
        let root = args.next().unwrap_or_else(|| ".".to_string());
        return live::run(root.into(), args.collect()).await;
    }
    let root = PathBuf::from(args.next().unwrap_or_else(|| ".".into()));
    if matches!(
        command.as_str(),
        "check" | "blue-green" | "promote" | "rollback"
    ) || (command == "build" && args.len() > 0)
    {
        return releases::run(&command, root, args.collect()).await;
    }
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
            let start = std::time::Instant::now();
            println!("Ruxt {}   /   Production build", env!("CARGO_PKG_VERSION"));
            let runtime = Runtime::load(&root)?;
            println!("  1/3   Loaded application and request policy");
            let site = runtime.compile_static()?;
            let (pages, assets, bytes) = site.totals();
            println!("  2/3   Pages  {pages}   ·   Assets  {assets}");
            site.write(&root)?;
            println!(
                "  3/3   Wrote {}   ({:.1} KiB)",
                root.join("dist").display(),
                bytes as f64 / 1024.0
            );
            println!(
                "Ready in {:.1} ms   ·   Static files only",
                start.elapsed().as_secs_f64() * 1000.0
            );
            println!(
                "Preview   ruxt preview {}\nSSR/API   ruxt serve {}",
                root.display(),
                root.display()
            );
        }
        "preview" => {
            let site = std::sync::Arc::new(ruxt::Site::snapshot(&root)?);
            let preview =
                Router::new().fallback(axum::routing::get(move |headers: HeaderMap, uri: Uri| {
                    let site = site.clone();
                    async move {
                        if !matches!(
                            headers.get(header::HOST).and_then(|h| h.to_str().ok()),
                            Some("127.0.0.1:4173" | "localhost:4173")
                        ) {
                            return StatusCode::FORBIDDEN.into_response();
                        }
                        match site.lookup(uri.path()) {
                            Some((key, bytes)) => reply(
                                mime_guess::from_path(key).first_or_octet_stream().as_ref(),
                                bytes.to_vec(),
                            ),
                            None => StatusCode::NOT_FOUND.into_response(),
                        }
                    }
                }));
            let app = ruxt::Firewall::load(&root)?.wrap(preview);
            let listener = tokio::net::TcpListener::bind("127.0.0.1:4173").await?;
            println!("Ruxt   /   Static preview   http://127.0.0.1:4173");
            axum::serve(listener, app).await?;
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
