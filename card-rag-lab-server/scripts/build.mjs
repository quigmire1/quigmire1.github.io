import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
const assets={};
for(const f of ['index.html','app.js','data.js','style.css','schema.sql','schema.cypher']) assets['/'+f]=readFileSync('public/'+f,'utf8');
const api=readFileSync('worker/api.js','utf8');
const worker=api+'\nconst assets='+JSON.stringify(assets)+';\n'+`
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 if(path==='/api/schema'||path==='/api/connection')return schemaApi(request,env);
 if(path==='/api/data')return dataApi(request,env);
 if(path==='/api/compare')return compareApi(request,env);
 if(path.startsWith('/api/'))return Response.json({error:'Unknown API'}, {status:404});
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
 const name=path==='/'?'/index.html':path;
 if(!Object.hasOwn(assets,name))return new Response('Not found',{status:404});
 const ext=name.split('.').pop();
 return new Response(request.method==='HEAD'?null:assets[name],{headers:{'Content-Type':{html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',sql:'text/plain; charset=utf-8',cypher:'text/plain; charset=utf-8'}[ext],'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'}});
}};
`;
rmSync('dist',{recursive:true,force:true});mkdirSync('dist/server',{recursive:true});writeFileSync('dist/server/index.js',worker);
