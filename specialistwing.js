'use strict';

const specialistWingTypes = new Set(['medic', 'grenadier', 'crane', 'silencer', 'magpie']);

function fieldSpecialist(type, side, step, action) {
  const { parts, pod, strut, turn } = modelParts();
  const { paint, trim, brass, metal } = hullFinishes[side];
  const medic = type === 'medic',
    dark = 0x192230,
    white = 0xf6ffef,
    mint = 0x60ffce,
    orange = 0xffa31c;
  const shell = medic ? white : 0x485065;
  const running = step >= 0;
  const beat = running ? Math.sin(step * Math.PI * 2) : 0;
  const recoil = Math.max(0, action);
  const hip = running ? 37 + 2 * beat * beat : 39 - 2 * recoil;
  const x = (running ? 6 : 2) - recoil * 2,
    y = beat * 3;
  const chest = hip + 20 + Math.min(0, action);
  const feet = [],
    lamps = [];
  for (const s of [-1, 1]) {
    // Alternate the planted foot. Solve a two-link knee against the swinging ankle.
    const p = (step + (s === 1 ? 0.5 : 0)) % 1;
    const swing = Math.max(0, 2 * p - 1);
    const run = running ? (0.25 - p + swing * swing * (3 - 2 * swing)) * infantryGait.stride : s * 7;
    const lift = 14 * Math.sin(Math.PI * swing) ** 2;
    const ankle = [run, s * (running ? 10 : 13), lift + 7];
    const drop = hip - ankle[2];
    const bend = Math.sqrt(Math.max(0, (19 * 19) / (run * run + drop * drop) - 0.25));
    const knee = [run / 2 + drop * bend, s * 12, hip - drop / 2 + run * bend];
    feet.push([run + 3, ankle[1], lift]);
    pod(run + 3, ankle[1], 21, 13, lift, 8, dark, trim);
    pod(run + 9, ankle[1], 11, 14, lift + 3, 6, shell, metal);
    strut([0, s * 10 + y, hip], knee, 6, 5, dark);
    strut(knee, ankle, 6.5, 4, paint, shell);
    pod(knee[0] + 2, knee[1], 12, 15, knee[2] - 6, 10, trim, paint);

    // Right hand stays on the trigger while the other arm swings from the shoulder.
    const reach = running ? -Math.cos(p * Math.PI * 2) : -0.46 + 0.12 * action;
    const shoulder = [x, y + 21 * s, chest];
    const carry = s === -1;
    const elbow = carry ? [x + 12 * reach, y - 28, chest - 15] : [x + 2, y + 28, chest - 17];
    const hand = carry
      ? [x + 4 + 19 * reach, y - 30, chest - 26 + 6 * reach ** 2]
      : [x + 16 - recoil * 3, y + 25, chest - (medic ? 11 - 6 * recoil : 5)];
    strut(shoulder, elbow, 6, 5, dark);
    strut(elbow, hand, 7, 5, shell, paint);
    pod(x, shoulder[1], 21, 18, chest - 6, 13, trim, paint, 0.63);
    pod(x + 2, shoulder[1], 7, 15, chest + 6, 3, brass);
    pod(hand[0], hand[1], 11, 11, hand[2] - 4, 9, dark, metal);
    const [a, b, c] = hand;
    if (medic && carry) {
      pod(a, b, 27, 14, c - 16, 16, 0x14826b, white);
      pod(a, b - 7, 14, 2, c - 10, 4, mint);
      pod(a, b - 7, 4, 3, c - 14, 12, mint);
    } else if (medic) {
      pod(a + 4, b, 25, 12, c + 3, 10, trim, white);
      pod(a + 19, b, 8, 8, c + 4, 7, mint);
      lamps.push([a + 22, b, c + 7, 9 + 9 * recoil]);
    }
  }
  pod(0, y, 23, 32, hip - 6, 10, dark, metal);
  pod(x, y, 29, 35, hip + 2, chest - hip + 4, paint, shell, 1.12);
  pod(x + 15, y, 6, 16, chest - 13, 13, trim, brass);
  for (const s of [-1, 1]) {
    pod(x + 17, y + 11 * s, 5, 5, chest - 14, 10, shell, brass);
    pod(x + 12, y + 13 * s, 10, 9, hip - 4, 9, dark, metal);
  }
  const face = x + 6;
  pod(face, y, 28, 30, chest + 6, 17, dark, trim);
  pod(face + 14, y, 6, 24, chest + 11, 8, medic ? mint : orange);
  pod(face + 14, y, 7, 12, chest + 4, 7, shell, metal);
  pod(face + 18, y, 3, 12, chest + 13, 3, medic ? 0xccfff8 : 0xffe3a4);
  if (medic) {
    // Pearl rescue hood, beacon and green pack. Paint remains visible on the shoulders.
    pod(x - 18, y, 19, 36, chest - 17, 33, trim, white);
    pod(x - 28, y, 3, 28, chest - 14, 26, 0x196c62);
    pod(x - 30, y, 2, 20, chest - 4, 6, mint);
    pod(x - 30, y, 2, 6, chest - 11, 20, mint);
    turn(face, y, chest + 17, 'z', [
      [0, 16],
      [3, 21, paint],
      [6, 21, white],
      [14, 16, white],
      [16, 0, white],
    ]);
    pod(face, y, 22, 8, chest + 32, 2, 0x0d997d);
    pod(face, y, 8, 22, chest + 32, 3, 0x0d997d);
    strut([x - 17, y - 11, chest + 13], [x - 17, y - 11, chest + 32], 2.8, 2.6, dark);
    pod(x - 17, y - 11, 10, 10, chest + 28, 4, metal);
    pod(x - 17, y - 11, 8, 8, chest + 31, 7, mint);
    lamps.push([x - 17, y - 11, chest + 36, 12]);
  } else {
    pod(face, y, 35, 34, chest + 19, 10, trim, paint, 0.76);
    pod(face + 1, y, 25, 6, chest + 28, 3, brass, orange);
    pod(face - 3, y - 15, 12, 6, chest + 8, 13, dark, metal);
    for (const offset of [-4, 1, 6]) pod(face + offset, y - 9, 2, 6, chest + 28, 2, trim);
    pod(x - 16, y, 15, 39, chest - 15, 31, dark, brass);
    // A rack of incendiary shells and a wide-mouthed launcher on a recoil slide.
    for (const offset of [-16, 0, 16]) {
      turn(
        x - 26,
        y + offset,
        chest - 15,
        'z',
        [
          [0, 0],
          [0, 7, dark],
          [6, 7, metal],
          [15, 7, orange],
          [18, 7, dark],
          [27, 7, orange],
          [29, 8, dark],
          [33, 6, orange],
          [36, 0, brass],
        ],
        8
      );
    }
    const gun = x + 6 - 8 * recoil,
      rail = y + 28,
      z = chest + 13;
    pod(x + 13, rail, 8, 9, chest - 7, 15, dark, brass);
    turn(gun, rail, z, 'x', [
      [-30, 0],
      [-30, 8, dark],
      [-27, 11, brass],
      [-22, 11, trim],
      [-17, 13, orange],
      [-14, 13, dark],
      [6, 13, paint],
      [10, 12, brass],
      [13, 10, dark],
      [26, 10, metal],
      [27, 12, orange],
      [34, 12, orange],
      [35, 9, brass],
      [31, 7, dark],
      [30, 0, 0x181620],
    ]);
    pod(gun - 5, rail, 17, 6, z + 12, 3, brass, orange);
    lamps.push([gun + 35, rail, z, 20 * recoil]);
  }
  return { parts, feet, lamps };
}

function wingSpecialist(type, side, fold, action) {
  const { parts, deck, pod, strut, turn } = modelParts();
  const { paint, trim, brass, metal, skin, glass } = hullFinishes[side];
  const dark = 0x141e30,
    jade = 0x65ffe1,
    violet = 0xc699ff;
  const lamps = [];
  if (type === 'crane') {
    // A folding fan of porcelain feathers around the scanner's bronze pivot.
    for (let n = -4; n <= 4; n++) {
      const a = n * (0.31 - fold * 0.085),
        c = Math.cos(a),
        s = Math.sin(a);
      const radius = 51 + 2 * (n % 2 === 0) + Math.abs(n);
      const fan = (r, w) => [6 - r * c - w * s, r * s - w * c];
      const tip = 7 + 4 * fold;
      deck(
        1,
        tip,
        trim,
        [fan(11, -1), fan(radius - 7, -8), fan(radius, 0), fan(radius - 7, 8), fan(11, 1)],
        n % 2 ? skin : paint
      );
      strut([...fan(10, 0), tip], [...fan(radius - 2, 0), tip], 1.8, 0.8, brass);
      strut([...fan(radius - 15, -5), tip + 1], [...fan(radius - 15, 5), tip + 1], 1.5, 1.5, n % 2 ? glass : jade);
    }
    for (const s of [-1, 1]) {
      strut([6, 10 * s, 0], [-6, 35 * s, -5], 4, 6, brass, trim);
      pod(-5, 34 * s, 32, 12, -9, 12, trim, skin);
      lamps.push([-17, 34 * s, -8, 12]);
    }
    deck(
      -8,
      10,
      trim,
      [
        [-36, 0],
        [-10, -12],
        [15, -11],
        [31, 0],
        [15, 11],
        [-10, 12],
      ],
      skin
    );
    strut([6, 0, 7], [26, 0, 16], 8, 6, paint, skin);
    pod(30, 0, 25, 17, 9, 14, glass, skin);
    strut([38, 0, 14], [55, 0, 8], 5, 1, trim, brass);
    pod(30, 0, 15, 7, 22, 3, paint, brass);
    for (const s of [-1, 1]) pod(34, s * 8, 8, 4, 16, 4, jade);
    turn(
      -7,
      0,
      11,
      'z',
      [
        [0, 15],
        [5, 14, paint],
        [7, 13, brass],
        [8, 11, trim],
        [12, 8, glass],
        [14, 0, jade],
      ],
      16
    );
    lamps.push([-7, 0, 24, 13]);
  } else if (type === 'silencer') {
    // Two half-moons rotate up to charge the suspended EMP core.
    const rise = fold * 7 + action * 4;
    for (const s of [-1, 1]) {
      const arc = (i, r, z) => {
        const a = i * 0.5;
        return [r * Math.sin(a), s * r * Math.cos(a), z + Math.abs(i) * rise * 0.5];
      };
      for (let i = -2; i < 2; i++) {
        strut(arc(i, 36, 0), arc(i + 1, 36, 0), 10, 10, dark, paint);
        strut(arc(i, 27, 10), arc(i + 1, 27, 10), 2, 2, trim, violet);
        strut(arc(i, 44, 10), arc(i + 1, 44, 10), 2, 2, brass);
      }
      for (const i of [-2, 2]) {
        strut(arc(i, 36, 0), [i * 25, s * 8, rise + 6], 10, 1, trim, paint);
        strut(arc(i, 36, 11), [i * 23, s * 10, rise + 9], 3, 1, dark, brass);
        strut(arc(i, 26, 10), arc(i, 46, 10), 2, 2, dark);
        lamps.push([i * 20, s * 15, rise + 10, 7 + action * 9]);
      }
      pod(-2, s * 36, 26, 25, -12, 26, dark, skin);
      pod(-2, s * 36, 20, 17, 12, 6, paint, brass);
      pod(-2, s * 36, 13, 10, 17, 4, dark, violet);
      strut([-13, s * 31, 0], [-8, 0, -3], 5, 6, metal, dark);
    }
    pod(-15, 0, 21, 17, -10, 15, trim, paint);
    turn(
      0,
      0,
      0,
      'z',
      [
        [-14, 0],
        [-9, 13, dark],
        [-1, 18, paint],
        [2, 18, brass],
        [6, 16, dark],
        [8, 12, 0x643ea3],
        [14, 9, violet],
        [17, 0, 0xffefff],
      ],
      16
    );
    lamps.push([0, 0, 16, 18 + action * 12]);
  } else {
    // Plated tug, counterweighted tail feathers, ducted lift fans and powered pincers.
    for (const s of [-1, 1]) {
      strut([-6, s * 6, 1], [-49, s * 17, 12], 8, 5, trim, metal);
      strut([-15, s * 10, 10], [-41, s * 15, 17], 3, 3, brass);
      strut([1, s * 9, -4], [-5, s * 35, 1], 7, 7, dark, paint);
      turn(
        -6,
        s * 36,
        0,
        'z',
        [
          [-10, 0],
          [-10, 10, dark],
          [-3, 17, trim],
          [7, 17, paint],
          [10, 14, brass],
          [10, 12, brass],
          [5, 11, dark],
          [4, 0, glass],
        ],
        16
      );
      for (let j = 0; j < 6; j++) {
        const a = (j * Math.PI) / 3 + fold * s;
        strut([-6, s * 36, 6], [-6 + 10 * Math.cos(a), s * 36 + 10 * Math.sin(a), 6], 1, 2, metal, jade);
      }
      pod(-6, s * 36, 8, 8, 6, 4, trim, brass);
      lamps.push([-6, s * 36, 9, 11]);
      const spread = 27 - 7 * fold - 6 * action;
      strut([6, s * 11, -5], [23, s * spread, -3], 5, 5, metal, brass);
      pod(23, s * spread, 12, 12, -8, 12, dark, paint);
      strut([23, s * spread, -3], [43, s * (spread - 2), -9], 5, 4, trim, brass);
      strut([43, s * (spread - 2), -9], [49, s * (spread - 12), -14], 4, 1, brass, metal);
      turn(
        18 - 4 * action,
        s * 12,
        7,
        'x',
        [
          [-8, 0],
          [-8, 5, dark],
          [3, 5, brass],
          [6, 4, dark],
          [13, 4, metal],
          [14, 0, dark],
        ],
        8
      );
    }
    pod(-3, 0, 51, 35, -12, 23, skin, paint);
    pod(-13, 0, 24, 26, 9, 8, trim, metal);
    for (const i of [-1, 0, 1]) pod(-13 + i * 6, 0, 4, 18, 16, 3, dark);
    pod(9, 0, 21, 24, 7, 11, dark, brass);
    for (const s of [-1, 1]) strut([3, s * 9, 18], [14, s * 2, 18], 2, 2, trim, paint);
    pod(20, 0, 8, 17, 9, 6, glass, jade);
    strut([19, 0, 6], [33, 0, 3], 7, 1, dark, brass);
  }
  return { parts, feet: [], lamps };
}

const specialistFrames = new Map();
const specialistPoses = new WeakMap();
function specialistFrame(type, side, paint, turn, pose, action, size, state) {
  const key = [type, side, paint, turn, pose, action, size].join('/');
  const cached = specialistFrames.get(key);
  if (cached) {
    if (state) state.skipped = 0;
    specialistFrames.delete(key);
    specialistFrames.set(key, cached);
    return cached;
  }
  // Share the walker's pose budget for large formations changing direction together.
  if (state?.frame && poseBudget <= 0 && state.skipped < 2) {
    state.skipped++;
    return state.frame;
  }
  const start = performance.now();
  const air = type !== 'medic' && type !== 'grenadier';
  const meshKey = [type, side, pose, action].join('/');
  let mesh = gaitMeshes.get(meshKey);
  if (!mesh) {
    mesh = air ? wingSpecialist(type, side, pose, action) : fieldSpecialist(type, side, pose, action);
    if (gaitMeshes.size >= 48) gaitMeshes.delete(gaitMeshes.keys().next().value);
    gaitMeshes.set(meshKey, mesh);
  }
  const yaw = (turn * Math.PI) / 16,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  const base = air ? 72 : 106,
    depth = air ? 0.7 : 0.56,
    up = air ? 0.714 : 0.828,
    k = size / 144;
  function project([x, y, z], p) {
    const along = x * s + y * c;
    p[0] = (72 + x * c - y * s) * k;
    p[1] = (base + along * depth - z * up) * k;
    p[2] = (along * up + z * depth) * k;
  }
  const { tile, x0, y0 } = renderModel(mesh.parts, project, size, side, paint, true);
  const frame = {
    tile,
    x: x0 / k - 72,
    y: y0 / k - base,
    w: tile.width / k,
    h: tile.height / k,
    feet: mesh.feet.map(([x, y, z]) => [x * c - y * s, (x * s + y * c) * depth, z]),
    lamps: mesh.lamps.map(([x, y, z, r]) => [x * c - y * s, (x * s + y * c) * depth - z * up, r]),
  };
  if (specialistFrames.size >= 240) specialistFrames.delete(specialistFrames.keys().next().value);
  specialistFrames.set(key, frame);
  if (state) {
    state.skipped = 0;
    poseBudget -= performance.now() - start;
  }
  return frame;
}

function specialistWingPortrait(type, side) {
  const foot = type === 'medic' || type === 'grenadier';
  return specialistFrame(type, side, null, foot ? 11 : 5, foot ? -1 : 0, 0, 360).tile;
}

function drawSpecialistWing(ctx, u, t, g, scale, bob) {
  const air = u.domain === 'air',
    depth = air ? 0.7 : 0.56,
    low = settings.quality === 'low';
  const active = u.disabled <= g.time;
  const moving = u.moving && active,
    motion = settings.motion && active;
  const aim = !moving && g.get(u.target);
  const heading = u.heading ?? (u.facing === 1 ? 0.67 : Math.PI - 0.67);
  let f = specialistPoses.get(u);
  const yaw = aim
    ? Math.atan2(aim.y - u.y, depth * (aim.x - u.x))
    : !moving && f
      ? f.yaw
      : Math.atan2(Math.sin(heading), depth * Math.cos(heading));
  if (!f || t - f.clock > 0.5 || t < f.clock || !near(u, f, 45)) {
    f = { x: u.x, y: u.y, yaw, phase: (u.id * 0.618) % 1, clock: t, fireAt: u.fireAt, fired: -1 };
    specialistPoses.set(u, f);
  }
  const dt = t - f.clock;
  f.yaw = motion ? followHeading(f.yaw, yaw, dt * (air ? 7 : 13)) : yaw;
  if (motion && moving && !air) {
    const travel = Math.hypot(u.x - f.x, (u.y - f.y) / depth);
    f.phase = (f.phase + (100 * travel) / (infantryGait.stride * u.width)) % 1;
  }
  if (u.fireAt !== f.fireAt && u.fireAt > g.time) f.fired = g.time;
  f.fireAt = u.fireAt;
  f.x = u.x;
  f.y = u.y;
  f.clock = t;
  const sectors = air && !low ? 32 : 16;
  const turn = (((Math.round((f.yaw * sectors) / (Math.PI * 2)) % sectors) + sectors) % sectors) * (32 / sectors);
  const frames = low ? 8 : infantryGait.frames;
  const stride = motion && moving ? (Math.round(f.phase * frames) % frames) / frames : -1;
  const pose = air ? hingePose(f, moving, dt) / 4 : stride;
  const since = g.time - f.fired;
  const idle = motion && !air && !moving && Math.sin(t * 3 + u.id) < 0;
  const action = motion && since < 0.32 ? (since < 0.14 ? 1 : 0.5) : idle ? -1 : 0;
  const size = low ? (air ? 104 : 72) : air ? 180 : infantryGait.pixels;
  const frame = specialistFrame(u.type, u.side, g.options.colors?.[u.team], turn, pose, action, size, f);
  f.frame = frame;
  ctx.translate(u.x, u.y + bob - (air ? heightOf(u, t) + 10 : 0));
  ctx.scale(u.width / 100, u.width / 100);
  for (const [x, y, z] of frame.feet) contact(ctx, x, y, 16, 9, 0.9 / (1 + z * 0.2));
  if ((types[u.type].stealth || u.veiled > g.time) && u.reveal <= g.time)
    ctx.globalAlpha = g.allied(seat, u.team) ? 0.61 : 0.84;
  const sprite = scaled(frame.tile, (frame.w * scale * u.width) / 100);
  ctx.drawImage(sprite, frame.x, frame.y, frame.w, frame.h);
  if (active) {
    const color = u.type === 'silencer' ? '#cc92ff' : u.type === 'grenadier' ? '#ffad33' : '#4dffcc';
    const pulse = motion ? Math.sin(t * 5 + u.id) : 0;
    const beat = (t * 0.9 + u.id * 0.23) % 1;
    for (const [i, [x, y, r]] of frame.lamps.entries()) {
      const beacon = motion && u.type === 'medic' && i === 1;
      const brightness = beacon ? (beat < 0.08 || (beat > 0.19 && beat < 0.27) ? 1 : 0.3) : 0.73 + 0.23 * pulse;
      light(ctx, x, y, r, color, brightness);
    }
    if (u.type === 'crane' && motion) {
      const [x, y] = frame.lamps.at(-1);
      const sweep = t * 3 + u.id;
      line(ctx, x, y, x + 12 * Math.cos(sweep), y + 8 * Math.sin(sweep), '#e1fff9', 2);
    } else if (u.type === 'magpie' && motion && scale * u.width > 32) {
      // Counter-rotate the fan highlights within the projected nacelles.
      for (const [i, [x, y]] of frame.lamps.entries()) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, 0.7);
        ctx.rotate((i ? 1 : -1) * t * 14 + u.id);
        for (let n = 0; n < 3; n++) {
          ctx.rotate((Math.PI * 2) / 3);
          line(ctx, 4, 0, 10, 2, '#cefbf8b3', 2.4);
        }
        ctx.restore();
      }
    }
  }
  if (g.time - u.hitAt < 0.115) {
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = 0.24;
    ctx.drawImage(sprite, frame.x, frame.y, frame.w, frame.h);
  }
}
