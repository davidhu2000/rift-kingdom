'use strict';

// The footprint always matches the order radius. Only the light and particles
// move. Using battle time keeps the warning clock in sync on pause and seek.
const drawLegendEffects = (() => {
  const colors = {
    redoubt: '#ffd278',
    swarm: '#65ffbf',
    spring: '#79ffe1',
    frost: '#95eaff',
    veil: '#89bfff',
    marines: '#75eeff',
    charge: '#ffd581',
    rampart: '#ffbd57',
    lien: '#fc9e70',
    drain: '#ed93ff',
    orbital: '#ff7356',
    escort: '#ffde9e',
    refit: '#9fffc1',
    shrapnel: '#ffad57',
    heist: '#ffd168',
    ambush: '#84dbb7',
    snare: '#ffa655',
    salvo: '#ff6847',
  };
  const glyphs = new Map();
  const tau = 2 * Math.PI;

  function seal(ctx, skill, r, color, owner) {
    const size = clamp(1 / view.scale, 0.65, 1.8);
    if (r < 20 * size) return;
    ctx.save();
    ctx.translate(0, r);
    ctx.scale(size, size);
    oval(ctx, 0, 0, 12, 12, '#081925ed', owner, 2);
    ctx.translate(-8, -8);
    ctx.scale(2 / 3, 2 / 3);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color;
    if (!glyphs.has(skill.icon)) glyphs.set(skill.icon, new Path2D(paths[skill.icon]));
    ctx.stroke(glyphs.get(skill.icon));
    ctx.restore();
  }

  function warning(ctx, r, color, remaining, progress, salvo, ally) {
    // Preserve both target and countdown even with reduced motion.
    const px = 1 / view.scale,
      edge = ally ? '#c0fffb' : '#ffe9be';
    oval(ctx, 0, 0, r, r, null, '#111624d9', 4 * px);
    oval(ctx, 0, 0, r, r, null, color, 2 * px);
    ctx.save();
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      shape(
        ctx,
        [
          [r + 4, -6],
          [r - 12, 0],
          [r + 4, 6],
        ],
        edge,
        '#111624'
      );
    }
    ctx.restore();
    if (settings.motion) {
      const reach = r * (1 - progress);
      oval(ctx, 0, 0, reach, reach, null, edge + 'ce', 2 * px);
    }
    if (settings.motion && progress > 0.62) {
      // The orbital beam converges on one spot. Rockets fan out over the area.
      const count = salvo ? 5 : 1;
      const z = 180 * (1 - ((progress - 0.62) / 0.38) ** 2);
      for (let i = 0; i < count; i++) {
        const x = salvo ? r * 0.58 * Math.sin(2.4 * i) : 0;
        const y = salvo ? r * 0.58 * Math.cos(2.4 * i) : 0;
        const end = salvo ? x - z * 0.44 : x;
        line(ctx, end, y - z, end - (salvo ? 21 : 0), y - z - 48, color + 'a0', salvo ? 5 : 12);
        line(ctx, end, y - z, end - (salvo ? 16 : 0), y - z - 36, '#fff3bf', salvo ? 2 : 4);
        light(ctx, end, y - z, salvo ? 18 : 44, color);
      }
    }
    label(ctx, Math.max(0.1, remaining).toFixed(1), 0, 6 * px, edge, 18 * px);
  }

  function swarm(ctx, r, time, detail) {
    const count = detail ? 6 : 3;
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count + time * 0.93;
      const x = r * 0.73 * Math.cos(a),
        y = r * 0.73 * Math.sin(a);
      const z = y - 30 - 4 * Math.sin(4 * time + i);
      line(ctx, x, z, x * 0.68, y * 0.68, '#a0ffbc9c', 1.6);
      light(ctx, x * 0.68, y * 0.68, 15, '#51ffb3', 0.73);
      oval(ctx, x, z, 6, 4, '#103238', '#ffdf99', 1.4);
      line(ctx, x - 9, z, x + 9, z, '#7affc9', 2);
      line(ctx, x, z - 4, x, z + 4, '#eeffef', 2);
    }
  }

  function shield(ctx, r, color, time, detail) {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    glow.addColorStop(0, '#fffde70a');
    glow.addColorStop(0.86, color + '1a');
    glow.addColorStop(1, color + '68');
    oval(ctx, 0, 0, r, r, glow, '#ffe8acbb', 1.7);
    if (!detail) return;
    // The dome rises toward the far edge. Keep its base at the true radius.
    const peak = -0.48 * r;
    for (let i = 1; i <= 3; i++) {
      const q = Math.sin(((i + 0.16 * Math.sin(time * 2)) * Math.PI) / 8);
      oval(ctx, 0, peak * (1 - q * q), r * q, r * q, null, '#fff3b746', 1.5);
    }
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const x = r * Math.cos((i * tau) / 6),
        y = r * Math.sin((i * tau) / 6);
      ctx.moveTo(0, peak);
      ctx.quadraticCurveTo(x * 0.5, peak + y * 0.5, x, y);
      light(ctx, x, y, 19, color, 0.65);
    }
    ctx.stroke();
    light(ctx, 0, peak, 30, color, 0.45);
  }

  function motif(ctx, f, r, color, t, time) {
    const kind = f.kind;
    if (kind === 'charge') {
      const dx = f.tx - f.x,
        dy = f.ty - f.y;
      ctx.save();
      ctx.rotate(Math.atan2(dy, dx));
      const length = Math.hypot(dx, dy);
      for (let i = 0; i < 3; i++) {
        const x = length * ((t + i / 3) % 1);
        shape(
          ctx,
          [
            [x - 17, -16],
            [x + 6, 0],
            [x - 17, 16],
            [x - 8, 0],
          ],
          color + 'df',
          '#fffadd'
        );
      }
      ctx.restore();
    } else if (kind === 'redoubt' || kind === 'marines' || kind === 'escort') {
      const sign = kind === 'redoubt' ? 1 : -1;
      const y = -100 * (sign > 0 ? t : 1 - t);
      for (let i = -1; i <= 1; i++) {
        const x = i * r * 0.36;
        line(ctx, x, y, x, y + sign * 30, color + '91', 3);
        light(ctx, x, y, 16, color, 0.8);
      }
    } else if (kind === 'veil' || kind === 'ambush') {
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5 + t;
        stamp(ctx, 'steam', Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, r, r * 0.7, 0.38);
      }
    } else {
      // Direction carries the action: recovery rises, theft pulls inward,
      // shrapnel fans out, frozen and pinned targets stay encircled.
      const rising = kind === 'spring' || kind === 'refit';
      const locked = kind === 'frost' || kind === 'snare';
      const spread = kind === 'shrapnel';
      const size = r * (locked ? 0.93 : rising ? 0.63 : spread ? flareOut(t) : 1 - t);
      for (let i = 0; i < 10; i++) {
        const a = (i * tau) / 10 + (spread || rising ? 0 : time * 0.5);
        const x = size * Math.cos(a),
          y = size * Math.sin(a) - (rising ? t * 44 : 0);
        if (rising) {
          line(ctx, x - 6, y, x + 6, y, color, 3);
          line(ctx, x, y - 6, x, y + 6, color, 3);
        } else if (locked) {
          shape(
            ctx,
            [
              [x, y - 16],
              [x + 4, y],
              [x, y + 4],
              [x - 4, y],
            ],
            color + 'be',
            '#fff4da9a'
          );
        } else {
          line(ctx, x * 0.79, y * 0.79, x, y, color + 'bf', 2.5);
          light(ctx, x, y, 14, color);
        }
      }
    }
  }

  return function drawLegendEffects(ctx, g, local, above) {
    if (!g.story.fields?.length) return;
    const detail = settings.quality !== 'low' && view.scale > 0.45;
    for (const f of g.story.fields) {
      const { kind, radius: r, team } = f;
      const age = g.time - f.start,
        remaining = f.until - g.time;
      if (age < 0 || remaining <= 0 || !view.onScreen(f, r + 230)) continue;
      const incoming = kind === 'orbital' || kind === 'salvo';
      const ally = g.allied(team, local);
      if (f.hits) {
        if (!above) continue;
        const fog = g.options.fog && !replay?.reveal;
        const lit = p => !fog || g.vision[local].lit[fogIndex(p)];
        if (!ally && (!lit(f.origin) || !lit(f))) continue;
        const hits = f.hits.filter(lit);
        if (kind === 'hunt' && !hits.length) continue;
        ctx.save();
        ctx.lineJoin = ctx.lineCap = 'round';
        const draw = [drawShanheStroke, drawMeridianStroke, drawBannerStroke][g.teams[team].side];
        draw(ctx, { ...f, hits }, age, detail);
        ctx.restore();
        continue;
      }
      if (!ally && g.options.fog && !replay?.reveal && !g.vision[local].lit[fogIndex(f)]) {
        // A blast can reach a disabled ally whose sensors cannot see its center.
        if (!incoming || !g.nearby(f, r).some(u => g.allied(local, u.team))) continue;
      }
      const color = incoming && ally ? '#40f8ed' : colors[kind],
        progress = age / (f.until - f.start);
      const time = settings.motion ? age : 0;
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.lineJoin = ctx.lineCap = 'round';
      if (!incoming) ctx.globalAlpha *= Math.min(1, remaining * 3);
      if (!above) {
        oval(ctx, 0, 0, r, r, color + (incoming ? '38' : '19'), '#10233197', 3 / view.scale);
        oval(ctx, 0, 0, r, r, null, color + 'd0', 1.5 / view.scale);
      } else {
        if (incoming) warning(ctx, r, color, remaining, progress, kind === 'salvo', ally);
        else if (kind === 'swarm') swarm(ctx, r, time, detail);
        else if (kind === 'rampart') shield(ctx, r, color, time, detail);
        else if (detail && settings.motion && (kind !== 'charge' || ally || replay?.reveal))
          motif(ctx, f, r, color, progress, time);
        const skill = legends[g.teams[team].commander].find(s => s.kind === kind);
        if (skill) seal(ctx, skill, r, color, armyColor(g, team, local));
      }
      ctx.restore();
    }
  };
})();
