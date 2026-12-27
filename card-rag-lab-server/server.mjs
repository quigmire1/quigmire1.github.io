import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root=dirname(fileURLToPath(import.meta.url));
const envFile=join(root,'.env');
if(existsSync(envFile))process.loadEnvFile(envFile);
const host=process.env.HOST||'127.0.0.1';
const port=Number(process.env.PORT||3000);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT must be 1–65535');
const user=process.env.APP_USERNAME||'',password=process.env.APP_PASSWORD||'';
if(!!user!==!!password)throw new Error('Set both APP_USERNAME and APP_PASSWORD, or neither for local use');
if(!['127.0.0.1','::1','localhost'].includes(host)&&(!user||!password))throw new Error('Set APP_USERNAME and APP_PASSWORD before exposing this server to a network');
const expected=Buffer.from(user+':'+password);
function authenticated(header){
  if(!user&&!password)return true;
  if(typeof header!=='string'||!header.startsWith('Basic '))return false;
  const candidate=Buffer.from(header.slice(6),'base64');
  return candidate.length===expected.length&&timingSafeEqual(candidate,expected);
}
const built=join(root,'dist/server/index.js');
if(!existsSync(built)){
  const build=spawnSync(process.execPath,[join(root,'scripts/build.mjs')],{cwd:root,stdio:'inherit'});
  if(build.status!==0)throw new Error('Build failed');
}
const worker=(await import('./dist/server/index.js')).default;
const dbEnv=Object.fromEntries(['NEO4J_URI','NEO4J_USERNAME','NEO4J_PASSWORD','NEO4J_DATABASE','NEON_DATABASE_URL','OPENAI_API_KEY','OPENAI_MODEL','PUBLIC_AI_ENABLED'].map(key=>[key,process.env[key]]));
let windowStart=Date.now(),requests=0;
const server=createServer(async(req,res)=>{
  // Only the bounded, read-only question endpoint is public. Raw DB browsing
  // and metadata remain behind the site login.
  const url=new URL(req.url,'http://localhost');
  const comparison=url.pathname==='/api/compare';
  if(url.pathname.startsWith('/api/')&&!comparison&&!authenticated(req.headers.authorization)){
    res.writeHead(401,{'WWW-Authenticate':'Basic realm="Card RAG Lab", charset="UTF-8"','Cache-Control':'no-store'});
    return res.end('Authentication required');
  }
  try{
    if(!(['GET','HEAD'].includes(req.method)||(comparison&&req.method==='POST'))){
      res.writeHead(405,{'Allow':'GET, HEAD, POST','Cache-Control':'no-store'});
      return res.end('Method not allowed');
    }
    if(comparison){
      if(Date.now()-windowStart>60000){windowStart=Date.now();requests=0}
      if(++requests>12){res.writeHead(429,{'Cache-Control':'no-store'});return res.end('Rate limit')}
    }
    // A local origin is sufficient: only the URL pathname is used by the Worker.
    if(url.origin!=='http://localhost'){
      res.writeHead(400);return res.end('Bad request');
    }
    let body;
    if(comparison){
      const chunks=[];let size=0;
      for await(const chunk of req){size+=chunk.length;if(size>4096){res.writeHead(413);return res.end('Request too large')}chunks.push(chunk)}
      body=Buffer.concat(chunks);
    }
    const response=await worker.fetch(new Request(url,{method:req.method,body}),dbEnv);
    const headers=Object.fromEntries(response.headers);
    headers['X-Frame-Options']='DENY';
    headers['Referrer-Policy']='no-referrer';
    res.writeHead(response.status,headers);
    res.end(req.method==='HEAD'?undefined:Buffer.from(await response.arrayBuffer()));
  }catch{
    res.writeHead(500,{'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end(JSON.stringify({error:'Server request failed'}));
  }
});
server.listen(port,host,()=>console.log('Card RAG Lab listening on http://'+host+':'+port));
