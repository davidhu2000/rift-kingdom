'use strict';

// The blue and vermilion panels accept player paint. Jade glass and bronze stay fixed.
const hullFinishes = [
  {
    skin: 0xfff6da,
    paint: 0x1a59c8,
    trim: 0x122f70,
    metal: 0xaabbb9,
    brass: 0xedac55,
    glass: 0x0b968c,
    glow: 0x6cffe1,
  },
  {
    skin: 0x463d40,
    paint: 0xe73723,
    trim: 0x791924,
    metal: 0x978674,
    brass: 0xffc065,
    glass: 0xc96314,
    glow: 0xffaf45,
  },
  {
    skin: 0x263248,
    paint: 0xe6342d,
    trim: 0x891a38,
    metal: 0x71808e,
    brass: 0xe5a14d,
    glass: 0x127c77,
    glow: 0x63ffdf,
  },
];

// Shared solar collectors. Shanhe's hinged panels curl up at the corners.
// Meridian keeps a flat crown with a square brass seal down the middle.
function solarRoof(parts, side, x, z, length, width, rise) {
  const { paint, trim, brass, skin } = hullFinishes[side];
  const quad = (color, a, b, c, d) => parts.push([color, a, b, c], [color, a, c, d]);
  for (const s of [-1, 1]) {
    const point = (u, v, h) => [x + (length * u) / 2, (width * s * v) / 2, z + rise * h];
    if (side) {
      const plate = (color, l, r, b, t, h) =>
        quad(color, point(l, b, h), point(r, b, h), point(r, t, h), point(l, t, h));
      quad(trim, point(-1, 1, 0), point(1, 1, 0), point(0.84, 0.74, 1), point(-0.84, 0.74, 1));
      quad(paint, point(-1, 0, 0), point(-1, 1, 0), point(-0.84, 0.74, 1), point(-0.84, 0, 1));
      quad(paint, point(1, 0, 0), point(1, 1, 0), point(0.84, 0.74, 1), point(0.84, 0, 1));
      plate(paint, -0.84, 0.84, 0, 0.74, 1);
      plate(skin, -0.54, 0.54, 0, 0.58, 1.02);
      plate(brass, -0.44, 0.43, 0.34, 0.5, 1.04);
      plate(brass, -0.44, -0.28, 0.1, 0.36, 1.04);
      plate(brass, -0.12, 0.05, 0.09, 0.24, 1.04);
      plate(brass, 0.24, 0.43, 0, 0.36, 1.04);
      continue;
    }
    const rim = u => point(u, 1, Math.abs(u) === 1 ? 1.03 : 0);
    const ridge = u => point(u * 0.74, 0.08, 1);
    for (const u of [-1, 1]) {
      quad(trim, point(u, 1, -0.15), point(0.65 * u, 1, -0.15), rim(0.65 * u), rim(u));
      quad(paint, ridge(u), ridge(0.65 * u), rim(0.65 * u), rim(u));
      quad(brass, rim(u), rim(0.65 * u), point(0.65 * u, 1, -0.22), point(u, 1, 0.81));
      quad(trim, point(0.72 * u, 0, -0.2), ridge(u), rim(u), point(0.95 * u, 1, -0.2));
      quad(skin, ridge(0.5 * u), ridge(0.65 * u), rim(0.65 * u), rim(0.5 * u));
    }
    quad(paint, ridge(-0.5), ridge(0.5), rim(0.5), rim(-0.5));
    quad(brass, rim(-0.65), rim(0.65), point(0.65, 1, -0.22), point(-0.65, 1, -0.22));
    quad(brass, ridge(-1), ridge(1), point(0.76, 0, 1.12), point(-0.76, 0, 1.12));
    for (let i = -1; i <= 1; i++) {
      const p = i * 0.24;
      quad(
        trim,
        point(p - 0.06, 0.23, 0.89),
        point(p + 0.06, 0.23, 0.89),
        point(p + 0.06, 0.78, 0.27),
        point(p - 0.06, 0.78, 0.27)
      );
    }
  }
}

// Lightweight 3D models for wings in flight. Bake each heading and roll into
// a small transparent tile on demand, then share it across the whole squadron.
const flightMeshes = new Map();
function airframe(type, side) {
  const id = type + side;
  if (flightMeshes.has(id)) return flightMeshes.get(id);
  const bomber = type === 'bomber',
    ray = type === 'manta',
    fast = !bomber && !ray;
  const { skin, paint, trim: flank, metal, glass: window, glow: lit, brass } = hullFinishes[side];
  const carbon = 0x2a303b,
    edge = 0x141923;
  const parts = [],
    vents = [];
  function panel(color, ...v) {
    for (let i = 1; i < v.length - 1; i++) parts.push([color, v[0], v[i], v[i + 1]]);
  }
  // Each section measures distance along the hull, half span, keel and ridge.
  function hull(offset, sections) {
    let prev;
    for (const [x, w, b, t, c = skin] of sections) {
      const next = [
        [x, offset - w * 0.55, t],
        [x, offset + w * 0.55, t],
        [x, offset + w, b + (t - b) * 0.49],
        [x, offset + w * 0.78, b],
        [x, offset - w * 0.78, b],
        [x, offset - w, b + (t - b) * 0.49],
      ];
      if (prev)
        for (let i = 0; i < 6; i++) {
          const j = (i + 1) % 6;
          panel(i === 3 ? carbon : i === 2 || i === 4 ? metal : c, prev[i], prev[j], next[j], next[i]);
        }
      else panel(edge, ...next);
      prev = next;
    }
    panel(metal, ...prev);
  }
  const span = ray ? 50 : bomber ? 45 : side ? 40 : 37;
  for (const s of [-1, 1]) {
    const wing = (color, ...points) => panel(color, ...points.map(([x, y, z]) => [x, y * s, z]));
    // A folded kite wing with individually swept vanes. The outer hinge turns
    // forward on the survey craft and rises like a crane's wrist on the others.
    const shoulder = [ray ? 33 : bomber ? 26 : 23, 4, 3],
      hinge = [ray ? 19 : side ? 6 : 1, span - 8, side ? 4 : 9],
      tip = [ray ? 17 : side ? -4 : -16, span, side ? 4 : 16],
      wrist = [ray ? -6 : -14, span - 11, 5],
      root = [-11, 7, 6];
    const underside = ([x, y, z]) => [x, y, z - 2.5];
    wing(flank, ...[shoulder, hinge, wrist, root].map(underside));
    wing(flank, ...[hinge, tip, wrist].map(underside));
    wing(paint, shoulder, hinge, wrist, root);
    wing(skin, root, wrist, [-25, span - 18, 1], [-32, 5, 0]);
    wing(metal, shoulder, hinge, [hinge[0], hinge[1], hinge[2] - 3], [shoulder[0], 4, 0]);
    wing(skin, shoulder, hinge, [hinge[0] - 5, hinge[1], hinge[2] + 0.2], [shoulder[0] - 9, 5, 5]);
    wing(brass, [shoulder[0] - 11, 6, 5.5], wrist, [wrist[0] - 3, wrist[1], 5], [shoulder[0] - 15, 7, 5.5]);
    wing(paint, hinge, tip, wrist);
    wing(lit, hinge, tip, underside(tip), underside(hinge));
    for (let j = 0; j < 3; j++) {
      const x = (ray ? -15 : -25) - j * 5,
        y = span - 2 - j * 6,
        z = side ? 4 : 10 - j * 3;
      const end = [x, y, z],
        start = [wrist[0] + 5, wrist[1] - 4 * j, 6];
      wing(j === 1 ? skin : paint, start, end, [x + 3, y - 5, z - 2], [-18, span - 20 - 3 * j, 3]);
      wing(j === 1 ? brass : flank, start, [x - 1, y + 1, z], end);
    }
    if (side) {
      wing(skin, [8, 13, 6], [4, span - 7, 5], [-6, span - 8, 6], [-10, 12, 6]);
      wing(brass, [6, 20, 6.4], [4, span - 10, 6.5], [1, span - 10, 6.5], [3, 20, 6.4]);
      wing(brass, [4, span - 10, 6.5], [-6, span - 10, 6.5], [-6, span - 13, 6.5], [3, span - 13, 6.5]);
    } else if (fast) {
      wing(paint, [32, 3, 3], [16, 20, 7], [20, 7, 3]);
      wing(brass, [29, 6, 4], [16, 20, 7], [16, 17, 6.7]);
    }
    const y = (bomber ? 15 : ray ? 18 : 10) * s;
    for (const k of bomber ? [y, y * 1.72] : [y]) {
      const a = Math.abs(k) > 20 ? -2 : 0,
        w = bomber ? 6.1 : 5.4;
      hull(k, [
        [-40 + a, w * 0.74, -2, 4],
        [-37 + a, w * 0.85, -3, 5, carbon],
        [-35 + a, w, -4, 6, lit],
        [-31 + a, w, -4, 6, carbon],
        [-30 + a, w, -4, 6, metal],
        [-28 + a, w, -4, 6, edge],
        [-23 + a, w, -4, 7, metal],
        [-21 + a, w, -4, 7, edge],
        [-16 + a, w, -4, 8, paint],
        [-8 + a, w, -4, 8, paint],
        [-6 + a, w, -4, 8, flank],
        [2 + a, w, -4, 8, skin],
        [6 + a, w * 0.9, -4, 6, paint],
        [9 + a, w * 0.85, -3, 6, edge],
      ]);
      vents.push([-40 + a, k, 1]);
      for (let i = 0; i < 3; i++)
        panel(
          carbon,
          [-22 + i * 3 + a, k - 2, 8.4],
          [-22 + i * 3 + a, k + 2, 8.4],
          [-20 + i * 3 + a, k + 2, 8.4],
          [-20 + i * 3 + a, k - 2, 8.4]
        );
    }
    const yy = Math.abs(y);
    if (!ray) {
      const fin = [side ? -37 : -46, yy + 9, fast ? 20 : 15];
      wing(skin, [-20, yy, -2], [-33, yy + 12, 5], [-45, yy + 13, 7], [-36, yy, 2]);
      wing(paint, [-12, yy, 6], [-29, yy + 6, fin[2]], fin, [-32, yy, 4]);
      wing(brass, [-28, yy + 5, fin[2] - 2], [-29, yy + 6, fin[2]], fin, [fin[0] + 3, yy + 8, fin[2] - 2]);
    }
  }
  const w = bomber ? 11 : ray ? 10 : 7.4,
    nose = bomber ? 42 : ray ? 38 : side ? 46 : 55;
  hull(0, [
    [-37, 1, 0, 1],
    [-25, w, -5, 6, paint],
    [-19, w, -5, 7, carbon],
    [-16, w, -5, 7, metal],
    [-14, w, -5, 7, carbon],
    [-5, w, -6, 9, skin],
    [2, w * 0.94, -6, 10, paint],
    [6, w * 0.94, -6, 10, flank],
    [15, w * 0.9, -6, 9, skin],
    [25, w * 0.77, -5, 7, skin],
    [nose - 8, w * 0.34, -2, 4, skin],
    [nose - 6, w * 0.26, -2, 3, paint],
    [nose, side ? 2 : 0.3, 0, 2, brass],
  ]);
  hull(0, [
    [2, 0.7, 8, 9],
    [8, w * 0.59, 7, 13, edge],
    [11, w * 0.62, 7, 14, metal],
    [16, w * 0.6, 7, 14, window],
    [19, w * 0.55, 7, 13, lit],
    [25, w * 0.42, 6, 10, window],
    [29, 0.2, 5, 6, edge],
  ]);
  for (const s of [-1, 1])
    panel(paint, [25, s * w * 0.7, 6], [8, s * w * 0.7, 10], [16, s * w * 0.88, 7.5], [nose - 5, s, 3]);
  flightMeshes.set(id, { parts, vents });
  return flightMeshes.get(id);
}

// Keep the smoothing state out of save files and deterministic replays.
const flying = new WeakMap();
function prepareFlight(u, dt) {
  const want = u.heading ?? (u.facing === 1 ? 0.58 : Math.PI - 0.58);
  const f = flying.get(u) || { yaw: want, roll: 0, trail: [] };
  const delta = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw));
  const turn = clamp(delta, -dt * 4.9, dt * 4.9);
  f.yaw += turn;
  f.roll += (clamp((turn / Math.max(dt, 0.001)) * -0.29, -0.63, 0.63) - f.roll) * Math.min(1, dt * 5);
  f.frame = vehicleFrame(u, f.yaw, f.roll);
  f.size = u.width * 1.28;
  flying.set(u, f);
  return f;
}
function drawAircraft(ctx, u, time) {
  const f = flying.get(u),
    color = pulseColors[u.side];
  const { tile, tails } = f.frame,
    y = u.y - heightOf(u, time) - 10,
    w = f.size;
  const high = settings.quality !== 'low';
  if (u.moving && high) {
    const old = f.trail[0];
    if (!old || time - old.t > 0.032) {
      const tips = tails.map(([a, b]) => [u.x + (a / tileSize - 0.5) * w, y + (b / tileSize - 0.5) * w]);
      f.trail.unshift({ tips, t: time });
    }
  }
  while (f.trail.length && time - f.trail.at(-1).t > 0.46) f.trail.pop();
  if (high) {
    for (let j = 0; j < tails.length; j++) {
      const [a, b] = tails[j];
      const tx = u.x + (a / tileSize - 0.5) * w,
        ty = y + (b / tileSize - 0.5) * w;
      let x = tx,
        z = ty;
      for (const point of f.trail) {
        const [nx, ny] = point.tips[j],
          heat = 1 - (time - point.t) / 0.46;
        ctx.globalAlpha = heat * 0.68;
        line(ctx, x, z, nx, ny, color, 2 + heat * 2);
        if (heat > 0.6) line(ctx, x, z, nx, ny, '#fffdea', 1.7);
        x = nx;
        z = ny;
      }
      ctx.globalAlpha = 1;
      light(ctx, tx, ty, u.moving ? 15 : 7, color, u.moving ? 0.92 : 0.55);
    }
  }
  ctx.translate(u.x, y);
  ctx.drawImage(scaled(tile, w * 1.6), -w / 2, -w / 2, w, w);
  if (u.moving && high) {
    for (const [a, b] of tails) {
      const x = (a / tileSize - 0.5) * w,
        ty = (b / tileSize - 0.5) * w;
      light(ctx, x, ty, 7 + Math.sin(time * 35 + u.id) * 1.7, color, 0.85);
    }
  }
}
