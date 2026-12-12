'use strict';

// Computer players use the same economy, visibility, build ranges and orders
// as people. Their starting intelligence includes the other landing zones.
function computerBuild(g,t,type,focus){
  if(g.requirement(t.id,type))return false;
  const hub=closest(focus,g.active(t.id,'hq'));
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
  const {id,ai}=t,naval=g.map==='sound',count=type=>units.filter(u=>u.type===type).length;
  const mode=modes[g.options.difficulty];
  if(g.time<ai.plan)return;
  ai.plan=g.time+mode.plan;
  const program=['plant','barracks','refinery','factory','relay','tower'];
  if(naval)program.push('dock','hangar','antiair');
  program.push('plant','lab','refinery','hangar','antiair','tower','plant','factory','nexus','tower','antiair');
  if(t.side&&!g.mission)program.splice(program.indexOf('nexus'),0,'forge');
  if(!t.online&&t.blackout<g.time||t.supply-t.demand<30&&count('plant')<5){
    if(!units.some(u=>u.type==='plant'&&!active(u)))computerBuild(g,t,'plant',t.home);
    return;
  }
  const requests={};
  for(const type of program){
    requests[type]=(requests[type]||0)+1;
    if(count(type)>=requests[type])continue;
    if(type==='nexus'&&(!g.options.superpowers||g.mission||g.options.difficulty==='story'))continue;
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
  const mode=modes[g.options.difficulty];
  ai.train=g.time+mode.plan*0.62;
  const count=type=>units.filter(u=>u.type===type).length+units.reduce((n,u)=>n+(u.queue?.filter(j=>j.type===type).length||0),0);
  if(count('harvester')<Math.max(1,Math.min(4,(t.ready.refinery||0)+1)))g.train(id,'harvester');
  if(!count('engineer')&&g.actors.some(u=>types[u.type].strategic&&!g.allied(id,u.team)))g.train(id,'engineer');
  const island=g.map==='sound',ready=t.ready;
  if(island&&ready.barracks&&ready.factory&&!count('carrier'))g.train(id,'carrier');
  const signature=commanders[t.commander][0];
  if(t.credits>2750&&!count(signature)&&(!g.mission||g.options.difficulty==='brutal'))g.train(id,signature);
  if(t.credits>1600&&ready.lab&&!units.find(u=>u.type==='lab'&&u.queue.length)){
    const tech=['drills','flux','armor','servos','optics','mastery'].find(k=>!t.tech[k]);
    if(tech)g.train(id,tech);
  }
  const ground=['vanguard','ranger','strider','skimmer','vanguard','wisp','ranger','siege','fighter','vanguard','strider','bomber'];
  const fleet=['fighter','cutter','bomber','fighter','cruiser','ranger','strider','bomber','sub','wisp','vanguard'];
  const roster=island?fleet:ground;
  const amount=(g.options.difficulty==='brutal'||t.credits>2100&&g.options.difficulty!=='story')?2:1;
  for(let n=0;n<amount;n++){
    if(t.count+t.queued>=t.cap||t.count>mode.size*5+8)break;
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
    let site;
    for(const type of priorities){
      site=closest(u,g.actors,b=>b.type===type&&!claimed.has(b.id)&&!g.allied(t.id,b.team)&&g.visible(b,t.id)&&
        !(g.mission&&g.story.targets.includes(b.id)&&b.team<0)&&g.nav.path(u,b).length);
      if(site)break;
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
      const x=target.x<WIDTH/2?1100:1910;
      const p=dock||{x,y:target.y};
      giveOrder(g,[u],'attackMove',p);
    }
    if(u.type!=='carrier'||!active(u))continue;
    if(u.landingSite){
      if(near(u,u.landingSite,105)||!u.order){
        const passengers=u.passengers.map(i=>g.get(i)).filter(Boolean);
        if(unload(g,u)){
          giveOrder(g,passengers,'attackMove',target);
          u.landingSite=null;
          giveOrder(g,[u],'move',t.home);
        }
      }
    }else if(carrying(u)>=4||carrying(u)&&g.time>u.embarkAt+28){
      const p={x:target.x+(target.x<WIDTH/2?218:-218),y:target.y+(t.ai.wave%2?235:-233)};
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
  const units=g.list(id),settings=modes[g.options.difficulty];
  const target=g.nearestEnemy(id,t.home)||closest(t.home,g.actors,u=>g.hostile(id,u.team)&&(u.building||u.type==='builder'))
    ||(g.story.kind==='survival'?g.teams[1].home:null);
  if(!target)return;
  for(const u of units)if(u.building&&u.hp<u.max*0.72&&t.credits>520)u.repair=true;
  planBase(g,t,target,units);
  aiProduce(g,t,units);
  claimNeutral(g,t,units);
  const army=units.filter(u=>isFighter(u)&&active(u)&&u.domain!=='sea'&&u.order?.mode!=='enter');
  aiPowers(g,t,target,army);
  const threat=closest(t.home,g.actors,u=>g.hostile(id,u.team)&&g.visible(u,id)&&isFighter(u)&&near(u,t.home,515));
  if(threat){
    for(const a of army)if(near(a,t.home,650)&&(!a.order||a.order.mode==='attackMove'&&!a.target))giveOrder(g,[a],'attackMove',threat);
  }
  if(g.map==='sound'&&g.time>32)navalOrders(g,t,units,target);
  if(g.story.kind==='survival'||g.time<ai.attack)return;
  const island=g.map==='sound';
  const available=army.filter(u=>!u.order&&!u.target&&(!island||['air','hover'].includes(u.domain)));
  const reserve=island?0:settings.reserve;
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
  ai.wave++;ai.attack=g.time+settings.period;
}
