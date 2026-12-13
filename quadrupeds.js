'use strict';

// Scorpion trots on diagonal pairs. Aegir and Siphon alternate two supporting tripods.
function quadrupedModel(type, phase, amount = 1) {
  const { parts, pod, turn, strut } = modelParts();
  const { paint, trim, skin, metal, brass, glow } = hullFinishes[1];
  const dark = 0x231f29,
    bronze = 0xb16b2c;
  const spider = type === 'leech',
    turtle = type === 'aegir',
    tiger = type === 'strider';
  const feet = [],
    tau = Math.PI * 2;
  if (phase == null) phase = amount = 0;
  const duty = turtle ? 0.6 : tiger ? 0.55 : 0.5;
  const stance = spider ? 28 : tiger ? 20 : 22;
  const spread = turtle ? 21 : 25;
  const z = -amount * Math.cos(phase * 2 * tau) * (turtle ? 1.3 : 1.9);
  const sway = amount * Math.sin(phase * tau) * (turtle ? 1.8 : 1.1);
  const mix = (a, b, t) => a.map((p, i) => p + (b[i] - p) * t);

  // Solve both links against the planted foot. Pick the bend plane with the
  // elbow pointing out on the cat and tortoise and up on the long-legged spider.
  function joint(root, foot, pole, thigh, shin) {
    const d = foot.map((v, i) => v - root[i]);
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const square = dot(d, d);
    const along = (square + thigh * thigh - shin * shin) / (2 * square);
    const planar = dot(d, pole) / square;
    const bend = pole.map((v, i) => v - planar * d[i]);
    const height = Math.sqrt(Math.max(0, thigh * thigh - along * along * square) / dot(bend, bend));
    return root.map((v, i) => v + along * d[i] + height * bend[i]);
  }
  for (const side of [-1, 1])
    for (const row of tiger ? [-1, 1] : [-1, 0, 1]) {
      const pair = tiger ? row : row === 0 ? -1 : 1;
      const t = (phase + (side === pair ? 0 : 0.5)) % 1;
      const swing = Math.max(0, (t - duty) / (1 - duty));
      // Cancel the chassis travel during stance. Ease back into contact at
      // matching velocity so that a foot never jabs forward on touchdown.
      const step = amount * walkerGaits[type].stride * (duty / 2 - t + swing * swing * (3 - 2 * swing));
      const lift = amount * Math.sin(Math.PI * swing) ** 2;
      const x = row * stance + step;
      const y = side * ((row ? spread : spider ? 46 : 43) + lift * 2);
      const h = lift * (turtle ? 9 : 12);
      feet.push([x, y, h]);
      if (spider) {
        const root = [row * 17, side * 14 + sway, z + 24],
          foot = [x, y, h];
        const knee = joint(root, foot, [row * 1.1, side, 1.9], 22, 35);
        const cuff = mix(knee, foot, 0.48);
        strut(root, knee, 4, 2.6, dark, metal);
        strut(mix(root, knee, 0.25), mix(root, knee, 0.83), 4, 3.5, trim, paint);
        strut(knee, foot, 3.6, 0, skin, bronze);
        strut(knee, cuff, 3.8, 3.1, bronze, brass);
        strut(mix(knee, cuff, 0.07), mix(knee, cuff, 0.9), 4, 3.35, trim, paint);
        pod(knee[0], knee[1], 8, 8, knee[2] - 2, 6, skin, brass);
        continue;
      }
      const root = [row * 17, side * (row ? 18 : 22) + sway, z + (turtle ? 30 : 39)];
      const ankle = [x, y, h + 5];
      const knee = tiger
        ? joint(root, ankle, [-row * 0.65, side, 0], 21, 21)
        : joint(root, ankle, [row * 0.95, side, 0.25], 18, 18);
      strut(root, knee, 7, 5.5, dark, metal);
      strut(knee, ankle, 5.8, 4.6, skin, metal);
      strut(mix(knee, ankle, 0.42), mix(knee, ankle, 0.85), 5.9, 5.3, trim, paint);
      strut(mix(root, knee, 0.28), knee, 7.5, 6.2, trim, paint);
      strut(mix(root, knee, 0.82), mix(root, knee, 0.93), 6.7, 6.6, bronze, brass);
      turn(
        ...knee,
        'y',
        [
          [4 * side, 5],
          [7 * side, 5, skin],
          [8 * side, 4, brass],
          [8 * side, 2, dark],
          [9 * side, 0, bronze],
        ],
        8
      );
      pod(x, y, turtle ? 12 : 15, 12, h, 8, dark, skin);
      for (const toe of [-2.6, 2.6]) pod(x + (turtle ? 5 : 6), y + toe, 6, 4.6, h, 5, bronze, brass);
    }
  if (spider) {
    pod(0, sway, 53, 32, z + 17, 13, dark, skin);
    pod(24, sway, 20, 17, z + 20, 11, trim, paint);
    // Energy pearl and its bronze cradle.
    turn(
      -7,
      sway,
      z + 45,
      'z',
      [
        [-21, 2],
        [-17, 13, 0x480e7c],
        [-9, 19, 0x7812d9],
        [1, 21, 0xbf36ff],
        [11, 18, 0x7e1dde],
        [17, 12, 0xbb51ff],
        [20, 6, 0xe483ff],
        [21, 0, 0xf5caff],
      ],
      14
    );
    for (let i = 0; i < 4; i++) {
      const spark = (offset, h) => {
        const a = (i * tau) / 4 + offset;
        const radius = Math.sqrt(21.7 ** 2 - h * h);
        return [-7 + radius * Math.cos(a), sway + radius * Math.sin(a), z + 45 + h];
      };
      const bend = spark(0.15, 6),
        hook = spark(-0.17, 3);
      strut(spark(-0.35, 16), bend, 0.42, 0.85, 0xff94ff);
      strut(bend, hook, 0.85, 0.8, 0xffddff);
      strut(hook, spark(0.3, -10), 0.8, 0.3, 0xffa3ff);
    }
    for (const side of [-1, 1]) {
      const base = [9, sway + side * 12, z + 24],
        elbow = [-6, sway + side * 23, z + 42],
        tip = [-24, sway + side * 14, z + 57];
      strut(base, elbow, 5.2, 4, bronze, paint);
      strut(elbow, tip, 4.2, 2, trim, paint);
      strut(mix(elbow, tip, 0.22), mix(elbow, tip, 0.32), 4.2, 4, bronze, brass);
      strut([25, sway + side * 6, z + 22], [40, sway + side * 4, z + 13], 3.1, 0.6, bronze, brass);
      strut([34, sway + side * 2, z + 27], [31, sway + side * 8, z + 29], 1.8, 1.3, glow);
      strut([30, sway + side * 4, z + 30], [16, sway + side * 10, z + 37], 2.2, 0.8, bronze, brass);
    }
    return { parts, feet };
  }
  if (turtle) {
    turn(-3, sway, z, 'z', [
      [21, 0],
      [23, 24, dark],
      [29, 33, skin],
      [35, 33, bronze],
      [39, 28, brass],
      [40, 0, trim],
    ]);
    // Tile the dome with a crown, six inner scales and twelve outer ones.
    for (let q = -2; q <= 2; q++)
      for (let r = -2; r <= 2; r++) {
        if (Math.abs(q + r) > 2) continue;
        function shell(i, radius, rise) {
          const a = (tau * i) / 6;
          const x = 8.7 * (1.5 * q + Math.cos(a) * radius);
          const y = 8 * (Math.sqrt(3) * (r + q * 0.5) + Math.sin(a) * radius);
          return [x - 3, y + sway, z + 60 + rise - 0.018 * (x * x + y * y)];
        }
        const center = shell(0, 0, 2.3);
        for (let i = 0; i < 6; i++) {
          const a = shell(i, 1, 0),
            b = shell(i + 1, 1, 0),
            c = shell(i, 0.88, 1.5),
            d = shell(i + 1, 0.88, 1.5);
          parts.push([bronze, a, b, c], [brass, c, b, d], [paint, c, d, center]);
        }
      }
    pod(-3, sway, 12, 12, z + 61, 2, bronze, brass);
    pod(-3, sway, 8, 8, z + 63, 1, trim, paint);
    pod(-3, sway, 4, 4, z + 64, 1, glow);
    turn(
      30,
      sway,
      z + 19,
      'x',
      [
        [0, 9],
        [5, 12, bronze],
        [10, 12, brass],
        [11, 10, dark],
        [12, 9, glow],
        [13, 4, 0xf46a11],
        [13, 0, glow],
      ],
      6
    );
  } else {
    pod(-1, sway, 62, 34, z + 23, 22, dark, skin);
    for (const side of [-1, 1]) {
      const y = sway + side * 21;
      turn(
        17,
        y,
        z + 42,
        'x',
        [
          [-41, 0],
          [-41, 9, metal],
          [-39, 10, bronze],
          [-37, 10, glow],
          [-33, 11, skin],
          [4, 11, skin],
          [7, 11, bronze],
          [9, 10, brass],
          [10, 9, dark],
          [11, 8, glow],
          [11, 6, glow],
          [10, 4, skin],
          [12, 3, glow],
          [12, 0, glow],
        ],
        10
      );
      for (const x of [-17, -5, 7, 19]) pod(x, y, 14, 19, z + 47 + x * 0.06, 7, bronze, paint, 0.76);
      pod(-1, sway + side * 8, 52, 15, z + 42, 14, trim, paint);
      for (const x of [-12, 2, 16]) pod(x, sway + side * 9, 2, 11, z + 55, 1.4, trim);
    }
    pod(-3, sway, 41, 11, z + 54, 5, skin, bronze);
    pod(-3, sway, 39, 7, z + 58, 3, dark);
    strut([12, sway, z + 59], [4, sway, z + 65], 2, 1.7, bronze, brass);
    strut([4, sway, z + 65], [-16, sway, z + 63], 1.7, 2, bronze, brass);
    strut([-16, sway, z + 63], [-19, sway, z + 59], 2, 2, bronze, brass);
    pod(-29, sway, 8, 24, z + 26, 18, skin, dark);
    for (const dz of [30, 35, 40]) pod(-33, sway, 3, 17, z + dz, 2, glow);
  }
  // A gilded mask, amber eye slits and swept brows over the snout.
  const front = turtle ? 37 : 32;
  const height = z + (turtle ? 39 : 35);
  pod(front - 4, sway, 22, 24, height - 10, 17, skin, dark);
  pod(front - 6, sway, 24, 24, height + 5, 7, trim, paint, 0.75);
  pod(front + 9, sway, 12, 12, height - 6, 8, bronze, brass);
  pod(front + 13, sway, 6, 9, height - 4, 5, dark, skin);
  strut([front - 11, sway, height + 12], [front + 6, sway, height + 7], 2.5, 1.2, bronze, brass);
  for (const side of [-1, 1]) {
    strut([front + 9, sway + side * 2, height + 1], [front + 6, sway + side * 11, height + 5], 1.8, 2, glow);
    strut(
      [front + 8, sway + side * 2, height + 4],
      [front - 4, sway + side * 13, height + 10],
      1.9,
      2.4,
      bronze,
      brass
    );
    strut([front + 12, sway + side * 4, height - 4], [front + 11, sway + side * 5, height - 12], 1.9, 0.7, brass);
    strut(
      [front + 5, sway + side * 10, height + 5],
      [front - 9, sway + side * 15, height + (turtle ? 19 : 10)],
      2.6,
      0.9,
      bronze,
      brass
    );
    strut([front + 8, sway + side * 6, height - 4], [front - 6, sway + side * 13, height - 1], 1.9, 2.9, bronze, brass);
  }
  return { parts, feet };
}
