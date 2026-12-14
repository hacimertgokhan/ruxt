"""Render a comparable summary of the measured trials without pooling percentiles."""
import collections
import json
import os
from pathlib import Path
from statistics import median

os.chdir(Path(__file__).resolve().parents[2])
source = Path("docs/results/0.5.0.json")
rows = json.loads(source.read_text())["results"]
groups = collections.defaultdict(list)
for row in rows:
    groups[row["kind"],row["clients"],row["server"]].append(row)
assert len(groups) == 48
table = []
data = []
for (kind,n,name), trials in sorted(groups.items()):
    assert sorted(r["trial"] for r in trials) == [1,2,3]
    def mid(key):
        return round(median(r[key] for r in trials))
    def total(key):
        return sum(r[key] for r in trials)
    failures=total("Errors")+total("Rejected")
    pct=round(100*failures/(failures+total("Success")),2)
    label={"Native":"Ruxt Rust","TSX":"Ruxt TSX" if kind=="SSR" else "Ruxt TS","Node":"Node.js","Axum":"Axum"}[name]
    values=[kind,n,label,mid("Rate"),mid("P50"),mid("P95"),mid("P99"),pct,total("Rejected"),total("Errors"),total("Missed")]
    data.append(values)
    table.append("| "+" | ".join(map(str,values))+" |")
Path("website/public/measurements.json").write_text(json.dumps(data,separators=(',',':'))+'\n')
p=Path("docs/load.md")
p.write_text(p.read_text().split("<!-- results -->")[0]+"<!-- results -->\n\n"+"""| Work | Clients | Server | OK/s | p50 µs | p95 µs | p99 µs | Failed % | HTTP 503 | Other errors | Sequence gaps |
|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
"""+'\n'.join(table)+'\n')
