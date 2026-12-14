"""Compare a local preview or production endpoint with every built file."""
from pathlib import Path
import sys
import urllib.error
import urllib.request

dist = Path(__file__).resolve().parent / "dist"
origin = sys.argv[1].rstrip("/")
paths = sorted(p for p in dist.rglob("*") if p.is_file())
if not (dist / "index.html").is_file():
    raise SystemExit("Build the website before checking it")
for path in paths:
    url = origin + "/" + path.relative_to(dist).as_posix().removesuffix("index.html")
    with urllib.request.urlopen(url, timeout=10) as response:
        if response.status != 200 or response.geturl() != url or response.read() != path.read_bytes():
            raise SystemExit(f"Unexpected public response at {url}")
try:
    urllib.request.urlopen(origin + "/missing-ruxt-page", timeout=10)
except urllib.error.HTTPError as error:
    if error.code != 404:
        raise
else:
    raise SystemExit("Expected a 404 for an unknown page")
print(f"Verified {len(paths)} files and 404 handling on {origin}")
