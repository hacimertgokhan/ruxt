#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
version=$(node -p 'require("./installer/package.json").version')
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp installer/package.json installer/ruxt.cjs LICENSE "$stage/"
mkdir -p target
if [ -n "${RUXT_MAC_BINARY:-}" ]; then
  test "$(uname -sm)" = 'Darwin arm64'
  test "$("$RUXT_MAC_BINARY" --version)" = "ruxt $version"
  mkdir "$stage/native"
  install -m 755 "$RUXT_MAC_BINARY" "$stage/native/darwin-arm64"
fi
dest="$PWD/target"
(cd "$stage" && npm pack --ignore-scripts --silent --pack-destination "$dest")
mv "$dest/ruxt-tech-cli-$version.tgz" "$dest/cli-$version.tgz"
