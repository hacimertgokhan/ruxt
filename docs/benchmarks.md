# Runtime benchmarks

Each call to `Runtime::resolve` uses a preloaded project and a parsed URI. The timer includes route lookup, allocation of response bytes and per-request rendering. Script cases create a new QuickJS runtime per request. Oxc compilation happens at project load.

| Workload | Median | p95 |
| --- | ---: | ---: |
| Static homepage | 131 ns | 149 ns |
| Compatibility HTML template | 1.334 µs | 1.381 µs |
| Compatibility JSON template | 1.458 µs | 1.658 µs |
| TSX post and JSX layout | 493.502 µs | 799.115 µs |
| TypeScript API and JS middleware | 302.493 µs | 356.463 µs |

Local run on Apple M4, macOS 26.5, rustc 1.98.0, optimized bench profile. Each row reports the median and nearest-rank 95th percentile of 31 single-threaded **batch averages**. The compatibility fixture uses batches of 10,000 calls after 2,000 warmups. Script batches use 50 calls after 10 warmups.

The measurements exclude network, TLS, HTTP parsing, the Rust firewall, application startup and file loading. They cannot predict end-to-end latency or throughput. Repeat with the same hardware and compiler for comparisons.

```sh
cargo bench --locked --bench runtime
```

[Benchmark source](../benches/runtime.rs)

For 0.4.0 the table records the first local run. A repeat on the same machine measured 398.171 µs for the TSX page and 452.865 µs for the API (medians). These runs show variability, so avoid drawing speedup conclusions from a single sample.
