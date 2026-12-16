use axum::{Router, body::to_bytes, routing::get};
use ruxt::{
    Runtime,
    devkit::{self, BlueGreen},
};
use std::{fs, process::Command, sync::Arc};
use tokio::sync::Notify;

async fn read(app: &Router, path: &str) -> String {
    let res = devkit::get(app, path).await.unwrap();
    assert_eq!(res.status(), 200);
    String::from_utf8(to_bytes(res.into_body(), 8192).await.unwrap().to_vec()).unwrap()
}

#[tokio::test]
async fn in_flight_requests_finish_and_failed_promotions_do_not_switch() {
    let started = Arc::new(Notify::new());
    let finish = Arc::new(Notify::new());
    let old = Router::new().route("/", get(|| async { "blue" })).route(
        "/wait",
        get({
            let signal = started.clone();
            let gate = finish.clone();
            move || async move {
                signal.notify_one();
                gate.notified().await;
                "old request"
            }
        }),
    );
    let switch = BlueGreen::new(old);
    let app = switch.router();
    let req = app.clone();
    let running = tokio::spawn(async move { read(&req, "/wait").await });
    tokio::time::timeout(std::time::Duration::from_secs(2), started.notified())
        .await
        .unwrap();
    assert!(switch.promote(Router::new(), &["/"]).await.is_err());
    assert_eq!(read(&app, "/").await, "blue");
    let old = switch
        .promote(Router::new().route("/", get(|| async { "green" })), &["/"])
        .await
        .unwrap();
    assert_eq!(read(&app, "/").await, "green");
    finish.notify_one();
    assert_eq!(running.await.unwrap(), "old request");
    let _ = switch.promote(old, &["/"]).await.unwrap();
    assert_eq!(read(&app, "/").await, "blue");
}

#[tokio::test]
async fn discovery_is_explicit_and_public_only() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    fs::create_dir_all(root.join("app/other")).unwrap();
    fs::write(
        root.join("app/page.ts"),
        "export const lang='tr'; export const title='A & B'; export default ()=>'hello'",
    )
    .unwrap();
    fs::write(root.join("app/other/page.ts"), "export default ()=>'other'").unwrap();
    let runtime = || Runtime::load(root);
    assert!(runtime().unwrap().site().lookup("/llms.txt").is_none());
    let config = root.join("ruxt.config.json");
    fs::write(&config, r#"{"staticRoutes":["/"],"agentIndex":true}"#).unwrap();
    let app = runtime().unwrap().router();
    let index = read(&app, "/ruxt-pages.json").await;
    assert_eq!(
        serde_json::from_str::<serde_json::Value>(&index).unwrap()["pages"],
        serde_json::json!([{"path":"/","title":"A & B","lang":"tr"}])
    );
    assert!(read(&app, "/llms.txt").await.contains("[A & B](/)"));
    runtime().unwrap().export(root).unwrap();
    assert_eq!(
        fs::read_to_string(root.join("dist/ruxt-pages.json")).unwrap(),
        index
    );
    fs::write(
        &config,
        r#"{"staticRoutes":["/"],"agentIndex":true,"protected":["/"]}"#,
    )
    .unwrap();
    assert!(runtime().is_err());
    fs::write(&config, r#"{"staticRoutes":["/"],"agentIndex":true}"#).unwrap();
    fs::write(root.join("app/middleware.js"), "export default ()=>null").unwrap();
    assert!(runtime().is_err());
}

#[test]
fn release_cli_checks_candidates_and_retains_previous() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let run = |args: &[&str]| {
        Command::new(env!("CARGO_BIN_EXE_ruxt"))
            .current_dir(root)
            .args(args)
            .output()
            .unwrap()
            .status
            .success()
    };
    fs::create_dir_all(root.join("app")).unwrap();
    fs::write(root.join("app/page.js"), "export default ()=>'ok'").unwrap();
    fs::write(root.join("app/.env"), "private").unwrap();
    assert!(run(&["build", ".", "--server", "pool/blue"]));
    assert!(!root.join("pool/blue/app/.env").exists());
    assert!(!run(&["build", ".", "--server", "pool/blue"]));
    assert!(run(&["promote", "pool", "blue"]));
    assert!(!run(&["promote", "pool", ".."]));
    assert!(run(&["build", ".", "--server", "pool/green"]));
    assert!(run(&["promote", "pool", "green"]));
    fs::write(
        root.join("ruxt.config.json"),
        r#"{"checkPaths":["/missing"]}"#,
    )
    .unwrap();
    assert!(!run(&["check", "."]));
    assert!(!run(&["build", ".", "--server", "pool/red"]));
    assert!(!root.join("pool/red").exists());
    assert!(run(&["rollback", "pool"]));
    let state: serde_json::Value =
        serde_json::from_slice(&fs::read(root.join("pool/.ruxt-active.json")).unwrap()).unwrap();
    assert_eq!(state["current"], "blue");
    assert_eq!(state["previous"], "green");
}

#[cfg(feature = "components")]
#[test]
fn components_use_escaped_native_elements() {
    use ruxt::components::*;
    let html = navigation("Pages", &[("/", "Home"), ("javascript:bad", "<bad>")], "/").to_string();
    assert!(
        html.contains("aria-current=\"page\"")
            && !html.contains("javascript")
            && html.contains("&lt;bad&gt;")
    );
    assert!(
        table("People", ["Name"], &[["A & B"]])
            .to_string()
            .contains("<td>A &amp; B</td>")
    );
    assert!(
        disclosure("More", status("Ready"))
            .to_string()
            .contains("role=\"status\"")
    );
}
