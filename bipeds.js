'use strict';

// The two command walkers share a skeleton. The shorter Shanhe Strider carries
// its weight lower, keeping the two circular arm housings level through a step.
function bipedModel(type, side, phase, amount = 1) {
  const { parts, deck, pod, turn, strut } = modelParts();
  const { skin, paint, trim, metal, brass, glass, glow } = hullFinishes[side];
  const dark = 0x181c27,
    iron = side ? 0x484049 : 0x415568,
    bronze = 0x99521f,
    gold = 0xffd477;
  const armor = side ? paint : skin;
  const small = type === 'strider';
  const feet = [],
    lamps = [];
  if (phase == null) amount = 0;
  const cycle = phase * 2 * Math.PI;
  const weight = Math.sin(cycle - 0.25) * amount,
    twist = Math.cos(cycle - 0.25) * amount;
  const sway = weight * (small ? 2.6 : 3.6);
  const hip = (small ? 35 : 44) - 2.8 * Math.cos(2 * cycle - 0.6) * amount;
  const shoulder = hip + (small ? 21 : 25);
  const chest = (small ? 4 : 0) + 3.2 * amount;
  function pivot([x, y, z], s, r) {
    turn(
      x,
      y,
      z,
      'y',
      [
        [-s * r, 0],
        [-s * r, r * 0.82, iron],
        [0, r, dark],
        [s * r * 0.84, r, iron],
        [s * r, r * 0.7, brass],
        [s * r, r * 0.45, trim],
        [s * r * 1.12, r * 0.34, metal],
        [s * r * 1.12, 0, brass],
      ],
      8
    );
  }
  // Roll each cuff around the elbow-to-wrist axis. Keep the crest on its
  // forward face even when the hanging arm passes through vertical.
  function gauntlet(a, b) {
    const [x, y, z] = b.map((n, i) => n - a[i]);
    const len = Math.hypot(x, z),
      depth = Math.hypot(x, y, z);
    const point = (t, f, s = 0) => [
      a[0] + x * t - (f * z) / len - (s * x * y) / (len * depth),
      a[1] + y * t + (s * len) / depth,
      a[2] + z * t + (f * x) / len - (s * z * y) / (len * depth),
    ];
    let prev;
    for (const [t, r, color] of [
      [0, 5],
      [0.18, 8, iron],
      [0.25, 9, brass],
      [0.63, 10, armor],
      [0.72, 10, trim],
      [0.84, 8.5, metal],
      [0.91, 8, dark],
    ]) {
      const ring = [];
      for (let i = 0; i < 8; i++) {
        const angle = ((i + 0.5) * Math.PI) / 4;
        ring.push(point(t, r * Math.cos(angle), r * Math.sin(angle)));
      }
      if (prev)
        for (let i = 0; i < 8; i++) {
          const j = (i + 1) % 8;
          parts.push([color, prev[i], prev[j], ring[i]], [color, prev[j], ring[j], ring[i]]);
        }
      prev = ring;
    }
    for (const j of [-1, 1]) {
      strut(point(0.25, 7, j * 5), point(0.64, 8, j * 6), 1.1, 1.25, bronze, gold);
      strut(point(0.32, 9, 0), point(0.49, 9, j * 3), 1.1, 1.25, brass, gold);
      strut(point(0.49, 9, j * 3), point(0.65, 9, 0), 1.25, 1.1, brass, gold);
    }
    pod(b[0], b[1], 14, 15, b[2] - 5, 10, dark, iron);
    for (let j = -1; j <= 1; j++) {
      const [x, y, z] = point(0.98, 6, j * 4.6);
      pod(x, y, 6.4, 4.2, z - 4, 8, iron, metal);
      pod(x + 2, y, 4, 4, z, 2.2, trim, armor);
    }
  }
  for (const s of [-1, 1]) {
    const p = (phase + (s < 0 ? 0.5 : 0)) % 1;
    // Hold the sole in world space for 58% of a stride. Match ground velocity
    // again at heel strike, with both feet down briefly as weight changes sides.
    const swing = Math.max(0, (p - 0.58) / 0.42);
    const lift = Math.sin(Math.PI * swing) ** 2 * amount;
    const dx = (0.29 - p + swing * swing * (3 - 2 * swing)) * walkerGaits[type].stride * amount;
    const x = dx - 2 - s * 3 * (1 - amount);
    const y = (20 - amount * 4 - lift * 2) * s;
    const z = lift * (small ? 8 : 12);
    const ankle = [x, y, z + 8];
    const root = [2 * s * twist, 11 * s + sway, hip];
    const leg = small ? 16.25 : 20.5;
    // Solve the two rigid links against the planted ankle in the leg plane.
    const run = x - root[0],
      drop = hip - ankle[2];
    const bend = Math.sqrt(Math.max(0, (leg * leg - (y - root[1]) ** 2 / 4) / (run * run + drop * drop) - 0.25));
    const knee = [root[0] + run / 2 + drop * bend, (y + root[1]) / 2, hip - drop / 2 + run * bend];

    feet.push([x + 4, y, z]);
    const boot = parts.length;
    pod(x + 3, y, 29, 18, z, 3, dark, metal);
    pod(x + 2, y, 26, 17, z + 2, 6, trim, armor);
    pod(x + 12, y, 13, 18, z + 2, 6, side ? bronze : metal, side ? gold : skin, 0.78);
    pod(x + 7, y, 7, 16, z + 7, 4, side ? bronze : trim, paint);
    for (const j of [-1, 1]) {
      pod(x + 13, y + j * 4.1, 5, 4.9, z + 7.9, 0.9, bronze, side ? bronze : trim);
      pod(x + 13, y + j * 4.1, 2.4, 2, z + 8.8, 0.8, brass, gold);
    }
    // Flex around the ankle through toe-off and heel strike. Shared corners
    // of neighboring triangles must rotate together, exactly once.
    if (lift) {
      const pitch = -0.46 * Math.sin(2 * Math.PI * swing) * lift;
      const c = Math.cos(pitch),
        d = Math.sin(pitch);
      const points = new Set();
      for (let i = boot; i < parts.length; i++) for (let j = 1; j <= 3; j++) points.add(parts[i][j]);
      for (const p of points) {
        const dx = p[0] - x,
          dz = p[2] - ankle[2];
        p[0] = x + dx * c - dz * d;
        p[2] = ankle[2] + dz * c + dx * d;
      }
    }
    pivot(ankle, s, 7);
    strut(root, knee, 6.4, 5.1, dark, iron);
    strut([root[0] + 4, root[1], hip], [knee[0] + 3, knee[1], knee[2]], 4.2, 3.8, iron, armor);
    strut([root[0] + 8, root[1], hip - 3], [knee[0] + 7, knee[1], knee[2] + 6], 1.5, 1.15, bronze, brass);
    strut(knee, ankle, 5.6, 5, iron, skin);
    // Bright piston runs down the outside of each greave.
    strut([knee[0] - 2, knee[1] + 5 * s, knee[2]], [x - 3, y + 6 * s, z + 8], 1.8, 1.25, bronze, brass);
    strut([knee[0] + 3, knee[1], knee[2]], [x + 4, y, z + 11], 6.3, 4.8, trim, paint);
    strut([knee[0] + 8.8, knee[1], knee[2]], [x + 9, y, z + 13], 1.75, 1.35, brass, gold);
    pivot(knee, s, 6.4);
    pod(knee[0] + 3, knee[1], 11, 13.5, knee[2] - 2, 9, armor, side ? paint : skin);
    pod(knee[0] + 6, knee[1], 6, 8, knee[2] + 5, 2, brass, paint);
  }

  // Pelvis, waist bearing, rear power pack and tapered breastplate.
  pod(0, sway, 19, 31, hip - 4, 10, iron, trim);
  pod(9, sway, 7, 14, hip - 5, 10, trim, paint);
  pod(12, sway, 2, 6, hip - 2, 5, brass, gold);
  turn(
    0,
    sway,
    hip,
    'z',
    [
      [3, 11],
      [6, 12, brass],
      [9, 11, dark],
      [13, 15, iron],
    ],
    10
  );
  pod(chest, sway, 24, 32, hip + 8, 13, trim, armor, 1.25);
  pod(chest, sway, 31, 38, hip + 17, 13, armor, paint);
  pod(chest - 14, sway, 14, 30, hip + 12, 20, dark, iron);
  for (const s of [-1, 1]) {
    const sy = 26 * s + sway,
      h = shoulder - s * weight * 1.5;
    const reach = s * twist;
    const a = [chest - 2 * reach, sy, h];
    const upper = -0.31 - 0.46 * reach;
    const elbow = [a[0] + 17 * Math.sin(upper), sy + s * 6, h - 17 * Math.cos(upper)];
    strut(a, elbow, 7, 5, iron, dark);
    pivot(elbow, s, 6.3);
    if (small) {
      // The Strider's low barrels swing from trunnions under its roof.
      const fx = chest + 5 - 5 * reach;
      turn(fx, sy + s * 5, h - 15, 'x', [
        [-17, 0],
        [-17, 9, iron],
        [-13, 11, brass],
        [-10, 12, skin],
        [4, 12, paint],
        [6, 13, trim],
        [11, 13, metal],
        [14, 12, brass],
        [14, 9, gold],
        [15, 8, dark],
        [16, 7, glass],
        [17, 5, glow],
        [18, 0, 0xecfff0],
      ]);
      pod(fx - 3, sy + s * 5, 14, 9, h - 4, 3, brass, paint);
      lamps.push([fx + 17, sy + s * 5, h - 15, 13]);
    } else {
      const lower = 0.61 - 0.49 * reach;
      gauntlet(elbow, [elbow[0] + 20 * Math.sin(lower), sy + 10 * s, elbow[2] - 20 * Math.cos(lower)]);
    }

    // Flared lamellar shoulder plates and high gilt eaves.
    const ex = a[0] - 1,
      ey = a[1],
      length = small ? 12 : 17;
    pod(ex, ey, 24, 21, h - 6, 11, iron, armor);
    for (let i = 0; i < 2; i++) {
      const from = [ex + 6, ey - 10 * s, h - 4 + i * 8],
        to = [ex - 1, ey + length * s, h + 2 + i * 8];
      strut(from, to, 6.1, 5.1, trim, paint);
      strut([from[0] + 5, from[1], from[2] + 2], [to[0] + 6, to[1], to[2] + 3], 1.1, 1.2, bronze, gold);
      if (!small && !i)
        for (let n = 0; n < 3; n++) {
          const tx = ex + 11 - 2 * n,
            ty = ey + s * (n * 8 - 5),
            tz = h - 7 + n * 2;
          pod(tx, ty, 3, 7.25, tz, 8, paint, brass);
          pod(tx + 2, ty, 2.2, 3.5, tz + 2, 3.5, bronze, gold);
        }
    }
    const horn = [ex - 8, ey + (length + 5) * s, h + 20];
    strut([ex, ey - 10 * s, h + 10], [ex - 4, ey + length * s, h + 14], 4.2, 3.7, trim, paint);
    strut([ex - 4, ey + length * s, h + 14], horn, 3.7, 1, bronze, gold);
    strut([ex + 4, ey - 9 * s, h + 13], [ex, ey + length * s, h + 17], 1.25, 1.2, brass, gold);
    strut([ex - 5, ey - 9 * s, h + 12], [ex - 8, ey + length * s, h + 16], 1.2, 1.1, brass, gold);
    for (let j = -1; j <= 1; j++) {
      const py = ey + s * (4 + j * 7);
      pod(ex - 2, py, 5, 4, h + 14 + j, 1.4, bronze, side ? brass : skin);
    }
    const back = chest - 19;
    pod(back, sway + s * 10, 10, 9, hip + 10, 22, trim, brass);
    for (let j = 0; j < 3; j++) pod(back - 5, sway + s * 10, 2, 6, hip + 16 + j * 4, 2, glow);
    pod(back + 1, sway + s * 10, 7, 6, hip + 32, 1.2, bronze, iron);
    pod(back + 1, sway + s * 10, 3, 3.8, hip + 33, 1.2, glass, glow);
    strut([back - 2, sway + s * 6, hip + 27], [back - 3, sway, hip + 19], 1.25, 1.6, brass, gold);
  }

  const x = chest + 15,
    y = sway,
    z = hip + 22;
  if (side) {
    // Cast guardian mask, mane, brows and loose bronze jaw ring.
    turn(
      x - 2,
      y,
      z,
      'x',
      [
        [-4, 0],
        [-4, 16, iron],
        [0, 16, bronze],
        [4, 13, brass],
        [8, 10, bronze],
        [9, 0, gold],
      ],
      12
    );
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const level = z + 7 - i * 6;
        strut([x + 4, y + 8 * s, level], [x, y + (16 - i) * s, level + 4 - i * 3], 3.9, 1.3, bronze, brass);
      }
      strut([x + 8, y + s, z + 3], [x + 9, y + 11 * s, z + 7], 2.6, 1.2, bronze, gold);
      strut([x + 9, y + 2 * s, z + 0.6], [x + 10, y + 8 * s, z + 3], 1.35, 1.8, 0xfb4a0c, 0xfff485);
      strut([x + 8, y + 7 * s, z - 3], [x + 12, y + 3 * s, z - 5], 2.8, 2.2, bronze, brass);
      strut([x + 2, y + 8 * s, z + 8], [x - 4, y + 13 * s, z + 17], 3.5, 0.7, bronze, brass);
    }
    pod(x + 11, y, 6, 9, z - 4, 4, bronze, gold);
    lamps.push([chest, y, z + 26, 10], [x + 10, y - 5, z + 2, 5], [x + 10, y + 5, z + 2, 5]);
    turn(
      x + 11,
      y,
      z - 11 - weight,
      'x',
      [
        [0, 5],
        [0, 7, bronze],
        [2, 7, brass],
        [2, 5, gold],
        [0, 5, bronze],
      ],
      12
    );
    turn(
      chest,
      y,
      z + 9,
      'z',
      [
        [0, 8],
        [3, 7, iron],
        [5, 6, brass],
        [6, 5, trim],
        [12, 4, glass],
        [21, 0, glow],
      ],
      6
    );
  } else {
    // Jade viewing slit, white cheek guard and cobalt segmented crown.
    pod(x - 1, y, 13, 21, z - 9, 17, iron, trim);
    pod(x + 5, y, 5, 16, z - 1, 5, glass, glow);
    lamps.push([x + 7, y, z + 2, 10]);
    pod(x + 6, y, 6, 11, z - 8, 6, metal, skin);
    if (small) {
      for (const [rise, width] of [
        [6, 35],
        [12, 26],
      ]) {
        const l = chest - 16,
          r = chest + 16;
        deck(
          z + rise,
          z + rise + 5,
          paint,
          [
            [l, y - width],
            [r, y - width],
            [r, y + width],
            [l, y + width],
          ],
          paint,
          0.63
        );
        pod(chest + 16, y, 2.5, width * 2, z + rise, 2.5, bronze, gold);
        for (const s of [-1, 1])
          strut(
            [r, y + s * (width - 9), z + rise + 1],
            [r + 1, y + s * (width + 3), z + rise + 5],
            1.25,
            1.3,
            brass,
            gold
          );
      }
      pod(chest, y, 26, 5, z + 17, 3, brass, gold);
    } else {
      pod(chest + 3, y, 18, 15, z + 5, 12, trim, skin);
      for (const s of [-1, 1]) {
        strut([x - 3, y, z + 10], [x - 11, y + 15 * s, z + 19], 2.2, 0.5, bronze, gold);
        strut([x + 5, y + 3 * s, z - 2], [x - 5, y + 16 * s, z + 4], 3, 4, trim, skin);
      }
      pod(x - 4, y, 4, 12, z + 10, 3, glass, glow);
      pod(chest + 2, y, 17, 4, z + 15, 5, brass, paint);
    }
  }
  return { parts, feet, lamps };
}
