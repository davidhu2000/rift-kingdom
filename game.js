'use strict';

const structures = ['plant', 'barracks', 'refinery', 'factory', 'tower', 'relay'];
const troops = ['ranger', 'strider', 'skimmer', 'vanguard', 'harvester', 'wisp'];
const types = {
  hq: {
    name: 'Command HQ',
    width: 112,
    hp: 2600,
    power: 35,
    cap: 14,
    role: 'Headquarters',
    desc: 'Your command center. Provides 4 credits per second. Keep it standing.',
  },
  plant: {
    name: 'Power Plant',
    width: 80,
    hp: 650,
    power: 100,
    cost: 300,
    time: 8,
    role: 'Power',
    desc: 'Generates 100 power for your base. Low power slows production and disables towers.',
  },
  barracks: {
    name: 'Barracks',
    width: 86,
    hp: 760,
    power: -10,
    cap: 10,
    cost: 400,
    time: 9,
    role: 'Training',
    desc: 'Trains Rangers and Striders. Increases unit capacity by 10.',
  },
  refinery: {
    name: 'Refinery',
    width: 88,
    hp: 880,
    power: -25,
    cost: 800,
    time: 16,
    role: 'Economy',
    desc: 'Processes crystals for credits. Comes with a Harvester and 1 unit slot.',
    cap: 1,
  },
  factory: {
    name: 'Factory',
    width: 101,
    hp: 1040,
    power: -35,
    cap: 8,
    cost: 900,
    time: 18,
    role: 'Production',
    desc: 'Builds vehicles and repair drones. Increases unit capacity by 8.',
  },
  tower: {
    name: 'Pulse Tower',
    width: 50,
    hp: 630,
    power: -20,
    cost: 500,
    time: 11,
    range: 146,
    damage: 39,
    delay: 1.12,
    role: 'Defense',
    desc: 'Automatically fires energy pulses at nearby enemies. Requires power.',
  },
  relay: {
    name: 'Relay',
    width: 74,
    hp: 620,
    power: -25,
    cost: 650,
    time: 13,
    cap: 8,
    role: 'Technology',
    desc: 'Reveals enemy units across the map, unlocks Striders and Wisps, and adds 8 unit slots.',
  },
  ranger: {
    name: 'Ranger',
    width: 18,
    hp: 105,
    speed: 43,
    range: 76,
    damage: 13,
    delay: 0.95,
    cost: 100,
    time: 4,
    source: 'barracks',
    role: 'Light infantry',
    desc: 'Inexpensive, quick to train. Strong in groups.',
  },
  strider: {
    name: 'Strider',
    width: 38,
    hp: 445,
    speed: 27,
    range: 108,
    damage: 45,
    delay: 1.55,
    cost: 550,
    time: 13,
    source: 'barracks',
    tech: true,
    role: 'Heavy walker',
    desc: 'Slow armored walker. Deals double damage to structures.',
  },
  skimmer: {
    name: 'Skimmer',
    width: 33,
    hp: 170,
    speed: 73,
    range: 82,
    damage: 17,
    delay: 0.8,
    cost: 230,
    time: 6,
    source: 'factory',
    role: 'Fast scout',
    desc: 'Fast reconnaissance craft. Deals double damage to Rangers.',
  },
  vanguard: {
    name: 'Vanguard',
    width: 39,
    hp: 360,
    speed: 36,
    range: 105,
    damage: 43,
    delay: 1.6,
    cost: 450,
    time: 10,
    source: 'factory',
    role: 'Heavy armor',
    desc: 'Durable frontline rover with a long-range pulse projector.',
  },
  harvester: {
    name: 'Harvester',
    width: 42,
    hp: 320,
    speed: 35,
    cost: 500,
    time: 11,
    source: 'factory',
    role: 'Mining vehicle',
    desc: 'Collects crystals and returns them to your closest Refinery. Carries 240 credits.',
  },
  wisp: {
    name: 'Wisp',
    width: 30,
    hp: 150,
    speed: 51,
    range: 87,
    heal: 22,
    delay: 0.9,
    cost: 320,
    time: 8,
    source: 'factory',
    tech: true,
    role: 'Support drone',
    desc: 'Automatically restores nearby allied units. Order it to follow a damaged ally.',
  },
};
const modes = {
  relaxed: { label: 'Relaxed', first: 105, period: 85, cadence: 21, reserve: 1, size: 3 },
  standard: { label: 'Standard', first: 75, period: 61, cadence: 14, reserve: 2, size: 5 },
  veteran: { label: 'Veteran', first: 55, period: 45, cadence: 9, reserve: 3, size: 7 },
};
const MAX_QUEUE = 5,
  MAX_CAP = 60,
  BUILD_RADIUS = 188;
const isBuilding = type => !types[type].speed;
const isFighter = u => !u.building && u.type !== 'harvester';
const active = u => u && u.hp > 0 && u.progress >= 1;
const nearest = (from, objects) => {
  let result = null,
    distance = Infinity;
  for (const obj of objects) {
    const d = dist(from, obj);
    if (d < distance) {
      result = obj;
      distance = d;
    }
  }
  return result;
};
function faction(credits) {
  return {
    credits,
    queue: [],
    lost: 0,
    kills: 0,
    mined: 0,
    count: 0,
    supply: 0,
    demand: 0,
    cap: 0,
    online: true,
    ready: {},
  };
}
class Match {
  constructor(difficulty, notify, fx, map = 'valley') {
    this.map = map;
    this.difficulty = difficulty;
    this.notify = notify;
    this.fx = fx;
    this.time = 0;
    this.started = false;
    this.result = '';
    this.teams = [faction(2500), faction(2250)];
    this.actors = [];
    this.byId = new Map();
    this.nextId = 1;
    this.nav = new Navigation(map);
    this.ai = { wave: 0, attack: modes[difficulty].first, plan: 7, train: 8, roster: 0 };
    this.alertAt = 0;
    this.ore = maps[map].deposits.map(([x, y], i) => ({
      id: -1 - i,
      x,
      y,
      radius: 34,
      stock: map === 'basin' && i % 2 === 0 ? 5760 : 14400,
    }));
    for (const [type, x, y] of [
      ['hq', 290, 503],
      ['plant', 180, 459],
      ['barracks', 386, 432],
      ['refinery', 196, 566],
      ['factory', 355, 586],
      ['tower', 509, 421],
    ])
      this.create(0, type, x, y);
    for (const [type, x, y] of [
      ['hq', 1225, 488],
      ['plant', 1342, 518],
      ['barracks', 1141, 575],
      ['refinery', 1306, 403],
      ['factory', 1152, 395],
      ['tower', 1026, 543],
    ])
      this.create(1, type, x, y);
    this.rebuild();
    for (const [type, x, y] of [
      ['vanguard', 457, 536],
      ['vanguard', 501, 507],
      ['vanguard', 505, 562],
      ['ranger', 385, 498],
      ['ranger', 405, 485],
      ['ranger', 425, 472],
      ['ranger', 401, 519],
      ['skimmer', 562, 460],
      ['harvester', 150, 627],
    ])
      this.create(0, type, x, y);
    for (const [type, x, y] of [
      ['vanguard', 1030, 470],
      ['vanguard', 1074, 454],
      ['ranger', 1108, 508],
      ['ranger', 1129, 521],
      ['ranger', 1092, 534],
      ['ranger', 1057, 501],
      ['harvester', 1359, 339],
    ])
      this.create(1, type, x, y);
    this.recount();
  }
  create(team, type, x, y, progress = 1) {
    const spec = types[type],
      building = isBuilding(type);
    if (!building && !this.nav.free(x, y)) ({ x, y } = centerOf(this.nav.nearest(x, y)));
    const u = {
      id: this.nextId++,
      type,
      team,
      x,
      y,
      building,
      progress,
      radius: spec.width * (building ? 0.44 : 0.35),
      hp: spec.hp * (0.25 + 0.75 * progress),
      dx: team ? -1 : 1,
      dy: 1,
      cd: 0,
      scan: 0,
      target: 0,
      order: type === 'harvester' ? 'mine' : 'idle',
      path: [],
      moving: false,
      goal: null,
      cargo: 0,
      mine: 0,
      work: 0,
      repairing: false,
    };
    this.actors.push(u);
    this.byId.set(u.id, u);
    return u;
  }
  get(id) {
    return this.byId.get(id);
  }
  list(team, type) {
    return this.actors.filter(u => u.team === team && (!type || u.type === type) && active(u));
  }
  rebuild() {
    this.nav.rebuild(
      this.actors.filter(u => u.building),
      this.ore
    );
    this.recount();
  }
  recount() {
    const wasOnline = this.teams[0].online;
    for (const t of this.teams) {
      t.count = t.supply = t.demand = t.cap = 0;
      t.ready = {};
    }
    for (const u of this.actors) {
      if (!active(u)) continue;
      const t = this.teams[u.team],
        spec = types[u.type];
      if (!u.building) {
        t.count++;
        continue;
      }
      t.ready[u.type] = (t.ready[u.type] || 0) + 1;
      t.cap = Math.min(MAX_CAP, t.cap + (spec.cap || 0));
      if (spec.power > 0) t.supply += spec.power;
      else t.demand -= spec.power;
    }
    for (const t of this.teams) t.online = t.supply >= t.demand;
    if (wasOnline && !this.teams[0].online && !this.result) this.notify('Low power · build a Power Plant', 'warning');
  }
  visible(u) {
    if (u.team === 0 || u.building || this.teams[0].ready.relay) return true;
    return this.actors.some(a => a.team === 0 && active(a) && dist(a, u) < (a.type === 'skimmer' ? 265 : 195));
  }
  requirement(team, type) {
    const t = this.teams[team],
      spec = types[type];
    if (spec.source && !t.ready[spec.source]) return 'Requires ' + types[spec.source].name;
    if (spec.tech && !t.ready.relay) return 'Requires Relay';
    if (spec.source && t.queue.length >= MAX_QUEUE) return 'Production queue full';
    if (spec.source && t.count + t.queue.length >= t.cap)
      return t.cap === MAX_CAP ? 'Unit limit reached' : 'Build Barracks for more unit slots';
    if (t.credits < spec.cost) return 'Insufficient credits';
    return '';
  }
  train(team, type, source = null) {
    const error = this.requirement(team, type);
    if (error) {
      if (!team) this.notify(error, 'error');
      return false;
    }
    const t = this.teams[team];
    t.credits -= types[type].cost;
    t.queue.push({ type, elapsed: 0, source: source?.type === types[type].source ? source.id : null });
    this.started = true;
    return true;
  }
  cancelJob(team, index) {
    const t = this.teams[team];
    const job = t.queue.splice(index, 1)[0];
    if (job) t.credits += types[job.type].cost;
  }
  findExit(building) {
    let best,
      score = Infinity;
    for (let r = building.radius + 14; r < building.radius + 100; r += 16) {
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8;
        const p = { x: building.x + Math.cos(a) * r, y: building.y + Math.sin(a) * r * 0.78 };
        if (!this.nav.free(p.x, p.y)) continue;
        const penalty = this.actors.some(u => !u.building && dist(u, p) < u.radius + 11) ? 100 : 0;
        const s = penalty + r + (1 - Math.sin(a)) * 12;
        if (s < score) {
          best = p;
          score = s;
        }
      }
      if (score < 100) break;
    }
    return best || centerOf(this.nav.nearest(building.x, building.y));
  }
  spawn(source, type) {
    const { x, y } = this.findExit(source);
    const u = this.create(source.team, type, x, y);
    if (source.rally && type !== 'harvester') this.command([u], 'move', source.rally);
    this.recount();
    if (!u.team) {
      this.fx('ready', u);
      this.notify(types[type].name + ' ready', 'ready', u);
    }
    return u;
  }
  production(team, dt) {
    const t = this.teams[team];
    t.credits += dt * 4;
    for (let i = t.queue.length - 1; i >= 0; i--) {
      const job = t.queue[i],
        spec = types[job.type];
      if (!t.ready[spec.source] || (spec.tech && !t.ready.relay)) {
        this.cancelJob(team, i);
        if (!team) this.notify('Facility lost · order refunded', 'error');
      }
    }
    const job = t.queue[0];
    if (!job || t.count >= t.cap) return;
    const spec = types[job.type];
    job.elapsed += dt * (t.online ? 1 : 0.35) * (1 + 0.25 * (t.ready[spec.source] - 1));
    if (job.elapsed >= spec.time) {
      t.queue.shift();
      const factory = this.get(job.source);
      this.spawn(active(factory) ? factory : this.list(team, spec.source)[0], job.type);
    }
  }
  placement(team, type, p) {
    const radius = types[type].width * 0.44;
    if (!this.actors.some(u => u.team === team && u.building && active(u) && dist(p, u) <= BUILD_RADIUS))
      return 'Build closer to your base';
    for (let y = p.y - radius * 0.7; y <= p.y + radius * 0.7 + 4; y += 4) {
      for (let x = p.x - radius; x <= p.x + radius + 4; x += 4) {
        if (this.nav.terrain[indexAt(x, y)]) return 'Requires clear land';
      }
    }
    for (const obj of [...this.actors, ...this.ore]) {
      if (obj.hp <= 0 || obj.stock <= 0) continue;
      if (Math.hypot(p.x - obj.x, (p.y - obj.y) * 1.38) < radius + obj.radius + (obj.building ? 15 : 6))
        return 'Space occupied';
    }
    return this.requirement(team, type);
  }
  build(team, type, p) {
    const error = this.placement(team, type, p);
    if (error) {
      if (!team) this.notify(error, 'error');
      return null;
    }
    this.teams[team].credits -= types[type].cost;
    const u = this.create(team, type, p.x, p.y, 0);
    this.rebuild();
    this.started = true;
    this.fx('build', u);
    return u;
  }
  sell(u) {
    if (!u.building || u.type === 'hq' || u.team || u.hp <= 0) return;
    this.started = true;
    const value = Math.floor(types[u.type].cost * (active(u) ? (0.5 * u.hp) / types[u.type].hp : 1));
    this.teams[0].credits += value;
    this.notify((active(u) ? 'Sold' : 'Canceled') + ' · +' + value + ' credits', 'cash');
    u.hp = 0;
    this.removeDead();
  }
  construction(u, dt) {
    const spec = types[u.type],
      t = this.teams[u.team];
    if (u.progress < 1) {
      const dp = Math.min(1 - u.progress, (dt / spec.time) * (t.online || u.type === 'plant' ? 1 : 0.35));
      u.progress += dp;
      u.hp = Math.min(spec.hp, u.hp + dp * 0.75 * spec.hp);
      if (u.progress >= 1) {
        if (spec.hp - u.hp < 0.001) u.hp = spec.hp;
        this.recount();
        if (u.type === 'refinery' && t.count < MAX_CAP) this.spawn(u, 'harvester');
        if (!u.team) this.notify(spec.name + ' online', 'ready', u);
        this.fx('ready', u);
      }
    } else if (u.repairing) {
      const restored = Math.min(spec.hp - u.hp, dt * 50, t.credits * 3);
      u.hp += restored;
      t.credits -= restored / 3;
      if (u.hp >= spec.hp) u.repairing = false;
    }
  }
  command(units, order, p = null, focus = null) {
    const group = units.filter(u => !u.building && active(u));
    if (!group.length) return;
    this.started = true;
    const cols = Math.ceil(Math.sqrt(group.length));
    const spacing = Math.max(...group.map(u => types[u.type].width)) + 4;
    // Pair nearby units with nearby formation slots to reduce crossovers.
    const slots = group.map((_, i) => {
      const row = Math.floor(i / cols),
        count = Math.min(cols, group.length - row * cols);
      return {
        x: (p?.x || 0) + ((i % cols) - (count - 1) / 2) * spacing,
        y: (p?.y || 0) + (row - (Math.ceil(group.length / cols) - 1) / 2) * spacing * 0.78,
      };
    });
    if (p) group.sort((a, b) => dist(a, p) - dist(b, p));
    for (const u of group) {
      let action = order;
      if (order === 'mine' && u.type !== 'harvester') continue;
      if (order === 'heal' && (u.type !== 'wisp' || u === focus)) continue;
      if (order === 'attack' && !types[u.type].damage) action = u.type === 'wisp' ? 'push' : 'idle';
      if (order === 'push' && u.type === 'harvester') action = 'idle';
      u.order = action;
      u.focus = focus?.id || 0;
      u.target = 0;
      u.scan = 0;
      u.work = 0;
      u.goal = null;
      u.routeTo = null;
      u.path = [];
      u.mine = action === 'mine' && focus?.stock ? focus.id : 0;
      if (action === 'move' || action === 'push') {
        const slot = nearest(u, slots);
        slots.splice(slots.indexOf(slot), 1);
        u.goal = this.nav.free(slot.x, slot.y) ? slot : centerOf(this.nav.nearest(slot.x, slot.y));
      }
    }
  }
  walk(u, to, dt) {
    if (!u.routeTo || u.routeVersion !== this.nav.version || dist(u.routeTo, to) > 13) {
      u.path = this.nav.path(u, to);
      u.routeTo = { x: to.x, y: to.y };
      u.routeVersion = this.nav.version;
    }
    if (!u.path.length) return true;
    // Units can be displaced by a neighbor at a bottleneck. Leave the corner
    // as soon as the next segment is clear instead of doubling back to it.
    if (u.path.length > 1 && dist(u, u.path[0]) < 25 && this.nav.clear(u, u.path[1])) u.path.shift();
    const p = u.path[0],
      dx = p.x - u.x,
      dy = p.y - u.y;
    const distance = Math.hypot(dx, dy),
      step = dt * types[u.type].speed;
    if (distance > 0.1) {
      u.dx = dx / distance;
      u.dy = dy / distance;
      u.moving = true;
    }
    if (distance <= step) {
      u.x = p.x;
      u.y = p.y;
      u.path.shift();
    } else if (u.path.length === 1 && distance < Math.max(3, u.radius * 0.38)) u.path.shift();
    else {
      const x = u.x + u.dx * step,
        y = u.y + u.dy * step;
      if (this.nav.free(x, y)) {
        u.x = x;
        u.y = y;
      } else u.routeTo = null;
    }
    return !u.path.length;
  }
  mining(u, dt) {
    const ref = nearest(u, this.list(u.team, 'refinery'));
    if (!ref) return;
    let patch = this.ore.find(o => o.id === u.mine && o.stock > 0);
    if (!patch) {
      patch = nearest(
        ref,
        this.ore.filter(o => o.stock > 0)
      );
      u.mine = patch?.id || 0;
    }
    const to = u.cargo ? ref : patch;
    if (!to) return;
    if (dist(u, to) > to.radius + 17) {
      if (this.walk(u, to, dt) && dist(u, to) > to.radius + 17) {
        u.routeTo = null;
        u.work = 0;
      }
      return;
    }
    u.dx = to.x - u.x;
    u.dy = to.y - u.y;
    u.routeTo = null;
    u.path = [];
    u.work += dt;
    if (u.cargo && u.work >= 0.85) {
      const t = this.teams[u.team];
      t.credits += u.cargo;
      t.mined += u.cargo;
      this.fx('income', ref, null, u.cargo);
      u.cargo = 0;
      u.work = 0;
    } else if (!u.cargo && u.work >= 5) {
      u.cargo = Math.min(240, patch.stock);
      patch.stock -= u.cargo;
      u.work = 0;
      if (!patch.stock) {
        this.rebuild();
        if (!u.team) this.notify('Crystal field depleted', 'error');
      }
    }
  }
  validTarget(u, v) {
    if (!v || v.hp <= 0 || v === u) return false;
    if (u.type === 'wisp') return v.team === u.team && !v.building && v.hp < types[v.type].hp;
    return v.team !== u.team;
  }
  scan(u) {
    const spec = types[u.type];
    const extra = u.order === 'push' ? 48 : 0;
    let target = null,
      score = Infinity;
    for (const v of this.actors) {
      if (!this.validTarget(u, v)) continue;
      const d = dist(u, v) - v.radius;
      if (d > spec.range + extra) continue;
      const s = d + (v.building && v.type !== 'tower' ? 60 : 0);
      if (s < score) {
        target = v;
        score = s;
      }
    }
    return target;
  }
  fire(u, v) {
    const spec = types[u.type];
    u.cd = spec.delay;
    u.dx = v.x - u.x;
    u.dy = v.y - u.y;
    if (spec.heal) {
      v.hp = Math.min(v.hp + spec.heal, types[v.type].hp);
      this.fx('heal', u, v);
      return;
    }
    const bonus = (u.type === 'strider' && v.building) || (u.type === 'skimmer' && v.type === 'ranger');
    v.hp -= spec.damage * (bonus ? 2 : 1);
    this.fx('pulse', u, v);
    if (!v.team && v.building && this.time >= this.alertAt) {
      this.notify('Base under attack', 'warning', v);
      this.alertAt = this.time + 10;
    }
    if (v.team && v.building && this.difficulty !== 'relaxed' && this.time >= (this.ai.respond || 0)) {
      const guards = this.list(1).filter(a => isFighter(a) && a.order === 'idle' && dist(a, v) < 240);
      this.command(guards.slice(0, modes[this.difficulty].reserve), 'push', u);
      this.ai.respond = this.time + 8;
    }
    if (v.hp <= 0) {
      this.teams[v.team].lost++;
      this.teams[u.team].kills++;
      this.fx('burst', v);
      if (v.type === 'hq') this.result = v.team ? 'victory' : 'defeat';
    }
  }
  updateUnit(u, dt) {
    const spec = types[u.type];
    u.moving = false;
    u.cd = Math.max(0, u.cd - dt);
    u.scan -= dt;
    if (u.order === 'mine') {
      this.mining(u, dt);
      return;
    }
    if (u.order === 'move') {
      if (this.walk(u, u.goal, dt)) {
        u.order = 'idle';
        u.goal = null;
      }
      return;
    }
    let target = null;
    if (u.order === 'attack' || u.order === 'heal') {
      target = this.get(u.focus);
      if (!target || target.hp <= 0) {
        u.order = 'idle';
        u.focus = 0;
        u.routeTo = null;
        u.path = [];
        target = null;
      }
    }
    if (!target && spec.range) {
      target = this.get(u.target);
      if (!this.validTarget(u, target) || dist(u, target) > spec.range + target.radius + (u.order === 'push' ? 60 : 0))
        target = null;
      if (u.scan <= 0) {
        target = this.scan(u);
        u.scan = 0.24;
      }
    }
    u.target = target?.id || 0;
    if (target) {
      if (dist(u, target) <= spec.range + target.radius) {
        if (!u.cd && this.validTarget(u, target)) this.fire(u, target);
      } else if (!u.building && u.order !== 'hold') this.walk(u, target, dt);
      return;
    }
    if (u.order === 'push' && u.goal && this.walk(u, u.goal, dt)) {
      u.order = 'idle';
      u.goal = null;
    }
  }
  separate(dt) {
    const moving = this.actors.filter(u => !u.building);
    for (let i = 0; i < moving.length; i++) {
      const a = moving[i];
      for (let j = i + 1; j < moving.length; j++) {
        const b = moving[j],
          min = (a.radius + b.radius) * (a.moving && b.moving ? 0.82 : 1.09);
        let dx = a.x - b.x,
          dy = a.y - b.y;
        if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
        if (!dx && !dy) dx = 0.1;
        const d = Math.hypot(dx, dy);
        if (d >= min) continue;
        const push = (Math.min(0.45, dt * 5) * (min - d)) / d;
        dx *= push;
        dy *= push;
        if (this.nav.free(a.x + dx, a.y + dy)) {
          a.x += dx;
          a.y += dy;
        }
        if (this.nav.free(b.x - dx, b.y - dy)) {
          b.x -= dx;
          b.y -= dy;
        }
      }
    }
  }
  removeDead() {
    let rebuild = false;
    this.actors = this.actors.filter(u => {
      if (u.hp > 0) return true;
      if (u.building) rebuild = true;
      this.byId.delete(u.id);
      return false;
    });
    if (rebuild) this.rebuild();
    else this.recount();
  }
  computer() {
    const ai = this.ai,
      mode = modes[this.difficulty],
      t = this.teams[1];
    if (this.time >= ai.plan) {
      ai.plan = this.time + 6;
      const wants = [
        ['plant', 1342, 518],
        ['refinery', 1306, 403],
        ['barracks', 1141, 575],
        ['factory', 1152, 395],
        ['tower', 1026, 543],
        ['relay', 1232, 344],
      ];
      if (this.time > 180 && this.difficulty !== 'relaxed') wants.push(['tower', 1066, 350]);
      const site = wants.find(
        ([type, x, y]) => !this.actors.some(u => u.team === 1 && u.type === type && dist(u, { x, y }) < 60)
      );
      if (site && (!t.online || site[0] !== 'relay' || this.time >= 50)) {
        const [type, x, y] = site;
        this.build(1, type, { x, y });
      }
      if (!this.list(1, 'harvester').length && !t.queue.some(q => q.type === 'harvester') && t.ready.refinery)
        this.train(1, 'harvester');
      if (t.credits > 600 && this.difficulty !== 'relaxed') {
        const injured = this.list(1).find(u => u.building && u.hp < types[u.type].hp * 0.65);
        if (injured) injured.repairing = true;
      }
    }
    if (this.time >= ai.train) {
      const roster = ['ranger', 'skimmer', 'vanguard', 'ranger', 'vanguard', 'strider', 'wisp', 'ranger', 'vanguard'];
      const next = roster[ai.roster % roster.length];
      const order = types[next].tech && !t.ready.relay ? 'vanguard' : next;
      if (this.train(1, order) || (!t.ready[types[order].source] && this.train(1, 'ranger'))) {
        ai.roster++;
        ai.train = this.time + mode.cadence;
      } else ai.train = this.time + 3;
    }
    if (this.time >= ai.attack) {
      const army = this.list(1).filter(u => isFighter(u) && u.order === 'idle');
      const group = army.slice(0, Math.max(0, Math.min(army.length - mode.reserve, mode.size + ai.wave)));
      if (group.length && group.some(u => types[u.type].damage)) {
        const hq = this.list(0, 'hq')[0];
        this.command(group, 'push', hq);
        ai.attack = this.time + mode.period;
        ai.wave++;
        this.notify('Enemy squad approaching', 'warning');
      } else ai.attack = this.time + 8;
    }
  }
  tick(dt) {
    if (!this.started || this.result) return;
    this.time += dt;
    this.computer();
    this.production(0, dt);
    this.production(1, dt);
    for (const u of this.actors) {
      if (u.hp <= 0) continue;
      if (u.building) {
        this.construction(u, dt);
        if (!active(u) || u.type !== 'tower' || !this.teams[u.team].online) continue;
      }
      this.updateUnit(u, dt);
      if (this.result) break;
    }
    if (this.actors.some(u => u.hp <= 0)) this.removeDead();
    this.separate(dt);
  }
}
