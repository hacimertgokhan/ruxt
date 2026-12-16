# Desktop and mobile apps

Ruxt 0.6 adds an experimental Tauri 2 workflow. Use the same TSX, CSS and browser JavaScript for the web and a local system WebView. Install the [platform prerequisites](https://v2.tauri.app/start/prerequisites/) first. Android needs the SDK, NDK and JDK. iOS needs macOS and Xcode. Mobile initialization can install additional tooling and Rust targets.

```sh
cargo install tauri-cli --version '^2' --locked
ruxt new notes --app
ruxt dev notes
# Stop the browser server before moving to the next step.
ruxt app init notes com.example.notes
ruxt app desktop dev notes
ruxt app desktop build notes
```

Replace the identifier with one you own before initialization. Use lowercase letters and digits, starting each segment with a letter. The final segment sets the initial title and product name. The starter saves one draft in localStorage. Clearing app data removes it. Keep sensitive data out of this demo.

## Mobile targets

Initialize each platform once. Choose a device or simulator when prompted.

```sh
ruxt app android init notes
ruxt app android dev notes
ruxt app android build notes -- --debug --apk

ruxt app ios init notes
ruxt app ios dev notes
ruxt app ios build notes
```

Use `--` before [Tauri CLI options](https://v2.tauri.app/reference/cli/). By default Ruxt invokes `cargo tauri`. To use a standalone Tauri CLI 2 executable, set RUXT_TAURI_CLI to its absolute path. Keep that path stable when generating native platform projects.

## Existing projects

Run `ruxt app init <project> <identifier>` on a project that passes `ruxt build`. Ruxt refuses to replace an existing src-tauri directory. Commit the generated native project and its Cargo.lock. Inspect the icons, identifier, version, capabilities and [signing settings](https://v2.tauri.app/distribute/) before distribution. Audit the generated host separately with `cargo audit --file src-tauri/Cargo.lock` from the app root.

Each platform command rebuilds dist before invoking Tauri. Restart the command after editing a page, or run `ruxt build notes` to refresh the snapshot. Use `ruxt dev notes` for browser live reload. The initial host embeds only dist and grants no extra native permissions. Browser assets come from public. Keep server secrets out of public and rendered pages.

The app works offline with static routes only. Dynamic SSR, middleware, event streams and API handlers remain on the server. To connect an app, deploy the API independently and allow the intended HTTPS endpoint in the host's connect-src and server origin policy. Apply authorization on the server. Review native commands, plugins and build hooks before running a third-party project.
