'use strict';

// Co-operative raids share the simulation, commands and win state in both
// solo and network matches. A shield phase precedes the moving encounter.
const raidComms = {
  tideStart: [
    5,
    'Xuanwu once kept these channels clear. Now it floods the villages. Disable both pylons to break its shield.',
  ],
  crownStart: [
    4,
    'Meridian left Taotie running when they stripped this mine. Cut the two crystal pylons before it eats the valley.',
  ],
  raidFirst: [2, 'One pylon down. I can see straight through to the second one.'],
  tideOpen: [5, 'The shield is gone. Xuanwu is on the move. Keep clear of those blue wakes.'],
  crownOpen: [4, 'There it goes. Taotie is awake. Move your squads out of the marked zones.'],
  raidHalf: [3, 'It is calling in reserves. Finish this before they overrun the base.'],
  tideFinal: [5, 'The current is breaking up. Watch for a second wave.'],
  crownFinal: [4, 'The crystal is fracturing. We have it now. Keep moving.'],
  raidTime: [1, 'One minute before overload. Give it everything you have.'],
  raidWin: [2, 'The council has the controls again. First round at the dock is on me.'],
  raidLoss: [3, 'The network is lost. Pull everyone back.'],
};
const raidType = arena => (arena.islands ? 'tidemother' : 'crown');
const raidName = arena => types[raidType(arena)].name;
const raidInfo = arena =>
  arena.islands
    ? 'Sink both tide pylons to expose Xuanwu. Aircraft, ships and hovercraft can reach it. Move across the blue wake before it breaks.'
    : 'Destroy both crystal pylons. Taotie advances once its shield fails. Move out of violet circles before they collapse.';
function startRaid(g, coop) {
  const { story: s, options: o } = g,
    t = g.teams[1];
  const water = !!g.arena.islands,
    type = raidType(g.arena),
    home = t.home;
  const factor = modes[o.difficulty].income * (coop ? 1.57 : 1),
    hp = Math.round((water ? 12000 : 15750) * factor);
  const boss = station(g, 1, type, home, {
    max: hp,
    hp,
    shield: 0,
    barrier: 0,
    immune: true,
    scripted: true,
    protected: true,
  });
  const duration = { story: 900, standard: 720, veteran: 600, brutal: 510 }[o.difficulty];
  Object.assign(s, {
    boss: boss.id,
    coop,
    water,
    phase: 0,
    nextWave: 69,
    nextPulse: duration + 1,
    deadline: duration,
    cast: 0,
  });
  const horizontal = g.arena.horizontal;
  for (const side of [-1, 1]) {
    const dx = horizontal ? side * 403 : Math.sign(WIDTH / 2 - home.x) * 278;
    const dy = horizontal ? Math.sign(HEIGHT / 2 - home.y) * 98 : side * 326;
    const p = { x: clamp(home.x + dx, 155, WIDTH - 155), y: clamp(home.y + dy, 143, HEIGHT - 143) };
    const integrity = Math.round(1970 * factor);
    const pin = station(g, 1, water ? 'tidal' : 'shard', p, { hp: integrity, max: integrity, protected: true });
    s.targets.push(pin.id);
    reinforce(g, 1, water ? ['fighter', 'ranger', 'strider'] : ['ranger', 'vanguard', 'ranger', 'strider'], pin);
  }
}
function raidGoal(g) {
  const s = g.story,
    targets = s.targets.map(id => g.get(id)).filter(Boolean);
  const boss = g.get(s.boss),
    target = targets[0] || boss || g.teams[1].home;
  return {
    name: 'Raid · ' + raidName(g.arena),
    target,
    marks: targets.length ? targets : [target],
    label:
      (targets.length ? 'Pylons left · ' + targets.length : 'Defeat ' + raidName(g.arena)) +
      ' / ' +
      timing(Math.ceil(s.deadline - g.time)),
    text: raidInfo(g.arena) + ' Keep at least one allied headquarters online until the end.',
  };
}
function bossPulse(g, boss) {
  const s = g.story;
  const enemies = g
    .nearby(boss, 800)
    .filter(u => active(u) && u.team >= 0 && u.team !== 1 && g.visible(u, 1) && !u.building);
  const target =
    closest(boss, enemies) || closest(boss, g.actors, u => isHeadquarters(u) && active(u) && near(u, boss, 590));
  if (!target) return;
  const emit = (p, r, delay = 0) => {
    g.hazards.push({
      ...point(p),
      radius: r,
      side: s.water ? 0 : 1,
      team: 1,
      raid: s.phase,
      until: g.time + 4.25 + delay,
    });
  };
  emit(target, s.water ? 107 : 143);
  if (s.water) {
    const a = simAngle(target.y - boss.y, target.x - boss.x);
    for (const k of [-1, 1]) {
      emit({ x: target.x + simCos(a) * 169 * k, y: target.y + simSin(a) * 169 * k }, 103, 0.48);
    }
  }
  if (s.phase >= 2) {
    const second = closest(boss, enemies, u => !near(u, target, 210));
    if (second) emit(second, 119);
  }
  if (s.phase === 3) emit(boss, 195, 1.1);
  s.nextPulse = g.time + 18 - 3 * s.phase;
  s.cast++;
  g.message(-1, 'incoming', s.water ? 'Tidal wake · Move clear' : 'Crystal rupture · Move clear', target);
}
function raidTick(g) {
  const s = g.story,
    boss = g.get(s.boss);
  const bases = g.actors.filter(u => isHeadquarters(u) && u.team !== 1 && active(u));
  if (!boss) {
    g.finish(0, raidName(g.arena) + ' defeated. The network is safe.');
    return;
  }
  if (!bases.length || g.time >= s.deadline) {
    g.finish(1, bases.length ? 'The core overloaded.' : 'The last headquarters fell.');
    return;
  }
  const talk = cue => g.emit({ kind: 'radio', cue });
  const live = s.targets.filter(id => g.get(id));
  if (live.length === 1 && !s.first) {
    s.first = true;
    talk('raidFirst');
  }
  const phase = live.length ? 0 : boss.hp > boss.max * 0.55 ? 1 : boss.hp > boss.max * 0.24 ? 2 : 3;
  if (phase > s.phase) {
    s.phase = phase;
    boss.scripted = false;
    boss.immune = false;
    boss.disabled = 0;
    g.effect('surge', boss, { side: s.water ? 0 : 1, radius: 233 });
    talk(phase === 2 ? 'raidHalf' : (s.water ? 'tide' : 'crown') + (phase === 1 ? 'Open' : 'Final'));
    s.nextPulse = g.time + 3;
    s.nextWave = Math.min(s.nextWave, g.time + 6);
  }
  if (g.time === s.deadline - 60) talk('raidTime');
  const aim = closest(boss, bases);
  if (phase) {
    if (!boss.order || boss.stuck > 2) giveOrder(g, [boss], 'attackMove', aim);
    if (g.time >= s.nextPulse) bossPulse(g, boss);
  }
  if (g.time >= s.nextWave) {
    const reinforcements = s.water
      ? ['fighter', 'fighter', 'fighter', 'bomber']
      : ['vanguard', 'ranger', 'skimmer', 'strider'];
    if (phase >= 1) reinforcements.push(s.water ? 'fighter' : 'siege');
    if (phase >= 2 || s.coop) reinforcements.push('fighter', 'fighter');
    if (s.coop) reinforcements.push(s.water ? 'bomber' : 'strider');
    if (g.options.difficulty === 'story') reinforcements.splice(0, 1);
    const force = reinforce(g, 1, reinforcements, boss, bases[s.wave % bases.length]);
    for (const u of force) u.raider = true;
    s.wave++;
    s.nextWave = g.time + Math.max(22, 60 - 8 * phase - 2 * s.wave);
    g.message(-1, 'warning', 'Reinforcements inbound', boss);
  }
  for (const u of g.actors) if (u.raider && active(u) && !u.order && !u.target) giveOrder(g, [u], 'attackMove', aim);
}
