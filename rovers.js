'use strict';

// Hulls follow the route. A separate upper assembly can track a contact as the
// vehicle turns. Both use the same orthographic projection as the air wing.
const roverMeshes = new Map(),
  onRoad = new WeakMap();
function roverModel(type, side, part) {
  const key = type + part + side;
  if (roverMeshes.has(key)) return roverMeshes.get(key);
  const { parts, pod, deck, turn } = modelParts();
  const white = side ? 0xaaa096 : 0xebe4cf,
    skin = side ? 0x6d6663 : 0xb5b3af;
  const paint = side ? 0xe8311a : 0x19479f,
    trim = side ? 0x8f1b12 : 0x0c2b72;
  const metal = 0x708092,
    dark = 0x363c47,
    rim = 0x999590,
    rubber = 0x201f26;
  const glow = side ? 0xffaf45 : 0x54ebff,
    glass = side ? 0xcf390e : 0x197cba;
  const gold = 0xffbc39,
    amber = 0xb6651a;
  const ore = type === 'harvester',
    truck = ore || type === 'builder' || type === 'rig',
    long = type === 'siege';
  const flare = [];
  const disc = (x, y, z, r, h, b, c = b) =>
    turn(
      x,
      y,
      z,
      'z',
      [
        [0, 0],
        [0, r, b],
        [h, r * 0.97, b],
        [h, 0, c],
      ],
      12
    );
  function wheel(x, y, z, size, w, s) {
    const sections = [
      [0, 0],
      [0, size * 0.84, dark],
      [2, size, rubber],
      [w - 2, size, rubber],
      [w, size * 0.84, dark],
      [w, size * 0.68, rubber],
      [w + 0.4, size * 0.66, metal],
      [w + 0.8, size * 0.5, rim],
      [w + 0.9, size * 0.4, dark],
      [w + 1.2, size * 0.35, rubber],
      [w + 1.7, size * 0.23, rim],
      [w + 1.8, 0, metal],
    ];
    turn(
      x,
      y,
      z,
      'y',
      sections.map(([at, r, c]) => [at * s, r, c]),
      14
    );
  }
  function projector(x, y, z, size) {
    const sections = [
      [-27, 0],
      [-27, 7, dark],
      [-24, 10, trim],
      [-19, 11, paint],
      [-13, 11, paint],
      [-10, 11.3, white],
      [-8, 11, white],
      [-6, 11, dark],
      [-4, 10, metal],
      [2, 10, skin],
      [6, 10.4, white],
      [7, 10.5, metal],
      [9, 10, dark],
      [9, 8, dark],
      [13, 8, metal],
      [15, 7.8, rubber],
      [17, 8, rim],
      [20, 8, metal],
      [22, 9, rubber],
      [26, 9, skin],
      [27, 8, metal],
      [27, 6.5, dark],
      [27.8, 5.7, glass],
      [28, 4.5, glow],
      [28.5, 2.4, 0xf4ffff],
      [28.5, 0, 0xffffff],
    ];
    turn(
      x,
      y,
      z,
      'x',
      sections.map(([a, r, c]) => [a * size, r * size, c]),
      14
    );
    for (const side of [-1, 1])
      pod(x - 15 * size, y + size * 10 * side, 6 * size, 2 * size, z - 3 * size, 5 * size, amber, gold);
    flare.push([x + 29 * size, y, z]);
  }
  if (part === 'upper') {
    disc(0, 0, 23, 16, 3.6, dark, metal);
    disc(0, 0, 26.6, 13, 3, metal, trim);
    pod(-2, 0, 28, 26, 29.2, 6, paint, skin, 0.82);
    if (long) {
      pod(-11, 0, 19, 19, 33, 8, trim, paint);
      for (const s of [-1, 1]) {
        pod(-6, s * 12, 31, 12, 28, 9, white, paint);
        pod(-13, s * 12, 12, 10, 37, 3, dark, metal);
        for (let i = 0; i < 3; i++) pod(-16 + 3 * i, s * 12, 1.8, 7, 40, 1, dark);
      }
      projector(15, 0, 42, 1.04);
    } else if (!side) {
      projector(6, 0, 36, 1.05);
      pod(-13, 0, 16, 11, 44, 2.6, trim, paint);
      pod(-13, 0, 3, 11, 46.6, 0.6, gold);
    } else {
      pod(-8, 0, 25, 29, 32, 8, trim, paint);
      for (const s of [-1, 1]) projector(8, s * 8, 37, 0.88);
      pod(-15, 0, 13, 8, 40, 5, dark, skin);
      pod(-11, 0, 6, 4, 45, 1.3, amber, glow);
    }
  } else if (type === 'vanguard' || long) {
    const span = long ? 26 : 24,
      len = long ? 82 : 72;
    pod(-1, 0, len - 4, 46, 3, 14, rubber, dark);
    pod(1, 0, len, 42, 15, 7, skin, white, 0.88);
    pod(0, 0, len - 7, 32, 20, 5.2, trim, paint, 0.78);
    pod(len * 0.49, 0, 7, 19, 7, 8, rubber, skin);
    pod(len * 0.498, 0, 6, 16, 12, 6, skin, rim);
    for (let i = -3; i <= 3; i++) pod(len * 0.539, i * 2.1, 1.1, 1.3, 9, 5, metal);
    pod(len * 0.467, 0, 6, 17, 17, 3.7, trim, skin);
    pod(len * 0.34, 0, 16, 18, 20.5, 3.5, paint, trim, 0.87);
    pod(len * 0.4, 0, 4, 14, 24, 1, skin, paint);
    for (const s of [-1, 1]) {
      const y = span * s;
      pod(-1, y, len, 15, 1, 16, rubber, dark, 0.98);
      for (let i = 0; i < 6; i++) pod(len * 0.48, y, 3, 13, 1 + i * 2.6, 1, metal, dark, 0.96);
      for (let j = 0; j < 4; j++) wheel((j - 1.5) * len * 0.24, y + s * 3, 9, len * 0.116, 6, s);
      for (let j = 0; j < 14; j++) {
        const a = ((j - 6.5) * len) / 14;
        pod(a, y, 3, 15.9, 15, 3, dark, rim, 0.95);
      }
      pod(-1, y, len - 4, 16, 17, 4.5, metal, white);
      pod(-0.7, y, len * 0.78, 13, 21, 2, trim, paint, 0.96);
      for (let j = 0; j < 3; j++) {
        pod(-14 + 14 * j, y, 1.25, 14, 22.8, 0.65, trim);
        pod(-14 + 14 * j, y + s * 5, 1.3, 1.4, 23.4, 0.9, rim);
      }
      pod(-len * 0.31, y, len * 0.18, 11, 23, 1.5, metal, trim);
      for (let j = 0; j < 3; j++) {
        pod(-len * 0.35 + j * 3, y, 1.4, 8, 24.4, 1, rubber);
        pod(len * 0.2 + j * 3, y, 1.6, 7, 23, 0.8, amber, gold);
      }
      pod(len * 0.44, y, 6, 11, 17, 4, skin, white);
      pod(len * 0.475, 13 * s, 5, 8, 9, 6, dark, metal);
      pod(len * 0.5, 13 * s, 3, 5, 11, 3, glow);
      pod(-len * 0.49, y, 3, 10, 8, 4, dark, 0xff3f19);
    }
    for (let i = 0; i < 5; i++) pod(-len * 0.37 + 2.7 * i, 0, 1.4, 22, 24.8, 1.1, rubber, dark);
    disc(0, 0, 24, 17, 1.4, dark);
    pod(25, 0, 6, 9, 24.8, 0.6, side ? skin : white);
  } else if (truck) {
    // A six-wheel frame supports the mine truck, mobile base and repair rig.
    const amberCoat = ore ? gold : paint;
    pod(-1, 0, 83, 43, 7, 12, rubber, dark);
    pod(1, 0, 80, 47, 16, 6, metal, skin);
    for (const s of [-1, 1]) {
      for (const x of [-30, -6, 26]) {
        wheel(x, s * 16, 11, 11, 11, s);
        pod(x, s * 22, 23, 12, 20, 3, dark, skin, 0.89);
        pod(x - 3, s * 25, 12, 6, 23, 2, amber, amberCoat);
      }
      pod(36, s * 16, 13, 11, 11, 9, metal, skin);
      pod(43, 16 * s, 2, 8, 13, 4, glow);
      pod(13, 22 * s, 10, 4, 17, 16, dark, skin);
      for (let j = 0; j < 4; j++) pod(13, 24 * s, 8, 2, 21 + 3 * j, 1.6, rim);
    }
    pod(27, 0, 29, 39, 18, 13, trim, paint, 0.94);
    pod(27, 0, 28, 37, 29, 11, glass, metal, 0.82);
    pod(27, 0, 28, 35, 38, 5, trim, paint, 0.83);
    pod(23, 0, 12, 19, 43, 1.4, skin, metal, 0.8);
    for (let i = 0; i < 4; i++) pod(20 + i * 2, 0, 1, 14, 44.4, 1, dark);
    pod(41, 0, 5, 25, 17, 9, dark, paint);
    pod(42, 0, 4, 18, 15, 4, rubber, metal);
    for (const s of [-1, 1]) {
      pod(38, s * 13, 4, 4, 24, 13, white, skin);
      pod(26, s * 16, 6, 4, 38, 3, skin, white);
      pod(13, s * 17, 4, 4, 24, 17, metal, dark);
      pod(13, s * 17, 5, 5, 37, 3, amber, glow);
    }
    if (ore) {
      pod(-16, 0, 55, 39, 19, 6, amber, 0x573c24);
      for (const s of [-1, 1]) {
        pod(-16, 20 * s, 55, 5, 23, 12, amber, gold, 1.1);
        pod(-16, 20 * s, 58, 6, 35, 2, 0xffda64, gold);
        for (let i = 0; i < 5; i++) pod(-39 + i * 11, s * 23, 3, 2, 23, 12, gold);
      }
      for (const x of [-41, 10]) pod(x, 0, 5, 39, 23, 12, amber, gold, 0.98);
      const cargo = part === 'loaded' ? 16 : part === 'loading' ? 7 : 0;
      for (let i = 0; i < cargo; i++) {
        const x = -32 + (i % 4) * 10 + (i % 3),
          y = -12 + Math.floor(i / 4) * 8;
        const h = 11 + ((i * 17) % 13);
        turn(
          x,
          y,
          25,
          'z',
          [
            [0, 0],
            [0, 7, amber],
            [h * 0.77, 5, i % 2 ? 0xffcf24 : 0xffad05],
            [h, 0, 0xffef91],
          ],
          5
        );
      }
    } else {
      pod(-16, 0, 52, 40, 20, 15, white, paint);
      for (const s of [-1, 1]) {
        pod(-17, s * 18, 49, 11, 25, 13, trim, white);
        for (let j = 0; j < 5; j++) pod(-35 + 9 * j, 18 * s, 5, 8, 38, 2, metal, paint);
      }
      disc(-19, 0, 35, 15, 4, dark, skin);
      disc(-19, 0, 39, 12, 4, trim, paint);
      if (type === 'rig') {
        pod(-19, 0, 18, 5, 43, 1, 0x92ff87);
        pod(-19, 0, 5, 19, 43, 1, 0x92ff87);
        for (const s of [-1, 1]) disc(-27, s * 19, 37, 3, 5, glass, glow);
      } else {
        pod(-20, 0, 19, 16, 42, 6, amber, gold);
        pod(-12, 0, 46, 7, 48, 6, amber, gold);
        for (let i = 0; i < 7; i++) pod(-29 + i * 5, 0, 2, 7, 54, 1.4, dark);
      }
    }
  } else {
    const ferry = type === 'carrier',
      prism = type === 'prism';
    const span = ferry ? 29 : prism ? 28 : 20;
    deck(
      3,
      13,
      dark,
      [
        [-39, -span + 6],
        [21, -span + 6],
        [42, -8],
        [42, 8],
        [21, span - 6],
        [-39, span - 6],
      ],
      trim
    );
    for (const s of [-1, 1]) {
      const outline = [
        [-44, span * s],
        [-34, (span + 7) * s],
        [16, (span + 6) * s],
        [43, span * s],
        [47, (span - 4) * s],
        [12, (span - 9) * s],
        [-30, (span - 9) * s],
      ];
      deck(1, 7, rubber, outline, trim);
      deck(6, 9, glow, outline, metal);
      deck(9, 15, skin, outline, white, 0.83);
      deck(
        15,
        18,
        trim,
        outline.map(([x, y]) => [x * 0.83, y * 0.98]),
        paint,
        0.77
      );
      pod(-10, span * s, 20, 5, 18, 1.7, skin, white);
      for (let i = 0; i < 3; i++) pod(-24 - 2.7 * i, span * s, 1.7, 5, 18, 1.4, dark);
      pod(22, (span - 2) * s, 6, 5, 17, 1.2, amber, gold);
      turn(
        -37,
        span * s,
        10,
        'x',
        [
          [-6, 0],
          [-6, 3.5, glow],
          [-6, 5, metal],
          [-1, 5.5, trim],
          [0, 0, dark],
        ],
        12
      );
      flare.push([-43, span * s, 10]);
      if (!ferry && !side)
        deck(
          14,
          25,
          paint,
          [
            [-30, span * s],
            [-17, span * s],
            [-34, (span + 5) * s],
          ],
          white,
          0.28
        );
    }
    if (ferry) {
      pod(0, 0, 66, 41, 10, 5, skin, dark);
      for (let i = 0; i < 7; i++) pod(-27 + i * 6, 0, 4.9, 35, 15, 1.1, metal, rim);
      for (const s of [-1, 1]) {
        pod(-2, 18 * s, 58, 4, 15, 6, white, paint);
        for (let i = 0; i < 5; i++) pod(-25 + i * 11, 18 * s, 3, 4, 21, 1, gold);
      }
      pod(25, 0, 17, 33, 11, 14, trim, paint);
      pod(25, 0, 15, 27, 25, 5, glass, glow, 0.79);
      pod(22, 0, 14, 28, 30, 3, white, skin);
      pod(19, -8, 3, 3, 32, 9, dark, gold);
    } else {
      deck(
        11,
        18,
        skin,
        [
          [-33, -9],
          [-6, -14],
          [17, -10],
          [44, 0],
          [17, 10],
          [-6, 14],
          [-33, 9],
        ],
        paint
      );
      pod(13, 0, 35, 17, 17, 4, trim, white, 0.72);
      pod(-1, 0, 31, 15, 19, 8, glass, glow, 0.55);
      pod(-12, 0, 19, 16, 21, 7, skin, paint, 0.74);
      pod(-21, 0, 7, 9, 18, 4, white, amber);
      if (prism) {
        disc(-18, 0, 22, 11, 5, dark, white);
        turn(
          -18,
          0,
          26,
          'z',
          [
            [0, 0],
            [0, 5, glass],
            [10, 9, 0x4ac0d9],
            [23, 0, glow],
          ],
          6
        );
        for (const y of [-10, 10]) pod(-18, y, 6, 5, 23, 14, metal, white, 0.54);
      }
      if (side) {
        for (const s of [-1, 1]) {
          wheel(-25, s * 17, 8, 8, 10, s);
          wheel(25, s * 13, 8, 8, 11, s);
          pod(-26, 20 * s, 15, 13, 16, 4, trim, paint);
        }
      }
    }
  }
  const model = { parts, vents: flare };
  roverMeshes.set(key, model);
  return model;
}

const rotatingCab = u => u.type === 'vanguard' || u.type === 'siege';
const modeledRover = u =>
  settings.quality === 'high' &&
  (rotatingCab(u) || ['harvester', 'builder', 'rig', 'carrier', 'prism', 'skimmer'].includes(u.type));
function followHeading(a, b, limit) {
  const delta = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + clamp(delta, -limit, limit);
}
function prepareRover(u, dt, g) {
  const target = u.heading ?? (u.facing === 1 ? 0.78 : Math.PI - 0.78);
  const f = onRoad.get(u) || { yaw: target, look: target };
  const goal = !rotatingCab(u) && !u.moving && g.get(u.target);
  f.yaw = followHeading(f.yaw, goal ? Math.atan2(goal.y - u.y, goal.x - u.x) : target, dt * 5.2);
  const load = u.type === 'harvester' ? (u.scripted || u.cargo >= 170 ? 'loaded' : u.cargo ? 'loading' : '') : '';
  f.base = vehicleFrame(u, f.yaw, 0, load);
  if (rotatingCab(u)) {
    const v = g.get(u.target);
    const aim = v ? Math.atan2(v.y - u.y, v.x - u.x) : f.yaw;
    f.look = followHeading(f.look, aim, dt * 9.5);
    f.upper = vehicleFrame(u, f.look, 0, 'upper');
  }
  onRoad.set(u, f);
}
function drawRover(ctx, u, t, g, scale, bob) {
  const f = onRoad.get(u),
    w = u.width * 1.31;
  const layer = frame => ctx.drawImage(scaled(frame.tile, w * scale), -w / 2, -w / 2, w, w);
  ctx.translate(u.x, u.y + bob);
  if (u.veiled > g.time && u.reveal <= g.time) ctx.globalAlpha = g.allied(seat, u.team) ? 0.61 : 0.84;
  if (u.domain === 'hover' && u.moving) {
    for (const [px, py] of f.base.tails)
      light(
        ctx,
        (px / tileSize - 0.5) * w,
        (py / tileSize - 0.5) * w,
        9 + Math.cos(t * 15 + u.id) * 1.4,
        pulseColors[u.side],
        0.64
      );
  }
  layer(f.base);
  if (f.upper) {
    const delay = types[u.type].delay / (1 + u.rank * 0.09) / (u.overdrive > g.time ? 1.8 : 1);
    const flash = clamp((u.fireAt - g.time - delay + 0.18) / 0.18, 0, 1);
    ctx.translate(-Math.cos(f.look) * flash * 3, -Math.sin(f.look) * flash * 2);
    layer(f.upper);
    for (const [a, b] of f.upper.tails) {
      const x = (a / tileSize - 0.5) * w,
        y = (b / tileSize - 0.5) * w;
      light(ctx, x, y, w * (0.071 + flash * 0.18), pulseColors[u.side], 0.5 + flash * 0.48);
      if (flash) stamp(ctx, 'flash', x, y, 20 * flash, 18 * flash, 0.96);
    }
  }
  if (g.time - u.hitAt < 0.115) light(ctx, 0, -w * 0.12, w * 0.43, '#ffd27f', 0.57);
}
