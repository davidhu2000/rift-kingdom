'use strict';

const doctrines = {
  balanced: [
    'Adaptive',
    'Opens with a rush, expansion, air raid or infiltration in Skirmish. Scouts and changes production to counter you.',
  ],
  rush: ['Vanguard', 'Launches fast, frequent attacks and sends a second group after exposed refineries.'],
  fortify: ['Stronghold', 'Garrisons the front, then advances in formation with heavy walkers and siege crawlers.'],
  air: ['Sky wing', 'Expands flight production and sends escorts with bombers to attack exposed facilities.'],
  spy: ['Blackout', 'Uses infiltrators to shut down the grid and advances during the blackout.'],
};
const tacticalAI = (g, t) => !g.mission && t.difficulty !== 'story';
const airDoctrine = (g, t) => t.style === 'air' || (!t.ai.opening && factionPlay(g) && t.path === 'air');

// Vary the first investment without drawing from the simulation's random stream.
// The lobby choice stays public. Only this army knows which opening it picked.
const openingIndex = seed => Math.imul(seed, 0x9e3779b1) >>> 30;
function chooseOpening(g, t) {
  const index = openingIndex(g.options.seed ?? g.seed) + t.id;
  const opening = ['rush', 'expand', 'air', 'spy'][index % 4];
  t.ai.opening = opening;
  if (opening !== 'expand') t.style = opening;
  const timing = { rush: 0.6, expand: 1.15, air: 0.8, spy: 0.95 };
  t.ai.attack = modes[t.difficulty].first * timing[opening] + t.id * 2;
}

// Starting zones are public. New bases, docks and production sites must be
// spotted, and disappear from the contact list after the next clear sweep.
function frontObjective(g, t) {
  const { id, ai, home } = t;
  if (g.story.kind === 'raid') return raidGoal(g).target;
  if (g.story.kind === 'survival') {
    if (!factionPlay(g)) return g.teams[1].home;
    return closest(home, g.actors, u => g.hostile(id, u.team) && near(u, home, 735) && g.visible(u, id)) || home;
  }
  const vision = g.vision[id],
    contacts = Object.values(vision.contacts).filter(b => !g.teams[b.team].out);
  const rivals = g.teams.filter(a => !a.out && g.hostile(id, a.id));
  const checked = (ai.checked ??= {});
  for (const enemy of rivals) if (vision.lit[fogIndex(enemy.home)]) checked[enemy.id] = true;
  const known = contacts.filter(isHeadquarters);
  if (g.options.rulesVersion >= 7) {
    for (const u of g.actors) if (u.type === 'caravan' && g.hostile(id, u.team) && g.visible(u, id)) known.push(u);
  }
  for (const a of rivals) if (!checked[a.id]) known.push(a.home);
  if (known.length) return closest(home, known);
  if (g.options.mode === 'elimination') {
    const lastBase = closest(home, contacts, b => types[b.type].cost && !types[b.type].defense);
    if (lastBase) return lastBase;
    const builder = closest(home, g.actors, u => u.type === 'builder' && g.hostile(id, u.team) && g.visible(u, id));
    if (builder) return builder;
  }
  // A relocated command post needs to be found again. Sweep resources first,
  // then the rest of the map, including corners a mobile constructor can reach.
  if (!ai.search || ai.search.until <= g.time || vision.lit[fogIndex(ai.search)]) {
    const nodes = g.ore.length,
      sector = (ai.sector ?? 0) % (nodes + 24);
    ai.sector = sector + 1;
    const p =
      sector < nodes
        ? g.ore[sector]
        : { x: 256 + 512 * ((sector - nodes) % 6), y: 256 + 512 * Math.floor((sector - nodes) / 6) };
    ai.search = { ...point(p), until: g.time + 22 };
  }
  return ai.search;
}
function requestHelp(g, player, ally, pos) {
  const ai = ally.ai,
    name = cast[ally.commander][0];
  if (ai.help > g.time) {
    g.message(player, 'support', name + ' · Regrouping for ' + Math.ceil(ai.help - g.time) + 's', pos, 3);
    return;
  }
  const patrol = g
    .list(ally.id)
    .filter(
      u =>
        active(u) &&
        isFighter(u) &&
        !u.target &&
        !u.deployed &&
        !u.service &&
        (!u.order || u.order.mode === 'attackMove') &&
        canAssault(g, u, pos)
    )
    .sort((a, b) => dist2(a, pos) - dist2(b, pos))
    .slice(0, 7);
  if (!patrol.length) {
    g.message(player, 'support', name + ' · No reserves available', pos, 4);
    return;
  }
  giveOrder(g, patrol, 'attackMove', pos);
  ai.help = g.time + 18;
  g.message(player, 'support', name + ' · Sending ' + patrol.length + ' to your marker', pos);
}
function canReachFront(g, u, p) {
  if (u.domain === 'air') return true;
  if (u.domain === 'sea' && g.nav.nearest(p.x, p.y, 'sea', Math.floor(reach(u) / CELL)) < 0) return false;
  return !!g.nav.path(u, p, u.domain).length;
}
// A barricade in a tunnel is the first objective. Attack-move routes up
// to it, while miners, transports and repair crews still need an open path.
const canAssault = (g, u, p) => g.arena.tunnel || canReachFront(g, u, p);

function scoutReport(g, t) {
  const { ai, id } = t;
  if (t.difficulty === 'story' || (g.mission && t.difficulty === 'standard' && g.time < 110)) return;
  let air = 0,
    armor = 0,
    tanks = 0,
    infantry = 0,
    flak = 0,
    walkers = 0,
    towers = 0,
    ships = 0;
  for (const u of g.actors) {
    if (!active(u) || !g.hostile(id, u.team) || !g.visible(u, id)) continue;
    if (fixedWing(u) || u.type === 'silencer' || u.type === 'magpie') air++;
    if (u.domain === 'sea') ships++;
    if (g.skirmish) {
      if (u.type === 'flak' || u.type === 'antiair') flak++;
      if (types[u.type].infantry && types[u.type].damage) infantry++;
      if (u.type === 'strider') walkers++;
      if (['vanguard', 'breaker', 'chimera'].includes(u.type)) tanks++;
    }
    if (['vanguard', 'strider', 'titan', 'chimera', 'ram', 'barrage', 'breaker', 'kiln'].includes(u.type)) armor++;
    if (u.type === 'tower' || u.type === 'bunker' || u.type === 'antiair' || specialistDefenses.includes(u.type))
      towers++;
  }
  // Retain a threat long enough to finish a build after losing sight of it.
  if (air >= 2) {
    if (!(ai.airUntil > g.time)) ai.plan = Math.min(ai.plan, g.time + 1.5);
    ai.airUntil = g.time + 58;
  }
  if (armor >= 4) ai.armorUntil = g.time + 52;
  if (towers >= 3) ai.fortsUntil = g.time + 71;
  if (ships >= 2 && tacticalAI(g, t)) ai.fleetUntil = g.time + 55;
  if (!g.skirmish) return;
  const counter =
    air >= 2
      ? 'flak'
      : tanks >= 3
        ? 'strider'
        : walkers >= 3
          ? 'ranger'
          : infantry >= 6
            ? 'grenadier'
            : towers >= 3 || flak >= 2
              ? 'siege'
              : null;
  if (counter) {
    ai.counter = counter;
    ai.respondUntil = g.time + 38;
    // A costly air opening loses its edge once the enemy fields air defense.
    if (ai.opening && flak >= 2 && t.style === 'air') t.style = 'balanced';
  }
}
function covertOrders(g, t, units, target) {
  const { id, ai } = t;
  if (g.skirmish && !ai.wave && t.style !== 'spy') return;
  if ((t.style !== 'spy' && (t.side !== 2 || g.mission)) || !t.ready.relay || cooperative(g.story.kind)) return;
  if (ai.infiltrating && !g.get(ai.infiltrating)) {
    // Own infiltration grants a temporary sweep over the other base.
    if (g.scans.some(s => s.team === id && s.radius > powers.scan.radius && s.until > g.time + 27)) {
      ai.attack = g.time;
      ai.breach = g.time + 18;
    }
    ai.infiltrating = null;
  }
  if (g.time < ai.spyAt) return;
  const spy = units.find(u => u.type === 'spy' && active(u) && !u.order);
  if (!spy) {
    if (
      t.credits > 850 &&
      !units.some(u => u.type === 'spy' || u.queue?.some(j => j.type === 'spy')) &&
      !g.train(id, 'spy')
    )
      ai.spyAt = g.time + 8;
    return;
  }
  const door = closest(
    spy,
    g.actors,
    v =>
      v.building &&
      g.hostile(id, v.team) &&
      !types[v.type].defense &&
      !types[v.type].strategic &&
      v.type !== 'dock' &&
      g.visible(v, id) &&
      near(v, spy, 410) &&
      g.nav.path(spy, v).length
  );
  if (door) {
    giveOrder(g, [spy], 'infiltrate', door, door);
    ai.infiltrating = spy.id;
    ai.spyAt = g.time + 52;
  } else if (g.arena.islands && !g.nav.path(spy, target).length) {
    const boat = units.find(
      v => isTransport(v) && !v.landingSite && !v.dropSite && carrying(v) < 6 && near(v, t.home, 600)
    );
    if (boat) {
      if (!carrying(boat)) boat.embarkAt = g.time;
      giveOrder(g, [spy], 'enter', boat, boat);
    }
  } else {
    const flank = { x: target.x, y: clamp(target.y + (ai.wave % 2 ? 235 : -235), 85, HEIGHT - 85) };
    giveOrder(g, [spy], 'move', flank);
    ai.spyAt = g.time + 3;
  }
}
// Scout the nearest seam when the refinery is still in fog. Break off the
// approach for a loaded hauler only after someone actually spots it.
function raidSupplies(g, t, army, target) {
  const { id, ai } = t;
  if (g.time < modes[t.difficulty].first * (t.style === 'rush' ? 0.5 : 0.75)) return;
  const raiders = army.filter(u => types[u.type].raidFreight);
  if (!raiders.length) return;
  const crews = [];
  for (const u of raiders) {
    const prey = g.nearby(u, 380).filter(v => validTarget(g, u, v) && g.visible(v, id));
    const loot =
      closest(u, prey, v => v.type === 'harvester' && v.cargo > 0) ||
      closest(u, prey, v => v.type === 'refinery' || v.type === 'harvester');
    if (loot) {
      if (u.order?.id !== loot.id) giveOrder(g, [u], 'attack', loot, loot);
    } else if (!u.order && !u.target) crews.push(u);
  }
  if (!crews.length || ai.raidAt > g.time) return;
  const contacts = Object.values(g.vision[id].contacts);
  const goal =
    closest(t.home, contacts, b => b.type === 'refinery' && !g.teams[b.team].out) ||
    closest(target, g.ore, o => o.stock > 0 && near(o, target, 560));
  if (!goal) return;
  giveOrder(g, crews, 'attackMove', goal);
  ai.raidAt = g.time + 20;
}
function gridPost(g, t, target) {
  const type = g.options.mode === 'control' ? 'uplink' : 'pump';
  return closest(t.home, g.actors, u => u.type === type && g.visible(u, t.id)) || target;
}
// Use the same construction range, scouting and engineer placement rules as a player.
function expandMine(g, t, units) {
  const { ai, id } = t;
  const mines = units.filter(u => u.type === 'refinery');
  if (!t.ready.refinery || mines.length > 1 || (ai.opening !== 'expand' && g.time < 52)) return false;
  const contacts = Object.values(g.vision[id].contacts);
  const ore = closest(
    t.home,
    g.ore,
    o =>
      o.rich &&
      o.stock > 1000 &&
      !g.actors.some(u => u.type === 'refinery' && g.allied(id, u.team) && near(o, u, 260)) &&
      !contacts.some(b => near(b, o, 350) && (types[b.type].defense || isHeadquarters(b) || b.type === 'refinery')) &&
      !g.actors.some(u => g.hostile(id, u.team) && isFighter(u) && near(o, u, 280) && g.visible(u, id)) &&
      g.nav.path(t.home, o).length
  );
  if (!ore) return false;
  const hub = closest(ore, units, u => g.buildReach(u, 'refinery'));
  if (!hub) return false;
  const bearing = simAngle(hub.y - ore.y, hub.x - ore.x);
  for (let i = 0; i < 24; i++) {
    const a = bearing + (i * Math.PI) / 6,
      r = i < 12 ? 125 : 196;
    const p = { x: ore.x + r * simCos(a), y: ore.y + r * simSin(a) };
    if (!g.nav.clear(p, ore, 'terrain') || g.placement(id, 'refinery', p)) continue;
    if (t.credits < types.refinery.cost) ai.saving = types.refinery.cost;
    else if (g.build(id, 'refinery', p)) return false;
    else ai.expanded = true;
    return true;
  }
  const scout = closest(
    ore,
    units,
    u => u.type === 'engineer' && active(u) && (!u.order || u.order.mode === 'move') && canReachFront(g, u, ore)
  );
  if (!scout || near(scout, ore, 100)) return false;
  if (!scout.order || !near(scout.order, ore, 50)) {
    giveOrder(g, [scout], 'move', ore);
    const guards = units
      .filter(u => isFighter(u) && active(u) && !u.order && !u.target && u.type !== 'hero' && canReachFront(g, u, ore))
      .slice(0, 2);
    if (guards.length) giveOrder(g, guards, 'attackMove', ore);
  }
  ai.saving = types.refinery.cost;
  return true;
}
// Computer players use the same economy, visibility, build ranges and orders
// as people. Their starting intelligence includes the other landing zones.
function computerBuild(g, t, type, focus) {
  if (g.requirement(t.id, type)) return false;
  const lantern = type === 'lantern',
    expansion = type === 'refinery' && t.ready.refinery && tacticalAI(g, t);
  const hubs = lantern ? g.active(t.id).filter(u => u.building && u.linked) : g.active(t.id, 'hq');
  if (lantern) {
    if (!hubs.length) return false;
    const post = gridPost(g, t, focus);
    if (!hubs.some(u => near(u, post, GRID_RADIUS))) focus = post;
  }
  if (!hubs.length || (types[type].defense && t.style === 'fortify')) hubs.push(...g.active(t.id, 'depot'));
  if (expansion) {
    const ore = closest(
      t.home,
      g.ore,
      o => o.stock > 2000 && !g.actors.some(v => v.type === 'refinery' && v.team === t.id && near(o, v, 320))
    );
    if (ore) {
      focus = ore;
      const ox = g.active(t.id, 'ox')[0];
      if (ox && !ox.order && !near(ox, ore, OX_RADIUS) && canReachFront(g, ox, ore)) {
        giveOrder(g, [ox], 'move', ore);
        return true;
      }
      if (ox?.order?.mode === 'move' && near(ox.order, ore, 30)) return true;
      hubs.push(
        ...g
          .active(t.id)
          .filter(
            u =>
              g.buildReach(u, type) &&
              ['depot', 'factory', 'plant', 'sunwell', 'loom', 'lantern', 'barracks', 'ox', 'market'].includes(u.type)
          )
      );
    }
  }
  const hub = closest(focus, hubs);
  if (!hub) return false;
  const radius = g.buildReach(hub, type);
  const facing = simAngle(focus.y - hub.y, focus.x - hub.x);
  const preferred = types[type].defense ? 290 : expansion ? 260 : 146;
  for (let n = 0; n < 270; n++) {
    const a = facing + (n % 2 ? -1 : 1) * (n % 38) * 0.166;
    const r = lantern
      ? radius - 40 - (n % 4) * 55
      : type === 'dock'
        ? radius - 55 * Math.floor(n / 38)
        : clamp(preferred + ((n % 7) - 3) * 48, 105, radius);
    const p = { x: hub.x + simCos(a) * r, y: hub.y + simSin(a) * r };
    if (!g.placement(t.id, type, p) && !g.build(t.id, type, p)) return true;
  }
  return false;
}
function planBase(g, t, target, units) {
  const { id, ai } = t,
    naval = g.arena.islands,
    count = type => units.filter(u => u.type === type).length;
  const mode = modes[t.difficulty];
  if (g.time < ai.plan) return;
  ai.plan = g.time + mode.plan;
  if (g.skirmish) {
    ai.saving = 0;
    if (g.time < 90) ai.plan = g.time + Math.min(6, mode.plan);
  }
  const power = powerBuilding(t.side);
  const modern = factionPlay(g);
  const motor = modern && t.side === 2 ? 'market' : 'factory';
  const program = [power, 'barracks', 'refinery', motor];
  if (t.side === 2 && !modern) program.splice(3, 0, 'market');
  if (!t.side && !g.mission) program.splice(modern ? 3 : 4, 0, 'loom', 'lantern');
  program.push('relay', 'tower');
  if (airDoctrine(g, t)) program.push('hangar', power, 'lab', 'hangar');
  if (t.style === 'fortify') program.push('tower', 'antiair', power, 'tower');
  if (t.style === 'fortify' && tacticalAI(g, t)) program.push('bunker');
  if (naval) program.push('dock', 'hangar', 'antiair');
  if (t.style === 'rush') program.push(motor);
  program.push(power, 'lab', 'refinery', 'hangar', 'antiair', 'tower', power, motor, 'nexus', 'tower', 'antiair');
  if (g.options.rulesVersion >= 10 && !g.mission) {
    const workshop = modern && t.path !== 'air' ? program.indexOf('relay') : program.indexOf('lab');
    program.splice(workshop + 1, 0, specialistWorks[t.side]);
    program.splice(program.lastIndexOf('antiair'), 0, specialistDefenses[t.side]);
  }
  if (!g.mission && t.side !== 2) program.splice(program.indexOf('nexus'), 0, t.side ? 'forge' : 'lantern');
  if (modern && t.side === 0) program.push('lantern', 'lantern');
  if ((!t.online && t.blackout < g.time) || (t.supply - t.demand < 30 && count(power) < 5)) {
    if (!units.some(u => u.type === power && !active(u))) computerBuild(g, t, power, t.home);
    return;
  }
  if ((g.skirmish || tacticalAI(g, t)) && !count('refinery')) {
    if (computerBuild(g, t, 'refinery', closest(t.home, g.ore, o => o.stock > 0) || t.home) || g.skirmish) return;
  }
  if (
    ai.airUntil > g.time &&
    count('antiair') < (t.difficulty === 'standard' ? 2 : 3) &&
    computerBuild(g, t, 'antiair', target)
  )
    return;
  if (ai.armorUntil > g.time && count('tower') < 2 && computerBuild(g, t, 'tower', target)) return;
  // Let the first sortie launch before another building takes its budget.
  if (g.skirmish && !ai.wave && t.ready.plant && g.time < mode.first + 20) {
    const priority =
      t.style === 'spy' ? ['barracks', 'relay'] : t.style === 'air' && !t.ready.hangar ? ['relay', 'hangar'] : [];
    const next = priority.find(type => !t.ready[type]);
    if (next && (count(next) || t.credits < types[next].cost || computerBuild(g, t, next, target))) return;
    if (t.style === 'air' && count('fighter') < 2 && t.credits < types.fighter.cost * 2) return;
    if (t.style === 'spy' && !ai.spyAt && t.credits < 900) return;
  }
  if (g.skirmish && expandMine(g, t, units)) return;
  if (
    !g.skirmish &&
    tacticalAI(g, t) &&
    count('ox') &&
    count('refinery') === 1 &&
    computerBuild(g, t, 'refinery', target)
  )
    return;
  const requests = {};
  for (const type of program) {
    requests[type] = (requests[type] || 0) + 1;
    if (count(type) >= requests[type]) continue;
    if (modern && type === 'hangar' && t.ready.hangar >= requests[type]) continue;
    if (type === 'nexus' && (!g.options.superpowers || g.mission || t.difficulty === 'story')) continue;
    if (type === 'dock' && g.story.kind === 'landing') continue;
    if (type === 'refinery' && count(type) && t.credits < 1500) continue;
    if (t.credits < types[type].cost) {
      if (g.skirmish && t.ready.refinery && !g.requirement(id, type, true)) ai.saving = types[type].cost;
      break;
    }
    if (computerBuild(g, t, type, target)) return;
  }
  if (t.cap - t.count < 7 && t.cap < MAX_CAP) computerBuild(g, t, 'barracks', target);
}
function runLoom(g, t, units, target, count) {
  const project = ['mirrors', 'kite', 'joinery', 'ox', 'resonance', 'qilin'].find(k => !t.tech[k] && !count(k));
  if (
    project &&
    t.online &&
    t.credits > types[project].cost + 200 &&
    !units.some(u => u.type === 'loom' && u.queue.length)
  )
    g.train(t.id, project);
  // A fixed line supplies the outpost. Only the last span moves with the front.
  const kite = units.find(u => u.type === 'kite' && active(u) && !u.order);
  const front = closest(target, units, u => active(u) && isFighter(u) && (u.target || u.order?.mode === 'attackMove'));
  const gap = units.find(u => u.type === 'lantern' && active(u) && !u.linked);
  const goal = gap || front || gridPost(g, t, target);
  const root = closest(goal, units, u => u.building && u.linked);
  if (!root) return;
  const guardian = units.find(u => u.type === 'qilin' && active(u) && !u.target && !u.order && near(u, t.home, 465));
  if (guardian && !near(guardian, root, GRID_RADIUS)) giveOrder(g, [guardian], 'attackMove', root);
  if (!kite) return;
  const f = Math.min(1, (GRID_REACH - 40) / Math.max(1, dist(root, goal)));
  const p = { x: root.x + (goal.x - root.x) * f, y: root.y + (goal.y - root.y) * f };
  if (!kite.linked || !near(kite, p, 90)) giveOrder(g, [kite], 'move', p);
}
function aiProduce(g, t, units, target) {
  const { id, ai } = t;
  if (g.time < ai.train) return;
  const mode = modes[t.difficulty];
  ai.train = g.time + mode.plan * 0.62;
  const count = type =>
    units.filter(u => u.type === type).length +
    units.reduce((n, u) => n + (u.queue?.filter(j => j.type === type).length || 0), 0);
  if (g.skirmish) {
    if (!t.ready.refinery) return;
    if (count('harvester') < t.ready.refinery && t.ready.factory && !g.train(id, 'harvester')) return;
    const response = ai.respondUntil > g.time && ai.counter;
    if (response && count(response) < (response === 'ranger' ? 7 : 3) && !g.train(id, response)) return;
    if (!ai.wave && !response) {
      if (t.style === 'air' && count('fighter') < 2) {
        if (t.ready.hangar) g.train(id, 'fighter');
        return;
      }
      if (t.style === 'spy' && !ai.spyAt) return;
      if (t.style === 'rush' && !g.train(id, t.side === 2 ? 'corsair' : 'skimmer')) return;
    }
    if (t.credits < (ai.saving || 0) + 150) return;
  }
  // Do not spend the last working capital on infantry while rebuilding income.
  if (tacticalAI(g, t) && !count('refinery') && t.credits < types.refinery.cost + 400) return;
  if (!g.skirmish && count('harvester') < Math.max(1, Math.min(4, (t.ready.refinery || 0) + 1)))
    g.train(id, 'harvester');
  const technicians = g.options.mode === 'control' && g.arena.islands ? 2 : 1;
  if (
    count('engineer') < technicians &&
    g.actors.some(u => (types[u.type].strategic && !g.allied(id, u.team)) || u.broken)
  )
    g.train(id, 'engineer');
  const island = g.arena.islands,
    ready = t.ready;
  if (!g.mission && !t.side && ready.loom) {
    runLoom(g, t, units, target, count);
    // Leave enough for the Ox's expansion and first guardian once a defense is in place.
    const expanding = !g.skirmish && tacticalAI(g, t) && count('ox') && count('refinery') === 1;
    const guarding = t.tech.resonance && !count('qilin');
    if (t.count >= 12 && t.credits < 1300 && (expanding || guarding)) return;
  }
  if (island && ready.barracks && ready.factory && !count('carrier')) g.train(id, 'carrier');
  if (
    island &&
    tacticalAI(g, t) &&
    ready.hangar &&
    t.credits > 2300 &&
    !count('dropship') &&
    units.filter(u => u.domain === 'land' && isFighter(u) && near(u, t.home, 550)).length >= 8
  )
    g.train(id, 'dropship');
  const signature = commanders[t.commander][0];
  if (t.side === 2 && ready.market && !g.mission) {
    // Spend wreckage before hiring another crew. Keep the market queue short
    // so a newly salvaged hull can take the next slot.
    if (!units.some(u => u.type === 'market' && u.queue.length)) {
      for (const type of ['chimera', 'corsair', signature]) {
        if (type === 'corsair' && count(type) >= 2) continue;
        if (t.credits >= types[type].cost + 350 && !g.train(id, type)) break;
      }
    }
  } else if (t.credits > 2750 && !count(signature) && (!g.mission || t.difficulty === 'brutal')) g.train(id, signature);
  if (t.credits > 1600 && ready.lab && !units.find(u => u.type === 'lab' && u.queue.length)) {
    const tech = ['drills', 'flux', 'armor', 'servos', 'optics', 'mastery'].find(k => !t.tech[k]);
    if (tech) g.train(id, tech);
  }
  const ground = [
    'vanguard',
    'ranger',
    'strider',
    'skimmer',
    'vanguard',
    'wisp',
    'ranger',
    'siege',
    'fighter',
    'vanguard',
    'strider',
    'bomber',
  ];
  const fleet = [
    'fighter',
    'cutter',
    'bomber',
    'fighter',
    'cruiser',
    'ranger',
    'strider',
    'bomber',
    'sub',
    'wisp',
    'vanguard',
  ];
  const roster = airDoctrine(g, t)
    ? ['fighter', 'ranger', 'fighter', 'bomber', 'wisp', 'fighter', 'vanguard', 'bomber']
    : island
      ? fleet
      : t.style === 'rush'
        ? ['skimmer', 'vanguard', 'ranger', 'vanguard', 'strider', 'fighter', 'wisp']
        : t.style === 'fortify'
          ? ['strider', 'siege', 'vanguard', 'wisp', 'ranger', 'fighter', 'siege']
          : ground;
  const specialists = g.options.rulesVersion >= 10 && !g.mission;
  if (factionPlay(g) && !island) {
    if (!t.side) roster.splice(1, 0, 'skimmer', 'strider');
    if (t.path === 'armor') roster.splice(1, 0, 'vanguard');
    if (t.path === 'guerrilla') roster.splice(1, 0, 'corsair', 'jackal');
  }
  if (specialists) {
    if (!island) roster.splice(2, 0, count('ranger') >= 3 && !count('medic') ? 'medic' : 'grenadier');
    if (ready[specialistWorks[t.side]]) {
      for (const [i, k] of specialistLines[t.side].entries()) {
        if (island && types[k].domain !== 'air') continue;
        if ((k === 'crane' || k === 'magpie') && count(k)) continue;
        roster.splice(1 + 3 * i, 0, k);
      }
    }
  }
  const amount = t.difficulty === 'brutal' || (t.credits > 2100 && t.difficulty !== 'story') ? 2 : 1;
  for (let n = 0; n < amount; n++) {
    if (t.count + t.queued >= t.cap || t.count > mode.size * 5 + 8) break;
    if (n === 0 && t.credits > 900) {
      if (specialists && ai.airUntil > g.time && count('flak') < 2 && !g.train(id, 'flak')) continue;
      if (specialists && t.side === 1 && ai.fortsUntil > g.time && count('silencer') < 2 && !g.train(id, 'silencer'))
        continue;
      const counter =
        ai.airUntil > g.time
          ? ready.hangar
            ? 'fighter'
            : 'ranger'
          : ai.fleetUntil > g.time && ready.dock
            ? count('sub') < 2
              ? 'sub'
              : 'cruiser'
            : ai.armorUntil > g.time
              ? 'vanguard'
              : ai.fortsUntil > g.time
                ? island
                  ? 'bomber'
                  : 'siege'
                : null;
      if (counter && !g.train(id, counter)) continue;
    }
    if (t.credits > 3500 && ready.lab && !count('titan') && !g.train(id, 'titan')) continue;
    for (let i = 0; i < roster.length; i++) {
      const k = roster[ai.roster++ % roster.length];
      if (t.credits < types[k].cost + (ready.factory ? 120 : 450) && t.count > 4) continue;
      if (g.train(id, k) === '') break;
    }
  }
}
function claimNeutral(g, t, units) {
  if (t.ai.capture > g.time) return;
  t.ai.capture = g.time + 12;
  const priorities = g.options.mode === 'control' ? ['uplink', 'pump', 'depot'] : ['pump', 'uplink', 'depot'];
  const claimed = new Set(
    g.actors
      .filter(u => g.allied(t.id, u.team) && (u.order?.mode === 'capture' || u.dropSite))
      .map(u => u.dropSite || u.order.id)
  );
  for (const u of units) {
    if (!active(u) || u.type !== 'engineer' || u.order) continue;
    const crossing = closest(u, g.actors, b => b.type === 'bridge' && b.broken && !claimed.has(b.id));
    if (crossing) {
      claimed.add(crossing.id);
      giveOrder(g, [u], 'repair', crossing, crossing);
      continue;
    }
    let site;
    for (const type of priorities) {
      site = closest(
        u,
        g.actors,
        b =>
          b.type === type &&
          !claimed.has(b.id) &&
          !g.allied(t.id, b.team) &&
          g.visible(b, t.id) &&
          !(g.mission && g.story.targets.includes(b.id) && b.team < 0) &&
          g.nav.path(u, b).length
      );
      if (site) break;
    }
    if (g.options.mode === 'control' && g.arena.islands && site?.type !== 'uplink' && near(u, t.home, 720)) {
      const remote = closest(
        u,
        g.actors,
        v => v.type === 'uplink' && !claimed.has(v.id) && !g.allied(t.id, v.team) && g.visible(v, t.id)
      );
      const ferry = units.find(
        v => isTransport(v) && !v.dropSite && !v.landingSite && carrying(v) < 5 && near(v, t.home, 650)
      );
      if (remote && ferry) {
        claimed.add(remote.id);
        ferry.dropSite = remote.id;
        ferry.embarkAt = g.time;
        if (ferry.order) giveOrder(g, [ferry], 'stop');
        giveOrder(g, [u], 'enter', ferry, ferry);
        continue;
      }
    }
    if (!site) continue;
    claimed.add(site.id);
    giveOrder(g, [u], 'capture', site, site);
  }
}
const isTransport = u => u.type === 'carrier' || u.type === 'dropship';
function navalOrders(g, t, units, target) {
  const id = t.id;
  const contacts = Object.values(g.vision[id].contacts);
  const escort = units.find(u => u.type === 'carrier' && u.landingSite && carrying(u));
  for (const u of units) {
    if (u.domain === 'sea' && !u.order && !u.service && !u.target) {
      const dock = closest(u, contacts, b => b.type === 'dock' && !g.teams[b.team].out);
      const goal = escort && u.type === 'cutter' ? escort.landingSite : dock || target;
      const cell = g.nav.nearest(goal.x, goal.y, 'sea');
      if (cell >= 0 && !near(u, centerOf(cell), 48)) giveOrder(g, [u], 'attackMove', centerOf(cell));
    }
    if (!isTransport(u) || !active(u)) continue;
    const drop = g.get(u.dropSite);
    if (drop && !u.landingSite) {
      if (u.passengers.some(i => g.get(i)?.type === 'engineer')) {
        const berth = g.nav.nearest(drop.x, drop.y, 'land');
        if (berth >= 0) {
          u.landingSite = centerOf(berth);
          giveOrder(g, [u], 'move', u.landingSite);
          continue;
        }
      }
      if (g.time - u.embarkAt < 15) continue;
      u.dropSite = null;
    }
    if (u.landingSite) {
      if (near(u, u.landingSite, 72) || !u.order) {
        const passengers = u.passengers.map(i => g.get(i)).filter(Boolean);
        if (unload(g, u)) {
          const team = passengers.filter(r => !r.inside && r.type !== 'spy');
          giveOrder(g, team.filter(isFighter), 'attackMove', drop || target);
          if (drop)
            giveOrder(
              g,
              team.filter(u => u.type === 'engineer'),
              'capture',
              drop,
              drop
            );
          if (passengers.some(r => !r.inside && r.type === 'spy')) t.ai.spyAt = 0;
        }
        if (!carrying(u)) {
          u.landingSite = null;
          u.dropSite = null;
          u.retries = 0;
          giveOrder(g, [u], 'move', t.home);
        } else if (!u.order) {
          // A blocked shore or a partial unload must not strand the transport.
          u.retries = (u.retries || 0) + 1;
          const goal = u.retries > 2 ? t.home : drop || target;
          const cell = g.nav.nearest(goal.x, goal.y, 'land');
          if (cell >= 0) {
            u.landingSite = centerOf(cell);
            giveOrder(g, [u], 'move', u.landingSite);
          }
        }
      }
    } else if (carrying(u) >= 4 || (carrying(u) && g.time > u.embarkAt + 28)) {
      const flank = t.ai.wave % 2 ? 235 : -233;
      const p = g.arena.horizontal
        ? { x: target.x + flank, y: target.y + (target.y < HEIGHT / 2 ? 218 : -218) }
        : { x: target.x + (target.x < WIDTH / 2 ? 218 : -218), y: target.y + flank };
      const cell = g.nav.nearest(p.x, p.y, 'land');
      if (cell < 0) continue;
      u.landingSite = centerOf(cell);
      giveOrder(g, [u], 'move', u.landingSite);
    } else if (near(u, t.home, 460) && !(factionPlay(g) && g.story.kind === 'survival')) {
      const boarding = units.filter(a => a.order?.mode === 'enter' && a.order.id === u.id).length;
      const seats = types[u.type].seats - carrying(u) - boarding;
      if (seats <= 0) continue;
      const riders = units
        .filter(a => canCarry(a, u) && isFighter(a) && !a.service && !a.order && !a.deployed && near(a, u, 700))
        .sort((a, b) => Number(a.domain === 'hover') - Number(b.domain === 'hover') || dist2(a, u) - dist2(b, u))
        .slice(0, seats);
      if (riders.length) {
        if (!u.passengers.length && !boarding) u.embarkAt = g.time;
        if (u.order && g.nav.free(u.x, u.y)) giveOrder(g, [u], 'stop');
        giveOrder(g, riders, 'enter', u, u);
      }
    } else if (!u.order) {
      giveOrder(g, [u], 'move', t.home);
    }
  }
}
function aiPowers(g, t, target, army) {
  const id = t.id,
    ready = key => t.powers[key] >= powers[key].cooldown && g.powerOnline(t, key);
  if (ready('strike') && g.story.kind !== 'countdown' && target !== t.home) {
    if (ready('scan')) g.cast(id, 'scan', target);
    if (target !== t.ai.search) g.cast(id, 'strike', target);
  } else if (
    tacticalAI(g, t) &&
    ready('scan') &&
    !g.vision[id].lit[fogIndex(target)] &&
    (target === t.ai.search || t.ai.attack < g.time + 12) &&
    (!g.powerOnline(t, 'strike') || (t.powers.strike || 0) < powers.strike.cooldown - powers.scan.cooldown)
  ) {
    g.cast(id, 'scan', target);
  }
  if (ready('field')) {
    const fighting = army.find(u => u.hitAt > g.time - 3 && u.target);
    if (fighting && g.nearby(fighting, 215).filter(u => u.team === id).length > 2) g.cast(id, 'field', fighting);
  }
  if (target !== t.home && ready('drop') && army.some(u => near(u, target, 520))) {
    const p = army.find(u => near(u, target, 490) && g.nav.free(u.x, u.y));
    if (p) g.cast(id, 'drop', p);
  }
}

function useCommanderSkills(g, t, hero) {
  if (!hero || hero.disabled > g.time) return;
  for (const [slot, skill] of legends[hero.legend].entries()) {
    if (slot >= t.skillReady.length) break;
    if (t.skillReady[slot] > g.time) continue;
    const { kind, range, radius } = skill;
    const nearby = g.nearby(hero, range).filter(u => active(u) && g.visible(u, t.id));
    const allies = nearby.filter(u => (kind === 'swarm' || !u.building) && g.allied(t.id, u.team));
    const foes = nearby.filter(u => g.hostile(t.id, u.team) && !u.immune && u.type !== 'wall');
    const enemy = closest(hero, foes);
    let goal = enemy;
    if (skill.impact) {
      let count = 0;
      for (const foe of foes) {
        const n = aimStrike(g, hero, skill, foe, skillRadius(skill, hero.rank)).party?.length || 0;
        if (n > count) {
          count = n;
          goal = foe;
        }
        if (count === skill.cap) break;
      }
      if (!count) continue;
    } else if (kind === 'spring' || kind === 'swarm') {
      goal = closest(hero, allies, u => u.hp < u.max * 0.8 || (kind === 'spring' && u.shield < u.barrier * 0.45));
    } else if (kind === 'heist' || kind === 'lien') {
      goal = closest(hero, foes, u => u.building && !types[u.type].strategic && !types[u.type].raid);
    } else if (kind === 'refit') {
      goal = closest(hero, allies, u => !types[u.type].infantry && (u.hp < u.max * 0.8 || u.target));
    } else if (!enemy) continue;
    else if (['veil', 'rampart', 'drain', 'ambush'].includes(kind)) {
      goal = closest(enemy, allies, u => isFighter(u) && (u.target || u.hitAt > g.time - 3));
    } else if (kind === 'redoubt' || kind === 'marines') {
      goal = { x: (hero.x + enemy.x) / 2, y: (hero.y + enemy.y) / 2 };
    } else if (kind === 'charge') {
      if (near(hero, enemy, 95) || hero.hp < hero.max * 0.4 || !canReachFront(g, hero, enemy)) continue;
    } else if (kind !== 'escort') {
      // Center bombardments and snares on groups that can actually be hit.
      const targets = foes.filter(u => kind !== 'snare' || (!u.building && !types[u.type].raid));
      goal = null;
      let best = 0;
      for (const u of targets) {
        let hits = 0;
        for (const v of targets) if (near(u, v, radius)) hits++;
        if (hits > best) {
          best = hits;
          goal = u;
        }
      }
    }
    if (goal) g.command(t.id, { act: 'skill', slot, ...point(goal) });
  }
}

function rotateForRepairs(g, t, u) {
  if (u.service) {
    const station = g.get(u.service);
    if (u.hp >= u.max * 0.83 || u.serviceUntil < g.time || !active(station) || !g.allied(u.team, station.team)) {
      giveOrder(g, [u], 'stop');
      u.service = null;
      u.nextService = g.time + 18;
    } else if (!u.order && u.stance !== 'hold') giveOrder(g, [u], 'hold');
    return;
  }
  if (u.hp > u.max * 0.32 || u.nextService > g.time || (types[u.type].cost < 450 && !u.rank && u.type !== 'hero'))
    return;
  u.nextService = g.time + 6;
  const site = closest(
    u,
    g.actors,
    b =>
      active(b) &&
      b.disabled <= g.time &&
      g.allied(t.id, b.team) &&
      (b.type === 'depot' ||
        (b.type === 'dock' && u.domain === 'sea') ||
        (b.type === 'hangar' && u.domain === 'air') ||
        (b.type === 'rig' && b !== u && !b.moving && u.domain === 'land' && !types[u.type].infantry)) &&
      near(u, b, u.domain === 'air' ? 1450 : 850) &&
      canReachFront(g, u, b)
  );
  if (!site) return;
  u.service = site.id;
  u.serviceUntil = g.time + 42;
  giveOrder(g, [u], 'move', site);
}

function reinforceAlly(g, t, army) {
  if (t.ai.assist > g.time || t.ai.help > g.time) return;
  const base = g.actors.find(
    b => isHeadquarters(b) && b.team !== t.id && g.allied(t.id, b.team) && g.time - b.hitAt < 5
  );
  if (!base) return;
  t.ai.assist = g.time + 16;
  const relief = army
    .filter(u => !u.target && !u.order && !u.deployed && canAssault(g, u, base))
    .sort((a, b) => dist2(a, base) - dist2(b, base))
    .slice(0, 5);
  if (!relief.length) return;
  giveOrder(g, relief, 'attackMove', base);
  g.message(base.team, 'support', cast[t.commander][0] + ' · Sending ' + relief.length + ' to defend your HQ', base);
}

function fieldOrdersAI(g, t, units) {
  for (const u of units) {
    if (!isFighter(u) || !active(u) || u.order?.mode === 'enter') continue;
    rotateForRepairs(g, t, u);
    if (u.service || u.type !== 'siege' || u.order?.mode === 'move') continue;
    // Set up within sight of a static objective. Pack up when a target falls.
    const building = closest(u, g.nearby(u, 380), v => v.building && validTarget(g, u, v) && g.visible(v, t.id));
    if (building && !u.deployed) giveOrder(g, [u], 'deploy');
    else if (!building && u.deployed && !u.target) giveOrder(g, [u], 'deploy');
  }
  if (t.style !== 'fortify' || t.ai.garrison > g.time) return;
  t.ai.garrison = g.time + 14;
  const post = closest(
    t.home,
    g.actors,
    b =>
      active(b) &&
      carrying(b) < 3 &&
      ((b.type === 'bunker' && b.team === t.id) ||
        (b.type === 'house' && (b.team === t.id || b.team < 0) && near(b, t.home, 550)))
  );
  if (!post) return;
  const guards = units.filter(u => u.type === 'ranger' && active(u) && !u.order && !u.target && near(u, post, 600));
  if (guards.length) giveOrder(g, guards.slice(0, 3 - carrying(post)), 'enter', post, post);
}

function advanceSquad(g, t, squad, objective) {
  const { id, style, ai } = t;
  const contacts = Object.values(g.vision[id].contacts);
  const air = airDoctrine(g, t),
    rush = style === 'rush' || (factionPlay(g) && t.path === 'guerrilla');
  if (air || rush || (squad.length >= 9 && ai.wave % 2)) {
    const priority = air ? ['nexus', 'hangar', 'factory', 'refinery'] : ['refinery', 'plant', 'sunwell'];
    const secondary = closest(
      objective,
      contacts,
      b =>
        priority.includes(b.type) &&
        !g.teams[b.team].out &&
        !near(b, objective, 100) &&
        (!air || !contacts.some(a => a.type === 'antiair' && near(a, b, 245)))
    );
    if (secondary) {
      const wing = squad
        .filter(u => (air ? fixedWing(u) : u.type !== 'hero' && types[u.type].speed >= 60 && types[u.type].damage))
        .slice(0, Math.ceil(squad.length * 0.45));
      if (wing.length >= 2) {
        const quarry = g.get(secondary.id);
        if (g.skirmish && g.visible(quarry, id) && g.hostile(id, quarry.team))
          giveOrder(g, wing, 'attack', quarry, quarry);
        else giveOrder(g, wing, 'attackMove', secondary);
        squad = squad.filter(u => !wing.includes(u));
      }
    }
  }
  if (style === 'fortify' || ai.fortsUntil > g.time || squad.some(u => u.type === 'hero')) {
    const troops = squad.filter(u => u.domain === 'land');
    if (troops.length >= 3) {
      const lead = closest(objective, troops);
      const facing = simAngle(objective.y - lead.y, objective.x - lead.x);
      giveOrder(g, troops, 'attackMove', objective, null, false, facing);
      squad = squad.filter(u => u.domain !== 'land');
    }
  }
  if (squad.length) giveOrder(g, squad, 'attackMove', objective);
}
function think(g, t) {
  const { id, ai } = t;
  ai.think = g.time + 1 + (id % 3) * 0.08;
  if (t.raiders || t.out) return;
  const units = g.list(id),
    settings = modes[t.difficulty];
  if (g.skirmish && t.style === 'balanced' && !ai.opening) chooseOpening(g, t);
  // A disconnected captain can leave the only headquarters packed. Finish
  // its move and find a larger clearing if it stopped against a building.
  if (t.side === 2) {
    for (const u of units) {
      if (u.type !== 'caravan' || !active(u) || u.disabled > g.time || u.order?.mode === 'move') continue;
      if (giveOrder(g, [u], 'deploy')) {
        const site = openSpot(g, 'hq', u, 260);
        if (site && canReachFront(g, u, site)) giveOrder(g, [u], 'move', site);
      }
    }
  }
  const target = frontObjective(g, t),
    tactical = tacticalAI(g, t);
  for (const u of units) if (u.building && u.hp < u.max * 0.72 && t.credits > 520) u.repair = true;
  scoutReport(g, t);
  if (factionPlay(g)) factionTactics(g, t, units, target);
  planBase(g, t, target, units);
  covertOrders(g, t, units, target);
  aiProduce(g, t, units, target);
  claimNeutral(g, t, units);
  if (tactical) fieldOrdersAI(g, t, units);
  const army = units.filter(
    u =>
      isFighter(u) &&
      active(u) &&
      u.domain !== 'sea' &&
      !u.service &&
      !u.deployed &&
      !u.refit &&
      u.order?.mode !== 'enter'
  );
  if (t.side === 2 && !g.mission && !cooperative(g.story.kind)) raidSupplies(g, t, army, target);
  if (g.options.rulesVersion >= 7)
    useCommanderSkills(
      g,
      t,
      army.find(u => u.type === 'hero')
    );
  aiPowers(g, t, target, army);
  const threat = closest(
    t.home,
    g.actors,
    u => g.hostile(id, u.team) && g.visible(u, id) && isFighter(u) && near(u, t.home, 515)
  );
  if (threat) {
    for (const a of army)
      if (near(a, t.home, 650) && (!a.order || (a.order.mode === 'attackMove' && !a.target)))
        giveOrder(g, [a], 'attackMove', threat);
  } else if (!g.mission && g.options.format === 'teams') reinforceAlly(g, t, army);
  if (g.arena.islands && g.time > 32) navalOrders(g, t, units, target);
  if (g.story.kind === 'survival') return;
  if (g.skirmish && !ai.wave && t.style === 'air' && !army.some(fixedWing) && g.time < settings.first + 20) return;
  // After the opening, an exposed expansion is a reason to attack early.
  // A remembered site can draw a probe but never grants sight of its owner.
  let raid;
  if (g.skirmish && tactical && ai.wave && !threat && g.time >= ai.attack - settings.period * 0.35) {
    const contacts = Object.values(g.vision[id].contacts);
    raid = closest(
      t.home,
      contacts,
      b =>
        b.type === 'refinery' &&
        !g.teams[b.team].out &&
        !contacts.some(w => (types[w.type].defense || isHeadquarters(w)) && near(b, w, 330))
    );
  }
  if (!raid && g.time < ai.attack) return;
  let objective = raid || target;
  const island = g.arena.islands && !g.nav.path(t.home, objective).length;
  const available = army.filter(u => !u.order && !u.target && canAssault(g, u, objective));
  const desperate = g.time > 280 && t.credits < 500 && !t.ready.refinery;
  const reserve =
    island || t.style === 'rush' || ai.breach > g.time || target === ai.search || desperate
      ? 0
      : settings.reserve + (t.style === 'fortify' ? 2 : 0);
  if (available.length <= reserve) {
    ai.attack = g.time + 7;
    return;
  }
  const size = Math.min(available.length - reserve, settings.size + Math.floor(ai.wave * 1.6));
  const squad = available
    .sort(
      (a, b) =>
        (g.skirmish && t.style === 'air' && Number(fixedWing(b)) - Number(fixedWing(a))) ||
        Number(b.type === 'hero') - Number(a.type === 'hero') ||
        dist2(a, objective) - dist2(b, objective)
    )
    .slice(0, size);
  if (g.options.mode === 'control' && ai.wave % 2 === 0) {
    objective = closest(t.home, Object.values(g.vision[id].contacts), u => u.type === 'uplink') || target;
  } else if (g.story.kind === 'capture' && g.get(g.story.targets[0])?.team === 0) objective = g.get(g.story.targets[0]);
  else if (!raid && ai.wave % 3 === 1 && !island) {
    objective =
      closest(target, g.actors, u => u.type === 'refinery' && g.hostile(id, u.team) && g.visible(u, id)) || target;
  }
  if (tactical) advanceSquad(g, t, squad, objective);
  else giveOrder(g, squad, 'attackMove', objective);
  const scout = units.find(u => u.type === 'crane' && active(u) && !u.order);
  if (scout) giveOrder(g, [scout], 'guard', squad[0], squad[0]);
  ai.wave++;
  ai.attack = g.time + (target === ai.search ? 12 : settings.period * (t.style === 'rush' ? 0.69 : 1));
}
