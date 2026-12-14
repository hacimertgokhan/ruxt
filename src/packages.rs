//! Explicit, offline package bundling for Ruxt's in-memory module loader.
//! The request runtime never invokes the package manager or esbuild.
use anyhow::{Context, Result, ensure};
use serde_json::Value;
use std::{
    collections::{BTreeMap, BTreeSet},
    env, fs,
    path::{Path, PathBuf},
    process::{Command, Stdio},
};

const MAX_MANIFEST: u64 = 64 * 1024;
const MAX_BUNDLE: u64 = 8 * 1024 * 1024;
const MAX_TOTAL: usize = 32 * 1024 * 1024;

// Subpaths and node: imports cannot match this grammar. Reject bare Node
// builtins too, even if a package with the same name happens to be installed.
const NODE_BUILTINS: &str = "assert async_hooks buffer child_process cluster console constants crypto dgram diagnostics_channel dns domain events fs http http2 https inspector module net os path perf_hooks process punycode querystring readline repl sea sqlite stream string_decoder sys test timers tls trace_events tty url util v8 vm wasi worker_threads zlib";

/// Accept a bare npm package name or a scoped name, never a path or specifier.
pub fn valid_name(name: &str) -> bool {
    fn part(s: &str) -> bool {
        s.as_bytes().first().is_some_and(u8::is_ascii_alphanumeric)
            && s.bytes()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b"-_.".contains(&b))
            && !s.ends_with('.')
            && !s.contains("..")
    }
    if name.len() > 214 {
        return false;
    }
    match name.strip_prefix('@') {
        Some(scoped) => scoped
            .split_once('/')
            .is_some_and(|(a, b)| part(a) && part(b)),
        None => part(name) && !NODE_BUILTINS.split_ascii_whitespace().any(|n| n == name),
    }
}

fn checked_file(path: &Path, max: u64) -> Result<Vec<u8>> {
    let metadata = path.symlink_metadata()?;
    ensure!(
        metadata.is_file() && metadata.len() <= max,
        "expected a regular file within the size limit"
    );
    Ok(fs::read(path)?)
}

fn local(path: &Path, base: &Path) -> Result<PathBuf> {
    let p = path.canonicalize().context("missing local package file")?;
    ensure!(
        p.starts_with(base),
        "package resolution left its allowed directory"
    );
    Ok(p)
}

// esbuild may follow symlinks, resolve ancestors, or use a local file in
// preference to a bare package. Verify its graph before publishing any code.
fn check_graph(root: &Path, modules: &Path, package: &Path, meta: &Value) -> Result<()> {
    let inputs = meta["inputs"]
        .as_object()
        .context("missing esbuild inputs")?;
    for name in inputs.keys() {
        let path = local(&root.join(name), modules)?;
        ensure!(
            path.is_file()
                && matches!(
                    path.extension().and_then(|s| s.to_str()),
                    Some("js" | "cjs" | "mjs" | "jsx" | "ts" | "mts" | "cts" | "tsx" | "json")
                ),
            "unsupported package input"
        );
    }
    let outputs = meta["outputs"]
        .as_object()
        .context("missing esbuild outputs")?;
    ensure!(
        outputs.len() == 1,
        "package must emit one JavaScript module"
    );
    let output = outputs.values().next().unwrap();
    ensure!(
        output["imports"].as_array().is_some_and(Vec::is_empty),
        "package has unresolved imports"
    );
    let entry = output["entryPoint"]
        .as_str()
        .context("missing esbuild entry")?;
    local(&root.join(entry), package)?;
    Ok(())
}

fn build_one(root: &Path, modules: &Path, bin: &Path, name: &str) -> Result<String> {
    let package = local(&modules.join(name), modules)?;
    ensure!(
        package.is_dir()
            && package != modules
            && package.join("package.json").symlink_metadata()?.is_file(),
        "expected a locally installed package"
    );
    let stage = tempfile::Builder::new()
        .prefix(".ruxt-esbuild-")
        .tempdir_in(root)?;
    let output = stage.path().join("module.js");
    let metadata = stage.path().join("meta.json");
    // Keep the package manager's shim working without forwarding tokens,
    // NODE_OPTIONS, npm configuration, or other ambient environment values.
    let status = Command::new(bin)
        .current_dir(root)
        .env_clear()
        .env("PATH", env::var_os("PATH").unwrap_or_default())
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .args([
            name,
            "--bundle",
            "--platform=neutral",
            "--format=esm",
            "--conditions=import",
            "--main-fields=module,main",
            "--target=es2020",
            "--tsconfig-raw={}",
            "--minify-whitespace",
            "--minify-identifiers",
            "--legal-comments=inline",
            "--log-level=silent",
        ])
        .arg(format!("--outfile={}", output.display()))
        .arg(format!("--metafile={}", metadata.display()))
        .status()
        .context("could not start local esbuild")?;
    ensure!(
        status.success(),
        "esbuild failed; check the installation and ensure dependencies work without Node builtins"
    );
    let meta = serde_json::from_slice(&checked_file(&metadata, MAX_BUNDLE)?)?;
    check_graph(root, modules, &package, &meta)?;
    Ok(String::from_utf8(checked_file(&output, MAX_BUNDLE)?)?)
}

/// Compile the explicit allowlist in `ruxt.packages.json`. Replace the previous
/// snapshot atomically only after all entries have succeeded.
pub fn bundle(root: &Path) -> Result<()> {
    let root = root.canonicalize()?;
    let input = checked_file(&root.join("ruxt.packages.json"), MAX_MANIFEST)
        .context("expected ruxt.packages.json in the project root")?;
    let requested: Vec<String> = serde_json::from_slice(&input)
        .context("ruxt.packages.json must be an array of package names")?;
    let mut names = BTreeSet::new();
    for name in requested {
        ensure!(valid_name(&name), "invalid package name or Node builtin");
        ensure!(names.insert(name), "duplicate package name");
    }
    let mut bundles = BTreeMap::<String, String>::new();
    if !names.is_empty() {
        let modules = root.join("node_modules");
        ensure!(
            modules
                .symlink_metadata()
                .context("install dependencies locally before bundling")?
                .is_dir(),
            "node_modules must be a real directory"
        );
        let bin = local(&modules.join(".bin/esbuild"), &modules)
            .context("install esbuild in the project")?;
        ensure!(bin.is_file(), "expected the local esbuild executable");
        let mut size = 0;
        for name in names {
            let src = build_one(&root, &modules, &bin, &name)
                .with_context(|| format!("failed to bundle {name}"))?;
            size += src.len();
            ensure!(size <= MAX_TOTAL, "package sources exceed 32 MiB");
            bundles.insert(name, src);
        }
    }
    let destination = root.join(".ruxt-packages.json");
    ensure!(
        !destination.is_symlink(),
        "package snapshot must not be a symlink"
    );
    let mut file = tempfile::NamedTempFile::new_in(&root)?;
    serde_json::to_writer(file.as_file_mut(), &bundles)?;
    file.as_file().sync_all()?;
    file.persist(destination)?;
    Ok(())
}
