//! Ruxt's static compiler and route table. Only declared files enter the table.
#[cfg(feature = "components")]
pub mod components;
pub mod devkit;
mod discovery;
mod events;
pub use events::EventHub;
mod firewall;
pub mod packages;
mod payload;
pub use firewall::Firewall;
mod runtime;
mod script;
pub mod ui;
use anyhow::{Context, Result, ensure};
pub use runtime::Runtime;
use std::{collections::BTreeMap, fs, path::Path};

#[derive(Default)]
pub struct Site {
    files: BTreeMap<String, Vec<u8>>,
    routes: BTreeMap<String, String>,
}

fn render(layout: &str, page: &str) -> Result<Vec<u8>> {
    let (head, body) = page
        .split_once('\n')
        .context("expected metadata on the first line")?;
    let mut fields = head.trim_end_matches('\r').split('|');
    let mut html = layout.to_owned();
    for key in ["lang", "title", "summary", "url", "alt", "nav", "footer"] {
        html = html.replace(&format!("{{{{{key}}}}}"), fields.next().unwrap_or_default());
    }
    Ok(html.replace("{{content}}", body).into_bytes())
}

impl Site {
    /// Snapshot previously exported public files. Never execute application modules.
    pub fn snapshot(root: &Path) -> Result<Self> {
        let mut site = Self::default();
        site.collect(&root.join("dist"), "", None)?;
        ensure!(
            site.files.contains_key("index.html"),
            "missing dist/index.html, run ruxt build first"
        );
        Ok(site)
    }

    /// Number of HTML documents, other assets and total uncompressed bytes.
    pub fn totals(&self) -> (usize, usize, usize) {
        let pages = self.files.keys().filter(|k| k.ends_with(".html")).count();
        (
            pages,
            self.files.len() - pages,
            self.files.values().map(Vec::len).sum(),
        )
    }

    pub fn load(root: &Path) -> Result<Self> {
        let site = Self::from_root(root)?;
        ensure!(
            site.files.contains_key("index.html"),
            "pages/index.html is required for static builds"
        );
        Ok(site)
    }

    fn from_root(root: &Path) -> Result<Self> {
        if !root.join("pages").exists() && !root.join("server").exists() {
            let mut site = Self::default();
            let public = root.join("public");
            if public.try_exists()? {
                site.collect(&public, "", None)?
            }
            return Ok(site);
        }
        let layout = root.join("layout.html");
        ensure!(
            layout.symlink_metadata()?.is_file(),
            "layout.html must be a regular file"
        );
        let layout = fs::read_to_string(layout)?;
        ensure!(
            layout.contains("{{content}}"),
            "layout.html needs a content slot"
        );
        let mut site = Self::default();
        if root.join("pages").try_exists()? {
            site.collect(&root.join("pages"), "", Some(&layout))?;
        }
        let public = root.join("public");
        if public.try_exists()? {
            site.collect(&public, "", None)?;
        }
        Ok(site)
    }

    fn collect(&mut self, dir: &Path, prefix: &str, layout: Option<&str>) -> Result<()> {
        ensure!(
            dir.symlink_metadata()?.is_dir(),
            "expected a directory: {}",
            dir.display()
        );
        for item in fs::read_dir(dir)? {
            let item = item?;
            let name = item
                .file_name()
                .into_string()
                .map_err(|_| anyhow::anyhow!("non UTF-8 filename"))?;
            let kind = item.file_type()?;
            if name.starts_with('.') || kind.is_symlink() {
                continue;
            }
            ensure!(
                name.bytes()
                    .all(|c| c.is_ascii_alphanumeric() || b"._-".contains(&c)),
                "unsupported filename: {name}"
            );
            let key = format!("{prefix}{name}");
            if kind.is_dir() {
                self.collect(&item.path(), &format!("{key}/"), layout)?;
            } else if kind.is_file() {
                let data = match layout {
                    Some(shell) if name.ends_with(".html") => {
                        render(shell, &fs::read_to_string(item.path())?)
                            .with_context(|| key.clone())?
                    }
                    Some(_) => continue,
                    None => fs::read(item.path())?,
                };
                self.route(format!("/{key}"), &key)?;
                if let Some(stem) = key.strip_suffix(".html") {
                    self.route(format!("/{stem}"), &key)?;
                    if name == "index.html" {
                        let base = format!("/{prefix}");
                        if base != "/" {
                            self.route(base.trim_end_matches('/').into(), &key)?;
                        }
                        self.route(base, &key)?;
                    }
                }
                self.files.insert(key, data);
            }
        }
        Ok(())
    }

    fn route(&mut self, url: String, key: &str) -> Result<()> {
        ensure!(
            self.routes.insert(url.clone(), key.to_owned()).is_none(),
            "duplicate route: {url}"
        );
        Ok(())
    }

    /// A deterministic cache marker for the dev client, not an integrity check.
    pub fn revision(&self) -> String {
        use std::hash::{DefaultHasher, Hash, Hasher};
        let mut hasher = DefaultHasher::new();
        self.files.hash(&mut hasher);
        format!("{:016x}", hasher.finish())
    }

    pub fn uses_route_prefix(&self, prefix: &str) -> bool {
        let nested = format!("{prefix}/");
        self.routes
            .keys()
            .any(|url| url == prefix || url.starts_with(&nested))
    }

    /// The URL is only a lookup key, never part of a filesystem path.
    pub fn lookup(&self, url: &str) -> Option<(&str, &[u8])> {
        let key = self.routes.get(url)?;
        Some((key, self.files.get(key)?))
    }

    /// Stage a complete build, preserve previous output and roll back on rename failure.
    pub fn write(&self, root: &Path) -> Result<()> {
        let staging = tempfile::Builder::new()
            .prefix(".ruxt-stage-")
            .tempdir_in(root)?;
        let next = staging.path().join("dist");
        for (name, data) in &self.files {
            let path = next.join(name);
            fs::create_dir_all(path.parent().unwrap())?;
            let mut file = fs::File::create_new(&path)
                .with_context(|| format!("output collision at {name}"))?;
            std::io::Write::write_all(&mut file, data)?;
        }
        let out = root.join("dist");
        let backup = if out.try_exists()? {
            ensure!(
                out.symlink_metadata()?.is_dir(),
                "dist must be a regular directory"
            );
            let previous = tempfile::Builder::new()
                .prefix(".ruxt-previous-")
                .tempdir_in(root)?
                .keep()
                .join("dist");
            fs::rename(&out, &previous)?;
            eprintln!("Previous build: {}", previous.display());
            Some(previous)
        } else {
            None
        };
        if let Err(e) = fs::rename(next, &out) {
            if let Some(old) = backup {
                fs::rename(old, &out).context("failed to restore backup")?;
            }
            return Err(e.into());
        }
        Ok(())
    }
}
