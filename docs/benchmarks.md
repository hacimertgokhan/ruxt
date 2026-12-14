# Runtime benchmarks

Each call to `Runtime::resolve` uses a preloaded project and a parsed URI. The timer includes route lookup, allocation of response bytes and per-request rendering. Script cases create a new QuickJS runtime per request. Oxc compilation happens at project load.

| Workload | Median | p95 |
| --- | ---: | ---: |
| Static homepage | 123 ns | 155 ns |
| Compatibility HTML template | 1.175 µs | 1.294 µs |
| Compatibility JSON template | 1.570 µs | 1.640 µs |
| TSX post and JSX layout | 524.035 µs | 577.527 µs |
| TypeScript API and JS middleware | 390.618 µs | 421.085 µs |

Local run on Apple M4, macOS 26.5, rustc 1.98.0, optimized bench profile. Each row reports the median and nearest-rank 95th percentile of 31 single-threaded **batch averages**. The compatibility fixture uses batches of 10,000 calls after 2,000 warmups. Script batches use 50 calls after 10 warmups.

The measurements exclude network, TLS, HTTP parsing, the Rust firewall, application startup and file loading. They cannot predict end-to-end latency or throughput. Repeat with the same hardware and compiler for comparisons.

```sh
cargo bench --locked --bench runtime
```

[Benchmark source](../benches/runtime.rs)
