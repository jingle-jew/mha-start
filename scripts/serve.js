import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
await import('./build.js');

const host='127.0.0.1';
const port=Number(process.env.MHA_START_PORT)||4760;
const prefix='/mha-start/';
const target=resolve('dist');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
createServer(async(req,res)=>{
  const pathname=new URL(req.url,'http://'+host).pathname;
  if(pathname==='/'||pathname==='/mha-start') {res.writeHead(302,{Location:prefix}).end();return;}
  if(!pathname.startsWith(prefix)){res.writeHead(404).end();return;}
  try {
    const rest=decodeURIComponent(pathname.slice(prefix.length))||'index.html';
    const path=resolve(target,rest);
    if(!path.startsWith(target+sep)||!(await stat(path)).isFile()) throw new Error('not found');
    const file=await readFile(path);
    res.writeHead(200,{'Content-Type':types[extname(path)]??'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
    res.end(file);
  } catch { res.writeHead(404).end(); }
}).listen(port,host,()=>console.log('http://'+host+':'+port+prefix));
