# Runtime benchmarks

The benchmark measures a single call to `Runtime::resolve` on a preloaded copy of the example project. It includes route lookup and allocation of the returned response bytes. Dynamic cases also parse the query and substitute request values.

| Request path | Median | p95 |
| --- | ---: | ---: |
| `/` | 237 ns | 583 ns |
| `/posts/hello?reader=Alex` | 2,666 ns | 3,864 ns |
| `/api/posts/hello?reader=Alex` | 2,794 ns | 3,026 ns |

Measured on an Apple M4 running macOS 26.5 with rustc 1.98.0, Cargo's optimized bench profile and the v0.2.0 lockfile. Each route runs 2,000 warmup iterations followed by 31 batches of 10,000 calls on a single thread. Values are the median and nearest-rank 95th percentile of the **batch averages**.

These figures exclude filesystem loading, initial URI construction, the HTTP stack, middleware, sockets and TLS. They describe this fixture on one machine. They cannot predict end-to-end request latency or traffic capacity.

## Reproduce

```sh
cargo bench --locked --bench runtime
```

See [the benchmark source](../benches/runtime.rs). Compare runs on the same hardware and compiler with similar background load.
