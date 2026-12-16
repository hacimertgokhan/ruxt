//! Opt-in discovery for explicitly exported public pages.
use crate::Runtime;
use anyhow::{Result, ensure};
use serde::Serialize;

#[derive(Serialize)]
struct Page<'a> {
    path: &'a str,
    title: String,
    lang: String,
}

fn field(html: &str, start: &str, end: &str) -> String {
    html.split_once(start)
        .and_then(|(_, tail)| tail.split_once(end))
        .map(|(s, _)| s)
        .unwrap_or_default()
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&#39;", "'")
        .replace("&amp;", "&")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

pub(crate) fn generate<'a>(
    app: &Runtime,
    paths: impl Iterator<Item = &'a String>,
) -> Result<[(&'static str, Vec<u8>); 2]> {
    let mut pages = Vec::new();
    let mut text = String::from("# Public pages\n\n");
    for path in paths {
        let (status, name, body) = app.dispatch(&path.parse()?, "GET", &[])?;
        ensure!(status == 200 && name == "page.html", "cannot index {path}");
        let html = std::str::from_utf8(&body)?;
        let title = field(html, "<title>", "</title>");
        let lang = field(html, "<html lang=\"", "\"");
        let safe = title
            .replace('\\', "\\\\")
            .replace('[', "\\[")
            .replace(']', "\\]")
            .replace('<', "&lt;")
            .replace('>', "&gt;");
        text.push_str(&format!("- [{safe}]({path})\n"));
        pages.push(Page { path, title, lang });
    }
    ensure!(!pages.is_empty(), "agentIndex requires staticRoutes");
    Ok([
        (
            "/ruxt-pages.json",
            serde_json::to_vec_pretty(&serde_json::json!({"version":1,"pages":pages}))?,
        ),
        ("/llms.txt", text.into_bytes()),
    ])
}
