# Routing and rendering

## Route map

Use `ruxt routes starter` to inspect the bundled example. Files under `app/` can use .ts, .tsx, .js or .jsx. Module imports use exact relative paths with extensions.

| File | Effect |
| --- | --- |
| `app/page.tsx` | Homepage |
| `app/layout.jsx` | Shared wrapper receiving children |
| `app/(news)/posts/[slug]/page.tsx` | A page at /posts/hello |
| `app/docs/[...path]/page.tsx` | Catch-all for one or more segments |
| `app/api/posts/[slug]/route.ts` | Named HTTP method handlers returning JSON |
| `app/api/middleware.js` | Request hook scoped to app modules in the API subtree |
| `app/components/heading.tsx` | Importable component without a public route |
| `public/style.css` | Automatically linked stylesheet |

Groups in parentheses do not contribute a URL segment. Exact matches win over parameters. Duplicate patterns, repeated parameter names and conflicting module basenames fail at load time. Static assets take precedence. Use distinct asset paths. Only the `public/` directory is copied as assets. Keep server code and credentials out of it.

## Page lifecycle

Ruxt compiles trusted modules into memory. Each script request creates a QuickJS runtime and receives an object with `params`, `query`, `method`, `path` and parsed JSON `body`. Hooks run from the outermost directory inward. A hook may return `{ status: 403, body: { error: "Denied" } }` to stop dispatch. Returning nothing continues. Do authorization in the Rust boundary and the handler. Module initialization can precede JS hooks.

A page exports a default function. The result passes through the closest layout first and then ancestor layouts. Export `title` and `lang` constants in the page for document metadata. JSX text is escaped. In plain JS or TS use `Ruxt.h("h1", null, params.slug)`. Promise-based functions can use immediately resolvable promises. Network, timers, browser globals and Node APIs are unavailable.

API modules export functions named GET, POST, PUT, PATCH or DELETE. HEAD uses GET. Assign `request.status` to customize the response code. For JSON request bodies send Content-Type application/json. For example, with the starter running locally, try the following.

```sh
curl http://127.0.0.1:3000/api/posts/hello -H 'Content-Type: application/json' -d '{"title":"First post"}'
```

## Native Rust

Use `ruxt new blog --rust` for a standalone Cargo project. Add Rust packages through Cargo. The Rust starter builds a native process with ordinary Rust functions and Axum routing. The [mixed server](../examples/server.rs) adds a native POST route alongside the TSX starter using `Runtime::with_native`. Register native routes before applying the outer firewall. Recompile native code after edits.

## Commands and deployment

- `ruxt dev starter` rebuilds the snapshot for local previews. Restart after changing the firewall configuration. Use TypeScript's own checker for type diagnostics. Oxc strips types.
- `ruxt serve starter` snapshots modules at startup. Restart after code changes. Both commands use 127.0.0.1:3000.
- `ruxt build starter` exports only explicitly selected static app pages and public assets. Add literal URLs to `staticRoutes` in `ruxt.config.json`. Protected routes and routes with hooks cannot be exported. A homepage is required. Publish only dist. Static hosts cannot execute functions.
- Existing [template projects](legacy.md) can continue to use the compatibility compiler. Its static pages are exported automatically.

## Production checklist

1. Review the public route set with `ruxt routes journal`. Verify your lockfiles and run tests.
2. Run `ruxt build journal`. The compiler renders in memory before staging files. A successful replacement retains the previous dist directory in a separate backup.
3. Use `ruxt preview journal` to serve the exported files on 127.0.0.1:4173. Check links, assets, language variants and unknown URLs. Restart preview after rebuilding. It reads only the static snapshot and does not execute route modules.
4. Upload only journal/dist to a new release on your host. Verify the HTTPS response against your build before retiring the previous deployment. Switch back to the previous release if checks fail.
5. For SSR and API routes run `ruxt serve journal` behind a TLS reverse proxy. Verify the replacement process on a separate instance before shifting traffic. Retain the previous process until verification passes.

## Browser rendering and streams

Export `const client = true` from a page to load the same-origin ES module at public/client.js. The opt-in is per page and works with server rendering and static exports. The browser module owns DOM updates. There is no automatic hydration. A missing module causes rendering to fail.

Run `cargo run --example live` for a working server-rendered dashboard. To create a standalone project use `ruxt new monitor --live --git` then run `cargo run` from monitor. Native Rust routes require the compiled application. The generic JS server and static export do not run native code.

Publish serializable values to a shared `ruxt::EventHub`. A GET handler can return `hub.subscribe()` after authorization. Attach the route with `Runtime::with_native`. The client handles standard EventSource message events. See [stream policy](security.md) for limits.
