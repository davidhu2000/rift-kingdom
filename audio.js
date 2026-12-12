'use strict';

const defaultSettings={
  sound:true,music:45,effects:70,voices:82,subtitles:true,weather:true,motion:true,cinematics:true,quality:'high',bars:'adaptive',
  camera:65,edge:false,classic:false,autosave:true,lighting:'theater',brightness:100,track:'auto',
};
function recall(key,fallback) {
  try{return JSON.parse(localStorage.getItem('riftline.2.'+key))??fallback;}
  catch{return fallback;}
}
function remember(key,value) {
  try{localStorage.setItem('riftline.2.'+key,JSON.stringify(value));return true;}
  catch{return false;}
}
let settings={...defaultSettings,...recall('settings',{})};
const score=[
  {name:'Under the Surface',bpm:82,bass:[38,38,34,34,41,41,36,33],notes:[0,7,12,14,15,14,12,7,0,7,12,19,17,15,14,10]},
  {name:'Slipstream',bpm:117,bass:[38,38,41,36,38,34,41,36],notes:[0,7,12,7,10,12,15,7,0,7,12,7,14,10,12,19]},
  {name:'Black Foundry',bpm:128,bass:[33,33,36,31,33,33,38,34],notes:[0,0,7,0,12,7,0,3,0,0,7,12,3,0,10,7]},
];
const audio={
  voice:$('voice'),priority:0,end:0,beat:0,track:-1,combat:0,throttle:{},
  unlock(){
    if(!settings.sound)return;
    if(!this.ctx){
      try{
        const c=this.ctx=new AudioContext();
        const compressor=c.createDynamicsCompressor();
        compressor.threshold.value=-14;compressor.ratio.value=7;
        compressor.connect(c.destination);
        this.fx=c.createGain();this.bus=c.createGain();
        this.fx.connect(compressor);this.bus.connect(compressor);
        const echo=c.createDelay(1),returnLevel=c.createGain();
        echo.delayTime.value=0.33;returnLevel.gain.value=0.22;
        this.bus.connect(echo);echo.connect(returnLevel);returnLevel.connect(compressor);
        this.hiss=c.createBuffer(1,c.sampleRate*2,c.sampleRate);
        const samples=this.hiss.getChannelData(0);
        for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
        this.next=c.currentTime;
        this.mix();
      }catch{this.ctx=null;return;}
    }
    if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
  },
  mix(){
    this.voice.volume=settings.sound?settings.voices/100:0;
    if(!this.ctx)return;
    const time=this.ctx.currentTime;
    this.fx.gain.setTargetAtTime(settings.sound?settings.effects/100:0,time,0.04);
    this.bus.gain.setTargetAtTime(settings.sound?settings.music/100*(this.priority?0.42:1):0,time,0.16);
  },
  mute(){
    settings.sound=!settings.sound;
    remember('settings',settings);
    if(settings.sound)this.unlock();
    this.mix();
    const btn=$('sound');
    btn.innerHTML=icon(settings.sound?'sound':'mute');
    btn.setAttribute('aria-pressed',settings.sound);
    for(const el of document.querySelectorAll('[data-go="sound"]'))el.innerHTML=icon(settings.sound?'sound':'mute');
  },
  speak(key,priority=2){
    if(!settings.sound||!settings.voices||!cues[key]||this.priority>priority||priority===1&&this.priority)return;
    const [offset,duration]=cues[key];
    this.priority=priority;this.end=offset+duration+0.08;
    this.voice.currentTime=offset;
    const sequence=this.sequence=(this.sequence||0)+1;
    this.voice.play().catch(()=>{if(this.sequence===sequence)this.stopVoice();});
    this.mix();
  },
  stopVoice(){
    this.priority=0;this.voice.pause();this.mix();
  },
  speakUnit(action,units){
    if(!units.length||performance.now()<this.replyAt)return;
    const lead=units[0];
    if(lead.building)return;
    const commander=types[lead.type].commander;
    if(commander!=null){
      this.replyAt=performance.now()+1400;
      this.speak('lead'+commander+(['move','fire'].includes(action)?action==='move'?1:2:0),1);return;
    }
    let key=action==='fire'?'fire':action==='stop'?'halt':action==='move'?'move':'choose';
    if(key==='choose'){
      if(lead.type==='engineer')key='tech';
      else if(lead.type==='spy')key='spy';
      else if(lead.domain==='air')key='air';
      else if(lead.domain==='sea')key='sea';
    }
    this.replyAt=performance.now()+1300;
    this.speak(key+(lead.side*3+Math.floor(Math.random()*3)),1);
  },
  // Synth voices for the score, interface and positional battlefield effects.
  note(shape,hz,end,duration,level,when=0,cutoff=0,attack=0.006,music=false,pan=0){
    const c=this.ctx,at=c.currentTime+Math.max(0,when),noise=shape==='noise';
    const src=noise?c.createBufferSource():c.createOscillator(),gain=c.createGain();
    if(noise){src.buffer=this.hiss;src.loop=true;}
    else{
      src.type=shape;
      src.frequency.setValueAtTime(hz,at);
      src.frequency.exponentialRampToValueAtTime(Math.max(end,8),at+duration);
    }
    let node=src;
    if(cutoff){
      const filter=c.createBiquadFilter();
      filter.type=noise?'bandpass':'lowpass';
      filter.frequency.value=cutoff;
      filter.Q.value=noise?0.7:1;
      node.connect(filter);node=filter;
    }
    gain.gain.setValueAtTime(0.0001,at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001,level),at+attack);
    gain.gain.exponentialRampToValueAtTime(0.0001,at+duration+0.01);
    node.connect(gain);node=gain;
    if(pan&&c.createStereoPanner){
      const p=c.createStereoPanner();p.pan.value=clamp(pan,-1,1);
      node.connect(p);node=p;
    }
    node.connect(music?this.bus:this.fx);
    src.start(at);src.stop(at+duration+0.04);
  },
  play(key,pan=0,intensity=1){
    if(!this.ctx||!settings.sound||!settings.effects)return;
    const t=this.ctx.currentTime;
    if((this.throttle[key]||0)>t)return;
    this.throttle[key]=t+({fire:0.055,heavy:0.08,impact:0.07,explode:0.09,hover:0.05}[key]||0.04);
    const pitch=0.9+Math.random()*0.2;
    const tone=(a,b,d,v,off=0,wave='sine',cut=0)=>this.note(wave,a*pitch,b*pitch,d,v*intensity,off,cut,0.004,false,pan);
    const noise=(f,d,v,off=0)=>tone(1,1,d,v,off,'noise',f);
    switch(key){
      case 'hover':tone(1170,940,0.058,0.035);noise(3600,0.038,0.05);break;
      case 'click':noise(2450,0.094,0.2);tone(510,1290,0.1,0.065);tone(164,73,0.2,0.17);break;
      case 'back':tone(660,240,0.17,0.095);noise(1500,0.13,0.065);break;
      case 'select':tone(670,750,0.08,0.046);tone(1120,1160,0.085,0.029,0.05);break;
      case 'move':tone(460,210,0.11,0.07);noise(2200,0.07,0.07);break;
      case 'warp':tone(250,1820,.48,.15,0,'triangle');tone(1890,92,.55,.14,.08);noise(3330,.74,.28);break;
      case 'arc':tone(920,86,.18,.09,0,'sawtooth',1380);noise(4300,.22,.19);noise(2520,.12,.14,.1);break;
      case 'ping':tone(1120,1040,0.3,0.09);tone(1430,1390,0.32,0.065,0.11);break;
      case 'error':tone(195,105,0.18,0.11,0,'triangle');tone(195,105,0.2,0.095,0.105,'triangle');break;
      case 'fire':tone(520,54,0.19,0.09,0,'sawtooth',1100);noise(2750,0.09,0.16);tone(135,54,0.18,0.16);break;
      case 'heavy':tone(215,32,0.37,0.28,0,'triangle');noise(550,0.45,0.53);tone(1620,63,0.2,0.09,0,'sawtooth',1800);noise(2900,0.082,0.23);break;
      case 'impact':noise(1500,0.23,0.17);tone(112,40,0.23,0.1);break;
      case 'explode':case 'surge':{
        const n=key==='surge'?2:1;
        noise(650,0.91*n,0.73);noise(220,1.8*n,0.85,0.045);noise(3900,0.28*n,0.28);tone(160,28,1.25*n,0.38);
        for(let i=0;i<4;i++)noise(450+i*690,0.44,0.14,Math.random()*0.47);
        break;
      }
      case 'built':case 'promote':case 'capture':case 'deposit':
        for(const [i,f] of [523,659,784].entries())tone(f,f,0.25,key==='deposit'?0.028:0.075,0.058*i,'triangle');break;
      case 'scan':case 'field':case 'drop':case 'strike':
        noise(860,1.4,0.34);tone(85,1500,1.38,0.17,0,'triangle');tone(923,23,1.64,0.16,0.12);break;
      case 'flyby':
        noise(385,1.8,.41);tone(90,275,1.7,.25,0,'sawtooth',740);
        noise(1600,1.5,.19,.85);tone(435,98,1.45,.24,1.1,'triangle');noise(170,2.2,.47,1.18);break;
      case 'launch':noise(820,1.3,0.2);tone(132,28,1.4,0.45);tone(540,60,0.55,0.125);break;
      case 'victory':case 'defeat':{
        const chord=key==='victory'?[38,45,54,57,62,69]:[36,43,51,48,39,36];
        chord.forEach((n,i)=>{const f=440*2**((n-69)/12);tone(f,f,2.4,0.15,0.16*i,'triangle');});break;
      }
    }
  },
  musicStep(song,index,when,beat){
    const n=index%16,bar=Math.floor(index/16)%16,root=song.bass[bar%8],metal=this.track===2;
    const tone=(pitch,d,v,wave='triangle',cut=0,attack=0.012,pan=0)=>{
      const hz=440*2**((pitch-69)/12);
      this.note(wave,hz,hz,d,v,when,cut,attack,true,pan);
    };
    const hit=(freq,d,v)=>this.note('noise',1,1,d,v,when,freq,0.003,true);
    const active=this.track!==0||bar>=8;
    if(!n){
      const minor=[33,38,41].includes(root);
      [0,7,minor?15:16,26].forEach((note,i)=>{
        tone(root+note,beat*21,0.085-i*0.012,'sawtooth',430+60*i,beat*2.5,i%2?-0.46:0.46);
        tone(root+note+0.08,beat*20,0.078-i*0.012,'triangle',680,beat*2.8,i%2?0.35:-0.35);
      });
      tone(root-12,beat*17,0.2,'sine',0,0.14);
    }
    if(n%4===0||active&&(n===3||n===10||metal&&n===7)){
      tone(root,beat*(active?2.9:6),active?0.19:0.09,metal?'sawtooth':'triangle',metal?320:620);
      if(active)tone(root+7,beat*2.25,0.07,'sawtooth',430);
    }
    if(index%2===0&&(bar%4!==0||n<8)||this.combat>0&&n===15){
      const pitch=root+song.notes[(n+Math.floor(bar/2)*3)%16]+(active?12:24);
      tone(pitch,beat*4.8,active?0.082:0.062,'triangle',1900,0.006,Math.sin(index*4)*0.55);
      tone(pitch+12,beat*2.5,0.019,'sine');
    }
    if(!active)return;
    if(n%8===0||n===6||this.combat>0&&[3,10,11,14].includes(n)){
      this.note('sine',163,38,0.42,0.39,when,0,0.003,true);
      hit(180,0.24,0.33);hit(3100,0.066,0.065);
    }
    if(n===4||n===12){hit(1600,0.28,0.21);hit(520,0.32,0.15);tone(51,0.26,0.11);}
    if(n%2||this.combat>0)hit(7800,n%4===3?0.18:0.08,0.038);
    if((bar%4===3||this.combat>0)&&[0,3,8,10,14].includes(n)){
      tone(root+12,beat*2.1,0.078,'sawtooth',1050);tone(root+19,beat*1.7,0.05,'sawtooth',1350);
    }
  },
  update(track){
    if(this.priority&&this.voice.currentTime>=this.end)this.stopVoice();
    if(!this.ctx||!settings.sound||!settings.music||this.ctx.state!=='running')return;
    if(settings.track!=='auto')track=+settings.track;
    const now=this.ctx.currentTime;
    if(this.track!==track){this.track=track;this.beat=0;this.next=now+0.05;}
    const song=score[track],beat=15/song.bpm;
    if(this.next<now-0.15)this.next=now;
    while(this.next<now+0.18){
      this.musicStep(song,this.beat++,this.next-now,beat);
      this.next+=beat;this.combat=Math.max(0,this.combat-beat);
    }
  },
};
$('voice').onended=()=>audio.stopVoice();
$('voice').ontimeupdate=()=>{if(audio.priority&&audio.voice.currentTime>=audio.end)audio.stopVoice();};
document.addEventListener('pointerdown',()=>audio.unlock(),true);
document.addEventListener('keydown',()=>audio.unlock(),true);
document.addEventListener('pointerover',e=>{if(e.target.closest('button')&&!e.target.closest('button').contains(e.relatedTarget))audio.play('hover');});
