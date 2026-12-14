# Runtime benchmarks

Each call to `Runtime::resolve` uses a preloaded project and a parsed URI. The timer includes route lookup, allocation of response bytes and per-request rendering. Script cases create a new QuickJS runtime per request. Oxc compilation happens at project load.

| Workload | Median | p95 |
| --- | ---: | ---: |
| Static homepage | 123 ns | 131 ns |
| Compatibility HTML template | 1.165 µs | 1.581 µs |
| Compatibility JSON template | 1.334 µs | 1.616 µs |
| TSX post and JSX layout | 476.146 µs | 663.046 µs |
| TypeScript API and JS middleware | 312.575 µs | 525.679 µs |

Local run on Apple M4, macOS 26.5, rustc 1.98.0, optimized bench profile. Each row reports the median and nearest-rank 95th percentile of 31 single-threaded **batch averages**. The compatibility fixture uses batches of 10,000 calls after 2,000 warmups. Script batches use 50 calls after 10 warmups.

The measurements exclude network, TLS, HTTP parsing, the Rust firewall, application startup and file loading. They cannot predict end-to-end latency or throughput. Repeat with the same hardware and compiler for comparisons.

```sh
cargo bench --locked --bench runtime
```

[Benchmark source](../benches/runtime.rs)

## HTTP comparison

Run `python3 scripts/http_bench.py` in the repository with Node.js on PATH. This separate benchmark uses real local HTTP/1.1 connections. It validates the returned JSON and records individual request latencies through the final response byte.

| GET /api/posts/{slug} | Median | p95 |
| --- | ---: | ---: |
| Axum 0.8.9 | 58.3 µs | 113.8 µs |
| Ruxt 0.5.0 native Rust | 65.3 µs | 105.2 µs |
| Node.js 26.7.0 node:http | 80.0 µs | 162.3 µs |
| Ruxt 0.5.0 TypeScript | 375.5 µs | 542.7 µs |

Same Apple M4 as above. One Python client uses one persistent connection per server, with 100 warmup requests and 20 rotating batches of 100 sequential requests each. Elapsed times include the Python HTTP client. There is no TLS, external network, database or concurrent workload. Both Ruxt variants include request policy. The script route also executes JS middleware and starts a new QuickJS context. Axum and Node use minimal handlers. This is a single run and a narrow API comparison. Measure your own SSR, sustained throughput and streaming workloads separately.

For concurrent clients, response validation, tail latency, rejections and stream delivery, see the [load suite](load.md). The Go client and fixture set differ from the sequential Python comparison.

## Static site builds

[Raw timings and file hashes](site-builds.json) · [Driver](../scripts/site_bench.py) · [Example sites](https://ruxt.tech/docs/examples/)

| Input | HTML pages | Output bytes | Median (ms) | p95 (ms) |
| --- | ---: | ---: | ---: | ---: |
| Tones, JSX and client module | 1 | 4,409 | 15.63 | 67.57 |
| Field Atlas, TSX layout and SVG | 4 | 24,822 | 23.74 | 93.80 |
| Synthetic | 1 | 694 | 15.85 | 92.76 |
| Synthetic | 16 | 11,296 | 40.74 | 147.24 |
| Synthetic | 64 | 45,280 | 122.13 | 270.83 |
| Synthetic | 128 | 90,648 | 245.40 | 526.86 |

One local Apple M4 run, macOS 26.5, arm64, rustc 1.98.0 and Ruxt 0.5.0. The release executable is compiled once before timing. Each observation measures wall time from starting a new CLI process through exit, including policy checks, source loading, rendering and disk writes. Output begins empty. OS caches are warm. Verification, teardown and Cargo compilation are excluded.

The harness warms each project once and shuffles six workloads over 31 measured rounds using seed 17. Each synthetic route has its own TSX module rendering 24 paragraphs. Every build is checked for exact file membership, title and heading presence, internal targets and byte equality against its warmup. An invalid build aborts the run. The nearest-rank p95 is the 30th sorted observation of 31. Tail estimates are sensitive to scheduling and background work. Rerun on an idle machine before inferring a regression.

The 128-page median was about twice the 64-page median in this run. The 1-page fixture still pays process startup costs. The two real projects exercise different code paths and assets. Their numbers do not establish a relative JSX vs TSX rendering speed. For client latency and rejection rates use the separate HTTP suite.

```sh
python3 scripts/site_bench.py --check
python3 scripts/site_bench.py --output target/site-builds.json
```
