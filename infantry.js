'use strict';

function infantryModel(type, side, phase, amount = 1) {
  const { parts, pod, turn, strut } = modelParts();
  const { skin, paint, trim, brass, metal, glow } = hullFinishes[side];
  const dark = side ? 0x2b2029 : 0x232338,
    gold = 0xffbd31;
  const spy = type === 'spy',
    builder = type === 'engineer';
  if (phase == null) amount = phase = 0;
  const beat = Math.sin(phase * Math.PI * 2) * amount;
  const hip = 37 + 3 * beat * beat - (spy ? 4 : 0);
  const shift = 3 * beat,
    chest = spy ? 8 : 2,
    head = chest + 4;
  const armor = spy ? dark : side ? paint : skin;
  const feet = [];

  for (const s of [1, -1]) {
    // A planted sole moves back exactly as far as the body travels. Swing it
    // through with matching velocity on lift-off and contact.
    const step = (phase + (s < 0 ? 0.5 : 0)) % 1;
    const swing = Math.max(0, step * 2 - 1);
    const x = (0.25 - step + swing * swing * (3 - 2 * swing)) * infantryGait.stride * amount + 5 * s * (1 - amount);
    const z = 13 * Math.sin(Math.PI * swing) ** 2 * amount;
    const y = (13 - 3 * amount) * s;
    feet.push([x + 3, y, z]);
    pod(x + 3, y, 21, 14, z, 7, dark, armor);
    pod(x + 10, y, 9, 14, z, 6, brass);

    // The knee bends forward where the two 19-unit leg segments meet.
    const drop = hip - z - 7;
    const bend = Math.sqrt(Math.max(0, 19 ** 2 / (x * x + drop * drop) - 0.25));
    const knee = [x / 2 + drop * bend, y, hip - drop / 2 + x * bend];
    strut([0, s * 10 + shift, hip], knee, 6, 5, metal);
    strut(knee, [x, y, z + 7], 7, 5, armor, paint);
    pod(knee[0], y, 14, 15, knee[2] - 4, 9, trim, spy ? brass : paint);

    // Opposite arm leads the stride. The weighted tool case stays upright.
    const carrying = builder && s === -1;
    const reach = -Math.cos(step * Math.PI * 2) * (carrying ? 0.35 : 0.95) * amount - s * 0.25 * (1 - amount);
    const upper = reach - 0.24,
      lower = carrying ? reach + 0.72 : 0.58 + 1.15 * reach;
    const shoulder = [chest + 3 * reach, s * 21 + shift, hip + 21];
    const elbow = [shoulder[0] + 17 * Math.sin(upper), s * 25 + shift, shoulder[2] - 17 * Math.cos(upper)];
    const hand = [elbow[0] + 16 * Math.sin(lower), s * 27 + shift, elbow[2] - 16 * Math.cos(lower)];
    strut(shoulder, elbow, 6, 5, metal);
    strut(elbow, hand, 7, 5, armor, paint);
    pod(hand[0], hand[1], 11, 11, hand[2] - 5, 10, dark, brass);
    if (carrying) {
      const [a, b, c] = hand;
      pod(a, b, 29, 13, c - 17, 14, paint, brass);
      pod(a, b, 6, 14, c - 17, 13, gold);
    }
    if (!spy) {
      const [a, b, c] = shoulder;
      pod(a, b, 22, 21, c - 7, 7, brass, trim);
      pod(a, b, 21, 20, c - 3, 10, paint, side ? paint : skin, 0.64);
    }
  }

  pod(0, shift, 23, 32, hip - 5, 11, dark, brass);
  pod(chest, shift, 30, 36, hip + 4, 23, spy ? dark : paint, armor, 1.15);
  pod(chest + 15, shift, 7, 14, hip + 10, 12, brass, glow);
  pod(chest + 19, shift, 3, 8, hip + 13, 6, glow);
  pod(head, shift, 31, 32, hip + 25, 19, dark, paint);
  pod(head + 15, shift, 6, 25, hip + 28, 7, glow);
  if (builder) {
    pod(-18, shift, 16, 33, hip + 8, 29, trim, paint);
    pod(-23, shift, 9, 19, hip + 11, 18, brass);
    pod(-28, shift, 2, 12, hip + 15, 10, glow);
    pod(head, shift, 44, 42, hip + 39, 4, gold);
    pod(head, shift, 37, 38, hip + 42, 12, gold, 0xffdf62, 0.58);
    pod(head, shift, 27, 6, hip + 50, 6, brass, gold);
  } else if (side && !spy) {
    pod(head, shift, 37, 40, hip + 38, 10, paint, brass, 0.55);
    pod(head + 16, shift, 5, 5, hip + 23, 12, glow);
    strut([head + 12, shift, hip + 44], [head, shift, hip + 55], 4, 5, gold);
    strut([head, shift, hip + 55], [-16, shift, hip + 54], 5, 4, gold);
    strut([-16, shift, hip + 54], [-34, shift + beat * 7, hip + 42], 5, 2, paint);
  } else {
    turn(
      head - 6,
      shift,
      hip + 43,
      'z',
      [
        [0, 0],
        [0, 34, trim],
        [3, 34, brass],
        [12, 9, spy ? dark : paint],
        [13, 6, brass],
        [17, 0, gold],
      ],
      10
    );
    for (let i = 0; i < 5; i++) {
      const a = (i + 0.25) * Math.PI * 0.4;
      const rim = offset => [head - 6 + 34 * Math.cos(a + offset), shift + 34 * Math.sin(a + offset), hip + 46];
      parts.push([brass, [head - 6, shift, hip + 59], rim(-0.026), rim(0.026)]);
    }
  }
  if (spy) {
    // A split cape follows the shoulders with a wave passing along the hem.
    for (const s of [-1, 1]) {
      const a = [chest, shift, hip + 28],
        b = [chest, shift + s * 27, hip + 21];
      const c = [-40, s * 26 + beat * 4, hip - 6 + 14 * amount + s * beat * 6];
      const d = [-52, s * 6 + beat * 4, hip - 12 + 16 * amount - s * beat * 6];
      const fold = [-24, s * 17 + beat * 5, hip + 11 + 16 * amount];
      parts.push(
        [side ? 0x523137 : 0x363556, a, b, fold],
        [dark, b, c, fold],
        [dark, a, fold, d],
        [side ? 0x412931 : 0x302e45, fold, c, d]
      );
      strut(c, d, 2, 1, brass);
    }
  } else if (!builder) {
    pod(-15, shift, 11, 23, hip + 5, 22, trim, brass);
    for (const n of [10, 17]) pod(-21, shift, 3, 14, hip + n, 3, glow);
  }
  return { parts, feet };
}
