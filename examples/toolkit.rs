//! Render an optional component view and exercise its public routes.
use axum::{Router, routing::get};
use ruxt::{
    components::{disclosure, navigation, status, table},
    devkit, ui,
};
#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let app = Router::new()
        .route(
            "/",
            get(|| async {
                let view = ui::main()
                    .child(navigation(
                        "Main",
                        &[("/", "Home"), ("/health", "Health")],
                        "/",
                    ))
                    .child(ui::h1().text("Service status"))
                    .child(disclosure("Deployment", status("Active")))
                    .child(table(
                        "Services",
                        ["Service", "Status"],
                        &[["Web", "Ready"]],
                    ));
                ui::page("Operations", view)
            }),
        )
        .route("/health", get(|| async { "ok" }));
    let app = ruxt::Firewall::default().wrap(app);
    devkit::check(&app, &["/", "/health"]).await?;
    let response = devkit::get(&app, "/").await?;
    println!(
        "{}",
        String::from_utf8(
            axum::body::to_bytes(response.into_body(), 8192)
                .await?
                .to_vec()
        )?
    );
    Ok(())
}
