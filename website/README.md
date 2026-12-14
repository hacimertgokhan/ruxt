# Ruxt website

The English and Turkish pages are Ruxt TSX routes. Use the current checkout from the repository root.

```sh
cargo run --locked -- dev website
cargo bench --locked --bench runtime
python3 website/build.py
```

Use Python 3.11 or newer for the release check. The build runs Ruxt, verifies local links, adds canonical URLs and language alternatives, and adds the browser interactions. Publish only website/dist. The default canonical host is ruxt.tech. During migration set RUXT_SITE_ORIGIN=https://ruxt.hacimertgokhan.com.

Edit app/content.ts for the guide and app/views.tsx for components. Add each new page to ruxt.config.json. Keep the [release policy](../docs/releases.md) and [benchmark methodology](../docs/benchmarks.md) in sync with the site.

## Release gates

Run `cargo run --locked -- preview website` after building. In a second terminal use `python3 website/check.py http://127.0.0.1:4173`. Verify keyboard search, the install command and the deployment checklist. The release build adds the browser script for these progressive enhancements. The development renderer shows the underlying server components.

Deploy the verified directory with an expected live revision and keep the old revision for rollback. The production adapter also preserves legacy HTML aliases and the source archive. Run `python3 website/check.py https://ruxt.tech` after promotion. Reactivate the previous release if production differs.
