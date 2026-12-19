'use strict';

const formations = ['box', 'line', 'wedge', 'spread'];
const specialOrders = ['stop', 'hold', 'seek', 'unload', 'deploy', 'produce', 'rally'];
const fieldOrders = [
  'move',
  'attackMove',
  'attack',
  'guard',
  'patrol',
  'mine',
  'capture',
  'infiltrate',
  'repair',
  'enter',
  'transit',
];
const rankName = ['Recruit', 'Veteran', 'Elite', 'Ace'];
const carrying = u => u.passengers?.length || 0;
const canTransit = (u, v) =>
  v?.type === 'gate' &&
  u.team === v.team &&
  !u.building &&
  u.type !== 'caravan' &&
  !u.scripted &&
  ['land', 'hover'].includes(u.domain);
function pairedGate(g, gate) {
  const ready = u => active(u) && u.disabled <= g.time;
  if (!ready(gate) || !g.teams[gate.team].online) return null;
  return g.list(gate.team, 'gate').find(u => u !== gate && ready(u));
}
const reach = u =>
  (fieldKit(u)?.range || types[u.type].range || 0) +
  (u.deployed ? 106 : 0) +
  (u.type === 'qilin' && u.energized ? 50 : 0);
const canCarry = (u, v) =>
  !!v?.passengers &&
  u !== v &&
  !u.building &&
  u.domain !== 'air' &&
  u.domain !== 'sea' &&
  !['titan', 'builder', 'carrier', 'harvester', 'caravan', 'camp'].includes(u.type) &&
  !u.expires &&
  !u.scripted &&
  (!v.building || types[u.type].infantry);

function contextOrder(g, u, v) {
  if (!v) return 'move';
  if (v.stock != null) return u.type === 'harvester' ? 'mine' : 'move';
  if (v.type === 'bridge') return u.type === 'engineer' && (v.broken || v.hp < v.max) ? 'repair' : 'move';
  if (canTransit(u, v)) return 'transit';
  if (canCarry(u, v) && (u.team === v.team || v.team === -1)) return 'enter';
  if (u.type === 'engineer' && v.building) {
    if (g.allied(u.team, v.team)) return 'repair';
    if (types[v.type].strategic || g.hostile(u.team, v.team)) return 'capture';
  }
  if (u.type === 'spy' && v.building && g.hostile(u.team, v.team)) return 'infiltrate';
  if (g.hostile(u.team, v.team)) return 'attack';
  if (g.allied(u.team, v.team) && v !== u) return 'guard';
  return 'move';
}

// Stable lateral ordering keeps a column from crossing itself at the destination.
// Choose short-range units for the front and support units for the rear.
function formationPlan(units, p, bearing, shift = false) {
  const formation = units[0]?.formation || 'box',
    n = units.length;
  const origins = units.map(u => (shift ? u.orders?.at(-1) || u.order || u : u));
  const center = { x: 0, y: 0 };
  for (const a of origins) {
    center.x += a.x / n;
    center.y += a.y / n;
  }
  const angle = bearing ?? simAngle(p.y - center.y, p.x - center.x);
  const cos = simCos(angle),
    sin = simSin(angle);
  const width = formation === 'line' ? Math.min(n, 21) : Math.ceil(Math.sqrt(n));
  const spacing = formation === 'spread' ? 82 : 48;
  const rows = Math.ceil(n / width);
  const slots = units.map((_, i) => {
    const row = Math.floor(i / width),
      col = i % width;
    let lateral = (col - (Math.min(width, n - row * width) - 1) / 2) * spacing;
    let forward = ((rows - 1) / 2 - row) * spacing;
    if (formation === 'wedge') {
      const k = i % 21;
      lateral = Math.ceil(k / 2) * (k % 2 ? -1 : 1) * spacing * 0.84;
      forward = (Math.min(21, n) / 5 - Math.ceil(k / 2) - Math.floor(i / 21) * 2) * spacing * 0.78;
    }
    return { lateral, forward, x: p.x + cos * forward - sin * lateral, y: p.y + sin * forward + cos * lateral };
  });
  for (const [axis, bound] of [
    ['x', WIDTH],
    ['y', HEIGHT],
  ]) {
    const coords = slots.map(a => a[axis]);
    const delta = Math.max(24 - Math.min(...coords), Math.min(0, bound - 24 - Math.max(...coords)));
    for (const a of slots) a[axis] += delta;
  }
  const rank = units
    .map((u, i) => {
      const a = origins[i],
        d = types[u.type];
      return {
        i,
        lateral: a.y * cos - a.x * sin,
        depth: a.x * cos + a.y * sin,
        role: d.damage ? (d.range > 235 ? 1 : 0) : 2,
      };
    })
    .sort((a, b) => a.role - b.role || b.depth - a.depth);
  const result = [];
  const pace = Math.min(...units.map(u => u.speed || types[u.type].speed || Infinity));
  for (let i = 0; i < n; i += width) {
    const bySide = rank.slice(i, i + width).sort((a, b) => a.lateral - b.lateral);
    slots
      .slice(i, i + width)
      .sort((a, b) => a.lateral - b.lateral)
      .forEach((a, k) => {
        const order = point(a);
        if (n >= 3) order.anchor = point(p);
        if (bearing != null) Object.assign(order, { bearing, pace });
        result[bySide[k].i] = order;
      });
  }
  return result;
}
function setOrder(u, o) {
  u.order = o;
  u.target = 0;
  u.route = [];
  u.dest = null;
  u.stuck = 0;
  u.moving = false;
  u.work = 0;
  u.mineStopped = u.type === 'harvester' && o?.mode !== 'mine';
  if (o && o.mode !== 'attack') u.deployed = false;
}
function nextOrder(u) {
  setOrder(u, u.orders.shift() || null);
}
function finishMove(u, order) {
  if (order.bearing != null) face(u, { x: u.x + 20 * simCos(order.bearing), y: u.y + 20 * simSin(order.bearing) });
  nextOrder(u);
}
function giveOrder(g, units, action, p = null, target = null, shift = false, bearing = null) {
  if (
    action !== 'context' &&
    !fieldOrders.includes(action) &&
    !specialOrders.includes(action) &&
    !formations.includes(action)
  )
    return 'Invalid command';
  if (!units.length) return 'Select units';
  let plan;
  let count = 0,
    reason = 'Order unavailable for this selection';
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.hp <= 0 || u.inside || u.scripted) continue;
    let mode = action === 'context' ? contextOrder(g, u, target) : action;
    if (mode === 'deploy' && u.side === 2 && factionPlay(g) && (u.type === 'camp' || u.type === 'market')) {
      const error = clans.toggle(g, u);
      if (error) reason = error;
      else count++;
      continue;
    }
    if (mode === 'deploy' && u.side === 2 && isHeadquarters(u)) {
      const error = toggleCaravan(g, u);
      if (error) reason = error;
      else count++;
      continue;
    }
    if (mode === 'unload' && u.passengers) {
      if (unload(g, u)) count++;
      else reason = 'Move closer to clear land';
      continue;
    }
    if (u.building) {
      if (
        (action === 'rally' || action === 'context' || action === 'move') &&
        p &&
        troops.some(t => canProduce(g, u, t))
      ) {
        u.rally = point(p);
        count++;
      }
      continue;
    }
    if (formations.includes(mode)) {
      u.formation = mode;
      count++;
      continue;
    }
    if (mode === 'stop' || mode === 'hold' || mode === 'seek') {
      u.orders = [];
      setOrder(u, null);
      u.stance = mode === 'stop' || u.stance === mode ? 'guard' : mode;
      count++;
      continue;
    }
    if (mode === 'deploy') {
      if (u.type === 'siege') {
        u.orders = [];
        setOrder(u, null);
        u.deployed = !u.deployed;
        count++;
      }
      if (u.type === 'builder') {
        const err = g.placement(u.team, 'hq', u, u);
        if (err) {
          reason = err;
          continue;
        }
        const base = g.create(u.team, 'hq', u.x, u.y);
        u.removed = true;
        u.hp = 0;
        g.effect('built', base);
        g.message(u.team, 'built', 'Expansion HQ online', base);
        g.cleanUp();
        g.rebuild();
        count++;
      }
      continue;
    }
    if (!fieldOrders.includes(mode)) continue;
    if (mode === 'attack' && target?.immune && types[target.type]?.raid) {
      reason = 'Destroy both shield pylons first';
      continue;
    }
    if (mode === 'attack' && (!target?.type || !validTarget(g, u, target, true))) {
      if (target && g.hostile(u.team, target.team) && types[u.type].heal) mode = 'attackMove';
      else {
        reason = 'Select a valid enemy target';
        continue;
      }
    }
    if (mode === 'enter' && (!canCarry(u, target) || !(target.team === u.team || target.team < 0))) continue;
    if (mode === 'transit' && (!canTransit(u, target) || !pairedGate(g, target))) {
      reason = 'Requires two powered Slipgates';
      continue;
    }
    if (mode === 'mine' && (u.type !== 'harvester' || target?.stock == null)) {
      reason = 'Select a crystal field';
      continue;
    }
    if (mode === 'guard' && (!target?.type || target === u || !g.allied(u.team, target.team))) {
      reason = 'Choose a friendly unit';
      continue;
    }
    if (mode === 'infiltrate' && (!target?.building || u.type !== 'spy' || !g.hostile(u.team, target.team))) continue;
    if (
      mode === 'repair' &&
      (u.type !== 'engineer' || !target?.building || !(target.type === 'bridge' || g.allied(u.team, target.team)))
    )
      continue;
    if (mode === 'capture') {
      if (
        !target?.building ||
        u.type !== 'engineer' ||
        target.type === 'hq' ||
        target.type === 'wall' ||
        target.protected ||
        g.allied(u.team, target.team)
      ) {
        reason = 'Cannot capture this site';
        continue;
      }
      if (!types[target.type].strategic && (target.team < 0 || target.hp > target.max * 0.5)) {
        reason = 'Reduce the building below half health';
        continue;
      }
    }
    const aim = p || target;
    if (!aim) continue;
    const ground = ['move', 'attackMove', 'patrol'].includes(mode);
    if (ground && !plan && (units.length > 1 || bearing != null)) plan = formationPlan(units, aim, bearing, shift);
    const pos = ground && plan ? plan[i] : point(aim);
    const order = { mode, ...pos, id: ground ? null : target.id };
    if (mode === 'patrol') order.origin = point(u);
    if (shift && u.order) {
      if (u.orders.length >= 16) {
        reason = 'Waypoint limit reached';
        continue;
      }
      u.orders.push(order);
    } else {
      u.orders = [];
      setOrder(u, order);
      if (u.stance === 'hold' && mode !== 'attack') u.stance = 'guard';
    }
    count++;
  }
  return count ? '' : reason;
}

function face(u, p, aiming = false) {
  if (aiming && u.type === 'breaker') return;
  if (!aiming || u.domain === 'sea') u.heading = simAngle(p.y - u.y, p.x - u.x);
  if (Math.abs(p.x - u.x) > 2) u.facing = p.x > u.x ? 1 : -1;
  if (Math.abs(p.y - u.y) > 2) u.back = p.y < u.y;
}
const driveSpeed = (g, u, pace = Infinity) => {
  const t = g.teams[u.team];
  return (
    Math.min(u.speed || types[u.type].speed, pace) *
    (t.side === 0 ? 1.12 : 1) *
    (t.tech.servos ? 1.2 : 1) *
    (u.overdrive > g.time ? 1.3 : 1) *
    (u.chilled > g.time ? 0.5 : 1) *
    (1 + u.rank * 0.035)
  );
};
// Fixed wings arc around a target while firing. Opposite turns split a wing
// into two passes and avoid stacking every craft on top of one another.
function circleTarget(g, u, v, dt) {
  const direction = u.id % 2 ? -1 : 1,
    range = reach(u) * (0.53 + 0.045 * (u.id % 4)) + v.radius * 0.28;
  const towards = simAngle(v.y - u.y, v.x - u.x);
  const bank = clamp(Math.PI / 2 + ((range - dist(u, v)) / range) * 1.42, 0.22, 2.8);
  const want = towards + direction * bank;
  const a = u.heading ?? towards,
    delta = simAngle(simSin(want - a), simCos(want - a));
  const speed = driveSpeed(g, u) * 0.79,
    limit = (dt * speed) / (u.type === 'bomber' ? 50 : 39);
  const angle = a + clamp(delta, -limit, limit);
  const x = clamp(u.x + simCos(angle) * speed * dt, 24, WIDTH - 24),
    y = clamp(u.y + simSin(angle) * speed * dt, 24, HEIGHT - 24);
  if (g.nav.ceiling && !g.nav.free(x, y, 'air')) return walk(g, u, v, dt);
  u.heading = angle;
  u.x = x;
  u.y = y;
  u.moving = true;
  u.dest = null;
  u.route = [];
}
function walk(g, u, p, dt, range = 5) {
  if (near(u, p, range)) return true;
  if (u.deployed || u.pinned > g.time) return false;
  const now = g.time;
  if (
    !u.dest ||
    u.version !== g.nav.version ||
    (!near(p, u.dest, 28) && now >= u.repath) ||
    (!u.route.length && now >= u.repath)
  ) {
    u.dest = point(p);
    u.route = g.nav.path(u, p, u.domain);
    u.version = g.nav.version;
    u.repath = now + (u.route.length ? 0.4 : 1.5);
    u.blocked = !u.route.length;
  }
  if (!u.route.length) {
    u.stuck += dt;
    return false;
  }
  const speed = driveSpeed(g, u, p.pace);
  // A formation can be wider than an elbow. Turn as soon as the next leg
  // opens up instead of forcing every unit through the same exact point.
  if (g.nav.tunnel && u.route.length > 1 && near(u, u.route[0], 64) && g.nav.clear(u, u.route[1], u.domain))
    u.route.shift();
  const next = u.route[0],
    length = dist(u, next);
  const step = Math.min(length, speed * dt);
  face(u, next);
  if (length) {
    const x = u.x + ((next.x - u.x) * step) / length,
      y = u.y + ((next.y - u.y) * step) / length;
    // Separation can push a column off its smoothed route at a bend.
    if (g.nav.tunnel && !g.nav.free(x, y, u.domain === 'air' ? 'air' : 'terrain')) {
      u.dest = null;
      u.stuck += dt;
      return false;
    }
    u.x = x;
    u.y = y;
    u.moving = true;
  }
  if (length <= step) u.route.shift();
  if (!u.route.length) {
    if (
      near(u, p, range + 4) ||
      u.order?.mode === 'move' ||
      u.order?.mode === 'patrol' ||
      (u.order?.mode === 'attackMove' && p === u.order)
    )
      return true;
    u.stuck += dt;
  } else u.stuck = 0;
  return near(u, p, range);
}

function mining(g, u, dt) {
  if (u.mineStopped && !u.order) return;
  const t = g.teams[u.team],
    capacity = t.tech.drills ? 480 : 320;
  if (u.returning || (!g.skirmish && u.cargo >= capacity)) {
    let refinery = g.get(u.refinery);
    if (!refinery || refinery.team !== u.team || !active(refinery)) refinery = null;
    if (!refinery) {
      refinery = closest(
        u,
        g.actors,
        b => b.team === u.team && b.type === 'refinery' && active(b) && g.nav.path(u, b, u.domain).length
      );
      u.refinery = refinery?.id;
    }
    if (!refinery) return;
    u.returning = true;
    if (walk(g, u, refinery, dt, refinery.radius + 29)) {
      const value = u.cargo * (t.human ? 1 : modes[t.difficulty].income);
      t.credits += value;
      t.mined += value;
      g.effect('deposit', refinery, { value: Math.floor(value) });
      u.cargo = 0;
      u.refinery = 0;
      u.returning = false;
      u.work = 0;
      u.dest = null;
      if (u.orders.length) nextOrder(u);
    }
    return;
  }
  if (u.idleUntil > g.time) return;
  const requested = u.order?.mode === 'mine' ? u.order.id : u.deposit;
  let seam = g.ore.find(o => o.id === requested && o.stock > 0);
  if (!seam || u.stuck > 3) {
    seam = closest(u, g.ore, o => o.stock > 0 && g.nav.path(u, o, u.domain).length > 0);
    u.deposit = seam?.id;
    u.stuck = 0;
    if (u.order?.mode === 'mine') u.order.id = seam?.id;
  }
  if (!seam) {
    if (u.cargo) u.returning = true;
    else u.idleUntil = g.time + 3;
    return;
  }
  if (walk(g, u, seam, dt, seam.radius + 26)) {
    face(u, seam);
    u.work = 1;
    // Rich crystals pay more credits in the same mining time and cargo space.
    const rate = seam.rich ? 1.5 : 1,
      load = capacity * rate,
      amount = Math.min(dt * (t.tech.drills ? 120 : 78) * rate, seam.stock, Math.max(0, load - u.cargo));
    u.cargo += amount;
    if (g.skirmish && seam.stock > 960 && seam.stock - amount <= 960)
      g.message(u.team, 'oreLow', 'Crystals running low · secure another field', seam, 15);
    seam.stock -= amount;
    if (seam.stock <= 0) {
      u.returning = true;
      u.work = 0;
      g.rebuild();
    }
    if (u.cargo >= load) {
      u.work = 0;
      if (g.skirmish) u.returning = true;
    }
  }
}
function unload(g, u, forced = false) {
  if (!carrying(u)) return false;
  const left = [];
  let released = 0;
  for (const id of u.passengers) {
    const v = g.get(id);
    if (!v) continue;
    const angle = (released + 1) * 2.39996,
      offset = u.radius + 26 + released * 3;
    const i = g.nav.nearest(u.x + simCos(angle) * offset, u.y + simSin(angle) * offset, v.domain, 6);
    if (i < 0 || !near(u, centerOf(i), u.radius + 108)) {
      if (!forced) {
        left.push(id);
        continue;
      }
      v.hp = 0;
      v.removed = true;
      g.byId.delete(id);
      continue;
    }
    Object.assign(v, centerOf(i), { inside: 0, disabled: g.time + 0.3 });
    if (forced) v.hp *= 0.5;
    released++;
  }
  u.passengers = left;
  if (released) g.message(u.team, 'landing', 'Unloaded ' + released + ' units', u, 1.5);
  if (!left.length && u.type === 'house') u.team = -1;
  return released > 0;
}
function interact(g, u, o, dt) {
  const v = g.get(o.id);
  if (!v || v.inside || v.hp <= 0) {
    nextOrder(u);
    return;
  }
  const bridge = v.type === 'bridge';
  const range = bridge ? 194 : v.radius + u.radius + 19;
  if (!walk(g, u, v, dt, range)) {
    if (u.stuck > 3) {
      g.message(u.team, 'error', 'No route to target', v, 4);
      nextOrder(u);
    }
    return;
  }
  face(u, v);
  if (o.mode === 'transit') {
    const exit = canTransit(u, v) && pairedGate(g, v);
    if (!exit) {
      g.message(u.team, 'offline', 'Slipgate link offline', v, 3);
      nextOrder(u);
      return;
    }
    const angle = 2.39996 * u.id;
    const cell = g.nav.nearest(exit.x + 90 * simCos(angle), exit.y + 90 * simSin(angle), u.domain, 8);
    if (cell < 0) {
      g.message(u.team, 'error', 'Slipgate exit blocked', exit, 3);
      nextOrder(u);
      return;
    }
    g.effect('warp', u);
    Object.assign(u, centerOf(cell), { disabled: g.time + 0.32 });
    g.effect('warp', u);
  } else if (o.mode === 'enter') {
    if (canCarry(u, v) && (v.team === u.team || v.team < 0) && carrying(v) < types[v.type].seats) {
      v.passengers.push(u.id);
      u.inside = v.id;
      v.team = u.team;
      v.side = u.side;
      u.orders = [];
      u.deployed = false;
      g.effect('board', v);
    } else g.message(u.team, 'error', 'Transport full or unavailable', v, 3);
  } else if (o.mode === 'repair') {
    if (!bridge && !g.allied(u.team, v.team)) {
      nextOrder(u);
      return;
    }
    if (v.broken) {
      u.work += dt;
      if (u.work < 3) return;
      v.broken = false;
      v.hp = v.max;
      g.rebuild();
      g.message(u.team, 'built', 'Bridge restored', v);
    } else {
      v.hp = Math.min(v.max, v.hp + dt * 90);
      u.work = 1;
      if (v.hp < v.max) return;
    }
  } else if (o.mode === 'capture' && !g.allied(u.team, v.team)) {
    if (!types[v.type].strategic && (v.hp > v.max / 2 || v.team < 0)) {
      nextOrder(u);
      return;
    }
    u.work += dt;
    if (u.work < 1.6) return;
    if (v.team >= 0) g.message(v.team, 'destroy', g.label(v) + ' captured', v);
    if (carrying(v)) unload(g, v, true);
    v.team = u.team;
    v.side = u.side;
    if (v.type === 'factory' && v.side !== 1) {
      delete v.wing;
      delete v.heat;
      delete v.overclock;
    }
    if (factionPlay(g) && (v.type === 'market' || v.type === 'factory')) v.type = u.side === 2 ? 'market' : 'factory';
    if (specialistWorks.includes(v.type)) v.type = specialistWorks[u.side];
    if (v.type === 'plant' || v.type === 'sunwell') {
      v.type = powerBuilding(u.side);
      v.linked = false;
      v.gridParent = null;
    }
    v.hp = v.max;
    v.queue = [];
    v.repair = false;
    v.paused = false;
    v.disabled = 0;
    v.progress = 1;
    v.target = 0;
    v.rally = null;
    g.teams[u.team].captured++;
    g.message(u.team, 'capture', g.label(v) + ' secured', v);
    g.effect('capture', v);
    g.recount();
    g.updateVision();
    if (!types[v.type].strategic) {
      u.removed = true;
      u.hp = 0;
    }
  } else if (o.mode === 'infiltrate' && g.hostile(u.team, v.team)) {
    const enemy = g.teams[v.team],
      own = g.teams[u.team];
    if (v.id === g.story.lab && u.team === 0 && !g.story.theft) {
      g.story.theft = true;
      g.story.courier = u.id;
      u.type = 'ranger';
      u.title = 'Data courier';
      u.hp = u.max = 365;
      u.width = 32;
      u.speed = 96;
      u.shield = u.barrier = 85;
      u.aegis = g.time + 7;
      u.orders = [{ mode: 'move', ...point(own.home) }];
      missionUpdate(g);
    }
    const amount = Math.min(1400, Math.floor(enemy.credits * 0.4));
    if (own.side === 2) stealTech(g, own, v);
    enemy.credits -= amount;
    own.credits += amount;
    enemy.blackout = g.time + 24;
    g.scans.push({ ...point(enemy.home), team: u.team, radius: 735, until: g.time + 30 });
    g.message(u.team, 'infiltrated', 'Systems breached · +' + amount + ' credits', v);
    g.message(v.team, 'low', 'Infiltration · 24 second blackout', v);
    g.recount();
    if (u.id !== g.story.courier) {
      u.removed = true;
      u.hp = 0;
    }
  }
  nextOrder(u);
}

function canShoot(u) {
  const d = types[u.type];
  return d.damage || d.heal || (d.seats && u.building && carrying(u));
}

// The same matchups guide automatic fire and the production card. An explicit
// attack still takes priority, so the player can focus fire or rush a gun crew.
const tankHulls = ['vanguard', 'breaker', 'chimera'];
const lightRaiders = ['skimmer', 'corsair', 'jackal', 'windrider', 'fox'];
const artilleryMatchup = {
  hint: 'Half shot damage within 160. Keep an escort close.',
  scale: (u, v) => (v.type !== 'hero' && near(u, v, 160) ? 0.5 : 1),
};
const airDefenseMatchup = {
  hint: '+20% against aircraft. Needs ground cover.',
  scale: (u, v) => (v.domain === 'air' ? 1.2 : 1),
};
const matchups = {
  ranger: {
    hint: '+40% against heavy walkers. Half damage against tanks.',
    scale: (u, v) => (v.type === 'strider' ? 1.4 : tankHulls.includes(v.type) ? 0.5 : 1),
  },
  strider: {
    hint: '+75% against tanks. Vulnerable to infantry squads.',
    scale: (u, v) => (tankHulls.includes(v.type) ? 1.75 : 1),
  },
  vanguard: {
    hint: 'Extra 25% against scouts and light raiders. Beware heavy walkers.',
    scale: (u, v) => (lightRaiders.includes(v.type) ? 1.25 : 1),
  },
  corsair: {
    hint: '+60% against infantry. Raid artillery at close range.',
    scale: (u, v) => (types[v.type].infantry ? 1.6 : 1),
  },
  skimmer: { hint: 'Favors infantry. Rush inside 160 to weaken artillery.' },
  grenadier: { hint: 'Favors infantry. Punishes packed squads.' },
  kiln: { hint: 'Favors infantry. Keep clear of tanks.' },
  breaker: { hint: 'Resists rifle fire. Face heavy walkers to shield your flanks.' },
  chimera: { hint: 'Resists rifle fire. Send infantry ahead to counter heavy walkers.' },
  siege: artilleryMatchup,
  arbalest: artilleryMatchup,
  barrage: artilleryMatchup,
  flak: airDefenseMatchup,
  antiair: airDefenseMatchup,
};
const matchupHint = type => matchups[type]?.hint || '';

function validTarget(g, u, v, direct = false) {
  if (!v || v === u || v.inside || v.hp <= 0 || v.immune || v.broken || !canShoot(u)) return false;
  if (!direct && !g.nav.clearShot(u, v)) return false;
  const d = types[u.type];
  if (u.type === 'medic' && !types[v.type].infantry) return false;
  if (d.heal) return !d.areaRepair && g.allied(u.team, v.team) && !v.building && v.hp < v.max;
  if (v.type === 'bridge') return direct && d.targets !== 'air' && d.targets !== 'sea';
  if (!g.hostile(u.team, v.team) || (!direct && v.type === 'wall' && u.order?.mode !== 'attackMove')) return false;
  if (d.targets === 'sea') return v.domain === 'sea' || v.type === 'dock' || v.type === 'tidemother';
  if (d.targets === 'air') return v.domain === 'air';
  return v.domain !== 'air' || d.targets === 'any';
}
function findTarget(g, u, radius) {
  const d = types[u.type];
  let best = null,
    score = Infinity;
  const counter = g.skirmish && matchups[u.type];
  for (const v of g.nearby(u, radius + 75)) {
    if (!validTarget(g, u, v) || !g.visible(v, u.team)) continue;
    const distance = dist(u, v) - v.radius;
    if (distance > radius) continue;
    let value = distance + (v.type === 'wall' ? 220 : v.building && !canShoot(v) ? 48 : 0);
    if (u.type === 'silencer' && types[v.type].defense && types[v.type].power < 0 && !(v.insulated > g.time))
      value -= 220;
    if (u.type === 'deadfall' && types[v.type].infantry) value -= 120;
    if (d.antiAir && v.domain === 'air') value -= 120;
    if (counter && distance <= reach(u)) {
      if (counter.scale) value -= (counter.scale(u, v) - 1) * 130;
      else if (d.antiInfantry > 1 && types[v.type].infantry) value -= 80;
    }
    if (d.heal) value += (100 * v.hp) / v.max;
    if (v.type === 'harvester') value += 24;
    if (value < score) {
      best = v;
      score = value;
    }
  }
  return best;
}
function fire(g, u, v) {
  if (u.fireAt > g.time) return;
  const d = types[u.type],
    t = g.teams[u.team];
  const weapon = fieldKit(u) || d;
  const delay = (weapon.delay * (u.chilled > g.time ? 2 : 1)) / (1 + u.rank * 0.09) / (u.overdrive > g.time ? 1.8 : 1);
  const firepower =
    weapon.damage || (u.passengers || []).reduce((s, id) => s + (g.get(id)?.type === 'ranger' ? 17 : 0), 0);
  u.fireAt = g.time + delay;
  if (!u.building && !fixedWing(u)) face(u, v, true);
  if (d.heal) {
    v.hp = Math.min(v.max, v.hp + d.heal);
    g.effect('heal', u, { to: point(v), target: v.id });
    return;
  }
  if (!firepower) return;
  const spec = types[v.type];
  let damage = firepower * (t.side === 1 ? 1.1 : 1) * (t.tech.flux ? 1.2 : 1) * (1 + u.rank * 0.15);
  if (u.wave > 10) damage *= 1 + (u.wave - 10) * 0.04;
  if (t.side === 0 && factionPlay(g)) damage *= shanhe.weapons(t, u);
  if (v.building) damage *= d.demolition || 1;
  else if (spec.infantry) damage *= d.antiInfantry || 1;
  else if (v.domain === 'air') damage *= d.antiAir || 1;
  else damage *= d.antiArmor || 1;
  if (g.skirmish) damage *= matchups[u.type]?.scale?.(u, v) ?? 1;
  u.reveal = g.time + 3.8;
  const travel = clamp(dist(u, v) / (d.arc || (u.specialReady != null && u.legend === 8) ? 390 : 730), 0.08, 0.97);
  const shot = {
    x: u.x,
    y: u.y,
    fromAir: u.domain === 'air',
    toAir: v.domain === 'air',
    height: u.building ? u.width * 0.46 : u.width * 0.24,
    tx: v.x,
    ty: v.y,
    time: 0,
    travel,
    team: u.team,
    side: u.side,
    source: u.id,
    target: v.id,
    damage,
    splash: d.splash || 0,
    arc: d.arc,
    burn: (u.type === 'siege' && u.side === 1) || u.type === 'manta' || u.type === 'barrage',
    chain: u.type === 'qilin' && u.energized ? 1 : d.chain,
    drain: u.type === 'leech' || u.siphon > g.time,
    heavy: firepower >= 49,
  };
  if (d.specialist) specialistShot(u, shot);
  g.shots.push(shot);
  if (u.specialReady != null) commanderShot(g, u, v, shot);
  g.effect('fire', u, {
    heavy: firepower >= 49,
    side: u.side,
    legend: u.legend,
    air: u.domain === 'air',
    tx: v.x,
    ty: v.y,
  });
}

function hurt(g, v, amount, team, source) {
  if (!v || v.hp <= 0 || v.broken || v.inside || v.immune) return;
  if (v.type !== 'bridge' && !g.hostile(team, v.team)) return;
  if (v.aegis > g.time) amount *= 0.35;
  if (v.building && g.teams[v.team]?.commander === 3) amount *= 0.85;
  if (v.guarded > g.time) amount *= 0.68;
  if (!v.building && g.teams[v.team].tech.armor) amount *= 0.8;
  if (v.shield > 0) {
    const absorb = Math.min(v.shield, amount);
    v.shield -= absorb;
    amount -= absorb;
  }
  v.hitAt = g.time;
  v.hp -= amount;
  if (v.building && v.type !== 'wall' && v.team >= 0 && !types[v.type].strategic) {
    g.message(v.team, 'attack', 'Base under attack', v, 13);
    for (const ally of g.teams)
      if (ally.human && v.team !== ally.id && g.allied(v.team, ally.id))
        g.message(ally.id, 'ally', 'Allied base under attack', v, 22);
  }
  if (v.hp > 0) return;
  if (v.type === 'bridge') {
    v.broken = true;
    v.hp = 1;
    g.rebuild();
    g.effect('explode', v, { size: 170 });
    for (const unit of g.actors) {
      if (!unit.building && unit.domain === 'land' && g.nav.terrain[indexAt(unit.x, unit.y)] === v.crossing) {
        const p = centerOf(g.nav.nearest(unit.x, unit.y));
        Object.assign(unit, p);
        unit.hp *= 0.5;
        unit.dest = null;
      }
    }
    g.message(-1, 'destroy', 'Bridge down · send an engineer', v);
    return;
  }
  if (types[v.type].strategic) {
    v.team = -1;
    v.hp = v.max;
    v.target = 0;
    v.burning = 0;
    v.repair = false;
    g.effect('explode', v, { size: 45 });
    g.recount();
    return;
  }
  if (v.type === 'wall') return;
  g.teams[team].kills++;
  awardValor(g, team, v, source);
  const a = g.get(source);
  if (a && !a.building && !types[a.type].raid) {
    a.kills++;
    if (a.type !== 'hero' && [2, 5, 9].includes(a.kills) && a.rank < 3) {
      a.rank++;
      a.hp = Math.min(a.max, a.hp + a.max * 0.28);
      g.message(team, 'promote', g.label(a) + ' · ' + rankName[a.rank], a, 6);
      g.effect('promote', a);
    }
  }
}
function updateShots(g, dt) {
  for (const s of g.shots) {
    s.time += dt;
    const v = g.get(s.target);
    if (v && !v.inside) {
      s.tx = v.x;
      s.ty = v.y;
    }
    if (g.options.rulesVersion >= 10 && interceptShot(g, s)) {
      s.time = s.travel;
      continue;
    }
    if (s.time < s.travel) continue;
    const p = { x: s.tx, y: s.ty, team: s.team };
    if (s.specialist) specialistImpact(g, s, v);
    if (v) {
      const before = v.hp;
      const attacker = g.get(s.source);
      if (attacker?.hp > 0 && types[attacker.type].raidFreight && v.hp > 0) plunder(g, attacker, v);
      hurt(g, v, v.type === 'breaker' ? s.damage * frontArmor(v, s) : s.damage, s.team, s.source);
      if (s.chill && v.hp > 0 && !v.inside && g.hostile(s.team, v.team))
        v.chilled = Math.max(v.chilled || 0, g.time + 1.8);
      if (s.burn && v.hp > 0) {
        v.burning = g.time + 4;
        v.burnTeam = s.team;
      }
      if (s.drain && !v.building && v.hp < before) {
        const a = g.get(s.source);
        if (a?.hp > 0) {
          a.hp = Math.min(a.max, a.hp + (before - Math.max(v.hp, 0)) * 0.5);
          g.effect('arc', p, { to: point(a), color: '#df72ff' });
        }
      }
      if (s.chain && g.hostile(s.team, v.team)) {
        const hit = new Set([v]);
        let last = v;
        for (let i = 0; i < s.chain; i++) {
          const next = closest(
            last,
            g.nearby(last, 132),
            a =>
              a.hp > 0 &&
              !a.building &&
              !hit.has(a) &&
              g.hostile(s.team, a.team) &&
              (a.domain === 'air') === s.toAir &&
              g.visible(a, s.team)
          );
          if (!next) break;
          g.effect('arc', last, { team: s.team, to: point(next), air: s.toAir, color: s.side ? '#ff8a48' : '#64ecff' });
          hurt(g, next, s.damage * 0.68 ** (i + 1), s.team, s.source);
          if (s.burn && next.hp > 0) {
            next.burning = g.time + 4;
            next.burnTeam = s.team;
          }
          hit.add(next);
          last = next;
        }
      }
    }
    if (s.splash)
      for (const w of g.nearby(p, s.splash)) {
        if (w !== v && w.type !== 'bridge' && (w.domain === 'air') === s.toAir)
          hurt(g, w, s.damage * (1 - dist(p, w) / s.splash) * 0.8, s.team, s.source);
      }
    g.effect('impact', p, { side: s.side, heavy: s.heavy, air: s.toAir, splash: s.splash });
  }
  g.shots = g.shots.filter(s => s.time < s.travel);
  for (const h of g.hazards) {
    if (h.until > g.time) continue;
    g.effect('surge', h, { side: h.side, radius: h.radius, raid: h.raid });
    if (h.linked) g.story.collapsed = true;
    for (const v of g.nearby(h, h.radius)) {
      if (!g.hostile(h.team, v.team)) continue;
      const factor = 1 - (0.5 * dist(h, v)) / h.radius;
      if (h.raid) {
        hurt(g, v, (v.building ? 132 : 205 + 48 * h.raid) * factor, h.team, g.story.boss);
        continue;
      }
      hurt(g, v, (h.side ? 1340 : 1020) * factor, h.team, 0);
      if (h.side) {
        v.burning = g.time + 12;
        v.burnTeam = h.team;
      } else if (!types[v.type].raid) v.disabled = g.time + 16;
    }
  }
  g.hazards = g.hazards.filter(h => h.until > g.time);
}
function specialistAura(g, u, d) {
  const repair = d.areaRepair;
  for (const a of g.nearby(u, d.aura)) {
    if (a === u || !active(a) || !g.allied(u.team, a.team) || a.domain === 'air' || a.domain === 'sea') continue;
    if (repair) {
      if (a.hp >= a.max || types[a.type].infantry) continue;
      a.hp = Math.min(a.max, a.hp + d.heal);
      g.effect('heal', u, { to: point(a), target: a.id });
    } else if (!a.building) {
      const field = u.type === 'aegir' ? 'guarded' : 'veiled';
      a[field] = Math.max(a[field] || 0, g.time + 0.27);
    }
  }
}
function operate(g, u, dt) {
  u.moving = false;
  if (u.burning > g.time) hurt(g, u, dt * 15, u.burnTeam, 0);
  if (u.disabled > g.time || u.refit || u.team < 0 || u.hp <= 0) return;
  if (u.specialReady <= g.time && g.frame % 4 === u.id % 4) supportSquad(g, u);
  const t = g.teams[u.team],
    d = types[u.type],
    o = u.order,
    mode = o?.mode;
  if (!u.building && d.aura) {
    const cadence = d.areaRepair ? 20 : 4;
    if (g.frame % cadence === u.id % cadence) specialistAura(g, u, d);
  }
  if (u.shield < u.barrier) {
    const wait = u.energized ? (t.tech.resonance ? 1 : 3) : 7;
    if (g.time - u.hitAt > wait)
      u.shield = Math.min(u.barrier, u.shield + dt * u.barrier * (u.energized ? 0.25 : 0.16));
  }
  if (g.time - u.hitAt > 6 && (u.rank === 3 || u.type === 'titan')) u.hp = Math.min(u.max, u.hp + dt * 9);
  if (u.scripted) {
    if (g.story.kind === 'convoy') driveConvoy(g, u, dt);
    return;
  }
  if (u.building) {
    if (!t.online && d.power < 0) return;
    if (['hangar', 'dock', 'depot'].includes(u.type) && g.frame % 20 === u.id % 20) {
      for (const a of g.nearby(u, 198)) {
        if (
          !a.building &&
          g.allied(a.team, u.team) &&
          (u.type === 'depot' || a.domain === (u.type === 'dock' ? 'sea' : 'air'))
        )
          a.hp = Math.min(a.max, a.hp + 32);
      }
    }
    if (!canShoot(u)) return;
  } else {
    if (mode === 'move') {
      if (walk(g, u, o, dt, 7) || u.stuck > 2.2) {
        if (u.blocked && u.stuck > 2.2) g.message(u.team, 'error', 'No route · use a transport', o, 5);
        finishMove(u, o);
      }
      return;
    }
    if (u.type === 'harvester' && (!mode || mode === 'mine')) {
      mining(g, u, dt);
      return;
    }
    if (['enter', 'capture', 'repair', 'infiltrate', 'transit'].includes(mode)) {
      interact(g, u, o, dt);
      return;
    }
  }
  const range = reach(u);
  const chase = !u.building && !u.deployed && u.stance !== 'hold';
  const acquire =
    range + (chase ? (u.stance === 'seek' || mode === 'attackMove' ? 140 : mode === 'patrol' ? 110 : 45) : 0);
  const direct = mode === 'attack';
  let v = g.get(direct ? o.id : u.target);
  if (direct && (!validTarget(g, u, v, true) || !g.visible(v, u.team))) {
    if (v && !v.building && !g.visible(v, u.team)) {
      setOrder(u, { mode: 'attackMove', x: o.x, y: o.y });
    } else nextOrder(u);
    return;
  }
  if (!direct && canShoot(u)) {
    if (!validTarget(g, u, v) || !g.visible(v, u.team) || !near(u, v, acquire + v.radius + 20)) {
      v = null;
      if (u.scanAt <= g.time) {
        u.scanAt = g.time + 0.18 + (u.id % 4) * 0.025;
        v = findTarget(g, u, acquire);
      }
    }
  }
  if (direct && v) {
    o.x = v.x;
    o.y = v.y;
  }
  u.target = v?.id || 0;
  const escort = mode === 'guard' ? g.get(o.id) : null;
  if (escort && !near(u, escort, 215)) v = null;
  if (v) {
    const reachDist = range + v.radius;
    const behindRock = direct && !g.nav.clearShot(u, v);
    if (!behindRock && near(u, v, reachDist)) {
      fire(g, u, v);
      if (chase && fixedWing(u)) circleTarget(g, u, v, dt);
      return;
    }
    if (chase) {
      walk(g, u, v, dt, behindRock ? 5 : reachDist - 8);
      if (u.stuck > 2) {
        u.target = 0;
        u.stuck = 0;
        u.scanAt = g.time + 1;
        if (direct) nextOrder(u);
      }
      return;
    }
  }
  if (!o || u.deployed) return;
  if (mode === 'guard') {
    if (!escort || escort.inside || !g.allied(u.team, escort.team)) nextOrder(u);
    else if (!near(u, escort, 85 + escort.radius)) walk(g, u, escort, dt, 68 + escort.radius);
    return;
  }
  if (mode === 'attackMove' || mode === 'patrol') {
    if (walk(g, u, o, dt, 14) || u.stuck > 3) {
      if (mode === 'patrol') {
        const pivot = point(o);
        Object.assign(o, o.origin);
        o.origin = pivot;
        delete o.anchor;
        u.dest = null;
        u.stuck = 0;
      } else finishMove(u, o);
    }
  }
}
function separate(g, dt) {
  for (const u of g.actors) {
    if (u.building || u.inside || u.hp <= 0) continue;
    for (const v of g.nearby(u, 66)) {
      if (v.id <= u.id || v.building || v.inside || v.hp <= 0 || (v.domain === 'air') !== (u.domain === 'air'))
        continue;
      const dx = u.x - v.x,
        dy = u.y - v.y,
        d = length2D(dx, dy);
      const overlap = (u.radius + v.radius) * (u.moving || v.moving ? 0.82 : 1.03) - d;
      if (overlap <= 0) continue;
      const push = Math.min(5, overlap * dt * 3.2),
        x = d ? dx / d : simCos(u.id),
        y = d ? dy / d : simSin(u.id);
      for (const a of [u, v]) {
        if (a.deployed || a.refit || a.scripted || a.pinned > g.time) continue;
        const step = a === u ? push : -push;
        if (g.nav.free(a.x + x * step, a.y + y * step, a.domain)) {
          a.x += x * step;
          a.y += y * step;
        }
      }
    }
  }
}
function collectCrates(g) {
  for (const c of g.crates) {
    const u = g
      .nearby(c, 48)
      .find(v => v.team >= 0 && !v.building && !types[v.type].raid && v.domain !== 'air' && active(v));
    if (!u) continue;
    let text;
    if (c.perk === 0) {
      g.teams[u.team].credits += 750;
      text = '+750 credits';
    } else if (c.perk === 1) {
      for (const a of g.nearby(u, 175))
        if (!a.building && !types[a.type].raid && g.allied(u.team, a.team)) {
          a.hp = a.max;
          a.shield = a.barrier;
        }
      text = 'Field repairs';
    } else {
      u.rank = Math.min(3, u.rank + 1);
      if (u.type === 'hero') g.teams[u.team].valor = Math.max(g.teams[u.team].valor, rankTargets[u.rank - 1]);
      u.hp = u.max;
      text = 'Field promotion';
    }
    c.taken = true;
    g.message(u.team, 'salvage', text, u);
    g.effect('promote', u);
  }
  g.crates = g.crates.filter(c => !c.taken);
  if (g.crateSites.length && g.time >= g.nextCrate && g.crates.length < 6) {
    const pos = point(g.crateSites[Math.floor(g.rand() * g.crateSites.length)]);
    if (!g.crates.some(c => near(c, pos, 64))) g.crates.push({ ...pos, perk: Math.floor(g.rand() * 3) });
    g.nextCrate = g.time + 68;
  }
}
