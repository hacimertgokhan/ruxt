"""Watch a real project through failed edits and policy changes on loopback."""
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess
import time
import urllib.error
import urllib.request

cli = Path(__file__).resolve().parents[1] / "target/debug/ruxt"


def read(path="/"):
    try:
        with urllib.request.urlopen("http://127.0.0.1:3000" + path, timeout=3) as response:
            return response.read().decode()
    except urllib.error.HTTPError as error:
        return str(error.code)


def wait(text):
    for _ in range(100):
        assert server.poll() is None
        try:
            if text in read():
                return
        except urllib.error.URLError:
            if text != "before":
                raise
        time.sleep(.05)
    raise RuntimeError("Missing update " + text)


with TemporaryDirectory() as project:
    root = Path(project)
    (root / "app").mkdir()
    source = root / "app/page.js"
    config = root / "ruxt.config.json"
    for browser in [True, False]:
        source.write_text("export default ()=>'before'")
        config.write_text('{"deny":["/restricted"]}')
        args = [cli, "live", root, "--interval-ms", "250"]
        server = subprocess.Popen(args if browser else args + ["--no-reload"])
        try:
            wait("before")
            assert ("data-revision=" in read()) == browser
            baseline = read("/__ruxt/revision")
            assert (len(baseline) == 16 if browser else baseline == "404")
            source.write_text("export default (")
            time.sleep(.9)
            assert "before" in read()
            source.write_text("export default ()=>'after'")
            wait("after")
            if browser:
                assert baseline != read("/__ruxt/revision")
            config.unlink()
            time.sleep(.9)
            assert read("/restricted") == "403"
            assert not (root / "dist").exists()
        finally:
            server.terminate()
            server.wait(timeout=5)
print("Live reload and server-only updates passed")
