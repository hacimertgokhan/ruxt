// Runtime for trusted application modules. Strings are text, never markup.
const text = value => String(value).replace(/[&<>"']/g, c =>
  ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const node = Symbol("element");
const Fragment = Symbol("fragment");
function h(tag, props, ...children) {
  const attrs = {...props};
  if(children.length) attrs.children = children.length === 1 ? children[0] : children;
  if(typeof tag === "function") return tag(attrs);
  return {[node]:true,tag,attrs};
}
const empty = new Set("area base br col embed hr img input link meta param source track wbr".split(" "));
async function render(value,depth=0){
  if(depth>80) throw Error("Component depth exceeded");
  value = await value;
  if(value == null || typeof value === "boolean") return "";
  if(Array.isArray(value)){
    let out="";
    for(const child of value) out+=await render(child,depth+1);
    return out;
  }
  if(!value[node]) return text(value);
  const {tag,attrs}=value;
  if(tag===Fragment) return render(attrs.children,depth+1);
  if(!/^[a-z][a-z0-9-]*$/.test(tag) || ["script","style","iframe","object","embed","base","meta"].includes(tag)) throw Error("Unsupported element "+tag);
  let result="<"+tag;
  for(const [key,v] of Object.entries(attrs)){
    if(key==="children"||key==="key"||v==null||v===false) continue;
    const attr=key==="className"?"class":key==="htmlFor"?"for":key.toLowerCase();
    if(!/^[a-z][a-z0-9_-]*$/.test(attr)||/^(on|srcdoc|style|dangerously)/.test(attr)) throw Error("Unsupported attribute "+key);
    if(["href","src","action","formaction","poster"].includes(attr)&&!/^(https?:\/\/|mailto:|tel:|[/?#.])/.test(String(v))) throw Error("Unsupported URL");
    result+=" "+attr+(v===true?"":'="'+text(v)+'"');
  }
  if(empty.has(tag)) return result+">";
  return result+">"+await render(attrs.children,depth+1)+"</"+tag+">";
}
globalThis.Ruxt={h,Fragment};
globalThis.runRoute=async (entry,layouts,guards,api,req)=>{
  function json(data,status=200){return {status,html:false,body:JSON.stringify(data??null)}}
  for(const guard of guards){
    const response=await guard(req);
    if(response!=null) return json(response.body,response.status??403);
  }
  if(api){
    const fn=entry[req.method];
    if(typeof fn!=="function") return json({error:"Method not allowed"},405);
    const value=await fn(req);
    return json(value,req.status??200);
  }
  if(req.method!=="GET")return json({error:"Method not allowed"},405);
  let content=await entry.default(req);
  for(const layout of layouts.reverse()) content=await layout({...req,children:content});
  const lang=text(entry.lang??"en"), title=text(entry.title??"Ruxt");
  const style=req.stylesheet?'<link rel="stylesheet" href="/style.css">':"";
  if(entry.client===true && !req.clientModule)throw Error("Client pages require public/client.js");
  const client=entry.client===true?'<script type="module" src="/client.js"></script>':"";
  const body='<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title>'+style+client+'</head><body>'+await render(content)+'</body></html>';
  return {status:req.status??200,html:true,body};
};
