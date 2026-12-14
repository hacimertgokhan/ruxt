"""Export with the checked-out Ruxt and verify the public release."""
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
    head = (f'<link rel="canonical" href="{canonical}">'
            f'<link rel="alternate" hreflang="en" href="{origin}{path}">'
            f'<link rel="alternate" hreflang="tr" href="{origin}/tr{path}">'
            '<link rel="icon" href="/mark.svg"><meta http-equiv="Content-Security-Policy" content="default-src &apos;self&apos;; object-src &apos;none&apos;; base-uri &apos;none&apos;; form-action &apos;self&apos;">')
    body = body.replace("</head>", head + "</head>")
    page.write_text(body)
(out / "sitemap.xml").write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(urls) + "</urlset>")
(out / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {origin}/sitemap.xml\n")
print(f"Checked {len(routes)} routes for Ruxt {version}")
