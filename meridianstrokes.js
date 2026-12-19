'use strict';

// Projectiles travel from the weapon to the ground. Keep the attack footprint
// in world space, including while the fan is opening and the phoenix banks.
function drawMeridianStroke(ctx, f, age, detail) {
  const { kind, origin, radius: r } = f;
  const dao = kind === 'crescent',
    fan = kind === 'tribute';
  const { impact, cap } = strikes.find(spec => spec.kind === kind);
  const motion = settings.motion;
  const t = motion ? Math.min(1, age / impact) : 1;
  const elapsed = age - impact;
  const fade = Math.max(0, elapsed) / (1.25 - impact);
  const q = motion ? flareOut(fade) : 0;
  const dx = f.x - origin.x,
    dy = f.y - origin.y,
    reach = Math.hypot(dx, dy),
    angle = Math.atan2(dy, dx);
  const gold = '#ffca45',
    pale = '#fffad0',
    jade = '#65ffce',
    flame = '#ff591f';
  const tone = dao ? gold : fan ? jade : flame;

  // Curved feathers share a sunlit edge and a darker, notched vane.
  function feather(x, y, ex, ey, w, color, edge) {
    const mx = (x + ex) * 0.5,
      my = (y + ey) * 0.5;
    const s = w / Math.max(1, Math.hypot(ex - x, ey - y));
    const u = (y - ey) * s,
      v = (ex - x) * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(mx + u, my + v, ex, ey);
    ctx.lineTo(mx - u * 0.14, my - v * 0.14);
    ctx.lineTo(mx - u * 0.64, my - v * 0.64);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(mx + u * 0.45, my + v * 0.45, ex, ey);
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.abs(w) * 0.17;
    ctx.stroke();
  }

  function crescent() {
    // The hollow inside of the blade keeps the target visible at contact.
    const size = r * (0.6 + 0.4 * flareOut(t));
    const back = motion ? Math.min(reach * t, 120) : reach;
    const trail = ctx.createLinearGradient(-back - 1, 0, 0, 0);
    trail.addColorStop(0, '#ff762100');
    trail.addColorStop(1, '#ffae278c');
    shape(
      ctx,
      [
        [-back, -size * 0.7],
        [0, -size * 0.45],
        [0, size * 0.45],
        [-back, size * 0.7],
      ],
      trail
    );
    for (let i = 0; i < (detail ? 3 : 1); i++) {
      const x = -i * 17 * (0.45 + t * 0.55),
        h = size * (1 - 0.09 * i);
      ctx.beginPath();
      ctx.moveTo(x - 32, -h);
      ctx.quadraticCurveTo(x + 32, 0, x - 32, h);
      if (!i) {
        ctx.quadraticCurveTo(x - 2, 0, x - 32, -h);
        ctx.fillStyle = gold;
        ctx.fill();
        ctx.strokeStyle = '#ae4205ac';
        ctx.lineWidth = 6;
        ctx.stroke();
      }
      ctx.lineWidth = i ? 1.8 : 3;
      ctx.strokeStyle = i ? '#ffe771a3' : pale;
      ctx.stroke();
    }
    light(ctx, -8, 0, 40, '#ff9817', 0.82);
    for (const s of [-1, 1]) {
      light(ctx, -29, s * size, 15, gold);
      if (!motion || !detail) continue;
      for (let i = 0; i < 7; i++) {
        const p = (age * 2.4 + i * 0.38) % 1;
        const x = -16 - p * back,
          y = s * size * (0.6 + p * 0.4 + 0.17 * Math.cos(i * 6.9));
        line(ctx, x, y, x + 13 * (1 - p), y - s * 4, pale, 2 * (1 - p));
      }
    }
  }

  function tribute() {
    const opening = flareOut(Math.min(1, 2.4 * t));
    const d = reach * t,
      h = r * t * opening;
    const shade = ctx.createLinearGradient(-d - 1, 0, 0, 0);
    shade.addColorStop(0, '#21ffba00');
    shade.addColorStop(1, '#21ffc542');
    shape(
      ctx,
      [
        [-d, 0],
        [0, -h],
        [0, h],
      ],
      shade
    );
    // Each rib points directly away from the hinge, including the two that
    // skim the sides of the actual cone on very short casts.
    for (let i = 0; i < cap; i++) {
      const y = h * ((2 * i) / (cap - 1) - 1);
      const a = Math.atan2(y, d);
      const length = Math.hypot(d, y);
      const size = (i % 2 ? 0.8 : 1) * (0.42 + opening * 0.58);
      ctx.save();
      ctx.translate(0, y);
      ctx.rotate(a);
      line(ctx, -length, 0, 0, 0, '#07584488', 3);
      line(ctx, -length, 0, 0, 0, '#fff9bba1', 1.6);
      if (detail) light(ctx, -11, 0, 27, jade, 0.55 * opening);
      ctx.scale(size, size);
      ctx.rotate(q * (i % 2 ? -1 : 1) * 0.8);
      shape(
        ctx,
        [
          [4, 0],
          [-19, -6],
          [-28, -8],
          [-22, 0],
          [-28, 8],
          [-12, 8],
        ],
        i % 2 ? '#08795f' : '#df7422',
        pale,
        1.6
      );
      shape(
        ctx,
        [
          [4, 0],
          [-12, 8],
          [-22, 0],
        ],
        i % 2 ? jade : gold
      );
      line(ctx, -19, 0, 2, 0, pale, 2);
      ctx.restore();
    }
  }

  function phoenix() {
    const beat = motion ? Math.sin(2 * Math.PI * (1.35 * t - 0.11)) : 0.48;
    const span = 1 + beat * 0.17,
      sweep = beat * 12 - 16 * t * t;
    light(ctx, 0, 0, 65, flame, 0.85);
    for (const s of [-1, 1]) {
      const curl = s * (18 + 8 * beat);
      feather(-5, 0, -83, curl, s * 10, '#fe3827', gold);
      feather(-9, 0, -61, curl * 1.6, s * 9, flame, pale);
      // Shoulder, elbow and wrist drive the long flight feathers. The
      // primaries fold rearward as the bird rolls into the dive.
      const elbow = 19 * span * s,
        wrist = 33 * span * s;
      shape(
        ctx,
        [
          [-14, 0],
          [10, 0],
          [14, elbow],
          [sweep + 9, wrist],
          [-24, wrist],
          [-20, elbow],
        ],
        '#f83b19'
      );
      const count = detail ? 7 : 4;
      for (let i = 0; i < count; i++) {
        const k = i / (count - 1);
        feather(
          7 - k * 18 + sweep * (1 - k),
          wrist * (1 - k * 0.76),
          sweep + 19 - 68 * k + 13 * k * k,
          span * s * (70 - 40 * k - 7 * k * k),
          s * (detail ? 14 : 21),
          i % 2 ? flame : '#ec311d',
          gold
        );
      }
      feather(8, 0, 14, elbow, s * 16, gold, pale);
      feather(14, elbow, sweep + 12, wrist, s * 12, gold, pale);
      feather(22, 0, 5, s * 11, s * 5, '#fd3016', gold);
    }
    feather(10, 0, -96, -4 * beat, 11, flame, pale);
    shape(
      ctx,
      [
        [-26, 0],
        [0, -8],
        [17, -5],
        [23, -7],
        [35, 0],
        [23, 7],
        [17, 5],
        [0, 8],
      ],
      gold,
      pale,
      2
    );
    line(ctx, -14, 0, 21, 0, pale, 4);
    line(ctx, 22, -2, 25, -1, '#952524', 2);
    line(ctx, 22, 2, 25, 1, '#952524', 2);
  }

  ctx.save();
  if (dao || fan) {
    const p = dao ? 0.55 * t + 0.45 * t * t : t;
    ctx.translate(origin.x + dx * p, origin.y + dy * p - (1 - p) * (dao ? 48 : 34));
    ctx.rotate(angle);
    ctx.globalAlpha *= motion ? Math.max(0, 1 - 2 * fade) : 0.82 * (1 - fade);
    if (ctx.globalAlpha > 0) {
      if (dao) crescent();
      else tribute();
    }
  } else {
    // A parabolic climb clears the pilot's wings before the steep descent.
    if (elapsed < 0 || !motion) {
      ctx.globalAlpha *= 1 - fade;
      oval(ctx, f.x, f.y, r, r, '#ff4f1712', '#ffcc63b5', 1.8);
    }
    const z = (1 - t) * (53 + 230 * t);
    ctx.translate(origin.x + dx * t, origin.y + dy * t - z);
    ctx.rotate(angle + Math.cos(angle) * (t - 0.4) * 0.94);
    const scale = motion ? 0.36 + 0.64 * flareOut(t) - q * 0.6 : 0.8;
    ctx.scale(scale, scale);
    ctx.globalAlpha *= motion ? Math.max(0, 1 - 4 * fade) : 0.82;
    if (ctx.globalAlpha > 0) phoenix();
  }
  ctx.restore();

  if (elapsed < 0) return;
  ctx.globalAlpha *= 1 - fade;
  if (!dao && !fan && motion) {
    const edge = r * (0.2 + 0.8 * flareOut(Math.min(1, fade * 2)));
    oval(ctx, f.x, f.y, edge, edge, '#fd40191a', gold, 2.4);
    light(ctx, f.x, f.y, edge + 30, flame, 1 - q);
    const count = detail ? 16 : 8;
    for (let i = 0; i < count; i++) {
      const a = (i * 2 * Math.PI) / count + 0.7 * q;
      const d = edge * (0.77 + 0.23 * Math.sin(i * 4.5));
      const x = f.x + d * Math.cos(a),
        y = f.y + d * Math.sin(a);
      const b = a + 0.85 + fade;
      feather(x, y, x + 28 * Math.cos(b), y + 28 * Math.sin(b), 9 * (1 - fade), i % 2 ? flame : gold, pale);
    }
  }

  for (const hit of f.hits) {
    const x = hit.x,
      y = hit.y - (hit.air ? 48 : 10);
    if (detail) light(ctx, x, y, 29, tone, 0.72);
    if (dao) {
      const d = 10 + 14 * q;
      line(ctx, x - d, y + d, x + d, y - d, gold, 5);
      line(ctx, x - d, y + d, x + d, y - d, pale, 2);
    } else if (fan) {
      oval(ctx, x, y, 9, 9, '#04685c9e', gold, 3);
      ctx.strokeStyle = pale;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 3, y - 3, 6, 6);
    } else {
      line(ctx, x - 10, y, x + 10, y, pale, 3);
      line(ctx, x, y - 14, x, y + 14, gold, 3);
    }
  }
}
