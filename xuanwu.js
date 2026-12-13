'use strict';

// Xuanwu paddles with its forelimbs and steers with a bank of jade vanes.
function xuanwuModel(phase, amount = 1) {
  const { parts, turn, strut } = modelParts();
  const dark = 0x182634,
    bronze = 0x91512b,
    brass = 0xd08841,
    gold = 0xffc96e,
    edge = 0xffeca2,
    jade = 0x31928c,
    pearl = 0x7bd8bd,
    teal = 0x135761,
    cyan = 0x54ebff;
  if (phase == null) amount = 0;
  const tau = 2 * Math.PI,
    a = (phase || 0) * tau,
    drive = amount * Math.sin(a),
    reach = amount * Math.cos(a);
  const quad = (color, p, q, r, s) => parts.push([color, p, q, r], [color, p, r, s]);
  // Axial sections for the tapered dragon neck and articulated paddle sleeves.
  function sleeve(at, sections) {
    let last;
    for (const [u, r, h, z, color] of sections) {
      const ring = [];
      for (let i = 0; i < 10; i++) {
        const angle = ((i + 0.5) * tau) / 10;
        ring.push(at(u, r * Math.cos(angle), z + h * Math.sin(angle)));
      }
      if (last)
        for (let j = 0; j < 10; j++) {
          const k = (j + 1) % 10;
          quad(color, last[j], last[k], ring[k], ring[j]);
        }
      last = ring;
    }
  }

  // Gilt ribs follow the curve of the terraced carapace.
  turn(
    0,
    0,
    0,
    'z',
    [
      [2, 24],
      [4, 28, bronze],
      [9, 30, teal],
      [10, 30, gold],
      [13, 29, dark],
      [14, 30, brass],
      [15, 30, gold],
      [22, 23, jade],
      [23, 23, bronze],
      [24, 23, gold],
      [25, 18, brass],
      [25, 0, teal],
    ],
    18
  );
  for (let i = 0; i < 18; i++) {
    const angle = (i * tau) / 18,
      c = Math.cos(angle),
      s = Math.sin(angle);
    const p = (r, z, d = 0) => [r * c - d * s, r * s + d * c, z];
    strut(p(30, 14), p(23, 22.5), 1.35, 1, bronze, gold);
    strut(p(29, 15, 2), p(23, 21, 2), 0.54, 0.46, teal, pearl);
    quad(teal, p(26.6, 19, 2.4), p(24.4, 21, 2.4), p(24.4, 21, 5.5), p(26.6, 19, 5.5));
    quad(brass, p(26.3, 19.6, 3), p(25.1, 20.6, 3), p(25.1, 20.6, 4.5), p(26.3, 19.6, 4.5));
    strut(p(23, 23), p(25, 21), 1.9, 1.35, brass, gold);
    strut(p(29, 10), p(30, 13), 1.2, 1, brass, gold);
    quad(cyan, p(29.6, 10.7, 2), p(29.6, 12.6, 2), p(29.6, 12.6, 5), p(29.6, 10.7, 5));
    if (i % 2 === 0) {
      strut(p(22, 24), p(12, 29), 1.1, 1.8, brass, gold);
      strut(p(18.5, 26.4), p(18.5, 29), 1.65, 1.5, bronze, edge);
    }
  }

  // Two gimbals pivot inside a fixed equatorial band around the lens.
  turn(
    0,
    0,
    25,
    'z',
    [
      [0, 13],
      [2, 14, gold],
      [3, 12, bronze],
      [5, 11, cyan],
      [6, 10, gold],
      [6, 0, dark],
    ],
    16
  );
  turn(
    0,
    0,
    40,
    'z',
    [
      [-9, 3],
      [-7, 6, teal],
      [-4, 8, jade],
      [2, 9, cyan],
      [6, 7, cyan],
      [9, 0, 0xbaffff],
    ],
    10
  );
  function orbit(yaw, tilt, radius) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      rise = Math.sin(tilt),
      run = Math.cos(tilt);
    const at = (angle, r, h) => {
      const x = r * Math.cos(angle),
        y = r * Math.sin(angle);
      return [x * c - s * (y * run - h * rise), x * s + c * (y * run - h * rise), 40 + y * rise + h * run];
    };
    let last;
    for (let i = 0; i <= 20; i++) {
      const step = (i * tau) / 20;
      const ring = [
        at(step, radius, -0.85),
        at(step, radius, 0.85),
        at(step, radius - 1.1, 0.85),
        at(step, radius - 1.1, -0.85),
      ];
      if (last)
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4;
          quad(j === 1 ? gold : j === 0 && i % 4 ? brass : bronze, last[j], last[k], ring[k], ring[j]);
        }
      last = ring;
    }
  }
  orbit(0, 0, 15);
  orbit(0.7 + drive, 1.26, 13.2);
  orbit(-0.9 - reach, -1.15, 11.2);
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2,
      x = 14 * Math.cos(angle),
      y = 14 * Math.sin(angle);
    strut([x, y, 27], [x, y, 39], 1.1, 0.7, bronze, brass);
    strut([x, y, 39], [x, y, 42], 1.25, 1, gold, cyan);
  }

  for (const s of [-1, 1]) {
    // Stern pumps and their recessed blue outlets.
    turn(
      -20,
      15 * s,
      9,
      'x',
      [
        [-13, 0],
        [-13, 3.9, cyan],
        [-15, 4.5, teal],
        [-15, 5.7, gold],
        [-13, 6.5, bronze],
        [-10, 6.5, jade],
        [-9, 6.6, brass],
        [0, 6, dark],
      ],
      10
    );
    turn(
      -12,
      15 * s,
      21,
      'z',
      [
        [0, 5],
        [4, 5, bronze],
        [5, 5.5, gold],
        [7, 5, teal],
        [10, 5, bronze],
        [11, 5, gold],
        [11, 3, brass],
        [10, 0, dark],
      ],
      10
    );

    // The paddle digs down during the power stroke and folds inward for recovery.
    const sweep = 0.22 + 0.77 * reach;
    const cos = Math.cos(sweep),
      sin = Math.sin(sweep);
    const wrist = [18 + 15 * sin, s * (20 + 15 * cos), 6 - 3.8 * drive];
    const hand = (u, v, z) => [wrist[0] + u * cos + v * sin, wrist[1] + s * (v * cos - u * sin), wrist[2] + z];
    sleeve(
      (v, u, z) => hand(u, v, z - (v * (11 - wrist[2])) / 15),
      [
        [-18, 6, 6, 0],
        [-13, 8, 8, 0, bronze],
        [-11, 8, 8, 0, gold],
        [-10, 7, 7, 0, teal],
        [-4, 6.8, 6.8, 0, jade],
        [-3, 7.1, 7.1, 0, brass],
        [-2, 7.1, 7.1, 0, gold],
        [-1, 6.8, 6.8, 0, bronze],
        [0, 5.8, 5.8, 0, teal],
        [0, 0, 0, 0, dark],
      ]
    );
    strut(hand(0, -12, 10 + drive * 2), hand(0, -2, 7), 1.3, 0.95, brass, gold);
    for (const finger of [-1, 0, 1]) {
      const d = 3.7 * finger,
        length = finger ? 7 : 9;
      strut(hand(d, -1, 0), hand(d, length - 3, 1.5), 1.95, 1.85, bronze, gold);
      strut(hand(d, length - 3, 1.5), hand(d, length, -3), 1.85, 0.28, brass, edge);
    }

    // A travelling wave pitches the overlapping blades on either side of the shell.
    for (let i = 0; i < 5; i++) {
      const x = 6 - i * 5,
        y = 28 - i * i * 0.38;
      const wave = amount * Math.sin(a - i * 0.58);
      const blade = (dx, dy, dz) => [
        x + dx - dy * (0.62 + 0.15 * i + 0.22 * wave),
        s * (y + dy),
        10 + dz + dy * 0.36 * wave,
      ];
      const root = blade(0, -3, 0),
        tip = blade(-1, 13, -2);
      const l = blade(-4, 6, 0),
        r = blade(4, 8, 0),
        ridge = blade(0, 6, 2);
      parts.push([teal, root, l, ridge], [jade, root, ridge, r], [jade, l, tip, ridge], [pearl, ridge, tip, r]);
      strut(root, tip, 1.1, 0.34, bronze, gold);
    }
    // The three steering fins flare upward behind the pumps.
    for (let i = 0; i < 3; i++) {
      let previous;
      for (let j = 0; j <= 5; j++) {
        const f = j / 5;
        const x = -22 - f * (30 - 4 * i),
          y = s * (4 + 7 * i) * (1 + 0.4 * f) + f * 4 * drive;
        const z = 10 + f * (12 - 4 * i + 4 * reach) + 4 * Math.sin(f * Math.PI);
        const w = 3.7 * (1 - f ** 3);
        const rib = [
          [x, y - s * w, z - w],
          [x, y - s * w * 0.6, z - w * 0.35],
          [x, y, z + w],
          [x, y + s * w, z + w * 0.7],
        ];
        if (previous)
          for (let k = 0; k < 3; k++)
            quad([gold, teal, jade][k], previous[k], rib[k], rib[k + 1], previous[k + 1]);
        previous = rib;
      }
    }
  }

  // Yaw and nod the long neck under the rigid shell. Antlers and beard
  // trail further behind the muzzle as the stroke reaches full extension.
  const head = (x, y, z) => [x, y + (x - 19) * 0.11 * drive, z + (x - 19) * 0.06 * reach];
  sleeve(head, [
    [15, 12, 6, 12],
    [23, 11, 8, 13, teal],
    [25, 11, 9, 14, gold],
    [29, 9, 8, 14, bronze],
    [32, 10, 9, 15, teal],
    [35, 10, 9, 15, jade],
    [39, 9, 7, 14, bronze],
    [44, 6, 4, 14, dark],
    [49, 6, 3.8, 14, brass],
    [52, 6, 4, 14, gold],
    [54, 4, 3, 14, bronze],
    [54, 0, 0, 14, brass],
  ]);
  strut(head(30, 0, 23), head(47, 0, 18), 1.75, 0.7, teal, gold);
  strut(head(37, 0, 9), head(51, 0, 8), 4, 2.5, bronze, teal);
  for (const s of [-1, 1]) {
    strut(head(38, 9 * s, 17), head(45, 5 * s, 16), 2.4, 0.8, cyan);
    strut(head(39, 11 * s, 17), head(42, 8 * s, 16), 1, 0.35, teal, dark);
    strut(head(36, 10 * s, 20), head(45, 5 * s, 18), 1.9, 1.35, brass, gold);
    strut(head(33, 6 * s, 20), head(25, 11 * s, 24), 2.1, 1.6, bronze, gold);
    strut(head(25, 11 * s, 24), head(19, 13 * s, 30), 1.6, 0.15, gold, edge);
    strut(head(28, 9 * s, 23), head(26, 8 * s, 29), 1.25, 0.1, gold, edge);
    strut(head(36, 6 * s, 20), head(31, 4 * s, 24), 1.1, 0.6, teal, pearl);
    strut(head(50, 2 * s, 18), head(54, 2 * s, 16), 0.9, 0.6, dark);
    strut(head(49, 4 * s, 13), head(49, 4 * s, 9), 1.35, 0.18, edge);
    strut(head(50, 4 * s, 14), head(46, 12 * s, 12), 1, 0.7, brass, gold);
    strut(head(46, 12 * s, 12), head(38, (15 + drive) * s, 15), 0.7, 0.1, gold);
    strut(head(47, 3 * s, 9), head(42, 5 * s, 2), 1.6, 0.8, bronze, gold);
    strut(head(42, 5 * s, 2), head(36, 4 * s + 3 * drive, 5), 0.8, 0.18, jade, pearl);
    for (let i = 0; i < 3; i++) {
      const scale = 31 + 4 * i;
      strut(head(scale, 7 * s, 15), head(scale - 7, (12 + reach) * s, 10 + i), 2.25, 0.1, jade, gold);
    }
  }
  return { parts, feet: [] };
}
