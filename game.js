'use strict';

const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
const point = p => ({ x: p.x, y: p.y });
const closest = (from, all, accept = () => true) => {
  let best = null,
    score = Infinity;
  for (const u of all) {
    const d = dist2(from, u);
    if (d < score && accept(u)) {
      best = u;
      score = d;
    }
  }
  return best;
};
const near = (a, b, n) => dist2(a, b) <= n * n;
const FOG = 32,
  FOW_W = WIDTH / FOG,
  FOW_H = HEIGHT / FOG;
const fogIndex = p => clamp(Math.floor(p.y / FOG), 0, FOW_H - 1) * FOW_W + clamp(Math.floor(p.x / FOG), 0, FOW_W - 1);
const gameOptions = {
  rulesVersion: 13,
  map: 'valley',
  side: 0,
  commander: 0,
  difficulty: 'standard',
  mode: 'conquest',
  credits: 4200,
  format: 'duel',
  fog: true,
  crates: true,
  superpowers: true,
  start: 'base',
  mission: null,
};
const competitiveBattle = o =>
  o.rulesVersion >= 13 && o.mission == null && !o.training && !o.province && !cooperative(o.mode);
const stateKeys = [
  'options',
  'time',
  'frame',
  'seed',
  'nextId',
  'teams',
  'actors',
  'ore',
  'crates',
  'crateSites',
  'shots',
  'scans',
  'hazards',
  'result',
  'story',
  'history',
  'nextCrate',
];

// Store the last sensor sweep exactly. Recomputing visibility midway between
// sweeps can change which target a unit acquires after a load or host handoff.
function packFog(cells) {
  let bytes = '';
  for (let i = 0; i < cells.length; i += 8) {
    let bits = 0;
    for (let b = 0; b < 8; b++) bits |= cells[i + b] << b;
    bytes += String.fromCharCode(bits);
  }
  return btoa(bytes);
}
function unpackFog(bytes, cells) {
  const bits = atob(bytes);
  for (let i = 0; i < cells.length; i++) cells[i] = (bits.charCodeAt(i >> 3) >> (i & 7)) & 1;
}

function newTeam(id, side, alliance, human, home, opts) {
  const slot = human || (cooperative(opts.mode) && id === 1) ? null : opts.armies?.[id];
  const difficulty = slot?.difficulty || opts.difficulty,
    mode = modes[difficulty];
  const style = slot?.style || 'balanced';
  const commander =
    slot?.captain ?? side * 3 + (opts.leaders?.[id] ?? (id === 0 ? opts.commander : ((opts.seed || 0) + id) % 3));
  side = Math.floor(commander / 3);
  const attack = mode.first * (style === 'rush' ? 0.62 : style === 'fortify' ? 1.32 : 1);
  return {
    id,
    side,
    commander,
    alliance,
    human,
    home,
    difficulty,
    style,
    credits: opts.credits,
    kills: 0,
    lost: 0,
    mined: 0,
    spent: 0,
    trained: 0,
    captured: 0,
    salvaged: 0,
    ...(side === 2 && { scrap: 0, plundered: 0 }),
    upgrades: [],
    count: 0,
    cap: 0,
    supply: 0,
    demand: 0,
    online: true,
    ready: {},
    tech: {},
    signal: 0,
    out: false,
    blackout: 0,
    alerts: {},
    powers: {},
    ai: { attack: attack + id * 2, plan: 6 + id, train: 7, capture: 18, wave: 0, roster: 0, orders: 0, think: 0 },
  };
}
function reveal(field, x, y, radius, tunnel, sky) {
  const r = radius / FOG,
    cx = x / FOG - 0.5,
    cy = y / FOG - 0.5;
  const top = Math.max(0, Math.ceil(cy - r)),
    bottom = Math.min(FOW_H - 1, Math.floor(cy + r));
  const eye = tunnel && { x, y };
  for (let j = top; j <= bottom; j++) {
    const half = Math.sqrt(Math.max(0, r * r - (j - cy) ** 2)),
      start = Math.max(0, Math.ceil(cx - half)),
      end = Math.min(FOW_W, Math.floor(cx + half) + 1),
      row = j * FOW_W;
    // Ground observers can see aircraft above a ridge without seeing tanks behind it.
    sky?.fill(1, row + start, row + end);
    if (!tunnel) {
      field.fill(1, row + start, row + end);
      continue;
    }
    // Reveal the rock face itself. A fog cell can span both rock and floor.
    for (let i = start; i < end; i++) {
      if (field[row + i]) continue;
      const p = { x: (i + 0.5) * FOG, y: (j + 0.5) * FOG };
      if (tunnel.clear(eye, p, 'terrain', true)) field[row + i] = 1;
    }
  }
}
class Match {
  constructor(options = {}, emit = () => {}, saved = null) {
    this.emit = emit;
    this.options = { ...gameOptions, ...(saved?.options || options) };
    this.mission = missions[this.options.mission];
    if (this.mission) setupOperation(this.options, this.mission);
    this.skirmish = competitiveBattle(this.options);
    this.map = this.options.map;
    this.arena = arenaFor(this.options);
    this.nav = new Navigation(this.map, this.arena, this.options.rulesVersion);
    this.byId = new Map();
    this.buckets = new Map();
    this.actors = [];
    this.teams = [];
    this.ore = [];
    this.shots = [];
    this.crates = [];
    this.scans = [];
    this.hazards = [];
    this.result = null;
    this.time = 0;
    this.frame = 0;
    this.nextId = 1;
    this.nextCrate = 75;
    this.history = [];
    this.story = {};
    this.seed = this.options.seed || 5489;
    if (saved) this.importState(saved);
    else {
      seedTheater(this);
      this.allocateVision();
      this.rebuild();
      this.recount();
      this.updateVision();
      this.record();
    }
  }
  rand() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  allocateVision() {
    this.visionFields = ['seen', 'lit', 'detected'];
    if (this.nav.tunnel && !this.nav.ceiling) this.visionFields.push('sky', 'radar');
    this.vision = this.teams.map(() => {
      const v = { contacts: {} };
      for (const field of this.visionFields) v[field] = new Uint8Array(FOW_W * FOW_H);
      return v;
    });
  }
  exportState() {
    const state = Object.fromEntries(stateKeys.map(k => [k, this[k]]));
    state.navVersion = this.nav.version;
    state.vision = this.vision.map(v => ({
      ...Object.fromEntries(this.visionFields.map(field => [field, packFog(v[field])])),
      contacts: v.contacts,
    }));
    return state;
  }
  importState(saved) {
    for (const key of stateKeys) this[key] = saved[key];
    this.byId = new Map(this.actors.map(u => [u.id, u]));
    this.allocateVision();
    saved.vision.forEach((v, i) => {
      for (const field of this.visionFields) unpackFog(v[field], this.vision[i][field]);
      this.vision[i].contacts = v.contacts;
    });
    this.rebuild();
    this.nav.version = saved.navVersion;
  }
  get(id) {
    return this.byId.get(id);
  }
  list(team, type) {
    return this.actors.filter(u => u.team === team && (!type || u.type === type) && u.hp > 0);
  }
  allied(a, b) {
    return a >= 0 && b >= 0 && this.teams[a].alliance === this.teams[b].alliance;
  }
  spectator(team) {
    return this.teams[team].out && !this.teams.some(t => !t.out && this.allied(team, t.id));
  }
  hostile(a, b) {
    return a >= 0 && b >= 0 && a !== b && this.teams[a].alliance !== this.teams[b].alliance;
  }
  label(u) {
    return u.title || displayName(types[u.type], u.side);
  }
  active(team, type) {
    return this.list(team, type).filter(active);
  }
  nearestEnemy(team, from) {
    return closest(from, this.actors, u => this.hostile(team, u.team) && isHeadquarters(u) && active(u));
  }
  message(team, key, text, u = null, interval = 0) {
    const t = this.teams[team];
    if (t) {
      if (!t.human || t.alerts[key] > this.time) return;
      t.alerts[key] = this.time + interval;
    }
    this.emit({ kind: 'message', team, key, text, ...(u && point(u)) });
  }
  effect(kind, a, data = {}) {
    this.emit({ kind, x: a.x, y: a.y, team: a.team, ...data });
  }
  updateVision() {
    const { teams, vision } = this;
    for (const t of teams) {
      const v = vision[t.id];
      // Preserve allied vision while a teammate is still competing.
      if (this.spectator(t.id)) {
        v.lit.fill(1);
        v.seen.fill(1);
        v.detected.fill(1);
        v.contacts = {};
        continue;
      }
      v.lit.fill(this.options.fog ? 0 : 1);
      v.detected.fill(0);
      v.sky?.fill(0);
      v.radar?.fill(0);
      for (const u of this.actors) {
        if (!active(u) || !this.allied(t.id, u.team)) continue;
        const d = types[u.type];
        const enabled = u.disabled <= this.time && (u.type !== 'relay' || teams[u.team].online);
        const kit = fieldKit(u);
        const radius = enabled ? kit?.sight || d.sight || (u.building ? 290 : Math.max(248, (d.range || 0) + 60)) : 125;
        const tunnel = this.nav.tunnel && (this.nav.ceiling || u.domain !== 'air') && this.nav;
        if (this.options.fog) reveal(v.lit, u.x, u.y, radius * (teams[u.team].tech.optics ? 1.25 : 1), tunnel, v.sky);
        if (enabled && d.detect)
          reveal(v.detected, u.x, u.y, d.detect * (teams[u.team].commander === 2 ? 1.35 : 1), tunnel, v.radar);
        if (enabled && kit && u.legend === 5) reveal(v.detected, u.x, u.y, kit.radius, tunnel, v.radar);
      }
      for (const s of this.scans)
        if (this.allied(t.id, s.team)) {
          reveal(v.lit, s.x, s.y, s.radius);
          reveal(v.detected, s.x, s.y, s.radius);
        }
      for (let i = 0; i < v.seen.length; i++) v.seen[i] |= v.lit[i];
      // A building can leave a visible site and relocate back into the fog.
      for (const [id, c] of Object.entries(v.contacts)) if (v.lit[fogIndex(c)]) delete v.contacts[id];
      for (const u of this.actors) {
        if (!u.building || !v.lit[fogIndex(u)] || (types[u.type].stealth && !this.visible(u, t.id))) continue;
        if (this.hostile(t.id, u.team))
          v.contacts[u.id] = {
            ...point(u),
            team: u.team,
            type: u.type,
            side: u.side,
            id: u.id,
            width: u.width,
            progress: 1,
            building: true,
            radius: u.radius,
          };
        else delete v.contacts[u.id];
      }
    }
  }
  visible(u, team = 0) {
    if (!u || u.inside || u.hp <= 0) return false;
    if (team < 0 || this.allied(team, u.team) || (u.team < 0 && u.building) || types[u.type]?.raid) return true;
    if (
      team === 0 &&
      (this.mission || this.options.training) &&
      u.building &&
      (this.story.targets.includes(u.id) || this.story.ports?.includes(u.id))
    )
      return true;
    const v = this.vision[team],
      i = fogIndex(u),
      airborne = u.domain === 'air' && !!v.sky;
    if (!v.lit[i] && !(airborne && v.sky[i])) return false;
    if (types[u.type]?.stealth || u.veiled > this.time)
      return u.reveal > this.time || !!v.detected[i] || (airborne && !!v.radar[i]);
    return true;
  }
  create(team, type, x, y, progress = 1) {
    const t = this.teams[team],
      d = types[type],
      side = t?.side || 0;
    const building = !!d.building;
    const radius = type === 'wall' ? 23 : building ? d.width * 0.41 : Math.max(9, d.width * 0.3);
    const max = Math.round(d.hp * (side === 1 && !building ? 1.15 : 1));
    const barrier = !side && !building ? Math.round(max * 0.12) : 0;
    const rank = !building && d.damage && t?.tech.mastery ? 1 : 0;
    const u = {
      id: this.nextId++,
      team,
      side,
      type,
      x,
      y,
      building,
      radius,
      width: d.width,
      progress,
      max,
      hp: max * (0.18 + 0.82 * progress),
      barrier,
      shield: barrier,
      rank,
      kills: 0,
      hitAt: -10,
      disabled: 0,
      reveal: 0,
      fireAt: 0,
      scanAt: 0,
      domain: unitDomain(type, side),
      facing: x < WIDTH / 2 ? 1 : -1,
      back: false,
    };
    if (building) u.queue = [];
    else
      Object.assign(u, {
        order: null,
        orders: [],
        cargo: 0,
        route: [],
        moving: false,
        stance: 'guard',
        stuck: 0,
        work: 0,
      });
    if (d.seats) u.passengers = [];
    this.byId.set(u.id, u);
    this.actors.push(u);
    return u;
  }
  rebuild() {
    this.nav.rebuild(
      this.actors.filter(u => u.building),
      this.ore
    );
    this.indexUnits();
  }
  indexUnits() {
    for (const units of this.buckets.values()) units.length = 0;
    for (const u of this.actors) {
      if (u.inside || u.hp <= 0) continue;
      const i = Math.floor(u.x / 192) + Math.floor(u.y / 192) * 32;
      if (!this.buckets.has(i)) this.buckets.set(i, []);
      this.buckets.get(i).push(u);
    }
  }
  nearby(p, r) {
    const result = [];
    const x0 = Math.floor((p.x - r) / 192),
      x1 = Math.floor((p.x + r) / 192);
    for (let j = Math.floor((p.y - r) / 192); j <= Math.floor((p.y + r) / 192); j++)
      for (let i = x0; i <= x1; i++) {
        const cell = this.buckets.get(j * 32 + i);
        if (cell) for (const u of cell) if (near(p, u, r)) result.push(u);
      }
    return result;
  }
  // A breadth-first walk from every working Sunwell keeps the links deterministic.
  // Omit the moving Kite for previews so it can't use its own downstream relays.
  gridLinks(team, omit) {
    const links = new Map();
    if (!this.teams[team].online || this.teams[team].side) return links;
    const relays = [];
    for (const u of this.actors) {
      if (u === omit || u.team !== team || !types[u.type].grid || !active(u) || u.disabled > this.time || u.moving)
        continue;
      if (u.type === 'sunwell') links.set(u, null);
      else relays.push(u);
    }
    for (const source of links.keys())
      for (const next of relays) if (!links.has(next) && near(source, next, GRID_REACH)) links.set(next, source.id);
    return links;
  }
  updateGrid() {
    const grids = this.teams.map(t => this.gridLinks(t.id));
    for (const u of this.actors) {
      const nodes = grids[u.team];
      if (types[u.type].grid) {
        u.linked = nodes.has(u);
        u.gridParent = nodes.get(u) ?? null;
      } else if (u.type === 'district') {
        const source = closest(u, grids[0].keys(), v => near(u, v, GRID_RADIUS));
        u.linked = !!source;
        u.gridParent = source?.id ?? null;
      }
      if (!u.building && u.barrier) {
        u.energized = false;
        for (const node of nodes.keys())
          if (near(u, node, GRID_RADIUS)) {
            u.energized = true;
            break;
          }
      }
    }
  }
  recount() {
    for (const t of this.teams) {
      t.count = t.cap = t.supply = t.demand = t.queued = 0;
      t.ready = {};
    }
    for (const u of this.actors) {
      const t = this.teams[u.team];
      if (!t || u.hp <= 0) continue;
      if (u.type === 'caravan') {
        t.cap += types.caravan.cap;
        t.supply += types.hq.power;
        continue;
      }
      if (u.type === 'camp') {
        t.cap += types.market.cap;
        continue;
      }
      if (!u.building) {
        if (u.type !== 'hero' && !u.expires) t.count++;
        continue;
      }
      t.queued += u.queue.filter(j => !types[j.type].research).length;
      if (!active(u) || u.disabled > this.time) continue;
      const d = types[u.type];
      t.ready[u.type] = (t.ready[u.type] || 0) + 1;
      if (u.wing === 'deck' && u.side === 1) {
        t.ready.hangar = (t.ready.hangar || 0) + 1;
        t.ready.deck = (t.ready.deck || 0) + 1;
      }
      t.cap += d.cap || 0;
      if (d.power > 0) t.supply += d.power;
      else t.demand -= d.power;
    }
    for (const t of this.teams) {
      if (t.side === 2 && factionPlay(this) && t.ready.market) t.ready.factory = t.ready.market;
      if (t.ready.sunwell) {
        t.ready.plant = t.ready.sunwell;
        if (t.tech.mirrors) t.supply += 30 * t.ready.sunwell;
      }
      t.cap = Math.min(MAX_CAP, t.cap);
      const online = t.demand <= t.supply && t.blackout <= this.time;
      if (t.online !== online && (t.supply || t.demand))
        this.message(
          t.id,
          online ? 'power' : 'low',
          online ? 'Grid restored' : 'Power low · build ' + types[powerBuilding(t.side)].name,
          t.home,
          5
        );
      t.online = online;
    }
    this.updateGrid();
  }
  requirement(team, type, ignoreCost = false) {
    const t = this.teams[team],
      d = types[type];
    if (!t || t.out) return 'Command offline';
    if (!d || !d.cost || (d.specialist && this.options.rulesVersion < 10)) return 'Unavailable';
    if (!inRoster(type, t.side, t.commander)) return 'Unavailable to this commander';
    if (factionPlay(this) && t.side === 2 && type === 'factory') return 'Build a Black Market for vehicles';
    if (d.limit && this.list(team, type).length >= d.limit) return 'Both gates placed';
    if (t.tech[type]) return 'Research complete';
    if (type === 'dock' && !maps[this.map].naval) return 'Requires navigable sea';
    if (type === 'nexus' && !this.options.superpowers) return 'Strategic powers disabled';
    if (d.building && !t.ready.hq && !t.ready.depot) return 'Requires a headquarters';
    for (const req of productionNeeds(this, t, type))
      if (req && !t.ready[req]) return 'Requires ' + types[req === 'plant' ? powerBuilding(t.side) : req].name;
    const missing = d.requiresTech?.filter(key => !t.tech[key]);
    if (missing?.length) return 'Research ' + missing.map(key => types[key].name).join(' and ');
    if (
      d.unique &&
      this.actors.some(u => u.team === team && u.hp > 0 && (u.type === type || u.queue?.some(j => j.type === type)))
    )
      return d.research ? 'Research in progress' : 'Limit of one';
    if (!d.research && !d.building && t.count + t.queued >= t.cap) return 'Unit capacity reached';
    if (d.scrap && t.scrap < scrapCost(t, d))
      return 'Recover ' + (scrapCost(t, d) - t.scrap) + ' more scrap from wrecks';
    if (!ignoreCost && t.credits < d.cost) return 'Insufficient credits';
    return '';
  }
  spend(team, amount) {
    const t = this.teams[team];
    t.credits -= amount;
    t.spent += amount;
  }
  source(team, type, id) {
    const favorite = this.get(id);
    const producers = this.actors.filter(
      u =>
        u.team === team &&
        u.building &&
        active(u) &&
        canProduce(this, u, type) &&
        u.disabled <= this.time &&
        u.queue.length < MAX_QUEUE
    );
    return producers.includes(favorite)
      ? favorite
      : producers.sort((a, b) => a.queue.length - b.queue.length || Number(!!b.primary) - Number(!!a.primary))[0];
  }
  train(team, type, id) {
    const d = types[type];
    if (!d?.source) return 'Invalid production';
    const error = this.requirement(team, type);
    if (error) return error;
    const source = this.source(team, type, id);
    if (!source) return 'All production queues full';
    this.spend(team, d.cost);
    if (d.scrap) this.teams[team].scrap -= scrapCost(this.teams[team], d);
    source.queue.push({ type, progress: 0 });
    if (!d.research) this.teams[team].queued++;
    this.message(team, 'queue', displayName(d, source.side) + ' queued', source, 4);
    return '';
  }
  cancel(u, index) {
    const job = u.queue?.[index];
    if (!job) return 'Job unavailable';
    this.spend(u.team, -types[job.type].cost);
    if (types[job.type].scrap) this.teams[u.team].scrap += scrapCost(this.teams[u.team], types[job.type]);
    u.queue.splice(index, 1);
    this.recount();
    this.message(u.team, 'cancel', 'Order refunded', u, 2);
    return '';
  }
  spawn(source, type) {
    const domain = unitDomain(type, source.side);
    const p = source.rally || { x: source.x + source.facing * 80, y: source.y + 78 };
    const angle = simAngle(p.y - source.y, p.x - source.x);
    const r = source.radius + types[type].width * 0.4 + 12;
    const cell = this.nav.nearest(source.x + simCos(angle) * r, source.y + simSin(angle) * r, domain, 16);
    if (cell < 0) return null;
    const pos = centerOf(cell),
      u = this.create(source.team, type, pos.x, pos.y);
    if (this.skirmish && source.type === 'refinery' && type === 'harvester')
      u.deposit = closest(source, this.ore, o => o.stock > 0 && this.nav.path(u, o, domain).length)?.id;
    if (type !== 'harvester' && source.rally) giveOrder(this, [u], 'move', source.rally);
    return u;
  }
  production(u, dt) {
    const t = this.teams[u.team],
      d = types[u.type];
    const speed = (t.online ? 1 : 0.36) * (factionPlay(this) && !t.side ? shanhe.production(t, u) : 1);
    if (u.progress < 1) {
      const assisted =
        !t.side &&
        this.nearby(u, OX_RADIUS).some(
          v => v.type === 'ox' && v.team === u.team && active(v) && !v.moving && v.disabled <= this.time
        );
      const v = Math.min(1 - u.progress, (dt * speed * (t.commander === 0 ? 1.25 : 1) * (assisted ? 1.5 : 1)) / d.time);
      u.progress += v;
      u.hp = Math.min(u.max, u.hp + u.max * 0.82 * v);
      if (u.progress >= 1) {
        if (u.hp > u.max - 0.01) u.hp = u.max;
        this.recount();
        if (u.type === 'refinery') this.spawn(u, 'harvester');
        if (u.type === 'gate' && t.ready.gate === 2) this.message(u.team, 'arch', 'Slipgate link online', u);
        else
          this.message(
            u.team,
            u.type === 'sunwell' ? 'well' : u.type === 'loom' ? 'loom' : 'built',
            d.name + ' complete',
            u,
            0.45
          );
        if (u.type === 'nexus')
          for (const other of this.teams)
            if (this.hostile(other.id, u.team)) this.message(other.id, 'surgeAlert', 'Enemy Nexus online', u);
        this.effect('built', u);
      }
      return;
    }
    if (u.disabled > this.time) return;
    if (u.repair) {
      const hp = Math.min(u.max - u.hp, dt * 55, t.credits / 0.34);
      if (hp > 0) {
        u.hp += hp;
        this.spend(u.team, hp * 0.34);
      }
      if (u.hp >= u.max) u.repair = false;
    }
    const job = u.queue[0];
    if (!job || u.paused) return;
    const spec = types[job.type];
    const boost =
      spec.research && t.commander === 4
        ? 1.4
        : (u.type === 'hangar' && t.commander === 5) || (u.type === 'market' && t.commander === 8)
          ? 1.3
          : 1;
    const rate = factionPlay(this) && t.side === 1 ? meridian.rate(this, t, u, spec) : 1;
    job.progress += (dt * speed * boost * rate) / spec.time;
    if (job.progress < 1) return;
    if (spec.research) {
      t.tech[job.type] = true;
      t.upgrades.push(job.type);
      if (job.type === 'mirrors') this.recount();
      this.message(u.team, 'research', spec.name + ' online', u);
    } else {
      const source = factionPlay(this) && !t.side ? shanhe.forward(this, u, job.type) : u;
      const unit = this.spawn(source, job.type);
      if (!unit) return;
      this.message(u.team, unit.type === 'kite' ? 'kiteReady' : 'newunit', this.label(unit) + ' ready', unit, 1.5);
      t.trained++;
      t.queued--;
      t.count++;
    }
    u.queue.shift();
  }
  buildReach(u, type, links) {
    if (!active(u)) return 0;
    if (this.arena.rich && type === 'refinery' && u.type === 'engineer' && u.disabled <= this.time) return 180;
    if (type === 'hideout')
      return !u.building && !u.scripted && (u.domain === 'land' || u.domain === 'hover') ? 220 : 0;
    const linked = links ? links.has(u) : u.linked;
    if (type === 'lantern') return linked ? GRID_REACH : 0;
    if (u.type === 'kite') return linked ? GRID_RADIUS : 0;
    if (u.type === 'ox') return !u.moving && u.disabled <= this.time ? OX_RADIUS : 0;
    if (
      !u.building ||
      types[u.type].defense ||
      u.type === 'pump' ||
      u.type === 'uplink' ||
      (u.type === 'lantern' && !linked)
    )
      return 0;
    return type === 'dock' ? 565 : BUILD_RADIUS;
  }
  placement(team, type, p, source = null) {
    const d = types[type];
    if (!d?.building) return 'Invalid site';
    // A mobile constructor can deploy independently. A moved building needs another
    // construction site and cannot use relays that depend on its old position.
    const deploy = source && !source.building,
      links = source && types[source.type].grid ? this.gridLinks(team, source) : null,
      dock = type === 'dock',
      radius = type === 'wall' ? 23 : d.width * 0.41;
    if (
      !deploy &&
      !this.actors.some(u => {
        const radius = u !== source && u.team === team && this.buildReach(u, type, links);
        if (!radius || !near(p, u, radius)) return false;
        if (u.type !== 'engineer' || type !== 'refinery') return true;
        return (
          this.nav.clear(u, p, 'terrain') &&
          this.ore.some(o => o.rich && o.stock > 0 && near(p, o, 240) && this.nav.clear(p, o, 'terrain'))
        );
      })
    )
      return type === 'lantern'
        ? 'Place within 440 of a live power line'
        : type === 'refinery' && this.arena.rich
          ? 'Move an engineer near a +50% field or build closer to base'
          : 'Outside construction range';
    if (!deploy && this.options.fog && !dock && !this.vision[team]?.lit[fogIndex(p)]) return 'Scout this area first';
    if (dock && (this.nav.terrain[indexAt(p.x, p.y)] !== 2 || this.nav.nearest(p.x, p.y, 'land', 10) < 0))
      return 'Place in shallow coastal water';
    if (!dock) {
      for (let n = -1; n < 8; n++) {
        const x = p.x + (n < 0 ? 0 : simCos((n * Math.PI) / 4) * radius),
          y = p.y + (n < 0 ? 0 : simSin((n * Math.PI) / 4) * radius * 0.66);
        if (this.nav.terrain[indexAt(x, y)]) return 'Requires clear land';
      }
    }
    if (p.x < radius || p.y < radius || p.x > WIDTH - radius || p.y > HEIGHT - radius) return 'Outside battlefield';
    for (const obj of [...this.actors, ...this.ore]) {
      if (
        obj === source ||
        obj.inside ||
        obj.domain === 'air' ||
        obj.hp <= 0 ||
        obj.stock <= 0 ||
        obj.type === 'bridge'
      )
        continue;
      const gap = type === 'wall' && obj.type === 'wall' ? 0 : 7;
      if (length2D(obj.x - p.x, (obj.y - p.y) * 1.24) < radius + obj.radius + gap) return 'Site occupied';
    }
    return '';
  }
  build(team, type, p) {
    if (!structures.includes(type)) return 'Invalid structure';
    const error = this.requirement(team, type) || this.placement(team, type, p);
    if (error) return error;
    this.spend(team, types[type].cost);
    const u = this.create(team, type, p.x, p.y, 0);
    this.rebuild();
    this.message(team, 'building', types[type].name + ' started', u, 2.5);
    return '';
  }
  relocate(u, p) {
    if (!movableBuilding(u) || !p) return 'Cannot move this structure';
    const error = this.placement(u.team, u.type, p, u);
    if (error) return error;
    const t = this.teams[u.team];
    if (u.type === 'hq' && near(u, t.home, 1)) t.home = point(p);
    this.effect('warp', u);
    Object.assign(u, p);
    this.rebuild();
    this.recount();
    this.updateVision();
    this.effect('built', u);
    this.message(u.team, 'move', this.label(u) + ' relocated', u);
    return '';
  }
  sell(u) {
    const d = types[u.type];
    if (!u.building || !d.cost || u.protected) return 'Cannot sell this structure';
    if (this.options.training && active(u)) return 'Keep completed structures during training';
    const refund = Math.floor(
      d.cost * (u.progress < 1 ? 1 : 0.55) + u.queue.reduce((n, j) => n + types[j.type].cost, 0)
    );
    this.spend(u.team, -refund);
    if (u.type === 'market' && u.side === 2)
      for (const job of u.queue) this.teams[u.team].scrap += scrapCost(this.teams[u.team], types[job.type]);
    this.message(u.team, 'sold', 'Reclaimed +' + refund, u);
    u.sold = true;
    u.hp = 0;
    this.cleanUp();
    return '';
  }

  powerSide(t, key) {
    return key === 'strike' && this.story.kind === 'collapse' && t.id === 0 ? 1 : t.side;
  }
  powerOnline(t, key) {
    const p = powers[key];
    return !!t.online && !!(t.ready[p.source] || (key === 'scan' && t.ready.uplink));
  }
  charge(t, dt) {
    if (t.out) return;
    t.credits += dt * (6 * (t.ready.hq || 0) + 12 * (t.ready.pump || 0)) * (t.human ? 1 : modes[t.difficulty].income);
    if (this.options.mode === 'control') t.signal += (t.ready.uplink || 0) * dt;
    for (const [key, p] of Object.entries(powers)) {
      if (!this.powerOnline(t, key)) continue;
      const charge = t.powers[key] ?? (key === 'scan' ? p.cooldown : 0);
      t.powers[key] = Math.min(p.cooldown, charge + dt * (key === 'scan' && t.commander === 1 ? 1.5 : 1));
      if (key === 'strike' && charge < p.cooldown && t.powers[key] >= p.cooldown)
        this.message(t.id, 'charged', displayName(p, this.powerSide(t, key)) + ' ready', t.home);
    }
  }
  cast(team, key, pos) {
    const t = this.teams[team],
      side = this.powerSide(t, key),
      p = powers[key];
    if (!p || !this.powerOnline(t, key) || t.powers[key] == null || t.powers[key] < p.cooldown)
      return 'Power unavailable';
    if (
      key !== 'scan' &&
      !this.vision[team].lit[fogIndex(pos)] &&
      !(key === 'strike' && this.story.kind === 'collapse' && near(pos, this.story.vent, 180))
    )
      return 'Reveal the target first';
    const a = { ...point(pos), team, radius: p.radius };
    let voice = key;
    if (key === 'scan') {
      this.scans.push({ ...a, until: this.time + 16 });
      this.updateVision();
    } else if (key === 'drop') {
      if (t.count + t.queued + 4 > t.cap) return 'Requires four free slots';
      if (!this.nav.free(pos.x, pos.y)) return 'Needs a clear landing site';
      for (let i = 0; i < 4; i++) {
        const q = centerOf(this.nav.nearest(pos.x + (i % 2 ? 27 : -27), pos.y + (i > 1 ? 27 : -27)));
        const u = this.create(team, 'ranger', q.x, q.y);
        u.landing = this.time + 1.1 + 0.14 * i;
        u.disabled = u.landing;
      }
      this.recount();
      voice = 'reinforce';
    } else if (key === 'field') {
      for (const u of this.nearby(pos, p.radius)) {
        if (!this.allied(team, u.team) || u.building) continue;
        if (t.side === 2) {
          u.veiled = Math.max(u.veiled || 0, this.time + 12);
          u.overdrive = Math.max(u.overdrive || 0, this.time + 12);
        } else u[t.side ? 'overdrive' : 'aegis'] = this.time + 18;
      }
      voice = t.side ? 'rage' : 'shield';
    } else {
      if (team === 0 && this.story.kind === 'collapse' && near(pos, this.story.vent, 180)) {
        if (!this.story.targets.every(id => this.allied(team, this.get(id)?.team)))
          return 'Secure both rim uplinks before targeting the crater';
        // The uplinks transmit the order at cast time, before the strike arrives.
        a.linked = true;
      }
      voice = side ? 'sun' : 'ion';
      this.hazards.push({ ...a, side, until: this.time + 4.25 });
      for (const other of this.teams)
        if (this.hostile(team, other.id)) this.message(other.id, 'incoming', 'Incoming energy surge', pos);
    }
    t.powers[key] = 0;
    this.message(team, voice, displayName(p, side) + ' deployed', pos);
    this.effect(key, a, { radius: p.radius, side });
    return '';
  }
  command(team, cmd) {
    const t = this.teams[team];
    if (!t || t.out || this.result || !cmd || typeof cmd !== 'object') return 'Command unavailable';
    const { act, type, id, action, shift } = cmd;
    const pos =
      Number.isFinite(cmd.x) && Number.isFinite(cmd.y)
        ? { x: clamp(cmd.x, 16, WIDTH - 16), y: clamp(cmd.y, 16, HEIGHT - 16) }
        : null;
    const u = this.get(id);
    if (act === 'faction') return factionOrder(this, t, cmd, pos);
    if (act === 'withdraw' && !this.options.training) {
      if (this.story.cleared != null)
        t.standExit ??= { cleared: this.story.cleared, wave: this.story.wave, time: this.time };
      t.withdrew = true;
      return '';
    }
    if (act === 'train') {
      if (!troops.includes(type) && !techs.includes(type)) return 'Unknown unit';
      let error = '';
      for (let i = 0; i < (shift ? 5 : 1); i++) {
        error = this.train(team, type, id);
        if (error) break;
      }
      return error;
    }
    if (act === 'build' && pos) {
      if (type === 'wall' && Number.isFinite(cmd.ex) && Number.isFinite(cmd.ey)) {
        const end = { x: clamp(cmd.ex, 16, WIDTH - 16), y: clamp(cmd.ey, 16, HEIGHT - 16) };
        let error = '';
        for (const p of wallPoints(pos, end)) error = this.build(team, type, p) || error;
        return error;
      }
      return this.build(team, type, pos);
    }
    if (act === 'power' && pos && Object.hasOwn(powers, type)) return this.cast(team, type, pos);
    if (
      act === 'skill' &&
      pos &&
      (cmd.slot === 0 || cmd.slot === 1 || (cmd.slot === 2 && this.options.rulesVersion >= 8))
    )
      return castSkill(this, t, cmd.slot, pos);
    if (act === 'ping' && pos) {
      this.effect('ping', { team, ...pos });
      for (const ally of this.teams) {
        if (!ally.human && !ally.raiders && !ally.out && this.allied(team, ally.id)) requestHelp(this, team, ally, pos);
      }
      return '';
    }
    if (act === 'convoy' && this.story.kind === 'convoy' && team === 0) {
      this.story.hold = !this.story.hold;
      return '';
    }
    if (act === 'order' && Array.isArray(cmd.ids)) {
      const units = [...new Set(cmd.ids.slice(0, MAX_CAP + 12))]
        .map(i => this.get(i))
        .filter(a => a?.team === team && active(a) && !a.scripted);
      if (!units.length) return 'Select a unit';
      const target = cmd.target < 0 ? this.ore.find(o => o.id === cmd.target) : this.get(cmd.target);
      if (target?.type && !this.visible(target, team)) return 'Target not visible';
      return giveOrder(this, units, action, pos, target, !!shift, Number.isFinite(cmd.bearing) ? cmd.bearing : null);
    }
    if (u?.team !== team || u.hp <= 0 || !u.building) return 'Invalid selection';
    switch (act) {
      case 'relocate':
        return this.relocate(u, pos);
      case 'cancel':
        return Number.isInteger(cmd.index) && cmd.index >= 0 ? this.cancel(u, cmd.index) : 'Invalid order';
      case 'sell':
        return this.sell(u);
      case 'repair':
        if (!active(u)) return 'Construction in progress';
        u.repair = !u.repair;
        if (u.repair) this.message(team, 'repair', 'Automatic repairs enabled', u);
        return '';
      case 'pause':
        u.paused = !u.paused;
        return '';
      case 'primary':
        for (const b of this.list(team, u.type)) b.primary = b === u;
        return '';
    }
    return 'Invalid order';
  }
  cleanUp() {
    let dirty = false;
    for (const u of this.actors) {
      if (u.hp > 0) continue;
      if (u.span) shanhe.evacuate(this, u);
      if (u.building) dirty = true;
      if (u.passengers?.length) unload(this, u, true);
      if (u.type === 'hero') {
        const t = this.teams[u.team];
        t.heroRank = u.rank;
        t.heroReturn = this.time + 45;
        if (!t.out)
          this.message(
            t.id,
            'lost',
            u.title + (this.story.kind === 'convoy' ? ' evacuated' : ' · Regrouping at HQ in 45s'),
            u
          );
      }
      if (!u.sold && !u.removed) {
        if (u.building && factionPlay(this)) clans.reclaim(this, u);
        if (!u.building && !u.expires && !types[u.type].infantry && types[u.type].cost) {
          if (this.story.wrecks) this.story.wrecks.push({ ...point(u), until: this.time + 45 });
          const forge = closest(
            u,
            this.nearby(u, types.forge.aura),
            v => v.type === 'forge' && active(v) && v.disabled <= this.time && this.teams[v.team].online
          );
          if (forge) {
            const value = Math.round(types[u.type].cost * 0.3),
              owner = this.teams[forge.team];
            owner.credits += value;
            owner.salvaged += value;
            this.effect('deposit', forge, { value });
          }
        }
        const t = this.teams[u.team];
        if (t) {
          t.lost++;
          if (u.building && u.type !== 'wall') this.message(u.team, 'destroy', this.label(u) + ' lost', u, 2);
          else this.message(u.team, 'lost', 'Unit lost', u, 12);
        }
        this.effect('explode', u, {
          size: u.width,
          side: u.side,
          type: u.type,
          heading: u.heading,
          facing: u.facing,
          domain: u.domain,
          air: u.domain === 'air',
        });
      }
      this.byId.delete(u.id);
    }
    this.actors = this.actors.filter(u => u.hp > 0);
    if (dirty) this.rebuild();
    this.recount();
  }
  record() {
    if (this.history.at(-1)?.at === this.time) return;
    this.history.push({ at: this.time, values: this.teams.map(t => [t.count, t.mined, t.kills]) });
    // Thin long battles without losing their opening or final position.
    if (this.history.length > 480) this.history = this.history.filter((_, i) => i % 2 === 0);
  }
  finish(alliance, reason) {
    if (this.result) return;
    this.record();
    this.result = {
      alliance,
      reason,
      time: this.time,
      bonus: this.mission && alliance === 0 ? operationBonus(this) : false,
    };
    this.emit({ kind: 'end', ...this.result });
  }
  tick() {
    if (this.result) return;
    const dt = STEP;
    this.time = ++this.frame * dt;
    if (this.frame % 4 === 1) {
      this.scans = this.scans.filter(s => s.until > this.time);
      rallyCommanders(this);
      this.recount();
      this.updateVision();
      if (this.options.rulesVersion >= 10) tickSpecialists(this);
      if (factionPlay(this)) {
        shanhe.tick(this);
        meridian.tick(this);
        clans.tick(this);
      }
    }
    tickFields(this);
    for (const t of this.teams) {
      this.charge(t, dt);
      if (!t.human && !t.out && this.time >= t.ai.think) think(this, t);
    }
    for (const u of this.actors) {
      if (u.expires && u.expires <= this.time) {
        u.removed = true;
        u.hp = 0;
        this.effect('warp', u);
        continue;
      }
      if (u.hp <= 0 || u.inside || u.broken) continue;
      if (u.building && u.team >= 0) this.production(u, dt);
      if (active(u)) operate(this, u, dt);
    }
    updateShots(this, dt);
    if (this.frame % 2 === 0) separate(this, dt * 2);
    if (this.actors.some(u => u.hp <= 0)) this.cleanUp();
    if (this.frame % 10 === 0) {
      if (this.options.crates) collectCrates(this);
      recoverWrecks(this);
      tickObjective(this);
      if (this.frame % 200 === 0) this.record();
    }
    this.indexUnits();
  }
}
function wallPoints(a, b) {
  const n = Math.min(12, Math.floor(dist(a, b) / 49));
  const angle = simAngle(b.y - a.y, b.x - a.x);
  return Array.from({ length: n + 1 }, (_, i) => ({
    x: a.x + simCos(angle) * i * 49,
    y: a.y + simSin(angle) * i * 49,
  }));
}
