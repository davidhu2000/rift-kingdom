'use strict';

// Lightweight 3D models for wings in flight. Bake each heading and roll into
// a small transparent tile on demand, then share it across the whole squadron.
const flightMeshes = new Map();
function airframe(type, side) {
  const id = type + side;
  if (flightMeshes.has(id)) return flightMeshes.get(id);
  const bomber = type === 'bomber',
    ray = type === 'manta',
    fast = !bomber && !ray;
  const skin = side ? 0x615c5b : 0xe0dfd4,
    paint = side ? 0xcf2718 : 0x1c54b6;
  const flank = side ? 0x8e1d13 : 0x153777,
    metal = 0x798490,
    carbon = 0x313745,
    edge = 0x171e2a;
  const window = side ? 0xff6815 : 0x0583ac,
    lit = side ? 0xffaf45 : 0x54ebff;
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
  const span = ray ? 53 : bomber ? 49 : side ? 42 : 38;
  for (const s of [-1, 1]) {
    // Swept planform with an armored leading edge, flaps and luminous tips.
    const wing = (color, ...points) => panel(color, ...points.map(([x, y, z]) => [x, y * s, z]));
    const a = [ray ? 34 : bomber ? 29 : side ? 14 : 22, 3, 3],
      b = [ray ? 0 : bomber ? -15 : side ? -9 : -21, span, 0];
    const c = [ray ? -25 : bomber ? -25 : -27, span - 2, 0],
      d = [-34, 4, 0];
    const root = [-7, 8, 5],
      tip = [b[0] - 1, span - 6, 2.5];
    wing(carbon, a, b, c, d);
    wing(metal, a, b, [b[0], span, -2], [a[0], 3, 0]);
    wing(paint, a, b, tip, root);
    wing(skin, root, tip, c, d);
    wing(flank, tip, b, c);
    wing(skin, [a[0] - 5, 6, 4.1], [b[0] + 4, span - 7, 2.1], [b[0] + 2, span - 6, 2.5], [-1, 11, 5]);
    wing(paint, [-9, 12, 5.2], tip, [c[0], span - 6, 1], [-26, 15, 3]);
    wing(flank, [-20, 18, 3.72], [c[0] + 2, span - 7, 2], [c[0], span - 6, 1], [-26, 15, 3.2]);
    wing(lit, [b[0] + 2.5, span - 3, 2.2], [b[0], span + 1, 1.4], [c[0], span - 2, 1.5], [c[0] + 3, span - 5, 1.7]);
    wing(0xffad2e, [-9, 16, 5.6], [-16, 25, 5.1], [-18, 25, 5.1], [-11, 16, 5.6]);
    if (side && !ray) {
      wing(metal, [1, 22, 2.7], [-10, span, 2], [-12, span - 4, 2.6], [-4, 20, 4]);
      wing(paint, [-11, span - 2, 2], [-19, span - 1, 1.5], [-28, span + 3, 5], [-12, span + 2, 4]);
    }
    for (let j = 0; j < 4; j++) {
      const k = 17 + j * 2.4;
      wing(flank, [-16, k, 4.34], [-16, k + 1, 4.34], [-23, k + 1, 3.5], [-23, k, 3.5]);
    }
    if (ray) {
      wing(paint, [6, 38, 3], [15, 49, 7], [-24, 52, 2], [-32, 42, 4]);
      wing(lit, [12, 48, 7], [15, 49, 7], [-24, 52, 2], [-19, 50, 3]);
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
      wing(skin, [-26, yy, -2], [-30, yy + 13, 4], [-42, yy + 17, 4], [-36, yy, 2]);
      const fin = [-38, yy + 7, fast ? 19 : 15];
      wing(side ? paint : 0x164792, [-12, yy, 6], [-31, yy + 6, fin[2]], fin, [-32, yy, 4]);
      wing(metal, [-31, yy + 6, fin[2]], [-31, yy + 6.9, fin[2] - 1], [-12, yy + 1, 6], [-12, yy, 6]);
      wing(0xffb838, [-30, yy + 5.6, fin[2] - 1], [-31, yy + 6, fin[2]], fin, [-37, yy + 6, fin[2] - 1.7]);
    }
  }
  const w = bomber ? 11 : ray ? 10 : 7.4,
    nose = bomber ? 42 : ray ? 36 : 53;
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
    [nose, 0.3, 0, 1, skin],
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
