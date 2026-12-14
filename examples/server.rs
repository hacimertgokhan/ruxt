//! Native endpoints and application-wide middleware, alongside file routes.
use axum::{
    Json,
    extract::Request,
    middleware::{self, Next},
    response::Response,
    routing::post,
};
use serde_json::{Value, json};

async fn identify(req: Request, next: Next) -> Response {
    let mut res = next.run(req).await;
    res.headers_mut()
        .insert("x-app", "ruxt-example".parse().unwrap());
    res
}
async fn echo(Json(value): Json<Value>) -> Json<Value> {
    Json(json!({"received":value}))
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let router = axum::Router::new()
        .route("/api/echo", post(echo))
        .layer(middleware::from_fn(identify));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    axum::serve(
        listener,
        ruxt::Runtime::load("starter")?.with_native(router),
    )
    .await?;
    Ok(())
}
