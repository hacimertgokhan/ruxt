//! HTTP suite fixtures, served only on an ephemeral loopback port.
use axum::{Json, Router, extract::Path, routing::get};
use ruxt::{
    EventHub, Runtime,
    ui::{h1, page},
};
use serde_json::{Value, json};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

#[tokio::main(worker_threads = 4)]
async fn main() -> anyhow::Result<()> {
    let kind = std::env::args().nth(1).unwrap();
    let temp = tempfile::tempdir()?;
    let dir = temp.path();
    for (key,data) in [
      ("public/file.txt","x".repeat(16384)),
      ("app/page.tsx","export default function Home(){return <p>Home</p>}".into()),
      ("app/page/[id]/page.tsx","export const title='Item'; export default function Item({params}){return <h1>{params.id}</h1>}".into()),
      ("app/item/[id]/route.ts","export function GET({params}){return {id:params.id}} export function POST({body}){return body}".into())
    ] {
        let file=dir.join(key);
        std::fs::create_dir_all(file.parent().unwrap())?;
        std::fs::write(file,data)?;
    }
    let hub = EventHub::default();
    let emitter = hub.clone();
    tokio::spawn(async move {
        let mut timer = tokio::time::interval(Duration::from_millis(50));
        timer.set_missed_tick_behavior(tokio::time::MissedTickBehavior::Skip);
        let mut seq = 0u64;
        loop {
            timer.tick().await;
            seq += 1;
            let micros = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .unwrap()
                .as_micros() as u64;
            let _ = emitter.publish(&(seq, micros));
        }
    });
    let routes = Router::new().route("/events", get(move || async move { hub.subscribe() }));
    let handlers = Router::new()
        .route(
            "/page/{id}",
            get(|Path(id): Path<String>| async move { page("Item", h1().text(id)) }),
        )
        .route(
            "/item/{id}",
            get(|Path(id): Path<String>| async move { Json(json!({"id":id})) })
                .post(|Json(payload): Json<Value>| async move { Json(payload) }),
        );
    let app = match kind.as_str() {
        "Axum" => handlers.route(
            "/file.txt",
            get(|| async {
                const DATA: &[u8] = &[b'x'; 16384];
                DATA
            }),
        ),
        "Native" => Runtime::load(dir)?.with_native(routes.merge(handlers)),
        "TSX" => Runtime::load(dir)?.with_native(routes),
        _ => anyhow::bail!("choose a benchmark implementation"),
    };
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await?;
    println!("{}", listener.local_addr()?.port());
    axum::serve(listener, app).await?;
    Ok(())
}
