//! Run with cargo run --locked --example native. No templates or asset files.
use axum::{
    Json, Router,
    extract::{Path, Request},
    http::{HeaderValue, header},
    middleware::{self, Next},
    response::{Html, Response},
    routing::get,
};
use ruxt::ui::{Element, a, article, h1, li, main as content, p, page, ul};
use serde_json::{Value, json};

fn post_link(slug: &str) -> Element {
    li().child(a().href(format!("/posts/{slug}")).text(slug))
}

async fn home() -> Html<String> {
    page(
        "Ruxt journal",
        content()
            .child(h1().text("Ruxt journal"))
            .child(p().text("Choose a post or try your own slug."))
            .child(
                ul().children(
                    ["first-post", "rust-on-the-server"]
                        .into_iter()
                        .map(post_link),
                ),
            )
            .child(a().href("/api/posts/first-post").text("View JSON")),
    )
}

async fn post(Path(slug): Path<String>) -> Html<String> {
    page(
        &slug,
        article()
            .child(h1().text(&slug))
            .child(p().text("Rendered on the server by a Rust function."))
            .child(a().href("/").text("All posts")),
    )
}

async fn api(Path(slug): Path<String>) -> Json<Value> {
    Json(json!({"slug":slug}))
}

async fn policy(req: Request, next: Next) -> Response {
    let mut response = next.run(req).await;
    response.headers_mut().insert(
        header::CONTENT_SECURITY_POLICY,
        HeaderValue::from_static("default-src 'none'; base-uri 'none'; frame-ancestors 'none'"),
    );
    response
}

#[tokio::main]
async fn main() -> std::io::Result<()> {
    let app = Router::new()
        .route("/", get(home))
        .route("/posts/{slug}", get(post))
        .route("/api/posts/{slug}", get(api))
        .layer(middleware::from_fn(policy));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    println!("Ruxt native http://127.0.0.1:3000");
    axum::serve(listener, ruxt::Firewall::default().wrap(app)).await
}
