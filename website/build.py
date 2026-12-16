"""Export with the checked-out Ruxt and verify the public release."""
import html
import shutil
import tempfile
import json
import os
from pathlib import Path
import re
import subprocess
import tomllib
from urllib.parse import urlsplit

root = Path(__file__).resolve().parents[1]
os.chdir(root)
site = root / "website"
out = site / "dist"
version = tomllib.loads(Path("Cargo.toml").read_text())["package"]["version"]
if os.environ.get("GITHUB_REF_TYPE") == "tag":
    if os.environ["GITHUB_REF_NAME"] != "v" + version:
        raise SystemExit("Tag must match v + Cargo package version")
if f'export const version = "{version}"' not in (site / "app/content.ts").read_text():
    raise SystemExit("Update the documented version")
origin = os.environ.get("RUXT_SITE_ORIGIN", "https://ruxt.tech")
if origin not in ("https://ruxt.tech", "https://ruxt.hacimertgokhan.com"):
    raise SystemExit("Unknown public origin")
subprocess.run(["cargo", "run", "--locked", "--", "build", "website"], check=True)
routes = json.loads((site / "ruxt.config.json").read_text())["staticRoutes"]
urls = []
# Stage independent examples, keeping generated backups out of the checkout.
demos = []
with tempfile.TemporaryDirectory() as tmp:
    for name in ("atlas", "tones"):
        project = Path(tmp) / name
        shutil.copytree(root / "examples" / name, project,
                        ignore=shutil.ignore_patterns("dist", ".ruxt-*"))
        subprocess.run(["cargo", "run", "--locked", "--", "build", project], check=True)
        prefix = "/examples/" + name
        target = out / prefix[1:]
        shutil.copytree(project / "dist", target)
        for file in target.rglob("index.html"):
            demos.append("/" + file.parent.relative_to(out).as_posix())
            file.write_text(re.sub(r'(href|src)="/(?!/)', r'\1="' + prefix + '/', file.read_text()))
routes += demos
seen = set()
descriptions = {
    "/": ("Build static sites, server-rendered pages and JSON APIs with Ruxt, a Rust web framework for Rust, TypeScript and JavaScript.",
          "Rust, TypeScript ve JavaScript için geliştirilen Ruxt ile statik siteler, sunucuda işlenen sayfalar ve JSON API’leri oluştur."),
    "/support/": ("Get help with Ruxt, report a reproducible bug and find the project repository.",
                  "Ruxt için destek al, yeniden üretilebilir hata bildirimi oluştur ve proje deposuna ulaş."),
    "/privacy/": ("Read how ruxt.tech handles local preferences, requests, fonts and cookies.",
                  "ruxt.tech sitesinin yerel tercihleri, istekleri, yazı tiplerini ve çerezleri nasıl işlediğini öğren."),
}
for route in routes:
    page = out / route.strip("/") / "index.html"
    body = page.read_text()
    lang = "tr" if route.startswith("/tr") else "en"
    if f'<html lang="{lang}">' not in body or body.count("<h1>") != 1:
        raise SystemExit(f"Invalid page {route}")
    for href in re.findall(r'(?:href|src)="(/[^"]*)"', body):
        path = urlsplit(href).path
        if "//" in href or ((path.rstrip("/") or "/") not in routes and not (out / path[1:]).is_file()):
            raise SystemExit(f"Broken link {href} on {route}")
    path = re.sub(r"^/(tr|en)\b", "", route).rstrip("/") + "/"
    canonical = origin + ("/tr" if lang == "tr" else "") + path
    if not route.startswith("/en"):
        urls.append(f"<url><loc>{canonical}</loc></url>")
    if path in descriptions:
        desc = descriptions[path][lang == "tr"]
    else:
        desc = html.unescape(re.search(r"</h1>.*?<p>(.*?)</p>", body, re.S)[1])
    title = re.search(r"<title>(.*?)</title>", body)[1]
    if not desc or "<" in desc or len(desc) > 210:
        raise SystemExit(f"Invalid description for {route}")
    if not route.startswith("/en"):
        if (lang, desc) in seen:
            raise SystemExit(f"Duplicate description for {route}")
        seen.add((lang, desc))
    desc = html.escape(desc)
    head = (f'<link rel="canonical" href="{canonical}">'
            f'<meta name="description" content="{desc}">'
            f'<meta property="og:title" content="{title}">'
            f'<meta property="og:description" content="{desc}">'
            f'<meta property="og:url" content="{canonical}">'
            '<meta property="og:type" content="website">'
            '<meta name="twitter:card" content="summary">')
    if route not in demos:
        head += '<link rel="alternate" type="application/json" href="/ruxt-pages.json" title="Ruxt pages">'
        head += (
            f'<link rel="alternate" hreflang="x-default" href="{origin}{path}">'
            f'<link rel="alternate" hreflang="en" href="{origin}{path}">'
            f'<link rel="alternate" hreflang="tr" href="{origin}/tr{path}">')
    head += (
            '<link rel="icon" href="/mark.svg"><meta http-equiv="Content-Security-Policy" content="default-src &apos;self&apos;; object-src &apos;none&apos;; base-uri &apos;none&apos;; form-action &apos;self&apos;">')
    body = body.replace("</head>", head + "</head>")
    page.write_text(body)
(out / "sitemap.xml").write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(urls) + "</urlset>")
(out / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {origin}/sitemap.xml\n")
print(f"Checked {len(routes)} routes for Ruxt {version}")
