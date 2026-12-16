![Ruxt — A web framework for Rust](docs/banner.svg)

<p align="center">
  <a href="https://github.com/hacimertgokhan/ruxt/actions/workflows/ci.yml"><img alt="Build and tests" src="https://github.com/hacimertgokhan/ruxt/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/hacimertgokhan/ruxt/releases"><img alt="Release" src="https://img.shields.io/github/v/release/hacimertgokhan/ruxt?color=284be8&label=release"></a>
  <a href="LICENSE"><img alt="Apache License 2.0" src="https://img.shields.io/badge/license-Apache--2.0-485769"></a>
  <a href="https://github.com/hacimertgokhan/ruxt/blob/main/Cargo.toml"><img alt="Rust edition 2024" src="https://img.shields.io/badge/Rust-2024-151619"></a>
</p>

<p align="center">
  <a href="https://ruxt.tech/">Website</a> ·
  <a href="https://ruxt.tech/docs/">Documentation</a> ·
  <a href="examples/native.rs">Rust example</a> ·
  <a href="docs/benchmarks.md">Benchmarks</a>
</p>

Build websites in **Rust, TypeScript or JavaScript**. Ruxt uses Axum for HTTP, Oxc for TS and JSX transforms, and QuickJS for server-side components. You can write a whole app without creating an HTML file.

## Install the CLI

```sh
npm i -g https://github.com/hacimertgokhan/ruxt/releases/download/v0.6.0/cli-0.6.0.tgz
ruxt --version
```

The [installer guide](installer/README.md) includes bun, pnpm and checksum verification. Apple silicon has a prebuilt executable. Other platforms build on first use with Cargo. See the [load explorer](https://ruxt.tech/docs/benchmarks/#measurements) for concurrency, rejections and event delivery.

## Start a project

Use stable Rust, Cargo and a C compiler. The first build compiles QuickJS. For this repository, install the package named `ruxt-web` directly from GitHub.

```sh
cargo install --git https://github.com/hacimertgokhan/ruxt --tag v0.6.0 --locked ruxt-web
ruxt new journal --ts
ruxt dev journal
```

Open [localhost:3000](http://127.0.0.1:3000/). Edit `journal/app/page.tsx` to see the preview reload. Try [a dynamic page](http://127.0.0.1:3000/posts/hello?reader=Alex) and [its JSON endpoint](http://127.0.0.1:3000/api/posts/hello).

| Language | Create | Run | Dependencies |
| --- | --- | --- | --- |
| TypeScript / TSX | `ruxt new blog --ts` | `ruxt dev blog` | npm, bun or pnpm |
| JavaScript / JSX | `ruxt new blog --js` | `ruxt dev blog` | npm, bun or pnpm |
| Rust | `ruxt new blog --rust` | `cargo run --manifest-path blog/Cargo.toml` | Cargo |

## Desktop and mobile preview

Install [Tauri prerequisites](docs/apps.md) and use a reverse domain identifier you own.

```sh
cargo install tauri-cli --version '^2' --locked
ruxt new notes --app
ruxt app init notes com.example.notes
ruxt app desktop dev notes
```

The [app guide](docs/apps.md) covers Android, iOS, desktop builds and offline storage. Devices embed the public static export. Keep Rust APIs on a separate server.

## Build an example site

| Project | Source | Live example |
| --- | --- | --- |
| Field Atlas · TSX layouts and illustrated articles | [Browse files](examples/atlas/) | [Read the journal](https://ruxt.tech/examples/atlas/) |
| Tones · JSX and Web Audio | [Browse files](examples/tones/) | [Play the synth](https://ruxt.tech/examples/tones/) |

From a checkout of main, run these commands with stable Rust and a C compiler. Replace atlas with tones to try the keyboard.

```sh
cargo run --locked -- build examples/atlas
cargo run --locked -- preview examples/atlas
```

Visit http://127.0.0.1:4173/. The [walkthrough](https://ruxt.tech/docs/examples/) covers new routes and client modules. Run `python3 scripts/site_bench.py --check` for two clean builds of each project. See [build timings and methodology](docs/benchmarks.md#static-site-builds).

## Start a live dashboard

```sh
ruxt new monitor --live --git
cd monitor
cargo run
```

Open http://127.0.0.1:3000. The [live example](examples/live) combines a server-rendered TSX page, a browser module and a Rust event stream. Use Cargo to run the native endpoint. The optional `--git` flag works with every template and creates a local repository on main without committing or publishing it.

Read the [live guide](https://ruxt.tech/docs/live/) and the [HTTP comparison](docs/benchmarks.md#http-comparison) before choosing between TypeScript and native handlers.

## One file, one route

```tsx
// app/posts/[slug]/page.tsx
type Props = { params: { slug: string } };

export default function Post({ params }: Props) {
  return <article><h1>{params.slug}</h1></article>;
}
```

```ts
// app/api/posts/[slug]/route.ts
export function GET({ params }: { params: { slug: string } }) {
  return { slug: params.slug };
}
```

Native components compose as Rust values. Use Axum for handlers, state and extractors.

```rust
use ruxt::ui::{article, h1, page};

let view = page("Journal", article().child(h1().text("First post")));
```

| Command | Purpose |
| --- | --- |
| `ruxt routes journal` | Show registered paths |
| `ruxt bundle journal` | Bundle [approved JavaScript dependencies](docs/packages.md) |
| `ruxt serve journal` | Serve a snapshot with SSR and JSON endpoints |
| `ruxt build journal` | Export selected public pages to `journal/dist/` |
| `ruxt preview journal` | Inspect the last static build at http://127.0.0.1:4173 before publication |

## Explore the repository

```sh
git clone https://github.com/hacimertgokhan/ruxt.git
cd ruxt
cargo run --locked -- dev starter
# Stop with Ctrl+C before starting another example.
cargo run --locked --example native
cargo run --locked --example server
```

To use Ruxt in an existing Rust application, add the following dependency.

```toml
[dependencies]
ruxt = { package = "ruxt-web", git = "https://github.com/hacimertgokhan/ruxt", tag = "v0.6.0" }
```

The CLI servers listen on loopback. Review the [request policy](docs/security.md) before deployment. The embedded engine runs trusted project code. It supports server JSX and compatible JavaScript libraries. React hydration, Node built-ins and native npm extensions are outside this preview.

## Verify

```sh
cargo fmt --check
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked
cargo bench --locked --bench runtime
```

## License

Copyright 2026 Hacı Mert Gökhan. [Apache-2.0](LICENSE).

See the [release policy](docs/releases.md) and [website source](website/README.md).
