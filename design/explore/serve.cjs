'use strict';
/* Server per le anteprime di design: node design/explore/serve.cjs → http://127.0.0.1:8766/design/explore/…
   Solo su questo computer, e solo design/, assets/ e i file di regole usati dalle anteprime. */
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..','..');
const ALLOWED=/^(design\/|assets\/|palette-rules\.js$|command-center-rules\.js$|lib\/appearance-rules\.cjs$)/;
const TYPES={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',cjs:'text/javascript; charset=utf-8',svg:'image/svg+xml',jpg:'image/jpeg',png:'image/png'};
http.createServer((req,res)=>{
  let rel;try{rel=path.posix.normalize(decodeURIComponent(new URL(req.url,'http://x').pathname)).replace(/^\/+/,'');}catch{rel='';}
  if(rel.endsWith('/'))rel+='index.html';
  const type=TYPES[path.extname(rel).slice(1)];
  if(!ALLOWED.test(rel)||rel.includes('\\')||!type){res.writeHead(404).end();return;}
  fs.readFile(path.join(root,rel),(err,data)=>{if(err){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':type,'cache-control':'no-store'}).end(data);});
}).listen(8766,'127.0.0.1',()=>console.log('http://127.0.0.1:8766/design/explore/impostazioni-round-1/'));
