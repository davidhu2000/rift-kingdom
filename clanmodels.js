'use strict';

const clanVehicles = ['camp', 'windrider', 'rockbreaker'];
const clanTurrets = ['windrider', 'rockbreaker'];

// The road market carries the Black Market's pierced trade coin on its canopy.
function clanHull(type, part, mesh, wheel, disc, vents, lamps) {
  const { pod, turn, deck, strut } = mesh;
  const { iron, black, steel, tin, silk, shade, brass, gold, bronze, glass, light, lamp, both, quad, rail } =
    wharfTools(mesh);

  if (type === 'camp') {
    const open = part / 4;
    pod(0, 0, 77, 41, 5, 13, black, steel);
    pod(0, 0, 79, 44, 16, 6, iron, brass);
    pod(26, 0, 28, 37, 21, 10, shade, silk);
    pod(24, 0, 29, 35, 28, 9, glass, iron, 0.64);
    pod(20, 0, 18, 28, 36, 4, bronze, silk);
    pod(39, 0, 7, 32, 9, 5, steel, tin);
    pod(40, 0, 4, 19, 15, 11, iron, steel);
    for (let j = -2; j <= 2; j++) pod(42, j * 3, 1.5, 1.5, 15, 10, tin, brass);
    rail([34, 0, 38], [39, 0, 28], 1.3, iron);
    for (let j = 0; j < 4; j++) pod(15 + j * 3, 0, 1.7, 16, 40, 1, steel, tin);
    for (const s of both) {
      for (const x of [-29, -10, 25]) {
        wheel(x, s * 17, 10, 10, 10, s);
        pod(x, s * 22, 20, 13, 19, 4, bronze, iron);
      }
      pod(39, s * 13, 3, 7, 17, 4, brass, light);
      rail([33, s * 11, 37], [38, s * 16, 28], 1.3);
      rail([16, s * 12, 38], [19, s * 19, 22], 1.8, iron);
      lamps.push([41, s * 13, 19]);
      for (const x of [-24, -4]) {
        pod(x, s * 12, 19, 15, 22, 12, bronze, tin);
        for (const dx of [-5, 5]) pod(x + dx, s * 12, 2, 16, 22, 13, iron);
      }
      // Outriggers pull the striped canopy outward when the wheels stop.
      const eave = 22 + 12 * open;
      const edge = (x, r) => [x, r * eave * s, 47 - open * 2 - 12 * r * r];
      for (const x of [-32, 10]) {
        rail([x, s * 18, 21], edge(x, 0.72), 1.65, bronze);
        rail([x, s * 18, 24], edge(x, 1), 1.35);
        const [a, b, c] = edge(x, 1);
        disc(a, b, c - 8, 3, 7, lamp, brass);
        disc(a, b, c - 10, 2.2, 2.2, iron, gold);
      }
      for (let j = 0; j < 5; j++) {
        const x = -34 + j * 9;
        for (let i = 0; i < 4; i++) {
          const a = i / 4,
            b = a + 0.25;
          quad(j % 2 ? shade : silk, edge(x, a), edge(x + 9, a), edge(x + 9, b), edge(x, b));
          rail(edge(x, a), edge(x, b), 0.8, j ? bronze : gold);
        }
        const [l, y, z] = edge(x, 1);
        quad(j % 2 ? gold : silk, edge(x, 1), edge(x + 9, 1), [l + 7, y, z - 5], [l + 2, y, z - 5]);
      }
      rail(edge(-34, 1), edge(11, 1), 1.2);
      // Split silk streamers trail in transit and hang lower at rest.
      const [x, y, h] = edge(-34, 0.58);
      const a = [x, y, h],
        b = [x, y, h - 12];
      const fold = [-41, y + s * 5, 37 - 5 * open],
        hem = [-41, y + s * 5, 24 - 5 * open];
      const point = [-52, y + s, 27 - open * 4],
        notch = [-45, y + s * 3, 28 - 3 * open];
      rail(a, b, 1.3);
      quad(silk, a, b, hem, fold);
      mesh.parts.push(
        [shade, fold, hem, notch],
        [0xfff6db, fold, notch, point],
        [gold, notch, hem, [-50, y + s, 14 - open * 3]]
      );
      rail(a, fold, 0.95, gold);
      rail(fold, point, 0.95, gold);
    }
    const z = 47 - open * 2;
    disc(-10, 0, z - 3, 14, 4, iron, brass);
    disc(-10, 0, z + 1, 11, 1, gold, lamp);
    pod(-10, 0, 9, 9, z + 2, 1, bronze, black, 1);
    return;
  }

  if (type === 'windrider') {
    if (part === 'upper') {
      disc(0, 0, 18, 12, 6, iron, brass);
      pod(-3, 0, 22, 18, 24, 9, shade, silk, 0.68);
      disc(-4, 0, 32, 6, 2, bronze, glass);
      disc(-4, 0, 34, 3.5, 1, glass, light);
      for (const s of both) {
        const y = 10 * s;
        strut([-13, y, 25], [13, y, 36], 4, 4, iron, tin);
        strut([4, y, 32], [20, y, 40], 4.3, 3, shade, silk);
        strut([19, y, 40], [30, y, 46], 2.6, 2, steel, brass);
        strut([28, y, 45], [32, y, 47], 3, 3, bronze, light);
        vents.push([33, y, 48]);
      }
      return;
    }
    // Two swept split wings and a pair of jade lift fans flank the gunner.
    pod(0, 0, 61, 23, 8, 12, iron, silk);
    pod(20, 0, 24, 14, 19, 5, brass, glass, 0.69);
    strut([21, 0, 13], [47, 0, 16], 9, 0.7, shade, gold);
    for (const s of both) {
      const tip = [-30, s * 42, 26];
      deck(
        10,
        17,
        iron,
        [
          [29, s * 7],
          [-22, s * 40],
          [-31, s * 31],
          [-9, s * 6],
        ],
        silk
      );
      strut([23, s * 8, 15], tip, 3.1, 0.7, bronze, gold);
      strut([-5, s * 13, 13], tip, 6, 0.4, shade, silk);
      strut([-5, s * 13, 12], [-45, s * 24, 22], 5, 0.4, iron, gold);
      strut([29, s * 4, 18], [40, 0, 17], 1.5, 0.6, glass, light);
      for (const x of [13, 18, 23]) pod(x, s * 4, 2, 5, 24, 1, iron, light);
      const y = s * 23;
      pod(-16, y, 44, 15, 7, 12, iron, steel);
      pod(-35, y, 6, 15, 9, 9, glass, light);
      vents.push([-39, y, 13]);
      disc(-6, y, 17, 12, 5, iron, brass);
      disc(-6, y, 22, 10, 2, bronze, light);
      disc(-6, y, 24, 7, 1, glass, black);
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3;
        strut([-6, y, 25], [-6 + Math.cos(a) * 7, y + Math.sin(a) * 7, 25], 0.5, 1.4, tin);
      }
      disc(-6, y, 25, 3, 2, bronze, gold);
    }
    return;
  }

  if (part === 'upper') {
    // Stone clan. Capacitor banks feed a long forked rail with a luminous core.
    disc(0, 0, 25, 16, 4, bronze, steel);
    pod(-9, 0, 36, 35, 28, 13, iron, silk, 0.73);
    pod(-15, 0, 20, 23, 40, 3, bronze, iron);
    for (let j = 0; j < 4; j++) pod(-22 + 4 * j, 0, 2, 17, 43, 1.5, steel, tin);
    for (const s of both) {
      const y = 15 * s;
      turn(
        -6,
        y,
        34,
        'x',
        [
          [-17, 0],
          [-17, 8, bronze],
          [-12, 9, brass],
          [9, 9, shade],
          [11, 8, gold],
          [14, 7, iron],
          [14, 0, steel],
        ],
        8
      );
      for (const x of [-15, -9, -3]) {
        turn(
          x,
          y,
          34,
          'x',
          [
            [0, 9.5],
            [2, 9.5, lamp],
          ],
          8
        );
      }
      const rear = [3, s * 9, 35],
        front = [41, s * 5, 37];
      strut(rear, front, 5.4, 3.8, iron, steel);
      strut([4, s * 9, 41], [40, s * 5, 41], 1.2, 0.7, brass, gold);
      strut([14, s * 11, 35], [39, s * 8, 37], 3.5, 1, shade, silk);
    }
    strut([-7, 0, 35], [44, 0, 37], 3.5, 1, light, 0x54ebff);
    pod(28, 0, 6, 23, 29, 15, bronze, brass, 1);
    pod(28, 0, 4, 8, 44, 1, black, light);
    vents.push([44, 0, 37]);
    return;
  }
  pod(0, 0, 75, 39, 7, 15, black, steel);
  pod(-2, 0, 69, 41, 18, 8, shade, silk);
  for (const s of both) {
    for (const x of [-26, 0, 26]) {
      wheel(x, s * 17, 13, 13, 16, s);
      pod(x, s * 25, 24, 18, 23, 5, iron, x ? silk : steel);
      pod(x, s * 30, 12, 4, 28, 1, bronze, brass);
      for (const i of [-4, 4]) strut([x + i + 3, s * 18, 28], [x + i - 3, s * 26, 28], 1.2, 0.8, iron, x ? brass : tin);
    }
    strut([43, 0, 11], [35, s * 25, 14], 6, 4, black, steel);
    strut([42, 0, 20], [33, s * 26, 21], 4, 3, bronze, brass);
    strut([44, s * 9, 8], [28, s * 13, 28], 3, 2, iron, tin);
    lamps.push([40, s * 15, 22]);
  }
  pod(23, 0, 12, 30, 25, 4, iron, glass);
  warPennant(mesh, -30, 9, 23);
}

function drawClanFans(ctx, f, width, time, moving) {
  // Use the heading of the cached hull. Project into its local rotor plane.
  const yaw = (Math.round((f.yaw * 16) / Math.PI) * Math.PI) / 16;
  const k = width / tileRadius;
  ctx.save();
  ctx.scale(k, k * 0.7);
  ctx.translate(0, (-25 * 0.714) / 0.7);
  ctx.rotate(yaw);
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(-6, s * 23);
    oval(ctx, 0, 0, 7, 7, '#152938');
    ctx.rotate(s * time * 5);
    for (let i = 0; i < 5; i++) {
      line(ctx, 2.8, 0, 6, 1.8 * s, moving ? '#a3ffef' : '#7f9eac', 2.2);
      ctx.rotate((2 * Math.PI) / 5);
    }
    oval(ctx, 0, 0, 2.8, 2.8, '#ffd889');
    ctx.restore();
  }
  ctx.restore();
}

function clanPortrait(type) {
  const { parts } = roverModel(type, 2, type === 'camp' ? 4 : '');
  const model = clanTurrets.includes(type) ? parts.concat(roverModel(type, 2, 'upper').parts) : parts;
  const yaw = type === 'windrider' ? 2.25 : 2.57,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  function project([x, y, z], p) {
    const forward = x * s + y * c;
    p[0] = 172 + 3 * (x * c - y * s);
    p[1] = 211 + 3 * (forward * 0.63 - z * 0.777);
    p[2] = 3 * (forward * 0.777 + z * 0.63);
  }
  return renderModel(model, project, 344, 2, null, true).tile;
}

// A sunken moon gate beneath two flared lintels. The dark aperture lets the
// route light shine through even under the outpost's allied cloak.
function hideoutArt(side) {
  const mesh = modelParts();
  const { pod, strut, turn } = mesh;
  const { black, steel, tin, bronze, brass, gold, jade, lamp, both, disc, rail } = wharfTools(mesh);
  const { skin, paint, trim, glass, glow } = hullFinishes[side];
  pod(0, -4, 106, 68, 0, 10, black, steel);
  pod(0, -9, 95, 53, 8, 11, bronze, skin);
  pod(0, -12, 73, 37, 14, 32, black, trim);
  for (let i = 0; i < 5; i++) pod(0, 44 - 6 * i, 39, 8, 0, 2 + i * 2, black, tin, 1);
  turn(
    0,
    -4,
    34,
    'y',
    [
      [-14, 32],
      [6, 34, skin],
      [9, 34, brass],
      [12, 33, trim],
      [16, 30, paint],
      [16, 26, brass],
      [18, 25, bronze],
      [19, 24, glow],
      [17, 22, jade],
      [11, 21, glass],
      [10, 20, skin],
      [10, 0, black],
    ],
    24
  );
  for (const s of both) {
    const x = 39 * s;
    pod(x, 4, 20, 49, 9, 18, steel, skin);
    for (const dx of [-4, 4]) pod(x + dx, 5, 3, 32, 26, 2, bronze, brass);
    pod(x, -12, 17, 29, 22, 24, skin, paint);
    pod(x, -10, 16, 25, 45, 4, bronze, brass);
    for (let i = 0; i < 2; i++) {
      const z = 41 + 8 * i;
      strut([s * 24, -15, z], [s * 54, -17, z + 11], 6, 2, trim, paint);
      strut([s * 26, -8, z], [s * 55, -15, z + 13], 1.8, 0.5, brass, gold);
    }
    rail([s * 22, 18, 10], [s * 22, 43, 2], 2, brass);
    const a = s * 31;
    disc(a, 27, 6, 8, 9, skin, brass, 0.74);
    disc(a, 27, 15, 5, 10, lamp, gold);
    disc(a, 27, 25, 7, 5, trim, gold, 0.46);
    disc(a, 27, 30, 1.7, 6, brass, glow);
    for (let j = 0; j < 3; j++) {
      const z = 20 + j * 6;
      rail([s * 6, 7, z], [0, 7, z + 4], 1.1, j === 2 ? glow : glass);
    }
    for (const u of [-1, 0, 1]) {
      const d = 0.3 * u;
      strut(
        [32 * s * Math.cos(d), 8, 34 + 32 * Math.sin(d)],
        [35 * s * Math.cos(d), 13, 34 + 35 * Math.sin(d)],
        2.1,
        1.8,
        bronze,
        gold
      );
    }
  }
  pod(0, -4, 25, 45, 59, 7, paint, skin);
  disc(0, 1, 66, 12, 5, bronze, brass);
  disc(0, 1, 71, 9, 2, brass, gold);
  pod(0, 1, 8, 8, 73, 1, skin, black, 1);
  return worksTile(mesh.parts, -0.36);
}
