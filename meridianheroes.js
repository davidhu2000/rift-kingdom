'use strict';

function meridianOutfit(r) {
  const { parts, strut, tube, lamps, x, y, z, hip, hands, shoulders, coat, lining, metal, paint, swing, sway, amount } =
    r;
  const dark = 0x191724,
    black = 0x302937,
    bronze = 0xb37236,
    gold = 0xffce6a,
    ivory = 0xffefd5;
  const red = 0xb71923,
    vermilion = 0xfc3628,
    wine = 0x6c1726,
    jade = 0x69ffda,
    frost = 0xaefffa,
    flame = 0xffaf45;
  const [left, right] = hands;
  const sides = [-1, 1];
  const quad = (color, a, b, c, d) => parts.push([color, a, b, c], [color, a, c, d]);
  const cord = (a, b, radius, color) => tube(a, b, radius, radius, color, 5);
  const offset = ([a, b, c], u, v, w) => [a + u, b + v, c + w];

  if (r.legend === 5) {
    // Lu Yan. Each flight feather has a curved vane with a raised, tapered
    // spine. Short overlapping coverts hide the roots behind her shoulders.
    const feathers = [
      [8, 29, 28, 4],
      [16, 38, 20, 5],
      [24, 47, 10, 6],
      [32, 48, -2, 6],
      [39, 40, -15, 5.7],
      [42, 30, -28, 5],
    ];
    for (const s of sides) {
      const base = [x - 7, y + 6 * s, z - 7];
      const joint = [x - 12 - s * swing * 1.5, y + 18 * s, z + 3 + s * sway * 2];
      strut(base, joint, 4, 3, metal, ivory);
      for (const [i, [back, span, rise, width]] of feathers.entries()) {
        // The outermost tips lag the harness when she changes stride.
        const tip = [
          x - back - amount * 3,
          y + s * (span - amount * 3 + sway * 2),
          z + rise + 2 * s * swing + i * 0.7 * amount + (i + 1) * (3.4 * swing + 1.8 * r.kick),
        ];
        const root = offset(joint, 3 - i * 1.15, -s * 4, 2 - i * 1.7);
        const angle = i * 0.49 - 0.14;
        const vane = (t, v = 0, depth = 0) => [
          root[0] + (tip[0] - root[0]) * t + depth - v * 0.32,
          root[1] + (tip[1] - root[1]) * t + (v * Math.cos(angle) - 3 * Math.sin(t * Math.PI)) * s,
          root[2] + (tip[2] - root[2]) * t - v * Math.sin(angle) + 3 * Math.sin(t * Math.PI),
        ];
        let before = [root, root, root, root];
        for (const [t, w] of [
          [0.34, width],
          [0.7, width * 0.7],
          [1, 0],
        ]) {
          const edge = [vane(t, -w), vane(t, 0, w * 0.54), vane(t, w), vane(t, 0, -w * 0.32)];
          const enamel = i % 3 === 1 ? paint : ivory;
          const colors = [
            t === 0.34 ? red : enamel,
            t === 1 ? gold : enamel,
            t === 1 ? gold : metal,
            t === 0.34 ? wine : enamel,
          ];
          for (let j = 0; j < 4; j++) {
            const k = (j + 1) % 4;
            quad(colors[j], before[j], edge[j], edge[k], before[k]);
          }
          before = edge;
        }
        strut(vane(0.2, 0, 2), vane(0.82, 0, 1.7), 1.1, 0.3, i % 3 === 1 ? gold : red);
      }
      const turbine = [x - 10, y + 7 * s, z - 11];
      const exhaust = offset(turbine, -4, 0, -7);
      tube(turbine, joint, 4, 5.3, ivory);
      tube(turbine, exhaust, 4, 3.3, metal);
      tube(exhaust, offset(exhaust, -2 - 2 * amount, 0, -4 - 5 * amount), 2.6, 0.2, flame);
      lamps.push([...exhaust, 5]);
      for (let i = 0; i < 3; i++) {
        const root = offset(joint, 4, s * (-4 + i * 2), 2 - i * 3);
        const tip = offset(joint, -3 - i * 3, s * (5 + i * 2), 10 - i * 8);
        strut(root, tip, 3.2, 0.2, i === 1 ? ivory : paint, gold);
      }
      // Split flight scarf. Wind lifts the silk away from the belt at speed.
      const ribbon = (t, v) => [
        x - 7 - (33 + 14 * amount) * t,
        y + s * (5 + 6 * t) + Math.sin(7 * t + s) * 6 * t + sway * 5 * t + v * 1.8,
        z + 3 - (44 - 17 * amount + s * 4) * t + Math.sin(8 * t + s) * 4 * t + swing * 5 * t + v * (4 - 1.2 * t),
      ];
      for (let i = 0; i < 8; i++) {
        const a = i / 8,
          b = (i + 1) / 8;
        quad(i === 6 ? gold : vermilion, ribbon(a, 1), ribbon(b, 1), ribbon(b, -1), ribbon(a, -1));
        quad(wine, ribbon(a, -1), ribbon(b, -1), ribbon(b, -1.5), ribbon(a, -1.5));
      }
      cord([x - 4, y + s * 8, z + 2], [x + 6, y + s * 4, z], 2.4, red);
      const guard = shoulders[s === 1 ? 1 : 0];
      tube(offset(guard, -3, 0, 1), offset(guard, 4, s, 1), 4.6, 3.8, ivory, 7);
      cord(offset(guard, -2, s, 1), offset(guard, 1, s, 1), 4.4, paint);
    }
    // Slim, stock-braced carbine with a pair of red sight fins.
    const gun = (a, b, c) => offset(right, a, b, c);
    strut(gun(-9, -2, 5), gun(9, 0, 6), 2.6, 3.2, dark, ivory);
    strut(gun(-3, 0, -3), gun(0, 0, 5), 1.5, 2, black);
    tube(gun(8, 0, 6), gun(24, 0, 7), 2.2, 1.7, metal, 7);
    for (const s of sides) strut(gun(3, s * 2, 7), gun(18, s * 2, 9), 1.65, 0.45, vermilion, ivory);
    strut(gun(0, 0, 10), gun(7, 0, 10), 1.5, 1.2, gold);
    tube(gun(23, 0, 7), gun(26, 0, 7), 2.4, 1.8, flame, 7);
    lamps.push([...gun(26, 0, 7), 5]);
    return;
  }

  if (r.legend === 4) {
    // Guo Min. A civil officer's squared court coat, with gilt fretwork at
    // the cuffs and hem. The panels part at the side slits as his legs pass.
    for (const s of sides) {
      const tail = (t, u) => [
        x - 7 + u * 10 - t * (9 + 12 * amount + swing * s * 5) + 3 * Math.sin(t * Math.PI),
        y + s * (10 + u * 2 + 5 * t) + t * 4 * sway,
        hip + 3 - t * (30 + 5 * u - s * 3 * sway),
      ];
      const liningBands = [0, 0.82, 0.86, 0.97, 1],
        columns = [-0.25, 0, 0.88, 1];
      const rear = t => [x - 9 - (11 + 15 * amount) * t, y + (2 + swing) * s * t, hip + 4 - t * (34 + s * sway * 4)];
      for (let i = 0; i < 4; i++) {
        const a = liningBands[i],
          b = liningBands[i + 1];
        for (let j = 0; j < 3; j++) {
          const l = columns[j],
            h = columns[j + 1];
          quad(i % 2 ? gold : j === 1 ? coat : lining, tail(a, l), tail(b, l), tail(b, h), tail(a, h));
        }
        quad(i % 2 ? gold : coat, tail(a, -0.25), tail(b, -0.25), rear(b), rear(a));
      }
      for (const t of [0.51, 0.63])
        quad(bronze, tail(t, 0.55), tail(t + 0.05, 0.55), tail(t + 0.05, 0.88), tail(t, 0.88));
      const shoulder = shoulders[s === 1 ? 1 : 0];
      strut(offset(shoulder, 2, 0, 1), offset(shoulder, -7, s * 3, -1), 2, 1.3, bronze, gold);
      cord([x + 6, y + s * 6, z + 1], [x + 8, y - s * 3, z - 14], 0.85, bronze);
    }
    // A lacquer case of upright jade ledger slips sits across his back.
    for (let i = -2; i <= 2; i++) {
      const p = h => [x - 9, y + i * 2.6, z + h];
      strut(p(-20), p(i + 1), 1.15, 1.15, i % 2 ? dark : metal, bronze);
      strut(p(-1), p(i + 2), 0.8, 0.8, jade);
    }
    for (const h of [-17, -6]) strut([x - 11, y - 7, z + h], [x - 11, y + 7, z + h], 1, 1, gold);
    // Illuminated bamboo strips unfold about a brass pin in his left palm.
    const fan = (i, radius, relief = 0) => {
      const a = (i / 10 - 0.5) * (1.95 + sway * 0.11) - 0.24;
      const u = radius * Math.sin(a),
        v = radius * Math.cos(a);
      const depth = relief + radius * 0.055 * (1 - Math.abs((i % 2) - 1));
      return offset(left, 4 + u * 0.26 + depth * 0.95 - v * 0.24, -7 + u * 0.96 - depth * 0.26 - v * 0.24, v * 0.95);
    };
    const range = [4, 9, 11, 21, 23, 25, 27];
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 6; j++) {
        const a = range[j],
          b = range[j + 1];
        const color = [bronze, gold, i % 2 ? 0x25a88f : jade, frost, dark, gold][j];
        quad(color, fan(i, a), fan(i, b), fan(i + 1, b), fan(i + 1, a));
      }
      strut(fan(i, 3, 0.6), fan(i, 27, 0.6), 0.28, 0.4, i % 2 ? gold : dark);
      for (const t of [13, 16 + (i % 3)])
        quad(frost, fan(i + 0.23, t), fan(i + 0.23, t + 1.5), fan(i + 0.8, t + 1.5), fan(i + 0.8, t));
    }
    strut(fan(10, 3), fan(10, 27), 0.8, 1.2, bronze, gold);
    tube(left, fan(5, 2), 2, 2.7, black);
    strut(fan(5, 4), fan(5, 4, 5), 3.6, 3, paint, gold);
    lamps.push([...fan(5, 18, 2), 7]);
    // Jade tally beads ride across two floating rings on the seal weapon.
    const wrist = (a, b, c) => offset(right, a, b, c);
    strut(wrist(-10, 0, 4), wrist(7, 0, 5), 2, 2.8, black, gold);
    strut(wrist(6, 0, 5), wrist(21, 0, 5), 2, 0.4, jade);
    for (const j of [0, 1]) {
      const point = (i, h = 0) => {
        const a = (i * Math.PI) / 6 + swing * 0.26;
        const size = j ? 7 : 10;
        return wrist(4 + j * 9 + 1.8 * Math.cos(a) * (j ? 1 : -1) + h, size * Math.cos(a), 5 + size * Math.sin(a));
      };
      for (let i = 0; i < 12; i++) {
        strut(point(i), point(i + 1), 0.7, 0.7, j ? jade : gold);
        if ((i + j) % 3 === 0) strut(point(i, -1), point(i, 1), 1.6, 1.4, j ? gold : jade);
      }
    }
    lamps.push([...wrist(18, 0, 5), 5]);
    return;
  }

  // Wei Lan. A long court cape gathers behind the gilded shoulder scales.
  const cape = (t, u) => [
    x - 6 - (18 + 14 * amount) * t - 5 * Math.cos(Math.PI * u * 3) * t - 6 * Math.sin(Math.PI * t),
    y + u * (12 + 15 * t) + t * 7 * swing,
    z + 3 - 3 * Math.abs(u) - t * (50 - 15 * amount + u * 6 * sway - 4 * u * u),
  ];
  const rows = [0, 0.29, 0.6, 0.91, 0.95, 1];
  for (let i = -6; i < 6; i++) {
    const l = i / 6,
      h = (i + 1) / 6;
    for (let j = 0; j < 5; j++) {
      const a = rows[j],
        b = rows[j + 1];
      const color = j === 3 ? gold : i === -6 || i === 5 ? paint : [wine, red, vermilion, red][(i + 8) % 4];
      quad(color, cape(a, l), cape(a, h), cape(b, h), cape(b, l));
    }
  }
  for (const s of sides) {
    const shoulder = shoulders[s === 1 ? 1 : 0];
    for (const i of [0, 1, 2]) {
      // The three lacquer lames flare out over her upper arm.
      const p = (t, h) =>
        offset(shoulder, 9 - 18 * t, s * (h * 8 + i * 2 - 2), 5 - i * 3 + 2 * h * h - 3 * Math.abs(t - 0.5));
      for (const t of [0, 0.5]) {
        quad(i === 0 ? bronze : black, p(t, 0), p(t + 0.5, 0), p(t + 0.5, 1), p(t, 1));
        strut(p(t, 1), p(t + 0.5, 1), 1, 1, i ? gold : paint);
        strut(p(t, 0), p(t, 1), 0.55, 0.55, bronze);
      }
    }
    strut(offset(shoulder, 4, s * 5, 5), offset(shoulder, -10, s * 9, 10), 2, 0.25, bronze, gold);
    for (let i = 0; i < 3; i++) {
      const a = [x + 7, y, z - 7 - i * 3];
      strut(a, offset(shoulder, 5, 0, -2 - i * 3), 1.2, 1, black, i ? bronze : gold);
    }
  }

  // Curving the shield around the left forearm keeps her face and sword clear.
  const shield = (u, v, raised = 0) => {
    const spread = 5 + 11 * Math.sin((0.05 + v * 0.81) * Math.PI);
    const bend = 11 - 5 * u * u + raised;
    return offset(
      left,
      u * spread * 0.54 + bend * 0.84,
      u * spread * 0.84 - bend * 0.54,
      48 * v - 26 - 5 * Math.abs(u) * (2 * v - 1)
    );
  };
  cord(left, shield(0, 0.55, -1), 2.3, bronze);
  const columns = [-1, -0.88, -0.55, -0.36, 0, 0.36, 0.55, 0.88, 1];
  const bands = [0, 0.08, 0.43, 0.76, 0.93, 1];
  for (let i = 0; i < columns.length - 1; i++) {
    const a = columns[i],
      b = columns[i + 1];
    for (let j = 0; j < bands.length - 1; j++) {
      const l = bands[j],
        h = bands[j + 1];
      const color = j === 0 || j === 4 ? gold : [bronze, paint, metal, dark, dark, metal, paint, bronze][i];
      quad(color, shield(a, l), shield(a, h), shield(b, h), shield(b, l));
      if (i === 0 || i === 7) {
        const edge = i ? 1 : -1;
        quad(black, shield(edge, l), shield(edge, h), shield(edge, h, -3), shield(edge, l, -3));
      }
    }
  }
  for (const s of sides) {
    strut(shield(0, 0.68), shield(0.83 * s, 0.82), 1.4, 2.1, bronze, gold);
    strut(shield(0, 0.36), shield(0.65 * s, 0.52), 1, 1.6, gold);
    strut(shield(s, 0.86), shield(s * 1.25, 1.08), 2.8, 0.5, gold);
    for (const j of [0.28, 0.78]) {
      const base = shield(0, j, 2);
      parts.push([gold, base, shield(s * 0.56, 0.55, 3), shield(0, 0.55, 8)]);
      parts.push([flame, shield(0, j * 0.55 + 0.25, 6), shield(s * 0.28, 0.55, 6.8), shield(0, 0.55, 9)]);
    }
  }
  lamps.push([...shield(0, 0.55, 9), 7]);
  // Forward-swept dao with a bright cutting bevel and knotted silk tassel.
  const blade = (t, w = 0, v = 0) =>
    offset(right, (12 + 22 * r.kick) * t + 6 * t * t + w, 8 * t + v, (39 - 30 * r.kick) * t - w * 0.47);
  cord(blade(-0.4), blade(0.18), 1.6, dark);
  cord(blade(0.15, -6), blade(0.15, 6), 1.5, gold);
  strut(blade(-0.43), blade(-0.33), 2.3, 2, bronze, gold);
  strut(blade(-0.38), offset(blade(-0.38), -6 - 5 * amount, 3 * swing, -11), 1, 2.3, vermilion);
  for (const side of sides) {
    let last = [blade(0.18, -2), blade(0.18, 0, side * 1.3), blade(0.18, 2.5)];
    for (const [t, width] of [
      [0.59, 3.4],
      [0.84, 4.7],
      [1, 0],
    ]) {
      const next = [blade(t, -width), blade(t, 0, side * width * 0.42), blade(t, width)];
      quad(metal, last[0], last[1], next[1], next[0]);
      quad(frost, last[1], last[2], next[2], next[1]);
      last = next;
    }
  }
}
