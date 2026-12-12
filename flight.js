'use strict';

// Lightweight 3D models for wings in flight. Bake each heading and roll into
// a small transparent tile on demand, then share it across the whole squadron.
const vehicleFrames=new Map(),flightMeshes=new Map();
function airframe(type,side){
  const id=type+side;
  if(flightMeshes.has(id))return flightMeshes.get(id);
  const bomber=type==='bomber',ray=type==='manta',fast=!bomber&&!ray;
  const skin=side?0x615c5b:0xe0dfd4,paint=side?0xcf2718:0x1c54b6;
  const flank=side?0x8e1d13:0x153777,metal=0x798490,carbon=0x313745,edge=0x171e2a;
  const window=side?0xff6815:0x0583ac,lit=side?0xffaf45:0x54ebff;
  const parts=[],vents=[];
  function panel(color,...v){
    for(let i=1;i<v.length-1;i++)parts.push([color,v[0],v[i],v[i+1]]);
  }
  // Each section measures distance along the hull, half span, keel and ridge.
  function hull(offset,sections){
    let prev;
    for(const [x,w,b,t,c=skin] of sections){
      const next=[
        [x,offset-w*.55,t],[x,offset+w*.55,t],[x,offset+w,b+(t-b)*.49],
        [x,offset+w*.78,b],[x,offset-w*.78,b],[x,offset-w,b+(t-b)*.49],
      ];
      if(prev)for(let i=0;i<6;i++){
        const j=(i+1)%6;
        panel(i===3?carbon:i===2||i===4?metal:c,prev[i],prev[j],next[j],next[i]);
      }
      else panel(edge,...next);
      prev=next;
    }
    panel(metal,...prev);
  }
  const span=ray?53:bomber?49:side?42:38;
  for(const s of [-1,1]){
    // Swept planform with an armored leading edge, flaps and luminous tips.
    const wing=(color,...points)=>panel(color,...points.map(([x,y,z])=>[x,y*s,z]));
    const a=[ray?34:bomber?29:side?14:22,3,3],b=[ray?0:bomber?-15:side?-9:-21,span,0];
    const c=[ray?-25:bomber?-25:-27,span-2,0],d=[-34,4,0];
    const root=[-7,8,5],tip=[b[0]-1,span-6,2.5];
    wing(carbon,a,b,c,d);wing(metal,a,b,[b[0],span,-2],[a[0],3,0]);
    wing(paint,a,b,tip,root);wing(skin,root,tip,c,d);wing(flank,tip,b,c);
    wing(skin,[a[0]-5,6,4.1],[b[0]+4,span-7,2.1],[b[0]+2,span-6,2.5],[-1,11,5]);
    wing(paint,[-9,12,5.2],tip,[c[0],span-6,1],[-26,15,3]);
    wing(flank,[-20,18,3.72],[c[0]+2,span-7,2],[c[0],span-6,1],[-26,15,3.2]);
    wing(lit,[b[0]+2.5,span-3,2.2],[b[0],span+1,1.4],[c[0],span-2,1.5],[c[0]+3,span-5,1.7]);
    wing(0xffad2e,[-9,16,5.6],[-16,25,5.1],[-18,25,5.1],[-11,16,5.6]);
    if(side&&!ray){
      wing(metal,[1,22,2.7],[-10,span,2],[-12,span-4,2.6],[-4,20,4]);
      wing(paint,[-11,span-2,2],[-19,span-1,1.5],[-28,span+3,5],[-12,span+2,4]);
    }
    for(let j=0;j<4;j++){
      const k=17+j*2.4;
      wing(flank,[-16,k,4.34],[-16,k+1,4.34],[-23,k+1,3.5],[-23,k,3.5]);
    }
    if(ray){
      wing(paint,[6,38,3],[15,49,7],[-24,52,2],[-32,42,4]);
      wing(lit,[12,48,7],[15,49,7],[-24,52,2],[-19,50,3]);
    }
    const y=(bomber?15:ray?18:10)*s;
    for(const k of bomber?[y,y*1.72]:[y]){
      const a=Math.abs(k)>20?-2:0,w=bomber?6.1:5.4;
      hull(k,[[-40+a,w*.74,-2,4],[-37+a,w*.85,-3,5,carbon],[-35+a,w,-4,6,lit],
        [-31+a,w,-4,6,carbon],[-30+a,w,-4,6,metal],[-28+a,w,-4,6,edge],
        [-23+a,w,-4,7,metal],[-21+a,w,-4,7,edge],[-16+a,w,-4,8,paint],[-8+a,w,-4,8,paint],
        [-6+a,w,-4,8,flank],[2+a,w,-4,8,skin],[6+a,w*.9,-4,6,paint],[9+a,w*.85,-3,6,edge]]);
      vents.push([-40+a,k,1]);
      for(let i=0;i<3;i++)panel(carbon,[-22+i*3+a,k-2,8.4],[-22+i*3+a,k+2,8.4],[-20+i*3+a,k+2,8.4],[-20+i*3+a,k-2,8.4]);
    }
    const yy=Math.abs(y);
    if(!ray){
      wing(skin,[-26,yy,-2],[-30,yy+13,4],[-42,yy+17,4],[-36,yy,2]);
      const fin=[-38,yy+7,fast?19:15];
      wing(side?paint:0x164792,[-12,yy,6],[-31,yy+6,fin[2]],fin,[-32,yy,4]);
      wing(metal,[-31,yy+6,fin[2]],[-31,yy+6.9,fin[2]-1],[-12,yy+1,6],[-12,yy,6]);
      wing(0xffb838,[-30,yy+5.6,fin[2]-1],[-31,yy+6,fin[2]],fin,[-37,yy+6,fin[2]-1.7]);
    }
  }
  const w=bomber?11:ray?10:7.4,nose=bomber?42:ray?36:53;
  hull(0,[[-37,1,0,1],[-25,w,-5,6,paint],[-19,w,-5,7,carbon],[-16,w,-5,7,metal],
    [-14,w,-5,7,carbon],[-5,w,-6,9,skin],[2,w*.94,-6,10,paint],[6,w*.94,-6,10,flank],
    [15,w*.9,-6,9,skin],[25,w*.77,-5,7,skin],[nose-8,w*.34,-2,4,skin],
    [nose-6,w*.26,-2,3,paint],[nose,.3,0,1,skin]]);
  hull(0,[[2,.7,8,9],[8,w*.59,7,13,edge],[11,w*.62,7,14,metal],
    [16,w*.6,7,14,window],[19,w*.55,7,13,lit],[25,w*.42,6,10,window],[29,.2,5,6,edge]]);
  for(const s of [-1,1])panel(paint,[25,s*w*.7,6],[8,s*w*.7,10],[16,s*w*.88,7.5],[nose-5,s,3]);
  flightMeshes.set(id,{parts,vents});
  return flightMeshes.get(id);
}

const tileSize=240,tileRadius=tileSize/2;
function vehicleFrame(u,yaw,roll=0){
  const turn=(Math.round(yaw*16/Math.PI)%32+32)%32,bank=Math.round(roll*3);
  const key=u.type+'-'+u.side+'-'+turn+'-'+bank;
  if(vehicleFrames.has(key))return vehicleFrames.get(key);
  const {parts,vents=[]}=fixedWing(u)?airframe(u.type,u.side):fleetModel(u.type,u.side);
  const a=turn*Math.PI/16,r=bank/3;
  const c=Math.cos(a),s=Math.sin(a),cr=Math.cos(r),sr=Math.sin(r);
  function project([x,y,z]){
    const across=y*cr-z*sr,up=y*sr+z*cr,along=x*s+across*c;
    return [tileRadius+2*(x*c-across*s),tileRadius+2*(along*.7-up*.714),2*(along*.714+up*.7)];
  }
  const tile=surface(tileSize,tileSize),ctx=tile.getContext('2d');
  const pixels=ctx.createImageData(tileSize,tileSize),rgba=pixels.data;
  const z=new Float32Array(tileSize*tileSize).fill(-Infinity);
  for(const [color,A,B,C] of parts){
    const [x,y,h]=project(A),[bx,by,bh]=project(B),[cx,cy,ch]=project(C);
    const dx=bx-x,dy=by-y,dz=bh-h,ex=cx-x,ey=cy-y,ez=ch-h;
    const det=dx*ey-dy*ex;
    if(Math.abs(det)<.02)continue;
    const left=Math.max(0,Math.floor(Math.min(x,bx,cx))),right=Math.min(tileSize-1,Math.ceil(Math.max(x,bx,cx)));
    const top=Math.max(0,Math.floor(Math.min(y,by,cy))),bottom=Math.min(tileSize-1,Math.ceil(Math.max(y,by,cy)));
    const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez;
    const diffuse=Math.sign(det)*(-.51*nx-.74*ny+.44*det)/Math.hypot(nx,ny,det);
    const gloss=Math.max(0,diffuse)**18;
    const light=color===0xffaf45||color===0x54ebff?1.25:.71+.43*diffuse;
    const red=(color>>16)*light+46*gloss,green=((color>>8)&255)*light+55*gloss,blue=(color&255)*light+62*gloss+6;
    for(let py=top;py<=bottom;py++)for(let px=left;px<=right;px++){
      const d=((px-x)*ey-(py-y)*ex)/det,e=((py-y)*dx-(px-x)*dy)/det;
      if(d<-.001||e<-.001||d+e>1.001)continue;
      const index=py*tileSize+px,depth=h+d*dz+e*ez;
      if(depth<z[index])continue;
      z[index]=depth;
      const i=index*4;
      rgba[i]=red;rgba[i+1]=green;rgba[i+2]=blue;rgba[i+3]=255;
    }
  }
  // Fine silhouette and contact shading where hull sections overlap.
  for(let i=tileSize;i<z.length-tileSize;i++)if(z[i]!==-Infinity){
    const base=4*i;
    const gap=Math.max(z[i-1],z[i+1],z[i+tileSize],z[i-tileSize])-z[i];
    const outer=Math.min(z[i-1],z[i+1],z[i+tileSize],z[i-tileSize])===-Infinity;
    // Nearby higher surfaces shade the deck. Brighten edges facing the sky.
    const near=Math.max(z[i-3],z[i-tileSize*3],z[i-tileSize*2-2])-z[i];
    const ridge=z[i]-Math.min(z[i-1],z[i-tileSize]);
    const light=outer?.36:gap>4?.56:near>5?.73:ridge>2.2?1.21:1;
    const grain=Math.imul(i^i>>>5,0x77c9521d)>>>28;
    for(let k=0;k<3;k++)rgba[base+k]=rgba[base+k]*light+grain*.63-4;
  }
  ctx.putImageData(pixels,0,0);
  const shadow=surface(80,80),shade=shadow.getContext('2d');
  shade.drawImage(tile,0,0,80,80);
  shade.globalCompositeOperation='source-in';shade.fillStyle='#07131b';shade.fillRect(0,0,80,80);
  const frame={tile,shadow,tails:vents.map(project)};
  if(vehicleFrames.size>144)vehicleFrames.delete(vehicleFrames.keys().next().value);
  vehicleFrames.set(key,frame);
  return frame;
}

// Keep the smoothing state out of save files and deterministic replays.
const flying=new WeakMap();
function prepareFlight(u,dt){
  const want=u.heading??(u.facing===1?.58:Math.PI-.58);
  const f=flying.get(u)||{yaw:want,roll:0,trail:[]};
  const delta=Math.atan2(Math.sin(want-f.yaw),Math.cos(want-f.yaw));
  const turn=clamp(delta,-dt*4.9,dt*4.9);
  f.yaw+=turn;
  f.roll+=(clamp(turn/Math.max(dt,.001)*-.29,-.63,.63)-f.roll)*Math.min(1,dt*5);
  f.frame=vehicleFrame(u,f.yaw,f.roll);
  f.size=u.width*1.28;
  flying.set(u,f);
  return f;
}
function drawAircraft(ctx,u,time){
  const f=flying.get(u),color=pulseColors[u.side];
  const {tile,tails}=f.frame,y=u.y-heightOf(u,time)-10,w=f.size;
  const high=settings.quality!=='low';
  if(u.moving&&high){
    const old=f.trail[0];
    if(!old||time-old.t>.032){
      const tips=tails.map(([a,b])=>[u.x+(a/tileSize-.5)*w,y+(b/tileSize-.5)*w]);
      f.trail.unshift({tips,t:time});
    }
  }
  while(f.trail.length&&time-f.trail.at(-1).t>.46)f.trail.pop();
  if(high){
    for(let j=0;j<tails.length;j++){
      const [a,b]=tails[j];
      const tx=u.x+(a/tileSize-.5)*w,ty=y+(b/tileSize-.5)*w;
      let x=tx,z=ty;
      for(const point of f.trail){
        const [nx,ny]=point.tips[j],heat=1-(time-point.t)/.46;
        ctx.globalAlpha=heat*.68;
        line(ctx,x,z,nx,ny,color,2+heat*2);
        if(heat>.6)line(ctx,x,z,nx,ny,'#fffdea',1.7);
        x=nx;z=ny;
      }
      ctx.globalAlpha=1;
      light(ctx,tx,ty,u.moving?15:7,color,u.moving?.92:.55);
    }
  }
  ctx.translate(u.x,y);
  ctx.drawImage(scaled(tile,w*1.6),-w/2,-w/2,w,w);
  if(u.moving&&high){
    for(const [a,b] of tails){
      const x=(a/tileSize-.5)*w,ty=(b/tileSize-.5)*w;
      light(ctx,x,ty,7+Math.sin(time*35+u.id)*1.7,color,.85);
    }
  }
}
