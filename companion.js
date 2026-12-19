'use strict';

// Lu Yan's phoenix follows a small ellipse off her shoulder. The sortie and
// its wake are sampled from game time, so scrubbing or pausing needs no state.
function drawPhoenix(ctx, u, clock) {
  const { motion, quality } = settings;
  const detail = quality !== 'low';
  const shot = u.lastTalent;
  const age = shot ? clock - shot.at : Infinity;
  const time = motion ? Math.max(0, clock) : 0;
  const beat = time * 14.8;
  const ink = '#501626',
    ruby = '#d12820',
    orange = '#ff761a',
    gold = '#ffd040',
    cream = '#fff3ac';
  const cyan = '#69ffff';
  const ease = t => {
    const f = clamp(t, 0, 1);
    return f * f * (3 - 2 * f);
  };
  function flight(dt) {
    const t = time - dt;
    const orbit = t * 1.73;
    const x = u.x + 58 + Math.cos(orbit) * 6;
    const y = u.y - 48 + Math.sin(orbit) * 8 + Math.sin(t * 14.8 - 0.5) * 1.25;
    const a = age - dt;
    if (!motion || a < 0 || a >= 1.08) return [x, y, 0];
    const dive = ease(a / 0.51) * ease((1.08 - a) / 0.57);
    const dx = shot.x - x,
      dy = shot.y - 12 - y;
    const bank = Math.sin((a * Math.PI * 2) / 1.08) * Math.sin((a * Math.PI) / 1.08);
    return [
      x + dx * dive * 0.66 - dy * bank * 0.21,
      y + dy * dive * 0.66 + dx * bank * 0.12 - 22 * Math.sin((a * Math.PI) / 1.08) ** 2,
      dive,
    ];
  }

  const [x, y, dive] = flight(0);
  const orbit = time * 1.73;
  let yaw = 1.03 + 0.19 * Math.sin(orbit),
    roll = Math.cos(orbit) * 0.12;
  if (dive) {
    // Track the target on approach, then bank away and face the return leg.
    const aim = Math.atan2(shot.y - y - 12, (shot.x - x) * 0.56);
    const turn = ease((age - 0.44) / 0.29);
    const weight = ease(age / 0.15) * ease((1.08 - age) / 0.27);
    const forward = aim + Math.PI * turn;
    yaw = Math.atan2(
      Math.sin(yaw) * (1 - weight) + Math.sin(forward) * weight,
      Math.cos(yaw) * (1 - weight) + Math.cos(forward) * weight,
    );
    roll -= Math.sin(turn * Math.PI) * 0.95;
  }
  const pitch = 0.08 + 0.06 * Math.sin(beat) + dive * (ease((age - 0.48) / 0.3) * 0.81 - 0.47);
  const c = Math.cos(yaw),
    s = Math.sin(yaw),
    cr = Math.cos(roll),
    sr = Math.sin(roll);
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  // Same axonometric camera as the human rig. Local X points beakward.
  function project(fwd, span, height) {
    const wing = span * cr - height * sr,
      up = span * sr + height * cr;
    const run = fwd * cp - up * sp,
      rise = fwd * sp + up * cp;
    return [run * c - wing * s, (run * s + wing * c) * 0.56 - rise * 0.828];
  }

  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  if (motion && detail && age >= 0 && age < 1.08) {
    let px = x,
      py = y;
    for (let i = 1; i <= 7; i++) {
      const [tx, ty] = flight(i * 0.024);
      line(ctx, px, py, tx, ty, '#ff6b1966', (8 - i) * 0.85);
      line(ctx, px, py, tx, ty, '#ffed9da8', (8 - i) * 0.27);
      px = tx;
      py = ty;
    }
  }
  // The shot leaves halfway into the dive and lands at the simulation's hit time.
  if (age >= 0.27 && age < 0.7) {
    const q = clamp((age - 0.27) / 0.28, 0, 1);
    const tx = shot.x,
      ty = shot.y - 12;
    const bx = x + (tx - x) * q,
      by = y + (ty - y) * q;
    if (q < 1) {
      line(ctx, x, y, bx, by, '#ff6f19a6', 4.7);
      line(ctx, x, y, bx, by, cream, 1.6);
    }
    const flash = 1 - ease((age - 0.55) / 0.15);
    light(ctx, bx, by, (q === 1 ? 26 : 12) * flash, '#ff9a29', 0.9);
    oval(ctx, bx, by, 3 * flash, 3 * flash, '#fff9cd');
  }

  ctx.translate(x, y);
  ctx.scale(1.05, 1.05);
  if (detail) light(ctx, 0, 0, 23, '#ff6d19', 0.49 + 0.2 * dive);
  // Three streaming tail plumes, a long central train between shorter vanes.
  for (const side of [-1, 1, 0]) {
    const length = side ? 18 : 25;
    const flick = Math.sin(time * 6 + side) * 1.8;
    const root = project(-3, side, 0);
    const mid = project(-length * 0.65, side * 4 + flick, -1.9);
    const tip = project(-length, side * 6 - flick, 1 + flick);
    const edge = project(-length * 0.67, side * 4 + flick - 2.6, 0.9);
    shape(ctx, [root, mid, tip, edge], side ? ruby : gold, ink, 0.72);
    line(ctx, ...mid, ...tip, side ? orange : cream, 1.2);
    if (detail && !side) {
      oval(ctx, ...mid, 1.05, 1.05, cyan, ink, 0.6);
      if (motion) {
        light(ctx, ...tip, 7, '#ff880d', 0.86);
        for (let i = 0; i < 4; i++) {
          const q = (time * 2.2 + i / 4) % 1;
          const mote = project(-length - q * 13, Math.sin(beat * 0.36 + i) * q * 5, 1 + flick + q * 6);
          oval(ctx, ...mote, 1.1 - q, 1.1 - q, i === 2 ? cyan : cream);
        }
      }
    }
  }

  function wing(sign) {
    // A short upper wing drives the stroke. The wrist trails the shoulder
    // and flexes further on the recovery, fanning the long outer primaries.
    const lift = 0.26 + 0.57 * Math.sin(beat);
    const flex = 0.04 + 0.73 * Math.sin(beat - 0.74);
    const elbow = 2.5 + 6.2 * Math.cos(lift),
      high = 1 + 6.2 * Math.sin(lift);
    const joint = project(3, sign * elbow, high);
    const root = project(2.5, sign * 1.5, 1);
    const back = project(-5, sign * 2.6, -0.2);
    const ray = (along, reach, extra) =>
      project(
        along - dive * reach * 0.38,
        sign * (elbow + reach * Math.cos(flex)),
        high + reach * Math.sin(flex) + extra,
      );
    const count = detail ? 5 : 3;
    for (let i = count - 1; i >= 0; i--) {
      const q = i / (count - 1);
      const start = ray(3 - q * 6, -q * 4, -q * 1.5);
      const tip = ray(2 - 14.5 * q, 13 - q * 11, 0.8 - q * 3.2);
      const ridge = ray(3 - 10 * q, 8 - q * 9, 1.2 - q * 2.3);
      const edge = ray(-2 - 10 * q, 6 - q * 10, -0.9 - q * 2);
      shape(ctx, [start, ridge, tip, edge], i % 2 ? ruby : orange, ink, 0.85);
      shape(ctx, [start, ridge, tip], i % 2 ? orange : gold);
      if (detail) line(ctx, ...ridge, ...tip, i === 1 ? cyan : cream, 0.82);
    }
    const wrist = ray(2, 5, 0.45);
    const notch = ray(-4, 1.5, -1.5);
    shape(ctx, [root, joint, wrist, notch, back], ruby, ink, 0.8);
    shape(ctx, [root, joint, wrist, notch], gold);
    line(ctx, ...root, ...joint, cream, 1.1);
    if (detail) oval(ctx, ...joint, 0.95, 0.95, cyan, ink, 0.55);
  }

  const nearSide = c * cr * 0.828 + sr * 0.56 > 0 ? 1 : -1;
  wing(-nearSide);
  const rump = project(-7, 0, -0.3),
    chest = project(5, 0, -0.5);
  const spine = project(0, 0, 3.9),
    belly = project(1, 0, -4);
  const flank = project(0, nearSide * 3.6, 0);
  shape(ctx, [rump, spine, chest, belly], ruby, ink, 1);
  shape(ctx, [rump, flank, chest, spine], orange);
  shape(ctx, [flank, chest, spine], gold);
  wing(nearSide);
  const head = project(7, 0, 3);
  shape(ctx, [project(1, 0, 1), project(2, 0, -3), project(8, 0, -1), head], gold, ink, 0.86);
  shape(ctx, [head, project(-1, 0, 8.1), project(1.5, 0, 3.5)], orange, ink, 0.65);
  oval(ctx, ...head, 3.5, 3.15, gold, ink, 0.8);
  shape(ctx, [project(8, 1.6, 1), project(14.1, 0, -0.5), project(10, 0, 2.9), project(8, -1.6, 1)], orange, ink, 0.69);
  const eye = project(7.7, nearSide * 2.2, 3.7);
  oval(ctx, ...eye, 1.08, 1, cyan, '#16304b', 0.87);
  ctx.restore();
}
