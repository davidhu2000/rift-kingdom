'use strict';

// Each captain wears a different cut of the same fleet colors. All cloth
// follows the walking pose so the folds hang still when a commander stops.
function bannerOutfit(r) {
  const {
    legend,
    parts,
    pod,
    turn,
    strut,
    tube,
    lamps,
    x,
    y,
    z,
    hip,
    hands,
    shoulders,
    elbows,
    swing,
    sway,
    amount,
    paint,
    trim,
    brass,
    glow,
    coat,
    lining,
    accent,
    metal,
  } = r;
  const iron = 0x303946,
    black = 0x131920,
    gold = 0xffd582,
    ivory = 0xfff3d6,
    jade = 0x18ae91;
  const sides = [-1, 1];
  const panel = (color, a, b, c, d) => parts.push([color, a, b, c], [color, a, c, d]);
  const [a, b, c] = hands[1];

  if (legend === 6) {
    // Meng Qi. A split leather apron, padded yoke and brass air cylinders.
    const leather = 0xb55d21,
      ochre = 0xf19932;
    pod(x - 11, y, 10, 24, z - 23, 25, iron, brass);
    for (const [i, s] of sides.entries()) {
      const [sx, sy, sz] = shoulders[i];
      turn(
        x - 14,
        y + 7 * s,
        z - 9,
        'z',
        [
          [-14, 3],
          [-12, 5, metal],
          [-9, 5, brass],
          [1, 5, paint],
          [3, 5, brass],
          [6, 5, iron],
          [9, 4, brass],
          [10, 2, metal],
          [12, 2, glow],
          [12, 0, brass],
        ],
        8
      );
      const hose = [x - 10, y + 14 * s, z + 6];
      tube([x - 14, y + 7 * s, z + 1], hose, 2, 2, black, 6);
      tube(hose, [sx, sy, sz + 2], 2, 2, iron, 6);
      pod(sx, sy, 15, 13, sz - 5, 8, metal, paint, 0.8);
      strut([sx - 5, sy + 4 * s, sz + 3], [sx + 5, sy + 4 * s, sz + 3], 1.4, 1.4, brass, ochre);
      const strap = [x + 9, y + s * 7, z - 9];
      strut([sx, sy - 3 * s, sz + 3], strap, 2.7, 2.6, iron, brass);
      strut([x + 6, y + s * 10, z + 1], [x + 10, y + s * 8, z - 5], 1.4, 1.4, jade, glow);
      const seam = [x + 10, y, z - 4];
      panel(ochre, seam, [x + 8, y + s * 11, z - 5], [10, y + 10 * s, hip + 4], [12, y, hip + 4]);
      const inner = [14 + s * swing * 5, y + s * 2, hip - 13 + sway * s * 2];
      const edge = [10 + s * swing * 7, y + s * 13, hip - 11 + s * sway * 3];
      panel(leather, [11, y, hip], [9, y + 10 * s, hip], edge, inner);
      strut(inner, edge, 1, 1, brass);
    }
    pod(x + 10, y, 3, 18, z - 10, 4, black, brass);
    pod(x + 11, y, 3, 5, z - 10, 4, brass, gold);
    // The forearm carries the winch. The three talons fold around its live core.
    strut(elbows[1], hands[1], 5, 6, iron, paint);
    turn(
      a,
      b,
      c,
      'x',
      [
        [-5, 6],
        [-4, 8, brass],
        [0, 8, iron],
        [1, 9, paint],
        [7, 9, ochre],
        [9, 8, metal],
        [10, 8, brass],
        [10, 5, iron],
        [11, 4, jade],
        [11, 0, glow],
      ],
      9
    );
    for (let i = 0; i < 3; i++) {
      const angle = (i * 2 * Math.PI) / 3;
      const claw = (n, d) => [a + n, b + d * Math.sin(angle), c + d * Math.cos(angle)];
      strut(claw(6, 7), claw(15, 12), 3.7, 2.8, metal, brass);
      strut(claw(15, 12), claw(24, 5), 3.1, 0.45, iron, ivory);
    }
    lamps.push([a + 12, b, c, 9]);
    return;
  }

  if (legend === 7) {
    // Bai Ning. The long silk tails twist away from one another in a run.
    for (const [i, s] of sides.entries()) {
      let left, right;
      for (let j = 0; j <= 7; j++) {
        const t = j / 7,
          fold = Math.sin(t * 6 + s * 1.7 + swing);
        const px = x - 6 - (25 + 17 * amount) * t - 4 * Math.sin(Math.PI * t);
        const py = y + s * (7 + 17 * t) + (5 * sway + 4 * fold) * t;
        const pz = z - 2 - (41 - 23 * amount) * t + (5 * s * swing + fold * 6) * t;
        const l = [px, py - s * (4 + fold), pz + 2 * fold];
        const h = [px - 2, py + s * (4 + fold), pz - 2 * fold];
        if (j) {
          panel(j === 6 ? gold : i ? lining : paint, left, l, h, right);
          strut(right, h, 0.67, 0.67, j === 7 ? glow : brass);
        }
        left = l;
        right = h;
      }
      const lapel = [x + 5, y + s * 8, z + 4];
      strut([x - 7, y + s * 7, z + 5], lapel, 2.3, 1.9, coat, gold);
      strut(lapel, [x + 9, y - s * 4, z - 13], 1.1, 1, brass, accent);
      // Embroidered swirls curl inward from the skirt's split at the waist.
      const skirt = (u, t) => [
        (10 + t * (4 + s * swing * 6)) * Math.cos(u) - 9 * t * amount,
        y + s * (12 + 9 * t) * Math.sin(u) + sway * 3 * t,
        hip - (16 + u * 4) * t + s * swing * 3 * t,
      ];
      for (let j = 0; j < 6; j++) {
        const u = 0.32 + j * 0.35;
        panel(j % 2 ? coat : lining, skirt(u, 0), skirt(u, 1), skirt(u + 0.35, 1), skirt(u + 0.35, 0));
        strut(skirt(u, 1), skirt(u + 0.35, 1), 0.9, 0.9, brass);
      }
      const stitch = [
        [1.63, 1],
        [1.1, 0.72],
        [0.5, 0.82],
        [0.55, 0.48],
        [1.15, 0.45],
        [0.95, 0.62],
      ];
      for (let j = 1; j < stitch.length; j++)
        strut(skirt(...stitch[j - 1]), skirt(...stitch[j]), 0.9, 0.65, j < 3 ? jade : gold);
      // One jade-edged saber points up, the other is carried in reverse grip.
      const [fx, fy, fz] = hands[i];
      const blade = (t, w) => [
        fx + s * (18 * t + w),
        fy + s * (4 + 12 * t + 5 * Math.sin(Math.PI * t) + w * 0.4),
        fz + (i ? 16 : -10) * t - 9 * Math.sin(Math.PI * t) + t * swing * 5 + w,
      ];
      strut([fx - s * 6, fy - s * 6, fz], blade(0, 0), 1.4, 1.4, metal, gold);
      strut([fx, fy + 4 * s, fz - 5], [fx, fy + 4 * s, fz + 5], 1.4, 1, brass);
      for (let j = 0; j < 5; j++) {
        const t = j / 5,
          next = (j + 1) / 5;
        const p = blade(t, 0),
          q = blade(next, 0);
        const edge = blade(t, 3 * (1 - t * t)),
          tip = blade(next, 3 * (1 - next * next));
        panel(jade, p, q, tip, edge);
        strut(p, q, 1.2, j < 4 ? 1 : 0.15, metal, gold);
        strut(edge, tip, 0.92, j < 4 ? 0.92 : 0.09, glow);
      }
      lamps.push([...blade(0.7, 1), 6]);
    }
    // The folded porcelain fox mask rides on the outer shoulder. The center
    // ridge, ears and eye slits follow the same local frame as the sleeve.
    const [mx, my, mz] = shoulders[1];
    const mask = (u, v, h) => [mx + 2 - 0.73 * u + 0.68 * h, my + 5 + 0.68 * u + 0.73 * h, mz + v + 0.26 * h];
    const nose = mask(0, -6, 5),
      brow = mask(0, 6, 2.6);
    for (const s of sides) {
      const ear = mask(s * 7, 10, 0),
        cheek = mask(s * 6, 0, 1),
        ridge = mask(0, 1, 5.7);
      parts.push([ivory, brow, ear, cheek], [ivory, brow, cheek, ridge], [gold, ridge, cheek, nose]);
      parts.push([brass, mask(s * 5.7, 7.5, 1.2), mask(s * 5, 3, 2.6), mask(s * 2, 5, 3)]);
      strut(mask(s * 1.2, 0, 5.5), mask(s * 5.4, 2, 2.2), 0.84, 0.27, black);
    }
    strut(brow, mask(0, 1, 6), 1.1, 0.35, jade);
    return;
  }

  // Du Heng. A stiff mantle fans out over a dark, brass-bound lamellar coat.
  for (const [i, s] of sides.entries()) {
    const [sx, sy, sz] = shoulders[i];
    for (let j = 0; j < 3; j++) {
      const level = sz - j * 4,
        edge = sy + s * (5 + j * 1.4);
      panel(
        coat,
        [sx - 7, sy, level + 3],
        [sx + 8, sy, level + 3],
        [sx + 7, edge, level - 3],
        [sx - 8, edge, level - 3]
      );
      strut([sx + 7, edge, level - 3], [sx - 8, edge, level - 3], 0.85, 0.85, j === 2 ? paint : brass);
    }
    const collar = [x - 7, y + s * 11, z + 8];
    strut([x - 10, y, z + 9], collar, 2.4, 2.5, coat, brass);
    strut(collar, [x + 7, y + s * 10, z], 2.3, 1.6, coat, gold);
    const neck = [x - 9, y, z + 4];
    const fold = [x - 16, y + 9 * s, hip + 10];
    const tip = [-23 - 16 * amount, 23 * s + 5 * swing, hip - 26 + 14 * amount + s * sway * 4];
    const hem = [-18 - 18 * amount, 3 * s + 3 * swing, hip - 20 + 12 * amount];
    const pin = [sx, sy, sz + 4];
    const edge = [x - 8, y + 20 * s, hip + 4];
    panel(coat, neck, pin, edge, fold);
    // The mantle parts at the spine and each side hangs in two pleats.
    panel(lining, neck, fold, hem, [hem[0] + 3, 3 * swing, hem[2] + 2]);
    const flare = (t, u) => {
      const span = (a, b) => a + (b - a) * u;
      const row = k => span(fold[k], edge[k]) * (1 - t) + span(hem[k], tip[k]) * t;
      return [row(0) - 4 * Math.sin(Math.PI * t) - 2 * Math.sin(4 * Math.PI * u), row(1), row(2)];
    };
    for (let j = 0; j < 6; j++) {
      const u = j / 6,
        v = (j + 1) / 6;
      for (let k = 0; k < 3; k++)
        panel(j % 3 ? coat : lining, flare(k / 3, u), flare(k / 3, v), flare((k + 1) / 3, v), flare((k + 1) / 3, u));
      strut(flare(0.8, u), flare(0.8, v), 0.85, 0.85, brass);
      strut(flare(1, u), flare(1, v), 1.2, 1, brass);
    }
    strut(pin, edge, 1.8, 1.4, brass, gold);
    for (let j = 0; j < 3; j++) strut(flare(j / 3, 1), flare((j + 1) / 3, 1), 1.6, 1.2, brass);
    for (let j = 0; j < 3; j++) {
      const row = z - 9 - 4 * j;
      strut([x + 9, y, row], [x + 6, y + 10 * s, row], 2.1, 2.4, metal, j ? brass : gold);
    }
    const clasp = [x + 7, y + 11 * s, z - 3];
    strut(pin, clasp, 3.6, 2.2, brass, gold);
    strut(pin, fold, 3.9, 2.4, accent, brass);
    strut(clasp, [x + 11, y, z - 5], 1.5, 1.5, metal, gold);
  }
  // Forked command pennants, pinned to the signal spar behind his free arm.
  const top = [x - 13, y - 16, z + 24];
  tube([x - 8, y - 8, hip + 4], top, 1.8, 1.2, metal, 6);
  strut(top, [x - 14, y - 16, z + 30], 2.2, 0.1, brass, gold);
  for (let j = 0; j < 2; j++) {
    const flag = (t, h) => [
      x - 13 - t * (28 + 4 * j + 3 * amount),
      y - 16 - t * (7 + 4 * sway),
      z + 22 - j * 11 + h - (13 - 5 * amount - 2 * swing) * t,
    ];
    const u = flag(0, 0),
      l = flag(0, -8),
      crest = flag(0.45, -1),
      corner = flag(0.45, -9),
      split = flag(0.72, -5);
    panel(j ? coat : paint, u, crest, corner, l);
    parts.push([brass, crest, split, corner], [paint, crest, flag(1, 1), split], [trim, split, flag(1, -10), corner]);
    strut(u, crest, 0.85, 0.85, gold);
  }
  // Bronze dragon cannon with two swept horns guarding the barrel.
  turn(
    a,
    b,
    c + 5,
    'x',
    [
      [-10, 0],
      [-9, 6, brass],
      [-8, 7, iron],
      [-1, 7, coat],
      [0, 8, brass],
      [3, 8, paint],
      [6, 7, iron],
      [13, 7, accent],
      [15, 8, brass],
      [21, 8, metal],
      [23, 9, brass],
      [24, 8, gold],
      [24, 6, black],
      [23, 4, 0xffaf45],
      [23, 0, ivory],
    ],
    8
  );
  for (const s of sides) {
    const eye = [a + 13, b + 6 * s, c + 10];
    strut(eye, [a + 2, b + 11 * s, c + 17], 2.8, 0.3, brass, gold);
    strut([a + 10, b + 7 * s, c + 9], [a + 18, b + 7 * s, c + 10], 1.7, 0.4, 0xffaf45, ivory);
    strut([a + 14, b + 6 * s, c + 2], [a + 25, b + 7 * s, c - 1], 2.1, 0.3, brass, ivory);
  }
  lamps.push([a + 24, b, c + 5, 10]);
}
