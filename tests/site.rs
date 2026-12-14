use ruxt::Site;
use std::{fs, path::Path};
fn project() -> tempfile::TempDir {
    let dir = tempfile::tempdir_in(env!("CARGO_MANIFEST_DIR")).unwrap();
    let p = dir.path();
    fs::create_dir_all(p.join("pages")).unwrap();
    fs::write(p.join("layout.html"), "<title>{{title}}</title>{{content}}").unwrap();
    fs::write(p.join("pages/index.html"), "EN|Ruxt\r\nHello").unwrap();
    dir
}

#[test]
fn nested_routes_and_layout() {
    let s = Site::load(Path::new("example")).unwrap();
    for route in ["/en", "/en/", "/en/index", "/en/index.html"] {
        let (key, body) = s.lookup(route).unwrap();
        assert_eq!(key, "en/index.html");
        assert!(
            std::str::from_utf8(body)
                .unwrap()
                .contains("<title>Your first Ruxt page</title>")
        );
    }
    assert!(s.lookup("/style.css").is_some());
}
#[test]
fn hidden_files_and_unpublished_paths_stay_private() {
    let dir = project();
    let p = dir.path();
    fs::create_dir(p.join("public")).unwrap();
    fs::write(p.join("public/.env"), "secret").unwrap();
    #[cfg(unix)]
    std::os::unix::fs::symlink(p.join("layout.html"), p.join("public/link")).unwrap();
    let site = Site::load(p).unwrap();
    for url in [
        "/.env",
        "/link",
        "/layout.html",
        "/../layout.html",
        "/%2e%2e/layout.html",
        "/pages/index.html",
    ] {
        assert!(site.lookup(url).is_none())
    }
}
#[test]
fn rejects_duplicate_routes_before_replacing_previous_build() {
    let dir = project();
    let p = dir.path();
    Site::load(p).unwrap().write(p).unwrap();
    fs::create_dir_all(p.join("pages/about")).unwrap();
    for page in ["about", "about/index"] {
        fs::write(p.join(format!("pages/{page}.html")), "tr|About\nPage").unwrap();
    }
    assert!(Site::load(p).is_err());
    assert_eq!(
        fs::read_to_string(p.join("dist/index.html")).unwrap(),
        "<title>Ruxt</title>Hello"
    );
}
#[test]
fn rebuild_omits_stale_output_and_preserves_backup() {
    let dir = project();
    let p = dir.path();
    let site = Site::load(p).unwrap();
    site.write(p).unwrap();
    fs::write(p.join("dist/old"), "old").unwrap();
    site.write(p).unwrap();
    assert!(!p.join("dist/old").exists());
    assert!(
        fs::read_dir(p)
            .unwrap()
            .any(|e| e.unwrap().path().join("dist/old").exists())
    );
}

#[test]
fn revision_tracks_output_bytes_instead_of_timestamps() {
    let dir = project();
    let p = dir.path();
    let rev = || Site::load(p).unwrap().revision();
    let initial = rev();
    fs::write(p.join("pages/index.html"), "EN|Ruxt\r\nHello").unwrap();
    fs::write(p.join("pages/.draft.html"), "ignore").unwrap();
    assert_eq!(rev(), initial);
    fs::create_dir(p.join("public")).unwrap();
    let css = p.join("public/app.css");
    fs::write(&css, "a{}").unwrap();
    let added = rev();
    assert_ne!(added, initial);
    fs::write(&css, "b{}").unwrap();
    let changed = rev();
    assert_ne!(changed, added);
    fs::remove_file(&css).unwrap();
    assert_eq!(rev(), initial);
    fs::write(p.join("pages/index.html"), "en|Ruxt\nWelcome").unwrap();
    assert_ne!(rev(), initial);
}
