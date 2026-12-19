'use strict';

// A common camera for the six structures, their moving parts and the yard lights.
// The footprint is centred at 77% of the portrait, as in Battlefield.bounds.
const worksWidth = 136;
const worksBases = new Map();
function worksTile(parts, yaw = 0, size = 320, lift = 0) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    k = size / worksWidth;
  function project([x, y, z], p) {
    const a = x * c - y * s,
      b = x * s + y * c;
    const depth = 0.58 * a + 0.815 * b;
    p[0] = size * 0.5 + k * (0.815 * a - 0.58 * b);
    p[1] = size * 0.77 + k * (0.52 * depth - 0.854 * z - lift);
    p[2] = k * (0.854 * depth + 0.52 * z);
  }
  return renderModel(parts, project, size, 0, null).tile;
}

function specialistBuildingArt(type, side) {
  const mesh = modelParts(),
    { parts, pod, turn, strut } = mesh;
  const { black, steel, tin, brass, gold, bronze, jade, glass, light, lamp, both, quad, rail, disc } = wharfTools(mesh);
  const { skin, paint, trim } = hullFinishes[side];
  const frame = side ? 0x282b37 : 0x273f56;
  const hot = 0xff641d;
  // Clipped corners and recessed stripes keep the base visible beneath the machinery.
  function plinth(length, depth) {
    pod(0, 0, length, depth, 0, 4, black, steel);
    pod(0, 0, length - 3, depth - 3, 4, 6, frame, paint, 0.97);
    pod(0, 0, length - 7, depth - 7, 10, 2, brass, steel);
    pod(0, 0, length - 12, depth - 12, 12, 1, black, frame);
    for (const n of both) {
      for (const [x, y] of [
        [length / 2 - 4, depth * 0.26 * n],
        [length * 0.28 * n, depth / 2 - 4],
      ]) {
        pod(x, y, 11, 11, 0, 12, steel, tin, 0.75);
        pod(x, y, 9, 9, 12, 2, trim, paint);
        disc(x, y, 14, 2, 1, black, brass);
      }
      pod(n * length * 0.11, depth / 2 - 1, 7, 2, 5, 2, light);
      pod(length / 2 - 1, n * depth * 0.11, 2, 7, 5, 2, light);
    }
  }
  function bay(width, y) {
    pod(0, y, width + 11, 16, 7, 24, steel, brass);
    pod(0, y + 4, width + 5, 12, 8, 21, trim, paint);
    pod(0, y + 6, width, 11, 7, 20, black, steel, 1);
    for (const s of both) {
      pod((width / 2 + 3) * s, y + 8, 5, 10, 4, 24, frame, paint);
      pod((width / 2 + 3) * s, y + 14, 2, 2, 12, 13, light);
      rail([s * (width / 2 - 3), y + 10, 11], [s * (width / 2 - 3), y + 21, 2], 1.4, tin);
    }
    pod(0, y + 12, width - 6, 1, 24, 2, lamp);
    for (let j = 0; j < 5; j++) pod(0, y + 19 - j * 2, width - 5, 3, 0, 2 + j * 2, frame, steel, 1);
  }
  function coil(x, y, z, r, h) {
    disc(x, y, z, r, h, frame, steel, 0.88);
    for (const f of [0.08, 0.38, 0.85]) disc(x, y, z + h * f, r * (1.03 - 0.1 * f), 2, brass, gold);
    disc(x, y, z + h, r * 0.83, 2, paint, trim);
    disc(x, y, z + h + 2, r * 0.56, 1, glass, light);
  }

  if (type === 'pavilion') {
    plinth(92, 78);
    pod(0, -4, 67, 51, 13, 27, skin, trim, 0.96);
    pod(0, -4, 69, 53, 22, 14, glass, frame);
    for (let j = -2; j <= 2; j++) {
      pod(34, j * 8 - 4, 2, 4, 25, 9, light);
      pod(j * 11, 22, 6, 2, 25, 9, light);
    }
    for (const s of both) {
      for (const n of both) coil(s * 32, n * 22 - 4, 12, 6, 27);
      coil(s * 31, 19, 13, 9, 15);
    }
    bay(28, 24);
    // Two overlapping tiers of blue solar cells with raised jade hips.
    for (const [w, d, z, h] of [
      [94, 62, 40, 22],
      [64, 42, 64, 15],
    ]) {
      pod(0, -3, w * 0.78, d * 0.73, z - 4, 6, trim, brass);
      for (const s of both) {
        const tip = (x, t) => [
          x * w * (0.37 + 0.13 * t),
          -3 + s * d * 0.5 * t,
          z + h * ((1 - t) ** 2 + 0.36 * x ** 4 * t),
        ];
        for (let k = 0; k < 4; k++) {
          const a = k / 4,
            b = (k + 1) / 4;
          for (let j = -6; j < 6; j++) {
            const l = j / 6,
              r = (j + 1) / 6;
            quad([trim, paint, paint, jade][k], tip(l, a), tip(r, a), tip(r, b), tip(l, b));
            rail(tip(l, a), tip(l, b), 0.45, trim);
            if (k === 3) rail(tip(l, b), tip(r, b), 1.2, gold);
          }
          for (const n of both) rail(tip(n, a), tip(n, b), 1.45, brass);
        }
        for (const n of both) strut(tip(n, 1), [n * w * 0.5, -3 + s * d * 0.5, z + h * 0.6], 1.3, 0.3, gold);
      }
      rail([-w * 0.4, -3, z + h + 1], [w * 0.4, -3, z + h + 1], 1.7, brass);
    }
    coil(0, -3, 80, 6, 5);
    strut([0, -3, 85], [0, -3, 97], 3, 0.8, gold);
    disc(0, -3, 95, 2.2, 3, jade, light);
  }
  if (type === 'bell') {
    plinth(74, 73);
    disc(0, 0, 12, 34, 7, trim, skin, 0.77);
    disc(0, 0, 19, 27, 3, paint, brass);
    disc(0, 0, 22, 23, 3, frame, light);
    disc(0, 0, 25, 19, 2, jade, glass);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      coil(Math.cos(a) * 30, Math.sin(a) * 30, 10, 4, 11);
    }
    // The resonator floats between two tunable ceramic forks.
    for (const s of both) {
      const at = (width, height) => [s * width * 0.815, s * -width * 0.58, height];
      strut(at(30, 16), at(42, 63), 7, 5, paint, tin);
      strut(at(41, 62), at(34, 96), 6, 1.4, skin, gold);
      strut(at(35, 29), at(35, 78), 1.4, 1, jade, light);
      for (const [width, z] of [
        [36, 42],
        [41, 61],
      ])
        disc(...at(width, z), 7.5, 3, bronze, gold);
      disc(...at(34, 96), 2.4, 3, light);
    }
  }
  if (type === 'arsenal') {
    plinth(92, 81);
    pod(0, -7, 75, 56, 11, 29, skin, steel, 0.91);
    pod(0, -8, 72, 55, 37, 8, trim, paint);
    bay(40, 24);
    for (const s of both) {
      const x = 26 * s;
      pod(x, 20, 17, 30, 13, 27, frame, paint, 0.88);
      for (const z of [15, 21, 27]) pod(x, 35, 10, 2, z, 3, hot);
      pod(x, 21, 16, 27, 39, 7, paint, tin);
      for (let i = 0; i < 4; i++) pod(x, 12 + 5 * i, 12, 3, 46, 1, black);
      // Stacks with open furnace throats and heat shields.
      const y = -23;
      turn(x, y, 42, 'z', [
        [0, 14],
        [14, 12, frame],
        [19, 10, paint],
        [31, 9, steel],
        [37, 10, trim],
        [40, 10, paint],
        [40, 7, tin],
        [34, 6, hot],
        [34, 0, lamp],
      ]);
      for (const z of [49, 59, 72]) disc(x, y, z, 12, 2, bronze, brass);
      for (let i = 0; i < 4; i++) pod(s * 38, -16 + i * 8, 3, 4, 18, 13, black, steel);
      strut([x, -12, 45], [x, 1, 58], 2, 2, steel);
      strut([x, 1, 58], [x, 12, 45], 2, 2, brass);
      pod(33 * s, -3, 12, 30, 12, 4, black, brass);
      pod(34 * s, -3, 9, 33, 34, 4, frame, paint);
    }
    for (const s of both) {
      pod(s * 10, 4, 5, 34, 44, 8, frame, brass);
      strut([s * 10, 15, 49], [s * 10, 37, 45], 2, 1.6, tin);
    }
    disc(0, -6, 44, 18, 4, black, trim);
    disc(0, -6, 48, 15, 2, hot, lamp);
    disc(0, -6, 50, 11, 1, bronze, hot);
    for (let j = -1; j <= 1; j++) rail([j * 6, -20, 52], [j * 6, 8, 52], 1.4, black);
  }
  if (type === 'interdictor') {
    plinth(74, 74);
    disc(0, 0, 10, 33, 21, frame, steel, 0.7);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const at = (r, h) => [r * Math.cos(a), r * Math.sin(a), h];
      strut(at(31, 9), at(22, 35), 6, 5, paint, trim);
      strut(at(37, 11), at(26, 32), 1.4, 1, tin);
      disc(...at(25, 32), 4, 2, black, lamp);
    }
    disc(0, 0, 32, 25, 4, bronze, brass);
    disc(0, 0, 36, 23, 5, black, steel);
    disc(0, 0, 41, 21, 6, paint, trim);
  }
  if (type === 'den') {
    plinth(89, 79);
    pod(-9, 0, 57, 47, 11, 23, frame, steel, 0.93);
    pod(-9, 0, 61, 47, 21, 9, glass, trim);
    pod(-9, 0, 59, 51, 30, 3, brass, steel);
    bay(27, 21);
    for (let i = 0; i < 4; i++) {
      pod(21, -15 + i * 8, 2, 4, 22, 6, light);
      pod(-29 + i * 10, 12, 8, 16, 34, 4, black, paint);
    }
    // A salvaged sail makes a shaded working apron on the lee of the crane.
    const sail = (u, v) => [
      -47 + 48 * u + 13 * v,
      -8 + 7 * Math.sin(u * Math.PI) - 12 * u,
      35 + 44 * v + 6 * u + 11 * v * u,
    ];
    for (const u of [0, 1]) {
      const foot = [-34 + 35 * u, -10, 29];
      rail(foot, sail(u, 0), 2.1, brass);
      rail(foot, sail(u, 0.36), 1.4, bronze);
      rail(sail(u, 0), sail(u, 1.03), 1.3, tin);
      disc(...sail(u, 1.03), 2, 3, bronze, lamp);
    }
    for (let j = 0; j < 3; j++) pod(-25 + j * 11, -6, 9, 17, 33, 3, steel, 0x365875);
    for (let i = 0; i < 5; i++) {
      const v = i / 5;
      for (let j = 0; j < 4; j++) {
        const a = j / 4,
          b = a + 0.25;
        quad([paint, frame, black, trim][j], sail(a, v), sail(a, v + 0.2), sail(b, v + 0.2), sail(b, v));
        rail(sail(a, v), sail(b, v), 0.68, brass);
        if (i === 4) rail(sail(a, 1), sail(b, 1), 1.2, gold);
      }
      for (const u of [0, 1]) rail(sail(u, v), sail(u, v + 0.2), 1.15, bronze);
    }
    for (const s of both) {
      rail(sail(0.5, 0.29), sail(0.5 + s * 0.21, 0.56), 1.7, brass);
      rail(sail(0.5, 0.82), sail(0.5 + s * 0.21, 0.56), 1.7, gold);
    }
    coil(-32, 20, 11, 8, 24);
    coil(30, -18, 10, 12, 28);
    // Triangular loading jib and its return cable.
    const apex = [27, -20, 85],
      pivot = [30, -18, 36],
      tip = [20, 32, 86];
    strut(pivot, apex, 6, 3, steel, tin);
    strut([28, -20, 64], tip, 4, 3, paint, brass);
    rail(apex, tip, 0.95, steel);
    rail([28, -20, 51], tip, 1.28, brass);
    disc(...tip, 4, 4, frame, paint);
    disc(...apex, 2.7, 4, lamp);
    for (const s of both) {
      pod(30, 13 + 9 * s, 17, 12, 12, 9, trim, paint);
      for (let i = -1; i <= 1; i++) pod(30 + i * 5, 13 + 9 * s, 1, 12, 21, 1, brass);
    }
  }
  if (type === 'deadfall') {
    plinth(83, 78);
    pod(0, 0, 77, 67, 10, 24, steel, frame, 0.8);
    pod(0, 0, 66, 58, 23, 8, black, trim);
    pod(0, 0, 73, 63, 31, 6, trim, paint);
    // A shrapnel slit fringed by angled pikes and sandbags.
    for (let j = -2; j <= 2; j++) {
      const x = j * 12;
      pod(x, 35, 10, 10, 11, 10, 0x69523c, 0xbaa67b);
      pod(37, x, 10, 10, 11, 10, 0x77634c, 0x988662);
      strut([x, 30, 25], [x, 42, 23], 3.7, 3, steel, black);
      strut([x, 39, 23], [x, 43, 23], 1.8, 1.7, hot);
      strut([30, x, 25], [41, x, 23], 3.7, 3, steel, black);
      strut([39, x, 23], [43, x, 23], 1.8, 1.7, hot);
    }
    for (const x of both)
      for (const y of both) {
        strut([x * 28, y * 27, 10], [x * 38, y * 33, 46], 5, 0.38, steel, tin);
        strut([x * 28, y * 27, 10], [x * 33, y * 28, 34], 6, 4, trim, paint);
      }
    const canopy = (x, y) => [
      x * 10.5,
      y * 9.2,
      49 + 6 * Math.cos(1.09 * x) * Math.cos(y * 0.87) - 0.7 * (x * x + y * y),
    ];
    const cloth = [0x677149, 0x999252, 0x424838, 0x797542, 0x838e59, 0x353f34, paint];
    for (let i = -3; i < 3; i++)
      for (let j = -3; j < 3; j++) {
        const p = canopy(i, j),
          q = canopy(i + 1, j),
          r = canopy(i, j + 1);
        quad(cloth[Math.abs(5 * i + 3 * j + 12 * i * j) % cloth.length], p, q, canopy(i + 1, j + 1), r);
        rail(p, q, 0.46, frame);
        rail(p, r, 0.46, frame);
      }
    disc(0, 0, 52, 11, 5, frame, paint);
    disc(0, 0, 57, 7, 3, steel, black);
    disc(0, 0, 60, 4, 3, glass, lamp);
  }
  const tile = worksTile(parts);
  if (type === 'bell' || type === 'interdictor') {
    worksBases.set(type + side, tile);
    // Still art must also work in the construction preview and fog of war.
    const complete = surface(tile.width, tile.height);
    const ctx = complete.getContext('2d');
    ctx.drawImage(tile, 0, 0);
    ctx.drawImage(worksCrown(type, side, 0), 0, 0, tile.width, tile.height);
    return complete;
  }
  return tile;
}

// Independent pieces use the same projection as the buildings. Cache a single
// suspended bell and discrete views of the tracking turret, not whole buildings.
const worksCrowns = new Map();
function worksCrown(type, side, step) {
  const key = type + side + '-' + step;
  if (worksCrowns.has(key)) return worksCrowns.get(key);
  const mesh = modelParts(),
    { parts, pod, strut, turn } = mesh;
  const { black, steel, tin, bronze, brass, gold, jade, light, lamp, both, disc } = wharfTools(mesh);
  const { paint, trim } = hullFinishes[side];
  if (type === 'bell') {
    turn(
      0,
      0,
      49,
      'z',
      [
        [0, 26],
        [4, 26, gold],
        [7, 22, bronze],
        [12, 19, brass],
        [31, 17, paint],
        [39, 16, jade],
        [43, 11, brass],
        [44, 0, gold],
      ],
      24
    );
    for (const z of [62, 78, 86]) disc(0, 0, z, z === 62 ? 20 : 18, 2, bronze, gold);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      strut([19 * Math.cos(a), 19 * Math.sin(a), 62], [17 * Math.cos(a), 17 * Math.sin(a), 79], 1.25, 1, gold);
      disc(19 * Math.cos(a + 0.25), 19 * Math.sin(a + 0.25), 69, 1.8, 5, jade, light);
    }
    disc(0, 0, 91, 9, 4, trim, light);
    disc(0, 0, 95, 6, 7, bronze, gold, 0.5);
    disc(0, 0, 101, 3, 3, light);
  } else {
    disc(0, 0, 46, 18, 10, steel, black);
    pod(0, 0, 32, 31, 52, 15, trim, paint, 0.79);
    pod(-3, 0, 19, 16, 67, 6, steel, tin);
    for (const s of both) {
      const y = s * 18;
      pod(-3, y, 33, 15, 48, 18, steel, paint);
      pod(-3, y, 22, 13, 66, 5, paint, tin);
      for (const x of [-9, -3, 3]) pod(x, y, 3, 10, 71, 1, black);
      for (const x of [-10, 0, 10]) pod(x, y + 8 * s, 6, 2, 52, 8, trim, brass);
      const barrel = f => [9 + f * 35, y, 61 + f * 22];
      strut(barrel(0), barrel(0.58), 7, 5, trim, paint);
      strut(barrel(0.57), barrel(0.92), 4, 4, steel, tin);
      strut(barrel(0.51), barrel(0.61), 6, 6, brass, tin);
      strut(barrel(0.8), barrel(1), 5, 5, black, steel);
      strut(barrel(0.99), barrel(1.03), 3, 3, lamp);
      strut([-17, y, 53], [-25, y, 63], 4, 3, steel);
    }
    pod(12, 0, 8, 10, 61, 7, black, lamp);
    disc(-3, 0, 73, 6, 4, black, lamp);
  }
  const tile = worksTile(parts, (step * Math.PI) / 32, 192, type === 'bell' ? 10 : 0);
  worksCrowns.set(key, tile);
  return tile;
}
function movingWorks(u, g) {
  return (
    settings.motion &&
    settings.quality !== 'low' &&
    u.progress >= 1 &&
    u.disabled <= g.time &&
    !(u.veiled > g.time && u.reveal <= g.time) &&
    g.teams[u.team]?.online &&
    g.time - u.hitAt >= 0.115
  );
}
function specialistBase(u, field = view) {
  if ((u.type !== 'interdictor' && u.type !== 'bell') || !movingWorks(u, field.game)) return null;
  return field.paint(worksBases.get(u.type + u.side), u.side, u.team);
}
// Rotate toward the visible interception arc, then ease back into the idle sweep.
function interceptStep(field, u, phase) {
  const sweep = (phase * Math.PI) / 4;
  const arc = u.fireAt > field.game.time && field.effects?.find(e => e.kind === 'arc' && e.x === u.x && e.y === u.y);
  let yaw = sweep;
  if (arc) {
    const angle = Math.atan2((arc.to.y - u.y) / 0.52, arc.to.x - u.x) - Math.atan2(0.58, 0.815);
    const turn = Math.atan2(Math.sin(angle - sweep), Math.cos(angle - sweep));
    yaw += turn * clamp((arc.life - arc.age) * 2.5, 0, 1);
  }
  return Math.round((yaw * 32) / Math.PI) & 63;
}

function drawSpecialistWorks(ctx, u, t, g, scale, field = view) {
  const id = u.type,
    d = types[id];
  if (!d.specialist || ((d.stealth || u.veiled > g.time) && u.reveal <= g.time)) return;
  if (!g.teams[u.team]?.online || u.disabled > g.time || u.progress < 1) return;
  const motion = settings.motion && settings.quality !== 'low';
  const phase = motion ? t + u.id : 0;
  const fire = d.delay ? clamp((u.fireAt - g.time - d.delay + 0.33) / 0.33, 0, 1) : 0;
  const pulse = 0.6 + 0.16 * Math.sin(phase * 3);
  ctx.save();
  ctx.translate(u.x, u.y);
  ctx.scale(u.width / worksWidth, u.width / worksWidth);
  if (id === 'bell' || id === 'interdictor') {
    const bell = id === 'bell';
    if (movingWorks(u, g)) {
      const step = bell ? 0 : interceptStep(field, u, phase);
      const bob = bell ? Math.sin(phase * 2.4) * 3 + fire * 2 : fire * 1.8;
      const tile = field.paint(worksCrown(id, u.side, step), u.side, u.team);
      ctx.drawImage(scaled(tile, u.width * scale), -worksWidth / 2, bob - worksWidth * 0.77, worksWidth, worksWidth);
    }
    if (bell) {
      light(ctx, 0, -35, 23, '#25ecd2', pulse + fire * 0.3);
      if (motion) {
        const r = phase % 1;
        ctx.globalAlpha *= 0.55 * (1 - r);
        oval(ctx, 0, -39 + 18 * r, 22 + r * 28, 10 + r * 14, null, '#7dffeb', 1.9);
      }
    } else light(ctx, 0, -64, 16, '#ff9c56', pulse * 0.8 + fire * 0.65);
  }
  if (id === 'pavilion') {
    light(ctx, 2, -85, 15, '#55ffff', pulse);
    for (const s of [-1, 1]) {
      const x = s * 38 - 16,
        y = s * 14 - 29;
      const dx = motion ? Math.sin(phase * 2 + s) * 2.8 : 0;
      line(ctx, x, y, x + dx, y + 12, '#e8bf6a', 1);
      oval(ctx, x + dx, y + 14, 3.1, 4.6, '#ffab46', '#823413', 0.72);
      light(ctx, x + dx, y + 14, 12, '#ffad56', pulse);
    }
  }
  if (id === 'arsenal') {
    const active = !!u.queue?.length && !u.paused;
    light(ctx, 4, -46, 23, '#ff6926', pulse + (active ? 0.36 : 0));
    for (const s of [-1, 1]) {
      const x = 13 + s * 21,
        y = -80 + s * 8;
      light(ctx, x, y, 15, '#ff8c25', pulse);
      if (motion)
        for (let i = 0; i < 3; i++) {
          const f = (phase * (active ? 0.95 : 0.57) + i / 3) % 1;
          stamp(ctx, 'steam', x + 6 * f, y - f * 25, 11 + 16 * f, 10 + 15 * f, 0.33 * (1 - f));
        }
    }
  }
  if (id === 'den') {
    const x = -2,
      y = -54;
    const lift = motion && u.queue?.length && !u.paused ? Math.sin(phase * 1.4) * 10 : 0;
    const dx = motion ? Math.sin(phase * 2.7) * 2 : 0;
    for (const s of [-1, 1]) line(ctx, x + 2 * s, y, x + dx + 4 * s, y + 23 + lift, '#dfbd84', 0.98);
    ctx.translate(x + dx, y + 23 + lift);
    shape(
      ctx,
      [
        [-7, 0],
        [1, 2],
        [7, 0],
        [7, 8],
        [1, 11],
        [-7, 8],
      ],
      '#385064',
      '#111d31',
      1.4
    );
    shape(
      ctx,
      [
        [-7, 0],
        [0, -3],
        [7, 0],
        [1, 3],
      ],
      '#d69d45'
    );
    line(ctx, 1, 3, 1, 11, '#fbb85b', 1.3);
    light(ctx, -4, 5, 6, '#60ffe0', pulse);
  }
  if (id === 'deadfall') {
    light(ctx, 0, -54, 14, '#ed7d20', pulse);
    if (fire > 0)
      for (const [x, y] of [
        [-24, -3],
        [34, -9],
      ])
        light(ctx, x, y, 30, '#ffac58', fire * 0.9);
  }
  ctx.restore();
}
