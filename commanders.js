'use strict';

const doctrines={
  balanced:['Adaptive','Reads scouting reports and counters air, armor and fortified positions.'],
  rush:['Vanguard','Commits early to fast, frequent attacks with mobile units.'],
  fortify:['Stronghold','Favors extra defenses, then advances behind heavy walkers and siege crawlers.'],
  air:['Sky wing','Expands flight production and fields mixed squadrons early.'],
  spy:['Blackout','Sends cloaked infiltrators before an attack to interrupt power.'],
};
function requestHelp(g,player,ally,pos){
  const ai=ally.ai,name=cast[ally.commander][0];
  if(ai.help>g.time){g.message(player,'support',name+' · Regrouping for '+Math.ceil(ai.help-g.time)+'s',pos,3);return;}
  const patrol=g.list(ally.id).filter(u=>active(u)&&isFighter(u)&&!u.target&&!u.deployed&&u.order?.mode!=='enter'&&
    (!u.order||u.order.mode==='attackMove')&&g.nav.path(u,pos,u.domain).length).sort((a,b)=>dist2(a,pos)-dist2(b,pos)).slice(0,7);
  if(!patrol.length){g.message(player,'support',name+' · No reserves available',pos,4);return;}
  giveOrder(g,patrol,'attackMove',pos);
  ai.help=g.time+18;
  g.message(player,'support',name+' · Sending '+patrol.length+' to your marker',pos);
}
function scoutReport(g,t){
  const {ai,id}=t;
  if(t.difficulty==='story'||g.mission&&t.difficulty==='standard'&&g.time<110)return;
  let air=0,armor=0,towers=0;
  for(const u of g.actors){
    if(!active(u)||!g.hostile(id,u.team)||!g.visible(u,id))continue;
    if(fixedWing(u))air++;
    if(u.type==='vanguard'||u.type==='strider'||u.type==='titan')armor++;
    if(u.type==='tower'||u.type==='bunker'||u.type==='antiair')towers++;
  }
  // Retain a threat long enough to finish a build after losing sight of it.
  if(air>=2){
    if(!(ai.airUntil>g.time))ai.plan=Math.min(ai.plan,g.time+1.5);
    ai.airUntil=g.time+58;
  }
  if(armor>=4)ai.armorUntil=g.time+52;
  if(towers>=3)ai.fortsUntil=g.time+71;
}
function covertOrders(g,t,units,target){
  const {id,ai}=t;
  if(t.style!=='spy'||!t.ready.relay||cooperative(g.story.kind))return;
  if(g.time<ai.spyAt)return;
  const spy=units.find(u=>u.type==='spy'&&active(u)&&!u.order);
  if(!spy){
    if(t.credits>850&&!units.some(u=>u.type==='spy'||u.queue?.some(j=>j.type==='spy'))&&!g.train(id,'spy'))ai.spyAt=g.time+8;
    return;
  }
  const door=closest(spy,g.actors,v=>v.building&&g.hostile(id,v.team)&&!types[v.type].defense&&
    !types[v.type].strategic&&g.visible(v,id));
  if(door){
    giveOrder(g,[spy],'infiltrate',door,door);
    ai.spyAt=g.time+52;
  }else if(g.arena.islands&&!g.nav.path(spy,target).length){
    const boat=units.find(v=>v.type==='carrier'&&!v.landingSite&&carrying(v)<6&&near(v,t.home,600));
    if(boat){
      if(!carrying(boat))boat.embarkAt=g.time;
      giveOrder(g,[spy],'enter',boat,boat);
    }
  }else{
    const flank={x:target.x,y:clamp(target.y+(ai.wave%2?235:-235),85,HEIGHT-85)};
    giveOrder(g,[spy],'move',flank);
    ai.spyAt=g.time+3;
  }
}
// Computer players use the same economy, visibility, build ranges and orders
// as people. Their starting intelligence includes the other landing zones.
function computerBuild(g,t,type,focus){
  if(g.requirement(t.id,type))return false;
  const hubs=g.active(t.id,'hq');
  if(types[type].defense&&t.style==='fortify')hubs.push(...g.active(t.id,'depot'));
  const hub=closest(focus,hubs);
  if(!hub)return false;
  const dock=type==='dock',radius=dock?565:BUILD_RADIUS;
  const facing=Math.atan2(focus.y-hub.y,focus.x-hub.x);
  const preferred=types[type].defense?290:146;
  for(let n=0;n<270;n++){
    const a=facing+(n%2?-1:1)*(n%38)*0.166;
    const r=dock?radius-55*Math.floor(n/38):clamp(preferred+(n%7-3)*48,105,radius);
    const p={x:hub.x+Math.cos(a)*r,y:hub.y+Math.sin(a)*r};
    if(!g.placement(t.id,type,p)&&!g.build(t.id,type,p))return true;
  }
  return false;
}
function planBase(g,t,target,units) {
  const {id,ai}=t,naval=g.arena.islands,count=type=>units.filter(u=>u.type===type).length;
  const mode=modes[t.difficulty];
  if(g.time<ai.plan)return;
  ai.plan=g.time+mode.plan;
  const program=['plant','barracks','refinery','factory','relay','tower'];
  if(t.style==='air')program.push('hangar','plant','lab','hangar');
  if(t.style==='fortify')program.push('tower','antiair','plant','tower');
  if(naval)program.push('dock','hangar','antiair');
  if(t.style==='rush')program.push('factory');
  program.push('plant','lab','refinery','hangar','antiair','tower','plant','factory','nexus','tower','antiair');
  if(t.side&&!g.mission)program.splice(program.indexOf('nexus'),0,'forge');
  if(!t.online&&t.blackout<g.time||t.supply-t.demand<30&&count('plant')<5){
    if(!units.some(u=>u.type==='plant'&&!active(u)))computerBuild(g,t,'plant',t.home);
    return;
  }
  if(ai.airUntil>g.time&&count('antiair')<(t.difficulty==='standard'?2:3)&&computerBuild(g,t,'antiair',target))return;
  if(ai.armorUntil>g.time&&count('tower')<2&&computerBuild(g,t,'tower',target))return;
  const requests={};
  for(const type of program){
    requests[type]=(requests[type]||0)+1;
    if(count(type)>=requests[type])continue;
    if(type==='nexus'&&(!g.options.superpowers||g.mission||t.difficulty==='story'))continue;
    if(type==='dock'&&g.story.kind==='landing')continue;
    if(type==='refinery'&&count(type)&&t.credits<1500)continue;
    if(t.credits<types[type].cost)break;
    if(computerBuild(g,t,type,target))return;
  }
  if(t.cap-t.count<7&&t.cap<MAX_CAP)computerBuild(g,t,'barracks',target);
}
function aiProduce(g,t,units){
  const {id,ai}=t;
  if(g.time<ai.train)return;
  const mode=modes[t.difficulty];
  ai.train=g.time+mode.plan*0.62;
  const count=type=>units.filter(u=>u.type===type).length+units.reduce((n,u)=>n+(u.queue?.filter(j=>j.type===type).length||0),0);
  if(count('harvester')<Math.max(1,Math.min(4,(t.ready.refinery||0)+1)))g.train(id,'harvester');
  const technicians=g.options.mode==='control'&&g.arena.islands?2:1;
  if(count('engineer')<technicians&&g.actors.some(u=>types[u.type].strategic&&!g.allied(id,u.team)||u.broken))g.train(id,'engineer');
  const island=g.arena.islands,ready=t.ready;
  if(island&&ready.barracks&&ready.factory&&!count('carrier'))g.train(id,'carrier');
  const signature=commanders[t.commander][0];
  if(t.credits>2750&&!count(signature)&&(!g.mission||t.difficulty==='brutal'))g.train(id,signature);
  if(t.credits>1600&&ready.lab&&!units.find(u=>u.type==='lab'&&u.queue.length)){
    const tech=['drills','flux','armor','servos','optics','mastery'].find(k=>!t.tech[k]);
    if(tech)g.train(id,tech);
  }
  const ground=['vanguard','ranger','strider','skimmer','vanguard','wisp','ranger','siege','fighter','vanguard','strider','bomber'];
  const fleet=['fighter','cutter','bomber','fighter','cruiser','ranger','strider','bomber','sub','wisp','vanguard'];
  const roster=t.style==='air'?['fighter','ranger','fighter','bomber','wisp','fighter','vanguard','bomber']
    :island?fleet:t.style==='rush'?['skimmer','vanguard','ranger','vanguard','strider','fighter','wisp']
    :t.style==='fortify'?['strider','siege','vanguard','wisp','ranger','fighter','siege']:ground;
  const amount=(t.difficulty==='brutal'||t.credits>2100&&t.difficulty!=='story')?2:1;
  for(let n=0;n<amount;n++){
    if(t.count+t.queued>=t.cap||t.count>mode.size*5+8)break;
    if(n===0&&t.credits>900){
      const counter=ai.airUntil>g.time?(ready.hangar?'fighter':'ranger'):
        ai.armorUntil>g.time?'vanguard':ai.fortsUntil>g.time&&!island?'siege':null;
      if(counter&&!g.train(id,counter))continue;
    }
    if(t.credits>3500&&ready.lab&&!count('titan')&&!g.train(id,'titan'))continue;
    for(let i=0;i<roster.length;i++){
      const k=roster[ai.roster++%roster.length];
      if(t.credits<types[k].cost+(ready.factory?120:450)&&t.count>4)continue;
      if(g.train(id,k)==='')break;
    }
  }
}
function claimNeutral(g,t,units){
  if(t.ai.capture>g.time)return;
  t.ai.capture=g.time+12;
  const priorities=g.options.mode==='control'?['uplink','pump','depot']:['pump','uplink','depot'];
  const claimed=new Set(units.filter(u=>u.order?.mode==='capture').map(u=>u.order.id));
  for(const u of units){
    if(!active(u)||u.type!=='engineer'||u.order)continue;
    const crossing=closest(u,g.actors,b=>b.type==='bridge'&&b.broken&&!claimed.has(b.id));
    if(crossing){
      claimed.add(crossing.id);giveOrder(g,[u],'repair',crossing,crossing);continue;
    }
    let site;
    for(const type of priorities){
      site=closest(u,g.actors,b=>b.type===type&&!claimed.has(b.id)&&!g.allied(t.id,b.team)&&g.visible(b,t.id)&&
        !(g.mission&&g.story.targets.includes(b.id)&&b.team<0)&&g.nav.path(u,b).length);
      if(site)break;
    }
    if(g.options.mode==='control'&&g.arena.islands&&site?.type!=='uplink'&&near(u,t.home,720)){
      const remote=closest(u,g.actors,v=>v.type==='uplink'&&!claimed.has(v.id)&&!g.allied(t.id,v.team)&&g.visible(v,t.id));
      const ferry=units.find(v=>v.type==='carrier'&&!v.dropSite&&!v.landingSite&&carrying(v)<5&&near(v,t.home,650));
      if(remote&&ferry){
        claimed.add(remote.id);ferry.dropSite=remote.id;ferry.embarkAt=g.time;
        giveOrder(g,[u],'enter',ferry,ferry);continue;
      }
    }
    if(!site)continue;
    claimed.add(site.id);
    giveOrder(g,[u],'capture',site,site);
  }
}
function navalOrders(g,t,units,target){
  const id=t.id;
  for(const u of units){
    if(u.domain==='sea'&&!u.order){
      const dock=closest(u,g.actors,b=>b.type==='dock'&&g.hostile(id,b.team));
      const p=dock||centerOf(g.nav.nearest(target.x,target.y,'sea'));
      giveOrder(g,[u],'attackMove',p);
    }
    if(u.type!=='carrier'||!active(u))continue;
    const drop=g.get(u.dropSite);
    if(drop&&!u.landingSite){
      if(u.passengers.some(i=>g.get(i)?.type==='engineer')){
        const berth=g.nav.nearest(drop.x,drop.y,'land');
        if(berth>=0){
          u.landingSite=centerOf(berth);giveOrder(g,[u],'move',u.landingSite);
          continue;
        }
      }
      if(g.time-u.embarkAt<15)continue;
      u.dropSite=null;
    }
    if(u.landingSite){
      if(near(u,u.landingSite,105)||!u.order){
        const passengers=u.passengers.map(i=>g.get(i)).filter(Boolean);
        if(unload(g,u)){
          const team=passengers.filter(r=>!r.inside&&r.type!=='spy');
          giveOrder(g,team.filter(isFighter),'attackMove',drop||target);
          if(drop)giveOrder(g,team.filter(u=>u.type==='engineer'),'capture',drop,drop);
          u.dropSite=null;
          if(passengers.some(r=>r.type==='spy'))t.ai.spyAt=0;
          u.landingSite=null;
          giveOrder(g,[u],'move',t.home);
        }
      }
    }else if(carrying(u)>=4||carrying(u)&&g.time>u.embarkAt+28){
      const flank=t.ai.wave%2?235:-233;
      const p=g.arena.horizontal?{x:target.x+flank,y:target.y+(target.y<HEIGHT/2?218:-218)}:
        {x:target.x+(target.x<WIDTH/2?218:-218),y:target.y+flank};
      const cell=g.nav.nearest(p.x,p.y,'land');
      if(cell<0)continue;
      u.landingSite=centerOf(cell);
      giveOrder(g,[u],'move',u.landingSite);
    }else if(near(u,t.home,460)){
      const riders=units.filter(a=>canCarry(a,u)&&isFighter(a)&&!a.order&&!a.inside&&near(a,u,700)).slice(0,5-carrying(u));
      if(riders.length){
        if(!u.passengers.length)u.embarkAt=g.time;
        giveOrder(g,riders,'enter',u,u);
      }
    }
  }
}
function aiPowers(g,t,target,army){
  const id=t.id,ready=key=>t.powers[key]>=powers[key].cooldown&&g.powerOnline(t,key);
  if(ready('strike')&&g.story.kind!=='countdown'){
    if(ready('scan'))g.cast(id,'scan',target);
    g.cast(id,'strike',target);
  }
  if(ready('field')){
    const fighting=army.find(u=>u.hitAt>g.time-3&&u.target);
    if(fighting&&g.nearby(fighting,215).filter(u=>u.team===id).length>2)g.cast(id,'field',fighting);
  }
  if(ready('drop')&&army.some(u=>near(u,target,520))){
    const p=army.find(u=>near(u,target,490)&&g.nav.free(u.x,u.y));
    if(p)g.cast(id,'drop',p);
  }
}
function think(g,t){
  const {id,ai}=t;
  ai.think=g.time+1+(id%3)*0.08;
  if(t.raiders||t.out)return;
  const units=g.list(id),settings=modes[t.difficulty];
  const target=g.story.kind==='raid'?raidGoal(g).target:g.nearestEnemy(id,t.home)||closest(t.home,g.actors,u=>g.hostile(id,u.team)&&(u.building||u.type==='builder'))
    ||(g.story.kind==='survival'?g.teams[1].home:null);
  if(!target)return;
  for(const u of units)if(u.building&&u.hp<u.max*0.72&&t.credits>520)u.repair=true;
  scoutReport(g,t);
  planBase(g,t,target,units);
  covertOrders(g,t,units,target);
  aiProduce(g,t,units);
  claimNeutral(g,t,units);
  const army=units.filter(u=>isFighter(u)&&active(u)&&u.domain!=='sea'&&u.order?.mode!=='enter');
  aiPowers(g,t,target,army);
  const threat=closest(t.home,g.actors,u=>g.hostile(id,u.team)&&g.visible(u,id)&&isFighter(u)&&near(u,t.home,515));
  if(threat){
    for(const a of army)if(near(a,t.home,650)&&(!a.order||a.order.mode==='attackMove'&&!a.target))giveOrder(g,[a],'attackMove',threat);
  }
  if(g.arena.islands&&g.time>32)navalOrders(g,t,units,target);
  if(g.story.kind==='survival'||g.time<ai.attack)return;
  const island=g.arena.islands&&!g.nav.path(t.home,target).length;
  const available=army.filter(u=>!u.order&&!u.target&&(!island||['air','hover'].includes(u.domain)));
  const reserve=island||t.style==='rush'?0:settings.reserve+(t.style==='fortify'?2:0);
  if(available.length<=reserve){ai.attack=g.time+7;return;}
  const size=Math.min(available.length-reserve,settings.size+Math.floor(ai.wave*1.6));
  const squad=available.sort((a,b)=>dist2(a,target)-dist2(b,target)).slice(0,size);
  let objective=target;
  if(g.options.mode==='control'&&ai.wave%2===0){
    objective=closest(t.home,g.actors,u=>u.type==='uplink'&&g.hostile(id,u.team))||target;
  }else if(g.story.kind==='capture'&&g.get(g.story.targets[0])?.team===0)objective=g.get(g.story.targets[0]);
  else if(ai.wave%3===1&&!island){
    objective=closest(target,g.actors,u=>u.type==='refinery'&&g.hostile(id,u.team)&&g.visible(u,id))||target;
  }
  giveOrder(g,squad,'attackMove',objective);
  ai.wave++;ai.attack=g.time+settings.period*(t.style==='rush'?.69:1);
}
