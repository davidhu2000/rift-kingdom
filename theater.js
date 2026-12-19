'use strict';

function setupOperation(opts, mission) {
  const fleet = opts.mission >= 4;
  Object.assign(opts, {
    commander: fleet || opts.rulesVersion >= 7 ? mission.voice % 3 : 0,
    names: [cast[opts.rulesVersion >= 7 ? mission.voice : 0][0], mission.enemy, cast[fleet ? 3 : 2][0], mission.enemy],
    leaders: { 2: fleet ? 0 : 2 },
    map: mission.map,
    side: fleet ? 1 : 0,
    mode: 'conquest',
    format: ['collapse', 'countdown'].includes(mission.kind) ? 'teams' : 'duel',
    start: 'base',
    credits: [4400, 0, 6200, 7400, 3200, 4000, 6800, 8200][opts.mission],
    fog: true,
    crates: mission.kind !== 'dawn',
    superpowers: true,
  });
  if (opts.rulesVersion >= 7 && mission.kind === 'collapse') {
    // Shen commands Shanhe at Kunlun. Wei holds the southern flank and lends Sunfall.
    opts.side = 0;
    opts.sides = [0, 1, 1, 1];
    opts.leaders = [0, 1, 0, 2];
  }
}
function openSpot(g, type, goal, radius = 420, domain = 'land') {
  const d = types[type],
    size = d.width * (d.building ? 0.42 : 0.27);
  const clear = p => {
    if (!g.nav.free(p.x, p.y, domain)) return false;
    if (d.building && type !== 'dock') {
      for (let j = 0; j < 8; j++) {
        if (
          g.nav.terrain[indexAt(p.x + simCos((j * Math.PI) / 4) * size, p.y + simSin((j * Math.PI) / 4) * size * 0.72)]
        )
          return false;
      }
    }
    if (type === 'dock' && g.nav.nearest(p.x, p.y, 'land', 9) < 0) return false;
    return ![...g.ore, ...g.actors].some(
      u =>
        u.type !== 'bridge' &&
        !u.inside &&
        length2D(u.x - p.x, (u.y - p.y) * 1.24) < size + u.radius + (d.building ? 17 : 5)
    );
  };
  for (let i = 0; i < 1 + (radius / 14) ** 2; i++) {
    const r = 14 * Math.sqrt(i),
      a = i * 2.39996;
    const p = { x: goal.x + simCos(a) * r, y: goal.y + simSin(a) * r };
    if (clear(p)) return p;
  }
  return null;
}
function station(g, team, type, pos, params = {}) {
  const domain = type === 'dock' ? 'sea' : unitDomain(type, g.teams[team]?.side);
  let p = openSpot(g, type, pos, type === 'dock' ? 685 : 415, domain);
  if (!p && types[type].raid) p = openSpot(g, type, pos, 1210, domain);
  if (!p && g.frame > 0 && !types[type].building) {
    // Keep reinforcements arriving even when the intended zone is fenced off.
    const cell = g.nav.nearest(pos.x, pos.y, domain);
    if (cell >= 0) p = centerOf(cell);
  }
  if (!p) throw new Error('No free site for ' + type + ' on ' + g.map);
  return Object.assign(g.create(team, type, p.x, p.y), params);
}
function reinforce(g, team, roster, at, objective = null, params = {}) {
  const units = [];
  for (const type of roster) {
    const u = station(g, team, type, at, params);
    units.push(u);
    if (objective) giveOrder(g, [u], 'attackMove', objective);
  }
  return units;
}
function siteAt(g, t, type, x, y, params = {}) {
  const home = t.home,
    m = home.x < WIDTH / 2 ? 1 : -1,
    n = home.y < HEIGHT / 2 ? 1 : -1;
  return station(g, t.id, type, { x: home.x + x * m, y: home.y + y * n }, params);
}
function deployBase(g, t) {
  const { options: o } = g;
  const unique = factionPlay(g);
  const dawn = g.story.kind === 'dawn',
    bare = o.start === 'outpost',
    large = o.start === 'fortress';
  const hq = siteAt(g, t, 'hq', 0, 0);
  t.home = point(hq);
  if (!bare) {
    if (dawn) siteAt(g, t, 'lantern', 100, 0);
    else siteAt(g, t, powerBuilding(t.side), -148, -70);
    siteAt(g, t, 'barracks', dawn ? -140 : 144, -83);
    const seam = closest(hq, g.ore, o => !o.rich);
    const angle = simAngle(seam.y - hq.y, seam.x - hq.x);
    const refinery = siteAt(g, t, 'refinery', -137, 91);
    const harvester = station(g, t.id, 'harvester', {
      x: refinery.x + simCos(angle) * 80,
      y: refinery.y + simSin(angle) * 69,
    });
    harvester.deposit = seam.id;
    if (dawn) return;
    siteAt(g, t, unique ? ['loom', 'factory', 'market'][t.side] : 'factory', 55, 138);
    if (o.province?.kind !== 'defend') siteAt(g, t, 'tower', 265, 39);
    if (t.side === 2 && !unique) siteAt(g, t, 'market', -132, -198);
    if (unique && !t.side) siteAt(g, t, 'lantern', 172, -154);
    if (large) {
      siteAt(g, t, powerBuilding(t.side), -180, 68);
      siteAt(g, t, 'relay', -28, -140);
      siteAt(g, t, 'lab', 139, 244);
      siteAt(g, t, 'hangar', -57, 255);
      siteAt(g, t, 'antiair', 248, -118);
    }
  }
  if (g.arena.islands && !bare) {
    const across = g.arena.horizontal;
    const port = siteAt(g, t, 'dock', across ? 16 : 415, across ? 415 : 16);
    station(g, t.id, 'cutter', {
      x: port.x + (across ? 0 : t.home.x < WIDTH / 2 ? 115 : -115),
      y: port.y + (!across ? 0 : t.home.y < HEIGHT / 2 ? 115 : -115),
    });
    siteAt(g, t, 'carrier', 223, -170);
    if (!large) siteAt(g, t, 'relay', -26, -150);
  }
  const core = unique
    ? [
        [
          ['skimmer', 235, -89],
          ['skimmer', 286, -128],
          ['strider', 325, -63],
          ['kite', 239, -190],
          ['ox', 197, 153],
        ],
        [
          ['vanguard', 213, 166],
          ['vanguard', 233, 99],
          ['flak', 130, 214],
          ['skimmer', 320, -92],
        ],
        [
          ['corsair', 331, -144],
          ['corsair', 231, -72],
          ['jackal', 265, -119],
          ['hook', 240, 121],
        ],
      ][t.side]
    : [
        ['skimmer', 331, -144],
        ['vanguard', 228, -74],
        ['vanguard', 294, -43],
        ['vanguard', 361, -12],
      ];
  for (const [kind, x, y] of [
    ['engineer', 98, 34],
    ['ranger', 147, 44],
    ['ranger', 171, 17],
    ['ranger', 183, 78],
    ...(bare ? [core[0]] : core),
  ])
    siteAt(g, t, t.side === 2 && kind === 'skimmer' ? 'corsair' : kind, x, y);
  if (large) {
    siteAt(g, t, 'strider', 228, 142);
    siteAt(g, t, 'fighter', 70, -210);
    siteAt(g, t, 'wisp', 180, 181);
  }
}
function seedTheater(g) {
  const { options: o, arena } = g,
    kind = g.mission?.kind;
  const shared = cooperative(o.mode),
    coop = shared && o.format === 'teams';
  const spawns = landingPositions(o, arena).map(worldPoint);
  const humans = o.humans || [0];
  for (const [id, home] of spawns.entries()) {
    if (shared && id === 3) continue;
    const alliance = o.format === 'teams' ? id % 2 : id;
    const side =
      o.sides?.[id] ??
      (o.rulesVersion >= 7 && id === 1 && g.mission?.enemy === 'Nine Banners' ? 2 : defaultSide(o, id));
    const t = newTeam(id, side, alliance, humans.includes(id), home, o);
    if ((shared || kind === 'defense' || kind === 'dawn' || o.province?.waves) && id === 1) t.raiders = true;
    if (o.difficulty === 'story' && t.human) t.credits += 1200;
    g.teams.push(t);
  }
  g.story = { kind: kind || o.mode, targets: [], wave: 0, nextWave: 45, updated: false };
  if (g.teams.some(t => t.side === 2)) {
    g.story.wrecks = [];
    if (!o.colors) {
      const available = new Set([0, 1, 3, 4, 2, 5, 6, 7]);
      o.colors = g.teams.map(t => {
        const preferred = [0, 1, 3][t.side];
        const color = available.has(preferred) ? preferred : available.values().next().value;
        available.delete(color);
        return color;
      });
    }
  }
  g.ore = arena.deposits.map((p, i) => {
    const rich = !!arena.rich?.[i];
    const total = !g.skirmish ? 22400 : rich ? 14400 : 3840;
    return { id: -1 - i, ...worldPoint(p), radius: 47, stock: total, total, ...(rich && { rich }) };
  });
  if (o.crates) g.crates = arena.crates.map((p, i) => ({ ...worldPoint(p), perk: i % 3 }));
  for (const [index, p] of (arena.bridges || []).entries()) {
    const u = g.create(-1, 'bridge', p[0] * 2, p[1] * 2);
    u.crossing = 3 + index;
  }
  for (const [key, type] of [
    ['uplinks', 'uplink'],
    ['pumps', 'pump'],
    ['houses', 'house'],
    ['depots', 'depot'],
  ]) {
    for (const coords of arena[key] || []) {
      const p = worldPoint(coords);
      if (type === 'depot' && spawns.some(h => near(h, p, 235))) continue;
      if (kind === 'dawn' || kind === 'convoy' || (kind === 'defense' && type === 'house')) continue;
      const u = station(g, -1, type, p);
      if (type === 'uplink' && g.map === 'sound' && coords[0] === 754) u.reef = true;
    }
  }
  if (o.training) startLesson(g);
  if (kind !== 'convoy') for (const t of g.teams) if (!t.raiders) deployBase(g, t);
  if (kind !== 'convoy' && !arena.custom) balanceSeams(g);
  if (g.mission) prepareMission(g);
  for (const crate of g.crates) {
    for (let i = 0; i < 200; i++) {
      const r = 24 * Math.sqrt(i),
        p = { x: crate.x + simCos(i * 2.4) * r, y: crate.y + simSin(i * 2.4) * r };
      if (
        g.nav.free(p.x, p.y) &&
        !g.actors.some(u => near(u, p, u.radius + 116)) &&
        !g.ore.some(o => near(o, p, 106))
      ) {
        Object.assign(crate, p);
        break;
      }
    }
  }
  g.crateSites = g.crates.map(point);
  if (o.province) deployProvince(g);
  if (o.mode === 'raid') startRaid(g, coop);
  if (o.mode === 'survival') {
    if (o.rulesVersion >= 9) g.story.cleared = 0;
    else g.story.maxWaves = 10;
    g.story.coop = coop;
    g.story.nextWave = 46;
    if (g.arena.islands) for (const t of g.teams) if (!t.raiders) siteAt(g, t, 'antiair', 175, 156);
  }
  if (o.rulesVersion >= 7 && !o.training) {
    for (const t of g.teams) {
      if (t.raiders) continue;
      const home = kind === 'convoy' ? g.get(g.story.targets[0]) : t.home;
      deployCommander(g, t, home);
    }
  }
}

function prepareMission(g) {
  const s = g.story,
    player = g.teams[0],
    enemy = g.teams[1];
  const own = type => g.list(0, type),
    sites = type => g.list(-1, type);
  const friendly = (type, x, y, params) => siteAt(g, player, type, x, y, params);
  const hostile = (type, x, y, params) => siteAt(g, enemy, type, x, y, params);
  const help = () => {
    friendly(powerBuilding(player.side), -242, 80);
    friendly('relay', 26, -156);
    friendly('hangar', -59, 240);
  };
  switch (s.kind) {
    case 'dawn': {
      // Each district is one Sun Kite from the starter Lantern, in a different direction.
      s.targets = [
        ['River Clinic', 833, 687],
        ['Bell Foundry', 1060, 1040],
        ['Peach Garden', 836, 1375],
      ].map(([title, x, y], district) => station(g, -1, 'district', { x, y }, { title, district, immune: true }).id);
      s.deadline = { story: 540, standard: 360, veteran: 270, brutal: 210 }[player.difficulty];
      s.nextWave = 105;
      s.holdTime = 40;
      s.held = 0;
      friendly('engineer', -58, -87);
      friendly('vanguard', 194, -52);
      friendly('vanguard', 187, 67);
      reinforce(g, 0, ['ranger', 'ranger', 'ranger'], { x: 780, y: 1020 });
      break;
    }
    case 'convoy': {
      s.path = [
        [255, 390],
        [431, 341],
        [610, 274],
        [818, 275],
        [1028, 325],
        [1160, 455],
        [1320, 562],
      ].map(worldPoint);
      s.arrived = 0;
      s.hold = false;
      s.release = 12;
      s.wave = 0;
      s.depot = station(g, 0, 'depot', s.path.at(-1), { immune: true, title: 'District heat depot' }).id;
      const group = reinforce(g, 0, ['harvester', 'harvester', 'harvester'], worldPoint([217, 533]), null, {
        scripted: true,
        title: 'Heat exchanger',
        max: 850,
        hp: 850,
        speed: 34,
      });
      group.forEach((u, i) => {
        u.pathIndex = 0;
        u.leave = s.release + i * 2.3;
        u.cargo = 310;
      });
      s.targets = group.map(u => u.id);
      reinforce(g, 0, ['skimmer', 'skimmer'], worldPoint([332, 411]));
      reinforce(g, 0, ['vanguard', 'vanguard', 'vanguard', 'vanguard'], worldPoint([275, 444]));
      reinforce(g, 0, ['strider', 'strider', 'ranger', 'ranger', 'ranger'], worldPoint([213, 448]));
      reinforce(g, 0, ['wisp', 'wisp'], worldPoint([270, 503]));
      for (const [x, y] of [
        [449, 255],
        [773, 196],
        [1140, 360],
      ]) {
        reinforce(g, 1, [enemy.side === 2 ? 'corsair' : 'vanguard', 'ranger', 'ranger', 'strider'], worldPoint([x, y]));
      }
      enemy.raiders = true;
      break;
    }
    case 'landing': {
      s.targets = [sites('uplink').at(-1).id];
      s.port = own('dock')[0].id;
      friendly(powerBuilding(player.side), -208, -118);
      friendly('hangar', -42, 245);
      friendly('engineer', 116, 121);
      const second = hostile('dock', 443, 300);
      s.ports = g.list(1, 'dock').map(u => u.id);
      s.ports.forEach(id => (g.get(id).protected = true));
      station(g, 0, 'cruiser', { x: own('dock')[0].x + 100, y: own('dock')[0].y - 94 });
      station(g, 1, 'cutter', { x: second.x - 104, y: second.y });
      break;
    }
    case 'countdown':
      s.deadline = 720;
      s.decoy = sites('uplink')[2].id;
      g.get(s.decoy).title = 'Empty City uplink';
      for (const id of [1, 3]) {
        const t = g.teams[id];
        const spire = siteAt(g, t, 'nexus', -116, 138, { title: 'Seizure spire', protected: true });
        s.targets.push(spire.id);
        siteAt(g, t, powerBuilding(t.side), -239, -97);
        siteAt(g, t, 'antiair', 185, 140);
      }
      help();
      friendly('lab', 97, -222);
      friendly('siege', 205, -130);
      break;
    case 'economy':
      s.targets = sites('pump').map(u => u.id);
      friendly('engineer', 102, 80);
      enemy.ai.attack = 66;
      break;
    case 'theft': {
      s.lab = hostile('lab', 216, 268, { protected: true, title: 'Records lab' }).id;
      s.targets = [s.lab];
      friendly('relay', 62, -174);
      friendly('spy', 215, 93);
      friendly('spy', 241, 119);
      enemy.ai.attack = 165;
      enemy.ai.plan = 78;
      break;
    }
    case 'defense': {
      help();
      s.maxWaves = 6;
      s.nextWave = 43;
      s.thaw = 0;
      s.targets = [Object.assign(own('hangar')[0], { title: 'Evacuation hangar', protected: true }).id];
      friendly('antiair', 198, 151);
      friendly('fighter', 69, 203);
      friendly('wisp', 102, 95);
      break;
    }
    case 'collapse':
      s.targets = sites('uplink').map(u => u.id);
      s.vent = worldPoint([769, 485]);
      s.keys = 0;
      help();
      friendly('dropship', 85, 226);
      friendly('engineer', 123, 83);
      friendly('refinery', -254, 23);
      g.spawn(g.list(0, 'refinery').at(-1), 'harvester');
      s.refineries = own('refinery').map(b => b.id);
      for (const h of s.targets) reinforce(g, 1, ['vanguard', 'strider', 'ranger', 'ranger'], g.get(h));
      break;
  }
}

// Keep the first crystal delivery comparable even when different start layouts
// put the two refineries on opposite sides of a road or coastline.
function balanceSeams(g) {
  const reserved = new Set();
  for (const t of g.teams) {
    const ref = g.list(t.id, 'refinery')[0],
      miner = g.list(t.id, 'harvester')[0];
    if (!ref || !miner) continue;
    const seam = closest(ref, g.ore, o => !o.rich && !reserved.has(o.id));
    reserved.add(seam.id);
    const angle = simAngle(seam.y - ref.y, seam.x - ref.x);
    let best = Infinity,
      candidate;
    for (let i = 0; i < 40; i++) {
      const a = angle + ((i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI) / 20;
      const p = { x: ref.x + simCos(a) * 255, y: ref.y + simSin(a) * 255 };
      if (!g.nav.free(p.x, p.y) || !g.nav.clear(ref, p, 'land')) continue;
      if (
        g.actors.some(u => u !== miner && u.type !== 'bridge' && near(u, p, u.radius + 80)) ||
        g.ore.some(o => o !== seam && near(o, p, 146))
      )
        continue;
      if (
        g.actors.some(
          u =>
            u.building &&
            u !== ref &&
            u.type !== 'bridge' &&
            [0.32, 0.53, 0.76].some(f =>
              near(u, { x: ref.x + (p.x - ref.x) * f, y: ref.y + (p.y - ref.y) * f }, u.radius + 27)
            )
        )
      )
        continue;
      const score = dist(p, seam) + Math.max(0, 320 - dist(p, t.home)) * 1.9;
      if (score < best) {
        candidate = p;
        best = score;
      }
    }
    if (!candidate) continue;
    Object.assign(seam, candidate);
    const mid = { x: ref.x + (seam.x - ref.x) * 0.41, y: ref.y + (seam.y - ref.y) * 0.41 };
    if (g.nav.free(mid.x, mid.y)) Object.assign(miner, mid);
    miner.deposit = seam.id;
  }
}

function missionUpdate(g) {
  if (g.story.updated) return;
  g.story.updated = true;
  g.emit({ kind: 'radio', cue: 'update' + g.options.mission });
}
function operationBonus(g) {
  const s = g.story;
  switch (s.kind) {
    case 'dawn':
      return s.targets.every(id => g.get(id)?.linked);
    case 'convoy':
      return s.arrived === 3;
    case 'landing':
      return g.get(s.port)?.team === 0;
    case 'countdown':
      return s.deadline - g.time >= 180;
    case 'economy':
      return s.targets.every(id => g.get(id)?.team === 0);
    case 'theft':
      return !!g.get(s.lab);
    case 'defense': {
      const h = g.get(s.targets[0]);
      return !!h && h.hp / h.max >= 0.7;
    }
    case 'collapse':
      return s.refineries.every(id => g.get(id)?.team === 0);
  }
}
function driveConvoy(g, u, dt) {
  const s = g.story;
  if (s.hold || g.time < u.leave || u.arrived) return;
  if (walk(g, u, s.path[u.pathIndex], dt, u.pathIndex === s.path.length - 1 ? 105 : 22)) u.pathIndex++;
  if (u.pathIndex === s.path.length) {
    u.arrived = true;
    u.immune = true;
    u.inside = s.depot;
    s.arrived++;
    g.message(0, 'objective', 'Heat exchangers delivered · ' + s.arrived + ' / 3', u);
  }
}
function convoyTick(g) {
  const s = g.story,
    units = s.targets.map(id => g.get(id)).filter(Boolean);
  const convoy = units.filter(u => !u.arrived);
  if (units.length < 2) {
    g.finish(1, 'Too few exchangers survived to heat Beichen.');
    return;
  }
  if (s.arrived >= 2 && s.arrived === units.length) {
    g.finish(0, 'The miners have restored district heating.');
    return;
  }
  const lead = convoy.sort((a, b) => b.x - a.x)[0];
  if (!lead) return;
  if (lead.x >= [750, 1420, 2070][s.wave]) {
    const p = [
      [604, 180],
      [954, 185],
      [1382, 401],
    ][s.wave];
    const roster = ['ranger', 'ranger', 'skimmer', 'vanguard'];
    if (s.wave > 0) roster.push('strider');
    if (g.options.difficulty === 'veteran' || g.options.difficulty === 'brutal') roster.push('vanguard', 'fighter');
    reinforce(g, 1, roster, worldPoint(p), lead);
    s.wave++;
    missionUpdate(g);
  }
}
function waveTick(g) {
  const s = g.story,
    endless = s.cleared != null,
    province = g.options.province;
  const living = g.list(1).filter(isFighter);
  // Waves overlap. Score each one only after its last attacker goes down.
  if (endless) {
    const cleared = s.wave - new Set(living.map(u => u.wave)).size;
    if (s.cleared < 10 && cleared >= 10) g.message(-1, 'objective', 'Unbroken · Ten waves cleared');
    s.cleared = cleared;
  }
  const targets =
    s.kind === 'defense' ? [g.get(s.targets[0])] : g.actors.filter(u => isHeadquarters(u) && u.team !== 1);
  if (!targets[0]) {
    g.finish(1, s.kind === 'defense' ? 'Evacuation hangar lost.' : 'The last headquarters fell.');
    return;
  }
  if (!endless && s.wave >= s.maxWaves && !living.length) {
    if (s.thaw < 45) return;
    if (province) {
      if (province.need && (!g.teams[0].online || (g.teams[0].ready[province.need] || 0) < 2)) return;
      g.finish(0, provinces.worlds[province.index].name + ' is safe.');
      return;
    }
    g.finish(0, s.kind === 'defense' ? 'Every flight cleared the ice.' : 'All ten waves repelled.');
    return;
  }
  if (g.time >= s.nextWave && (endless || s.wave < s.maxWaves)) {
    s.wave++;
    const t = targets[(s.wave - 1) % targets.length],
      home = g.teams[1].home;
    const wave = s.wave;
    // Airlift over destroyed crossings. In tunnels the assault can breach the barricade.
    const air =
      g.arena.islands ||
      (s.kind === 'defense' && wave === 4) ||
      (!g.arena.tunnel && (endless || province) && !g.nav.path(home, t).length);
    const roster = [];
    // Limit bodies per wave. After ten, armor and weapon damage keep climbing.
    const count = Math.floor(
      (3 + Math.min(wave, 14) * 1.85) * (s.coop ? 1.65 : 1) * modes[g.options.difficulty].income
    );
    const heavy = endless && wave >= 10;
    const walkers = heavy ? Math.min(4, Math.floor(wave / 5)) : wave === s.maxWaves ? 2 : 0;
    // Rotate one specialist role into each assault without adding extra bodies.
    let specialist;
    if (endless && g.options.rulesVersion >= 10 && wave >= 3) {
      const line = ['grenadier', ...specialistLines[g.teams[1].side]].filter(k => types[k].damage);
      const unit = line[(wave - 3) % line.length];
      if (!air || types[unit].domain === 'air') specialist = unit;
    }
    for (let i = 0; i < count; i++) {
      if (specialist && i >= walkers && i % 9 === 5) roster.push(specialist);
      else if (air) roster.push((i + wave) % (wave > 10 ? 3 : 4) ? 'fighter' : 'bomber');
      else if (province && i === 0 && wave > 1) roster.push(['qilin', 'siege', 'chimera'][g.teams[1].side]);
      else if (i < walkers && province?.kind !== 'rescue') roster.push('titan');
      else if (wave > 3 && i % 7 === 0) roster.push('siege');
      else if (wave > 10 && i % 8 === 4) roster.push('bomber');
      else if (wave >= 3 && i % 4 === 0) roster.push('fighter');
      else roster.push(['ranger', 'vanguard', 'skimmer', wave >= 2 ? 'strider' : 'ranger'][i % 4]);
    }
    const born = reinforce(g, 1, roster, home, t);
    for (const u of born) {
      u.destination = t.id;
      if (endless) u.wave = wave;
      if (wave > 10) {
        const armor = 1 + 0.08 * (wave - 10);
        u.max = u.hp = Math.round(u.max * armor);
        u.barrier = u.shield = Math.round(u.barrier * armor);
      }
    }
    if (wave === 3 && g.mission) missionUpdate(g);
    const warning = air ? 'Air assault' : walkers ? 'Heavy assault' : 'Incoming';
    const detail = roster.includes(specialist) ? ' · ' + types[specialist].name : '';
    g.message(-1, 'warning', 'Wave ' + wave + (endless ? ' · ' + warning + detail : ' of ' + s.maxWaves), home);
    const interval = s.kind === 'defense' ? 47 : 42;
    s.nextWave = g.time + (heavy ? Math.max(24, interval - (wave - 9)) : interval);
  }
  for (const u of living) {
    const target = g.get(u.destination);
    if (!u.order || u.stuck > 2 || ((endless || province) && (!target || !near(u.order, target, 128)))) {
      const goal = target || targets[0];
      if (endless || province) u.destination = goal.id;
      giveOrder(g, [u], 'attackMove', goal);
    }
  }
}
function defeatArmy(g, t) {
  t.out = true;
  for (const u of g.list(t.id)) {
    if (types[u.type].strategic || u.type === 'house') {
      u.team = -1;
      u.passengers?.splice(0);
    } else {
      u.removed = true;
      u.hp = 0;
    }
  }
  g.cleanUp();
  g.message(
    -1,
    'destroy',
    factions[t.side].short + ' · Army ' + (t.id + 1) + (t.withdrew ? ' withdrew' : ' defeated'),
    t.home
  );
}
function gridIssue(t, plants) {
  const count = t.ready.plant || 0;
  if (count < plants) return 'Build Power Plants · ' + count + ' / ' + plants;
  if (!t.online) return 'Restore grid power';
}
function dawnTick(g) {
  const s = g.story,
    player = g.teams[0],
    warm = s.targets.map(id => g.get(id)).filter(site => site.linked);
  for (const site of warm) {
    if (site.litOnce) continue;
    site.litOnce = true;
    if (site.district === 0) station(g, 0, 'wisp', site);
    else if (site.district === 1) station(g, 0, 'qilin', site);
    else player.credits += 1000;
    const reward = ['Wisp dispatched', 'Qilin reinforcements', '+1,000 credits'][site.district];
    g.message(0, 'objective', site.title + ' online · ' + reward, site);
    missionUpdate(g);
    if (!s.wave) s.nextWave = Math.min(s.nextWave, g.time + 7);
  }
  if (warm.length >= 2 && g.list(0, 'kite').some(u => u.linked)) s.held += 0.5;
  else if (s.held) {
    s.held = 0;
    const dark = s.targets.map(id => g.get(id)).find(site => site.litOnce && !site.linked);
    g.message(0, 'objective', 'Heat interrupted · restore the line', dark || player.home, 3);
  }
  if (s.held >= s.holdTime) {
    g.finish(0, 'Heat restored. Yunxi’s council controls the mirrors again.');
    return;
  }
  if (g.time >= s.deadline) {
    g.finish(1, 'The district pipes froze before the Sun Kites could restore heat.');
    return;
  }
  // The first live line gives away the settlement. Meridian comes from the two river roads.
  if (g.time >= s.nextWave && s.wave < 4) {
    const north = s.wave % 2 === 0,
      entry = north ? { x: 1130, y: 638 } : { x: 1200, y: 1350 },
      roster = ['ranger', 'ranger', s.wave ? 'vanguard' : 'skimmer'];
    if (player.difficulty === 'story') roster.pop();
    if (player.difficulty === 'veteran' || player.difficulty === 'brutal') roster.push('skimmer');
    if (player.difficulty === 'brutal') roster.push('vanguard');
    const units = reinforce(g, 1, roster, entry, player.home);
    g.message(0, 'warning', 'Meridian recovery crew · ' + (north ? 'North road' : 'South road'), units[0]);
    s.wave++;
    s.nextWave = g.time + (s.wave === 1 ? 21 : 50);
  }
}
function tickObjective(g) {
  const s = g.story,
    player = g.teams[0];
  if (g.mission && player.withdrew) {
    g.finish(1, 'Command withdrew from the operation.');
    return;
  }
  for (const t of g.teams) {
    if (t.out) continue;
    const wipedOut = s.coop && !t.raiders && !g.actors.some(u => u.team === t.id);
    if (t.withdrew || wipedOut) defeatArmy(g, t);
  }
  if (g.options.province) {
    provinceRelief(g);
    if (s.kind === 'siege') return waveTick(g);
  }
  if (s.kind === 'training') {
    teach(g);
    return;
  }
  if (s.kind === 'convoy') {
    convoyTick(g);
    return;
  }
  if (s.kind === 'raid') {
    raidTick(g);
    return;
  }
  if (s.kind === 'survival') {
    waveTick(g);
    return;
  }
  if (g.mission) {
    if (!g.list(0, 'hq').length) {
      g.finish(1, 'Your headquarters fell.');
      return;
    }
    const owned = s.targets.filter(id => g.allied(0, g.get(id)?.team)).length;
    switch (s.kind) {
      case 'dawn':
        dawnTick(g);
        break;
      case 'landing':
        if (!s.ports.some(id => g.get(id))) {
          missionUpdate(g);
          if (owned) g.finish(0, 'Canglan’s island councils control the locks again.');
        }
        break;
      case 'countdown':
        if (s.decoy && g.allied(0, g.get(s.decoy)?.team)) {
          for (const t of g.teams) if (g.hostile(0, t.id)) t.blackout = g.time + 90;
          g.message(0, 'objective', 'Empty City · Enemy grids offline for 90s', g.get(s.decoy));
          s.decoy = null;
        }
        if (s.targets.some(id => !g.get(id))) missionUpdate(g);
        if (s.targets.every(id => !g.get(id))) g.finish(0, 'The city kept its deed. Meridian’s fleet has defected.');
        else if (g.time >= s.deadline) g.finish(1, 'The spires transferred Tianjin Gate to Meridian.');
        break;
      case 'economy':
        if (player.mined >= 3000) missionUpdate(g);
        if (player.mined >= 6000 && owned && player.ready.refinery >= 2)
          g.finish(0, 'The miners have taken the wells back from Qiao.');
        break;
      case 'theft':
        if (!s.theft && !g.get(s.lab)) g.finish(1, 'The laboratory fell with the original records inside.');
        else if (s.theft) {
          const courier = g.get(s.courier);
          if (!courier) g.finish(1, 'The courier was lost with the ration orders.');
          else if (!courier.inside && g.list(0, 'hq').some(u => near(courier, u, 170)))
            g.finish(0, 'The council has the original orders bearing Qiao’s seal.');
        }
        break;
      case 'defense':
        if (s.thaw < 45 && !gridIssue(player, 3)) {
          s.thaw += 0.5;
          if (s.thaw === 45) g.message(0, 'objective', 'Runway clear · Flights departing', g.get(s.targets[0]));
        }
        waveTick(g);
        break;
      case 'collapse':
        if (owned === 2) missionUpdate(g);
        // The uplinks authorize Sunfall. The local relays can then work independently.
        if (s.collapsed && player.online && player.ready.relay >= 2) {
          if (!s.keys) g.message(0, 'objective', 'Seal broken · Keep two local Relays online', player.home);
          s.keys = (s.keys || 0) + 0.5;
          if (s.keys >= 30) g.finish(0, 'Every settlement now holds its own key to the Jade Mandate.');
        }
        break;
    }
    return;
  }
  for (const t of g.teams) {
    if (t.out) continue;
    const alive = g.actors.some(
      u =>
        u.team === t.id &&
        u.hp > 0 &&
        (g.options.mode === 'elimination'
          ? u.type === 'builder' ||
            u.type === 'camp' ||
            isHeadquarters(u) ||
            (u.building && types[u.type].cost && !types[u.type].defense)
          : isHeadquarters(u))
    );
    if (!alive) defeatArmy(g, t);
  }
  const remaining = [...new Set(g.teams.filter(t => !t.out).map(t => t.alliance))];
  if (remaining.length < 2)
    g.finish(remaining[0] ?? -1, remaining.length ? 'Only one alliance remains.' : 'Both commands fell.');
  if (s.kind === 'control')
    for (const id of remaining) if (signal(g, id) >= 300) g.finish(id, 'Signal control established.');
}
const signal = (g, id) => Math.floor(g.teams.filter(t => t.alliance === id).reduce((n, t) => n + t.signal, 0));

function dawnPlan(g, sites) {
  const s = g.story,
    t = g.teams[0],
    warm = sites.filter(u => u.linked),
    cold = sites.find(u => !u.linked),
    kites = g.list(0, 'kite');
  const plan = { name: g.mission.name, marks: sites, target: t.home };
  const build = (type, label, text) => {
    const pending = g.list(0).find(u => (u.type === type && !active(u)) || u.queue?.some(job => job.type === type));
    if (pending) {
      const job = pending.type === type ? pending : pending.queue.find(j => j.type === type);
      return {
        ...plan,
        target: pending,
        label: types[type].name + ' · ' + (pending.paused ? 'Paused' : Math.floor(job.progress * 100) + '%'),
        text: pending.paused
          ? 'Select the Sky Loom and resume production.'
          : 'Your crews are working. Select the building to check progress.',
      };
    }
    return { ...plan, category: types[type].building ? 'base' : 'works', type, label, text };
  };
  if (!t.ready.sunwell || !t.online)
    return build(
      'sunwell',
      'Build a Sunwell',
      'Place a Sunwell near the Lantern at HQ. Each lit node can power the next one.'
    );
  // A spare Kite can launch beside one already supplying a district. Keep the line in place.
  const idle = kites.find(u => !u.order && !g.actors.some(v => v.gridParent === u.id));
  if (s.held)
    return {
      ...plan,
      unit: cold && idle,
      target: cold || warm[0],
      label: 'Hold heat · ' + timing(Math.ceil(s.holdTime - s.held)),
      text:
        cold && idle
          ? 'Defend both lines. Click here to select your spare Kite and send it to ' + cold.title + ' for the bonus.'
          : 'Keep two districts warm and a Sun Kite linked. Defend the line. Heat all three by the end for the bonus.',
    };
  if (!t.ready.loom && !kites.length)
    return build(
      'loom',
      'Build a Sky Loom',
      'Place a Sky Loom on clear land at your base. It researches and builds Shanhe machines.'
    );
  if (!t.tech.mirrors)
    return build(
      'mirrors',
      'Research Silk Mirrors',
      'Open the Sky Loom tab and research Silk Mirrors to unlock Sun Kites.'
    );
  if (idle && !idle.linked && sites.some(site => near(site, idle, GRID_RADIUS)))
    return build(
      'lantern',
      'Bridge the gap · Lantern',
      'Build a Lantern between the Sunwell and the stranded Kite. Keep each link within 440.'
    );
  if (idle)
    return {
      ...plan,
      unit: idle,
      target: cold || g.active(0, 'sunwell')[0],
      label: cold ? 'Send Kite to a district' : 'Connect a Sun Kite',
      text: cold
        ? 'Click this objective to select a Sun Kite. Click a dark district, then leave the Kite there to carry heat.'
        : 'Park a Sun Kite near any Sunwell or lit Lantern. Keep it still while the pipes warm up.',
    };
  if (kites.some(u => u.order))
    return {
      ...plan,
      target: cold || t.home,
      label: 'Sun Kite in flight',
      text: 'Kites relay power when they stop moving.',
    };
  if (!t.ready.loom) return build('loom', 'Rebuild the Sky Loom', 'Replace the Sky Loom to build more Sun Kites.');
  return build(
    'kite',
    kites.length ? 'Train another Sun Kite' : 'Train a Sun Kite',
    'Open the Sky Loom tab. Train one Sun Kite for each district you want to heat.'
  );
}

function objective(g, team = 0) {
  if (g.options.training) return lessonPlan(g);
  if (g.options.mode === 'raid') return raidGoal(g);
  const s = g.story,
    t = g.teams[team],
    sites = s.targets.map(i => g.get(i)).filter(Boolean);
  const goal = sites.find(u => !g.allied(team, u.team)) || sites[0],
    enemy = g.nearestEnemy(team, t.home);
  const centers = g.actors.filter(u => u.type === 'uplink');
  const focus = goal || enemy || t.home;
  const name =
    s.cleared != null
      ? 'Last stand · ' + s.cleared + ' cleared'
      : g.options.province?.title || g.mission?.name || rulesets[g.options.mode][0];
  const summary = (label, target = focus, marks = [target]) => ({ name, label, target, marks: marks.filter(Boolean) });
  switch (s.kind) {
    case 'dawn':
      return dawnPlan(g, sites);
    case 'convoy': {
      const lead = sites.filter(u => !u.arrived).sort((a, b) => b.x - a.x)[0];
      return summary('Heat exchangers · ' + s.arrived + ' / 3', lead || g.get(s.depot), [g.get(s.depot), lead]);
    }
    case 'landing': {
      const ports = s.ports.map(id => g.get(id)).filter(Boolean);
      return ports.length
        ? summary('Destroy shipyards · ' + (2 - ports.length) + ' / 2', ports[0], ports)
        : summary('Capture eastern uplink');
    }
    case 'countdown': {
      const timer = timing(Math.ceil(s.deadline - g.time));
      return summary('Spires left · ' + sites.length + '   /   ' + timer, goal, [...sites, g.get(s.decoy)]);
    }
    case 'economy': {
      const count = t.ready.refinery || 0;
      if (count < 2) return summary('Build Refineries · ' + count + ' / 2', t.home);
      const pump = sites.some(u => u.team === 0) ? 'Pump held' : 'Capture pump';
      const mined = Math.min(6000, Math.floor(t.mined)).toLocaleString('en-US');
      return summary('Mine ' + mined + ' / 6,000 · ' + pump, goal, sites);
    }
    case 'theft':
      return s.theft
        ? summary('Return courier to HQ', g.get(s.courier), [g.get(s.courier), g.list(team, 'hq')[0]])
        : summary('Infiltrate the records lab');
    case 'siege':
      if (s.wave === s.maxWaves) {
        const last = g.list(1).filter(isFighter);
        if (last.length) return summary('Final wave · ' + last.length + ' left', last[0]);
        return summary(
          g.result?.reason || (t.online ? g.options.province.project : 'Restore grid power') || 'Hold your HQ',
          t.home
        );
      }
      return summary(
        'Wave ' + (s.wave + 1) + ' / ' + s.maxWaves + ' in ' + timing(Math.ceil(s.nextWave - g.time)),
        g.teams[1].home
      );
    case 'defense':
    case 'survival': {
      if (s.cleared != null)
        return summary(
          'Wave ' + (s.wave + 1) + ' in ' + timing(Math.max(0, Math.ceil(s.nextWave - g.time))),
          g.teams[1].home
        );
      const left = g.list(1).length;
      if (s.thaw < 45) {
        const heat = gridIssue(t, 3) || 'Thaw runway · ' + timing(Math.ceil(45 - s.thaw));
        const next =
          s.wave < s.maxWaves ? ' · Wave ' + (s.wave + 1) + ' in ' + timing(Math.ceil(s.nextWave - g.time)) : '';
        return summary(heat + next, sites[0]);
      }
      return summary(
        s.wave < s.maxWaves
          ? 'Wave ' + (s.wave + 1) + ' / ' + s.maxWaves + ' in ' + timing(Math.ceil(s.nextWave - g.time))
          : 'Final wave · ' + left + ' left',
        s.kind === 'defense' ? sites[0] : g.teams[1].home
      );
    }
    case 'collapse': {
      const pulse = g.hazards.find(h => h.linked);
      if (pulse) return summary('Sunfall linked · ' + timing(Math.ceil(pulse.until - g.time)), s.vent);
      if (s.collapsed) {
        if (!t.online) return summary('Restore grid power', t.home);
        if ((t.ready.relay || 0) < 2) return summary('Build two Relays for handover', t.home);
        return summary('Transmit keys · ' + timing(Math.ceil(30 - (s.keys || 0))), t.home, g.active(team, 'relay'));
      }
      const n = sites.filter(u => g.allied(0, u.team)).length;
      if (n < 2) return summary('Secure rim uplinks · ' + n + ' / 2', goal, sites);
      if (!t.online) return summary('Restore grid power', t.home);
      if (!t.ready.relay && !t.ready.nexus && !t.ready.lab) return summary('Build a Relay for the Lab', t.home);
      if (!t.ready.lab && !t.ready.nexus) return summary('Build a Lab for the Nexus', t.home);
      if (!t.ready.nexus) return summary('Build a Nexus for Sunfall', t.home);
      const charge = Math.ceil(powers.strike.cooldown - (t.powers.strike || 0));
      return summary(charge ? 'Charge Sunfall · ' + timing(charge) : 'Cast Sunfall into crater', s.vent);
    }
    case 'control':
      return summary(
        'Signal · ' + signal(g, t.alliance) + ' / 300',
        closest(t.home, centers, u => !g.allied(team, u.team)) || centers[0],
        centers
      );
    case 'elimination':
      return summary(
        'Eliminate all enemy bases',
        enemy || closest(t.home, g.actors, u => g.hostile(team, u.team) && (u.building || u.type === 'builder'))
      );
    default:
      return summary(
        g.teams.filter(a => !a.out && g.hostile(team, a.id)).length > 1
          ? 'Destroy enemy headquarters'
          : 'Destroy the enemy HQ',
        enemy || t.home
      );
  }
}
