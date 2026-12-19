'use strict';

// The field suits share a walking skeleton. The load on each arm determines
// how far it swings, so the helmet, shoulder mounts and weapons stay in step.
function championModel(legend, side, phase, amount = 1) {
  if (phase == null) phase = amount = 0;
  const { parts, pod, turn, strut } = modelParts();
  const { paint, trim, metal, brass, glow } = hullFinishes[side];
  const iron = 0x343746,
    dark = 0x191926,
    ivory = 0xfff1cd,
    gold = 0xffcf63,
    jade = 0x54ebff,
    fire = 0xffaf45;
  const heavy = legend === 3 || legend === 6 || legend === 8;
  const scout = legend === 2 || legend === 7;
  const armor = legend === 1 || legend === 5 ? ivory : scout ? iron : paint;
  const energy = legend === 4 || legend === 7 ? jade : glow;
  const feet = [],
    lamps = [];
  const beat = phase * 2 * Math.PI;
  const swing = Math.cos(beat - 0.15) * amount,
    sway = Math.sin(beat - 0.15) * amount;
  const hip = (scout ? 38 : 41) - 2.3 * Math.cos(2 * beat - 0.4) * amount;
  const x = 2 + (scout ? 4 : 0) + amount * 3,
    y = sway * 2.5,
    z = hip + 24;
  const head = x + 3;
  const crown = z + 24;
  const sides = [-1, 1];

  // Rigid upper and lower legs meet at a forward-bending knee. The foot is
  // planted slightly over half the stride, including a brief double support.
  for (const s of sides) {
    const p = (phase + (s < 0 ? 0.5 : 0)) % 1;
    const kick = Math.max(0, (p - 0.54) / 0.46);
    const rise = Math.sin(Math.PI * kick) ** 2 * amount;
    const heel = (0.27 - p + kick * kick * (3 - 2 * kick)) * walkerGaits.hero.stride * amount - 6 * s * (1 - amount);
    const lane = s * (14 - 4 * amount);
    const lift = rise * (heavy ? 10 : 14);
    const root = [2 * s * swing, s * 9 + y, hip];
    const dx = heel - root[0],
      dz = hip - lift - 7;
    const bend = Math.sqrt(Math.max(0, (20 ** 2 - ((lane - root[1]) / 2) ** 2) / (dx * dx + dz * dz) - 0.25));
    const knee = [root[0] + dx / 2 + dz * bend, (root[1] + lane) / 2, hip - dz / 2 + dx * bend];
    feet.push([heel + 3, lane, lift]);
    pod(heel + 3, lane, 21, 14, lift, 7, dark, iron);
    pod(heel + 9, lane, 11, 14, lift + 2, 6, brass, paint);
    strut(root, knee, 6, 5, iron);
    strut(knee, [heel, lane, lift + 6], 7, 5, trim, paint);
    pod(knee[0] + 3, knee[1], 12, 14, knee[2] - 4, 10, armor, gold);
    strut([knee[0] + 7, knee[1], knee[2]], [heel + 6, lane, lift + 8], 2, 1, brass);
    strut([knee[0], knee[1] + 6 * s, knee[2]], [heel, lane + 5 * s, lift + 9], 1.7, 1.3, metal);
  }

  // Overlapping lamellar plates and a bronze collar frame the visor.
  pod(0, y, 22, 30, hip - 6, 12, iron, brass);
  pod(x, y, 24, heavy ? 36 : 30, hip + 4, 21, trim, armor, 1.22);
  pod(x, y, 30, 36, z - 3, 6, brass, dark);
  pod(x + 14, y, 7, 13, z - 14, 10, brass, ivory);
  pod(x + 18, y, 3, 8, z - 12, 7, energy);
  pod(x - 13, y, 8, 16, z - 19, 18, iron, brass);
  for (const offset of [6, 11, 16]) pod(x - 17, y, 2, 11, z - offset, 2, offset === 16 ? brass : energy);
  pod(head, y, 26, 26, z + 3, 21, dark, trim);
  pod(head + 13, y, 7, 22, z + 9, 7, energy);
  pod(head, y, 30, 31, z + 16, 10, armor, paint, 0.69);
  pod(head + 14, y, 4, 24, z + 16, 3, gold);
  lamps.push([head + 14, y, z + 13, 7]);
  const hands = [];
  for (const s of sides) {
    const guard = [x - 4 * s * swing, y + s * (heavy ? 22 : 19), z];
    const braced = s > 0 || scout || legend === 3 || legend === 4;
    const drive = -s * swing * (braced ? 0.32 : 0.93);
    const upper = drive - (braced ? 0.16 : 0.28),
      lower = drive + (braced ? 1.45 : 0.68);
    const elbow = [guard[0] + 17 * Math.sin(upper), guard[1] + 5 * s, z - 17 * Math.cos(upper)];
    const fist = [elbow[0] + 16 * Math.sin(lower), elbow[1] + 3 * s, elbow[2] - 16 * Math.cos(lower)];
    hands.push(fist);
    strut(guard, elbow, 6, 5, iron);
    strut(elbow, fist, 7, 5, paint, armor);
    pod(fist[0], fist[1], 11, 10, fist[2] - 6, 10, dark, brass);
    pod(guard[0], guard[1], 21, 19, z - 7, 8, trim, brass);
    pod(guard[0], guard[1], heavy ? 28 : 22, heavy ? 23 : 18, z - 2, 9, paint, armor, 0.68);
    strut([guard[0] + 9, guard[1], z + 3], [guard[0] - 12, guard[1] + s * 5, z + 10], 1.8, 2.2, brass, gold);
    strut([guard[0] + 8, guard[1] + 9 * s, z], [guard[0] - 8, guard[1] + 10 * s, z + 2], 1.4, 1.7, gold);
    strut([0, y + 13 * s, hip + 2], [-4, y + 20 * s, hip - 14], 6, 8, trim, paint);
    strut([head + 4, y + s * 12, z + 17], [head - 7, y + s * 15, z + 5], 4, 5, paint, brass);
    strut([x + 14, y + s * 3, z - 10], [x + 12, y + s * 16, z - 3], 1.8, 1.4, gold);
  }
  const [a, b, c] = hands[1];
  function pistol([px, py, pz]) {
    pod(px + 4, py, 27, 10, pz + 2, 10, iron, paint);
    pod(px + 3, py, 11, 6, pz + 12, 3, brass, energy);
    pod(px + 17, py, 8, 9, pz + 3, 8, brass, gold);
    pod(px + 21, py, 2, 6, pz + 4, 5, energy);
  }
  // Two folds trail the shoulders. Their tips lag behind the body roll.
  function cloak(s, cloth, width) {
    const pin = [x - 12, y + s * 17, z + 2];
    const neck = [x - 12, y, z + 3];
    const fold = [-23, 15 * s + 5 * sway, hip + 9 + 8 * amount];
    const tip = [-38 - 9 * amount, width * s + swing * 6, hip - 23 + 19 * amount + s * sway * 6];
    const split = [-30 - 13 * amount, 4 * s + swing * 6, hip - 18 + 21 * amount];
    parts.push([cloth, neck, pin, fold], [trim, neck, fold, split], [cloth, fold, tip, split], [cloth, pin, fold, tip]);
    strut(fold, split, 1.3, 1, brass);
    strut(pin, tip, 1.5, 1, brass);
    strut(tip, split, 1.5, 1.2, gold);
  }

  switch (legend) {
    case 0: // Shen Zhao · folded construction arms and a twin-prong arc welder
      pod(head, y, 36, 34, crown - 5, 6, brass, gold);
      pod(head, y, 27, 25, crown, 6, paint, ivory);
      pod(head, y, 30, 6, crown + 4, 4, brass, gold);
      pod(-12, y, 17, 31, hip + 3, 29, iron, brass);
      pod(-21, y, 6, 18, hip + 9, 13, brass, gold);
      pod(-24, y, 2, 12, hip + 12, 6, energy);
      for (const s of sides) {
        const hinge = [-22, y + 16 * s, z + 18 + s * sway * 2];
        const claw = [0, y + 29 * s, z + 20 + s * sway * 2];
        strut([-15, y + 11 * s, z - 8], hinge, 5, 4, brass, gold);
        strut(hinge, claw, 4, 3, iron, brass);
        pod(hinge[0], hinge[1], 10, 10, hinge[2] - 5, 10, paint, ivory);
        strut(claw, [11, claw[1], claw[2] - 4], 3.2, 2.5, energy);
        strut([a, b + s * 6, c + 3], [a + 24, b + s * 4, c + 5], 3, 2, brass, gold);
      }
      pod(a + 4, b, 18, 17, c, 11, paint, ivory);
      pod(a + 16, b, 15, 4, c + 3, 4, jade);
      break;
    case 1: // Lin Yue · jade tide staff and pearl headdress
      pod(head - 6, y, 15, 15, crown, 9, dark, gold, 0.63);
      for (const s of sides) {
        cloak(s, ivory, 20);
        strut([head - 3, y + 9 * s, crown], [-12, y + 23 * s, crown + 9], 4, 0.5, brass, gold);
      }
      strut([a, b, c - 32], [a, b, c + 23], 2, 2.5, brass, gold);
      for (const s of sides) {
        const edge = [a, b + 12 * s, c + 33];
        strut([a, b, c + 19], edge, 3, 2, gold);
        strut(edge, [a, b + s * 5, c + 40], 2, 0.6, ivory);
      }
      pod(a, b, 12, 12, c + 26, 12, jade, ivory, 0.6);
      lamps.push([a, b, c + 31, 14]);
      break;
    case 2: // Shen Bo · captain's rain hat, paired pistols and windcloak
      for (const s of sides) cloak(s, paint, 30);
      hands.forEach(pistol);
      turn(
        head - 4,
        y,
        crown - 4,
        'z',
        [
          [0, 0],
          [0, 35, dark],
          [3, 35, brass],
          [13, 7, paint],
          [16, 0, gold],
        ],
        12
      );
      for (let i = 0; i < 6; i++) {
        const t = (i * Math.PI) / 3;
        strut([head - 4, y, crown + 10], [head - 4 + 33 * Math.cos(t), y + 33 * Math.sin(t), crown], 1.8, 1, gold);
      }
      break;
    case 3: {
      // Wei Lan · tower shield and a sweeping bronze crown
      pistol(hands[0]);
      const front = a + 11;
      pod(front - 4, b - 3, 10, 42, c - 25, 51, gold, ivory, 1.04);
      pod(front + 1, b - 3, 5, 37, c - 22, 45, paint, trim);
      pod(front + 4, b - 3, 4, 10, c - 15, 35, gold);
      for (const s of sides) {
        cloak(s, paint, 27);
        strut([front + 5, b - 3, c], [front + 5, b - 3 + 18 * s, c + 18], 3, 1, brass, gold);
        strut([front + 5, b - 3, c - 16], [front + 5, b - 3 + 14 * s, c - 4], 2, 1, gold);
        strut([head + 9, y + s * 3, crown - 4], [head - 6, y + s * 19, crown + 11], 4.6, 0.8, gold);
      }
      pod(front + 6, b - 3, 5, 9, c + 1, 9, energy);
      break;
    }
    case 4: // Guo Min · twin siphons draw through a pair of condenser rings
      pod(head, y, 16, 16, crown, 11, trim, gold, 0.88);
      for (const s of sides) {
        const [px, py, pz] = hands[s > 0 ? 1 : 0];
        turn(
          -14,
          y + 16 * s,
          hip + 4,
          'z',
          [
            [0, 7],
            [27, 8, iron],
            [31, 9, brass],
            [38, 7, jade],
            [42, 8, brass],
            [42, 0, dark],
          ],
          8
        );
        turn(
          px + 2,
          py,
          pz,
          'x',
          [
            [0, 6],
            [14, 10, paint],
            [17, 11, brass],
            [17, 8, gold],
            [16, 6, dark],
            [20, 0, jade],
          ],
          8
        );
        lamps.push([px + 20, py, pz, 10]);
      }
      break;
    case 5: // Lu Yan · pivoting phoenix flight rig
      pistol(hands[1]);
      pod(head, y, 7, 29, crown, 3, gold, ivory);
      for (const s of sides) {
        const wing = [-27, y + 43 * s, z + 12 - 4 * sway * s];
        strut([-11, y + 10 * s, hip + 10], wing, 8, 3, paint, ivory);
        strut([-14, y + 14 * s, z - 4], [-36, y + 44 * s, z + 4], 4, 1, gold);
        pod(-15, y + 11 * s, 13, 12, hip + 5, 32, paint, ivory);
        pod(-15, y + 11 * s, 11, 10, hip, 6, fire);
        lamps.push([-15, y + 11 * s, hip, 10]);
      }
      break;
    case 6: // Meng Qi · smelter stacks and an oversize powered fist
      pod(head, y, 35, 33, crown - 3, 6, iron, brass);
      for (const s of sides) {
        pod(head, y + s * 6, 24, 6, crown + 2, 4, iron, paint);
        const pipe = [-18, y + s * 17, z + (s > 0 ? 24 : 14)];
        strut([-16, y + s * 12, hip], pipe, 6, 7, iron, metal);
        pod(pipe[0], pipe[1], 15, 14, pipe[2] - 4, 5, brass, dark);
        pod(pipe[0], pipe[1], 8, 8, pipe[2] + 1, 1, fire);
      }
      pod(a + 1, b, 28, 28, c - 13, 28, trim, paint);
      pod(a + 5, b, 17, 30, c - 11, 27, paint, brass);
      for (const row of [-8, 0, 8]) {
        pod(a + 15, b, 10, 24, c + row - 3, 7, iron, gold);
        pod(a + 20, b, 4, 14, c + row - 2, 4, fire);
      }
      break;
    case 7: // Bai Ning · fox mask, split scarf and reverse-grip blades
      for (const s of sides) {
        const [px, py, pz] = hands[s > 0 ? 1 : 0];
        strut([head - 2, y + 9 * s, crown - 1], [head - 10, y + 18 * s, crown + 11], 5, 0.5, ivory);
        strut([head + 15, y + s * 11, z + 11], [head + 17, y, z + 3], 3.5, 1.5, ivory);
        const scarf = [-31, y + s * 17, z - 5 + amount * 6];
        strut([x, y + s * 8, z + 3], scarf, 5, 4, paint, brass);
        strut(scarf, [-53, s * 18 + 7 * swing, z - 20 + s * 8 * sway + amount * 11], 4, 0.5, paint);
        const hilt = [px + 2, py + 7 * s, pz + 3];
        strut([px, py, pz - 6], hilt, 2, 3, brass);
        strut(hilt, [px - 29, py + 17 * s, pz - 9], 4, 0.6, jade, ivory);
      }
      break;
    case 8: {
      // Du Heng · naval standard and shoulder-mounted rocket tube
      const barrel = y + 23;
      turn(
        x,
        barrel,
        z + 12,
        'x',
        [
          [-30, 0],
          [-30, 10, fire],
          [-23, 11, brass],
          [14, 10, paint],
          [16, 11, gold],
          [27, 9, iron],
          [30, 11, brass],
          [30, 7, dark],
          [27, 0, fire],
        ],
        10
      );
      strut([-12, y - 19, hip + 6], [-12, y - 19, z + 32], 2, 2, gold);
      const tip = [-44, y - 22 + 7 * swing, z + 14 + sway * 3];
      const flag = [-12, y - 19, z + 30];
      const hem = [-12, y - 19, z + 3];
      parts.push([paint, flag, tip, hem]);
      strut(flag, tip, 1.5, 1, gold);
      strut(hem, tip, 1.5, 1, brass);
      pod(head, y, 23, 37, crown - 2, 6, iron, paint);
      pod(head, y, 14, 28, crown + 3, 5, brass, gold);
      break;
    }
  }
  return { parts, feet, lamps };
}
