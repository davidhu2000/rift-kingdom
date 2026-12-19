'use strict';

// The Banners turn old starship hulls into ports. Keep the sailcloth in the
// red paint channel so player colors still work on the map and in portraits.
function wharfTools({ parts, turn, strut }) {
  const { skin: iron, paint: silk, trim: shade, brass, glass, glow: light } = hullFinishes[2];
  const black = 0x121929,
    steel = 0x55637a,
    tin = 0x9aabbc,
    sun = 0xff5541;
  const gold = 0xffdc86,
    bronze = 0x996039,
    jade = 0x11baad,
    lamp = 0xffaf45;
  const both = [-1, 1];
  const quad = (color, a, b, c, d) => parts.push([color, a, b, c], [color, a, c, d]);
  const rail = (a, b, r = 0.85, color = brass) => strut(a, b, r, r, color);
  const disc = (x, y, z, r, h, color, cap = color, taper = 1) =>
    turn(x, y, z, 'z', [
      [0, r],
      [h, r * taper, color],
      [h, 0, cap],
    ]);
  return {
    iron,
    black,
    steel,
    tin,
    silk,
    shade,
    sun,
    brass,
    gold,
    bronze,
    jade,
    glass,
    light,
    lamp,
    both,
    quad,
    rail,
    disc,
  };
}

function bannerSail(mesh, x, y, z, w, h, base = 28) {
  const { parts, strut } = mesh;
  const { silk, shade, sun, iron, black, brass, gold, bronze, light, both, quad, rail, disc } = wharfTools(mesh);
  // A deep belly and rising battens give each junk sail a fan silhouette.
  const p = (u, t) => [
    x + w * (0.14 * t + u * (0.71 + 0.27 * Math.sin(t * Math.PI) - 0.26 * t)),
    y + w * (0.22 * Math.sin(u * Math.PI) - 0.23 * u),
    z + h * (t + u * (0.04 + 0.15 * t)),
  ];
  rail([x, y, base], p(0, 1.13), 1.25, bronze);
  const [ax, ay, az] = p(0, 1.13);
  disc(ax, ay, az - 3, 1.7, 3, brass, light);
  for (let i = 0; i < 6; i++) {
    const a = i / 6,
      b = (i + 1) / 6;
    for (let j = 0; j < 4; j++) {
      const l = j / 4,
        r = (j + 1) / 4;
      quad([shade, silk, silk, sun][j], p(l, a), p(l, b), p(r, b), p(r, a));
      rail(p(l, a), p(r, a), 0.62, iron);
      if (i === 5) rail(p(l, b), p(r, b), 1, gold);
    }
    rail(p(0, a), p(0, b), 0.95, brass);
    rail(p(1, a), p(1, b), 0.85, brass);
    for (const u of [0, 1]) disc(...p(u, a), 1.25, 1.8, bronze, gold);
  }
  if (w < 40) return;
  // Three darts in a diamond. The seal is sewn across the bowed cloth.
  const seal = (u, t) => {
    const [a, b, c] = p(u, t);
    return [a, b + 1.7, c];
  };
  for (const s of both) {
    rail(seal(0.5, 0.82), seal(0.5 + s * 0.27, 0.54), 1.1, iron);
    rail(seal(0.5, 0.26), seal(0.5 + s * 0.27, 0.54), 1.1, iron);
  }
  for (const s of both) parts.push([black, seal(0.5, 0.82), seal(0.5 + s * 0.27, 0.54), seal(0.5, 0.26)]);
  for (const s of [-1, 0, 1]) {
    const u = 0.5 + 0.108 * s,
      t = 0.68 - 0.065 * Math.abs(s);
    strut(seal(u, t - 0.2), seal(u, t), 1.5, 0.1, gold);
  }
}

function bannerBuildings() {
  const sprites = {};
  const mesh = modelParts(),
    { parts, deck, pod, turn, strut } = mesh;
  const {
    iron,
    black,
    steel,
    tin,
    silk,
    shade,
    sun,
    brass,
    gold,
    bronze,
    jade,
    glass,
    light,
    lamp,
    both,
    quad,
    rail,
    disc,
  } = wharfTools(mesh);
  function finish(type) {
    const size = 384,
      k = size / 148;
    function project([x, y, z], p) {
      const d = x * 0.58 + y * 0.815;
      p[0] = size / 2 + k * (x * 0.815 - y * 0.58);
      p[1] = k * (105 + d * 0.52 - z * 0.854);
      p[2] = k * (d * 0.854 + z * 0.52);
    }
    sprites[type] = renderModel(parts, project, size, 2, null, true).tile;
    parts.length = 0;
  }
  function hull(w = 91, d = 78, h = 14) {
    pod(0, 0, w, d, 0, 4, black, steel);
    pod(0, 0, w - 3, d - 3, 4, h - 6, iron, steel, 0.96);
    pod(0, 0, w - 4, d - 4, h - 3, 1.5, brass, bronze);
    pod(0, 0, w - 5, d - 5, h - 2, 2, iron, steel);
    pod(0, 0, w - 13, d - 13, h, 0.4, iron);
    for (const s of both) {
      // Armored knees and inset running lights along the exposed hull.
      for (const axis of both) {
        const [x, y] = axis > 0 ? [w / 2 - 4, s * d * 0.27] : [s * w * 0.27, d / 2 - 4];
        pod(x, y, 12, 12, 0, h, iron, brass, 0.79);
        pod(x, y, 10, 10, h, 2, bronze, silk);
        pod(x, y, 6, 6, h + 2, 1, iron);
        pod(x, y, 3, 3, h + 3, 0.8, brass);
        if (axis > 0) pod(x + 5, y, 2, 5, 2, h - 5, bronze, silk);
        else pod(x, y + 5, 5, 2, 2, h - 5, bronze, silk);
      }
      pod(w / 2 - 2, s * d * 0.1, 2, d * 0.15, h - 9, 5, glass, light);
      for (const v of [0.055, 0.1, 0.145]) pod(w / 2 - 1, s * d * v, 1, d * 0.036, h - 8, 2, jade, light);
      strut([w / 2 + 3, s * d * 0.21, 0], [w / 2 - 1, s * d * 0.21, h + 2], 2.2, 1.7, steel, tin);
      strut([s * w * 0.21, d / 2 + 3, 0], [s * w * 0.21, d / 2 - 1, h + 2], 2.2, 1.7, steel, tin);
    }
  }
  function gate(x, y, z, w = 24, h = 18) {
    pod(x, y, w + 8, 11, z, h + 3, iron, steel);
    pod(x, y + 2, w + 3, 10, z, h + 1, brass);
    pod(x, y + 3, w, 10, z, h, black);
    for (const s of both) {
      pod(x + s * w * 0.545, y + 2, 5, 12, z, h, silk, sun);
      pod(x + s * w * 0.38, y + 8, 1.5, 1.5, z + 2, h - 4, light);
      pod(x + s * w * 0.17, y + 8, w * 0.31, 1, z, h - 4, glass, jade);
      for (const k of [0.4, 0.65]) pod(x + s * w * 0.17, y + 9, w * 0.24, 1, z + h * k, 1, jade);
      pod(x + s * w * 0.545, y + 8, 7, 4, z, 5, iron, brass);
      pod(x + s * w * 0.545, y + 8, 7, 4, z + h - 5, 5, iron, brass);
    }
    pod(x, y + 9, w * 0.76, 1, h + z - 3, 2, lamp);
    for (let i = 0; i < 4; i++) pod(x, y + 14 - i * 2, w * 0.76, 3, 0, z + i + 1, steel, tin);
  }
  function cabin(x, y, z, w, d, h) {
    pod(x, y, w, d, z, h, iron, steel, 1);
    pod(x, y, w + 1, d + 1, z + h * 0.34, h * 0.46, glass, black);
    pod(x, y, w + 3, d + 3, z + h * 0.8, 1.5, brass);
    for (const s of [-0.28, -0.14, 0, 0.14, 0.28]) {
      pod(x + w * s, y + d / 2 + 0.5, w * 0.095, 1, z + h * 0.4, h * 0.28, light);
      pod(x + w / 2 + 0.5, y + d * s, 1, d * 0.095, z + h * 0.4, h * 0.28, jade);
    }
  }
  function roof(x, y, z, w, d, h) {
    // Curved eaves with raised brass hips, tapering up to the central ridge.
    for (const s of both) {
      const p = (i, t) => [
        x + i * w * (0.39 + 0.11 * t),
        y + s * d * 0.5 * t,
        z + h * ((1 - t) ** 2 + 0.32 * i ** 4 * (t + 0.45)),
      ];
      for (let j = 0; j < 3; j++) {
        const a = j / 3,
          b = (j + 1) / 3;
        for (let i = -4; i < 4; i++) {
          const l = i / 4,
            r = (i + 1) / 4;
          quad(s === 1 ? silk : shade, p(l, a), p(r, a), p(r, b), p(l, b));
          rail(p(l, a), p(l, b), 0.38, shade);
          if (j === 2) rail(p(l, 1), p(r, 1), 1, brass);
        }
        for (const side of both) rail(p(side, a), p(side, b), 1.15, brass);
      }
    }
    rail([x - w * 0.41, y, z + h], [x + w * 0.41, y, z + h], 1.2, gold);
  }
  function spire(x, y, z, h) {
    disc(x, y, z, 4, h * 0.68, steel, brass, 0.53);
    disc(x, y, z + h * 0.28, 4, 2, silk);
    disc(x, y, z + h * 0.68, 1, h * 0.32, brass);
    disc(x, y, z + h, 1.65, 2, light);
  }
  function vents(x, y, z, w = 1.7) {
    for (let i = -2; i <= 2; i++) pod(x + i * w * 2, y, w, 14, z, 1.2, black, tin);
  }
  // A grounded flagship with an upswept ram, two solar sails and a gatehouse.
  hull(97, 77);
  const prow = [
    [-43, -21],
    [21, -21],
    [52, 0],
    [21, 21],
    [-43, 21],
    [-47, 0],
  ];
  deck(12, 32, iron, prow, steel, 1.25);
  for (const s of both) {
    rail([-46, 24 * s, 29], [23, 24 * s, 29], 1.6, brass);
    rail([23, 24 * s, 29], [61, 0, 36], 1.65, gold);
    rail([22, 22 * s, 20], [56, 0, 26], 1.5, silk);
    for (let i = 0; i < 4; i++) pod(5 + i * 4, 24 * s, 3, 2, 22, 4, light);
  }
  strut([56, 0, 30], [66, 0, 48], 5, 0.7, bronze, gold);
  cabin(10, 1, 31, 28, 22, 11);
  for (const s of both) {
    disc(s * 31, 1, 32, 8, 4, bronze, brass);
    disc(s * 31, 1, 36, 6, 4, iron, jade, 0.7);
  }
  pod(37, 0, 25, 20, 32, 3, steel, iron);
  vents(37, 0, 35);
  bannerSail(mesh, -42, -1, 43, 34, 29);
  bannerSail(mesh, -6, -6, 43, 50, 45);
  cabin(-23, 9, 32, 32, 21, 13);
  roof(-23, 9, 45, 43, 29, 8);
  cabin(1, 26, 14, 44, 17, 17);
  roof(1, 26, 31, 54, 23, 10);
  gate(1, 33, 0, 27, 20);
  for (const s of both) {
    disc(36 * s, 27, 13, 9, 13, iron, brass);
    for (const z of [16, 24]) disc(36 * s, 27, z, 9.4, 1, brass);
    for (const y of [22, 27, 32]) pod(36 * s + 7, y, 3, 2, 16, 8, steel, brass);
    disc(36 * s, 27, 26, 7, 4, jade, light);
    disc(36 * s, 27, 30, 9, 6, silk, brass, 0.56);
    disc(36 * s, 27, 36, 3, 5, iron, gold, 0.5);
  }
  finish('hq');

  // Market stalls and a giant pierced trade coin suspended over the exchange.
  hull(95, 83);
  cabin(-5, -10, 14, 64, 42, 24);
  roof(-5, -10, 38, 74, 55, 13);
  function coin(x, y, z, r) {
    const at = (a, f, b = 0) => [
      x + Math.cos(a) * f * 0.91 + b * 0.42,
      y - Math.cos(a) * f * 0.42 + b * 0.91,
      z + Math.sin(a) * f,
    ];
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12,
        b = ((i + 1) * Math.PI) / 12;
      const inside = t => at(t, (r * 0.32) / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))));
      quad(brass, inside(a), at(a, r), at(b, r), inside(b));
      quad(bronze, at(a, r), at(b, r), at(b, r, -5), at(a, r, -5));
      rail(inside(a), inside(b), 1, gold);
      rail(at(a, r), at(b, r), 1.2, gold);
      rail(at(a, r * 0.79, 0.5), at(b, r * 0.79, 0.5), 1, iron);
      if (i % 6 === 0) rail(at(a, r * 0.45, 1), at(a, r * 0.72, 1), 1.8, jade);
      else if (i % 3 === 0) rail(at(a, r * 0.57, 1), at(a, r * 0.62, 1), 1.5, bronze);
    }
  }
  coin(-5, -10, 65, 21);
  for (const s of both) {
    rail([-5 + s * 29, -10, 40], [-5 + s * 17, -10, 61], 1.6, iron);
    rail([-5 + s * 15, -10, 41], [-5 + s * 15, -10, 60], 0.9, brass);
  }
  for (const x of [-23, 16]) {
    cabin(x, 22, 14, 31, 21, 16);
    roof(x, 22, 30, 38, 31, 7);
    for (const s of both) {
      disc(x + s * 12, 36, 20, 2.7, 6, lamp);
      disc(x + s * 12, 36, 26, 2, 3, bronze);
    }
    pod(x, 36, 17, 6, 14, 6, bronze, brass);
    for (const k of [-1, 0, 1]) disc(x + k * 5, 36, 20, 2, 3, glass, jade);
  }
  for (const y of [-18, 5]) {
    pod(33, y, 17, 16, 14, 15, iron, tin);
    pod(33, y, 9, 17, 14, 15.5, silk, gold);
    pod(33, y, 18, 6, 14, 15.8, bronze, brass);
  }
  finish('market');

  // Furnace stacks exhaust through the iron collars. The gaps between the
  // braces show the hot inner coils even when viewed at strategic scale.
  function stack(x, y, z, r, h) {
    turn(x, y, z, 'z', [
      [0, r],
      [h * 0.22, r * 0.82, steel],
      [h * 0.75, r * 0.64, silk],
      [h * 0.77, r * 0.77, brass],
      [h, r * 0.82, iron],
      [h, r * 0.59, brass],
      [h * 0.88, r * 0.55, bronze],
      [h * 0.88, 0, black],
    ]);
    for (const t of [0.3, 0.56]) disc(x, y, z + h * t, r * (0.91 - 0.35 * t), 1.6, brass);
  }
  hull(80, 74);
  const furnace = [-11, -10];
  disc(...furnace, 14, 31, 12, iron, brass, 0.95);
  disc(...furnace, 26, 24, 42, jade, light, 0.79);
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * Math.PI) / 9;
    const p = (r, z) => [furnace[0] + r * Math.cos(a), furnace[1] + r * Math.sin(a), z];
    strut(p(26, 20), p(20, 66), 5.8, 3.7, iron, silk);
    rail(p(28.5, 23), p(23.5, 65), 1.85, silk);
  }
  for (const z of [32, 48, 64]) disc(...furnace, z, 27 - z * 0.1, 2, bronze, brass);
  stack(...furnace, 62, 30, 19);
  for (const x of [-21, 2, 25]) {
    disc(x, 22, 14, 10, 12, steel, brass);
    disc(x, 22, 26, 8, 3, glass, light);
    disc(x, 22, 29, 10, 7, silk, brass, 0.64);
    disc(x, 22, 36, 5, 1, steel, iron);
    disc(x, 22, 37, 2, 1, jade, light);
  }
  finish('plant');

  hull();
  for (const y of [-16, 16]) {
    cabin(0, y, 14, 71, 26, 22);
    roof(0, y, 36, 85, 35, 16);
  }
  for (const s of both) {
    gate(s * 20, 30, 8, 17, 16);
    pod(s * 34, 14, 14, 20, 4, 14, iron, silk);
    vents(s * 34, 14, 18, 1.2);
  }
  spire(26, -21, 37, 35);
  bannerSail(mesh, 24, -21, 54, 25, 16);
  finish('barracks');

  hull();
  stack(-27, -21, 14, 15, 51);
  stack(-1, -19, 14, 11, 64);
  for (const x of [-22, 11]) {
    pod(x, 14, 25, 27, 14, 19, iron, brass, 0.9);
    pod(x, 14, 21, 25, 33, 13, silk, gold, 1.56);
    pod(x, 14, 29, 35, 46, 1, bronze, black);
    for (const k of [-1, 0, 1]) {
      const xx = x + k * 8;
      for (const s of both) disc(xx, 14 + s * 7, 46, 6, (k ? 8 : 15) - s, lamp, gold, 0.1);
    }
    rail([x, 30, 16], [x, 30, 33], 2.4, tin);
    pod(x, 30, 13, 4, 29, 4, brass, lamp);
    for (const s of both) rail([x + 9 * s, 25, 14], [x + 8 * s, 26, 33], 1.3, brass);
  }
  for (const y of [-23, -1, 21]) {
    disc(34, y, 14, 9, 27, iron, steel);
    for (const z of [17, 36]) disc(34, y, z, 9.5, 2, brass);
    disc(34, y, 41, 7, 4, silk, brass);
    rail([34, y, 45], [34, y, 51], 2, tin);
    if (y < 21) rail([34, y, 51], [34, y + 22, 51], 2, tin);
  }
  finish('refinery');

  // Overhead cranes use the same disassembled truss sections on both yards.
  function crane(x, y, z, w) {
    for (const i of [-1, 1]) rail([x - w / 2, y, z + i * 4], [x + w / 2, y, z + i * 4], 1.6, steel);
    const pin = i => [x - w / 2 + (i * w) / 10, y, z + (i % 2 ? 4 : -4)];
    for (let i = 0; i < 10; i++) rail(pin(i), pin(i + 1), 1, brass);
    for (const i of both) {
      pod(x + (w * i) / 2, y, 11, 13, z - 7, 14, silk, tin);
      pod(x + (w * i) / 2, y + 6, 6, 2, z - 4, 6, iron, brass);
      pod(x + (w * i) / 2, y + 7, 3, 2, z - 3, 3, light);
    }
    const hook = x - w * 0.39;
    rail([hook, y, z - 4], [hook, y, z - 17], 0.9, iron);
    disc(hook, y, z - 20, 5, 5, bronze, gold);
    for (const i of both) strut([hook, y, z - 17], [hook + i * 6, y, z - 26], 2, 0.6, brass);
  }
  hull(95, 76);
  cabin(1, 0, 14, 74, 53, 24);
  for (const x of [-18, 18]) {
    pod(x, 6, 32, 55, 38, 6, silk, sun);
    gate(x, 28, 3, 24, 24);
    pod(x, 0, 20, 19, 44, 2, steel, iron);
    vents(x, 0, 46);
    for (const s of both) rail([x + s * 11, 13, 44], [x + s * 11, 28, 44], 1.1, bronze);
  }
  for (const x of [-35, 35]) strut([x, 0, 35], [x, -7, 72], 6, 4.2, iron, brass);
  crane(0, -7, 72, 78);
  finish('factory');

  // A ribbed parabolic dish and a jade feed suspended on three stays.
  hull(78, 67);
  cabin(0, 0, 14, 54, 41, 16);
  disc(0, 0, 30, 18, 20, silk, brass, 0.55);
  disc(0, 0, 49, 14, 4, bronze, glass);
  const dish = (i, r, d) => {
    const a = (i * Math.PI) / 9;
    return [r * Math.cos(a), r * Math.sin(a) * 0.81 + d * 0.59, 53 + d * 0.81 - r * Math.sin(a) * 0.59];
  };
  for (let i = 0; i < 18; i++) {
    const c = i % 3 === 0 ? silk : steel;
    parts.push([glass, dish(0, 0, 0), dish(i, 10, 1), dish(i + 1, 10, 1)]);
    quad(c, dish(i, 10, 1), dish(i, 34, 13), dish(i + 1, 34, 13), dish(i + 1, 10, 1));
    rail(dish(i, 34, 13), dish(i + 1, 34, 13), 1.35, brass);
    rail(dish(i, 10, 1), dish(i, 34, 13), 0.48, tin);
    if (i % 6 === 0) rail(dish(i, 28, 10), dish(i, 0, 34), 1, bronze);
  }
  disc(...dish(0, 0, 32), 4, 5, jade, light);
  spire(28, -18, 14, 56);
  finish('relay');

  hull(83, 75);
  disc(0, 0, 14, 33, 17, iron, brass, 0.95);
  disc(0, 0, 31, 27, 6, glass, light);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const post = (r, z) => [Math.cos(a) * r, Math.sin(a) * r, z];
    strut(post(34, 12), post(31, 42), 5, 3, silk, brass);
    rail(post(31, 42), post(14, 68), 1.55, brass);
  }
  turn(0, 0, 35, 'z', [
    [0, 26],
    [10, 26, glass],
    [20, 23, jade],
    [30, 16, light],
    [33, 0, gold],
  ]);
  disc(0, 0, 65, 16, 5, bronze, brass, 0.85);
  disc(0, 0, 70, 12, 2, silk, glass);
  disc(0, 0, 72, 7, 2, light);
  gate(0, 33, 0, 20, 19);
  finish('lab');

  hull(96, 80, 19);
  pod(10, 4, 60, 58, 19, 3, steel, iron, 0.93);
  for (const s of both) {
    rail([10 + s * 22, -20, 22], [10 + s * 22, 28, 22], 1.2, brass);
    for (let i = 0; i < 5; i++) pod(10 + s * 26, i * 11 - 18, 2.8, 5, 22, 1, light);
  }
  const pad = n => [10 + 17 * Math.cos((n * Math.PI) / 6), 4 + 17 * Math.sin((n * Math.PI) / 6), 22.5];
  for (let i = 0; i < 12; i++) rail(pad(i), pad(i + 1), 1.1, tin);
  for (const s of both) strut([10 + s * 11, 10, 23], [10, -5, 23], 0.9, 3.5, silk);
  cabin(-27, -13, 19, 22, 30, 22);
  cabin(-27, -13, 41, 28, 36, 13);
  roof(-27, -13, 54, 37, 42, 10);
  spire(-28, -9, 60, 14);
  gate(7, 36, 1, 34, 15);
  finish('hangar');

  // Open channel between the pontoons keeps the water visible.
  pod(0, -21, 94, 42, 0, 18, iron, steel);
  for (const x of both) {
    pod(x * 34, 12, 22, 70, 0, 10, iron, steel, 0.95);
    pod(x * 34, 12, 19, 67, 10, 2, bronze, brass);
    pod(x * 34, 12, 15, 62, 12, 1, iron);
    for (const y of [7, 23, 39]) {
      disc(x * 34, y, 13, 5, 5, silk, brass, 0.8);
      disc(x * 34, y, 18, 3, 1, light);
    }
  }
  cabin(-15, -20, 18, 45, 29, 15);
  roof(-15, -20, 33, 57, 33, 11);
  gate(0, -6, 1, 24, 16);
  disc(29, -16, 18, 13, 12, silk, brass, 0.92);
  pod(29, -16, 17, 17, 30, 40, iron, brass, 0.54);
  cabin(29, -16, 53, 22, 22, 12);
  crane(-5, -16, 70, 82);
  finish('dock');

  // An armillary sight surrounds a vertical beam emitter.
  hull(84, 72);
  disc(0, 0, 14, 35, 16, iron, brass, 0.85);
  disc(0, 0, 30, 24, 6, silk, steel);
  disc(0, 0, 36, 19, 2, jade, light);
  for (const s of both) {
    strut([s * 34, 0, 15], [s * 36, 0, 54], 6, 3, silk, brass);
    strut([s * 36, 0, 54], [s * 30, 0, 72], 3, 0.5, bronze, brass);
    strut([s * 20, 21, 12], [s * 17, 19, 39], 4, 2.5, bronze, silk);
  }
  gate(0, 26, 0, 18, 19);
  for (const b of [0.5, -0.5, 1]) {
    const at = i => {
      const a = (i * Math.PI) / 12;
      return [31 * Math.cos(a), 31 * Math.sin(a) * Math.sqrt(1 - b * b), 61 + 31 * b * Math.sin(a)];
    };
    for (let i = 0; i < 24; i++) rail(at(i), at(i + 1), 1.65, b === 1 ? gold : brass);
  }
  turn(
    0,
    0,
    34,
    'z',
    [
      [0, 1],
      [12, 2, light],
      [27, 15, glass],
      [42, 2, jade],
      [65, 0, light],
    ],
    6
  );
  finish('nexus');

  hull(76, 61);
  pod(0, 0, 67, 55, 14, 12, iron, brass);
  pod(0, 0, 65, 53, 26, 4, jade, light, 1);
  pod(0, 0, 70, 57, 30, 6, iron, steel);
  pod(0, 0, 62, 48, 36, 4, silk, shade, 0.75);
  disc(0, 0, 40, 14, 3, brass, iron);
  vents(0, 0, 43);
  for (const j of [-1, 0, 1]) pod(30, j * 11, 8, 6, 26, 4, black, steel);
  for (const s of both) {
    pod(s * 23, 22, 11, 12, 14, 23, steel, brass);
    rail([34, s * 10, 14], [31, s * 10, 30], 2.4, bronze);
  }
  gate(0, 26, 0, 19, 17);
  finish('bunker');

  for (const type of ['tower', 'antiair']) {
    hull(68, 62);
    disc(0, 0, 14, 26, 25, iron, brass, 0.73);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      strut([24 * Math.cos(a), 24 * Math.sin(a), 12], [18 * Math.cos(a), 18 * Math.sin(a), 39], 5, 3, silk, brass);
      disc(24 * Math.cos(a), 24 * Math.sin(a), 14, 5, 4, steel, brass);
    }
    disc(0, 0, 39, 18, 5, jade, light);
    disc(0, 0, 44, 20, 4, iron, steel);
    if (type === 'tower') {
      disc(0, 0, 48, 11, 3, jade, light);
      for (const s of both) {
        strut([s * 15, 0, 46], [s * 25, 0, 65], 6, 4.5, iron, silk);
        strut([s * 25, 0, 65], [s * 11, 0, 80], 4.5, 1, bronze, brass);
        turn(
          s * 25,
          0,
          65,
          'y',
          [
            [0, 6],
            [7, 6, brass],
            [7, 4, iron],
            [8, 3, iron],
            [8, 0, light],
          ],
          8
        );
      }
      turn(
        0,
        0,
        51,
        'z',
        [
          [0, 1],
          [14, 12, jade],
          [33, 0, light],
        ],
        6
      );
    } else {
      for (const x of both)
        for (const y of both) {
          const at = h => [x * 10 + h * 0.35, y * (9 + h * 0.07), 46 + h];
          strut(at(0), at(24), 7.5, 7.5, steel, silk);
          strut(at(7), at(10), 8.2, 8.2, iron, brass);
          strut(at(24), at(28), 7.6, 7.6, bronze, gold);
          strut(at(28), at(33), 6, 6, iron, tin);
          strut(at(33), at(47), 5, 0.5, silk, sun);
        }
    }
    finish(type);
  }
  pod(0, 0, 74, 67, 0, 9, iron, steel);
  pod(0, 0, 66, 59, 9, 28, iron, bronze);
  pod(0, 0, 62, 56, 37, 6, brass, silk);
  pod(0, 0, 67, 60, 25, 4, steel, brass);
  for (const s of both) {
    strut([s * 18, 30, 0], [s * 18, 26, 41], 5, 4, steel, brass);
    strut([33, s * 17, 0], [29, s * 17, 41], 5, 4, steel, brass);
  }
  pod(0, 0, 36, 22, 43, 3, iron, steel);
  vents(0, 0, 46, 2.5);
  finish('wall');
  return sprites;
}
