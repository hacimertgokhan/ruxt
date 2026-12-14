# Ruxt website

The English and Turkish pages are Ruxt TSX routes. Use the current checkout from the repository root.

```sh
cargo run --locked -- dev website
cargo bench --locked --bench runtime
python3 website/build.py
```

Use Python 3.11 or newer for the release check. The build runs Ruxt, verifies local links, adds canonical URLs and language alternatives, and preserves legacy HTML paths. Publish only website/dist. The default canonical host is ruxt.tech. During migration set RUXT_SITE_ORIGIN=https://ruxt.hacimertgokhan.com.

Edit app/content.ts for the guide and app/views.tsx for components. Add each new page to ruxt.config.json. Keep the [release policy](../docs/releases.md) and [benchmark methodology](../docs/benchmarks.md) in sync with the site.
