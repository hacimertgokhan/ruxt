use ruxt::{
    Runtime,
    packages::{bundle, valid_name},
};
use std::{collections::BTreeMap, env, fs, path::PathBuf};

#[test]
fn conservative_bare_names_only() {
    for good in [
        "clsx",
        "@scope/pkg",
        "my-lib",
        "alpha.beta",
        "date_fns",
        "@team/a2",
    ] {
        assert!(valid_name(good), "{good}");
    }
    for bad in [
        "",
        "../other",
        "/tmp/pkg",
        "a/b",
        "@a/../b",
        "@/a",
        "@test/",
        "--help",
        "a;date",
        "a@1",
        "a\\b",
        "node:fs",
        "http",
        "os",
        "worker_threads",
        "child_process",
        "fs",
        "assert/strict",
        "data:text/javascript,1",
        "hi\nworld",
        "UPPER",
    ] {
        assert!(!valid_name(bad), "{bad}");
    }
    assert!(!valid_name(&"x".repeat(215)));
}

#[test]
fn empty_list_is_explicit_and_failed_rebuild_preserves_previous_snapshot() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let file = root.join("ruxt.packages.json");
    let out = root.join(".ruxt-packages.json");
    fs::write(&file, "[]").unwrap();
    bundle(root).unwrap();
    assert_eq!(fs::read_to_string(&out).unwrap(), "{}");
    for bad in [
        r#"["bad","bad"]"#,
        r#"["node:fs"]"#,
        r#"{"a":1}"#,
        r#"["missing"]"#,
    ] {
        fs::write(&file, bad).unwrap();
        assert!(bundle(root).is_err());
        assert_eq!(fs::read_to_string(&out).unwrap(), "{}");
    }
}

#[cfg(unix)]
#[test]
fn symlinks_cannot_redirect_manifest_output_or_bin() {
    use std::os::unix::fs::symlink;
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    let file = root.join("ruxt.packages.json");
    let target = root.join("private");
    fs::write(&target, "[]").unwrap();
    symlink(&target, &file).unwrap();
    assert!(bundle(root).is_err());
    fs::remove_file(&file).unwrap();
    fs::write(&file, "[]").unwrap();
    symlink(&target, root.join(".ruxt-packages.json")).unwrap();
    assert!(bundle(root).is_err());
    assert_eq!(fs::read_to_string(&target).unwrap(), "[]");
    fs::write(&file, r#"["demo"]"#).unwrap();
    fs::create_dir_all(root.join("node_modules/.bin")).unwrap();
    symlink(&target, root.join("node_modules/.bin/esbuild")).unwrap();
    let err = format!("{:#}", bundle(root).unwrap_err());
    assert!(err.contains("allowed directory"));
}

#[test]
fn import_from_prebuilt_snapshot_needs_no_installer() {
    let dir = tempfile::tempdir().unwrap();
    let root = dir.path();
    fs::create_dir(root.join("app")).unwrap();
    fs::write(
        root.join(".ruxt-packages.json"),
        r#"{"@unit/helper":"export default 'hello'; export const suffix = 'world';"}"#,
    )
    .unwrap();
    fs::write(root.join("app/page.tsx"),r#"import word, {suffix} from "@unit/helper"; export default function Page(){return <p>{word} {suffix}</p>}"#).unwrap();
    let app = Runtime::load(root).unwrap();
    let page = app.resolve(&"/".parse().unwrap()).unwrap().unwrap().1;
    assert!(
        String::from_utf8(page)
            .unwrap()
            .contains("<p>hello world</p>")
    );
}

// Each manager's directory must be an isolated fixture with its own local
// install. See docs/packages.md. The test never installs packages.
#[test]
#[ignore = "requires RUXT_PACKAGE_FIXTURES with npm, bun and pnpm installations"]
fn three_package_managers_render_the_same_tsx_page() -> anyhow::Result<()> {
    let base =
        PathBuf::from(env::var_os("RUXT_PACKAGE_FIXTURES").expect("set RUXT_PACKAGE_FIXTURES"));
    let mut snapshots = Vec::new();
    for manager in ["npm", "bun", "pnpm"] {
        let root = base.join(manager);
        bundle(&root)?;
        let snapshot = fs::read(root.join(".ruxt-packages.json"))?;
        let map: BTreeMap<String, String> = serde_json::from_slice(&snapshot)?;
        assert_eq!(map.len(), 2);
        assert!(!map["clsx"].is_empty());
        assert!(!map["@sindresorhus/is"].is_empty());
        let dir = tempfile::tempdir()?;
        let dest = dir.path();
        fs::write(dest.join(".ruxt-packages.json"), &snapshot)?;
        fs::create_dir(dest.join("app"))?;
        fs::write(
            dest.join("app/page.tsx"),
            r#"
import cx, {clsx} from "clsx";
import is from "@sindresorhus/is";
export default function Page(){
  const name:string = cx("hello", {world:is.string("text")});
  return <p className={name}>{clsx("from", "Ruxt")}</p>
}"#,
        )?;
        let app = Runtime::load(dest)?;
        let page = app.resolve(&"/".parse().unwrap())?.unwrap().1;
        let text = String::from_utf8(page)?;
        assert!(
            text.contains(r#"<p class="hello world">from Ruxt</p>"#),
            "{manager}: {text}"
        );
        println!("{manager}: bundled and rendered with no node_modules at runtime");
        snapshots.push(snapshot);
    }
    assert!(snapshots.windows(2).all(|pair| pair[0] == pair[1]));
    Ok(())
}
