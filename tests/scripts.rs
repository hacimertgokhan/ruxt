use axum::{
    body::{Body, to_bytes},
    http::Request,
};
use ruxt::Runtime;
use std::fs;
use tower::ServiceExt;
fn get(app: &Runtime, url: &str) -> String {
    String::from_utf8(app.resolve(&url.parse().unwrap()).unwrap().unwrap().1).unwrap()
}
#[test]
fn tsx_layout_and_local_import() {
    let app = Runtime::load("starter").unwrap();
    let home = get(&app, "/");
    assert!(home.contains("<nav>") && home.contains("<h1>Ruxt journal</h1>"));
    let body = get(&app, "/posts/hi?reader=A%26B");
    assert!(body.contains("<h1>hi</h1>") && body.contains("A&amp;B"));
    assert_eq!(get(&app, "/api/posts/one"), r#"{"slug":"one"}"#);
    let dir = tempfile::tempdir().unwrap();
    app.export(dir.path()).unwrap();
    assert_eq!(
        fs::read_to_string(dir.path().join("dist/index.html")).unwrap(),
        home
    );
    assert!(!dir.path().join("dist/api").exists());
}
#[tokio::test]
async fn request_policy_and_methods() {
    let app = Runtime::load("starter").unwrap().router();
    for (method, path, status) in [
        ("GET", "/internal", 403),
        ("GET", "/posts/sample", 200),
        ("PUT", "/api/posts/one", 405),
        ("POST", "/api/posts/one", 200),
        ("GET", "/not-here", 404),
    ] {
        let body = if method == "POST" {
            r#"{"title":"Hi"}"#
        } else {
            ""
        };
        let res = app
            .clone()
            .oneshot(
                Request::builder()
                    .method(method)
                    .uri(path)
                    .header("content-type", "application/json")
                    .body(Body::from(body))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), status, "{method} {path}");
        if method == "POST" {
            let bytes = to_bytes(res.into_body(), 1024).await.unwrap();
            assert_eq!(
                serde_json::from_slice::<serde_json::Value>(&bytes).unwrap()["received"]["title"],
                "Hi"
            );
        }
    }
}
#[test]
fn route_groups_and_catch_all() {
    let tmp = tempfile::tempdir().unwrap();
    let dir = tmp.path().join("app/(blog)/docs/[...path]");
    fs::create_dir_all(&dir).unwrap();
    fs::write(
        tmp.path().join("app/page.js"),
        "export default () => 'Home'",
    )
    .unwrap();
    fs::write(
        dir.join("page.js"),
        "export default ({params})=>params.path",
    )
    .unwrap();
    let app = Runtime::load(tmp.path()).unwrap();
    assert!(get(&app, "/docs/one/two").contains("one/two"));
    fs::write(
        tmp.path().join("app/page.ts"),
        "export default () => 'Conflict'",
    )
    .unwrap();
    assert!(Runtime::load(tmp.path()).is_err());
}
#[test]
fn guarded_pages_cannot_be_exported() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    fs::create_dir(root.join("app")).unwrap();
    fs::write(root.join("ruxt.config.json"), r#"{"staticRoutes":["/"]}"#).unwrap();
    fs::write(root.join("app/page.js"), "export default () => 'Private'").unwrap();
    fs::write(
        root.join("app/middleware.js"),
        "export default () => ({status:403,body:'Denied'})",
    )
    .unwrap();
    let app = Runtime::load(root).unwrap();
    assert!(app.export(root).is_err());
    assert!(!root.join("dist").exists());
}

#[test]
fn script_projects_scaffold_without_html() {
    for language in ["--ts", "--js", "--rust"] {
        let temp = tempfile::tempdir().unwrap();
        let target = temp.path().join("demo");
        let result = std::process::Command::new(env!("CARGO_BIN_EXE_ruxt"))
            .arg("new")
            .arg(&target)
            .arg(language)
            .status()
            .unwrap();
        assert!(result.success());
        if language == "--rust" {
            assert!(target.join("src/main.rs").is_file());
            continue;
        }
        let app = Runtime::load(&target).unwrap();
        assert!(get(&app, "/posts/hello").contains("<h1>hello</h1>"));
        assert_eq!(get(&app, "/api/posts/test"), r#"{"slug":"test"}"#);
    }
}
