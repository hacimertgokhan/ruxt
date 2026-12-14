# HTTP load and streaming measurements

[Raw per-trial observations](results/0.5.0.json) · [Client](../scripts/load/driver.go) · [Rust fixtures](../examples/compare_suite.rs) · [Node fixture](../scripts/load/server.cjs)

## Reproduce

Use stable Rust, Go, Node and Python 3 from the repository root. The runner starts only its own fixtures on ephemeral loopback ports. No remote service is contacted by the load generator.

```sh
python3 scripts/load/run.py --smoke
python3 scripts/load/run.py
```

The full run writes target/results.json. Compare individual trials there. The checked-in capture is separate. Run python3 scripts/load/report.py to reproduce the table and website JSON from that capture.

## Measurement contract

- Apple M4 arm64, macOS 26.5, Rust 1.98.0 release profile, Axum 0.8.9, Node.js 26.7.0, Go 1.27.0. The driver shares the machine with the server. Each fixture stays up across trials. Rust runs four async workers, Node one process. No CPU pinning or memory isolation.
- 3 rotating trials per combination, 1.5 seconds per trial, 20 unmeasured warmup requests per HTTP worker. One outstanding request per persistent connection. Duration includes draining in-flight requests. GET returns JSON by dynamic ID, POST echoes a 4096-byte JSON document, SSR renders an escaped dynamic heading, Static transfers 16 KiB. Exact response bytes and status are checked. Native Ruxt uses the framework firewall. The minimal Axum and Node baselines do not include equivalent policy. TS and TSX invoke QuickJS per request. Static has one shared Ruxt path.
- HTTP rates count successful completions only. Percentiles are nearest-rank individual successful latencies from request dispatch through the final body byte. The table reports medians of three independent trial statistics. Counts and failure fractions use all three trials. Raw JSON contains counts, duration, throughput and percentiles for every trial, not individual traces.
- SSE tests only Ruxt EventHub, using an already connected audience at 20 events per second. Rate means received messages per second across subscribers. Latencies use the same host clock from publication to reading the event line. The gap count detects missing sequence IDs between received messages. It excludes gaps before the first or after the last event. This is a delivery check at a fixed rate, not a saturation measurement.
- Local closed-loop clients do not model fixed arrivals, TLS, proxy buffering, persistent stores, slow consumers or long-lived production traffic. Client overhead and transient scheduler effects affect these short runs. Do not use the numbers as capacity guarantees.

## Reading the tail

At 32 clients the script dispatcher reaches its eight-permit admission limit. It rejects work rather than maintaining an unbounded queue. Measuring only successful requests would conceal this failure rate. In this run JSON, TSX rendering and POST all showed substantial rejections. The shared static dispatcher also rejected some requests. Native routes avoid this script dispatch limit. Use the error column alongside p99. For workloads with strict tail latency, measure native handlers under your own traffic distribution before deployment.

<!-- results -->

| Work | Clients | Server | OK/s | p50 µs | p95 µs | p99 µs | Failed % | HTTP 503 | Other errors | Sequence gaps |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| GET | 1 | Axum | 14008 | 62 | 109 | 145 | 0.0 | 0 | 0 | 0 |
| GET | 1 | Ruxt Rust | 12796 | 67 | 117 | 207 | 0.0 | 0 | 0 | 0 |
| GET | 1 | Node.js | 11487 | 74 | 132 | 207 | 0.0 | 0 | 0 | 0 |
| GET | 1 | Ruxt TS | 2146 | 434 | 654 | 806 | 0.0 | 0 | 0 | 0 |
| GET | 8 | Axum | 60419 | 119 | 220 | 409 | 0.0 | 0 | 0 | 0 |
| GET | 8 | Ruxt Rust | 56895 | 127 | 228 | 454 | 0.0 | 0 | 0 | 0 |
| GET | 8 | Node.js | 35683 | 198 | 452 | 635 | 0.0 | 0 | 0 | 0 |
| GET | 8 | Ruxt TS | 10895 | 696 | 1007 | 1364 | 0.0 | 0 | 0 | 0 |
| GET | 32 | Axum | 74708 | 350 | 1079 | 1455 | 0.0 | 0 | 0 | 0 |
| GET | 32 | Ruxt Rust | 69491 | 376 | 1114 | 1512 | 0.0 | 0 | 0 | 0 |
| GET | 32 | Node.js | 36177 | 830 | 1490 | 2003 | 0.0 | 0 | 0 | 0 |
| GET | 32 | Ruxt TS | 8549 | 1524 | 3903 | 8582 | 67.9 | 86044 | 0 | 0 |
| POST | 1 | Axum | 11627 | 71 | 138 | 230 | 0.0 | 0 | 0 | 0 |
| POST | 1 | Ruxt Rust | 10350 | 76 | 152 | 292 | 0.0 | 0 | 0 | 0 |
| POST | 1 | Node.js | 10986 | 82 | 152 | 212 | 0.0 | 0 | 0 | 0 |
| POST | 1 | Ruxt TS | 2162 | 427 | 646 | 819 | 0.0 | 0 | 0 | 0 |
| POST | 8 | Axum | 32634 | 173 | 618 | 891 | 0.0 | 0 | 0 | 0 |
| POST | 8 | Ruxt Rust | 32068 | 183 | 598 | 793 | 0.0 | 0 | 0 | 0 |
| POST | 8 | Node.js | 18977 | 330 | 833 | 1199 | 0.0 | 0 | 0 | 0 |
| POST | 8 | Ruxt TS | 8906 | 825 | 1278 | 1780 | 0.0 | 0 | 0 | 0 |
| POST | 32 | Axum | 27445 | 786 | 3203 | 4753 | 0.0 | 0 | 0 | 0 |
| POST | 32 | Ruxt Rust | 26780 | 778 | 3343 | 4808 | 0.0 | 0 | 0 | 0 |
| POST | 32 | Node.js | 20741 | 1389 | 2886 | 4201 | 0.0 | 0 | 0 | 0 |
| POST | 32 | Ruxt TS | 7194 | 2287 | 4774 | 6938 | 59.56 | 47151 | 0 | 0 |
| SSE | 1 | Ruxt Rust | 20 | 118 | 142 | 161 | 0.0 | 0 | 0 | 0 |
| SSE | 16 | Ruxt Rust | 320 | 187 | 255 | 297 | 0.0 | 0 | 0 | 0 |
| SSE | 64 | Ruxt Rust | 1280 | 307 | 525 | 592 | 0.0 | 0 | 0 | 0 |
| SSR | 1 | Axum | 12802 | 67 | 125 | 188 | 0.0 | 0 | 0 | 0 |
| SSR | 1 | Ruxt Rust | 12363 | 74 | 118 | 151 | 0.0 | 0 | 0 | 0 |
| SSR | 1 | Node.js | 12057 | 75 | 130 | 183 | 0.0 | 0 | 0 | 0 |
| SSR | 1 | Ruxt TSX | 1851 | 500 | 753 | 1014 | 0.0 | 0 | 0 | 0 |
| SSR | 8 | Axum | 56162 | 126 | 234 | 476 | 0.0 | 0 | 0 | 0 |
| SSR | 8 | Ruxt Rust | 55809 | 127 | 237 | 467 | 0.0 | 0 | 0 | 0 |
| SSR | 8 | Node.js | 36951 | 194 | 439 | 625 | 0.0 | 0 | 0 | 0 |
| SSR | 8 | Ruxt TSX | 9685 | 774 | 1180 | 1474 | 0.0 | 0 | 0 | 0 |
| SSR | 32 | Axum | 71910 | 354 | 1111 | 1574 | 0.0 | 0 | 0 | 0 |
| SSR | 32 | Ruxt Rust | 70777 | 367 | 1112 | 1445 | 0.0 | 0 | 0 | 0 |
| SSR | 32 | Node.js | 35354 | 784 | 1580 | 2367 | 0.0 | 0 | 0 | 0 |
| SSR | 32 | Ruxt TSX | 9094 | 1586 | 3432 | 5808 | 68.32 | 90084 | 0 | 0 |
| Static | 1 | Axum | 10888 | 73 | 141 | 285 | 0.0 | 0 | 0 | 0 |
| Static | 1 | Ruxt Rust | 7076 | 119 | 231 | 349 | 0.0 | 0 | 0 | 0 |
| Static | 1 | Node.js | 10783 | 75 | 153 | 258 | 0.0 | 0 | 0 | 0 |
| Static | 8 | Axum | 24341 | 279 | 692 | 878 | 0.0 | 0 | 0 | 0 |
| Static | 8 | Ruxt Rust | 21977 | 300 | 731 | 959 | 0.0 | 0 | 0 | 0 |
| Static | 8 | Node.js | 21479 | 319 | 749 | 964 | 0.0 | 0 | 0 | 0 |
| Static | 32 | Axum | 19599 | 1069 | 4421 | 6954 | 0.0 | 0 | 0 | 0 |
| Static | 32 | Ruxt Rust | 19549 | 1167 | 4058 | 5775 | 1.72 | 1544 | 0 | 0 |
| Static | 32 | Node.js | 19007 | 1357 | 4044 | 5922 | 0.0 | 0 | 0 | 0 |
