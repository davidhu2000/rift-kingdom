'use strict';

function drawShanheStroke(ctx, f, age, detail) {
  const { origin, hits, kind } = f;
  const gold = '#ffbd4b',
    blue = '#45ddff',
    white = '#ffffef';
  const motion = settings.motion;
  const height = p => p.y - (p.air ? 48 : 9);
  const alpha = ctx.globalAlpha;

  function cog(x, y, r, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    oval(ctx, 0, 0, r, r, '#5425145a', '#6d3918', 5);
    oval(ctx, 0, 0, r, r, null, gold, 3);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      line(ctx, r, 0, r + 4, 0, i % 2 ? '#ce813e' : '#ffe69a', 4);
    }
    light(ctx, 0, 0, r * 2.6, blue);
    oval(ctx, 0, 0, r * 0.38, r * 0.38, white);
    ctx.restore();
  }

  if (kind === 'tesla') {
    if (!hits.length || age > 0.76) return;
    const t = motion ? age : 0.2;
    ctx.globalAlpha = alpha * Math.min(1, (0.76 - age) * 2.7);
    let x = origin.x,
      y = origin.y - 35;
    cog(x, y, 7 + 4 * Math.min(1, t / 0.12), t * 7);
    for (let i = 0; i < hits.length; i++) {
      // The last link closes at the damage tick, regardless of chain length.
      const q = Math.min(1, ((t - 0.065) / 0.135) * hits.length - i);
      if (q <= 0) break;
      const dx = hits[i].x - x,
        dy = height(hits[i]) - y;
      const d = Math.hypot(dx, dy);
      const n = Math.max(3, Math.ceil(d / (detail ? 11 : 22)));
      const steps = Math.ceil(n * q);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.atan2(dy, dx));
      // Wind a copper filament around a jagged plasma core.
      for (let wire = detail ? 1 : 0; wire >= 0; wire--) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        for (let j = 1; j <= steps; j++) {
          const u = Math.min(j / n, q);
          const a = u * d;
          const offset = wire
            ? Math.sin(a * 0.12 - t * 31)
            : Math.sin(j * 23 + Math.floor(t * 21) + i) * Math.sin(j * 4 + 2);
          ctx.lineTo(a, j === steps ? 0 : 9 * Math.sin(Math.PI * u) * offset);
        }
        ctx.lineWidth = wire ? 2.7 : 8;
        ctx.strokeStyle = wire ? gold : '#0078c3ce';
        ctx.stroke();
        if (!wire) {
          ctx.lineWidth = 4;
          ctx.strokeStyle = blue;
          ctx.stroke();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = white;
          ctx.stroke();
        }
      }
      ctx.restore();
      x += q * dx;
      y += q * dy;
      if (q === 1) cog(x, y, 8 + 3 * flareOut(Math.min(1, (t - 0.11) * 3.5)), -t * 6);
      else light(ctx, x, y, 19, white);
    }
    return;
  }

  if (kind === 'blossom') {
    const t = motion ? Math.min(1, age / 0.48) : 1;
    const r = f.radius;
    ctx.globalAlpha = alpha * Math.min(1, (1.25 - age) * 2.5);
    oval(ctx, f.x, f.y, r, r, '#36cbff0c', '#a1faff88', 1.5);
    if (t < 1) {
      const dx = f.x - origin.x,
        dy = f.y - origin.y + 62;
      const y = u => origin.y - 62 + dy * u - 155 * u * (1 - u);
      const x = u => origin.x + dx * u;
      const tails = detail ? 8 : 3;
      for (let i = tails; i > 0; i--) {
        const a = Math.max(0, t - i * 0.035),
          b = Math.max(0, t - (i - 1) * 0.035);
        line(ctx, x(a), y(a), x(b), y(b), '#52e7ff9a', 13 * (1 - i / (tails + 1)));
        line(ctx, x(a), y(a), x(b), y(b), white, 2);
      }
      light(ctx, x(t), y(t), 36, blue);
      oval(ctx, x(t), y(t), 8, 8, white, '#6dffff', 3);
      return;
    }
    ctx.translate(f.x, f.y);
    const open = motion ? flareOut(Math.min(1, (age - 0.48) * 4)) : 1;
    const drift = motion ? (age - 0.48) / 0.77 : 0;
    const petals = detail ? 12 : 6;
    for (let i = 0; i < petals; i++) {
      ctx.rotate((2 * Math.PI) / petals);
      const inner = detail && i % 2;
      const root = r * (0.04 + 0.38 * drift);
      const tip = r * (0.2 + 0.8 * open) * (inner ? 0.68 : 1);
      const w = (tip - root) * 0.16;
      const mid = root + (tip - root) * 0.39;
      const base = [root, 0],
        point = [tip, 0];
      shape(ctx, [base, [mid, -w], point, [mid, w]], inner ? '#1089c3ba' : '#40dff49c', '#cefffc', 1.6);
      shape(ctx, [base, [mid, -w], point, [mid, 0]], '#ecffffbc');
      if (detail && !inner) line(ctx, mid, 0, tip, 0, '#c8fbff', 2);
    }
    light(ctx, 0, 0, 53, blue, 1 - drift);
    return;
  }

  if (kind === 'broadside' && hits.length && age < 0.8) {
    const bearing = Math.atan2(f.y - origin.y, f.x - origin.x);
    // Alternate ports. A small fan keeps the paired shots distinct even
    // when all six are converging on a single target.
    const shots = motion ? 6 : Math.max(2, hits.length);
    for (let i = 0; i < shots; i++) {
      const side = i % 2 ? 1 : -1;
      const target = hits[i % hits.length];
      const x = origin.x + 17 * Math.cos(bearing) - side * 12 * Math.sin(bearing);
      const y = origin.y - 40 + 12 * Math.sin(bearing) + side * 9 * Math.cos(bearing);
      const dx = target.x - x,
        dy = height(target) - y;
      const tint = side === 1 ? blue : gold;
      const t = motion ? (age - i * 0.045) / 0.175 : 1;
      if (t < 0 || t > 3.2) continue;
      const head = Math.min(1, t),
        tail = motion ? Math.max(0, Math.min(1, t - 0.45)) : 0;
      ctx.globalAlpha = alpha * (motion ? Math.min(1, (3.2 - t) * 0.7) : Math.min(0.7, (0.8 - age) * 2));
      if (tail < 1) {
        line(ctx, x + dx * tail, y + dy * tail, x + dx * head, y + dy * head, tint, 5);
        line(ctx, x + dx * tail, y + dy * tail, x + dx * head, y + dy * head, white, 1.8);
        if (detail && t < 1) light(ctx, x + dx * head, y + dy * head, 18, tint);
      }
      if (t < 1) light(ctx, x, y, 24, tint, 1 - t);
      else {
        // Multiple hits on one hull share a single flash.
        const next = i + hits.length;
        if (next < shots && (!motion || age >= next * 0.045 + 0.175)) continue;
        const z = height(target);
        const r = motion ? 5 + 8 * (t - 1) : 11;
        light(ctx, target.x, z, 24, tint);
        line(ctx, target.x - r, z, target.x + r, z, white, 2);
        line(ctx, target.x, z - r * 0.7, target.x, z + r * 0.7, tint, 3);
      }
    }
  }
}
