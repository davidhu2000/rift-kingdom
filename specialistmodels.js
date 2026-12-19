'use strict';

// Each rotating assembly shares its pivot with the existing independent rover sights.
const specialistVehicles = ['flak', 'frostwheel', 'arbalest', 'breaker', 'kiln', 'jackal', 'hook'];
const specialistTurrets = ['flak', 'arbalest', 'breaker', 'kiln', 'hook'];
const specialistTracks = { arbalest: [19, 68], breaker: [28, 78], kiln: [23, 70] };

function specialistHull(type, side, part, mesh, wheel, disc, vents, lamps) {
  const { deck, pod, strut, turn } = mesh;
  const { paint, trim, skin, metal, brass, glass, glow } = hullFinishes[side];
  const coal = 0x151d29,
    iron = 0x34404d,
    ivory = 0xfff3cb,
    copper = 0xbd6d31,
    fire = 0xffaf45;
  const signs = [-1, 1];
  if (type === 'frostwheel') {
    // Split porcelain annulus. Jade vanes float in the gap between the halves.
    turn(
      0,
      0,
      0,
      'z',
      [
        [6, 0],
        [6, 16, trim],
        [8, 22, brass],
        [11, 26, glass],
        [14, 25, glow],
        [18, 22, trim],
        [18, 0, paint],
      ],
      16
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const arc = (r, theta) => [r * Math.cos(a + theta), r * Math.sin(a + theta)];
      const petal = (inner, outer) => [
        arc(inner, -0.32),
        arc(outer, -0.38),
        arc(outer + 3, 0),
        arc(outer, 0.3),
        arc(inner, 0.35),
      ];
      deck(7, 12, trim, petal(19, 38), brass);
      deck(11, 18, paint, petal(22, 38), skin);
      deck(18, 20, brass, petal(24, 30), glass);
      strut([...arc(31, -0.18), 18], [...arc(32, 0.18), 18], 1.65, 1.65, paint);
      strut([...arc(31, 0), 19], [...arc(37, 0), 18], 1.7, 0.25, brass, glow);
      const spoke = arc(18, 0);
      strut([...spoke, 16], [...arc(12, 0), 23], 2.7, 1.6, glass, glow);
    }
    turn(
      0,
      0,
      18,
      'z',
      [
        [0, 14],
        [4, 15, brass],
        [5, 12, trim],
        [7, 11, 0x54ebff],
        [16, 7, glass],
        [22, 0, glow],
      ],
      6
    );
    for (const s of signs) {
      strut([23, 14 * s, 16], [45, 7 * s, 15], 4.3, 1.4, trim, skin);
      strut([29, 13 * s, 19], [42, 8 * s, 17], 1.5, 0.45, brass, glow);
      pod(-30, 12 * s, 14, 9, 9, 9, trim, paint);
      pod(-38, 12 * s, 3, 9, 10, 7, glow);
      vents.push([-41, 12 * s, 13]);
    }
    return;
  }

  if (part === 'upper') {
    disc(0, 0, 21, 15, 4, coal, brass);
    disc(0, 0, 25, 12, 3, iron, metal);
    if (type === 'flak') {
      // Two elevated launch rails flank a narrow target acquisition mast.
      pod(-2, 0, 20, 30, 25, 7, iron, paint);
      for (const s of signs) {
        const y = s * 17;
        strut([-21, y, 25], [14, y, 39], 9, 9, trim, paint);
        strut([-16, y, 36], [8, y, 45], 6, 6, paint, skin);
        strut([-15, y, 42], [6, y, 50], 2.5, 2.5, brass, trim);
        for (let i = 0; i < 3; i++)
          strut([-14 + i * 4, y - 5, 43 + 1.52 * i], [-14 + i * 4, y + 5, 43 + 1.52 * i], 1, 1, metal);
        for (const d of [-4, 4]) {
          const lane = y + d;
          strut([10, lane, 37], [18, lane, 40], 4.5, 4.5, coal, brass);
          strut([18, lane, 40], [24, lane, 42], 3.3, 2.7, ivory);
          strut([24, lane, 42], [31, lane, 44], 2.7, 0, paint, fire);
          strut([-23, lane, 24], [-26, lane, 23], 3.5, 3, metal, coal);
        }
        for (let j = 0; j < 3; j++)
          strut([-13 + 6 * j, y + 8 * s, 25 + 2.4 * j], [-17 + 6 * j, y + 8 * s, 33 + 2.4 * j], 1.4, 1.4, brass);
        vents.push([30, y, 44]);
      }
      disc(-9, 0, 30, 5, 12, coal, brass);
      pod(-9, 0, 6, 18, 41, 6, trim, metal);
      pod(-5, 0, 2, 15, 42, 3, glow);
      if (side === 2) warPennant(mesh, -14, 0, 33);
    } else if (type === 'arbalest') {
      // The bow's outer limbs curve forward past the cable pulleys.
      pod(-3, 0, 52, 16, 26, 8, trim, skin);
      for (const s of signs) {
        strut([-28, 7 * s, 33], [25, 7 * s, 34], 3, 2.3, paint, brass);
        strut([15, 4 * s, 31], [19, 21 * s, 36], 4.5, 3.3, trim, brass);
        strut([19, 21 * s, 36], [3, 37 * s, 35], 3.4, 2.4, paint, ivory);
        strut([3, 37 * s, 35], [8, 44 * s, 38], 2.4, 0.5, brass, glow);
        strut([7, 6 * s, 29], [10, 19 * s, 31], 2, 1.8, brass, ivory);
        strut([10, 19 * s, 31], [3, 37 * s, 35], 1.8, 1, paint, brass);
        disc(3, 37 * s, 34, 4, 4, trim, glow);
        strut([3, 37 * s, 38], [-26, 2 * s, 36], 0.95, 0.95, 0x54ebff);
        strut([-24, 2 * s, 37], [-34, 7 * s, 41], 2, 0.3, brass, ivory);
        strut([40, 0, 36], [30, 8 * s, 37], 3, 0.3, glass, glow);
      }
      strut([-30, 0, 36], [37, 0, 36], 2, 2, brass, 0x54ebff);
      strut([35, 0, 36], [46, 0, 37], 5, 0, trim, ivory);
      disc(13, 0, 36, 5, 3, brass, glass);
      disc(13, 0, 39, 2.5, 1, glow);
      vents.push([46, 0, 37]);
    } else if (type === 'breaker') {
      pod(-6, 0, 43, 37, 27, 12, trim, paint, 0.76);
      pod(-8, 0, 27, 17, 37, 4, iron, skin);
      disc(-9, 0, 40, 7.5, 2, metal, trim);
      pod(-7, 0, 5, 10, 42, 1.8, iron, brass);
      pod(-6, 0, 2, 8, 43, 1.4, glass, glow);
      for (const s of signs) {
        pod(-1, s * 15, 30, 12, 31, 8, skin, paint);
        pod(10, s * 14, 7, 12, 36, 5, brass, ivory);
        for (let i = 0; i < 3; i++) pod(-15 + i * 6, s * 13, 3, 9, 38, 3, trim, metal);
      }
      turn(
        0,
        0,
        33,
        'x',
        [
          [10, 10],
          [18, 10, iron],
          [21, 9, brass],
          [22, 7, coal],
          [35, 6, metal],
          [36, 8, trim],
          [42, 8, paint],
          [44, 7, brass],
          [44, 5, coal],
          [45, 3, fire],
          [45, 0, fire],
        ],
        8
      );
      for (let i = 0; i < 3; i++) pod(23 + i * 4, 0, 2, 11, 37, 3, coal, brass);
      vents.push([46, 0, 33]);
    } else if (type === 'kiln') {
      // A thick crucible fed by the two return pipes. The furnace bell faces skyward.
      turn(
        -4,
        0,
        25,
        'z',
        [
          [0, 13],
          [6, 15, coal],
          [8, 16, brass],
          [13, 16, paint],
          [14, 13, copper],
          [16, 13, coal],
          [18, 17, brass],
          [21, 17, iron],
          [21, 13, ivory],
          [19, 11, paint],
          [15, 10, fire],
          [15, 0, 0xffec8b],
        ],
        12
      );
      for (const s of signs) {
        strut([-4, s * 10, 34], [10, s * 19, 30], 3, 3, brass, copper);
        strut([10, s * 19, 30], [20, s * 7, 31], 3, 3, iron, metal);
        strut([6, 6 * s, 35], [28, 6 * s, 42], 5.8, 6.5, trim, paint);
        strut([24, 6 * s, 41], [30, 6 * s, 43], 6.7, 6.7, iron, brass);
        strut([30, 6 * s, 43], [31, 6 * s, 43], 5.4, 5.4, coal);
        strut([31, 6 * s, 43], [32, 6 * s, 43], 3.7, 3.7, fire, 0xffeca8);
        for (let i = 0; i < 3; i++)
          strut([13 + 4 * i, 3 * s, 43 + 1.15 * i], [13 + 4 * i, 10 * s, 43 + 1.15 * i], 1.1, 1.1, brass, fire);
        vents.push([32, 6 * s, 43]);
      }
    } else if (type === 'hook') {
      // Deep cable spool mounted crosswise beneath a two-barbed retrieval lance.
      pod(-1, 0, 38, 17, 25, 8, trim, paint);
      turn(-8, 0, 35, 'y', [
        [-15, 0],
        [-15, 11, brass],
        [-12, 11, trim],
        [-12, 8, iron],
        [12, 8, metal],
        [12, 11, trim],
        [15, 11, paint],
        [15, 0, brass],
      ]);
      for (let j = -3; j <= 3; j++)
        turn(
          -8,
          j * 3,
          35,
          'y',
          [
            [0, 8.5],
            [1.5, 8.5, coal],
          ],
          12
        );
      for (const s of signs) {
        turn(
          -8,
          16 * s,
          35,
          'y',
          [
            [0, 8],
            [3 * s, 8, iron],
            [3 * s, 5, brass],
            [4 * s, 5, coal],
            [4 * s, 0, glow],
          ],
          8
        );
        strut([-18, 16 * s, 24], [12, 8 * s, 34], 2, 2, brass);
        strut([14, 4 * s, 34], [29, 7 * s, 36], 3, 3, trim, paint);
        strut([40, 0, 36], [27, 14 * s, 37], 4, 2, brass, ivory);
        strut([27, 14 * s, 37], [32, 7 * s, 36], 2, 0.6, paint, glow);
      }
      strut([0, 0, 34], [44, 0, 36], 3, 2, iron, glow);
      strut([38, 0, 36], [46, 0, 36], 4, 0, brass, ivory);
      vents.push([46, 0, 36]);
    }
    return;
  }

  const tracked = specialistTracks[type],
    buggy = type === 'jackal';
  const [span, len] = tracked || [buggy ? 19 : 22, 76];
  pod(-1, 0, len - 6, span * 1.7, 6, 12, coal, iron);
  pod(0, 0, len - 4, span * 1.65, 15, 7, trim, paint);
  for (const s of signs) {
    const y = s * span;
    if (tracked) {
      pod(0, y, len, 16, 1, 15, coal, iron, 1);
      for (let j = 0; j < 4; j++) wheel((j - 1.5) * len * 0.235, y + 3 * s, 9, len * 0.11, 6, s);
      pod(0, y, len, 17, 15, 4, metal, iron);
      for (let i = -2; i <= 2; i++) {
        const x = (i * len) / 5;
        pod(x, y, len / 5 - 1, 18, 18, 4, skin, i === -2 ? metal : paint);
        pod(x + 1, y, 2.3, 14, 22, 1.4, brass);
      }
    } else {
      for (const x of buggy ? [-25, 23] : [-27, -4, 24]) {
        wheel(x, y - 4 * s, 11, buggy ? 12.5 : 11, 12, s);
        pod(x, y, 21, 14, 21, 3, iron, buggy ? metal : paint);
        pod(x, y + s * 6, 15, 2.2, 23, 1.8, brass);
      }
    }
    pod(len / 2 - 2, s * 12, 5, 8, 11, 6, brass, glow);
    pod(1 - len / 2, s * 12, 3, 7, 12, 5, iron, fire);
    for (let i = 0; i < 4; i++) pod(-len / 2 + 7 + i * 3.5, 8 * s, 1.7, 11, 22, 1.2, coal);
  }
  if (type === 'breaker') {
    // Faceted siege apron. Raised ruby edging marks the reduced-damage arc.
    for (const s of signs) {
      strut([45, 0, 14], [30, s * 36, 14], 6, 5, trim, paint);
      strut([44, 0, 21], [30, s * 36, 21], 5, 4, paint, brass);
      strut([42, 0, 26], [35, s * 17, 26], 2.5, 1.6, coal, ivory);
      for (let i = 0; i < 4; i++) {
        const x = 47 - 3.6 * i,
          y = (4 + i * 8.5) * s;
        strut([x, y, 5], [x - 4, y, 22], 3, 2.7, iron, i % 2 ? brass : metal);
      }
    }
    pod(22, 0, 12, 23, 22, 4, iron, metal);
    pod(25, 0, 5, 19, 25, 3, glass, fire);
  } else if (type === 'kiln') {
    for (const s of signs) {
      turn(0, 23 * s, 27, 'x', [
        [-28, 0],
        [-28, 6, metal],
        [-25, 8, brass],
        [19, 8, trim],
        [23, 6, brass],
        [23, 0, coal],
      ]);
      for (const x of [-19, -7, 5, 17])
        turn(x, 23 * s, 27, 'x', [
          [0, 8.5],
          [3, 8.5, x === -19 || x === 17 ? iron : fire],
        ]);
    }
  } else if (buggy) {
    // Offset cockpit, two aft mine rails and forward whiskers.
    pod(12, 0, 26, 22, 22, 9, trim, glass);
    pod(9, 0, 18, 23, 30, 4, iron, glass);
    for (const s of signs) {
      strut([35, s * 10, 16], [13, s * 12, 31], 2, 2, iron, brass);
      strut([0, 8 * s, 34], [17, 8 * s, 34], 1.5, 1.5, brass);
      strut([17, 8 * s, 34], [27, 10 * s, 23], 1.5, 1.5, iron, brass);
      strut([30, 9 * s, 15], [45, 21 * s, 20], 2.5, 0.25, metal, ivory);
      strut([-38, 14 * s, 23], [-1, 14 * s, 23], 2.3, 2.3, brass, iron);
      for (const x of [-26, -11]) {
        disc(x, 8 * s, 22, 7, 4, coal, brass);
        disc(x, 8 * s, 26, 6, 3, trim, paint);
        pod(x, 8 * s, 10, 3, 29, 1, metal, iron);
        disc(x, 8 * s, 29, 2.5, 1, glow);
        lamps.push([x, 8 * s, 30]);
      }
    }
    warPennant(mesh, -17, 15, 24);
  } else {
    pod(24, 0, 18, 30, 20, 8, skin, metal, 0.7);
    pod(26, 0, 10, 26, 26, 4, glass, trim);
    pod(22, 0, 10, 28, 29, 2, brass, skin);
    if (type === 'hook') warPennant(mesh, -25, 15, 24);
  }
}

function specialistVehiclePortrait(type, side) {
  const hull = roverModel(type, side, '');
  const parts = specialistTurrets.includes(type)
    ? hull.parts.concat(roverModel(type, side, 'upper').parts)
    : hull.parts;
  // Faces left for the low-detail sprite path. Frame both turrets and tracks tightly.
  const yaw = type === 'arbalest' ? 2.2 : 2.51,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  function project([x, y, z], out) {
    const across = x * s + y * c;
    out[0] = 172 + 3.1 * (x * c - y * s);
    out[1] = 209 + 3.1 * (across * 0.63 - z * 0.777);
    out[2] = 3.1 * (across * 0.777 + z * 0.63);
  }
  return renderModel(parts, project, 344, side, null, true).tile;
}

function drawSpecialistVehicle(ctx, u, t, g, scale, bob) {
  drawRover(ctx, u, t, g, scale, bob);
  if (u.type !== 'frostwheel' || u.disabled > g.time) return;
  const w = u.width * 1.31;
  ctx.scale(w / tileRadius, (w / tileRadius) * 0.7);
  ctx.translate(0, -25);
  ctx.rotate(settings.motion ? t * 1.9 + u.id : 0);
  for (let j = 0; j < 6; j++) {
    ctx.beginPath();
    ctx.arc(0, 0, 25, 0, 0.64);
    ctx.strokeStyle = '#9dffffcc';
    ctx.lineWidth = 1.9;
    ctx.stroke();
    light(ctx, 25, 0, 6, '#78faff', 0.85);
    ctx.rotate(Math.PI / 3);
  }
}

// Draw only the latest successful connection, and only while both ends are visible.
function drawGrapnelTether(ctx, u, g, view) {
  const v = g.get(u.hooked);
  if (!v || !(v.pinned > g.time) || v.tether !== u.id || !view.sees(g, v)) return;
  const aim = onRoad.get(u)?.look ?? roverAngle(v.x - u.x, v.y - u.y);
  const scale = (u.width * 1.31) / tileRadius;
  const x = u.x + Math.cos(aim) * scale * 42,
    y = u.y + (Math.sin(aim) * 0.7 * 42 - 0.714 * 36) * scale;
  const endY = v.y - v.width * 0.2,
    dx = v.x - x,
    dy = endY - y;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + dx * 0.5, y + dy * 0.5 + Math.min(14, Math.hypot(dx, dy) * 0.09), v.x, endY);
  ctx.strokeStyle = '#301b11';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.strokeStyle = '#dc7832';
  ctx.lineWidth = 2.3;
  ctx.stroke();
  ctx.setLineDash([4, 5]);
  ctx.lineDashOffset = settings.motion ? g.time * 28 : 0;
  ctx.strokeStyle = '#fff4b5';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.translate(v.x, endY);
  ctx.rotate(Math.atan2(dy, dx));
  light(ctx, 0, 0, 13, '#ffac2f', 0.9);
  for (const s of [-1, 1]) line(ctx, -6, s * 5, 2, 0, '#fff6c4', 2.3);
  ctx.restore();
}
