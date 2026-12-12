'use strict';

// Fan centers travel through the hull's projection so the blades remain seated
// in the ducts at every heading. Only the blades and lift wash animate per frame.
const rotorcraft = u => settings.quality === 'high' && ['dropship', 'wisp', 'mirage', 'kite'].includes(u.type);
const rotorMeshes = new Map();

function rotorModel(type, side, pose = '') {
  const key = type + side + pose;
  if (rotorMeshes.has(key)) return rotorMeshes.get(key);
  const { parts, pod, deck, turn, strut } = modelParts();
  const vents = [],
    tails = [];
  const { skin: shell, paint, trim, glow, glass, metal: steel, brass } = hullFinishes[side];
  const dark = 0x303139,
    black = 0x141b24;
  const duct = (x, y, r) => {
    const z = 12;
    turn(
      x,
      y,
      z,
      'z',
      [
        [-23, 0],
        [-23, r * 0.4, glow],
        [-19, r * 0.58, glass],
        [-15, r * 0.64, dark],
        [-14, r * 0.64, steel],
        [-12, r * 0.82, black],
        [-9, r * 0.93, dark],
        [-8, r, trim],
        [-6, r, glow],
        [-2, r, paint],
        [-1, r * 0.96, brass],
        [0, r * 0.9, shell],
        [0, r * 0.76, shell],
        [-1, r * 0.73, brass],
        [-5, r * 0.72, black],
        [-6, r * 0.63, trim],
        [-6, 0, dark],
      ],
      14
    );
    vents.push([x, y, z - 1]);
    for (const s of [-1, 1]) {
      pod(x + s * r * 0.9, y, 4, r * 0.5, 10, 3, paint, brass);
      pod(x, y + s * r * 0.93, r * 0.56, 4, 10, 3, trim, paint);
    }
  };

  if (type === 'kite') {
    // The solar film folds down each side of the keel during flight. Each
    // wing has three mirror facets on the same moving spar.
    const spread = pose / 4,
      gold = 0xffc144,
      copper = 0x9f5820;
    const body = [
      [-32, 0],
      [-5, -11],
      [17, -8],
      [40, 0],
      [17, 8],
      [-5, 11],
    ];
    deck(-10, 0, trim, body, shell);
    deck(0, 6, brass, body, paint, 0.76);
    for (const s of [-1, 1]) {
      const tip = [-31 + spread * 21, s * (31 + spread * 24), 19 - spread * 5],
        elbow = [12 + 5 * spread, s * (22 + spread * 16), 4],
        back = [-18, s * (21 + 12 * spread), 4],
        root = [14, 6 * s, 5],
        heel = [-19, 5 * s, 2];
      const edge = [root, elbow, tip, back, heel];
      const ridge = [-4, s * (18 + spread * 7), 11];
      for (const [i, foil] of [shell, gold, paint, 0xffda76, gold].entries()) {
        const a = edge[i],
          b = edge[(i + 1) % edge.length];
        parts.push([foil, a, b, ridge]);
        strut(a, b, 1.8, 1.8, trim, i === 1 ? paint : brass);
        strut(a, ridge, 0.85, 0.85, copper, brass);
      }
      strut([17, 6 * s, 3], [10, s * (20 + 13 * spread), 6], 3.5, 2.5, trim, paint);
      strut([-10, 5 * s, 0], [-30, 6 * s, -2], 5, 3.2, trim, shell);
      strut([-24, 4 * s, 1], [-52, 19 * s, 8], 4, 0.4, brass, paint);
      strut([-25, 3 * s, 4], [-44, 12 * s, 8], 1.7, 0.5, brass, shell);
      tails.push([-32, 6 * s, -3]);
    }
    strut([12, 0, 6], [37, 0, 2], 4, 0.6, glass, glow);
    strut([36, 0, 1], [46, 0, -2], 2.6, 0.1, copper, gold);
    turn(0, 0, 5, 'z', [
      [0, 10],
      [4, 10, trim],
      [6, 9, brass],
      [6, 7, shell],
      [4, 6, copper],
      [4, 5, trim],
      [9, 5, glass],
      [12, 0, glow],
    ]);
  } else if (type === 'dropship') {
    // Stepped flight deck, cargo doors, tailplane and widely separated fans.
    const outline = [
      [-35, -8],
      [-24, -15],
      [21, -15],
      [43, -9],
      [50, -5],
      [50, 5],
      [43, 9],
      [21, 15],
      [-24, 15],
      [-35, 8],
    ];
    deck(-12, -6, black, outline, dark, 1.04);
    deck(-6, 6, side ? trim : paint, outline, shell, 0.93);
    pod(1, 0, 49, 22, 5, 8, shell, paint);
    pod(-28, 0, 39, 10, 5, 8, trim, shell, 0.72);
    pod(-41, 0, 11, 30, 7, 4, dark, shell);
    pod(-45, 0, 8, 7, 11, 2, paint);
    for (const s of [-1, 1]) {
      const panel = (base, top, color, points, cap) =>
        deck(
          base,
          top,
          color,
          points.map(([x, y]) => [x, y * s]),
          cap
        );
      panel(
        3,
        8,
        dark,
        [
          [-17, 6],
          [7, 6],
          [5, 35],
          [-13, 35],
        ],
        shell
      );
      panel(
        8,
        9,
        trim,
        [
          [-15, 11],
          [-3, 11],
          [-5, 32],
          [-14, 31],
        ],
        paint
      );
      panel(
        9,
        10,
        paint,
        [
          [-14, 24],
          [3, 24],
          [3, 27],
          [-14, 27],
        ],
        brass
      );
      duct(-5, 40 * s, side ? 14 : 13.5);
      const tail = [
        [-32, 6],
        [-51, 19],
        [-47, 24],
        [-30, 14],
      ];
      panel(8, side ? 12 : 17, trim, tail, paint);
      panel(
        side ? 12 : 17,
        side ? 15 : 21,
        paint,
        [
          [-49, 18],
          [-47, 22],
          [-37, 15],
          [-38, 12],
        ],
        brass
      );
      pod(-20, 10 * s, 15, 9, 4, 9, trim, paint);
      pod(-28, 10 * s, 3, 7, 5, 6, dark, steel);
      tails.push([-30, s * 10, 7]);
      // Inset cargo hatch and illuminated corner rails.
      pod(2, 15 * s, 29, 4, -7, 13, dark, steel);
      for (let i = 0; i < 3; i++) {
        pod(-6 + i * 8, 17 * s, 7, 2, -6, 11, side ? shell : steel, paint);
        pod(-6 + i * 8, 18 * s, 5, 1.4, 0, 3, black, glow);
      }
      for (const x of [-13, 16]) pod(x, 17 * s, 2, 2.6, -8, 14, side ? paint : brass, shell);
    }
    if (side) pod(-39, 0, 17, 3, 12, 14, paint, brass, 0.62);
    for (const [x, z, l, w] of [
      [35, 4, 25, 19],
      [19, 12, 26, 18],
    ]) {
      pod(x, 0, l, w, z, 2, dark, shell);
      pod(x, 0, l - 1, w - 1, z + 2, 7, glass, black, 0.72);
      pod(x - 2, 0, l - 5, w - 3, z + 9, 2, shell, shell);
      pod(x + l * 0.44, 0, 3, 1.6, z + 2, 7, trim);
      for (const s of [-1, 1]) pod(x + 1, s * w * 0.405, 2, 2, z + 1, 7, dark);
    }
    solarRoof(parts, side, 16, 22, 29, 32, 6);
    solarRoof(parts, side, 35, 14, 21, 23, 4);
    for (const s of [-1, 1]) {
      pod(3, 7 * s, 4, 4, 13, 3, trim, shell);
      for (let i = 0; i < 3; i++) pod(-4 - i * 3.6, s * 4, 1.6, 7, 13, 1, black);
    }
  } else if (type === 'wisp') {
    // A compact repair pod with jointed arms, pincer tips and two green service marks.
    pod(-3, 0, 13, 67, -5, 10, dark, steel);
    for (const s of [-1, 1]) {
      duct(-5, s * 36, 18);
      pod(-5, s * 18, 16, 11, -4, 13, steel, paint);
      pod(5, s * 15, 12, 7, -14, 10, steel, dark);
      deck(
        -15,
        -9,
        dark,
        [
          [3, 15 * s],
          [9, 13 * s],
          [25, 22 * s],
          [21, 28 * s],
        ],
        shell
      );
      pod(21, 24 * s, 15, 10, -18, 10, shell, paint);
      for (const a of [-1, 1]) pod(32, 24 * s + a * 4, 11, 3, -19, 6, side ? paint : steel, dark);
    }
    turn(
      0,
      0,
      1,
      'x',
      [
        [-23, 0],
        [-23, 10, dark],
        [-21, 13, steel],
        [-17, 16, paint],
        [5, 17, shell],
        [16, 15, shell],
        [19, 13, steel],
        [20, 11, dark],
        [20, 0, 0x073926],
      ],
      8
    );
    pod(21, 0, 1.8, 16, -1.5, 5, 0x91ff43);
    pod(21, 0, 1.8, 5, -7, 16, 0x91ff43);
    turn(
      -1,
      0,
      13,
      'z',
      [
        [0, 15, trim],
        [5, 15, paint],
        [6, 14, brass],
        [6, 12, brass],
        [7, 11, trim],
        [7, 0, trim],
      ],
      side ? 8 : 16
    );
    pod(-1, 0, 18, 5, 20, 1, 0x91ff43);
    pod(-1, 0, 5, 18, 20, 1, 0x91ff43);
    for (const s of [-1, 1]) {
      deck(
        1,
        10,
        trim,
        [
          [-14, 12 * s],
          [-34, 18 * s],
          [-25, 9 * s],
          [-11, 6 * s],
        ],
        paint
      );
      pod(20, s * 25, 7, 6, -9, 3, trim, brass);
    }
    for (let i = -1; i <= 1; i++) pod(-24, 0, 3, 12, i * 4, 1.7, glow);
    tails.push([-25, 0, 0]);
    if (side) pod(-13, 10, 2, 2, 10, 15, dark, glow);
  } else {
    // Mirage carries its field generator suspended inside an open triangle.
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3,
        c = Math.cos(a),
        s = Math.sin(a);
      const vertex = (x, y) => [x * c - y * s, x * s + y * c];
      const strip = (start, end, z, h, width, color, cap) => {
        const edge = (t, k) => vertex(43 - 64.5 * t - 0.5 * k, 37.24 * t - 0.866 * k);
        deck(
          z,
          z + h,
          color,
          [edge(start, width), edge(end, width), edge(end, -width), edge(start, -width)],
          cap,
          0.95
        );
      };
      strip(0.06, 0.94, -5, 10, 7, trim, shell);
      strip(0.35, 0.69, 5, 2, 6, paint, paint);
      strip(0.36, 0.68, 7, 1, 1.5, brass, brass);
      deck(-2, 1, steel, [vertex(7, -2), vertex(38, -2), vertex(38, 2), vertex(7, 2)], dark);
      duct(c * 43, s * 43, 12.7);
    }
    // The survey pod sits in a pair of nested armillary rings.
    for (const axis of ['z', 'y']) {
      const r = axis === 'z' ? 19 : 16;
      turn(
        0,
        0,
        2,
        axis,
        [
          [-1, r - 2],
          [-1, r, brass],
          [1, r, brass],
          [1, r - 2, brass],
          [-1, r - 2, trim],
        ],
        16
      );
    }
    turn(
      0,
      0,
      0,
      'z',
      [
        [-15, 0],
        [-11, 10, dark],
        [-6, 13, paint],
        [4, 13, steel],
        [9, 11, glass],
        [12, 8, glow],
        [14, 0, glow],
      ],
      16
    );
  }
  const model = { parts, vents: vents.concat(tails) };
  rotorMeshes.set(key, model);
  return model;
}

function prepareRotorcraft(u, dt) {
  const want = u.heading ?? (u.facing === 1 ? 0.78 : Math.PI - 0.78);
  const f = flying.get(u) || { yaw: want, spin: 0 };
  const delta = Math.atan2(Math.sin(want - f.yaw), Math.cos(want - f.yaw));
  f.yaw += clamp(delta, -dt * 5.2, dt * 5.2);
  if (settings.motion) f.spin += dt * (u.moving ? 16 : 11);
  const pose = u.type === 'kite' ? hingePose(f, !u.moving, dt) : '';
  f.frame = vehicleFrame(u, f.yaw, 0, pose);
  f.size = u.width * (u.type === 'wisp' ? 1.31 : 1.22);
  flying.set(u, f);
}

function drawRotorcraft(ctx, u, t, scale) {
  const { frame, size: w, spin } = flying.get(u),
    { tile, tails } = frame;
  const color = pulseColors[u.side],
    mirage = u.type === 'mirage';
  const count = u.type === 'kite' ? 0 : mirage ? 3 : 2,
    r = ((u.type === 'wisp' ? 18 : mirage ? 12.7 : u.side ? 14 : 13.5) * w) / 120;
  const fan = r * 0.68;
  ctx.translate(u.x, u.y - heightOf(u, t) - 10);
  for (let i = 0; i < tails.length; i++) {
    const x = (tails[i][0] / tileSize - 0.5) * w,
      y = (tails[i][1] / tileSize - 0.5) * w;
    if (i >= count) {
      light(ctx, x, y, u.moving ? w * 0.16 : w * 0.075, color, u.moving ? 0.84 : 0.42);
      continue;
    }
    const h = w * 0.134,
      heat = u.moving ? 0.65 : 0.36;
    light(ctx, x, y + h, r * 1.24, color, heat);
    if (settings.motion && scale * w > 36) {
      const z = y + h + r * (0.71 + 0.16 * Math.sin(19 * t + u.id + i));
      shape(
        ctx,
        [
          [x - r * 0.4, y + h - 3],
          [x + r * 0.4, y + h - 3],
          [x + r * 0.08, z],
          [x - r * 0.08, z],
        ],
        color + '69'
      );
      line(ctx, x, y + h - 2, x, z - 1, '#fffee6be', r * 0.19);
    }
  }
  ctx.drawImage(scaled(tile, w * scale), -w / 2, -w / 2, w, w);
  if (u.type === 'kite' && u.linked) {
    const pulse = settings.motion ? Math.sin(t * 4 + u.id) : 0;
    light(ctx, 0, -w * 0.09, w * (0.23 + 0.035 * pulse), '#ffbb38', 0.87);
  }
  if (mirage) light(ctx, 0, -w * 0.055, w * 0.21, color, 0.67 + Math.sin(t * 3) * 0.19);
  if (w * scale < 24) return;
  for (let i = 0; i < count; i++) {
    const x = (tails[i][0] / tileSize - 0.5) * w,
      y = (tails[i][1] / tileSize - 0.5) * w;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.7);
    ctx.rotate((i % 2 ? -spin : spin) + u.id);
    for (let j = 0; j < 3; j++) {
      ctx.rotate((2 * Math.PI) / 3);
      shape(
        ctx,
        [
          [0, 0],
          [fan * 0.77, -fan * 0.39],
          [fan, 0],
          [fan * 0.87, fan * 0.18],
        ],
        '#b5c9daac'
      );
    }
    oval(ctx, 0, 0, fan * 0.34, fan * 0.34, color, '#20303d', 0.8);
    ctx.restore();
  }
}
