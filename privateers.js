'use strict';

const privateerTypes = ['caravan', 'corsair', 'chimera', 'ram', 'fox', 'barrage'];

// Split, gold-edged pennants also fly on commandeered chassis.
function warPennant({ parts, strut }, x, y, z) {
  const { brass, paint, skin, glow } = hullFinishes[2];
  const tip = [x, y, z + 19];
  strut([x, y, z - 4], tip, 1.2, 0.7, brass);
  strut(tip, [x, y, z + 22], 1.6, 0, glow);
  const a = [x, y, z + 18],
    b = [x, y, z + 7],
    fold = [x - 7, y + 5, z + 16],
    hem = [x - 7, y + 5, z + 5],
    notch = [x - 10, y + 4, z + 10];
  parts.push(
    [paint, a, b, fold],
    [paint, fold, b, hem],
    [skin, fold, hem, notch],
    [0xffefd2, fold, notch, [x - 15, y + 1, z + 14]],
    [brass, hem, notch, [x - 15, y + 1, z + 3]]
  );
  strut(a, fold, 0.7, 0.7, brass);
  strut(b, hem, 0.7, 0.7, skin);
}

function privateerHull(type, part, mesh, wheel, disc, vents, lamps) {
  const { parts, pod, deck, turn, strut } = mesh;
  const { skin, paint, trim, metal, brass, glass, glow } = hullFinishes[2];
  const coal = 0x111824,
    iron = 0x364454,
    ivory = 0xffefd2,
    copper = 0xa56b32;
  const sides = [-1, 1];

  if (part === 'upper') {
    disc(0, 0, 23, 16, 4, coal, metal);
    disc(0, 0, 27, 13, 3, brass, trim);
    if (type === 'chimera') {
      // Salvaged porcelain coil gun to port, square iron rocket battery to starboard.
      pod(-6, 0, 37, 35, 29, 12, trim, paint, 0.74);
      pod(-11, -11, 28, 19, 32, 12, glass, ivory);
      for (let i = 0; i < 4; i++) pod(-20 + 5 * i, -12, 2.5, 11, 43, 2, iron, glass);
      turn(8, -11, 36, 'x', [
        [-20, 0],
        [-20, 8, iron],
        [-7, 8, ivory],
        [-6, 6, brass],
        [17, 5, glass],
        [18, 8, brass],
        [29, 8, ivory],
        [31, 7, brass],
        [31, 5, coal],
        [32, 4, glow],
        [32, 0, glow],
      ]);
      for (let i = 0; i < 3; i++) {
        const x = 5 + i * 7;
        turn(
          x,
          -11,
          36,
          'x',
          [
            [0, 5],
            [0, 7, brass],
            [3, 7, metal],
            [3, 5, glow],
          ],
          8
        );
      }
      vents.push([40, -11, 36]);
      pod(0, 16, 33, 23, 30, 20, skin, metal, 0.98);
      for (const x of [-13, 9]) pod(x, 16, 5, 25, 28, 24, trim, paint, 0.98);
      for (let i = 0; i < 4; i++) {
        pod(-2, 8 + i * 5, 12, 2.8, 50, 1, coal, iron);
        pod(-2, 27, 12, 2, 33 + i * 4, 2, metal, brass);
      }
      pod(17, 16, 3, 22, 30, 20, coal);
      for (const y of [11, 21])
        for (const z of [35, 45]) {
          turn(
            18,
            y,
            z,
            'x',
            [
              [0, 4.2],
              [2, 4.2, brass],
              [2, 3.3, coal],
              [5, 1, paint],
              [6, 0, 0xffaf45],
            ],
            8
          );
        }
      vents.push([23, 16, 40]);
      disc(-5, 1, 41, 6, 3, copper, brass);
      disc(-5, 1, 44, 4, 2, glass, glow);
      strut([8, 0, 35], [21, 0, 33], 5, 2, iron, brass);
    } else {
      // Nine fire arrows. A canted cradle keeps the tips clear of the driver's roof.
      pod(-1, 0, 26, 30, 29, 6, trim, metal);
      for (const s of sides) {
        strut([-12, 13 * s, 29], [8, 13 * s, 43], 3, 2, brass);
        strut([-30, 19 * s, 30], [13, 19 * s, 46], 3.4, 3, trim, paint);
        strut([-9, 17 * s, 30], [-14, 21 * s, 43], 3, 1.4, brass);
      }
      for (const y of [-11, 0, 11])
        for (const h of [-8, 0, 8]) {
          strut([-31, y, 29 + h], [16, y, 46 + h], 4.4, 4.4, coal, iron);
          strut([-27, y, 30 + h], [-22, y, 32 + h], 4.9, 4.9, copper, brass);
          strut([10, y, 44 + h], [16, y, 46 + h], 4.9, 4.9, trim, paint);
          strut([15, y, 46 + h], [18, y, 47 + h], 3.5, 3.5, ivory);
          strut([18, y, 47 + h], [24, y, 49 + h], 4, 0.15, copper, 0xffaf45);
        }
      for (const x of [-16, 0]) {
        strut([x, -17, 53 + x * 0.36], [x, 17, 53 + x * 0.36], 2, 2, copper, brass);
        for (const s of sides) strut([x, 17 * s, 53 + x * 0.36], [x + 4, 17 * s, 33 + x * 0.36], 2, 2, brass);
      }
      vents.push([24, 0, 49], [24, 11, 49]);
    }
    return;
  }

  if (type === 'corsair' || type === 'fox') {
    const fox = type === 'fox';
    // Long dorsal spine with a dark belly and a luminous port along each skid.
    const bow = [
      [-37, -9],
      [-7, -16],
      [24, -9],
      [52, 0],
      [24, 9],
      [-7, 16],
      [-37, 9],
    ];
    deck(1, 7, coal, bow, glow);
    deck(7, 17, trim, bow, paint, 0.83);
    strut([12, 0, 19], [53, 0, 8], 7, 0.6, metal, paint);
    strut([14, 0, 25], [50, 0, 10], 2, 0.3, skin, brass);
    for (const s of sides) {
      const y = 18 * s;
      strut([-23, 6 * s, 12], [-30, y, 12], 6, 7, skin, metal);
      turn(-24, y, 12, 'x', [
        [-13, 0],
        [-13, 5, glow],
        [-13, 8, brass],
        [-10, 8, coal],
        [-9, 9, glow],
        [4, 9, trim],
        [5, 9, brass],
        [11, 7, paint],
        [17, 1, metal],
      ]);
      vents.push([-37, y, 12]);
      if (fox) {
        // Five swept vanes and two sensor ears give Mist Fox its forked silhouette.
        for (let j = 0; j < 2; j++) {
          const root = [-7 + j * 15, (12 + j * 4) * s, 16],
            elbow = [-22 + 15 * j, (22 + j * 11) * s, 23],
            tip = [-49 + j * 11, (25 + 15 * j) * s, 24 - j * 10];
          strut(root, elbow, 7, 5, trim, paint);
          strut(elbow, tip, 5, 0.2, glass, glow);
          strut([elbow[0] + 2, elbow[1], 25], [tip[0] + 7, tip[1], tip[2] + 1], 2.8, 0.3, metal, ivory);
        }
        strut([1, 7 * s, 22], [-12, 18 * s, 41], 6, 0.45, glass, brass);
        strut([29, 5 * s, 13], [16, 14 * s, 18], 2, 3, glass, glow);
        lamps.push([21, 11 * s, 18]);
      } else {
        // Forked brass harpoons, each fed by a forward winch.
        strut([-14, y, 10], [16, y, 10], 5, 3, metal, paint);
        disc(8, y, 10, 8, 6, iron, brass);
        disc(8, y, 16, 4, 2, glass, glow);
        strut([8, y, 12], [49, y, 12], 2.4, 1.6, iron, brass);
        for (const k of sides) strut([36, y + k * 7, 12], [52, y, 12], 1.7, 0.7, copper, ivory);
        strut([-9, y, 17], [-35, 30 * s, 27], 6, 0.4, trim, paint);
        for (let i = 0; i < 3; i++) {
          const x = -14 - i * 5;
          strut([x, y + i * 3 * s, 23 + i], [x - 1, y + (7 + i * 2) * s, 21 + i], 1.3, 0.7, skin, brass);
        }
        lamps.push([8, y, 19]);
      }
    }
    pod(0, 0, 29, 20, 16, 12, glass, glow, 0.53);
    pod(-8, 0, 21, 21, 19, 10, metal, skin, 0.72);
    if (fox) {
      strut([-7, 0, 24], [-29, 0, 35], 6, 4, trim, paint);
      strut([-29, 0, 35], [-46, 0, 35], 4, 0.2, glass, glow);
      strut([13, 0, 29], [23, 0, 18], 2, 1.4, brass);
    } else {
      // Helmet and shoulder guards of the exposed boarding pilot.
      disc(-7, 0, 27, 7, 7, glass, glow);
      disc(-7, 0, 33, 10, 2, trim, brass);
      turn(
        -7,
        0,
        35,
        'z',
        [
          [0, 10],
          [5, 3, paint],
          [7, 0, brass],
        ],
        8
      );
      for (const s of sides) strut([-7, 10 * s, 25], [11, 9 * s, 18], 4, 2, iron, ivory);
      warPennant(mesh, -24, -3, 20);
    }
    return;
  }

  const caravan = type === 'caravan',
    ram = type === 'ram';
  const [span, len] = treadSizes[type] || [20, 78];
  pod(-1, 0, len, 43, 6, 13, coal, metal);
  pod(-1, 0, len, 42, 17, 6, trim, paint);
  for (const s of sides) {
    const y = s * span;
    if (treadSizes[type]) {
      pod(-1, y, len, 16, 1, 15, coal, iron, 1);
      for (let j = 0; j < 4; j++) wheel((j - 1.5) * len * 0.24, y + s * 3, 9, 9.25, 6, s);
      pod(0, y, len, 17, 16, 4, metal, coal);
      for (let j = -2; j <= 2; j++) {
        const x = (j * len) / 5;
        pod(x, y, len / 5 - 1, 17, 19, 5, skin, !caravan && s === -1 ? ivory : paint);
        pod(x + 2, y, 2.6, 16, 23, 2, brass);
      }
    } else {
      for (const x of ram ? [-31, -9, 13] : [-30, -9, 24]) {
        wheel(x, y - s * 3, 11, 11, 12, s);
        pod(x, y + 3 * s, 21, 14, 21, 4, iron, paint);
        pod(x, y + 9 * s, 12, 2, 22, 3, brass);
      }
    }
    pod(37, 14 * s, 5, 9, 12, 6, brass, glow);
    pod(-40, 14 * s, 4, 9, 11, 5, iron, 0xffaf45);
  }
  if (caravan) {
    // Keel and gold gunwales. The rig opens its battens as the fortress rolls.
    pod(0, 0, 89, 47, 20, 6, skin, brass);
    pod(-1, 0, 85, 45, 25, 3, trim, iron);
    for (const s of sides) {
      const y = 21 * s;
      strut([-31, y, 28], [24, y, 28], 2.8, 2.8, trim, brass);
      strut([24, y, 28], [43, 8 * s, 36], 3, 1.7, paint, brass);
      for (const x of [-28, 22]) {
        pod(x, y, 7, 7, 26, 7, brass, glow);
        lamps.push([x, y, 33]);
      }
    }
    const open = part === '' ? 1 : part / 4;
    bannerSail(mesh, -39, 1, 29, 19, 10 + 5 * open);
    bannerSail(mesh, -18, 2, 37, 40, 17 + 11 * open);
    pod(21, 0, 22, 28, 27, 6, iron, metal);
    pod(21, 0, 23, 28, 32, 5, glass, glow);
    for (const s of sides) {
      const y = s * 14;
      for (const x of [12, 18, 24, 30]) pod(x, y, 2.4, 3, 31, 8, copper, brass);
      for (const x of [-27, -9]) {
        disc(x, y, 27, 6, 4, iron, brass);
        disc(x, y, 31, 4, 3, glass, glow);
      }
    }
    for (const y of [-11, -6, 0, 6, 11]) pod(32, y, 3, 2, 31, 7, copper, brass);
    // Raised hips and a jade tiled roof match the citadel's gatehouse.
    for (const s of sides) {
      const eave = i => [21 + i * 3.5, 17 * s, 37 + (i / 4) ** 4 * 4];
      const ridge = i => [21 + i * 2.8, 0, 44];
      for (let i = -4; i < 4; i++) {
        const a = ridge(i),
          b = ridge(i + 1),
          c = eave(i + 1),
          d = eave(i);
        parts.push([glass, a, b, c], [glass, a, c, d]);
        strut(c, d, 1.2, 1.2, brass);
        strut(a, d, 0.7, 0.7, skin);
      }
      strut(ridge(4), eave(4), 0.8, 1.1, brass);
    }
    strut([8, 0, 44], [34, 0, 44], 1.4, 1.4, brass);
    pod(37, 0, 11, 12, 27, 4, trim, paint);
    strut([34, 0, 28], [48, 0, 31], 5, 2, copper, brass);
    for (const s of sides) strut([46, 2 * s, 31], [35, 11 * s, 40], 3, 0.2, trim, ivory);
  } else if (ram) {
    // Hinged V-plow, flanked by a pair of curling ivory horns.
    pod(-8, 0, 32, 37, 22, 9, iron, metal);
    pod(-7, 0, 30, 35, 30, 11, glass, glow, 0.75);
    pod(-8, 0, 32, 37, 40, 4, brass, paint);
    for (const s of sides) {
      strut([-18, 0, 44], [-9, 12 * s, 44], 1.5, 1.5, iron);
      strut([-9, 12 * s, 44], [0, 0, 44], 1.5, 1.5, iron);
    }
    for (const y of [-4, 0, 4]) strut([-14, y, 44], [-4, y, 44], 1.6, 0.2, metal, ivory);
    pod(-33, 0, 13, 41, 20, 8, coal, metal);
    for (let j = -2; j <= 2; j++) pod(-33, j * 7, 8, 4, 28, 2, coal);
    strut([14, 0, 22], [47, 0, 23], 6, 4, copper, brass);
    for (const s of sides) {
      const y = s * 30;
      strut([0, 14 * s, 27], [32, y, 14], 5, 6, coal, brass);
      strut([44, 0, 15], [31, 34 * s, 15], 9, 8, trim, paint);
      strut([47, 0, 23], [34, 34 * s, 23], 3, 3, metal, brass);
      for (let i = 0; i < 4; i++) {
        const x = 48 - i * 3,
          n = (i + 0.5) * 8 * s;
        strut([x + 3, n, 23], [x + 3, n, 12], 2.2, 2.2, iron, metal);
        strut([x, n, 13], [x + 7, n, 1], 3.8, 2, metal, ivory);
      }
      const knuckle = [8, 29 * s, 33],
        elbow = [-7, 28 * s, 46];
      strut([23, 11 * s, 25], knuckle, 7, 6, paint, brass);
      strut(knuckle, elbow, 6, 4.5, copper, ivory);
      strut(elbow, [9, 22 * s, 51], 4.5, 0.3, ivory);
      pod(26, 8 * s, 13, 7, 28, 4, glass, glow);
      lamps.push([27, 8 * s, 31]);
    }
    strut([1, 0, 36], [33, 0, 26], 8, 6, trim, paint);
    strut([2, 0, 42], [34, 0, 33], 3, 2, brass);
  } else {
    disc(0, 0, 22, 18, 3, metal, brass);
    for (let i = -2; i <= 2; i++) pod(-28, 5 * i, 10, 3, 23, 1.3, coal);
    if (type === 'chimera') {
      pod(29, 0, 15, 26, 22, 2, metal, iron);
      for (let j = -2; j <= 2; j++) pod(29, 4 * j, 9, 2.4, 24, 1.5, copper, brass);
      pod(38, 0, 3, 17, 10, 9, glass, glow);
    } else {
      pod(27, 0, 25, 40, 21, 8, skin, paint);
      pod(27, 0, 24, 35, 29, 7, glass, glow, 0.8);
      pod(26, 0, 25, 38, 35, 3, brass, paint);
      for (const y of [-12, 0, 12]) pod(37, y, 3, 2, 27, 9, metal);
    }
  }
}
