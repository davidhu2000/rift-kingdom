'use strict';

// Hulls follow the route. A separate upper assembly can track a contact as the
// vehicle turns. Both use the same orthographic projection as the air wing.
const roverMeshes = new Map(),
  onRoad = new WeakMap();
const treadSizes = { vanguard: [24, 72], siege: [26, 82], caravan: [25, 82], chimera: [24, 74], ...specialistTracks };
function roverModel(type, side, part) {
  const key = type + part + side;
  if (roverMeshes.has(key)) return roverMeshes.get(key);
  const mesh = modelParts();
  const { parts, pod, deck, turn, strut } = mesh;
  const { skin: white, metal: skin, paint, trim, brass, glow, glass } = hullFinishes[side];
  const metal = side ? 0x64585a : 0x577784,
    dark = 0x202832,
    rim = side ? 0x88705d : 0xadbdb4,
    rubber = 0x141623,
    gold = 0xffbc39,
    amber = 0xb6651a;
  const ore = type === 'harvester',
    ox = type === 'ox',
    truck = ore || ox || type === 'builder' || type === 'rig',
    long = type === 'siege';
  const flare = [],
    lamps = [],
    axles = [];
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
    // One side locates both wheel faces. The other is its mirror across the hull.
    if (s > 0) axles.push([x, y + w + 1.2, z, size]);
    const sections = [
      [0, 0],
      [0, size * 0.84, dark],
      [2, size, rubber],
      [w - 2, size, rubber],
      [w, size * 0.84, dark],
      [w, size * 0.68, rubber],
      [w + 0.4, size * 0.66, metal],
      [w + 0.8, size * 0.5, brass],
      [w + 1.2, size * 0.35, dark],
      [w + 1.7, size * 0.23, rim],
      [w + 1.8, 0, side ? brass : glass],
    ];
    turn(
      x,
      y,
      z,
      'y',
      sections.map(([at, r, c]) => [at * s, r, c])
    );
  }
  function projector(x, y, z, size) {
    const sections = [
      [-27, 0],
      [-27, 7, dark],
      [-24, 10, trim],
      [-19, 11, paint],
      [-13, 11, paint],
      [-10, 11.3, brass],
      [-8, 11, trim],
      [-6, 11, dark],
      [-4, 10, metal],
      [2, 10, paint],
      [6, 10.4, brass],
      [7, 10.5, metal],
      [9, 10, dark],
      [9, 8, dark],
      [13, 8, metal],
      [15, 7.8, rubber],
      [17, 8, brass],
      [20, 8, metal],
      [22, 9, rubber],
      [26, 9, brass],
      [27, 8, amber],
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
      sections.map(([a, r, c]) => [a * size, r * size, c])
    );
    for (const s of [-1, 1])
      pod(x - 15 * size, y + size * 10 * s, 6 * size, 2 * size, z - 3 * size, 5 * size, amber, gold);
    flare.push([x + 29 * size, y, z]);
  }
  const privateer = privateerTypes.includes(type);
  if (clanVehicles.includes(type)) clanHull(type, part, mesh, wheel, disc, flare, lamps);
  else if (specialistVehicles.includes(type)) specialistHull(type, side, part, mesh, wheel, disc, flare, lamps);
  else if (privateer) {
    privateerHull(type, part, mesh, wheel, disc, flare, lamps);
  } else if (part === 'upper') {
    disc(0, 0, 23, 16, 3.6, dark, metal);
    disc(0, 0, 26.6, 13, 3, metal, trim);
    pod(-2, 0, 28, 26, 29.2, 6, paint, skin, 0.82);
    if (long) {
      pod(-11, 0, 19, 19, 33, 8, trim, paint);
      for (const s of [-1, 1]) {
        deck(
          27,
          34,
          trim,
          [
            [-30, s * 20],
            [-13, s * 8],
            [13, s * 8],
            [0, s * 18],
          ],
          white
        );
        for (let i = 0; i < 3; i++) {
          const x = -27 + i * 10;
          deck(
            33,
            46 - i * 3,
            trim,
            [
              [x, s * (30 - 2 * i)],
              [x + 4, s * 10],
              [x + 13, s * 10],
              [x + 8, s * (26 - 2 * i)],
            ],
            i === 0 ? brass : i === 1 ? white : paint,
            0.76
          );
        }
      }
      projector(10, 0, 37, 1.04);
      solarRoof(parts, side, -15, 46, 23, 26, 5);
    } else if (!side) {
      projector(6, 0, 36, 1.05);
      for (const s of [-1, 1]) {
        deck(
          29,
          36,
          trim,
          [
            [-26, s * 18],
            [-10, s * 8],
            [10, s * 8],
            [0, s * 16],
          ],
          white
        );
        deck(
          36,
          42,
          paint,
          [
            [-26, s * 18],
            [-13, s * 10],
            [-2, s * 15],
          ],
          brass,
          0.58
        );
      }
      solarRoof(parts, side, -13, 46, 19, 25, 4);
    } else {
      pod(-8, 0, 25, 29, 32, 8, trim, paint);
      for (const s of [-1, 1]) projector(8, s * 8, 37, 0.88);
      solarRoof(parts, side, -12, 45, 28, 33, 5);
    }
  } else if (type === 'vanguard' || long) {
    const [span, len] = treadSizes[type];
    pod(-1, 0, len - 4, 46, 3, 14, rubber, dark);
    pod(1, 0, len, 42, 15, 7, skin, white, 0.88);
    pod(0, 0, len - 7, 32, 20, 5.2, trim, paint, 0.78);
    pod(len * 0.49, 0, 7, 19, 7, 8, rubber, skin);
    pod(len * 0.498, 0, 6, 16, 12, 6, skin, rim);
    for (let i = -2; i <= 2; i++) pod(len * 0.539, i * 3, 1.1, 1.5, 9, 5, brass);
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
      // Overlapping lamellar plates follow the shoulders of the hull.
      pod(-1, y, len - 4, 16, 17, 4.5, metal, white);
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.7) * len * 0.21,
          tip = x - (side ? 6 : 12),
          height = 26 + (3 - j) * (side ? 1 : 1.9);
        const plate = [
          [tip, y + s * 8],
          [x - 5, y - s * 7],
          [x + 10, y - s * 6],
          [x + 8, y + s * 7],
        ];
        deck(21, 23, trim, plate, brass, 0.97);
        deck(23, height, trim, plate, j === 3 ? white : paint, 0.82);
        if (j < 3) pod(x - 2, y + s * 3.5, 7, 1.9, height, 0.8, brass, side ? brass : glow);
      }
      pod(len * 0.45, y, 7, 12, 17, 5, brass, white);
      pod(len * 0.46, y, 4, 8, 22, 1.5, trim, glow);
      pod(len * 0.475, 13 * s, 5, 8, 9, 6, dark, metal);
      pod(len * 0.5, 13 * s, 3, 5, 11, 3, glow);
      pod(-len * 0.49, y, 3, 10, 8, 4, dark, 0xff3f19);
    }
    for (let i = 0; i < 5; i++) pod(-len * 0.37 + 2.7 * i, 0, 1.4, 22, 24.8, 1.1, rubber, dark);
    disc(0, 0, 24, 17, 1.4, dark);
    pod(25, 0, 6, 9, 24.8, 0.6, side ? skin : white);
  } else if (truck) {
    // A common six-wheel frame supports the industrial vehicles.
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
    pod(27, 0, 30, 42, 18, 8, trim, paint, 0.94);
    pod(26, 0, 29, 37, 26, 10, glass, metal, 0.78);
    pod(25, 0, 28, 34, 34, 3, white, trim);
    solarRoof(parts, side, 24, 35, 28, 42, 5.5);
    pod(42, 0, 6, 29, 14, 9, dark, paint);
    pod(44, 0, 4, 18, 17, 4, brass, white);
    pod(44, 0, 5, 4, 16, 8, trim, glow);
    for (const s of [-1, 1]) {
      pod(36, s * 14, 4, 4, 24, 12, white, brass);
      pod(17, s * 18, 5, 5, 24, 12, metal, dark);
      pod(17, s * 19, 5, 5, 33, 3, brass, glow);
      pod(40, s * 14, 6, 8, 20, 5, white, glow);
    }
    if (ox) {
      // Twin hoists tuck against the loading bed in transit. When the Ox
      // stops they swing out past the wheels and lower their jade worklights.
      const open = part / 4;
      pod(-17, 0, 53, 39, 20, 6, trim, paint);
      for (let j = 0; j < 4; j++) {
        const x = -34 + 11 * j;
        pod(x, 0, 10, 22, 25, 7, amber, j % 2 ? white : brass);
        pod(x, 0, 3, 23, 26, 7, metal, trim);
      }
      for (const s of [-1, 1]) {
        pod(-20, 21 * s, 43, 8, 22, 9, trim, paint);
        for (let j = 0; j < 4; j++) pod(-35 + j * 10, 25 * s, 3, 2, 23, 8, brass);
        const base = [-32, 16 * s, 28],
          elbow = [-6 - open * 6, (17 + open * 2) * s, 36 + open * 14],
          hook = [-33 + open * 12, (17 + open * 14) * s, 38 + open * 1.5];
        disc(...base, 7, 4, dark, brass);
        strut(base, elbow, 4, 3, amber, gold);
        strut(elbow, hook, 3.5, 2, amber, gold);
        disc(...elbow, 5, 3, amber, dark);
        disc(...elbow, 3, 4, brass, gold);
        const [x, y, z] = hook;
        pod(x, y, 5, 6, z - 4, 7, trim, white);
        const bottom = z - 6 - 11 * open;
        pod(x, y, 1.8, 1.8, bottom, z - bottom, dark);
        pod(x, y, 7, 7, bottom - 3, 4, brass, glow);
        lamps.push([x, y, bottom - 2]);
        pod(-42, s * 13, 5, 7, 9, 10, metal, white);
        pod(-45, s * 13, 2, 6, 12, 4, 0xff751c);
        const horn = [28, 33 * s, 30];
        strut([34, 14 * s, 27], horn, 5, 3, amber, brass);
        strut(horn, [14, 35 * s, 41], 3, 0.2, brass, white);
      }
      pod(44, 0, 10, 24, 14, 10, amber, brass);
      for (const s of [-1, 1]) pod(48, 6 * s, 5, 5, 16, 5, dark);
    } else if (ore) {
      pod(-16, 0, 55, 39, 19, 6, amber, dark);
      for (let i = 0; i < 5; i++) pod(-35 + 9 * i, 0, 6, 35, 25, 1.2, metal, skin);
      for (const s of [-1, 1]) {
        pod(-16, 20 * s, 55, 6, 23, 10, trim, brass, 1.1);
        for (let i = 0; i < 3; i++) {
          const x = -34 + i * 18;
          pod(x, s * 23, 16, 7, 22, 11, paint, white);
          pod(x, s * 26, 9, 2, 26, 4, brass, glow);
          pod(x, s * 21, 17, 6, 32, 3, amber, gold);
        }
        deck(
          29,
          36,
          white,
          [
            [-43, 24 * s],
            [-43, 16 * s],
            [-26, 19 * s],
            [-30, 24 * s],
          ],
          brass,
          0.54
        );
      }
      for (const x of [-41, 10]) pod(x, 0, 5, 39, 23, 10, white, gold, 0.98);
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
        // Folded construction crane. Brass pivots remain visible above the cab.
        pod(-20, 0, 19, 16, 42, 6, amber, gold);
        for (const s of [-1, 1]) {
          pod(-11, 6 * s, 37, 4, 46, 5, amber, gold);
          disc(5, 6 * s, 51, 3, 2, dark, brass);
          pod(-12, 6 * s, 33, 3, 50, 3, metal, white);
        }
        pod(-7, 0, 31, 6, 47, 4, dark, paint);
        pod(-26, 0, 6, 17, 47, 6, amber, gold);
      }
    }
  } else if (type === 'qilin') {
    // A jade lamellar spine between two low lift pods. The branching crest
    // sits above the mask so it remains legible from behind the guardian.
    const jade = 0x168677,
      scale = 0x43d5a7;
    pod(-3, 0, 65, 30, 5, 11, trim, paint);
    pod(6, 0, 49, 24, 14, 7, glass, glow, 0.63);
    for (const s of [-1, 1]) {
      const podEdge = [
        [-39, 16 * s],
        [-25, 28 * s],
        [4, 27 * s],
        [31, 18 * s],
        [18, 12 * s],
        [-18, 10 * s],
      ];
      deck(2, 8, dark, podEdge, glow);
      deck(8, 16, paint, podEdge, white, 0.83);
      for (const x of [-20, 8]) {
        const y = 31 * s;
        disc(x, y, 3, 11, 5, trim, brass);
        disc(x, y, 8, 9, 1, white, glass);
        disc(x, y, 9, 5, 1, jade, glow);
      }
      for (let j = 0; j < 4; j++) {
        const x = 13 - 12 * j,
          y = j === 0 ? 20 : 25;
        const plate = [
          [x - 14, y * s],
          [x - 5, 12 * s],
          [x + 9, 12 * s],
          [x + 3, (y - 3) * s],
        ];
        deck(15, 19, trim, plate, brass, 0.95);
        deck(19, 24 - j, brass, plate, paint, 0.77);
      }
      strut([-19, 20 * s, 18], [-47, 29 * s, 24], 6, 0.4, paint, brass);
      strut([-22, 16 * s, 17], [-46, 12 * s, 13], 5, 1.2, trim, scale);
      flare.push([-39, 20 * s, 8]);
      const root = [22, 10 * s, 25],
        fork = [10, 20 * s, 35];
      strut(root, fork, 4, 3, amber, gold);
      strut(fork, [-8, 22 * s, 44], 3, 0.25, amber, gold);
      strut(fork, [13, 25 * s, 44], 2.7, 0.25, brass, white);
      strut([1, 21 * s, 39], [1, 25 * s, 50], 1.8, 0.2, brass, gold);
      lamps.push([1, 25 * s, 50]);
      strut([26, 6 * s, 25], [16, 16 * s, 21], 4, 5, paint, white);
      strut([37, 6 * s, 18], [26, 13 * s, 21], 2.3, 2.8, glass, glow);
    }
    for (let j = 0; j < 4; j++) {
      const x = 4 - 10 * j,
        h = 27 - 1.8 * j;
      const plate = [
        [x - 18, 0],
        [x - 7, -14],
        [x + 7, 0],
        [x - 7, 14],
      ];
      deck(h - 7, h - 3, trim, plate, brass, 0.94);
      deck(h - 3, h + 1, jade, plate, j % 2 ? scale : jade, 0.78);
    }
    strut([17, 0, 21], [40, 0, 14], 10, 6, trim, white);
    strut([24, 0, 30], [41, 0, 20], 4.5, 1, brass, paint);
    pod(40, 0, 13, 17, 9, 9, amber, brass);
    pod(46, 0, 4, 10, 12, 4, dark, glass);
    disc(21, 0, 29, 6, 2, brass, glow);
    lamps.push([21, 0, 32]);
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
      if (!side) {
        // Forked stern vanes lift above the skids like a swallow's tail.
        const vane = [
          [-41, (span + 9) * s],
          [-26, (span - 4) * s],
          [-9, span * s],
          [-27, (span + 5) * s],
        ];
        deck(12, 21, trim, vane, white, 0.87);
        deck(21, 29, paint, vane, brass, 0.42);
      } else {
        for (let j = 0; j < 3; j++) pod(-28 + 10 * j, s * span, 8, 10, 17, 7 - j, trim, j === 0 ? brass : paint);
      }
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
      pod(22, 0, 14, 28, 30, 2, white, skin);
      solarRoof(parts, side, 24, 31, 23, 39, 6);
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
      pod(-21, 0, 7, 9, 18, 4, white, brass);
      if (!prism) solarRoof(parts, side, -10, 27, 21, 26, 4);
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
        // A vertical bronze surveying ring surrounds the crystal.
        turn(
          -18,
          0,
          36,
          'x',
          [
            [-1, 12],
            [-1, 15, brass],
            [1, 15, amber],
            [1, 12, brass],
            [-1, 12, trim],
          ],
          16
        );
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
  if (side === 2 && !privateer && !specialistVehicles.includes(type) && !clanVehicles.includes(type)) {
    if (part === 'upper') warPennant(mesh, -12, 0, 42);
    else if (type !== 'vanguard' && type !== 'siege') warPennant(mesh, -19, 7, truck ? 32 : 16);
  }
  const model = { parts, vents: flare, lamps, axles };
  roverMeshes.set(key, model);
  return model;
}

const roverTypes = new Set([
  ...clanVehicles,
  ...specialistVehicles,
  ...privateerTypes,
  'vanguard',
  'siege',
  'harvester',
  'builder',
  'rig',
  'carrier',
  'prism',
  'skimmer',
  'ox',
  'qilin',
]);
const rotatingCab = u =>
  clanTurrets.includes(u.type) ||
  specialistTurrets.includes(u.type) ||
  u.type === 'vanguard' ||
  u.type === 'siege' ||
  u.type === 'chimera' ||
  u.type === 'barrage';
const modeledRover = u => settings.quality === 'high' && roverTypes.has(u.type);
function followHeading(a, b, limit) {
  const delta = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + clamp(delta, -limit, limit);
}
// Undo the projection's foreshortening so the wheels run parallel to the route.
const roverAngle = (x, y) => Math.atan2(y, x * 0.7);
function prepareRover(u, dt, g) {
  const target =
    u.heading == null ? (u.facing === 1 ? 0.78 : Math.PI - 0.78) : roverAngle(Math.cos(u.heading), Math.sin(u.heading));
  const f = onRoad.get(u) || { yaw: target, look: target, x: u.x, y: u.y, travel: 0, spring: 0 };
  const goal = !rotatingCab(u) && !u.moving && g.get(u.target);
  f.yaw = followHeading(f.yaw, goal ? roverAngle(goal.x - u.x, goal.y - u.y) : target, dt * 5.2);
  let part = '';
  if (u.type === 'camp') part = hingePose(f, !u.moving, dt);
  if (u.type === 'harvester') part = u.scripted || u.cargo >= 170 ? 'loaded' : u.cargo ? 'loading' : '';
  if (u.type === 'ox' || u.type === 'caravan') part = hingePose(f, u.type === 'ox' ? !u.moving : u.moving, dt);
  f.base = vehicleFrame(u, f.yaw, 0, part);
  f.axles = roverModel(u.type, u.side, part).axles;
  if (f.axles.length) {
    // Advance in model units from interpolated positions, never from wall time.
    if (settings.motion && u.moving && near(u, f, 38)) {
      const step = (Math.hypot(u.x - f.x, (u.y - f.y) / 0.7) * tileRadius) / (u.width * 1.31);
      f.travel += step;
      f.spring = Math.min(1, f.spring + step * 0.1);
    } else f.spring = Math.max(0, f.spring - dt * 5);
    f.x = u.x;
    f.y = u.y;
  }
  if (rotatingCab(u)) {
    const v = g.get(u.target);
    const aim = v ? roverAngle(v.x - u.x, v.y - u.y) : f.yaw;
    f.look = followHeading(f.look, aim, dt * 9.5);
    f.upper = vehicleFrame(u, f.look, 0, 'upper');
  }
  onRoad.set(u, f);
}
// Match the cached hull's exact heading. Project rotating spokes onto the visible
// wheel faces and wrap tread links down the nose or up the back without baking frames.
function runningGear(ctx, f, w, tracks) {
  const angle = (Math.round((f.yaw * 16) / Math.PI) * Math.PI) / 16,
    c = Math.cos(angle),
    s = Math.sin(angle);
  ctx.save();
  ctx.scale(w / tileRadius, w / tileRadius);
  if (Math.abs(c) > 0.18) {
    for (const [x, y, z, r] of f.axles) {
      const side = Math.sign(c) * y;
      ctx.save();
      ctx.transform(c, s * 0.7, 0, -0.714, x * c - side * s, (x * s + side * c) * 0.7 - z * 0.714);
      ctx.rotate((x - f.travel) / r);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#111b29';
        ctx.fillRect(0.22 * r, -1.4, 0.55 * r, 2.8);
        ctx.fillStyle = '#ffe2a2';
        ctx.fillRect(0.26 * r, 0, 0.43 * r, 1.4);
        ctx.rotate((Math.PI * 2) / 3);
      }
      ctx.restore();
    }
  }
  if (tracks) {
    const [span, len] = tracks;
    ctx.lineCap = 'butt';
    if (Math.abs(c) > 0.18) {
      const y = Math.sign(c) * (span + 9),
        end = len * 0.47;
      ctx.save();
      ctx.transform(c, s * 0.7, 0, -0.714, -y * s, y * c * 0.7);
      line(ctx, -end, 1.5, end, 1.5, '#101824', 3);
      ctx.setLineDash([4, 3]);
      ctx.lineDashOffset = f.travel % 7;
      line(ctx, -end, 1.5, end, 1.5, '#687686', 1.7);
      ctx.restore();
    }
    if (Math.abs(s) > 0.18) {
      const front = s > 0,
        x = front ? len / 2 : -len / 2 - 1,
        top = front ? 16 : 8;
      ctx.transform(-s, c * 0.7, 0, -0.714, x * c, x * s * 0.7);
      for (const y of [-span, span]) {
        ctx.fillStyle = '#101824';
        ctx.fillRect(y - 6.5, 1, 13, top - 1);
        ctx.setLineDash([4, 3]);
        ctx.lineDashOffset = (front ? f.travel : -f.travel) % 7;
        line(ctx, y, 1, y, top, '#516070', 13);
        ctx.setLineDash([1, 6]);
        ctx.lineDashOffset -= 3;
        line(ctx, y, 1, y, top, '#9eafba', 12);
      }
    }
  }
  ctx.restore();
}
function drawRover(ctx, u, t, g, scale, bob) {
  const f = onRoad.get(u),
    w = u.width * 1.31;
  const layer = frame => ctx.drawImage(scaled(frame.tile, w * scale), -w / 2, -w / 2, w, w);
  const bounce =
    settings.motion && f.spring ? f.spring * (Math.sin(f.travel * 0.19 + u.id) + 0.5 * Math.sin(f.travel * 0.32)) : 0;
  ctx.translate(u.x, u.y + bob + bounce * 0.42);
  if ((types[u.type].stealth || u.veiled > g.time) && u.reveal <= g.time)
    ctx.globalAlpha = g.allied(seat, u.team) ? 0.61 : 0.84;
  if (u.domain === 'hover' && u.moving) {
    const thrust = settings.motion ? Math.cos(t * 15 + u.id) : 0;
    for (const [px, py] of f.base.tails) {
      const x = (px / tileSize - 0.5) * w,
        y = (py / tileSize - 0.5) * w;
      if (u.side === 2 && settings.motion) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, 0.7);
        ctx.rotate(f.yaw);
        ctx.scale(w * (0.21 + 0.04 * thrust), w * 0.08);
        light(ctx, -0.46, 0, 1, '#34ffcc', 0.92);
        shape(
          ctx,
          [
            [0, -0.52],
            [-1.18, 0],
            [0, 0.52],
          ],
          '#dbfff6c0'
        );
        ctx.restore();
      }
      light(ctx, x, y, 9 + thrust * 1.4, pulseColors[u.side], 0.64);
    }
  }
  layer(f.base);
  if (u.type === 'windrider' && settings.motion && u.disabled <= g.time && w * scale > 58)
    drawClanFans(ctx, f, w, t, u.moving);
  if (settings.motion && f.axles.length && w * scale > 34) runningGear(ctx, f, w, treadSizes[u.type]);
  if (f.base.lamps.length && u.disabled <= g.time && (u.side === 2 || (u.type === 'ox' ? !u.moving : u.energized))) {
    const bright = settings.motion ? Math.cos(t * 5 + u.id) : 0;
    for (const [a, b] of f.base.lamps) {
      const x = (a / tileSize - 0.5) * w,
        y = (b / tileSize - 0.5) * w;
      light(ctx, x, y, w * (u.type === 'qilin' ? 0.12 : 0.09), '#42ffbb', 0.76 + bright * 0.16);
    }
  }
  if (f.upper) {
    const delay = types[u.type].delay / (1 + u.rank * 0.09) / (u.overdrive > g.time ? 1.8 : 1);
    const flash = clamp((u.fireAt - g.time - delay + 0.18) / 0.18, 0, 1);
    ctx.translate(-Math.cos(f.look) * flash * 3, -Math.sin(f.look) * flash * 2 + bounce * 0.52);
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
