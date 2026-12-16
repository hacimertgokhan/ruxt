use std::{fs, process::Command};
fn cli() -> Command {
    Command::new(env!("CARGO_BIN_EXE_ruxt"))
}

#[test]
fn offline_starter_is_self_contained() {
    let tmp = tempfile::tempdir().unwrap();
    let root = tmp.path().join("notes");
    assert!(
        cli()
            .arg("new")
            .arg(&root)
            .arg("--app")
            .status()
            .unwrap()
            .success()
    );
    let runtime = ruxt::Runtime::load(&root).unwrap();
    runtime.export(&root).unwrap();
    let site = ruxt::Site::snapshot(&root).unwrap();
    assert_eq!(site.totals().0, 1);
    for path in ["/", "/style.css", "/client.js"] {
        assert!(site.lookup(path).is_some());
    }
    assert!(site.lookup("/app/page.tsx").is_none());
    assert!(
        !cli()
            .args(["app", "init"])
            .arg(&root)
            .arg("wrong/id")
            .output()
            .unwrap()
            .status
            .success()
    );
    assert!(!root.join("src-tauri").exists());
    fs::create_dir(root.join("src-tauri")).unwrap();
    assert!(
        !cli()
            .args(["app", "init"])
            .arg(&root)
            .arg("com.example.demo")
            .output()
            .unwrap()
            .status
            .success()
    );
}

#[cfg(unix)]
#[test]
fn host_setup_and_build_order() {
    use std::os::unix::fs::PermissionsExt;
    let tmp = tempfile::tempdir().unwrap();
    let root = tmp.path().join("notes");
    let tool = tmp.path().join("tauri");
    fs::write(
        &tool,
        r#"#!/bin/sh
set -eu
if [ "$1" = init ]; then
  mkdir -p src-tauri/capabilities
  echo '{"build":{"beforeBuildCommand":"npm run build"},"app":{}}' >src-tauri/tauri.conf.json
else
  test -s dist/index.html
  echo "$@" > invoked
fi
"#,
    )
    .unwrap();
    fs::set_permissions(&tool, fs::Permissions::from_mode(0o755)).unwrap();
    assert!(
        cli()
            .arg("new")
            .arg(&root)
            .arg("--app")
            .status()
            .unwrap()
            .success()
    );
    let app = |args: &[&str], flags: &[&str]| {
        cli()
            .env("RUXT_TAURI_CLI", &tool)
            .arg("app")
            .args(args)
            .arg(&root)
            .args(flags)
            .output()
            .unwrap()
            .status
            .success()
    };
    assert!(app(&["init"], &["org.example.notes"]));
    let config: serde_json::Value =
        serde_json::from_slice(&fs::read(root.join("src-tauri/tauri.conf.json")).unwrap()).unwrap();
    assert_eq!(config["identifier"], "org.example.notes");
    assert_eq!(
        config["build"],
        serde_json::json!({"frontendDist":"../dist"})
    );
    assert!(config["app"]["security"]["csp"].is_string());
    for (args, expected) in [
        (["desktop", "build"], "build"),
        (["android", "init"], "android init"),
        (["ios", "dev"], "ios dev"),
    ] {
        assert!(app(&args, &["--", "--verbose"]));
        assert_eq!(
            fs::read_to_string(root.join("invoked")).unwrap().trim(),
            format!("{expected} --verbose")
        );
    }
    fs::remove_file(root.join("invoked")).unwrap();
    fs::write(
        root.join("ruxt.config.json"),
        r#"{"staticRoutes":["/"],"protected":["/"]}"#,
    )
    .unwrap();
    assert!(!app(&["desktop", "build"], &[]));
    assert!(!root.join("invoked").exists());
}
