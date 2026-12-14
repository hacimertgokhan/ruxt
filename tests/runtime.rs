use axum::{
    body::{Body, to_bytes},
    extract::Request,
    http::StatusCode,
    middleware::{Next, from_fn},
    response::Response,
    routing::post,
};
use ruxt::Runtime;
use std::fs;
use tower::ServiceExt;

fn read(app: &Runtime, path: &str) -> String {
    String::from_utf8(app.resolve(&path.parse().unwrap()).unwrap().unwrap().1).unwrap()
}
#[test]
fn request_values_are_escaped_once_and_json_keeps_types() {
    let app = Runtime::load("example").unwrap();
    let html = read(&app, "/posts/a%26b?reader=%3Cb%3E");
    assert!(html.contains("<h1>a&amp;b</h1>"));
    assert!(html.contains("&lt;b&gt;"));
    assert!(read(&app, "/posts/abc?reader=%7B%7Bparams.slug%7D%7D").contains("{{params.slug}}"));
    let json: serde_json::Value =
        serde_json::from_str(&read(&app, "/api/posts/hello/?reader=%22test%22")).unwrap();
    assert_eq!(
        json,
        serde_json::json!({"slug":"hello","reader":"\"test\"","draft":false})
    );
    assert!(
        app.resolve(&"/server/pages/posts/hello".parse().unwrap())
            .unwrap()
            .is_none()
    );
}
#[test]
fn server_index_catch_all_and_priority() {
    let tmp = tempfile::tempdir().unwrap();
    let root = tmp.path();
    fs::write(root.join("layout.html"), "{{content}}").unwrap();
    let dir = root.join("server/pages/docs");
    fs::create_dir_all(&dir).unwrap();
    fs::write(
        root.join("server/pages/index.html"),
        "en|Home\n{{query.name}}",
    )
    .unwrap();
    fs::write(dir.join("[...parts].html"), "en|Path\n{{params.parts}}").unwrap();
    fs::write(dir.join("intro.html"), "en|Intro\nWelcome").unwrap();
    let app = Runtime::load(root).unwrap();
    assert_eq!(read(&app, "/?name=Alex"), "Alex");
    assert_eq!(read(&app, "/docs/a/b"), "a/b");
    assert_eq!(read(&app, "/docs/intro"), "Welcome");
    fs::write(dir.join("[...pages].html"), "en|Duplicate\nBad").unwrap();
    assert!(Runtime::load(root).is_err());
}
#[test]
fn server_sources_never_export() {
    let tmp = tempfile::tempdir().unwrap();
    ruxt::Site::load("example".as_ref())
        .unwrap()
        .write(tmp.path())
        .unwrap();
    for key in ["dist/api", "dist/server", "dist/posts"] {
        assert!(!tmp.path().join(key).exists());
    }
}
async fn mark(req: Request, next: Next) -> Response {
    let mut res = next.run(req).await;
    res.headers_mut()
        .insert("x-middleware", "ok".parse().unwrap());
    res
}
#[tokio::test]
async fn middleware_covers_native_routes_and_file_fallback() {
    let app = Runtime::load("example")
        .unwrap()
        .router()
        .route("/api/test", post(|| async { "saved" }))
        .layer(from_fn(mark));
    for (method, path, status) in [
        ("GET", "/", 200),
        ("GET", "/posts/one", 200),
        ("GET", "/api/posts/one", 200),
        ("POST", "/api/test", 200),
        ("POST", "/api/posts/one", 405),
        ("GET", "/absent", 404),
        ("GET", "/__ruxt/revision", 404),
    ] {
        let response = app
            .clone()
            .oneshot(
                Request::builder()
                    .method(method)
                    .uri(path)
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(
            response.status(),
            StatusCode::from_u16(status).unwrap(),
            "{path}"
        );
        assert_eq!(response.headers()["x-middleware"], "ok");
        if path == "/api/test" {
            assert_eq!(to_bytes(response.into_body(), 100).await.unwrap(), "saved");
        }
    }
}
