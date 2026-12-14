//! Single-threaded in-memory workloads. See docs/benchmarks.md for methodology.
use axum::http::Uri;
use ruxt::Runtime;
use std::{hint::black_box, path::Path, time::Instant};
fn measure(project: &str, path: &str, batch: u128) {
    let app = Runtime::load(Path::new(env!("CARGO_MANIFEST_DIR")).join(project)).unwrap();
    let uri = path.parse::<Uri>().unwrap();
    let run = || {
        black_box(app.resolve(black_box(&uri)).unwrap().unwrap());
    };
    for _ in 0..batch / 5 {
        run()
    }
    let mut samples = [0u128; 31];
    for sample in &mut samples {
        let start = Instant::now();
        for _ in 0..batch {
            run()
        }
        *sample = start.elapsed().as_nanos() / batch;
    }
    samples.sort_unstable();
    println!(
        "{project} {path}  median {} ns/op  p95 {} ns/op",
        samples[15], samples[29]
    );
}
fn main() {
    measure("example", "/", 10_000);
    measure("example", "/posts/hello?reader=Alex", 10_000);
    measure("example", "/api/posts/hello?reader=Alex", 10_000);
    measure("starter", "/posts/hello?reader=Alex", 50);
    measure("starter", "/api/posts/hello?reader=Alex", 50);
}
