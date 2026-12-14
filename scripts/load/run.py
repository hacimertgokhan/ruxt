"""Rebuild fixtures and run serial, rotated trials on the local machine only."""
from pathlib import Path
import json
import os
import platform
import subprocess
import sys

os.chdir(Path(__file__).resolve().parents[2])
run = subprocess.check_output
subprocess.run(["cargo","build","--locked","--release","--example","compare_suite"],check=True)
subprocess.run(["go","build","-o","target/bench-driver","scripts/load/driver.go"],check=True)
smoke = "--smoke" in sys.argv
dest = Path("target/smoke.json" if smoke else "target/results.json")
record = {"os":platform.system()+" "+platform.release(),"arch":platform.machine(),
          "versions":[run(cmd.split(),text=True).strip() for cmd in ("rustc -V","go version","node -v")],
          "results":[]}
servers={}
try:
    for name in ["Axum","Native","TSX","Node"]:
        cmd=["node","scripts/load/server.cjs"] if name=="Node" else ["target/release/examples/compare_suite",name]
        proc=subprocess.Popen(cmd,stdout=subprocess.PIPE,text=True)
        port=int(proc.stdout.readline())
        servers[name]=(proc,f"http://127.0.0.1:{port}")
    def measure(trial,kind,clients,name):
        proc,url=servers[name]
        duration="180ms" if smoke else "1500ms"
        row=json.loads(run(["target/bench-driver",url,kind,str(clients),duration],timeout=25))
        row.update(trial=trial,kind=kind,clients=clients,server=name)
        record["results"].append(row)
        dest.write_text(json.dumps(record,indent=2)+"\n")
        print(trial,kind,clients,name,round(row["Rate"]),row["Errors"],row["Rejected"],flush=True)
        if row["Errors"]:raise RuntimeError(row)
    for trial in range(1,2 if smoke else 4):
        names=list(servers)[trial-1:]+list(servers)[:trial-1]
        for kind in ["GET","SSR","POST","Static"]:
            for clients in ([1] if smoke else [1,8,32]):
                for name in names:
                    if kind=="Static" and name=="TSX":continue
                    measure(trial,kind,clients,name)
                names=names[1:]+names[:1]
        for n in ([1] if smoke else [1,16,64]):
            measure(trial,"SSE",n,"Native")
finally:
    for proc,_ in servers.values():
        proc.terminate()
        proc.wait()
