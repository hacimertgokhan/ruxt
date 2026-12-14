use axum::{
    Router,
    body::{Body, to_bytes},
    http::{Request, StatusCode},
    routing::get,
};
use ruxt::{EventHub, Runtime};
use tower::ServiceExt;
#[tokio::test]
async fn stream_is_bounded_and_frames_json() {
    let hub = EventHub::default();
    assert!(hub.publish(&"x".repeat(16384)).is_err());
    let responses: Vec<_> = (0..128).map(|_| hub.subscribe()).collect();
    assert_eq!(hub.subscribe().status(), 503);
    drop(responses);
    let response = hub.subscribe();
    assert_eq!(response.headers()["content-type"], "text/event-stream");
    assert_eq!(
        response.headers()["cache-control"],
        "no-store, no-transform"
    );
    assert_eq!(hub.publish(&"one\ntwo").unwrap(), 1);
    drop(hub);
    let bytes = to_bytes(response.into_body(), 1024).await.unwrap();
    assert_eq!(
        std::str::from_utf8(&bytes).unwrap(),
        "data: \"one\\ntwo\"\n\n"
    );
}
#[tokio::test]
async fn policy_and_browser_headers_cover_live_pages() {
    let hub = EventHub::default();
    let events = Router::new().route("/internal", get(move || async move { hub.subscribe() }));
    let router = Runtime::load("examples/live").unwrap().with_native(events);
    for (uri, status) in [("/", 200), ("/internal", 403), ("/client.js", 200)] {
        let response = router
            .clone()
            .oneshot(Request::builder().uri(uri).body(Body::empty()).unwrap())
            .await
            .unwrap();
        assert_eq!(response.status(), StatusCode::from_u16(status).unwrap());
        if uri == "/" {
            assert!(
                response.headers()["content-security-policy"]
                    .to_str()
                    .unwrap()
                    .contains("script-src 'self'")
            );
            let data = to_bytes(response.into_body(), 8192).await.unwrap();
            let html = std::str::from_utf8(&data).unwrap();
            assert!(
                html.contains("Server uptime")
                    && html.contains("type=\"module\" src=\"/client.js\"")
            );
        }
    }
}
#[test]
fn scaffold_is_pinned_and_does_not_replace_existing_files() {
    let temp = tempfile::tempdir().unwrap();
    let path = temp.path().join("demo");
    let create = || {
        std::process::Command::new(env!("CARGO_BIN_EXE_ruxt"))
            .arg("new")
            .arg(&path)
            .args(["--git", "--live"])
            .output()
            .unwrap()
            .status
            .success()
    };
    assert!(create());
    assert!(path.join(".git/HEAD").exists());
    assert!(
        !std::fs::read_to_string(path.join("src/main.rs"))
            .unwrap()
            .contains("examples/live")
    );
    assert!(
        std::fs::read_to_string(path.join("Cargo.toml"))
            .unwrap()
            .contains(env!("CARGO_PKG_VERSION"))
    );
    assert!(!create());
}

#[test]
fn client_module_is_explicit_and_required() {
    let temp = tempfile::tempdir().unwrap();
    let root = temp.path();
    std::fs::create_dir(root.join("app")).unwrap();
    std::fs::create_dir(root.join("public")).unwrap();
    let page = root.join("app/page.tsx");
    std::fs::write(
        &page,
        "export const client = true; export default function Page(){return <p>Hello</p>}",
    )
    .unwrap();
    let home = "/".parse().unwrap();
    assert!(Runtime::load(root).unwrap().resolve(&home).is_err());
    std::fs::write(root.join("public/client.js"), "").unwrap();
    std::fs::write(&page, "export default function Page(){return <p>Hello</p>}").unwrap();
    let (_, body) = Runtime::load(root)
        .unwrap()
        .resolve(&home)
        .unwrap()
        .unwrap();
    assert!(!std::str::from_utf8(&body).unwrap().contains("client.js"));
}
