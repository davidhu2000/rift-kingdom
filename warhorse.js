'use strict';

// Wei Lan rides a white charger. The neck and croup roll in opposite
// directions as the leading pair takes her weight from the hindquarters.
function marshalHorse(r) {
  const { parts, tube, strut, lamps, feet, hip, phase, amount, swing, sway, paint, trim, coat, metal } = r;
  const ivory = 0xfff4da,
    pearl = 0xe2dad3,
    gray = 0xa9a4a5,
    ink = 0x30232c,
    hair = 0x161420;
  const gold = 0xffca68,
    hide = 0x56252c,
    ruby = 0xd6252e,
    eye = 0x58ffed,
    sides = [-1, 1];
  const quad = (color, a, b, c, d) => parts.push([color, a, b, c], [color, a, c, d]);
  const band = (a, b, radius, color) => tube(a, b, radius, radius, color, 5);
  // Oval sections along the spine. Tilt each section in the sagittal plane
  // to follow the crest of the neck, jaw and sloping bridge of the nose.
  function shape(rows) {
    let last;
    for (const [x, h, dx, dy, dz, color] of rows) {
      const ring = [];
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ring.push([x + dx * Math.cos(a), dy * Math.sin(a), h + dz * Math.cos(a)]);
      }
      if (last)
        for (let i = 0; i < 8; i++) {
          const j = (i + 1) % 8;
          quad(color, last[i], last[j], ring[j], ring[i]);
        }
      last = ring;
    }
  }
  // Tapered, bent locks with a sunlit ridge and a darker underside.
  function lock(a, [x, y, z], c, w, h, color, edge) {
    const l = [x, y - w, z],
      t = [x, y, z + h],
      u = [x, y + w, z],
      b = [x, y, z - h];
    quad(edge, a, l, c, t);
    quad(edge, a, t, c, u);
    quad(color, a, u, c, b);
    quad(color, a, b, c, l);
  }

  const back = hip - 17,
    chest = back + 2 * sway,
    rump = back - 2 * sway;
  shape([
    [-42, rump, 0, 0, 0],
    [-37, rump, -1, 10, 11, gray],
    [-28, rump + 1, 0, 15, 15, pearl],
    [-17, rump, 1, 15, 14, ivory],
    [0, back - 1, 0, 14, 13, pearl],
    [18, chest, 0, 15, 16, ivory],
    [27, chest, 2, 14, 15, ivory],
    [36, chest, 2, 10, 11, pearl],
    [39, chest + 2, 0, 0, 0, pearl],
  ]);

  for (const dir of sides)
    for (const s of sides) {
      const front = dir > 0;
      // Transverse gallop: trailing hind, leading hind, trailing fore, leading
      // fore. All four leave the ground together in the gathered suspension.
      const touchdown = (front ? 0.45 : 0.08) + (s > 0 ? 0.14 : 0);
      const p = (1 + phase - touchdown) % 1;
      const t = Math.max(0, (p - 0.25) / 0.75);
      const fold = Math.sin(Math.PI * t) ** 2 * amount;
      const lift = fold * (front ? 18 : 13);
      // The wider hind stance clears the folded front hooves at suspension.
      const lane = s * (front ? 8 : 11.5);
      // For the first quarter cycle the hoof travels backward exactly as fast
      // as the horse travels forward. The cubic return preserves toe-off speed.
      const travel = (0.125 - p + t * t * (3 - 2 * t)) * 140 - 31 * t * (1 - t) * Math.sin(2 * Math.PI * t);
      const x = dir * 27 + s * 3 * (1 - amount) + (travel - dir * 4) * amount;
      feet.push([x, lane, lift]);
      const top = front ? chest : rump;
      const root = [front ? 28 : -26, lane, top + 3];
      const bendX = front ? 20 + 0.38 * (x - 27) : -15 + 0.46 * (x + 27);
      const elbow = [bendX + fold * 4, lane, top - 12 + lift * 0.22];
      const roll = fold * (5 + 4 * Math.sin(2 * Math.PI * t));
      const ankle = [x - 2 + roll, lane, lift + 7];
      const dx = ankle[0] - elbow[0],
        dz = elbow[2] - ankle[2];
      // The fore knee folds forward while the hock flexes backward.
      const bend = dir * Math.sqrt(Math.max(0, (front ? 14.6 : 17) ** 2 / (dx * dx + dz * dz) - 0.25));
      const knee = [elbow[0] + 0.5 * dx + dz * bend, lane, elbow[2] - 0.5 * dz + dx * bend];
      tube(root, elbow, front ? 7 : 9, 5.2, pearl, 7);
      tube(elbow, knee, 5.4, 3.1, ivory, 6);
      tube(knee, ankle, 3.1, 2.1, ink, 6);
      tube(
        knee,
        knee.map((n, i) => n * 0.67 + ankle[i] * 0.33),
        3.45,
        3.15,
        metal,
        6
      );
      const hoof = [x - 0.7 + 0.45 * roll, lane, lift + 4];
      tube(ankle, hoof, 2.6, 3, ivory, 6);
      tube(hoof, [x + 0.6, lane, lift], 3, 3.8, ink, 7);
    }

  const poll = 76 + 1.6 * swing - 2.5 * amount + sway;
  const reach = 4 * amount + 1.8 * sway;
  shape([
    [21, chest, -12, 14, 6],
    [25, chest + 11, -13, 12, 7, ivory],
    [29 + reach * 0.4, poll - 10, -11, 10, 5, pearl],
    [34 + reach * 0.8, poll - 3, -9, 8, 6, ivory],
    [41 + reach, poll, -5, 7, 5, ivory],
  ]);
  const face = (x, y, z) => [x + reach, y, poll + z];
  shape([
    [34 + reach, poll - 2, 0, 0, 0],
    [41 + reach, poll - 2, 3, 8, 10, pearl],
    [47 + reach, poll - 4, 5, 8, 10, ivory],
    [52 + reach, poll - 8, 4, 6, 7, ivory],
    [56 + reach, poll - 11, 4, 6, 6, ivory],
    [58 + reach, poll - 13, 4, 6.5, 6, gray],
    [61 + reach, poll - 15, 3.5, 6, 5, gray],
    [64 + reach, poll - 17, 0, 0, 0, ink],
  ]);

  // Gold cheek pieces, narrow cheek straps and a pair of alert, tapered ears.
  for (const s of sides) {
    lock(face(39, s * 4, 3), face(40, s * 5, 9), face(42 + 2 * s, s * 7, 15), 2.4, 3, gray, ink);
    const bit = face(57, s * 6.6, -13),
      brow = face(43, s * 8, 4);
    band(brow, bit, 1.15, hide);
    band(face(56, s * 6, -13), face(61, s * 2, -6), 1.45, gold);
    strut(face(45, s * 8, -1), face(49, s * 7, -3), 2, 1.8, ink);
    strut(face(46, s * 9, -1), face(49, s * 8, -2.5), 1.2, 0.55, eye);
    strut(face(58, s * 6, -12), face(61, s * 5, -14), 1.25, 0.85, ink);
    const rein = [32 + reach * 0.5, s * 13, hip - 11 + s * sway];
    band(bit, rein, 0.84, hide);
    band(rein, [8, s * 8, hip + 5], 0.82, ink);
    tube(bit, face(57, s * 8, -13), 2.1, 2.1, gold, 6);
    strut(bit, face(53 - 6 * amount, s * 8, -22 + 3 * swing), 1, 2.5, ruby);
    quad(metal, face(39, s * 5, 6), face(47, s * 7, 3), face(58, s * 1, -6), face(49, 0, 6));
    strut(face(40, 0, 7), brow, 2, 1.4, gold);
  }
  strut(face(42, 0, 8), face(59, 0, -6), 2.6, 0.65, gold);
  strut(face(44, 0, 8), face(51, 0, 4), 2.1, 1, paint);
  lamps.push([...face(48, 0, 5), 4]);
  for (let i = 0; i < 7; i++) {
    const u = i / 6;
    const x = 39 + reach - (24 + reach) * u;
    const z = poll + 6 - (poll - chest - 7) * u;
    lock(
      [x, 0, z - 3],
      [x - 8, 0, z + 4],
      [x - 15 - 5 * amount, 3 * sway, z - 5 + i * 0.4],
      4.7,
      4,
      hair,
      i % 2 ? ink : 0x443642
    );
  }

  // A split plume and long tail stream behind the moving mount. Each strand
  // has its own trailing bend to keep the locks separated in the rear view.
  lock(face(42, 0, 6), face(34, 0, 13), face(15, 3 * swing, 6 + 3 * amount), 3.4, 3, coat, ruby);
  for (let i = -2; i <= 2; i++) {
    const k = Math.abs(i);
    const root = [-36, i * 1.4, rump + 5];
    const curl = [-50 - 5 * amount, i * 2.4 + sway * 4, rump - 8 + k + 5 * amount];
    const tip = [-55 - 13 * amount - k * 4, i * 4 + 8 * swing, rump - 34 + 18 * amount + 4 * k + 3 * sway];
    lock(root, [-45, i * 2, rump + 3], curl, 3.7, 4.2, hair, ink);
    lock([-42, i * 1.8, rump + 2], curl, tip, 3.4, 5, hair, i % 2 ? ink : 0x453844);
  }

  // The saddlecloth hangs on either side of the flanks, above the stirrups.
  for (const s of sides) {
    const flank = (x, z) => [x, s * (17.8 + 0.05 * (hip - z)), z];
    const lower = hip - 28 + s * sway * 2;
    quad(trim, [-31, 0, rump + 17], [-9, 0, hip - 1], [-8, 12 * s, hip - 3], [-32, 12 * s, rump + 14]);
    quad(trim, [-32, 12 * s, rump + 14], [-8, 12 * s, hip - 3], flank(-6, hip - 12), flank(-34, hip - 12));
    quad(paint, flank(-34, hip - 12), flank(-6, hip - 12), flank(-9, lower), flank(-33, lower + 3));
    strut(flank(-33, lower + 3), flank(-9, lower), 1.3, 1.2, gold);
    strut(flank(-34, hip - 12), flank(-6, hip - 12), 1.1, 1, metal);
    strut(flank(-33, lower + 3), flank(-34, hip - 12), 1, 1, metal);
    for (const d of sides) {
      strut(flank(-26, hip - 24), flank(-26 + 5 * d, hip - 18), 0.95, 1, metal);
      strut(flank(-26, hip - 12), flank(-26 + 5 * d, hip - 18), 1, 1, gold);
    }
    const cross = [27, s * 15, chest + 4],
      boss = [38, 0, chest - 5];
    strut([14, 8 * s, hip - 2], cross, 2.9, 3.6, paint, gold);
    strut(cross, boss, 3.6, 2.8, paint, gold);
    strut(cross, [24 - 3 * amount, 17 * s, chest - 11 + sway], 1.7, 3.5, ruby);
  }
  tube([36, 0, chest - 4], [41, 0, chest - 3], 6.5, 5, gold, 8);
  tube([40, 0, chest - 3], [42, 0, chest - 3], 4, 3, paint, 6);
  tube([-12, 0, hip - 5], [12, 0, hip - 5], 6, 6, hide, 8);
}
