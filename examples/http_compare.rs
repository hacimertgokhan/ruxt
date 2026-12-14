//! Local benchmark fixtures. Each process runs one variant.
use axum::{Json, Router, extract::Path, routing::get};
use serde_json::json;
#[tokio::main(flavor = "current_thread")]
async fn main() -> anyhow::Result<()> {
    let route = Router::new().route(
        "/api/posts/{slug}",
        get(|Path(slug): Path<String>| async move { Json(json!({"slug":slug})) }),
    );
    let app = match std::env::args().nth(1).as_deref() {
        Some("axum") => route,
        Some("native") => ruxt::Runtime::load("starter")?.with_native(route),
        Some("typescript") => ruxt::Runtime::load("starter")?.router(),
        _ => anyhow::bail!("choose axum, native or typescript"),
    };
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await?;
    println!("{}", listener.local_addr()?.port());
    axum::serve(listener, app).await?;
    Ok(())
}
