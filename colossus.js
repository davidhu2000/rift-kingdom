'use strict';

// Taotie carries a crucible inside a walking bronze ritual vessel.
function colossusModel(phase, amount = 1) {
  const { parts, pod, turn, strut } = modelParts();
  const feet = [];
  const iron = 0x373040,
    bronze = 0x895130,
    brass = 0xcd8a44,
    gold = 0xffc867,
    edge = 0xffdf92,
    soot = 0x1e1627,
    plum = 0x7121b9,
    fire = 0xcb39ff,
    hot = 0xffafff;
  if (phase == null) amount = 0;
  const t = phase || 0,
    a = t * Math.PI * 2;
  const sway = -Math.sin(a) * amount,
    bounce = -Math.cos(2 * a) * 0.7 * amount;
  const panel = (color, p, q, r, s) => parts.push([color, p, q, r], [color, p, r, s]);

  // The skirt alternates engraved tiles and slits of light from inside the drum.
  turn(
    0,
    0,
    0,
    'z',
    [
      [9, 21],
      [12, 23, brass],
      [13, 22, soot],
      [21, 22, plum],
      [22, 24, bronze],
      [28, 24, iron],
      [29, 25, gold],
      [31, 0, bronze],
    ],
    16
  );
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8,
      x = Math.cos(angle),
      y = Math.sin(angle);
    const p = (r, z, d) => [r * x - d * y, r * y + d * x, z];
    strut(p(22, 12, 0), p(23, 22, 0), 2.2, 2.6, iron, bronze);
    const tile = (r, size, color) =>
      panel(color, p(r, 25 - size, -size), p(r, 25 + size, -size), p(r, 25 + size, size), p(r, 25 - size, size));
    tile(24.4, 2.9, brass);
    tile(24.6, 2, bronze);
    tile(24.8, 1, gold);
    for (const d of [3.5, 5]) panel(fire, p(22, 14, d), p(22, 20, d), p(22, 20, d + 0.6), p(22, 14, d + 0.6));
  }
  turn(
    0,
    0,
    31,
    'z',
    [
      [0, 19],
      [1, 19, brass],
      [2, 16, bronze],
      [8, 16, fire],
      [9, 17, iron],
      [10, 17, gold],
      [12, 16, bronze],
      [12, 14, edge],
      [9, 13, plum],
      [8, 0, fire],
    ],
    16
  );
  // The faceted melt rolls in toward a bright center.
  const pool = [0, 0, 43];
  const rim = [],
    melt = [];
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8,
      x = Math.cos(angle),
      y = Math.sin(angle);
    strut([18 * x, 18 * y, 31], [16 * x, 16 * y, 40], 1.4, 1, bronze, gold);
    const r = 10 + Math.sin(i * 2.4) * 2;
    rim.push([13.7 * x, 13.7 * y, 42.6]);
    melt.push([x * r, y * r, 42 + (i % 4) + 1.4 * amount * Math.sin(a + angle * 3)]);
  }
  for (let i = 0; i < rim.length; i++) {
    const j = (i + 1) % rim.length;
    parts.push(
      [i % 2 ? plum : 0x9810df, rim[i], rim[j], melt[j]],
      [i % 3 ? fire : 0xec4fff, melt[i], melt[j], rim[i]],
      [i % 3 ? fire : hot, melt[i], melt[j], pool]
    );
  }
  turn(
    0,
    0,
    43,
    'z',
    [
      [0, 5.8],
      [3, 4.7, hot],
      [8 + 2 * Math.cos(a) * amount, 0, 0xf8d4ff],
    ],
    7
  );
  for (const s of [-1, 1]) {
    for (const x of [-14, 12]) {
      const y = 16 * s;
      turn(
        x,
        y,
        29,
        'z',
        [
          [0, 6],
          [4, 5, brass],
          [5, 4, iron],
          [12, 4, plum],
          [13, 5, brass],
          [14, 4, bronze],
          [14, 2.7, edge],
          [13, 0, soot],
        ],
        8
      );
      for (const d of [-1, 1]) {
        for (const j of [-1, 1]) strut([x + 2 * d, y + 4 * j, 33], [x + 2 * d, y + 4 * j, 42], 0.5, 0.5, gold);
      }
    }
    strut([12, 13 * s, 32], [32, 7 * s, 30], 1.9, 2.1, bronze, gold);
    strut([-12, 13 * s, 32], [-30, 8 * s, 28], 1.9, 2.1, bronze, gold);
  }

  // The rear counterweight and banks of amber-edged exhaust louvers.
  pod(-22, 0, 17, 35, 13, 14, iron, bronze);
  pod(-23, 0, 17, 31, 26, 3, brass, gold);
  for (let y = -12; y <= 12; y += 4) {
    strut([-32, y, 14], [-32, y, 29], 1.35, 1.35, bronze, gold);
    strut([-32, y, 29], [-24, y, 29], 1.35, 1.35, iron, brass);
    panel(fire, [-34, y - 0.6, 16], [-34, y + 0.6, 16], [-34, y + 0.6, 23], [-34, y - 0.6, 23]);
  }

  // Animal mask cast into the prow, with angular brows above inset violet eyes.
  pod(30, 0, 19, 31, 12, 15, bronze, brass);
  pod(33, 0, 18, 27, 15, 14, soot, iron);
  pod(30, 0, 18, 24, 28, 3, brass, gold);
  pod(30, 0, 15, 19, 31, 2, iron, bronze);
  pod(39, 0, 14, 17, 10, 6, iron, bronze);
  pod(44, 0, 5, 17, 13, 3, bronze, gold);
  pod(46, 0, 5, 7, 8, 5, bronze, brass);
  strut([40, 0, 30], [48, 0, 16], 2.6, 1.7, brass, gold);
  strut([26, 0, 32], [35, 0, 36], 2.7, 2, brass, gold);
  strut([35, 0, 36], [39, 0, 31], 2, 1.5, bronze, gold);
  for (let i = 0; i < 4; i++) {
    const x = 43.5 + 1.7 * i,
      z = 30 - 3 * i;
    strut([x, -1.4, z], [x, 1.4, z], 0.45, 0.45, bronze);
  }
  for (const s of [-1, 1]) {
    strut([44, 2 * s, 19], [43, 11 * s, 22], 2.5, 1.7, plum, fire);
    strut([46, 3 * s, 20], [45, 10 * s, 23], 1.2, 0.3, hot, 0xffedff);
    strut([43, 2 * s, 23], [40, 11 * s, 27], 2.1, 2.5, bronze, gold);
    strut([40, 11 * s, 27], [37, 14 * s, 30], 2.5, 1.2, brass, edge);
    strut([44, 4 * s, 16], [40, 14 * s, 19], 1.6, 1.9, brass, gold);
    strut([46, 6 * s, 14], [46, 6 * s, 9], 1.7, 0.6, gold, edge);
    pod(43, 11 * s, 4, 4, 13, 4, bronze, brass);
    strut([28, 6 * s, 33], [35, 6 * s, 33], 1, 0.9, bronze, edge);
    strut([39, 14 * s, 22], [31, 15 * s, 22], 1, 1, iron, brass);
    // Sweep an engraved crescent around each temple. The ridge and side band
    // taper into the point along the same curve as the cast core.
    const colors = [gold, bronze, iron, bronze, brass, bronze, gold, iron, brass, bronze];
    let last;
    for (let i = -1; i <= 10; i++) {
      const bend = (Math.max(0, i) * Math.PI) / 10;
      const size = 5.5 * (1 - (bend / Math.PI) ** 1.4) + 0.08;
      const ring = colors.map((_, j) => {
        const angle = (2 * (j + 0.5) * Math.PI) / colors.length;
        const r = 12 + size * Math.sin(angle);
        return [31 + size * Math.cos(angle), s * (i < 0 ? 12 : 23 + r * Math.sin(bend)), 36 - r * Math.cos(bend)];
      });
      if (last)
        for (let j = 0; j < ring.length; j++) {
          const k = (j + 1) % ring.length;
          panel(j === 9 && i % 2 ? brass : colors[j], last[j], last[k], ring[k], ring[j]);
        }
      last = ring;
    }
  }
  // All points shared by adjacent faces must move exactly once.
  if (amount)
    for (const p of new Set(parts.flat()))
      if (Array.isArray(p)) {
        p[1] += sway;
        p[2] += bounce;
      }

  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      // 70% of a stride is planted. Smoothstep returns the foot to the front
      // at matching ground velocity, so the toes do not skid on touchdown.
      const step = (t + (side > 0 ? 0.5 : 0) + (end < 0 ? 0.25 : 0)) % 1;
      const swing = Math.max(0, (step - 0.7) / 0.3);
      const x = 22 * end + 33 * amount * (0.35 - step + swing * swing * (3 - 2 * swing));
      const lift = 6 * amount * Math.sin(Math.PI * swing) ** 2;
      const y = side * (30 + 0.3 * lift);
      feet.push([x, y, lift]);
      const hip = [end * 18, side * 16 + sway, 18 + bounce];
      const ankle = [x, y, lift + 4];
      // Two equal links bend in the vertical plane through the leg.
      const dx = x - hip[0],
        dy = y - hip[1],
        dz = ankle[2] - hip[2];
      const run = Math.hypot(dx, dy),
        span = Math.hypot(run, dz);
      const bend = Math.sqrt(Math.max(0, 14 * 14 - (span * span) / 4)) / span;
      const knee = [
        hip[0] + dx * (0.5 - (bend * dz) / run),
        hip[1] + dy * (0.5 - (bend * dz) / run),
        hip[2] + dz / 2 + bend * run,
      ];
      const [kx, ky, kz] = knee;
      strut(hip, knee, 5.9, 5.2, iron, bronze);
      strut([hip[0], hip[1], hip[2] + 5], [kx, ky, kz + 5], 3.7, 2.5, brass, gold);
      strut([hip[0], hip[1], hip[2] + 8], [kx, ky, kz + 7.4], 1.4, 0.9, bronze, iron);
      // Keep each shin plate aligned with its ankle as the knee folds over it.
      const point = (j, h) => {
        const theta = (Math.PI * (j + 0.5)) / 4,
          r = 5.2 + h;
        return [
          x + (kx - x) * h + r * Math.cos(theta),
          y + (ky - y) * h + r * Math.sin(theta),
          ankle[2] + (kz - ankle[2]) * h,
        ];
      };
      for (let i = 0; i < 8; i++) {
        panel(i % 2 ? iron : bronze, point(i, 0), point(i + 1, 0), point(i + 1, 1), point(i, 1));
        panel(brass, point(i, -0.15), point(i + 1, -0.15), point(i + 1, 0), point(i, 0));
      }
      turn(
        kx,
        ky,
        kz,
        'y',
        [
          [0, 6.2],
          [5 * side, 6, bronze],
          [6 * side, 5.4, gold],
          [6 * side, 3.8, bronze],
          [6.2 * side, 3.3, iron],
          [6.5 * side, 2.3, brass],
          [6.5 * side, 0, bronze],
        ],
        8
      );
      pod(x, y, 12, 12, lift, 4, soot, brass);
      for (const toe of [-1, 0, 1]) {
        pod(x + 5 - 2 * Math.abs(toe), y + toe * 5.1, 9, 4.5, lift, 5, bronze, gold, 0.55);
      }
    }
  return { parts, feet };
}
