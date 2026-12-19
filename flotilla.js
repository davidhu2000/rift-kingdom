'use strict';

function shanheMount(r) {
  const { legend, parts, turn, pod, strut, tube, lamps, hip, swing, sway, amount, paint, trim, metal } = r;
  const gold = 0xffca62,
    bronze = 0xa36127,
    ivory = 0xfff4ce,
    jade = 0x54ebff;
  const z = hip - 40;
  const quad = (color, a, b, c, d) => parts.push([color, a, b, c], [color, a, c, d]);

  if (legend === 1) {
    const leaf = 0x128875,
      mint = 0x73e7bc;
    turn(
      0,
      0,
      z,
      'z',
      [
        [-9, 0],
        [-9, 10, trim],
        [-7, 15, jade],
        [-3, 17, leaf],
        [-1, 17, gold],
        [0, 15, paint],
        [0, 0, leaf],
      ],
      12
    );
    // Two whorls open in sequence. Each fluted petal curls up at the rim,
    // with a luminous rib running to the tip of the outer whorl.
    for (const inner of [false, true]) {
      const veins = inner ? [gold, ivory, 0xc1f4dd, ivory] : [leaf, mint, jade, leaf];
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * (i + (inner ? 0.5 : 0));
        const c = Math.cos(a),
          s = Math.sin(a);
        const lift = inner ? swing * c + sway * s : sway * c - swing * s;
        const reach = (inner ? 25 : 33) + amount * 3 - lift * 0.75;
        const height = (inner ? 16 : 10) - amount * 3 + 3 * lift;
        let row;
        for (const [t, width] of [
          [0, 3],
          [0.37, 8],
          [0.66, 10],
          [0.87, 6],
          [1, 0],
        ]) {
          const radial = 10 + (reach - 10) * t;
          const next = [-1, -0.14, 0, 0.14, 1].map(k => {
            const span = k * width * (inner ? 0.8 : 1);
            const curl = (k * k - Math.abs(k) * 0.63 + 0.25) * width * 0.65;
            return [c * radial - s * span, s * radial + c * span, z - (inner ? 3 : 7) + height * t * t * t + curl];
          });
          if (row) for (let j = 0; j < 4; j++) quad(veins[j], row[j], next[j], next[j + 1], row[j + 1]);
          row = next;
        }
      }
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        c = Math.cos(a),
        s = Math.sin(a);
      const top = z + 7 + swing * c + sway * s;
      tube([c * 14, s * 14, z - 1], [c * 19, s * 19, top], 0.8, 0.65, gold, 4);
      turn(
        c * 19,
        s * 19,
        top,
        'z',
        [
          [-1, 0],
          [1, 1.8, gold],
          [3, 0, 0xffaf45],
        ],
        4
      );
      if (i % 2 === 0) lamps.push([c * 20, s * 20, top, 6]);
    }
    return;
  }

  // Shen Bo's hull sweeps up at both ends. Shared cross-sections keep the
  // gilded gunwale, lacquered planks and keel aligned through the curves.
  const wood = 0x974721,
    red = 0xd63c21,
    ink = 0x26223a;
  const stations = [
    [-49, 10, 9],
    [-36, 14, 2],
    [-21, 16, 0],
    [19, 16, 0],
    [35, 11, 4],
    [44, 6, 10],
  ];
  const bands = [gold, paint, wood, bronze, trim];
  let prev;
  for (const [x, width, rise] of stations) {
    const h = z + rise - 1;
    const next = [-1, 1].map(s => {
      const y = width * s;
      return [
        [x, y, h + 1],
        [x, y, h - 1],
        [x, y * 0.96, h - 4],
        [x, y * 0.75, h - 7],
        [x, y * 0.61, h - 8],
        [x, 0, h - 10],
      ];
    });
    if (prev) {
      quad(wood, prev[0][0], prev[1][0], next[1][0], next[0][0]);
      for (const side of [0, 1]) {
        const a = prev[side],
          b = next[side];
        for (let i = 0; i < bands.length; i++) quad(bands[i], a[i], a[i + 1], b[i + 1], b[i]);
        strut(a[0], b[0], 1.1, 1.1, gold);
      }
    }
    if (x === -49 || x === 44)
      for (let i = 0; i < 5; i++) quad(bronze, next[0][i], next[0][i + 1], next[1][i + 1], next[1][i]);
    prev = next;
  }
  for (let i = -3; i <= 3; i++) {
    const a = i * 6,
      h = z + 0.15;
    quad(bronze, [a - 0.55, -15, h], [a + 0.55, -15, h], [a + 0.55, 15, h], [a - 0.55, 15, h]);
  }

  // Carved dragon with a pearl on its brow, swept antlers and split whiskers.
  strut([38, 0, z + 3], [48, 0, z + 15], 6, 7, red, gold);
  pod(49, 0, 16, 16, z + 10, 12, bronze, gold);
  pod(58, 0, 16, 12, z + 10, 6, gold, 0xffdf78);
  strut([50, 0, z + 9], [64, 0, z + 5 + sway], 4, 2.4, red, gold);
  turn(
    51,
    0,
    z + 22,
    'z',
    [
      [-1, 4.8],
      [1, 4.3, trim],
      [2, 3.2, gold],
      [4, 2.2, jade],
      [4.5, 0, ivory],
    ],
    7
  );
  lamps.push([51, 0, z + 25, 9]);
  strut([45, 0, z + 20], [33, 0, z + 25 + sway], 3, 0.5, red, gold);
  for (const s of [-1, 1]) {
    strut([50, s * 5, z + 20], [35, s * 11, z + 28], 2.7, 0.4, gold, ivory);
    strut([42, s * 8, z + 24], [41, s * 11, z + 30], 1.6, 0.4, gold, ivory);
    strut([55, s * 6, z + 18], [42, s * 10, z + 22], 2, 2.5, red, gold);
    strut([53, s * 7, z + 15], [57, s * 7, z + 17], 1.9, 0.9, ink);
    strut([53, s * 8, z + 15], [56, s * 8, z + 17], 1, 0.6, jade);
    strut([62, s * 3, z + 15], [64, s * 3, z + 16], 1.2, 0.8, ink);
    const lip = [63, s * 5, z + 12],
      curl = [60, s * 15, z + 11 + s * sway];
    strut(lip, curl, 1, 0.85, gold);
    strut(curl, [48, s * 18, z + 8 + 2 * s * swing], 0.85, 0.3, ivory);
    for (let i = 0; i < 3; i++) {
      const root = [47 - i * 3, s * 6, z + 16 - i * 4];
      const point = [32 - i * 4, s * 13, z + 19 - i * 5 + s * sway];
      parts.push([red, root, point, [root[0] - 3, s * 10, root[2] - 5]]);
      strut(root, point, 1, 0.4, gold);
    }
    // Twin propulsion bells trail the stern. The flares echo the pilot's surf stance.
    const py = s * 13,
      pz = z + 1;
    turn(
      -42,
      py,
      pz,
      'x',
      [
        [-14 - 9 * amount + s * 2 * swing, 0],
        [-6, 3.3, jade],
        [-6, 5, gold],
        [-3, 5.5, trim],
        [5, 5.5, paint],
        [7, 5.5, gold],
        [15, 2, metal],
        [15, 0, ink],
      ],
      6
    );
    lamps.push([-50, py, pz, 9 + amount * 5]);
    strut([-44, 7 * s, z + 7], [-58, 9 * s, z + 18 + s * swing], 2.8, 0.8, gold, ivory);
    parts.push([paint, [-58, 9 * s, z + 18 + s * swing], [-42, 8 * s, z + 5], [-50, s * 15, z + 3]]);
  }
}
