'use strict';

// Bai Ning's celestial fox. Phase zero is the extended flight between the
// hind-foot push and the forefoot landing. The rider shares the spine's rise.
function moonFox(r) {
  const { parts, tube, ellipsoid, pod, feet, lamps, phase, amount, swing, sway, hip, paint, trim, accent, metal } = r;
  const pearl = 0xfffaf3,
    snow = 0xefefff,
    lilac = 0xb2b5e9,
    ink = 0x24224c,
    jade = 0x128984,
    ice = 0x69fff3,
    gold = 0xffc550;
  const sides = [-1, 1];
  const panel = (color, a, b, c, d) => parts.push([color, a, b, c], [color, a, c, d]);
  // A tapered lock with a raised center line. Show a lavender underside as
  // the view moves around the animal.
  function lock(a, b, tip, crest, color = pearl) {
    parts.push([color, a, tip, crest], [snow, crest, tip, b], [lilac, b, tip, a], [color, b, a, crest]);
  }
  // Successive oval sections along the spine, including the tucked waist
  // and tapered bridge of the muzzle. Keep the light fur under the throat.
  function pelt(sections) {
    let last;
    for (const [x, y, z, w, h] of sections) {
      const ring = Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5;
        return [x, y + w * Math.sin(a), z + h * Math.cos(a)];
      });
      if (last)
        for (let i = 0; i < 10; i++) {
          const j = (i + 1) % 10,
            k = Math.min(i, 9 - i);
          panel(k === 0 ? snow : k === 2 ? lilac : pearl, last[i], ring[i], ring[j], last[j]);
        }
      last = ring;
    }
  }
  const chest = hip - 15 - 3 * sway,
    rump = hip - 17 + 3 * sway;
  pelt([
    [-34, 0, rump - 3, 0, 0],
    [-28, 0, rump, 10, 10],
    [-20, 0, rump, 13, 13],
    [-7, 0, hip - 16, 10, 11],
    [7, 0, hip - 18, 11, 12],
    [20, 0, chest, 14, 15],
    [29, 0, chest + 1, 10, 12],
    [33, 0, chest + 3, 0, 0],
  ]);

  for (const s of sides)
    for (const fore of [false, true]) {
      // The trailing paw of each pair plants slightly after the leading paw.
      // While planted, its backward velocity cancels the full 141-unit stride.
      const p = (phase + 1 - (fore ? 0.15 : 0.54) - s * 0.036) % 1;
      const reach = Math.max(0, (p - 0.27) / 0.73);
      const travel = (0.135 - p + reach * reach * (3 - 2 * reach)) * 141 * amount;
      const lift = Math.sin(Math.PI * reach) ** 2 * amount * (fore ? 17 : 15);
      const lane = s * (fore ? 7.4 : 11.2);
      const px = (fore ? 26 : -25) + travel + s * 4 * (1 - amount);
      const root = [fore ? 24 : -24, s * 8, fore ? chest : rump];
      // Front elbows fold back. Hind knees tuck forward while the hocks
      // drive out behind them. The hind pair pass outside the forelegs.
      const wrist = [px - (fore ? 2 : 9), lane, lift + (fore ? 8 : 13)];
      const dx = wrist[0] - root[0],
        dz = wrist[2] - root[2];
      const bend =
        (fore ? 1 : -1) * Math.sqrt(Math.max(0, (fore ? 15.4 : 15.8) ** 2 / Math.max(100, dx * dx + dz * dz) - 0.25));
      const knee = [root[0] + dx / 2 + dz * bend, lane, root[2] + dz / 2 - dx * bend];
      const ankle = [px - 1, lane, lift + 3.5];
      feet.push([px + 1, lane, lift]);
      ellipsoid(...root, fore ? 7 : 9, 6, 10, snow, 6, 4);
      tube(root, knee, fore ? 6 : 7.8, 4.4, pearl, 6);
      tube(knee, wrist, 4.4, 2.7, lilac, 6);
      tube(wrist, ankle, 3.1, 2.6, jade, 6);
      tube(
        wrist,
        wrist.map((v, i) => v * 0.76 + ankle[i] * 0.24),
        3.5,
        3.35,
        gold,
        6
      );
      ellipsoid(px + 1, lane, lift + 3, 6.2, 4, 3.2, pearl, 7, 3);
    }

  // White guard hairs fan away from the cheeks and collar. The fox lowers
  // its muzzle as the forelegs take the weight, then looks up into the leap.
  const hx = 41 + 3 * amount - 2 * swing,
    hy = 2 * sway,
    hz = hip - 1 - 2 * sway - 2 * amount;
  const head = (dx, dy, dz) => [hx + dx, hy + dy, hz + dz];
  pelt([
    [17, 0, chest + 6, 0, 0],
    [24, 0, chest + 7, 12, 14],
    [32, 0, hz - 5, 11, 13],
    [...head(-4, 0, 0), 12, 12],
    [...head(4, 0, 0), 11, 11],
    [...head(10, 0, -2), 6.7, 6.4],
    [...head(17, 0, -4), 3.7, 3],
    [...head(18, 0, -4), 0, 0],
  ]);
  ellipsoid(...head(17, 0, -2.8), 2.8, 3.7, 2.8, ink, 7, 3);
  for (const s of sides) {
    const h = (dx, dy, dz) => head(dx, dy * s, dz);
    const tip = h(-9 - 3 * swing, 18 + 1.5 * sway, 24 - 3 * amount);
    const inner = h(1, 2, 8),
      outer = h(3, 16, 0),
      base = h(-13, 11, 3);
    lock(inner, outer, tip, base);
    parts.push([jade, h(1, 5, 8), h(3, 14, 3), h(-6 - 2 * swing, 17, 21 - 3 * amount)]);
    const eye = h(8, 9.3, 1.8);
    panel(ink, h(12, 5, -0.5), h(7, 10, -1), h(0, 14, 6), h(7, 10, 4.5));
    parts.push([ice, h(11, 7.5, 0.5), h(6, 11.7, 0.6), h(3, 12.6, 4.3)]);
    tube(h(9, 6, 3), h(0, 11, 7), 0.9, 1.35, gold, 5);
    lamps.push([...eye, 5.5]);
    for (let i = 0; i < 3; i++) {
      const z = 4 - 5 * i;
      lock(h(3, 9, z), h(5, 8, z - 6), h(-16 + i * 3, 22 - i * 3, z + 1 - 2 * i), h(-5, 15 - i, z - 1));
      lock(
        [25, 11 * s, chest + 11 - 6 * i],
        [27, 10 * s, chest + 6 - 6 * i],
        [11 - 3 * amount, (21 - i) * s, chest + 14 - 8 * i],
        [20, 16 * s, chest + 9 - 6 * i],
        i === 1 ? lilac : pearl
      );
    }
    tube([23, 0, chest + 17], [28, 12 * s, chest + 6], 1.7, 2, gold, 6);
    tube([28, 12 * s, chest + 6], [31, 0, chest - 3], 2, 1.4, metal, 6);
    panel(trim, [-11, 8 * s, hip - 4], [9, 8 * s, hip - 4], [13, 16 * s, hip - 17], [-11, 15 * s, hip - 20]);
    panel(paint, [-10, 9 * s, hip - 5], [8, 9 * s, hip - 5], [8, 15 * s, hip - 14], [-5, 16 * s, hip - 19]);
    tube([-10, 15 * s, hip - 19], [6, 12 * s, hip - 8], 1.4, 1.4, jade, 5);
    tube([-11, 15 * s, hip - 20], [13, 16 * s, hip - 17], 1, 1, metal, 5);
  }
  panel(gold, head(-5, 0, 13.4), head(2, 4.8, 11.7), head(9, 0, 5), head(2, -4.8, 11.7));
  panel(jade, head(-2, 0, 13.8), head(3, 3.3, 12), head(8, 0, 7.5), head(3, -3.3, 12));
  lamps.push([...head(4, 0, 10), 4]);
  ellipsoid(31, 0, chest - 2, 4, 4, 5, accent, 6, 3);
  pod(0, 0, 22, 26, hip - 9, 6, ink, trim);

  // Three plush brushes fan out from a shared root. Delaying the wave at
  // each successive section lets the ivory and jade tips trail the stride.
  const profile = [2.9, 5, 8.6, 10, 10.7, 9.6, 7.3, 4.4, 0];
  for (const s of [-1, 0, 1]) {
    let last;
    const side = s !== 0;
    for (const [i, radius] of profile.entries()) {
      const t = i / 8;
      const wave = phase * Math.PI * 2 - t * 3.1 + s * 0.63;
      const x = -23 - (side ? 54 : 58) * t + 2 * t * t;
      const y = s * (4 + 23 * Math.sin(t * 2.04)) + t * (Math.sin(wave) * 4 * amount + 2.5 * sway);
      const z =
        rump +
        1 +
        t * (side ? 11 : 40) +
        Math.sin(t * Math.PI * 2) * (side ? -7 : 6) +
        t * (Math.cos(wave) * 7 * amount - 9 * amount);
      const ring = Array.from({ length: 8 }, (_, j) => {
        const a = (j * Math.PI) / 4,
          v = radius * Math.cos(a),
          w = radius * Math.sin(a);
        const barb = i >= 4 && i < 8 ? (j % 2 ? 3 : -3) : 0;
        return side ? [x + s * v * 0.38 + w * 0.38 + barb, y + v, z + w] : [x + w * 0.75 + barb, y + v, z + w];
      });
      if (last)
        for (let j = 0; j < 8; j++) {
          const k = (j + 1) % 8;
          const fur = j < 4 ? pearl : j === 4 || j === 7 ? snow : lilac;
          const color = i === 2 ? gold : i === 6 ? jade : i === 7 ? accent : i === 8 ? ice : fur;
          panel(color, last[j], last[k], ring[k], ring[j]);
        }
      if (i === 4 || i === 5) {
        for (const k of [1, 4, 6]) {
          const [a, b, c] = ring[k];
          lock(
            last[k],
            ring[(k + 1) % 8],
            [a - 12, b + (b - y) * 0.33, c + (c - z) * 0.42 + 2],
            [a, b + (b - y) * 0.2, c + (c - z) * 0.2],
            i === 5 ? ice : pearl
          );
        }
      }
      if (i === 7) lamps.push([x, y, z, 8]);
      last = ring;
    }
  }
}
