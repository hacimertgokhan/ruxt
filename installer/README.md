# CLI archive

Choose one command. This is a versioned archive served by GitHub Releases, not a registry package. The launcher has no install hook and uses Node 18 or later.

```sh
npm i -g https://github.com/hacimertgokhan/ruxt/releases/download/v0.7.0/cli-0.7.0.tgz
bun add -g https://github.com/hacimertgokhan/ruxt/releases/download/v0.7.0/cli-0.7.0.tgz
pnpm add -g https://github.com/hacimertgokhan/ruxt/releases/download/v0.7.0/cli-0.7.0.tgz
```

The official archive includes the Apple silicon executable built from v0.7.0. Other platforms build on first use with Cargo into ~/.ruxt/cli/0.7.0. Install stable Rust, Git and a C compiler for that path. Native Rust and Live projects require Cargo on every platform. If the global binary directory is unavailable, install locally with npm and use npx ruxt.

Verify the hosted file before installing from a local path.

```sh
curl -fLO https://github.com/hacimertgokhan/ruxt/releases/download/v0.7.0/cli-0.7.0.tgz
curl -fLO https://github.com/hacimertgokhan/ruxt/releases/download/v0.7.0/SHA256SUMS
shasum -a 256 -c SHA256SUMS
```

To build the archive from this repository, use sh installer/build.sh for a source launcher. Set RUXT_MAC_BINARY to the absolute path of a verified CLI build on macOS arm64 to include that binary. Publish the archive separately from the website export and retain versioned URLs.
