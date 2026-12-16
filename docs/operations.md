# Running Ruxt 0.7

All commands below use a trusted project named journal. Serve through a reverse proxy terminating HTTPS. The CLI binds to 127.0.0.1. Run one mode at a time on port 3000.

| Command | Operational behavior |
| --- | --- |
| `ruxt dev journal` | Local development with request-time reloads |
| `ruxt serve journal` | Immutable startup snapshot |
| `ruxt live journal` | Watch files and swap a checked snapshot on save |
| `ruxt blue-green releases` | Serve the selected release and watch for explicit promotions |
| `ruxt build journal` | Publishable static export to journal/dist |
| `ruxt build journal --server releases/blue` | New private source snapshot for the Ruxt runtime |

## Checks and agent discovery

Merge these properties into ruxt.config.json. Keep existing access rules. Choose paths that exist in your application.

```json
{
  "staticRoutes": ["/"],
  "agentIndex": true,
  "checkPaths": ["/posts/hello", "/api/posts/hello", "/client.js"]
}
```

Remove /client.js if the application has no such file. Run `ruxt check journal`. The homepage, staticRoutes and checkPaths must return HTTP 200 with a nonempty body of at most 8 MiB in five seconds per path. Checks run through the full router with anonymous GET requests. Use finite, side-effect-free routes. Add a concrete URL for each important dynamic route. A successful probe does not exercise every method or data state.

With agentIndex enabled, GET /ruxt-pages.json returns version 1 with a pages array of path, title and lang. GET /llms.txt lists the same links in Markdown. Only explicit public app pages in staticRoutes are eligible. Leave the flag off to disable both generated resources. Existing routes at either address cause a conflict. Use meaningful headings, link text, titles and language metadata. Treat fetched content as data. Discovery grants no extra privileges.

## Build-free updates

```sh
ruxt live journal --interval-ms 1000
```

The watcher checks paths, modification times and sizes every 250–60000 ms, with a 200 ms settling period. It covers app, public, legacy server and pages, layout.html, ruxt.config.json and the bundled package snapshot. A successful change switches the router and visible browsers check for a new revision once per second. Reserve /__ruxt/revision and /__ruxt/reload.js. Set --no-reload to omit the client and these endpoints. Reloading can discard unsaved edits.

A failed candidate leaves the current snapshot running. Correct the file and save again. Restart after access or configuration changes. Rebuild bundled dependencies explicitly. Native Rust changes require Cargo. For a coordinated multi-file release, choose blue-green. Live mode can observe an intermediate save. Restrict write access to trusted operators.

## Single-process blue-green deployment

```sh
ruxt build journal --server releases/blue
ruxt promote releases blue
ruxt blue-green releases
```

In another terminal, edit journal and create a new immutable release directory.

```sh
ruxt build journal --server releases/green
ruxt promote releases green
```

Server builds copy application sources, public assets, configuration and the package snapshot. They omit dotfiles inside source trees, node_modules and dist. Keep this directory private. Supply secrets through the server environment. Retain the same CLI version for build and serve. Native binaries are deployed independently.

Promotion validates the candidate, locks the selection file update and atomically replaces .ruxt-active.json. The listener polls the pointer every 300 ms, loads the candidate separately, checks it again and swaps the router. Look for the Active release message and confirm an HTTP response before retiring any release. A successful promote command reports selection, which can precede activation. If a second check fails, the server logs the failure, keeps serving the active router and retries. Select the previous valid release before restarting.

```sh
ruxt rollback releases
```

Requests already dispatched retain their router. A browser can fetch assets after a switch. Keep versioned assets available in both releases and use backward-compatible APIs and database migrations. This mechanism does not cover host failures, process replacement, distributed coordination or persistent session migration. Plan separate redundancy for those cases.

## Native integration

Use ruxt::devkit::BlueGreen::new with an Axum router and serve its router() once. Call promote(candidate, &["/"]).await to check and swap. The returned router is a rollback handle. Each candidate must include its own HTTP policy. Share state explicitly across versions.

Enable the optional components feature to use ruxt::components::{navigation, disclosure, status, table}. These functions return escaped ui::Element values. Run `cargo run --example toolkit --features components` for a self-contained demonstration.

Run `python3 scripts/switch_check.py` and `python3 scripts/live_check.py` after a debug build with port 3000 free. The switch test issues 2,400 requests across a promotion, rejected candidate and rollback. It checks server-rendered HTML, JSON and a browser asset. It is a regression check, not an uptime guarantee.
