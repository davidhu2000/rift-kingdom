'use strict';

// Poses live on the interpolated render copies. One cycle is the distance
// between two consecutive plants of the same foot, in hundredths of unit width.
const walking = new WeakMap();
const infantryGait = { stride: 88, frames: 16, pixels: 108, height: 0.94 };
const walkerGaits = {
  titan: { stride: 56, frames: 32, pixels: 264, height: 0.98 },
  strider: { stride: 48, frames: 20, pixels: 164, height: 0.84 },
  aegir: { stride: 48, frames: 20, pixels: 224, height: 0.74 },
  leech: { stride: 48, frames: 20, pixels: 204, height: 0.72 },
  crown: { stride: 33, frames: 40, pixels: 348, height: 0.61 },
  ranger: infantryGait,
  engineer: infantryGait,
  spy: infantryGait,
};

const gaitMeshes = new Map(),
  gaitFrames = new Map();
let gaitPixels = 0;
function gaitModel(u, phase, amount) {
  if (types[u.type].infantry) return infantryModel(u.type, u.side, phase, amount);
  if (u.type === 'crown') return colossusModel(phase, amount);
  if (u.type === 'titan' || (u.type === 'strider' && !u.side)) return bipedModel(u.type, u.side, phase, amount);
  return quadrupedModel(u.type, phase, amount);
}
function gaitFrame(u, gait, f, paint) {
  const low = settings.quality === 'low';
  const headings = low || gait === infantryGait ? 16 : 32;
  const turn = ((Math.round((f.yaw * headings) / (2 * Math.PI)) % headings) + headings) % headings;
  const steps = low ? gait.frames / 2 : gait.frames;
  const amount = Math.round(f.weight * 4) / 4;
  const phase = amount ? (Math.round(f.phase * steps) % steps) / steps : null;
  const pose = [u.type, u.side, phase, amount].join(':');
  const size = low ? Math.round(gait.pixels * 0.65) : gait.pixels;
  const key = [pose, turn, size, paint].join(':');
  const cached = gaitFrames.get(key);
  if (cached) {
    gaitFrames.delete(key);
    gaitFrames.set(key, cached);
    return cached;
  }
  let mesh = gaitMeshes.get(pose);
  if (!mesh) {
    mesh = gaitModel(u, phase, amount);
    if (gaitMeshes.size >= 48) gaitMeshes.delete(gaitMeshes.keys().next().value);
    gaitMeshes.set(pose, mesh);
  }
  const yaw = (turn * 2 * Math.PI) / headings,
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    k = size / 144;
  function project([x, y, z]) {
    const along = x * s + y * c;
    return [(72 + x * c - y * s) * k, (102 + along * 0.56 - z * 0.828) * k, (along * 0.828 + z * 0.56) * k];
  }
  const tile = renderModel(mesh.parts, project, size, u.side, paint);
  const feet = mesh.feet.map(([x, y, z]) => [x * c - y * s, (x * s + y * c) * 0.56, z]);
  const frame = { tile, feet };
  // Bound memory by painted area. Infantry tiles are much smaller than a boss.
  gaitPixels += size * size;
  while (gaitPixels > 8e6) {
    const [old, frame] = gaitFrames.entries().next().value;
    gaitPixels -= frame.tile.width ** 2;
    gaitFrames.delete(old);
  }
  gaitFrames.set(key, frame);
  return frame;
}

function prepareWalker(u, gait, g, clock) {
  const target = !u.moving && g.get(u.target);
  const angle = target
    ? Math.atan2(target.y - u.y, target.x - u.x)
    : (u.heading ?? (u.facing === 1 ? 0.67 : Math.PI - 0.67));
  // Invert the ground projection so planted feet match the distance on the map.
  const aim = Math.atan2(Math.sin(angle) / 0.56, Math.cos(angle));
  let f = walking.get(u);
  if (!f || clock < f.clock || clock - f.clock > 0.35 || !near(u, f, 45)) {
    f = { x: u.x, y: u.y, clock, yaw: aim, phase: (u.id * 0.618) % 1, weight: 0, marks: [] };
    walking.set(u, f);
  }
  const dt = Math.max(0, clock - f.clock);
  const travel = Math.hypot(u.x - f.x, (u.y - f.y) / 0.56);
  const moving = u.moving && u.disabled <= g.time;
  f.yaw = settings.motion ? followHeading(f.yaw, aim, dt * (gait === infantryGait ? 12 : 5.6)) : aim;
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
  const prev = f.frame;
  f.frame = gaitFrame(u, gait, f, types[u.type].raid ? null : g.options.colors?.[u.team]);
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
  for (const [x, y, lift] of f.frame.feet)
    contact(ctx, u.x + x * k, u.y + y * k, w * 0.16, w * 0.092, 0.94 / (1 + 0.2 * lift));
  for (const mark of f.marks) {
    const p = (f.clock - mark.clock) / 0.48;
    const size = w * (0.26 + p * 0.28);
    stamp(ctx, map === 'frost' ? 'steam' : 'dust', mark.x, mark.y - p * w * 0.065, size, size * 0.49, 0.7 * (1 - p));
  }
}
