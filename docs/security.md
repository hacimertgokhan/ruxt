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
