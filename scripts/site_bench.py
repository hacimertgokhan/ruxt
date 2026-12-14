"""Validate example exports and measure end-to-end CLI build time."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import platform
import random
import shutil
import statistics
import subprocess
import tempfile
import time
from html.parser import HTMLParser
from urllib.parse import urlsplit


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()

    def handle_starttag(self, tag, attrs):
        for name, value in attrs:
            if name in ("href", "src") and value.startswith("/"):
                self.paths.add(urlsplit(value).path)


def prepare(root, name):
    site = root / name
    if name in ("atlas", "tones"):
        shutil.copytree(ROOT / "examples" / name, site,
                        ignore=shutil.ignore_patterns("dist", ".ruxt-*"))
    else:
        routes = ["/"] + [f"/note-{n}" for n in range(1, int(name))]
        site.mkdir()
        (site / "ruxt.config.json").write_text(json.dumps({"staticRoutes": routes}))
        for route in routes:
            page = site / "app" / route.strip("/") / "page.tsx"
            page.parent.mkdir(parents=True, exist_ok=True)
            page.write_text('export const title="Journal ' + route + '";\n'
                            'export default function Page(){return <main><h1>' + route +
                            '</h1>{Array.from({length:24},(_,i)=><p>Observation {i}</p>)}</main>}')
    return site


def verify(site):
    dist = site / "dist"
    routes = json.loads((site / "ruxt.config.json").read_text())["staticRoutes"]
    expected = {dist / r.strip("/") / "index.html" for r in routes}
    public = site / "public"
    expected.update(dist / p.relative_to(public) for p in public.rglob("*") if p.is_file())
    files = {p for p in dist.rglob("*") if p.is_file()}
    if files != expected:
        raise ValueError(files ^ expected)
    parser = Links()
    for page in dist.rglob("index.html"):
        text = page.read_text()
        if text.count("<h1>") != 1 or "<title>" not in text:
            raise ValueError(page)
        parser.feed(text)
    for path in parser.paths:
        if (dist / path[1:]) not in files and (dist / path[1:] / "index.html") not in files:
            raise ValueError(path)
    return {str(p.relative_to(dist)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(files)}


ROOT = Path(__file__).resolve().parents[1]
cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument("--check", action="store_true", help="two correctness passes only")
cli.add_argument("--output", type=Path, default=ROOT / "target/site-builds.json")
args = cli.parse_args()
profile = "debug" if args.check else "release"
subprocess.run(["cargo", "build", "--locked"] + ([] if args.check else ["--release"]),
               cwd=ROOT, check=True)
exe = ROOT / "target" / profile / "ruxt"
names = ["atlas", "tones"] + ([] if args.check else ["1", "16", "64", "128"])
results = {}
rng = random.Random(17)
with tempfile.TemporaryDirectory() as tmp:
    sites = {name: prepare(Path(tmp), name) for name in names}
    for trial in range(2 if args.check else 32):
        rng.shuffle(names)
        for name in names:
            site = sites[name]
            start = time.perf_counter_ns()
            subprocess.run([exe, "build", site], check=True, stdout=subprocess.DEVNULL)
            ms = (time.perf_counter_ns() - start) / 1e6
            hashes = verify(site)
            if not trial:
                results[name] = dict(hashes=hashes, bytes=sum(
                    (site / "dist" / p).stat().st_size for p in hashes), samples_ms=[])
            else:
                if results[name]["hashes"] != hashes:
                    raise ValueError(f"Non-reproducible output in {name}")
                results[name]["samples_ms"].append(ms)
            shutil.rmtree(site / "dist")
if args.check:
    print("Both examples rebuilt with identical files and valid links")
else:
    for name, row in results.items():
        samples = row["samples_ms"]
        row["median_ms"] = statistics.median(samples)
        row["p95_ms"] = sorted(samples)[math.ceil(len(samples) * .95) - 1]
        print(name, row["bytes"], round(row["median_ms"], 2), round(row["p95_ms"], 2))
    report = {"system": platform.system(), "release": platform.release(),
              "arch": platform.machine(), "rustc": subprocess.check_output(
                  ["rustc", "-V"], text=True).strip(),
              "cli": subprocess.check_output([exe, "--version"], text=True).strip(),
              "results": results}
    args.output.write_text(json.dumps(report, indent=2) + "\n")
