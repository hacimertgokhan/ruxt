"""Local HTTP/1.1 JSON comparison with identical responses and one keep-alive client."""
import http.client
import json
import math
import os
from pathlib import Path
import statistics
import subprocess
import time

os.chdir(Path(__file__).resolve().parents[1])
subprocess.run(["cargo", "build", "--release", "--locked", "--example", "http_compare"], check=True)
print(subprocess.check_output(["node", "--version"], text=True).strip())
node = """
require('node:http').createServer((req,res)=>{
  const match=/^\\/api\\/posts\\/([^/?]+)$/.exec(req.url);
  if(req.method!=='GET'||!match){res.writeHead(404);return res.end()}
  res.setHeader('content-type','application/json');
  res.end(JSON.stringify({slug:decodeURIComponent(match[1])}));
}).listen(0,'127.0.0.1',function(){console.log(this.address().port)});
"""
servers = []
clients = {}
samples = {}
try:
    for name in ("axum", "native", "typescript", "node"):
        command = ["node","-e",node] if name=="node" else ["target/release/examples/http_compare",name]
        proc = subprocess.Popen(command, stdout=subprocess.PIPE, text=True)
        servers.append(proc)
        clients[name] = http.client.HTTPConnection("127.0.0.1",int(proc.stdout.readline()),timeout=5)
        samples[name] = []
    def batch(name):
        client = clients[name]
        for i in range(100):
            slug = f"article-{i}"
            start = time.perf_counter_ns()
            client.request("GET", "/api/posts/" + slug)
            response = client.getresponse()
            data = response.read()
            elapsed = time.perf_counter_ns() - start
            if response.status != 200 or json.loads(data) != {"slug":slug} or response.will_close:
                raise RuntimeError((name, response.status, data))
            yield elapsed / 1000
    names = list(clients)
    for name in names:
        list(batch(name))
    for i in range(20):
        for name in names:
            samples[name].extend(batch(name))
        names.append(names.pop(0))
    for name, data in samples.items():
        print(name, "median %.1f µs  p95 %.1f µs" % (statistics.median(data),sorted(data)[math.ceil(len(data)*.95)-1]))
finally:
    for client in clients.values():
        client.close()
    for proc in servers:
        proc.terminate()
        proc.wait()
