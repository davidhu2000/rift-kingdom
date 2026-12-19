'use strict';

function shanheOutfit(r) {
  const {
    legend,
    parts,
    tube,
    strut,
    pod,
    turn,
    ellipsoid,
    hands,
    shoulders,
    elbows,
    x,
    y,
    z,
    hip,
    swing,
    sway,
    amount,
    brass,
    metal,
    paint,
    trim,
    coat,
    lining,
    lamps,
  } = r;
  const gold = 0xffcf6d,
    jade = 0x54ebff,
    ivory = 0xfff1d2,
    leather = 0x693d2b;
  const shift = ([a, b, c], dx, dy, dz) => [a + dx, b + dy, c + dz];
  const quad = (color, a, b, c, d) => parts.push([color, a, b, c], [color, a, c, d]);
  const [hx, hy, hz] = hands[1];

  if (legend === 0) {
    // Zhao's pair of folding pickers ride on an old copper welding rig.
    const copper = 0xb66c39,
      orange = 0xed762d,
      navy = 0x243456;
    pod(x - 12, y, 10, 21, z - 18, 20, copper, brass);
    pod(x - 17, y, 3, 16, z - 16, 15, navy, metal);
    for (const h of [5, 10, 15]) pod(x - 19, y, 2, 11, z - h, 1.6, h === 10 ? jade : copper);
    for (const s of [-1, 1]) {
      const shoulder = shoulders[s > 0 ? 1 : 0];
      const strap = [x + 6, y + s * 7, z - 3];
      strut(shift(shoulder, -4, 0, 2), shift(shoulder, 4, 0, 1), 3.5, 3.2, orange, orange);
      strut([x - 11, y + 8 * s, z], [x + 1, y + 9 * s, z + 3], 1.7, 1.8, leather, orange);
      strut([x + 1, y + 9 * s, z + 3], strap, 1.8, 1.6, leather, orange);
      strut(strap, [7, y + 4 * s, hip + 3], 1.2, 1.3, orange);
      pod(x + 6, y + s * 7, 3, 4, z - 7, 3, brass, ivory);
      // Snap pockets and tools follow the waist rather than the moving arms.
      pod(5, y + 10 * s, 8, 5, hip - 4, 9, leather, copper);
      pod(6, y + 10 * s, 9, 5.5, hip + 2, 2, brass);
      for (const k of [-1, 1])
        strut(
          [5 + k * 1.7, y + s * 10, hip + 3],
          [5 + k * 2.6, y + s * 10, hip + 9 + k],
          0.75,
          1,
          k > 0 ? metal : orange
        );

      const root = [x - 13, y + s * 9, z - 8];
      const hinge = [x - 23 + s * swing * 1.6, y + 15 * s, z + 6 + s * 2];
      const wrist = [x - 8 + s * swing * 2, y + 23 * s, z + 8 + s * (3 + 2 * sway)];
      const jaw = shift(wrist, 6, 1.5 * s, -2);
      strut(root, hinge, 2.8, 2.2, copper, brass);
      tube(shift(root, -3, 0, 0), shift(hinge, -3, 0, 0), 1.3, 1, metal, 5);
      strut(hinge, wrist, 2.4, 1.9, metal, gold);
      strut(shift(hinge, 0, 0, 2), shift(wrist, 0, 0, 2), 1.2, 1.2, brass);
      for (const joint of [hinge, wrist]) {
        tube(shift(joint, 0, -3 * s, 0), shift(joint, 0, 3 * s, 0), 3.7, 3.7, paint, 7);
        tube(shift(joint, 0, 3 * s, 0), shift(joint, 0, 4 * s, 0), 2.4, 2.1, gold, 6);
      }
      strut(wrist, jaw, 2, 2, brass, gold);
      for (const k of [-1, 1]) {
        const knuckle = shift(jaw, 4, s, 3 * k);
        strut(jaw, knuckle, 1.55, 1.2, brass);
        strut(knuckle, shift(jaw, 9, 2 * s, k), 1.25, 0.6, metal, ivory);
      }
    }
    // Insulated lead hangs below the forearm between the belt and the torch.
    const loop = [hx * 0.52, hy + 4, hz - 11 + 2 * sway];
    tube([3, y + 11, hip], loop, 1.1, 1.1, leather, 5);
    tube(loop, [hx, hy, hz - 4], 1.1, 1.1, leather, 5);
    strut([hx, hy, hz - 5], [hx + 2, hy, hz + 6], 2.4, 2.2, metal);
    pod(hx + 5, hy, 17, 9, hz + 1, 8, paint, orange);
    turn(
      hx + 11,
      hy,
      hz + 5,
      'x',
      [
        [0, 4],
        [3, 4, brass],
        [6, 2.5, copper],
        [10, 1.2, jade],
        [10, 0, ivory],
      ],
      7
    );
    for (const s of [-1, 1]) strut([hx + 12, hy + 3 * s, hz + 5], [hx + 23, hy + 2 * s, hz + 5], 1.6, 0.75, gold);
    lamps.push([hx + 22, hy, hz + 5, 9]);
    return;
  }

  if (legend === 1) {
    const silk = 0xe8fff5,
      teal = 0x128979,
      sea = 0x12545b;
    for (const s of [-1, 1]) {
      const i = s > 0 ? 1 : 0;
      const cuff = hands[i],
        elbow = elbows[i];
      // The loose court sleeves fall in pleats from elbow to wrist.
      const fold = shift(elbow, -4 - 5 * amount, s * 2, -12 + 2 * s * sway);
      const edge = shift(cuff, -4 - 6 * amount, 0, -14 + 2 * s * swing);
      const hem = shift(cuff, -1, 0, -13 + 2 * s * swing);
      for (const k of [-1, 1]) {
        const a = shift(elbow, 0, k * 4, 0),
          b = shift(cuff, -3, k * 4, 0);
        const c = shift(edge, 0, k * 2.5, 0),
          d = shift(fold, 0, k * 2, 0);
        quad(k === s ? teal : sea, a, b, c, d);
        quad(gold, b, shift(b, 2, 0, 0), shift(hem, 0, k * 2, 0), c);
        strut(d, c, 0.7, 0.7, ivory);
      }
      quad(sea, shift(fold, 0, -2, 0), shift(fold, 0, 2, 0), shift(edge, 0, 2.5, 0), shift(edge, 0, -2.5, 0));
      tube(
        cuff.map((p, j) => p + (elbow[j] - p) * 0.31),
        cuff,
        4.8,
        4,
        brass,
        8
      );
      const pin = shift(shoulders[i], -2, 0, 2);
      ellipsoid(...pin, 4.2, 4.5, 3, brass, 7, 4);
      ellipsoid(...shift(pin, 0, s, 2), 3, 3, 2.5, paint, 7, 4);

      // The silk bends around each shoulder and then rolls over in the wake.
      const ribbon = (t, w) => {
        const curl = 8 * t + 0.8 * s + 0.65 * sway;
        return shift(
          pin,
          -t * (27 + 19 * amount) + w * 1.5 * Math.cos(curl),
          s * (15 * Math.sin(t * Math.PI) + 9 * t) + 4 * sway * t + w * 3 * Math.sin(curl),
          -(42 - 25 * amount) * t + (6 + 3 * t) * Math.sin(8 * t + s * swing) * t + w * 3 * Math.cos(curl)
        );
      };
      for (let j = 0; j < 12; j++) {
        const a = j / 12,
          b = (j + 1) / 12;
        quad(j === 10 ? gold : silk, ribbon(a, -1), ribbon(a, 0.65), ribbon(b, 0.65), ribbon(b, -1));
        quad(j === 10 ? gold : teal, ribbon(a, 0.65), ribbon(a, 1.1), ribbon(b, 1.1), ribbon(b, 0.65));
      }
      strut([x + 7, y + 7 * s, z - 1], [8, y + 2 * s, hip + 4], 1.3, 1.2, teal, gold);
    }

    // An angled lacquer staff keeps the luminous pearl clear of Yue's face.
    const socket = [x + 4 + swing, y + 31, z + sway];
    const tip = shift(socket, 0, 0, 10);
    const shaft = socket.map((p, i) => p - hands[1][i]);
    const staff = t => [hx + shaft[0] * t, hy + shaft[1] * t, hz + shaft[2] * t];
    const foot = 1 - 58 / Math.hypot(...shaft);
    tube(staff(foot), socket, 1.7, 1.9, sea);
    for (const t of [foot, -0.23, 0.16, 0.71]) tube(staff(t), staff(t + 0.1), 2.3, 2.2, gold);
    tube(staff(0.82), socket, 2.1, 3.8, brass);
    const moon = (a, depth, width) => {
      const radius = 12 - width * (1 - Math.abs(a) / 2.28);
      const span = Math.sin(a) * radius;
      depth *= 1 - (a / 2.28) ** 4;
      return shift(tip, span * 0.35 + depth * 0.94, depth * 0.35 - span * 0.94, -Math.cos(a) * radius);
    };
    for (let j = 0; j < 18; j++) {
      const a = ((j - 9) * 2.28) / 9,
        b = ((j - 8) * 2.28) / 9;
      for (const s of [-1, 1]) {
        quad(gold, moon(a, 0, 0), moon(b, 0, 0), moon(b, 1.8 * s, 2), moon(a, 1.8 * s, 2));
        quad(teal, moon(a, 1.8 * s, 2), moon(b, 1.8 * s, 2), moon(b, 0, 5.8), moon(a, 0, 5.8));
      }
    }
    ellipsoid(...shift(tip, 0, 0, 1), 4.4, 4.4, 4.4, jade, 12, 8);
    ellipsoid(...shift(tip, 2.1, -1, 4), 1.6, 1.6, 1.6, ivory, 6, 4);
    lamps.push([...tip, 11]);
    return;
  }

  // Shen Bo's cloak opens like a sail with a raised central seam.
  const deep = 0x104957,
    wave = 0x137d82,
    ochre = 0xf4a332;
  const cloth = (t, u) => {
    const pleat = Math.cos(u * 4 * Math.PI);
    return [
      x - 8 + 4 * u * u - (12 + 20 * amount) * t * t - 2 * t * pleat,
      y + u * (14 + 14 * t) + 5 * t * sway,
      z + 2 - (52 - 14 * amount) * t + t * (3 * pleat + 5 * u * swing + 4 * u * u),
    ];
  };
  for (let i = -8; i < 8; i++) {
    const u = i / 8,
      v = (i + 1) / 8;
    let a = 0;
    for (const b of [0.12, 0.33, 0.56, 0.75, 0.86, 0.92, 1]) {
      const band = b === 0.12 || b === 0.92 || i === -8 || i === 7;
      const color = band ? brass : b === 1 ? paint : Math.abs(i + 0.5) < 3 ? deep : i % 2 ? wave : lining;
      quad(color, cloth(a, u), cloth(a, v), cloth(b, v), cloth(b, u));
      a = b;
    }
  }
  for (const s of [-1, 1]) {
    strut([x - 6, y + 8 * s, z + 2], [x + 6, y + 7 * s, z + 2], 2.8, 2.5, ochre, gold);
    strut([x + 6, y + 7 * s, z + 2], [x + 9, y, z - 5], 2.5, 2.3, ochre);
    strut([x + 9, y, z - 5], [x + 9, y + 2 * s, z - 13], 2.2, 1.5, ochre);
    strut([x + 2, y + 9 * s, z + 1], [x + 8, y - 6 * s, hip + 3], 1.2, 1.1, leather, brass);
  }
  // The woven hat hangs by its rim. Its cone points backward and a little up.
  const brim = (i, rise, radius) => {
    const a = (i * Math.PI) / 9,
      h = radius * Math.cos(a);
    return [x - 18 + 0.32 * h - 0.947 * rise, y + radius * Math.sin(a), z - 16 + 0.947 * h + 0.32 * rise];
  };
  for (const s of [-1, 1]) strut([x - 4, y + 8 * s, z + 2], brim(s * 2, 1.5, 21), 1.35, 1.1, leather, brass);
  for (let i = 0; i < 18; i++) {
    let d = 0,
      w = 21;
    for (const [rise, radius, color] of [
      [1.8, 21, leather],
      [3, 19, gold],
      [3.5, 17, trim],
      [7, 11, i % 2 ? 0xe3ac52 : 0xd0903e],
      [7.6, 10, brass],
      [11.5, 3, i % 2 ? 0xd9983d : 0xffc365],
    ]) {
      quad(color, brim(i, d, w), brim(i + 1, d, w), brim(i + 1, rise, radius), brim(i, rise, radius));
      d = rise;
      w = radius;
    }
    parts.push(
      [leather, brim(i, 0, 21), brim(i + 1, 0, 21), brim(0, 0, 0)],
      [paint, brim(i, d, w), brim(i + 1, d, w), brim(0, 13, 0)]
    );
    if (i % 3 === 0) strut(brim(i, 2.5, 20), brim(i, 12, 3), 0.62, 0.4, leather);
  }

  for (const [a, b, c] of hands) {
    strut([a - 1, b, c - 5], [a + 2, b, c + 5], 2.1, 2.2, leather, brass);
    pod(a + 3, b, 15, 7, c + 2, 7, coat, brass);
    turn(
      a + 8,
      b,
      c + 6,
      'x',
      [
        [0, 3.4],
        [3, 3.4, gold],
        [4, 2.4, metal],
        [14, 2.4, metal],
        [15, 3, brass],
        [17, 3, gold],
        [17, 1.7, metal],
        [17.1, 0, jade],
      ],
      7
    );
    strut([a - 4, b, c + 6], [a - 7, b, c + 12], 1.4, 0.65, gold);
    lamps.push([a + 25, b, c + 6, 5]);
  }
}
