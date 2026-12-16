//! Watch trusted project files. Keep the last ready snapshot on a failed edit.
use anyhow::{Result, bail, ensure};
use ruxt::{
    Runtime,
    devkit::{self, BlueGreen},
};
use std::{
    fs,
    hash::{DefaultHasher, Hash, Hasher},
    path::{Path, PathBuf},
    time::Duration,
};

fn stamp(path: &Path, hash: &mut DefaultHasher) -> Result<()> {
    let meta = path.symlink_metadata()?;
    path.hash(hash);
    if meta.is_dir() {
        let mut entries = fs::read_dir(path)?.collect::<std::io::Result<Vec<_>>>()?;
        entries.sort_by_key(|e| e.file_name());
        for item in entries {
            let name = item.file_name();
            if name.as_encoded_bytes().starts_with(b".") || name == "node_modules" {
                continue;
            }
            stamp(&item.path(), hash)?;
        }
    } else {
        meta.len().hash(hash);
        meta.modified()?.hash(hash);
    }
    Ok(())
}

async fn scan(root: &Path) -> Result<u64> {
    let root = root.to_owned();
    tokio::task::spawn_blocking(move || {
        let mut hash = DefaultHasher::new();
        for name in super::releases::SOURCES {
            let file = root.join(name);
            if file.try_exists()? {
                stamp(&file, &mut hash)?;
            }
        }
        Ok(hash.finish())
    })
    .await?
}

async fn load(root: &Path, version: u64, reload: bool) -> Result<(axum::Router, ruxt::Firewall)> {
    let dir = root.to_owned();
    let runtime = tokio::task::spawn_blocking(move || Runtime::load(dir)).await??;
    let policy = runtime.firewall().clone();
    let paths = runtime.check_paths();
    let router = if reload {
        runtime.live_router(version)?
    } else {
        runtime.router()
    };
    let checks = paths.iter().map(String::as_str).collect::<Vec<_>>();
    devkit::check(&router, &checks).await?;
    ensure!(
        scan(root).await? == version,
        "files changed during validation"
    );
    Ok((router, policy))
}

pub async fn run(root: PathBuf, args: Vec<String>) -> Result<()> {
    let mut reload = true;
    let mut interval = 1000;
    let mut args = args.into_iter();
    while let Some(flag) = args.next() {
        match flag.as_str() {
            "--no-reload" => reload = false,
            "--interval-ms" => interval = args.next().unwrap_or_default().parse::<u64>()?,
            _ => bail!("ruxt live <project> [--no-reload] [--interval-ms 1000]"),
        }
    }
    ensure!(
        (250..=60000).contains(&interval),
        "interval must be 250..60000 ms"
    );
    let mut seen = scan(&root).await?;
    let (initial, policy) = load(&root, seen, reload).await?;
    let live = BlueGreen::new(initial);
    let app = live.router();
    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000").await?;
    println!("Ruxt live http://127.0.0.1:3000 (browser reload: {reload})");
    tokio::spawn(async move {
        loop {
            tokio::time::sleep(Duration::from_millis(interval)).await;
            let Ok(next) = scan(&root).await else {
                continue;
            };
            if seen == next {
                continue;
            }
            tokio::time::sleep(Duration::from_millis(200)).await;
            if scan(&root).await.ok() != Some(next) {
                continue;
            }
            seen = next;
            match load(&root, next, reload).await {
                Ok((router, candidate)) if policy.same_policy(&candidate) => {
                    let _ = live.replace(router);
                    println!("Live update {next:016x}");
                }
                Ok(_) => {
                    eprintln!("Keeping previous snapshot. Restart after changing ruxt.config.json.")
                }
                Err(e) => eprintln!("Keeping previous snapshot: {e:#}"),
            }
        }
    });
    axum::serve(listener, app).await?;
    Ok(())
}
