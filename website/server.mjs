import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, join, dirname, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const dist=join(dirname(fileURLToPath(import.meta.url)),'dist');
const types={'.png':'image/png','.jpg':'image/jpeg','.webm':'video/webm','.woff2':'font/woff2','.svg':'image/svg+xml','.mjs':'text/javascript','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.tsx':'text/plain; charset=utf-8'};
const port=Number(process.env.PORT??4173);
const prefix=process.env.DOCS_PREFIX??'';
if(!/^(?:\/[\w-]+)*$/.test(prefix))throw Error('Expected a path like /NYC-Tron-UI for DOCS_PREFIX');
http.createServer((req,res)=>{
  let url,name;
  try{
    url=new URL(req.url,'http://localhost');
    name=decodeURIComponent(url.pathname);
  }catch{res.writeHead(400);res.end('Invalid URL');return;}
  if(name!==prefix&&!name.startsWith(prefix+'/')){res.writeHead(404);res.end('Page not found');return;}
  let file=resolve(dist,'.'+name.slice(prefix.length));
  if(file!==dist&&!file.startsWith(dist+sep)){res.writeHead(403);res.end('Forbidden');return;}
  if(existsSync(file)&&statSync(file).isDirectory()){
    // Like Pages, canonicalize directory URLs before resolving relative assets.
    if(!url.pathname.endsWith('/')){
      res.writeHead(308,{Location:url.pathname.replace(/^\/+/, '/')+'/'+url.search});
      res.end();return;
    }
    file=join(file,'index.html');
  }
  if(!existsSync(file)){res.writeHead(404);res.end('Page not found');return;}
  res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});
  res.end(readFileSync(file));
}).listen(port,'127.0.0.1',()=>console.log(`Docs server ready on http://127.0.0.1:${port}${prefix}/`));
