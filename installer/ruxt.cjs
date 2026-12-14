#!/usr/bin/env node
const {spawnSync} = require("node:child_process");
const {existsSync} = require("node:fs");
const {join} = require("node:path");
const {homedir} = require("node:os");
const {version} = require("./package.json");
const destination = join(homedir(), ".ruxt", "cli", version);
const native = join(__dirname, "native", process.platform + "-" + process.arch);
let command = join(destination, "bin", process.platform === "win32" ? "ruxt.exe" : "ruxt");
function run(program,args,options={}) {
  const {error,status} = spawnSync(program,args,{stdio:"inherit",...options});
  if(error) {console.error(error.message);process.exit(1);}
  if(status!==0) process.exit(status??1);
}
if(existsSync(native)) command=native;
else if(!existsSync(command)) {
  console.error("First use builds Ruxt with Cargo. Stable Rust, Git and a C compiler are required.");
  run("cargo",["install","--git","https://github.com/hacimertgokhan/ruxt","--tag","v"+version,"--locked","--root",destination,"ruxt-web"],{cwd:homedir()});
}
run(command,process.argv.slice(2));
