![Ruxt — A web framework for Rust](docs/banner.svg)

<p align="center">
  <a href="https://github.com/hacimertgokhan/ruxt/actions/workflows/ci.yml"><img alt="Build and tests" src="https://github.com/hacimertgokhan/ruxt/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/hacimertgokhan/ruxt/releases"><img alt="Release" src="https://img.shields.io/github/v/release/hacimertgokhan/ruxt?color=284be8&label=release"></a>
  <a href="LICENSE"><img alt="Apache License 2.0" src="https://img.shields.io/badge/license-Apache--2.0-485769"></a>
  <a href="https://github.com/hacimertgokhan/ruxt/blob/main/Cargo.toml"><img alt="Rust edition 2024" src="https://img.shields.io/badge/Rust-2024-151619"></a>
</p>

**Ruxt is a Rust web framework for applications that combine native APIs, server-rendered UI and static delivery.** Mount Axum handlers alongside file-based TSX routes, stream events to the browser, or export public pages for a static host. The same static frontend can run in a Tauri WebView on desktop and mobile.

[Quickstart](https://ruxt.tech/docs/) · [Türkçe belgeler](https://ruxt.tech/tr/docs/) · [Architecture](#how-a-request-runs) · [Deployment](docs/operations.md) · [Release notes](https://github.com/hacimertgokhan/ruxt/releases)

## Build with Ruxt

| Goal | Entry point | What you get |
| --- | --- | --- |
| Combine Rust and TSX | [Mixed server](examples/server.rs) | Native Axum routes, JSON handlers and a shared HTTP policy |
| Stream live data | [Dashboard](examples/live/) | Server-rendered TSX, a browser module and bounded SSE subscriptions |
| Ship a static frontend | [Field Atlas](https://ruxt.tech/examples/atlas/) · [Tones](https://ruxt.tech/examples/tones/) | HTML, JavaScript and assets that run without a Rust process |
| Change a running application | [Operations guide](docs/operations.md) | Checked snapshots, a stable listener and one-step rollback |
| Make pages discoverable | [Agent index](https://ruxt.tech/docs/agents/) | Opt-in JSON and Markdown indexes of explicitly public pages |
| Compose native views | [Developer kit](https://ruxt.tech/docs/devkit/) | Optional HTML components, in-process requests and readiness probes |
| Package a client | [Desktop and mobile](docs/apps.md) | Experimental Tauri 2 workflow for desktop, Android and iOS |

## How a request runs

1. Axum applies the project policy to native and file-based routes. The HTTP boundary enforces path, header, payload and concurrency limits.
2. Native handlers can use typed extractors and application state. Static files come from an in-memory snapshot. For TSX, Oxc transforms the source when Ruxt loads the project. Each request evaluates its imports in a fresh QuickJS runtime.
3. A page can load a same-origin browser module with `export const client = true`. Rust APIs and event streams stay on the server. Only selected public pages and assets enter the static export.

### Update a running server

```sh
ruxt check journal
ruxt build journal --server releases/blue
ruxt promote releases blue
ruxt blue-green releases
```

Leave the server running. After editing the project, use a second terminal.

```sh
ruxt build journal --server releases/green
ruxt promote releases green
# If needed, switch back to the previous checked directory.
ruxt rollback releases
```

For trusted projects that should update on save, run `ruxt live journal` instead. Add `--no-reload` to preserve open browser forms. Both modes check candidates before switching. The [operations guide](docs/operations.md) covers the single-process scope, versioned assets and the difference between public and private builds.

## Install the CLI

```sh
npm i -g https://github.com/hacimertgokhan/ruxt/releases/download/v0.7.0/cli-0.7.0.tgz
ruxt --version
```

The [installer guide](installer/README.md) includes bun, pnpm and checksum verification. Apple silicon has a prebuilt executable. Other platforms build on first use with Cargo. See the [load explorer](https://ruxt.tech/docs/benchmarks/#measurements) for concurrency, rejections and event delivery.

## Start a project

Use stable Rust, Cargo and a C compiler. The first build compiles QuickJS. For this repository, install the package named `ruxt-web` directly from GitHub.

```sh
cargo install --git https://github.com/hacimertgokhan/ruxt --tag v0.7.0 --locked ruxt-web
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
ruxt = { package = "ruxt-web", git = "https://github.com/hacimertgokhan/ruxt", tag = "v0.7.0" }
```

The CLI servers listen on loopback. Review the [request policy](docs/security.md) before deployment. The embedded engine runs trusted project code. It supports server JSX and compatible JavaScript libraries. React hydration, Node built-ins and native npm extensions are outside this preview.

## Verify

```sh
cargo fmt --check
cargo clippy --locked --all-targets --all-features -- -D warnings
cargo test --locked --all-features
cargo bench --locked --bench runtime
```

## License

Copyright 2026 Hacı Mert Gökhan. [Apache-2.0](LICENSE).

See the [release policy](docs/releases.md) and [website source](website/README.md).
