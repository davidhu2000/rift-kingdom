'use strict';

const saveSlots=['auto','quick',1,2,3];
let game=null,view=null,seat=0,replay=null,groupLog=[],speed=1,lastSave=0,waitingEnd=false,pauseForInfo=false;
let accumulator=0,lastFrame=0,hudAt=0,radioUntil=0,lastEvent=null;
const ui={selected:new Set(),groups:new Map(),hover:null,pointer:null,box:null,tab:'base',action:null,build:null,power:null};
const playing=()=>!!game&&shell.hidden;
const selected=()=>[...ui.selected].map(id=>game.get(id)).filter(u=>u&&u.hp>0&&!u.inside);
const compact=()=>matchMedia('(max-width:800px),(max-height:540px)').matches;
const titleFor=g=>g.mission?.name||maps[g.map].name+' · '+rulesets[g.options.mode][0];

function latestSave(){
  return saveSlots.map(slot=>({slot,time:recall('slot-'+slot+'-meta',null)?.at})).filter(s=>s.time).sort((a,b)=>b.time-a.time)[0]?.slot;
}
function saveSlot(slot,quiet=false){
  if(!game||game.result||net.active||replay)return false;
  const camera={x:view.x,y:view.y,scale:view.scale/view.normal};
  const data={version:2,state:game.exportState(),log:groupLog,camera,groups:[...ui.groups],selection:[...ui.selected],speed};
  const meta={name:titleFor(game),map:game.map,at:Date.now(),when:new Date().toLocaleString(),time:game.time};
  if(!remember('slot-'+slot,data)||!remember('slot-'+slot+'-meta',meta)){
    if(!quiet)toast('Storage full or disabled. This save was not written.');
    return false;
  }
  lastSave=game.time;
  if(!quiet){toast('Battle saved');audio.speak('saved');}
  return true;
}
function loadSlot(slot){
  const saved=recall('slot-'+slot,null);
  if(!saved||saved.version!==2){toast('This save is unavailable.');return;}
  beginGame(saved.state.options,saved);
}
function storeDebrief(){
  const t=game.teams[seat],win=t.alliance===game.result.alliance;
  const meta={name:titleFor(game),map:game.map,time:game.time,when:new Date().toLocaleString(),win};
  profile.matches++;profile.victories+=Number(win);
  profile.kills+=t.kills;profile.lost+=t.lost;profile.mined+=t.mined;profile.seconds+=game.time;
  profile.history.unshift(meta);profile.history.length=Math.min(20,profile.history.length);
  const mission=game.options.mission;
  if(win&&game.mission){
    const prev=profile.completed[mission];
    profile.completed[mission]={time:Math.min(game.time,prev?.time??Infinity),bonus:prev?.bonus||game.result.bonus};
    if(mission%4!==3)remember('mission',mission+1);
  }
  remember('profile',profile);
  if(!net.active){
    const item={...meta,options:game.options,log:groupLog,frames:game.frame};
    const videos=recall('replays',[]);videos.unshift(item);
    if(!remember('replays',videos.slice(0,4))&&!remember('replays',[item]))toast('Storage full. Replay unavailable.');
  }
}
function replayEntries(){
  const list=recall('replays',[]);
  if(!list.length)return '<p>Complete a single-player battle to watch it here. The last four are kept on this device.</p>';
  return '<div class="slots">'+list.map((v,i)=>'<article class="slot">'+figure(v.map,240,145)+'<section><small>'+(v.win?'Victory':'Defeat')+'</small><b>'+escapeText(v.name)+'</b><p>'+escapeText(v.when)+' · '+timing(v.time)+'</p></section>'+go('watch-'+i,'Watch','play','outline')+'</article>').join('')+'</div>';
}
function watchReplay(id){
  const data=recall('replays',[])[id];
  if(data)beginGame(data.options,null,{...data,cursor:0,paused:false});
  else toast('Replay unavailable');
}
function endGame(){
  if(waitingEnd||!game?.result)return;
  waitingEnd=true;
  const won=game.result.alliance===game.teams[seat].alliance;
  if(!replay)storeDebrief();
  renderScreen('debrief');
  audio.stopVoice();audio.play(won?'victory':'defeat');
  audio.speak(won&&game.mission?'end'+game.options.mission:won?'win':'defeat',5);
}
function mainMenu(){
  if(net.active||net.room)net.close();
  audio.stopVoice();
  if(game)resetInput();
  game=null;replay=null;seat=0;
  $('game').hidden=true;
  document.title='Riftline · The Fracture War';
  document.body.classList.remove('film');
  renderScreen('main');
}
function resumeGame(){
  if(!game||game.result)return;
  pauseForInfo=false;shell.hidden=true;screenPage='';
  lastFrame=performance.now();view.resize();
}
function beginGame(options,saved=null,playback=null,networkSeat=0){
  seat=networkSeat;replay=playback;
  const settingsForBattle={...options,seed:options.seed??Math.floor(Math.random()*2**31)+1};
  audio.stopVoice();audio.play('launch');
  groupLog=saved?.log||[];speed=saved?.speed||1;accumulator=0;lastFrame=0;waitingEnd=false;
  game=new Match(settingsForBattle,onGameEvent,saved?.state);
  lastSave=game.time;radioUntil=0;lastEvent=null;
  document.title=titleFor(game)+' · Riftline';
  document.body.classList.remove('film');
  $('game').hidden=false;
  $('game').style.setProperty('--team',factions[game.teams[seat].side].color);
  shell.hidden=true;screenPage='';
  $('messages').replaceChildren();$('radio').hidden=true;$('chat-log').replaceChildren();
  $('chat-log').hidden=!net.active;$('chat').hidden=!net.active;$('chat-form').hidden=true;
  $('speed').disabled=net.active;
  $('replay-bar').hidden=!replay;
  $('convoy').hidden=game.story.kind!=='convoy';
  if(!view)view=new Battlefield(pictures);
  view.resize();view.setMap(game,seat);view.home();
  resetInput();ui.groups=new Map(saved?.groups||[]);ui.hover=null;ui.pointer=null;
  if(saved?.camera){
    view.scale=clamp(saved.camera.scale*view.normal,view.fit,view.normal*2.65);
    view.center(saved.camera.x,saved.camera.y);
  }
  ui.selected=new Set(saved?.selection||game.list(seat,'vanguard').map(u=>u.id));
  $('map-name').textContent=maps[game.map].name;
  tab('base',false);renderGroups();updateHud(true);
  if(!saved&&game.mission)radio('start'+game.options.mission);
  else if(!saved)audio.speak('ready');
  if(playback)updateReplayBar();
}
function dispatch(cmd){
  if(!game||game.result||replay)return false;
  if(net.active){net.sendCommand(cmd);return true;}
  const error=game.command(seat,cmd);
  groupLog.push([game.frame,cmd]);
  if(error){failure(error);return false;}
  hudAt=0;return true;
}
function simulationStep(){
  if(replay){
    while(replay.cursor<replay.log.length&&replay.log[replay.cursor][0]<=game.frame){
      game.command(0,replay.log[replay.cursor++][1]);
    }
  }
  if(net.active)net.advance();
  else game.tick();
  if(replay&&game.frame>=replay.frames&&!game.result)game.finish(replay.win?0:1,'Recording complete.');
}
function frame(now){
  const dt=Math.min(0.2,Math.max(0,(now-(lastFrame||now))/1000));
  lastFrame=now;
  audio.update(game?game.teams[seat].side+1:0);
  if(playing()||net.active&&game){
    if(!replay?.paused){
      accumulator+=dt*speed;
      while(accumulator>=STEP&&!game.result){
        simulationStep();accumulator-=STEP;
      }
    }
    if(game.result)endGame();
    if(playing()){
      panCamera(dt);view.render(game,ui,dt);
      if(now>=hudAt){updateHud();hudAt=now+125;}
      if(!net.active&&!replay&&settings.autosave&&game.time-lastSave>=60){
        lastSave=game.time;saveSlot('auto',true);
      }
    }
  }else if(!game)drawSky(now/1000);
  requestAnimationFrame(frame);
}

async function boot(){
  try{
    await loadArt();
    applySettings();
    audio.mix();
    renderScreen('main');
    if(location.hash.startsWith('#join='))renderScreen('multiplayer');
    $('boot').hidden=true;
    requestAnimationFrame(frame);
  }catch(err){
    console.error(err);$('boot').querySelector('small').textContent='Loading failed · '+err.message;
  }
}
window.addEventListener('DOMContentLoaded',boot);
