use axum::{Router, routing::get};
use ruxt::{EventHub, Runtime};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let hub = EventHub::default();
    let publisher = hub.clone();
    tokio::spawn(async move {
        let mut ticks = tokio::time::interval(std::time::Duration::from_secs(1));
        let start = std::time::Instant::now();
        loop {
            ticks.tick().await;
            let _ = publisher.publish(&serde_json::json!({"uptime":start.elapsed().as_secs()}));
        }
    });
    let events = Router::new().route("/events", get(move || async move { hub.subscribe() }));
    let app = Runtime::load(env!("CARGO_MANIFEST_DIR").to_owned() + "/examples/live")?
        .with_native(events);
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    println!("Ruxt Live   http://127.0.0.1:3000");
    axum::serve(listener, app).await?;
    Ok(())
}
