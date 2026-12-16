//! Local release control. A deployment never requires an HTTP management route.
use anyhow::{Context, Result, bail, ensure};
use axum::Router;
use ruxt::{
    Runtime,
    devkit::{self, BlueGreen},
};
use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
    time::Duration,
};

#[derive(Debug, Clone, PartialEq, Eq, serde::Serialize, serde::Deserialize)]
struct Selection {
    current: String,
    previous: Option<String>,
}

pub const SOURCES: [&str; 7] = [
    "app",
    "public",
    "server",
    "pages",
    "layout.html",
    "ruxt.config.json",
    ".ruxt-packages.json",
];
const POINTER: &str = ".ruxt-active.json";

fn release(pool: &Path, name: &str) -> Result<PathBuf> {
    ensure!(
        !name.is_empty()
            && name.len() <= 96
            && !name.starts_with('.')
            && name
                .bytes()
                .all(|b| b.is_ascii_alphanumeric() || b"-_.".contains(&b)),
        "invalid release name"
    );
    let dir = pool.join(name);
    ensure!(
        dir.symlink_metadata()?.is_dir(),
        "expected a release directory"
    );
    Ok(dir)
}

async fn candidate(root: PathBuf) -> Result<(Router, Vec<String>)> {
    let runtime = tokio::task::spawn_blocking(move || Runtime::load(root)).await??;
    let paths = runtime.check_paths();
    Ok((runtime.router(), paths))
}

async fn checked(root: PathBuf) -> Result<Router> {
    let (app, paths) = candidate(root).await?;
    devkit::check(&app, &paths.iter().map(String::as_str).collect::<Vec<_>>()).await?;
    Ok(app)
}

fn selection(pool: &Path) -> Result<Selection> {
    let file = pool.join(POINTER);
    let meta = file.symlink_metadata()?;
    ensure!(
        meta.is_file() && meta.len() < 4096,
        "invalid release pointer"
    );
    Ok(serde_json::from_slice(&fs::read(file)?)?)
}

async fn select(pool: &Path, name: Option<String>) -> Result<()> {
    let lock = fs::File::options()
        .create(true)
        .append(true)
        .open(pool.join(".ruxt-switch.lock"))?;
    lock.try_lock().context("another deployment is running")?;
    let old = if pool.join(POINTER).try_exists()? {
        Some(selection(pool)?)
    } else {
        None
    };
    let current = name
        .or_else(|| old.as_ref()?.previous.clone())
        .context("no previous release")?;
    ensure!(
        old.as_ref().is_none_or(|s| s.current != current),
        "already selected. Use a new immutable release directory"
    );
    let _ = checked(release(pool, &current)?).await?;
    let state = Selection {
        current,
        previous: old.map(|s| s.current),
    };
    let mut next = tempfile::NamedTempFile::new_in(pool)?;
    next.write_all(&serde_json::to_vec(&state)?)?;
    next.as_file().sync_all()?;
    next.persist(pool.join(POINTER))?;
    println!(
        "Selected {}. Check the blue-green server log for activation.",
        state.current
    );
    Ok(())
}

async fn watch(pool: PathBuf, live: BlueGreen, mut active: Selection) {
    loop {
        tokio::time::sleep(Duration::from_millis(300)).await;
        let Ok(next) = selection(&pool) else { continue };
        if active == next {
            continue;
        }
        let update = async {
            let (app, paths) = candidate(release(&pool, &next.current)?).await?;
            let paths = paths.iter().map(String::as_str).collect::<Vec<_>>();
            devkit::check(&app, &paths).await?;
            // Never promote a superseded candidate after a slow probe.
            if selection(&pool)? == next {
                let _ = live.replace(app);
                println!("Active release {}", next.current);
                active = next.clone();
            }
            Ok::<_, anyhow::Error>(())
        }
        .await;
        if let Err(error) = update {
            eprintln!(
                "Keeping {}. Candidate {} failed: {error:#}",
                active.current, next.current
            );
            tokio::time::sleep(Duration::from_secs(5)).await;
        }
    }
}

pub async fn run(command: &str, pool: PathBuf, args: Vec<String>) -> Result<()> {
    match (command, args.as_slice()) {
        ("check", []) => {
            let _ = checked(pool).await?;
            println!("Public route checks passed");
        }
        ("promote", [name]) => select(&pool, Some(name.clone())).await?,
        ("rollback", []) => select(&pool, None).await?,
        ("blue-green", []) => {
            let active = selection(&pool).context("run ruxt promote <pool> <name> first")?;
            let live = BlueGreen::new(checked(release(&pool, &active.current)?).await?);
            let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
            println!("Active release {} on http://127.0.0.1:3000", active.current);
            tokio::spawn(watch(pool, live.clone(), active));
            axum::serve(listener, live.router()).await?;
        }
        ("build", [flag, dest]) if flag == "--server" => {
            let dest = Path::new(dest);
            ensure!(!dest.try_exists()?, "choose a new server release directory");
            let parent = dest
                .parent()
                .filter(|p| !p.as_os_str().is_empty())
                .unwrap_or(Path::new("."));
            fs::create_dir_all(parent)?;
            let stage = tempfile::Builder::new()
                .prefix(".ruxt-server-")
                .tempdir_in(parent)?;
            for name in SOURCES {
                let path = pool.join(name);
                if path.try_exists()? {
                    copy_source(&path, &stage.path().join(name))?;
                }
            }
            let _ = checked(stage.path().to_owned()).await?;
            fs::rename(stage.path(), dest)?;
            println!("Private server release written to {}", dest.display());
        }
        _ => bail!("run ruxt --help for usage"),
    }
    Ok(())
}

fn copy_source(src: &Path, dest: &Path) -> Result<()> {
    let kind = src.symlink_metadata()?.file_type();
    if kind.is_file() {
        fs::copy(src, dest)?;
    } else if kind.is_dir() {
        fs::create_dir(dest)?;
        for item in fs::read_dir(src)? {
            let item = item?;
            let name = item.file_name();
            if name.as_encoded_bytes().starts_with(b".") || name == "node_modules" {
                continue;
            }
            copy_source(&item.path(), &dest.join(name))?;
        }
    } else {
        bail!("unsupported file or symlink: {}", src.display())
    }
    Ok(())
}
