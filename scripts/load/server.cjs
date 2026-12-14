const file = Buffer.alloc(16384, "x");
const server = require("node:http").createServer(async(req,res)=>{
  if(req.url==="/file.txt")return res.end(file);
  const [,kind,id] = req.url.split("/");
  if(kind==="item"){
    res.setHeader("content-type","application/json");
    if(req.method==="GET")return res.end(JSON.stringify({id}));
    let body="";
    for await(const data of req)body+=data;
    return res.end(JSON.stringify(JSON.parse(body)));
  }
  if(kind==="page" && /^article-\d+$/.test(id)){
    res.setHeader("content-type","text/html");
    return res.end('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Item</title></head><body><h1>'+id+'</h1></body></html>');
  }
  res.writeHead(404).end();
});
server.listen(0,"127.0.0.1",()=>console.log(server.address().port));
