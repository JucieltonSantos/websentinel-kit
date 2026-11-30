import https from 'node:https';
import {readFileSync} from 'node:fs';
const server=https.createServer({key:readFileSync(process.env.WSK_TLS_KEY),cert:readFileSync(process.env.WSK_TLS_CERT)},(req,res)=>{
  if(req.url?.startsWith('/setup')) res.setHeader('Set-Cookie',[
    'wsk_plain=CANARY_COOKIE_PLAIN_SECRET; Path=/; Secure; HttpOnly; SameSite=None',
    'wsk_partitioned=CANARY_COOKIE_PARTITION_SECRET; Path=/; Secure; HttpOnly; SameSite=None; Partitioned'
  ]);
  res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end('<!doctype html><title>Cookie identity fixture</title><p>Local fixture</p>');
});
server.listen(4194,'127.0.0.1',()=>console.log('fixture ready'));
