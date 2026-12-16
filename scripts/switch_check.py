"""Exercise an actual single-listener cutover. Requires a free loopback port 3000."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from collections import Counter
from tempfile import TemporaryDirectory
import json
import subprocess
import time
import urllib.request

cli = Path(__file__).resolve().parents[1] / "target/debug/ruxt"


def request(path):
    with urllib.request.urlopen("http://127.0.0.1:3000" + path, timeout=5) as response:
        body = response.read().decode()
        assert response.status == 200
        assert ("blue" in body) != ("green" in body), body[:100]
        return "blue" if "blue" in body else "green"


def wait_for(name, process):
    for _ in range(100):
        assert process.poll() is None
        try:
            if request("/") == name:
                return
        except urllib.error.URLError:
            if name != "blue":
                raise
        time.sleep(.05)
    raise RuntimeError("Did not activate " + name)


with TemporaryDirectory() as work:
    def run(*args, ok=True):
        result = subprocess.run([cli, *args], cwd=work, capture_output=True, timeout=15)
        assert (result.returncode == 0) == ok, result.stderr

    root = Path(work)
    for color in ["blue", "green", "broken"]:
        site = root / color
        (site / "app/api").mkdir(parents=True)
        (site / "public").mkdir()
        (site / "app/page.tsx").write_text(f'export const client=true; export default ()=><main>{color}</main>')
        (site / "app/api/route.ts").write_text(f'export function GET(){{return "{color}"}}')
        (site / "public/client.js").write_text(f'console.log("{color}")')
        paths = ["/api", "/client.js"] if color != "broken" else ["/missing"]
        (site / "ruxt.config.json").write_text(json.dumps({"checkPaths": paths}))
        if color != "broken":
            run("build", color, "--server", "pool/" + color)
        else:
            site.rename(root / "pool/broken")
    run("promote", "pool", "blue")
    server = subprocess.Popen([cli, "blue-green", "pool"], cwd=work)
    try:
        wait_for("blue", server)
        def worker(_):
            counts = Counter()
            for i in range(600):
                counts[request(["/", "/api", "/client.js"][i % 3])] += 1
                time.sleep(.004)
            return counts
        with ThreadPoolExecutor(max_workers=4) as executor:
            jobs = [executor.submit(worker, i) for i in range(4)]
            run("promote", "pool", "green")
            wait_for("green", server)
            run("promote", "pool", "broken", ok=False)
            assert request("/api") == "green"
            run("rollback", "pool")
            wait_for("blue", server)
            counts = sum((job.result() for job in jobs), Counter())
            assert len(counts) == 2
            print("Completed requests", counts)
    finally:
        server.terminate()
        server.wait(timeout=5)
