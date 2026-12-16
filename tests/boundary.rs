use axum::{
    Router,
    body::{Body, to_bytes},
    http::Request,
    routing::post,
};
use ruxt::Runtime;
use std::fs;
use tower::ServiceExt;

#[tokio::test]
async fn rejects_ambiguous_or_complex_inputs_before_handlers() {
    let app = Runtime::load("starter")
        .unwrap()
        .with_native(Router::new().route("/native", post(|| async { "accepted" })));
    for uri in ["/native", "/api/posts/test"] {
        for body in [
            "true false".to_owned(),
            r#"{"field":true,"f\u0069eld":false}"#.to_owned(),
            format!("{}null{}", "[".repeat(65), "]".repeat(65)),
            format!("[{}0]", "0,".repeat(32767)),
            r#"{"broken":}"#.to_owned(),
        ] {
            let res = app
                .clone()
                .oneshot(
                    Request::post(uri)
                        .header("content-type", "application/json")
                        .body(Body::from(body))
                        .unwrap(),
                )
                .await
                .unwrap();
            assert_eq!(res.status(), 400);
            assert_eq!(res.headers()["cache-control"], "no-store");
            assert_eq!(res.headers()["x-content-type-options"], "nosniff");
            assert_eq!(res.headers()["x-frame-options"], "DENY");
        }
        let res = app
            .clone()
            .oneshot(
                Request::post(uri)
                    .header("content-type", "application/json")
                    .header("content-encoding", "gzip")
                    .body(Body::from("{}"))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), 415);
    }
}

#[tokio::test]
async fn json_is_data_and_vm_state_is_request_local() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    fs::create_dir_all(root.join("app/api")).unwrap();
    fs::write(root.join("app/page.js"), "export default ()=>'home'").unwrap();
    fs::write(
        root.join("app/counter.js"),
        "let n=0; export const next=()=>++n",
    )
    .unwrap();
    fs::write(
        root.join("app/api/route.js"),
        r#"
        import {next} from "../counter.js";
        export function POST(req){return {body:req.body,n:next(),headers:req.headers}}
        export function helper(){return "private"}
    "#,
    )
    .unwrap();
    let runtime = Runtime::load(root).unwrap();
    assert_eq!(
        runtime
            .dispatch(&"/api".parse().unwrap(), "helper", &[])
            .unwrap()
            .0,
        405
    );
    let app = runtime.router();
    let value =
        serde_json::json!({"source":"next()", "numbers":[-2,1.5,42,null,false],"text":"</script>"});
    for _ in 0..2 {
        let res = app
            .clone()
            .oneshot(
                Request::post("/api")
                    .header("content-type", "application/json")
                    .header("authorization", "Bearer private")
                    .header("cookie", "hidden=1")
                    .body(Body::from(value.to_string()))
                    .unwrap(),
            )
            .await
            .unwrap();
        assert_eq!(res.status(), 200);
        let bytes = to_bytes(res.into_body(), 4096).await.unwrap();
        assert_eq!(
            serde_json::from_slice::<serde_json::Value>(&bytes).unwrap(),
            serde_json::json!({"body":value,"n":1})
        );
    }
}

#[test]
fn export_checks_generated_aliases() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    fs::create_dir(root.join("app")).unwrap();
    fs::write(root.join("app/page.js"), "export default ()=>'home'").unwrap();
    for alias in ["/index", "/index.html"] {
        fs::write(
            root.join("ruxt.config.json"),
            serde_json::json!({"staticRoutes":["/"],"deny":[alias]}).to_string(),
        )
        .unwrap();
        assert!(Runtime::load(root).unwrap().export(root).is_err());
        assert!(!root.join("dist").exists());
    }
}
