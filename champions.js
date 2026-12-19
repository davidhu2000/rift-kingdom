'use strict';

// Shared dimensions are in hundredths of the portrait's field width. Clothing,
// exposed skin and hair retain their own colors when a team changes its livery.
const heroWidth = 79;
const heroMuzzle = [34, 55, 40, 55, 42, 34, 42, 45, 34];
// Distance covered in one full stride, and space above the feet for the nameplate.
const heroGaits = [
  [72, 0.88],
  [122, 1.02],
  [149, 1.04],
  [140, 1.1],
  [108, 1.01],
  [127, 1.08],
  [60, 0.98],
  [141, 1.02],
  [54, 1.0],
].map(([stride, height]) => ({ ...walkerGaits.hero, stride, height }));
const heroFabrics = [
  // coat, lining, accent, metal
  [0x244267, 0x15314c, 0xff8937, 0xaac4d4],
  [0x22ad9e, 0x135566, 0xffefcc, 0xacded6],
  [0x276187, 0x123043, 0xe0a644, 0x87c1c6],
  [0xa52232, 0x401c31, 0xffc666, 0xc99555],
  [0x38334d, 0x1f283a, 0x6bf9c8, 0xf6b957],
  [0xfff4d7, 0x942032, 0xff3223, 0xc7d7db],
  [0xb95625, 0x482329, 0xffbf40, 0x9cbdc5],
  [0x116660, 0x151734, 0x40ffce, 0xf1c568],
  [0x353249, 0x211a2c, 0xffce62, 0xcf8d49],
];

function commanderPortrait(canvas, legend) {
  const side = Math.floor(legend / 3);
  const paint = canvas.dataset.paint;
  const pose = { yaw: 1.02, phase: 0, weight: 0 };
  const frame = gaitFrame(
    { type: 'hero', side, legend },
    heroGaits[legend],
    pose,
    paint == null ? (side === 2 ? 3 : null) : +paint
  );
  const ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  const scale = 0.95 * Math.min(w / frame.w, h / frame.h);
  ctx.clearRect(0, 0, w, h);
  contact(ctx, w / 2, h * 0.87, w * 0.35, h * 0.1, 0.75);
  ctx.drawImage(frame.tile, (w - frame.w * scale) / 2, (h - frame.h * scale) / 2, frame.w * scale, frame.h * scale);
  canvas.setAttribute('aria-label', cast[legend][0] + ' · ' + fieldKits[legend].mount);
}

function championModel(legend, side, phase, amount = 1, teamColor, kick = 0) {
  if (phase == null) phase = amount = 0;
  const mesh = modelParts(),
    { parts, pod } = mesh;
  const palette = hullFinishes[side],
    [coat, lining, accent, metal] = heroFabrics[legend];
  const paint = teamColor == null ? palette.paint : parseInt(armyPalette[teamColor][1].slice(1), 16);
  const trim = teamColor == null ? palette.trim : (paint >> 1) & 0x7f7f7f;
  const gold = 0xffc86a,
    leather = 0x35222a,
    boot = 0x1a1b2a;
  const sides = [-1, 1],
    feet = [],
    lamps = [],
    shoulders = [],
    hands = [],
    elbows = [];

  function joinRings(a, b, color) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      parts.push([color, a[i], a[j], b[i]], [color, b[i], a[j], b[j]]);
    }
  }
  function ring(cx, cy, cz, rx, ry, count) {
    return Array.from({ length: count }, (_, i) => {
      const a = (2 * Math.PI * i) / count;
      return [cx + rx * Math.cos(a), cy + ry * Math.sin(a), cz];
    });
  }
  function ellipsoid(cx, cy, cz, rx, ry, rz, color, count = 10, rows = 6) {
    let prev;
    for (let i = 0; i <= rows; i++) {
      const angle = Math.PI * (i / rows - 0.5),
        f = Math.cos(angle);
      const next = ring(cx, cy, cz + rz * Math.sin(angle), rx * f, ry * f, count);
      if (prev) joinRings(prev, next, color);
      prev = next;
    }
  }
  function tube(a, b, r1, r2, color, count = 8) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      run = Math.hypot(dx, dy),
      length = Math.hypot(run, dz);
    if (!length) return;
    const c = run ? dx / run : 1,
      s = run ? dy / run : 0;
    function section(p, r) {
      return Array.from({ length: count }, (_, i) => {
        const theta = (2 * Math.PI * i) / count,
          u = r * Math.cos(theta),
          v = (r * Math.sin(theta)) / length;
        return [p[0] - s * u - c * dz * v, p[1] + c * u - s * dz * v, p[2] + run * v];
      });
    }
    const low = section(a, r1),
      high = section(b, r2);
    joinRings(low, high, color);
    for (let i = 1; i < count - 1; i++)
      parts.push([color, low[0], low[i + 1], low[i]], [color, high[0], high[i], high[i + 1]]);
  }

  const beat = phase * Math.PI * 2,
    sway = Math.sin(beat) * amount,
    swing = Math.cos(beat) * amount;
  const broad = legend === 6 || legend === 8 || legend === 3;
  const slim = legend === 1 || legend === 7 || legend === 5;
  const span = broad ? 15 : slim ? 11 : 13;
  const rider = legend === 3 || legend === 7;
  const walking = legend === 0 || legend === 8;
  const fly = legend === 5;
  const hip = rider
    ? legend === 3
      ? 64 + 3 * swing
      : 53 + 5 * swing
    : walking
      ? 41 - (legend === 8 ? 3.2 : 2.2) * Math.cos(beat * 2) * amount
      : fly
        ? 44 + 15 * amount + 3 * swing
        : legend === 6
          ? 52 + swing
          : 54 + 2 * swing;
  const mount = {
    ...mesh,
    tube,
    ellipsoid,
    feet,
    lamps,
    legend,
    phase,
    amount,
    swing,
    sway,
    hip,
    paint,
    trim,
    coat,
    accent,
    metal,
  };
  if (legend === 3) marshalHorse(mount);
  if (legend === 7) moonFox(mount);
  if (legend === 1 || legend === 2) shanheMount(mount);
  if (legend === 4) {
    // A court official's cloud disk, modeled on a pierced cash coin.
    const deck = hip - 40;
    mesh.turn(
      0,
      0,
      deck,
      'z',
      [
        [-9, 12, trim],
        [-6, 24, 0xffbf49],
        [-5, 26, 0x563621],
        [-2, 26, gold],
        [0, 24, 0x906240],
        [0, 20, 0x13504e],
        [0, 0, 0x13504e],
      ],
      16
    );
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + beat,
        c = Math.cos(a),
        s = Math.sin(a);
      const h = deck + 2 * Math.cos(2 * a);
      const p = (r, t, z) => [r * c - t * s, r * s + t * c, z];
      mesh.strut(p(30, -8, h - 2), p(30, 8, h - 2), 2, 2, gold);
      mesh.strut(p(30, -6, h - 5), p(30, 6, h - 5), 1, 1, accent);
      if (i % 2 === 0) lamps.push([...p(30, 0, h - 4), 8]);
    }
  }
  const x = 2 + (fly ? 13 : rider ? 6 : 3.5) * amount - (legend === 8 ? 5 : 2) * kick,
    y = 1.55 * sway,
    z = hip + 22;
  // Heel strike, planted stance, toe-off and swing. Solve each knee half way
  // along the thigh/shin arc so the torso can roll over the supporting leg.
  for (const s of sides) {
    const p = (phase + (s < 0 ? 0.5 : 0)) % 1,
      a = Math.max(0, (p - 0.54) / 0.46);
    const raise = amount * Math.sin(Math.PI * a) ** 2;
    const heel = walking
      ? (0.27 - p + a * a * (3 - 2 * a)) * heroGaits[legend].stride * amount - 6 * s * (1 - amount)
      : rider
        ? 5 - 1.25 * swing
        : fly
          ? -5 * s - amount * (17 + 3 * s * sway)
          : -7 * s;
    const lane = s * (rider ? 19 : walking ? 10 - 3 * amount : legend === 6 ? 15 : 10),
      lift = walking
        ? 12 * raise
        : rider
          ? hip - 33
          : fly
            ? hip - 41 + (8 - 4 * s) * amount
            : legend === 6
              ? 11
              : hip - 40;
    const root = [2 * s * swing, y + 6 * s, hip],
      ankle = [heel, lane, 5 + lift];
    const dx = heel - root[0],
      dz = hip - ankle[2];
    const bend = Math.sqrt(Math.max(0, 21 ** 2 / (dx * dx + dz * dz) - 0.25));
    const knee = rider
      ? [15, s * 19, hip - 13]
      : [root[0] + dx / 2 + dz * bend, (lane + root[1]) / 2 + 1.5 * s, hip - dz / 2 + dx * bend];
    if (walking) feet.push([heel + 2, lane, lift]);
    if (rider) {
      tube([1, s * 17, hip - 2], [heel, s * 23, lift], 1.2, 1.5, leather, 5);
      pod(heel, lane, 7, 12, lift - 1, 2, gold);
    }
    tube(root, knee, 6.4, 4.8, lining);
    tube(knee, ankle, 5.1, 3.6, boot);
    tube(knee, [knee[0] * 0.75 + heel * 0.25, knee[1], knee[2] * 0.75 + ankle[2] * 0.25], 5.35, 5, coat);
    ellipsoid(knee[0] + 3.5, knee[1], knee[2], 2.3, 4.5, 4.4, metal, 7, 4);
    pod(heel + 2.5, lane, 15, 9, lift, 3, leather, boot);
    ellipsoid(heel + 2.5, lane, 4 + lift, 7.3, 4.7, 3.5, boot, 8, 4);
    tube([heel, lane, lift + 4], [heel, lane, lift + 7], 4.2, 4.1, accent);
    if (legend === 6) {
      // Paired tracked skates. The bright links roll around each sprocket.
      pod(heel, lane, 39, 15, 1, 10, boot, metal);
      pod(heel, lane, 32, 15, 10, 4, coat, accent);
      for (const end of [-1, 1]) {
        const side = lane + 8 * s;
        mesh.turn(
          heel + end * 12,
          side,
          6,
          'y',
          [
            [0, 6, lining],
            [s, 5, metal],
            [1.5 * s, 4, accent],
            [2 * s, 2, boot],
            [2 * s, 0, boot],
          ],
          9
        );
      }
      for (let i = 0; i < 6; i++) {
        const x = heel + (((i + phase * 6) % 6) - 2.5) * 6;
        pod(x, lane, 3, 16, 0, 2, 0x475362);
        pod(2 * heel - x, lane, 3, 16, 9, 2, 0x535464);
      }
      pod(heel + 19, lane, 3, 10, 5, 4, accent);
      lamps.push([heel + 21, lane, 7, 8]);
    } else if (walking) {
      const heavy = legend === 8;
      const rear = [heel - 4, lane + 4 * s, lift + 4];
      const shin = [knee[0] - 4, knee[1] + s * 4, knee[2] - 1];
      tube(rear, shin, heavy ? 4 : 2, heavy ? 3.5 : 1.5, metal, 6);
      pod(heel + 2, lane, heavy ? 20 : 17, heavy ? 14 : 11, lift + 2, heavy ? 7 : 4, lining, metal);
      pod(heel + 8, lane, heavy ? 10 : 7, heavy ? 13 : 11, lift + 3, heavy ? 4 : 2, accent);
      if (heavy) tube(ankle, knee, 7, 6.3, 0x594330, 8);
      else {
        pod(heel - 6, lane, 6, 8, lift + 5, 6, metal, accent);
        lamps.push([heel - 9, lane, lift + 5, 6]);
      }
    }
  }
  // Cut the coat into panels that flare away from the stepping knees.
  const waist = ring(0, y, hip + 3, 8, span * 0.78, 12);
  const seam = ring(x, y, z - 3, 8.8, span + 1, 12);
  joinRings(waist, seam, coat);
  joinRings(seam, ring(x, y, z + 3, 5, span - 3, 12), coat);
  const hem = ring(-3 - 4 * amount, y, hip - (slim ? 10 : 7), 12, span + 3, 12);
  for (const p of hem) p[2] += (p[0] > 1 ? 4 : -1) + (p[1] > 0 ? 1 : -1) * 2 * sway;
  joinRings(hem, waist, lining);
  joinRings(
    hem,
    hem.map(([a, b, c]) => [a, b, c + 2]),
    accent
  );
  tube([0, y, hip], [0.6, y, hip + 4], 9, 9, leather);
  joinRings(ring(0.4, y, hip + 2, 9, span * 0.85, 12), ring(0.7, y, hip + 5, 9, span * 0.85, 12), paint);
  pod(9, y, 3, 6, hip + 1, 4, gold);
  tube([x + 2, y - 8, z + 2], [9, y + 5, hip + 6], 2.1, 2.2, accent);
  tube([x, y, z - 1], [x, y, z + 5], 8, 6, lining);
  tube([x, y, z + 3], [x, y, z + 5], 7.3, 7, accent);
  for (const s of sides) {
    const braced = s > 0 || [2, 3, 4, 7].includes(legend);
    const shoulder = [x - s * swing * 3, y + s * span, z + s * sway * 1.5];
    const elbow = [x + (braced ? 2 : -5) - s * swing * (braced ? 3 : 9), y + s * (span + 4), z - 15];
    const hand = [
      x + (braced ? (s > 0 ? 20 : 14) : 3) - s * swing * (braced ? 4 : 16),
      y + s * (span + 4),
      z - (braced ? 17 : 29) + 2.5 * s * sway,
    ];
    if (legend === 3 && s > 0) {
      hand[1] += 6;
      hand[2] += 8;
    }
    if (braced) {
      const swingBlade = legend === 3 || legend === 7;
      hand[0] += kick * (swingBlade ? 7 : legend === 6 ? 12 : -4);
      hand[2] += kick * (swingBlade ? -2 : legend === 1 ? 12 : 6);
      elbow[2] += kick * 3;
    }
    shoulders.push(shoulder);
    elbows.push(elbow);
    hands.push(hand);
    tube(shoulder, elbow, broad ? 6.8 : 5.5, 4.5, coat);
    ellipsoid(...shoulder, broad ? 8 : 6, broad ? 7 : 5.3, broad ? 6 : 5, paint, 9, 5);
    tube(elbow, hand, 5, 3.7, lining);
    ellipsoid(...elbow, 4.7, 4.7, 4.7, coat, 7, 4);
    const cuff = elbow.map((n, i) => n * 0.27 + hand[i] * 0.73);
    tube(cuff, hand, 4.8, 3.9, metal);
    ellipsoid(...hand, 4.5, 4.2, 4.4, leather, 7, 4);
  }
  const rig = {
    ...mesh,
    ellipsoid,
    tube,
    legend,
    side,
    coat,
    lining,
    accent,
    metal,
    paint,
    trim,
    brass: palette.brass,
    glow: palette.glow,
    x,
    y,
    z,
    hip,
    hands,
    elbows,
    shoulders,
    swing,
    sway,
    amount,
    lamps,
    kick,
  };
  [shanheOutfit, meridianOutfit, bannerOutfit][side](rig);
  heroHead(rig);
  return { parts, feet, lamps };
}
