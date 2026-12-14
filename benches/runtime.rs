//! Fixed workload. No sockets, network, filesystem or HTTP middleware in the timed loop.
use axum::http::Uri;
use ruxt::Runtime;
use std::{hint::black_box, path::Path, time::Instant};
fn main() {
    let app = Runtime::load(Path::new(env!("CARGO_MANIFEST_DIR")).join("example")).unwrap();
    for path in [
        "/",
        "/posts/hello?reader=Alex",
        "/api/posts/hello?reader=Alex",
    ] {
        let uri = path.parse::<Uri>().unwrap();
        let run = || {
            black_box(app.resolve(black_box(&uri)).unwrap().unwrap());
        };
        for _ in 0..2000 {
            run()
        }
        let mut samples = [0u128; 31];
        for sample in &mut samples {
            let start = Instant::now();
            for _ in 0..10000 {
                run()
            }
            *sample = start.elapsed().as_nanos() / 10000;
        }
        samples.sort_unstable();
        println!(
            "{path}  median {} ns/op  p95 {} ns/op",
            samples[15], samples[29]
        );
    }
}
