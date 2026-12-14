# Release policy

Ruxt follows [Semantic Versioning 2.0.0](https://semver.org/). Cargo.toml is the version source. The public API includes documented Rust exports, CLI flags, route conventions, configuration keys and request and response contracts.

During initial development (0.y.z), pin the exact version. Ruxt reserves patches for compatible fixes. New features and incompatible changes advance the minor version. Call out breaking changes and migration steps in the release notes.

From 1.0.0 onward, increment the major version for incompatible public API changes, the minor version for compatible functionality or deprecations, and the patch version for compatible fixes. Reset lower components to zero. Prereleases use identifiers such as 1.0.0-rc.1.

Before publishing, update Cargo.toml, Cargo.lock, scaffold references, examples and the website together. Run tests, package checks, the runtime benchmark and the site build. CI checks the version against the Git tag (v followed by the Cargo version). Never replace a released artifact. Website and editorial changes alone do not require a framework release.
