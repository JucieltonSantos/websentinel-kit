import https from 'node:https';
import {readFileSync} from 'node:fs';
const server = https.createServer({key:readFileSync(process.env.WSK_TLS_KEY),cert:readFileSync(process.env.WSK_TLS_CERT)},(req,res)=>{
  if (req.url?.startsWith('/redirect')) { res.writeHead(302,{location:'/final','x-canary':'CANARY_HEADER_SECRET'}); res.end(); return; }
  res.writeHead(200,{'content-type':'text/html','x-canary':'CANARY_HEADER_SECRET','set-cookie':'session=CANARY_COOKIE_SECRET; Secure; HttpOnly; Path=/'});
  res.end('<!doctype html><title>Local fixture</title><p>Identity fixture</p>');
});
server.listen(4194,'127.0.0.1',()=>console.log('fixture ready'));
