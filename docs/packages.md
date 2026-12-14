# JavaScript packages in Ruxt

Ruxt can use pure JavaScript packages in server-rendered JS, JSX, TS and TSX routes. Run the bundler explicitly after installing dependencies. The request runtime loads a local module snapshot and does not need a package manager.

## Add a dependency

In your project directory, create a `package.json` or add these entries to your existing manifest.

```json
{
  "name": "ruxt-demo",
  "private": true,
  "dependencies": {
    "clsx": "2.1.1"
  },
  "devDependencies": {
    "esbuild": "0.28.2"
  }
}
```

Install using one package manager and keep its lockfile.

```sh
npm install --ignore-scripts
# or
bun install --ignore-scripts
# or
pnpm install --ignore-scripts
```

Create `ruxt.packages.json` beside `package.json`. List each package you import directly. Version numbers belong in the package manager manifest.

```json
["clsx"]
```

Create `app/page.tsx`.

```tsx
import cx, { clsx } from "clsx";

export default function Page() {
  const active: boolean = true;
  return <p className={cx("post", { active })}>{clsx("Hello", "Ruxt")}</p>;
}
```

From the project directory, run the following commands.

```sh
ruxt bundle .
ruxt dev .
```

Open [the local preview](http://127.0.0.1:3000/). When running from the framework source, use `cargo run --locked -- bundle path/to/project` and `cargo run --locked -- dev path/to/project`.

## Build and deploy

The bundler runs the project's `node_modules/.bin/esbuild` executable once for each allowed name. It checks the resolved files and writes a sorted JSON map of package names to standalone ESM source in `.ruxt-packages.json`. A failed build leaves the previous snapshot intact. An explicit empty array resets it.

Rebuild the snapshot after changing dependencies or the allowlist. For server deployment, copy the snapshot alongside `app/` and restart the service. Keep the snapshot outside `public/`. Static exports contain rendered pages and need no package snapshot at runtime.

## Compatibility and trust

- Bare names such as `clsx` and scoped names such as `@sindresorhus/is` are supported. The allowlist excludes package subpaths, filesystem paths, URLs, option flags and Node builtins.
- ESM packages keep their named and default exports. CommonJS packages generally expose a default export. Each entry is bundled independently, so different entries can contain separate copies of a shared dependency.
- Use packages that run in QuickJS without Node APIs, DOM globals, native extensions or runtime module discovery. CSS assets and unresolved imports cannot be bundled. Packages must resolve inside the project's own `node_modules`. Workspace links outside that tree are rejected.
- The manifest limit is 64 KiB. Each source bundle and its build metadata must individually fit within 8 MiB. Combined source size is capped at 32 MiB. Request-time memory and execution limits still apply.
- Only bundle trusted projects and reviewed dependencies. A project-local esbuild executable runs with your account permissions. The manifest controls direct imports and does not sandbox transitive dependency code. Review and pin your dependencies, and keep credentials out of source files.

## Reproduce the package-manager integration test

Create three isolated scratch projects named `npm`, `bun` and `pnpm` under the same temporary directory. Use the manifest above in each, adding `"@sindresorhus/is": "4.6.0"` to dependencies. Put `["clsx","@sindresorhus/is"]` in each project's `ruxt.packages.json`. Install in each directory with its matching manager using the commands above. From the framework repository, run the test with the parent directory as the fixture root.

```sh
RUXT_PACKAGE_FIXTURES=/path/to/fixtures cargo test --locked --test packages -- --include-ignored
```

The test creates snapshots in those scratch directories, compares their bytes, and renders TSX using copies in clean projects without installed dependencies.
