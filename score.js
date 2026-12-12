'use strict';

// The four themes share a sixteen-step clock. Each eight-bar phrase has a
// different arrangement, leaving room for field audio between the big sections.
const score=[
  {name:'Under the Surface',bpm:82,tonic:38,
   roots:[0,-4,-7,-2,0,3,-4,-5],pulse:[0,7,12,14,15,19,14,12],
   melody:[[0,24,6],[7,31,4],[12,29,3],[18,26,5],[24,24,8],[36,19,6],[43,24,4],[48,22,10]]},
  {name:'Slipstream',bpm:117,tonic:38,
   roots:[0,0,-4,-2,5,3,-5,-2],pulse:[0,7,12,7,10,12,15,7],
   melody:[[0,24,5],[6,27,2],[8,31,7],[16,34,4],[20,31,3],[24,29,5],[30,27,5],[38,24,4],[44,19,3],[48,22,7],[56,26,3],[60,22,3]]},
  {name:'Black Foundry',bpm:128,tonic:33,
   roots:[0,0,3,5,0,0,-4,-5],pulse:[0,0,7,0,12,7,0,3],
   melody:[[0,12,5],[6,12,2],[8,19,3],[11,24,4],[18,15,3],[22,14,3],[28,12,4],[32,15,6],[39,22,2],[42,19,4],[48,17,6],[56,12,3],[60,19,3]]},
  {name:'Overload',bpm:142,tonic:35,
   roots:[0,-2,-4,3,0,-2,5,-5],pulse:[0,7,10,12,0,12,19,17],
   melody:[[0,24,3],[3,31,3],[6,34,2],[8,36,6],[14,38,5],[22,34,5],[28,29,3],[32,27,5],[38,31,5],[44,24,3],[48,26,4],[54,31,3],[60,22,3]]},
];

function instruments(ctx){
  const timbres={
    glass:[1,.08,.32,.018,.02,.09,.04,.008,.055],
    brass:[1,.75,.57,.43,.2,.24,.1,.13,.1,.06,.04,.025,.01],
    wire:[1,.17,.59,.12,.34,.055,.19,.07,.16,.05,.09,.045,.05,.025,.009],
    choir:[1,.27,.16,.19,.22,.33,.11,.065,.041,.03,.024,.019,.011],
  };
  const table={};
  for(const [name,peaks] of Object.entries(timbres)){
    table[name]=ctx.createPeriodicWave(new Float32Array(peaks.length+1),new Float32Array([0,...peaks]));
  }
  return table;
}

function playPhrase(mix,song,index,when,step){
  const n=index%16,bar=Math.floor(index/16)%64,section=bar>>3;
  const menu=mix.track===0,industrial=mix.track===2,raid=mix.track===3;
  const action=raid||!menu&&mix.combat>0;
  const drums=action||(menu?[2,3,5,6].includes(section):section!==4);
  const breakdown=!action&&(section===4||section===7&&bar%8>=4);
  const theme=action||[1,3,5,6].includes(section)||menu&&section===0;
  const change=section===2||section===5;
  const degree=song.roots[(bar+(change?4:0))%8],root=song.tonic+degree;
  const third=[0,5,-5,-7].includes(degree)?3:4;
  const note=(pitch,beats,v,wave='triangle',cut=0,rise=.008,pan=0,delay=0)=>{
    const hz=440*2**((pitch-69)/12);
    mix.note(wave,hz,hz,beats*step,v,when+delay,cut,rise,true,pan);
  };
  const drum=(freq,d,v,delay=0,pan=0)=>mix.note('noise',1,1,d,v,when+delay,freq,.003,true,pan);
  if(!n){
    const chord=[0,7,12+third,26];
    chord.forEach((interval,i)=>{
      const channel=i%2?.63:-.63;
      note(root+interval,20,.061-i*.007,'choir',610+i*185,step*2.3,channel);
      note(root+interval+.065,19,.038-i*.005,'wire',500+i*172,step*2.7,-channel);
    });
    note(root-12,19,.21,'sine',0,.12);
    if(bar%8===0){
      drum(6100,2.3,.108,0,-.36);drum(7500,2.5,.08,.036,.36);
      mix.note('sine',105,32,1.9,.31,when,0,.025,true);
    }
    if(!menu&&theme){
      note(root+12,10,.1,'brass',690,.12,-.34);
      note(root+19,8,.065,'wire',1060,.14,.36);
    }
  }
  if(!breakdown&&(n%4===0||drums&&[3,10,industrial?7:14].includes(n))){
    note(root,drums?2.9:5,drums?.18:.094,industrial?'wire':'triangle',industrial?416:620);
    if(drums)note(root+7,2,.057,'sawtooth',430);
  }
  if(!(n%2)&&(!theme||n<9)&&(!breakdown||n%8===0)){
    let v=song.pulse[(n/2+(bar%4)*3)%8];
    if(v===15||v===3)v+=third-3;
    note(root+v+(drums?12:24),4.2,theme?.044:.066,'triangle',1800,.012,Math.sin(index*4)*.55);
    note(root+v+24,2.5,.013,'glass',2150,.005,.41);
  }
  if(theme){
    const lead=song.melody.find(([beat])=>beat===index%64);
    if(lead){
      const [,offset,len]=lead;
      const pitch=song.tonic+offset+(section===6&&!raid?12:0);
      note(pitch,len+1,menu?.074:.094,menu?'glass':industrial?'brass':'wire',menu?2220:1510,.035,-.19);
      note(pitch+.072,len+.82,.061,industrial?'wire':'choir',1240,.048,.29,.019);
    }
  }
  if(!drums)return;
  if(n===0||n===8||n===6||action&&[3,10,11,14].includes(n)){
    mix.note('sine',167,38,.43,.37,when,0,.003,true);
    drum(180,.27,.27);drum(3200,.078,.056);
  }
  if(n===4||n===12){
    drum(1640,.28,.2);drum(450,.34,.16,.019);
    note(51,2.3,.099);
  }
  if(n%2||action)drum(8300,n%4===3?.17:.068,.033,0,(n%3-1)*.39);
  if((industrial||action||bar%4===3)&&[0,3,8,10,14].includes(n)){
    note(root+12,2,.055,'sawtooth',1240,.009,-.42);
    note(root+19,1.9,.043,'sawtooth',1160,.01,.32);
  }
  if(bar%8===7&&[7,10,12,13,14,15].includes(n)){
    const pitch=180-n*4.5;
    mix.note('sine',pitch,pitch*.5,.48,.24,when,0,.004,true,n/11-.98);
    drum(360,.31,.13);
  }
}

// Weather and vehicle texture live on their own gain bus. Only sounds inside
// the camera and the player's vision can reveal activity.
function sceneSound(mix,g,view){
  const now=mix.ctx.currentTime;
  const wind=(f,d,level,pan=0,rise=.5,delay=0)=>mix.note('noise',1,1,d,level,delay,f,rise,'ambient',pan);
  const hum=(f,end,d,level,pan=0,rise=.25,delay=0)=>mix.note('sine',f,end,d,level,delay,0,rise,'ambient',pan);
  if(now>=mix.nextScene){
    const pan=Math.random()*1.5-.75;
    mix.nextScene=now+1.7+Math.random()*.72;
    wind(210+Math.random()*100,4.5,.095,pan,1.38);
    switch(g.map){
      case 'junction':
        wind(3800,4,.082,-pan,.97);wind(1200,4.5,.093,pan,.71);
        if(Math.random()<.2){hum(85,34,2.3,.14,pan,.12);wind(182,2.8,.33,pan,.17);}
        break;
      case 'valley':
        wind(920,3.5,.066,pan,1.2);
        if(Math.random()<.28){
          hum(1740,2340,.15,.014,-pan,.016,.72);
          hum(2220,1690,.23,.017,-pan,.017,.94);
        }
        break;
      case 'hollow':
        for(const [i,hz] of [294,440,659,880].entries())hum(hz,hz*.995,3.6,.014,Math.sin(i*4+pan),.97,i*.29);
        break;
      case 'caldera':
        wind(98,4.8,.26,pan,1);hum(51,41,3.2,.056,pan,1.15);
        for(let i=0;i<7;i++)wind(1200+Math.random()*2600,.098,.07,-pan,.003,Math.random()*2.3);
        break;
      case 'frost':hum(265,329,3.8,.014,pan,1.3);wind(560,4.6,.13,pan,1.12);break;
      case 'basin':wind(480,4.2,.096,-pan,.62);wind(1530,2.9,.043,pan,1.6);break;
      default:{
        const surf=g.nav.terrain[indexAt(view.x,view.y)]===2?1:.59;
        wind(850,3.6,.185*surf,pan,1.12);
        wind(3400,3.8,.084*surf,-pan,1.05,.4);
        if(Math.random()<.22)hum(137,131,2.1,.044,pan,.33,.18);
      }
    }
  }
  if(now<mix.nextMotion||planner.active||replay?.paused)return;
  mix.nextMotion=now+.62;
  const lead=closest(view,g.actors,u=>u.moving&&!u.building&&!types[u.type].infantry&&view.onScreen(u)&&view.sees(g,u));
  if(!lead)return;
  const pan=clamp((lead.x-view.x)*view.scale*1.6/view.w,-1,1);
  if(fixedWing(lead)){
    wind(440,1.2,.135,pan,.28);
    hum(217,146,1.12,.028,pan);
    wind(1380,.98,.075,pan,.26,.14);
  }else if(lead.domain==='sea'||lead.domain==='hover'){
    wind(1680,.92,.095,pan,.22);hum(109,90,.96,.046,pan,.16);
  }else{
    const rev=54+lead.width*.36;
    mix.note('triangle',rev,rev*.91,.95,.065,0,210,.2,'ambient',pan);
    wind(248,1,.102,pan,.24);
  }
}
