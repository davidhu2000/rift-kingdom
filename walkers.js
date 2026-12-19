'use strict';

// Poses live on the interpolated render copies. One cycle is the distance
// between two consecutive plants of the same foot, in hundredths of unit width.
const walking = new WeakMap();
const infantryGait = { stride: 88, frames: 16, pixels: 108, height: 0.94 };
const walkerGaits = {
  hero: { frames: 24, pixels: 344 },
  titan: { stride: 56, frames: 32, pixels: 264, height: 0.98 },
  strider: { stride: 48, frames: 20, pixels: 164, height: 0.84 },
  aegir: { stride: 48, frames: 20, pixels: 224, height: 0.74 },
  leech: { stride: 48, frames: 20, pixels: 204, height: 0.72 },
  crown: { stride: 33, frames: 40, pixels: 348, height: 0.61 },
  tidemother: { stride: 44, frames: 40, pixels: 372, height: 0.64 },
  ranger: infantryGait,
  engineer: infantryGait,
  spy: infantryGait,
};

const gaitMeshes = new Map(),
  gaitFrames = new Map();
let gaitPixels = 0,
  poseBudget = Infinity;
function gaitModel(u, phase, amount, paint, kick) {
  if (u.guardian) return shanhe.guardianModel(phase, amount);
  if (u.type === 'hero') return championModel(u.legend, u.side, phase, amount, paint, kick);
  if (types[u.type].infantry) return infantryModel(u.type, u.side, phase, amount);
  if (u.type === 'crown') return colossusModel(phase, amount);
  if (u.type === 'tidemother') return xuanwuModel(phase, amount);
  if (u.type === 'titan' || (u.type === 'strider' && !u.side)) return bipedModel(u.type, u.side, phase, amount);
  return quadrupedModel(u.type, phase, amount);
}
function gaitFrame(u, gait, f, paint, scale = 2) {
  const low = settings.quality === 'low';
  const headings = low || gait === infantryGait ? 16 : 32;
  const turn = ((Math.round((f.yaw * headings) / (2 * Math.PI)) % headings) + headings) % headings;
  const steps = low ? gait.frames / 2 : gait.frames;
  const amount = Math.round(f.weight * 4) / 4;
  const phase = amount ? (Math.round(f.phase * steps) % steps) / steps : null;
  const hero = u.type === 'hero';
  const pose = [u.type, u.side, u.legend, u.guardian, phase, amount, hero ? paint : '', f.kick].join(':');
  const distant = scale < (types[u.type].raid ? 0.85 : 1.35);
  const size = Math.round(gait.pixels * (u.guardian ? 1.3 : 1) * (low ? 0.56 : distant ? 0.74 : 1));
  const key = [pose, turn, size, paint].join(':');
  const cached = gaitFrames.get(key);
  if (cached) {
    gaitFrames.delete(key);
    gaitFrames.set(key, cached);
    f.skipped = 0;
    return cached;
  }
  // Large formations can all turn together. Spread new poses over up to three
  // frames, always drawing the unit at its current position.
  if (f.frame && amount && poseBudget <= 0 && f.skipped < 2) {
    f.skipped++;
    return f.frame;
  }
  f.skipped = 0;
  const start = performance.now();
  let mesh = gaitMeshes.get(pose);
  if (!mesh) {
    mesh = gaitModel(u, phase, amount, paint, f.kick);
    if (gaitMeshes.size >= 48) gaitMeshes.delete(gaitMeshes.keys().next().value);
    gaitMeshes.set(pose, mesh);
  }
  const yaw = (turn * 2 * Math.PI) / headings,
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    half = hero || u.guardian ? 94 : 72,
    base = u.guardian ? 136 : hero ? 125 : 102,
    k = size / (half * 2);
  function project(p, screen) {
    const x = p[0],
      y = p[1],
      z = p[2];
    const along = x * s + y * c;
    screen[0] = (half + x * c - y * s) * k;
    screen[1] = (base + along * 0.56 - z * 0.828) * k;
    screen[2] = (along * 0.828 + z * 0.56) * k;
  }
  const { tile, x0, y0 } = renderModel(mesh.parts, project, size, u.side, hero ? null : paint, true);
  const feet = mesh.feet.map(([x, y, z]) => [x * c - y * s, (x * s + y * c) * 0.56, z]);
  const lamps = mesh.lamps
    ?.filter(([x]) => x < 8 || s > 0.25)
    .map(([x, y, z, r]) => [x * c - y * s, (x * s + y * c) * 0.56 - z * 0.828, r]);
  const frame = {
    tile,
    feet,
    lamps,
    dx: (x0 / k - half) / 100,
    dy: (y0 / k - base) / 100,
    w: tile.width / (100 * k),
    h: tile.height / (100 * k),
  };
  // Bound memory by painted area. Infantry tiles are much smaller than a boss.
  gaitPixels += tile.width * tile.height;
  while (gaitPixels > 8e6) {
    const [old, frame] = gaitFrames.entries().next().value;
    gaitPixels -= frame.tile.width * frame.tile.height;
    gaitFrames.delete(old);
  }
  gaitFrames.set(key, frame);
  poseBudget -= performance.now() - start;
  return frame;
}

function prepareWalker(u, gait, g, clock, scale) {
  let f = walking.get(u);
  const target = !u.moving && g.get(u.target);
  const angle = u.heading ?? (u.facing === 1 ? 0.67 : Math.PI - 0.67);
  // Invert the ground projection so planted feet match the distance on the map.
  const aim = target
    ? Math.atan2(target.y - u.y, 0.56 * (target.x - u.x))
    : !u.moving && f
      ? f.yaw
      : Math.atan2(Math.sin(angle), 0.56 * Math.cos(angle));
  if (!f || clock < f.clock - STEP || clock - f.clock > 0.5 || !near(u, f, 45)) {
    f = { x: u.x, y: u.y, clock, yaw: aim, phase: (u.id * 0.618) % 1, weight: 0, marks: [] };
    walking.set(u, f);
  }
  // Pause presents a completed tick. On resume, wait for interpolation to catch up.
  clock = Math.max(clock, f.clock);
  const dt = clock - f.clock;
  const travel = Math.hypot(u.x - f.x, (u.y - f.y) / 0.56);
  const moving = u.moving && u.disabled <= g.time;
  f.yaw = settings.motion ? followHeading(f.yaw, aim, dt * (gait === infantryGait ? 13 : 8)) : aim;
  if (!settings.motion) {
    f.marks.length = 0;
    f.weight = 0;
  } else if (moving) {
    f.phase = (f.phase + (travel * 100) / (gait.stride * u.width)) % 1;
    f.weight = Math.min(1, f.weight + dt * 8);
  } else f.weight = Math.max(0, f.weight - dt * 6);
  f.x = u.x;
  f.y = u.y;
  f.clock = clock;
  if (u.type === 'hero') {
    f.water = u.domain === 'hover' && g.nav.terrain[indexAt(u.x, u.y)] === 2;
    if (f.water && u.legend === 5) {
      f.weight = 1;
      if (!moving && settings.motion) f.phase = (f.phase + dt * 0.68) % 1;
    }
    if (
      moving &&
      settings.motion &&
      settings.quality !== 'low' &&
      f.frame?.feet.length === 0 &&
      clock - (f.marks.at(-1)?.clock ?? -1) > 0.063
    )
      f.marks.push({ x: u.x, y: u.y, yaw: f.yaw, clock, water: f.water });
    if (u.fireAt > clock && u.fireAt !== f.fireAt) f.fired = clock;
    f.fireAt = u.fireAt;
    const since = clock - Math.max(f.fired ?? -1, u.strikeAt ?? -1);
    f.kick = settings.motion && since < 0.29 ? (since < 0.11 ? 1 : 0.5) : 0;
  }
  const prev = f.frame;
  f.frame = gaitFrame(u, gait, f, types[u.type].raid ? null : g.options.colors?.[u.team], scale);
  if (u.type === 'tidemother') {
    if (moving && f.weight && settings.quality !== 'low' && clock - (f.marks.at(-1)?.clock ?? -1) > 0.11) {
      const sea = g.nav.terrain[indexAt(u.x, u.y)] === 2;
      f.marks.push({ x: u.x, y: u.y, yaw: f.yaw, sea, clock });
    }
    while (f.marks.length && clock - f.marks[0].clock >= 1.4) f.marks.shift();
    return;
  }
  if (prev && f.frame !== prev && f.weight > 0.5 && gait !== infantryGait && settings.quality !== 'low') {
    f.frame.feet.forEach(([x, y, z], i) => {
      if (z < 0.5 && prev.feet[i][2] >= 0.5)
        f.marks.push({ x: u.x + (x * u.width) / 100, y: u.y + (y * u.width) / 100, clock });
    });
  }
  while (f.marks.length && clock - f.marks[0].clock >= 0.48) f.marks.shift();
}

function walkerShadow(ctx, u, f, map) {
  const w = u.width,
    k = w / 100;
  contact(ctx, u.x, u.y + w * 0.02, w * 0.48, w * 0.23, 0.61);
  if (f.water) {
    const phase = settings.motion ? (f.clock * 0.95) % 1 : 0.4;
    for (const t of [phase, (phase + 0.5) % 1]) {
      const r = w * (0.24 + 0.38 * t);
      oval(ctx, u.x, u.y, r, r * 0.51, null, `rgba(183,248,255,${0.5 * (1 - t)})`, 1.4);
    }
  }
  for (const [x, y, lift] of f.frame.feet)
    contact(ctx, u.x + x * k, u.y + y * k, w * 0.16, w * 0.092, 0.94 / (1 + 0.2 * lift));
  for (const mark of f.marks) {
    if (u.type === 'tidemother') {
      // Leave the paired wakes in world space as the shell turns.
      const age = (f.clock - mark.clock) / 1.4;
      ctx.save();
      ctx.translate(mark.x, mark.y);
      ctx.scale(1, 0.56);
      ctx.rotate(mark.yaw);
      for (const sign of [-1, 1])
        stamp(
          ctx,
          mark.sea ? 'foam' : 'dust',
          -w * (0.35 + age * 0.08),
          w * sign * (0.15 + age * 0.28),
          w * 0.27,
          w * (0.15 + age * 0.18),
          0.48 * (1 - age)
        );
      ctx.restore();
      continue;
    }
    const p = (f.clock - mark.clock) / 0.48;
    if (mark.yaw != null && u.legend !== 6) {
      const x = mark.x - w * 0.27 * Math.cos(mark.yaw),
        y = mark.y - w * 0.15 * Math.sin(mark.yaw);
      if (mark.water) stamp(ctx, 'foam', x, y, 28 + 18 * p, 10 + 11 * p, 0.68 * (1 - p));
      else light(ctx, x, y - (u.legend === 5 ? 24 : 7), w * 0.21 * (1 - p), fieldKits[u.legend].color, 0.6 * (1 - p));
      continue;
    }
    if (u.legend === 7) {
      light(ctx, mark.x, mark.y, 14 * (1 - p), '#5cfed8', 0.82 * (1 - p));
      continue;
    }
    const size = w * (0.26 + p * 0.28);
    stamp(ctx, map === 'frost' ? 'steam' : 'dust', mark.x, mark.y - p * w * 0.065, size, size * 0.49, 0.7 * (1 - p));
  }
}
