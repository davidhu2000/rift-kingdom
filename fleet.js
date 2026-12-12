'use strict';

// Extrude small armored sections in the same coordinate space used by the aircraft.
const fleetMeshes = new Map(),
  afloat = new WeakMap();
function fleetModel(type, side) {
  const key = type + side;
  if (fleetMeshes.has(key)) return fleetMeshes.get(key);
  const { parts, deck, pod } = modelParts(),
    heavy = type === 'cruiser',
    sub = type === 'sub';
  const { skin, paint, trim, glow, metal, brass, glass } = hullFinishes[side];
  const dark = 0x1e2735,
    keelWidth = heavy ? 18 : 14;
  // Long, split Shanhe bows. A broader chine and squared stern for Meridian.
  const w = sub ? 12 : side ? keelWidth + 2 : keelWidth;
  const keel = [
    [-44, -w * (side ? 0.92 : 0.67)],
    [-26, -w],
    [17, -w],
    [side ? 44 : 36, -w * 0.56],
    [54, 0],
    [side ? 44 : 36, w * 0.56],
    [17, w],
    [-26, w],
    [-44, w * (side ? 0.92 : 0.67)],
  ];
  if (sub) {
    const outline = [
      [-47, -3],
      [-35, -9],
      [-17, -w],
      [31, -w],
      [45, -7],
      [51, 0],
      [45, 7],
      [31, w],
      [-17, w],
      [-35, 9],
      [-47, 3],
    ];
    deck(-3, 4, trim, outline, dark);
    deck(4, 9, metal, outline, trim, 0.75);
    pod(6, 0, 67, 13, 8, 4, trim, paint);
    for (const s of [-1, 1]) {
      deck(
        1,
        3,
        dark,
        [
          [-34, 5 * s],
          [-39, s * 26],
          [-51, s * 24],
          [-44, s * 3],
        ],
        paint
      );
      deck(
        2,
        4,
        metal,
        [
          [31, 6 * s],
          [side ? 20 : 6, 25 * s],
          [side ? 8 : -2, 22 * s],
          [12, 5 * s],
        ],
        skin
      );
      pod(30, 6 * s, 15, 2, 9, 2, glow);
      deck(
        10,
        16,
        trim,
        [
          [39, s * 4],
          [32, s * 8],
          [20, s * 10],
          [31, s * 5],
        ],
        brass,
        0.52
      );
      deck(
        4,
        10,
        trim,
        [
          [-27, 6 * s],
          [-42, 15 * s],
          [-48, 21 * s],
          [-44, 12 * s],
        ],
        brass,
        0.74
      );
    }
    pod(-9, 0, 20, 9, 11, 8, metal, skin, 0.74);
    pod(-9, 0, 15, 6, 19, 2, brass, trim);
    pod(-4, 0, 3, 2, 21, 6, metal, glow);
    for (let i = 0; i < 5; i++) {
      const x = -27 + 11 * i;
      deck(
        11,
        15,
        trim,
        [
          [x - 8, 0],
          [x, -7],
          [x + 5, 0],
          [x, 7],
        ],
        i === 0 ? brass : paint,
        0.84
      );
    }
  } else {
    deck(-3, 3, dark, keel, metal, 1.025);
    deck(3, 7, paint, keel, trim, 1);
    deck(7, 9, brass, keel, skin, 0.96);
    const inset = keel.map(([x, y]) => [x * 0.9, y * 0.74]);
    deck(9, 9.6, trim, inset, 0x414954, 1);
    for (const s of [-1, 1]) {
      const y = (w + 1) * s;
      if (!side || heavy) {
        const spar = [
          [-43, y],
          [-24, y + 6 * s],
          [17, y + 3 * s],
          [40, y - 4 * s],
          [7, y - 6 * s],
          [-30, y - 5 * s],
        ];
        deck(1, 6, trim, spar, paint);
        pod(-28, y, 26, 6, 7, 3, metal, skin);
        pod(-35, y, 8, 5, 10, 1, trim);
        pod(14, y, 20, 6, 7, 2, skin, paint);
      }
      for (let i = 0; i < 4; i++) {
        const x = -26 + i * 12;
        deck(
          8,
          14,
          trim,
          [
            [x - 8, y + 3 * s],
            [x + 3, y + 2 * s],
            [x + 8, y - 6 * s],
            [x - 4, y - 5 * s],
          ],
          i === 0 ? brass : paint,
          0.83
        );
      }
      deck(
        6,
        21,
        trim,
        [
          [-46, y],
          [-35, y + 3 * s],
          [-29, y - 5 * s],
          [-42, y - 4 * s],
        ],
        paint,
        0.64
      );
      pod(-40, y, 9, 3, 20, 2, brass, brass);
      pod(-41, 8 * s, 7, 6, 6, 5, trim);
      pod(-42, 8 * s, 3, 4, 11, 1, glow);
      for (let i = 0; i < 3; i++) pod(-30 + i * 5, 8 * s, 3.5, 6, 10, 1.6, metal, trim);
      pod(15, 9 * s, 6, 4, 9, 2, paint, brass);
      pod(0, 12 * s, 17, 3, 9, 3, dark, glass);
      // Twin raised eyebrows and a lit eye on each side of the prow.
      deck(
        6,
        14,
        trim,
        [
          [21, 11 * s],
          [36, 12 * s],
          [49, 5 * s],
          [33, 7 * s],
        ],
        skin
      );
      pod(35, s * 11, 6, 3, 12, 3, brass, glow);
      deck(
        14,
        21,
        paint,
        [
          [44, 6 * s],
          [39, 9 * s],
          [25, 14 * s],
          [33, 9 * s],
        ],
        brass,
        0.78
      );
    }
    pod(-4, 0, 39, 22, 9, 5, metal, paint);
    pod(-5, 0, 31, 19, 14, 4, skin, trim);
    pod(-2, 0, 22, 18, 18, 4, glass, skin);
    pod(-2, 0, 23, 19, 22, 3, glow, dark, 0.92);
    solarRoof(parts, side, -2, 25, 32, heavy ? 35 : 30, 6);
    if (heavy) {
      pod(-5, 0, 17, 15, 30, 5, skin, brass);
      pod(-5, 0, 16, 14, 35, 4, glass, trim);
      solarRoof(parts, side, -5, 39, 24, 25, 5);
      pod(-5, 0, 3, 4, 44, 7, brass, glow);
      for (const s of [-1, 1]) {
        pod(-17, 6 * s, 7, 7, 15, 10, metal, skin);
        pod(-17, 6 * s, 5, 5, 25, 2, paint, dark);
      }
    } else pod(-5, 0, 3, 4, 30, 7, brass, glow);
    for (const x of heavy ? [26, -34] : [27]) {
      const direction = x > 0 ? 1 : -1;
      pod(x, 0, 16, 15, 9.7, 4, trim, metal);
      pod(x, 0, 14, 12, 13.7, 5, skin, paint);
      pod(x - direction * 3, 0, 4, 9, 18.7, 1, trim, skin);
      for (const s of heavy ? [-1, 1] : [0]) {
        pod(x + direction * 10, s * 3, 14, 3.3, 15.5, 3.3, metal, skin);
        pod(x + direction * 16, s * 3, 4, 4, 15.2, 4, trim, glow);
      }
    }
    pod(46, 0, 10, 7, 8, 6, paint, brass);
  }
  const model = { parts };
  fleetMeshes.set(key, model);
  return model;
}

function prepareShip(u, dt, t) {
  const want = u.heading ?? (u.facing === 1 ? 0.61 : Math.PI - 0.61);
  const f = afloat.get(u) || { yaw: want, trail: [] };
  const delta = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw));
  f.yaw += clamp(delta, -dt * 3.2, dt * 3.2);
  f.frame = vehicleFrame(u, f.yaw);
  f.size = u.width * 1.25;
  const last = f.trail[0];
  if (u.moving && (!last || (t - last.time > 0.075 && !near(u, last, 2))) && settings.quality !== 'low') {
    f.trail.unshift({ x: u.x, y: u.y, time: t, yaw: f.yaw });
  }
  while (f.trail.length && t - f.trail.at(-1).time > 1.35) f.trail.pop();
  afloat.set(u, f);
}
function drawWake(ctx, u, t, scale) {
  const f = afloat.get(u),
    w = u.width,
    sub = u.type === 'sub';
  ctx.save();
  ctx.globalAlpha = sub ? 0.21 : 0.58;
  ctx.drawImage(f.frame.shadow, u.x - f.size / 2 + 4, u.y - f.size / 2 + 7, f.size, f.size);
  ctx.restore();
  if (settings.quality === 'low' || scale < 0.35) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const c = Math.cos(f.yaw),
    s = Math.sin(f.yaw);
  for (const sign of [-1, 1]) {
    const x = u.x + c * w * 0.105 - sign * s * w * 0.178,
      y = u.y + 0.7 * (s * w * 0.105 + sign * c * w * 0.178);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.7);
    ctx.rotate(f.yaw);
    stamp(ctx, 'foam', 0, 0, w * 0.93, w * 0.15, sub ? 0.12 : u.moving ? 0.72 : 0.31 + 0.07 * Math.cos(t * 3));
    ctx.restore();
  }
  let last;
  for (const p of f.trail) {
    const age = (t - p.time) / 1.35,
      d = w * (0.16 + (1 - Math.exp((-dist(u, p) * 1.36) / w)) * 0.49),
      a = Math.cos(p.yaw),
      b = Math.sin(p.yaw);
    const midX = p.x - w * a * 0.32,
      midY = p.y - w * b * 0.22;
    if (last) {
      const k = (1 - age) * (sub ? 0.32 : 0.73);
      for (const sign of [-1, 1]) {
        const x = midX - sign * b * d,
          y = midY + sign * a * d * 0.71;
        ctx.globalAlpha = k;
        line(ctx, last.x - sign * last.dy, last.y + sign * last.dx, x, y, '#9bdefb', 1.3 + 2.6 * (1 - age));
        ctx.globalAlpha = 1;
        stamp(ctx, 'foam', x, y, 15 + age * 17, 7 + age * 11, k * 0.54);
      }
      stamp(ctx, 'foam', midX, midY, w * (0.33 + age * 0.4), w * (0.28 + age * 0.08), k * 0.62);
    }
    last = { x: midX, y: midY, dx: a * d * 0.71, dy: b * d };
  }
  ctx.restore();
}
function drawShip(ctx, u, bob, g, scale) {
  const f = afloat.get(u),
    w = f.size;
  if (u.type === 'sub' && u.reveal <= g.time) ctx.globalAlpha = g.allied(seat, u.team) ? 0.61 : 0.79;
  ctx.translate(u.x, u.y + bob);
  ctx.drawImage(scaled(f.frame.tile, w * scale), -w / 2, -w / 2, w, w);
  if (g.time - u.hitAt < 0.115) light(ctx, 0, -w * 0.12, w * 0.43, '#ffd27f', 0.57);
}

// Overlap two scrolling trains of ripples, then clip the reflections to water.
// All work happens below screen resolution. Tiny glints are drawn at display scale.
let rippleStamp;
function ripples() {
  if (rippleStamp) return rippleStamp;
  const w = 384,
    h = 256;
  const tile = surface(w, h),
    c = tile.getContext('2d'),
    data = c.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = (x * Math.PI * 2) / w,
        b = (y * Math.PI * 2) / h;
      const u = a + 0.087 * Math.sin(3 * b + a) + 0.045 * Math.sin(12 * b);
      const v = b + 0.037 * Math.sin(7 * a + 3 * b) + 0.018 * Math.cos(20 * a + 4 * b);
      const swell =
        Math.sin(13 * v + 3 * u) +
        0.73 * Math.sin(21 * b - 6 * u) +
        0.37 * Math.cos(39 * v + 12 * u) +
        0.24 * Math.sin(73 * v + 22 * a);
      const white = Math.max(0, swell - 1.05),
        i = 4 * (y * w + x);
      data.data[i] = 105 + white * 55;
      data.data[i + 1] = 208 + white * 31;
      data.data[i + 2] = 248;
      data.data[i + 3] = Math.max(0, swell + 0.68) * 14 + white * white * 35;
    }
  c.putImageData(data, 0, 0);
  rippleStamp = tile;
  return tile;
}
class WaterSurface {
  constructor(g) {
    this.canvas = surface(WIDTH / 3, Math.ceil(HEIGHT / 3));
    this.mask = surface(COLS, ROWS);
    const cut = this.mask.getContext('2d');
    this.reflection = this.canvas.getContext('2d').createPattern(ripples(), 'repeat');
    const cells = g.nav.terrain;
    this.sparks = [];
    let x1 = COLS,
      x2 = 0,
      y1 = ROWS,
      y2 = 0;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i] !== 2) continue;
      const x = i % COLS,
        y = Math.floor(i / COLS);
      x1 = Math.min(x1, x);
      x2 = Math.max(x2, x + 1);
      y1 = Math.min(y1, y);
      y2 = Math.max(y2, y + 1);
      const inside = [i - 1, i + 1, i - COLS, i + COLS].every(j => cells[j] === 2);
      cut.fillStyle = inside ? '#fff' : '#ffffff45';
      cut.fillRect(i % COLS, Math.floor(i / COLS), 1, 1);
      if (inside && Math.sin(i * 327.92) > 0.72) this.sparks.push(centerOf(i));
    }
    this.rect = { x: x1 * CELL, y: y1 * CELL, w: (x2 - x1) * CELL, h: (y2 - y1) * CELL };
    this.next = 0;
  }
  draw(ctx, t, view) {
    if (settings.quality === 'low' || !settings.motion) return;
    const { x, y, w, h } = this.rect;
    if (
      x > view.left + view.w / view.scale ||
      x + w < view.left ||
      y > view.top + view.h / view.scale ||
      y + h < view.top
    )
      return;
    if (t >= this.next) {
      const { width: w, height: h } = this.canvas,
        c = this.canvas.getContext('2d');
      this.next = t + 0.05;
      c.clearRect(0, 0, w, h);
      c.save();
      c.fillStyle = this.reflection;
      for (const [x, y, k] of [
        [5.3, -4, 0.77],
        [-3, 5.1, 0.64],
      ]) {
        c.save();
        c.globalAlpha = k;
        const dx = (t * x) % 384,
          dy = (t * y) % 256;
        c.translate(dx, dy);
        c.fillRect(-dx, -dy, w, h);
        c.restore();
      }
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(this.mask, 0, 0, w, h);
      c.restore();
    }
    ctx.save();
    ctx.globalAlpha = 0.54;
    const sx = this.canvas.width / WIDTH,
      sy = this.canvas.height / HEIGHT;
    ctx.drawImage(this.canvas, x * sx, y * sy, w * sx, h * sy, x, y, w, h);
    if (view.scale > 0.34)
      for (const p of this.sparks) {
        if (!view.onScreen(p, 40)) continue;
        const a = t * 2.15 + Math.sin(p.x * 0.731 + p.y * 23) * 319;
        const shine = Math.max(0, Math.sin(a) * Math.cos(a * 0.81 + p.x * 0.24) - 0.52) * 1.9;
        if (shine < 0.05) continue;
        const x = p.x + Math.cos(p.y + 23 * p.x) * 24 + Math.cos(a) * 4,
          y = p.y + Math.sin(p.x * 14 + p.y) * 6;
        ctx.globalAlpha = shine * 0.63;
        line(ctx, x - 4 * shine, y + 0.5, x + 8 * shine, y - 0.5, '#e3f6ff', 1.12);
        if (shine > 0.61) light(ctx, x, y, 8 * shine, '#a6eeff', 0.47);
      }
    ctx.restore();
  }
}
