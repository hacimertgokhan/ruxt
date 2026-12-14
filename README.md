![Ruxt — A web framework for Rust](docs/banner.svg)

<p align="center">
  <a href="https://github.com/hacimertgokhan/ruxt/actions/workflows/ci.yml"><img alt="Build and tests" src="https://github.com/hacimertgokhan/ruxt/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/hacimertgokhan/ruxt/releases"><img alt="Release" src="https://img.shields.io/github/v/release/hacimertgokhan/ruxt?color=284be8&label=release"></a>
  <a href="LICENSE"><img alt="Apache License 2.0" src="https://img.shields.io/badge/license-Apache--2.0-485769"></a>
  <a href="https://github.com/hacimertgokhan/ruxt/blob/main/Cargo.toml"><img alt="Rust edition 2024" src="https://img.shields.io/badge/Rust-2024-151619"></a>
</p>

<p align="center">
  <a href="https://ruxt.hacimertgokhan.com/en/">Website</a> ·
  <a href="docs/guide.md">Routing guide</a> ·
  <a href="examples/server.rs">Rust example</a> ·
  <a href="docs/benchmarks.md">Benchmarks</a>
</p>

Ruxt turns HTML files into routes. Export a static site, or run a Rust server when a page needs request data. Use the same layout for both and add Axum handlers for endpoints that need application logic.

## Try it

Install a current stable Rust toolchain. From a fresh checkout, start the development server.

```sh
git clone https://github.com/hacimertgokhan/ruxt.git
cd ruxt
cargo run --locked -- dev example
```

Open [the homepage](http://127.0.0.1:3000/), then edit `example/pages/index.html`. Saving a change refreshes the preview. Try [a server-rendered page](http://127.0.0.1:3000/posts/hello?reader=Alex) and [its JSON endpoint](http://127.0.0.1:3000/api/posts/hello?reader=Alex).

## Install with Cargo

```sh
cargo install --git https://github.com/hacimertgokhan/ruxt --tag v0.2.1 --locked ruxt-web
```

The package is **ruxt-web**. Both the executable and the Rust library are named **ruxt**. Use the Git URL above for this project. The crate named `ruxt` on crates.io is unrelated.

| Command | Result |
| --- | --- |
| `ruxt dev example` | Local preview with browser reload |
| `ruxt serve example` | In-memory snapshot with SSR and file-backed JSON routes |
| `ruxt build example` | Static files in `example/dist/` |

## File routes

| Source | URL | Mode |
| --- | --- | --- |
| `pages/index.html` | `/` | Static |
| `pages/en/index.html` | `/en/` | Static |
| `server/pages/posts/[slug].html` | `/posts/hello` | SSR |
| `server/api/posts/[slug].json` | `/api/posts/hello` | JSON |
| `public/style.css` | `/style.css` | Static asset |

The static build excludes the server directory. Both CLI servers bind to loopback on port 3000. Run the [native Rust example](examples/server.rs) for a POST endpoint and middleware.

## Use as a library

```toml
[dependencies]
ruxt = { package = "ruxt-web", git = "https://github.com/hacimertgokhan/ruxt", tag = "v0.2.1" }
```

```rust
let app = ruxt::Runtime::load("example")?.router();
```

The returned router accepts Axum routes and layers. See the [guide](docs/guide.md) for template syntax, deployment boundaries and a working example.

## Verify

```sh
cargo fmt --check
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked
cargo bench --locked --bench runtime
```

## License

Copyright 2026 Hacı Mert Gökhan. Licensed under the [Apache License, Version 2.0](LICENSE).
