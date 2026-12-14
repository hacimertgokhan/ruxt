# Routing guide

## Project structure

Place a shared `layout.html` at the project root. Include `{{content}}` where the body belongs. Every page starts with a metadata line followed by HTML.

```html
en|Notes
<h1>Notes</h1>
```

The first line uses pipe-separated fields in this order. Unused fields can be left empty.

```text
lang|title|summary|url|alt|nav|footer
```

Ruxt inserts those fields into matching layout placeholders such as `{{title}}`. Layouts, metadata and page markup must come from trusted files. Keep credentials and private content outside published paths.

## Request-time pages

Save this as `server/pages/posts/[slug].html`.

```html
en|Post
<h1>{{params.slug}}</h1>
<p>Requested by {{query.reader}}</p>
```

With `ruxt serve example`, a request to `/posts/hello?reader=Alex` fills both slots per request. Missing values become empty strings. HTML substitutions escape text once. Use them in text nodes only. They do not validate URLs, JavaScript, CSS or arbitrary HTML.

Use `[name]` for one segment and a final `[...path]` for a catch-all. A literal route takes priority over a parameter. Static files resolve first. Duplicate patterns fail during loading. Put a single homepage in either `pages/index.html` or `server/pages/index.html`. Static export requires the former.

## JSON and Rust handlers

A file at `server/api/posts/[slug].json` serves GET and HEAD under `/api/posts/hello`.

```json
{"slug":"{{params.slug}}","reader":"{{query.reader}}","draft":false}
```

Only string values receive substitutions. JSON keys, booleans and numbers keep their types. For database access, authentication, custom status codes or mutations, register native handlers on the router. The [example](../examples/server.rs) adds a POST route and sets an application header in middleware.

```sh
cargo run --locked --example server
```

From another shell, run the following request.

```sh
curl -i http://127.0.0.1:3000/api/echo -H 'Content-Type: application/json' -d '{"message":"Hello"}'
```

Look for `x-app: ruxt-example` on both the response and the file routes. Add layers after registering handlers so they cover every intended route.

## Deployment

Use `ruxt build example` on a trusted project. Publish only its `dist/` directory. The compiler stages each build separately and preserves the preceding output under `.ruxt-previous-*/dist`. Clean those backups as needed.

For SSR, keep the Rust process running. The CLI listens on 127.0.0.1:3000, snapshots templates at startup and does not inject development scripts. Restart it after changing files. For a public deployment, configure TLS, request limits and access controls at the application or reverse proxy. File-backed endpoints are public to everyone who can reach the server.

Development mode rebuilds a snapshot per request and polls for output changes. Use it only for small, local projects. The preview reserves `/__ruxt` for its reload client.
