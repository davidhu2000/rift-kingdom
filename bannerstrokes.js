'use strict';

// Nine Banners special attacks. All travel, recoil and afterimages are
// functions of field age so seeking a replay restores the same frame.
const drawBannerStroke = (() => {
  const amber = '#ff912c',
    gold = '#ffe294',
    jade = '#49ffd6',
    white = '#fffce5',
    red = '#ff391c';
  const sides = [-1, 1];
  const paths = new Map();
  function plate(ctx, d, fill, edge) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    const path = paths.get(d);
    ctx.fillStyle = fill;
    ctx.fill(path);
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.4;
      ctx.stroke(path);
    }
  }

  function hammer(ctx, f, age, detail) {
    const t = age - 0.35,
      moving = settings.motion;
    const { x, y, origin, radius: r } = f;
    // The rim marks the full damage area before the teeth reach it.
    oval(ctx, x, y, r, r, '#ff831411', '#ffaf51af', 1.7);
    if (t >= 0) {
      const q = moving ? flareOut(Math.min(1, t / 0.48)) : 1;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(q * 0.37);
      const radius = r * (0.21 + 0.79 * q);
      const teeth = [];
      for (let i = 0; i < 48; i++) {
        const a = (i * Math.PI) / 24;
        const d = radius * (i % 4 < 2 ? 1 : 0.87);
        teeth.push([d * Math.cos(a), d * Math.sin(a)]);
      }
      shape(ctx, teeth, null, '#de5200bc', 6);
      shape(ctx, teeth, null, gold, 2);
      oval(ctx, 0, 0, radius * 0.76, radius * 0.76, null, '#ffc447af', 2.7);
      if (moving && detail && q < 1)
        for (let i = 0; i < 6; i++) {
          ctx.rotate(Math.PI / 3);
          const offset = 9 * Math.sin(i * 3 + t * 28);
          line(ctx, 7, 0, radius * 0.51, offset, '#93ffff', 2);
          line(ctx, radius * 0.51, offset, radius * 0.43, -offset, '#93ffff', 1.5);
          line(ctx, radius * 0.43, -offset, radius * 0.87, 0, white, 2);
        }
      ctx.restore();
      if (moving) {
        light(ctx, x, y, 75, amber, 1 - q);
        if (detail) for (const hit of f.hits) light(ctx, hit.x, hit.y - 8, 34, gold, (1 - q) * 0.85);
      }
    }
    if (t > 0.56) return;
    // Alternate broad and edge-on links. Pay the chain out from the winch
    // and pull it taut for a beat before the claw snaps home.
    const p = !moving ? 1 : t < 0 ? (age / 0.35) ** 2 : 1 - Math.max(0, (t - 0.14) / 0.42) ** 2;
    const dx = x - origin.x,
      dy = y - origin.y + 29;
    const length = Math.hypot(dx, dy);
    ctx.translate(origin.x, origin.y - 29);
    ctx.rotate(Math.atan2(dy, dx));
    const reach = length * p;
    ctx.globalAlpha *= moving ? Math.min(1, p * 6) : 0.72;
    line(ctx, 0, 0, reach, 0, '#41221d', 6);
    line(ctx, 0, 0, reach, 0, '#7afaef', 2);
    for (let i = 0; reach - 16 - i * 10 > 5; i++) {
      oval(ctx, reach - 16 - i * 10, 0, 6, i % 2 ? 1.3 : 4, null, i % 2 ? white : amber, 2.5);
    }
    ctx.translate(reach, 0);
    light(ctx, 0, 0, 32, amber, 0.77);
    plate(ctx, 'M-19 -8L-9 -13H4L11 -5V5L4 13H-9L-19 8Z', '#5a2c22', gold);
    line(ctx, -13, -8, -13, 8, amber, 4);
    oval(ctx, 1, 0, 7, 8, '#22515b', '#ed942b', 3);
    oval(ctx, 2, 0, 4, 5, '#8affed', white, 1.6);
    const spread = moving ? 4 * Math.sin(p * Math.PI) : 0;
    for (const s of sides) {
      ctx.save();
      ctx.scale(1, s);
      ctx.rotate(spread * 0.05);
      plate(ctx, 'M-7 9L6 14L19 4L6 8L0 5Z', amber, white);
      ctx.restore();
    }
  }

  // Each mask faces along its own flight path. Draw one side and mirror
  // it across the bridge of the muzzle for a pair of sharp swept ears.
  function spirit(ctx) {
    light(ctx, 0, 0, 32, jade, 0.58);
    for (const s of sides) {
      ctx.save();
      ctx.scale(1, s);
      plate(ctx, 'M16 0L7 8L-5 16L-4 10L-21 18Q-17 6 -8 2L-7 0Z', '#137877', jade);
      plate(ctx, 'M16 0Q11 1 8 6L-3 13L0 8L-18 15L-6 3L-4 0Z', '#e0fff6');
      plate(ctx, 'M-16 14L-7 6L-2 9Z', '#20949f');
      plate(ctx, 'M9 2L5 6L-2 9L4 2Z', '#092e45');
      line(ctx, 3, 4, 0, 6, jade, 1.5);
      ctx.restore();
    }
    plate(ctx, 'M-9 0L-3 -3L4 0L-3 3Z', '#0a605c', gold);
    oval(ctx, 14, 0, 2.4, 2.4, '#11364d');
  }

  function hunt(ctx, f, age, detail) {
    const hit = f.hits[0] || f;
    const x = hit.x,
      y = hit.y - (hit.air ? 48 : 9),
      t = age - 0.46;
    const ox = f.origin.x,
      oy = f.origin.y - 32;
    const dx = x - ox,
      dy = y - oy,
      angle = Math.atan2(dy, dx);
    const moving = settings.motion;
    oval(ctx, x, y, 24, 24, null, '#71ffdeba', 1.6);
    if (t < 0.09) {
      const p = moving ? Math.min(1, (age / 0.46) ** 1.25) : 1;
      ctx.save();
      ctx.globalAlpha *= moving ? clamp(1 - t / 0.09, 0, 1) : 0.75;
      for (const s of [-1, 0, 1]) {
        // Quadratic bow from the rider to the prey. The derivative gives
        // the muzzle direction, including attacks directly above the rider.
        const bow = s * 72;
        const bx = -Math.sin(angle) * bow,
          by = Math.cos(angle) * bow - 25;
        const point = u => [ox + dx * u + bx * 4 * u * (1 - u), oy + dy * u + by * 4 * u * (1 - u)];
        const [a, b] = point(p);
        const facing = Math.atan2(dy + by * (4 - 8 * p), dx + bx * (4 - 8 * p));
        ctx.save();
        if (moving) {
          const start = Math.max(0, p - 0.43);
          const [u, v] = point(start);
          const controlX = u + (p - start) * (dx + bx * (4 - 8 * start)) * 0.5;
          const controlY = v + (p - start) * (dy + by * (4 - 8 * start)) * 0.5;
          ctx.beginPath();
          ctx.moveTo(u, v);
          ctx.quadraticCurveTo(controlX, controlY, a, b);
          if (detail) {
            ctx.strokeStyle = '#17898e8a';
            ctx.lineWidth = 12;
            ctx.stroke();
          }
          ctx.strokeStyle = jade;
          ctx.lineWidth = 2.4;
          ctx.stroke();
          ctx.translate(a, b);
          ctx.rotate(facing);
          const scale = Math.min(1.16, 0.26 + 4 * p, 3.8 * (1 - p) + 0.35);
          ctx.scale(scale, scale);
        } else {
          ctx.translate(x, y);
          ctx.rotate(angle + s * 2.094);
          ctx.translate(-28, 0);
          ctx.scale(0.65, 0.65);
        }
        spirit(ctx);
        ctx.restore();
      }
      ctx.restore();
    }
    if (t < 0) return;
    const q = moving ? flareOut(Math.min(1, t / 0.45)) : 0.5;
    ctx.translate(x, y);
    ctx.rotate(angle - 0.75);
    if (moving && detail) light(ctx, 0, 0, 59, jade, 1 - q);
    for (const s of [-1, 0, 1]) {
      const v = s * 11;
      const start = -37 + q * 23,
        end = 10 + q * 27;
      line(ctx, start, v, end, v, '#0c7875aa', 6);
      line(ctx, start, v, end, v, white, 2.1);
      line(ctx, end, v, end + 8, v - 4, jade, 2);
    }
  }

  function lance(ctx, f, age, detail) {
    const { origin, x, y, radius: r } = f;
    const dx = x - origin.x,
      dy = y - origin.y;
    const t = age - 0.28,
      moving = settings.motion;
    const heat = t < 0 ? 0 : Math.max(0, 1 - t / 0.67);
    // The guide rails lie on the actual collision corridor. The shot starts
    // at shoulder height and plunges towards the distant end of that lane.
    if (t < 0) {
      ctx.save();
      ctx.translate(origin.x, origin.y);
      ctx.rotate(Math.atan2(dy, dx));
      const length = Math.hypot(dx, dy);
      for (const s of sides) line(ctx, 0, s * r, length, s * r, '#ff6f499e', 1.8);
      ctx.restore();
    } else {
      for (const hit of f.hits) {
        const h = hit.y - (hit.air ? 48 : 8);
        const size = moving ? 7 + 18 * heat : 12;
        line(ctx, hit.x - size * 0.42, h + size, hit.x + size * 0.42, h - size, red, 4);
        line(ctx, hit.x - size * 0.42, h + size, hit.x + size * 0.42, h - size, white, 1.6);
        if (detail && moving) light(ctx, hit.x, h, 30, gold, heat);
      }
    }
    ctx.translate(origin.x, origin.y - 36);
    ctx.rotate(Math.atan2(dy + 36, dx));
    const length = Math.hypot(dx, dy + 36);
    const recoil = moving && t >= 0 ? 12 * Math.max(0, 1 - t / 0.26) ** 2 : 0;
    const muzzle = Math.min(23 - recoil, length);
    if (t < 0) {
      line(ctx, muzzle, 0, length, 0, '#ff6646cd', 2);
      const charge = moving ? age / 0.28 : 0.55;
      light(ctx, muzzle, 0, 34 * charge, gold);
      for (const s of sides) {
        const offset = s * (26 - 21 * charge);
        line(ctx, muzzle - 8, offset, muzzle + 8, offset, white, 2.4);
      }
      return;
    }
    const width = moving ? 0.12 + 0.88 * heat ** 2 : 0.42;
    line(ctx, muzzle, 0, length, 0, '#ff240c66', 36 * width);
    line(ctx, muzzle, 0, length, 0, red, 17 * width);
    line(ctx, muzzle, 0, length, 0, gold, 10 * width);
    line(ctx, muzzle, 0, length, 0, white, 5 * width);
    if (!moving) return;
    light(ctx, muzzle, 0, 64, amber, heat ** 3);
    light(ctx, length, 0, 51, gold, heat ** 2);
    for (const s of sides) {
      line(ctx, muzzle, 0, muzzle - 17 * heat, s * 31 * heat, gold, 2.6 * width);
      if (detail) stamp(ctx, 'steam', muzzle - 37 * t, s * (11 + 24 * t), 26 + 46 * t, 15 + 33 * t, 0.55 * (1 - heat));
    }
    if (detail && heat > 0) {
      ctx.globalAlpha *= heat;
      for (let i = 1; i <= 3; i++) {
        const d = muzzle + ((length - muzzle) * (i - 0.85 * heat)) / 3;
        oval(ctx, d, 0, 3 + 4 * t, 17 + 22 * t, null, '#ffcc8f89', 1.6 * heat + 0.25);
      }
    }
  }
  return function drawBannerStroke(ctx, f, age, detail) {
    ctx.globalAlpha *= clamp((1.25 - age) * 2.8, 0, 1);
    if (f.kind === 'hammer') hammer(ctx, f, age, detail);
    else if (f.kind === 'hunt') hunt(ctx, f, age, detail);
    else if (f.kind === 'lance') lance(ctx, f, age, detail);
  };
})();
