// Run beside Riftline.html, or from a checkout after "node export.mjs".
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir=dirname(fileURLToPath(import.meta.url));
const standalone=join(dir,'Riftline.html');
const path=existsSync(standalone)?standalone:join(dir,'dist','Riftline.html');
if(!existsSync(path))throw Error('Place Riftline.html next to server.mjs or run node export.mjs first.');
const html=readFileSync(path);
const port=Number(process.env.PORT)||8765;
const network=Object.values(networkInterfaces()).flat().filter(a=>a.family==='IPv4'&&!a.internal);
const rooms=new Map();
function relay(room,id,body){
  for(const [user,stream] of room)if(user!==id&&!stream.destroyed)stream.write('data: '+body+'\n\n');
}
const server=createServer(async(req,res)=>{
  function answer(status,text=''){
    res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8'});
    res.end(text);
  }
  if(req.method==='GET'&&(req.url==='/'||req.url==='/Riftline.html')){
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':html.length,'Cache-Control':'no-cache'});
    res.end(html);return;
  }
  if(req.method==='GET'&&req.url==='/invite'){
    const local=['127.0.0.1','localhost'].includes(req.headers.host?.split(':')[0]);
    return answer(200,local&&!process.env.HOST&&network.length?'http://'+network[0].address+':'+port:'');
  }
  const route=/^\/rooms\/([A-Z2-9]{6})\/([A-Z2-9]{16})$/.exec(req.url);
  if(!route)return answer(404);
  if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)return answer(403);
  const [,code,id]=route;
  const room=rooms.get(code)||new Map();
  if(req.method==='GET'){
    if(room.size>=6||rooms.size>=32&&!rooms.has(code))return answer(429);
    rooms.set(code,room);
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store','Connection':'keep-alive'});
    res.write(': ready\n\n');
    room.set(id,res);
    const heartbeat=setInterval(()=>res.write(': connected\n\n'),12000);
    res.on('close',()=>{
      clearInterval(heartbeat);
      if(room.get(id)!==res)return;
      room.delete(id);
      if(!room.size)rooms.delete(code);
      else relay(room,id,JSON.stringify({type:'bye',from:id}));
    });
    return;
  }
  if(req.method!=='POST'||!room.has(id))return answer(403);
  try{
    req.setEncoding('utf8');
    let text='';
    for await(const chunk of req){
      text+=chunk;
      if(text.length>2000000)return answer(413);
    }
    const data=JSON.parse(text);
    relay(room,id,JSON.stringify({...data,from:id}));
    answer(204);
  }catch{answer(400);}
});
server.listen(port,process.env.HOST||'0.0.0.0',()=>{
  console.log('Riftline is ready. Use only on a trusted local network. Press Ctrl+C to stop.');
  console.log('On this computer    http://127.0.0.1:'+port);
  if(!process.env.HOST)for(const address of network)console.log('On other devices    http://'+address.address+':'+port);
});
