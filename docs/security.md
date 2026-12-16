# HTTP request policy

The built-in firewall is application-level Rust middleware. It runs before the protected router and its JavaScript handlers. Keep TLS, edge rate limits, operating system firewall rules and application authorization in place.

```json
{
  "deny": ["/internal"],
  "protected": ["/api/private"],
  "staticRoutes": ["/"]
}
```

Place this file at `ruxt.config.json` in the project root. Rules use whole path segments and cover descendants. Denied paths take priority. Protected paths require a bearer token matching the process environment variable `RUXT_ACCESS_TOKEN`. Use a high-entropy random value with at least 32 ASCII characters. If the secret is absent or invalid, access stays closed. Restart after configuration changes. A shared service token is unsuitable for user accounts or object-level permissions.

The boundary limits headers, request path length, concurrent admissions and JSON body size (1 MiB, 10 seconds to read). It rejects ambiguous paths and untrusted internal control headers. JS handlers receive selected data only. Cookies and credentials are not part of the JS request object.

Use `Runtime::with_native` for additional routes. For a separate Axum application, call `Firewall::load(root)?.wrap(router)` last. Routes added outside this boundary and direct Rust calls to resolve or dispatch do not receive HTTP checks. The native starter uses the default policy until a file is explicitly loaded.

Only run trusted projects and dependency bundles. QuickJS uses a fresh runtime per request, a 32 MiB engine allocation limit and a cooperative interrupt budget of 500 ms. This does not provide process isolation. Host allocations and native work are outside the engine budget. Do not expose the development server or run untrusted projects in this process. Authorize sensitive operations independently in native handlers.

CI checks the Cargo lockfile against RustSec on pushes, pull requests and a weekly schedule. Audit project dependencies and their lockfiles separately. See [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

## Browser and event boundary

The HTTP firewall supplies a default same-origin Content Security Policy for HTML if the application has not set its own. It blocks inline scripts, inline styles, objects, foreign connections and framing. Move inline assets to public files before upgrading. Static hosts must set their own headers. Only publish trusted assets from the application origin.

The live example broadcasts public process uptime. A hub has one shared audience. Authorize before subscribing and partition by tenant or viewer. Native EventSource cannot attach a custom bearer header. Use an authenticated same-origin session or a streaming fetch client for private feeds. Never put credentials in event URLs.

Each hub retains up to 64 JSON messages at 16 KiB each and permits 128 active subscriptions. Slow consumers disconnect if they lag behind the buffer. Connections receive keepalives every 15 seconds. Reconnecting subscribers receive only future messages. Do not rely on this API for durable delivery. Set proxy connection limits, timeouts and session revocation policy independently.

## 0.6 request validation

The shared HTTP layer checks the entire JSON document before native or script dispatch. It rejects duplicate object keys, trailing input, nesting beyond 64 levels and more than 32,768 values with HTTP 400. Send uncompressed JSON without Content-Encoding. Encoded requests return 415. Policy rejections also receive no-store, nosniff, frame and referrer defaults. Generated index and index.html aliases are checked during static export.

Request bodies enter QuickJS through JSON parsing. Ruxt has no React Server Functions protocol. Only supported HTTP methods reach script exports. Source text stays in a shared, immutable project snapshot. Each request evaluates its imports in a fresh VM. Eight blocking render slots are available per runtime. The HTTP admission limit remains 32 per firewall. Budget the aggregate for multi-tenant services.

Run `cargo audit --deny warnings` against the current lockfile and check the advisory date. A clean report covers known RustSec entries at scan time. Monitor upstream QuickJS, Oxc, Tauri, WebView and OS advisories and audit application dependencies independently. Never run an untrusted project, installer or native build hook.
