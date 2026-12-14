use ruxt::Site;
use std::fs;
#[test]
fn snapshot_only_reads_the_last_build() {
    let tmp = tempfile::tempdir().unwrap();
    let root = tmp.path();
    assert!(Site::snapshot(root).is_err());
    fs::create_dir(root.join("dist")).unwrap();
    fs::write(root.join("dist/index.html"), b"first").unwrap();
    fs::write(root.join("dist/style.css"), b"css").unwrap();
    fs::write(root.join("dist/.env"), b"private").unwrap();
    fs::write(root.join("outside"), b"private").unwrap();
    let site = Site::snapshot(root).unwrap();
    fs::write(root.join("dist/index.html"), b"second").unwrap();
    assert_eq!(site.lookup("/").unwrap().1, b"first");
    assert_eq!(site.totals(), (1, 1, 8));
    assert!(site.lookup("/.env").is_none());
    assert!(site.lookup("/../outside").is_none());
}
