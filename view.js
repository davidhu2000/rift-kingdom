'use strict';

function armyColor(g, id, local) {
  if (id < 0) return '#ffc765';
  if (g.options.colors) return armyPalette[g.options.colors[id]][1];
  if (id === local) return factions[g.teams[id]?.side || 0].color;
  if (g.allied(id, local)) return '#8cfeb1';
  let order = 0;
  for (let i = 0; i < id; i++) if (g.hostile(i, local)) order++;
  if (order === 1) return '#df9aff';
  if (order === 2) return '#fbc45c';
  if (g.teams[id].side === g.teams[local].side) return g.teams[local].side ? '#59dcff' : '#ff647e';
  return factions[g.teams[id].side].color;
}
const colorLights = new Map();
const specialistLight = {
  arbalest: '#8dffe3',
  frostwheel: '#70ddff',
  silencer: '#c793ff',
  hook: '#ffcb65',
  grenadier: '#ff9247',
  flak: '#ffd574',
  kiln: '#ff6627',
  deadfall: '#ffb75d',
};
// A shared falloff keeps contact shadows soft at every camera scale.
let shadowStamp;
function contact(ctx, x, y, w, h, opacity = 0.75) {
  if (!shadowStamp) {
    shadowStamp = surface(140, 80);
    const c = shadowStamp.getContext('2d');
    c.translate(70, 40);
    c.scale(70, 40);
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, '#080e10e6');
    gradient.addColorStop(0.48, '#0e1919af');
    gradient.addColorStop(0.78, '#10201e44');
    gradient.addColorStop(1, '#10201e00');
    c.fillStyle = gradient;
    c.fillRect(-1, -1, 2, 2);
  }
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.drawImage(shadowStamp, x - w, y - h, w * 2, h * 2);
  ctx.restore();
}
function light(ctx, x, y, r, color, alpha = 1) {
  if (r <= 0 || alpha <= 0) return;
  if (!colorLights.has(color)) {
    const c = surface(100, 100),
      g = c.getContext('2d');
    const glow = g.createRadialGradient(50, 50, 0, 50, 50, 50);
    glow.addColorStop(0, color);
    glow.addColorStop(0.28, color + '85');
    glow.addColorStop(1, color + '00');
    g.fillStyle = glow;
    g.fillRect(0, 0, 100, 100);
    colorLights.set(color, c);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha *= alpha;
  ctx.drawImage(colorLights.get(color), x - r, y - r, r * 2, r * 2);
  ctx.restore();
}
const pulseColors = ['#40d6ff', '#ff5929', '#ffd355'];
const heightOf = (u, t) => (u.domain === 'air' ? (u.type === 'wisp' ? 20 : 48) + 3 * Math.sin(t * 3 + u.id) : 0);
function frozenDistrict(key) {
  const img = art[0][key],
    canvas = surface(img.width, img.height),
    ctx = canvas.getContext('2d');
  ctx.filter = 'saturate(0.23) brightness(0.82)';
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = '#81c6ff50';
  ctx.fillRect(0, 0, img.width, img.height);
  return canvas;
}
// Static terrain details are drawn once. Use deterministic variation to keep saved games identical.
function landscape(image, game) {
  const canvas = surface(WIDTH, HEIGHT),
    ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = {
    valley: '#0254481f',
    basin: '#47253a2b',
    sound: '#0244451d',
    frost: '#16427120',
    junction: '#15153536',
    caldera: '#610f1421',
    atoll: '#e0851312',
    hollow: '#220e4633',
    jianmen: '#12395620',
    embervein: '#41182928',
  }[game.map];
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  let seed = 337;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 3300; i++) {
    const x = rand() * WIDTH,
      y = rand() * HEIGHT;
    if (game.nav.terrain[indexAt(x, y)]) continue;
    const tint = rand() > 0.5 ? '#fff3cf5c' : '#0f262837';
    for (let j = 0; j < 3; j++) {
      const px = x + rand() * 5;
      line(ctx, px, y, px + rand() * 2 - 1, y - rand() * 2.8, tint, 0.75);
    }
  }
  if (game.map !== 'valley') return canvas;
  ctx.scale(2, 2);
  // Feather the edges of the vehicle tracks into the grass.
  for (const path of [
    [
      [84, 368],
      [234, 511],
      [421, 545],
      [521, 399],
      [594, 260],
    ],
    [
      [132, 685],
      [176, 559],
      [284, 502],
      [344, 370],
      [396, 272],
    ],
    [
      [483, 751],
      [364, 572],
      [373, 501],
      [485, 467],
      [666, 286],
    ],
    [
      [1387, 290],
      [1254, 430],
      [1210, 463],
      [1032, 534],
      [825, 693],
    ],
    [
      [846, 260],
      [1025, 338],
      [1229, 507],
      [1278, 601],
      [1346, 634],
    ],
  ]) {
    for (let i = 0; i < 1750; i++) {
      const t = rand() * 4,
        k = Math.floor(t),
        a = path[k],
        b = path[k + 1];
      const dx = b[0] - a[0],
        dy = b[1] - a[1];
      const offset = (i % 2 ? 5 : -5) + (rand() + rand() - 1) * 11;
      const x = a[0] + dx * (t - k) + (offset * dy) / Math.hypot(dx, dy);
      const y = a[1] + dy * (t - k) - (offset * dx) / Math.hypot(dx, dy);
      oval(ctx, x, y, 1 + rand() * 5, 1 + rand() * 3, i % 4 ? '#e3b17415' : '#88583020');
    }
  }
  for (const [x, y, w] of [
    [34, 373, 52],
    [81, 327, 44],
    [125, 309, 51],
    [154, 319, 32],
    [18, 422, 43],
    [219, 292, 34],
    [333, 217, 51],
    [560, 225, 39],
    [609, 159, 55],
    [641, 191, 41],
    [665, 366, 23],
    [652, 385, 24],
    [680, 422, 27],
    [38, 662, 49],
    [37, 720, 63],
    [66, 753, 55],
    [151, 809, 51],
    [207, 845, 55],
    [346, 900, 66],
    [590, 901, 66],
    [709, 622, 23],
    [733, 583, 24],
    [824, 427, 22],
    [859, 525, 24],
    [802, 345, 30],
    [841, 875, 38],
    [897, 102, 52],
    [970, 101, 51],
    [1199, 209, 42],
    [1419, 487, 46],
    [1472, 420, 43],
    [1219, 684, 56],
    [1298, 766, 51],
    [1443, 668, 57],
    [1480, 602, 42],
  ].sort((a, b) => a[1] - b[1])) {
    contact(ctx, x + 3, y - 3, w * 0.62, w * 0.22, 0.53);
    ctx.drawImage(scaled(art[0].pine, w * 2), x - w / 2, y - w * 1.04, w, w * 1.1);
  }
  return canvas;
}

class Battlefield {
  constructor(images) {
    this.canvas = $('world');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.mini = $('mini').getContext('2d', { alpha: false });
    this.images = images;
    this.minimap = surface(600, 400);
    this.effects = [];
    this.samples = new WeakMap();
    this.elapsed = 0;
    this.minimapTime = 0;
    this.resize();
  }
  setMap(game, local) {
    this.local = local;
    this.game = game;
    this.paints = game.options.colors?.map(() => new Map());
    this.effects = [];
    this.scars = [];
    this.shake = 0;
    this.fogAt = -1;
    this.fog = surface(FOW_W, FOW_H);
    this.mask = this.fog.getContext('2d').createImageData(FOW_W, FOW_H);

    this.terrain = game.map;
    this.dawn = game.story.kind === 'dawn';
    this.warmth = 0;
    if (this.dawn) this.frozen ??= districtArt.map(frozenDistrict);
    this.water = game.arena.naval || game.map === 'valley' ? new WaterSurface(game) : null;
    this.backdrop = null;
    this.map = landscape(this.images[game.map], game);
    dressTerrain(this.map.getContext('2d'), game);
    if (game.arena.bridges) {
      // Blend a stretch of the river through the gap in a collapsed span.
      this.riverGap = surface(160, 222);
      const c = this.riverGap.getContext('2d');
      c.drawImage(this.map, 1485, 240, 83, 196, 0, 0, 160, 222);
      c.globalCompositeOperation = 'destination-in';
      for (const mask of [c.createLinearGradient(0, 0, 0, 222), c.createLinearGradient(0, 0, 160, 0)]) {
        mask.addColorStop(0, 'transparent');
        mask.addColorStop(0.18, '#000');
        mask.addColorStop(0.8, '#000');
        mask.addColorStop(1, 'transparent');
        c.fillStyle = mask;
        c.fillRect(0, 0, 160, 222);
      }
    }
    const mapCtx = this.minimap.getContext('2d');
    mapCtx.imageSmoothingQuality = 'high';
    mapCtx.drawImage(this.map, 0, 0, 600, 400);
    mapCtx.fillStyle = '#07182870';
    mapCtx.fillRect(0, 0, 600, 400);
    for (let x = 0; x < 600; x += 50) line(mapCtx, x, 0, x, 400, '#a9d5e52c', 1);
    for (let y = 0; y < 400; y += 50) line(mapCtx, 0, y, 600, y, '#a9d5e52c', 1);
  }
  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    const dpr = Math.min(settings.quality === 'high' ? 2 : 1, window.devicePixelRatio || 1),
      ratio = this.scale / this.normal || 1;
    this.backdrop = null;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.w = width;
    this.h = height;
    this.normal =
      width / height < 0.9 ? Math.max(width / 690, height / HEIGHT) : clamp(width / 1070, height / 845, height / 705);
    this.fit = Math.min(width / WIDTH, height / HEIGHT);
    this.scale = clamp(ratio * this.normal, this.fit, this.normal * 2.65);
    this.dpr = dpr;
    this.lightMask = surface(Math.ceil(width / 2), Math.ceil(height / 2));
    this.nextLight = 0;
    if (this.x !== undefined) this.bound();
  }
  home() {
    this.scale = this.normal;
    const base = this.game.list(this.local, 'caravan')[0] || this.game.teams[this.local].home;
    if (this.dawn) {
      // Frame the clinic and gardens beside the objective and selection panels.
      const portrait = this.w < this.h * 0.84;
      const zoom = portrait ? this.w / 820 : Math.max(this.h / 1070, Math.min(0.43, this.h / 860));
      this.scale = clamp(zoom, this.fit, this.normal);
      this.center(base.x + (portrait ? 180 : 65), base.y - (portrait ? 38 : 107));
      return;
    }
    this.center(base.x + (base.x < WIDTH / 2 ? 1 : -1) * (this.w / this.h < 0.9 ? 66 : 115), base.y + 12);
  }
  overview() {
    if (this.scale <= this.fit + 0.001) this.home();
    else {
      this.scale = this.fit;
      this.center(WIDTH / 2, HEIGHT / 2);
    }
  }
  center(x, y) {
    this.x = x;
    this.y = y;
    this.bound();
  }
  bound() {
    const hw = this.w / this.scale / 2,
      hh = this.h / this.scale / 2;
    this.x = hw >= WIDTH / 2 ? WIDTH / 2 : clamp(this.x, hw, WIDTH - hw);
    this.y = hh >= HEIGHT / 2 ? HEIGHT / 2 : clamp(this.y, hh, HEIGHT - hh);
    this.left = this.x - hw;
    this.top = this.y - hh;
    this.minimapTime = 0;
  }
  zoom(factor, x = this.w / 2, y = this.h / 2) {
    const p = this.world(x, y);
    this.scale = clamp(this.scale * factor, this.fit, this.normal * 2.65);
    this.center(p.x + (this.w / 2 - x) / this.scale, p.y + (this.h / 2 - y) / this.scale);
  }
  world(x, y) {
    return { x: this.left + x / this.scale, y: this.top + y / this.scale };
  }
  onScreen(u, pad = 0) {
    return (
      u.x >= this.left - pad &&
      u.y >= this.top - pad &&
      u.x <= this.left + this.w / this.scale + pad &&
      u.y <= this.top + this.h / this.scale + pad
    );
  }
  drawOre(ctx, o, t) {
    if (!o.stock) return;
    const size = o.stock < (this.game.skirmish ? o.total / 4 : 3600) ? 1.02 : 1.53;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(size, size);
    contact(ctx, 0, 0, 45, 24, 0.65);
    for (const [x, y, w] of [
      [-22, -11, 27],
      [14, -9, 35],
      [-2, 1, 46],
      [25, 8, 21],
      [-27, 10, 21],
      [-6, 17, 18],
    ]) {
      ctx.drawImage(scaled(art[0].ore, w * this.scale * this.dpr), x - w / 2, y - w * 0.58, w, w * 0.74);
      const glow = Math.pow(Math.max(0, Math.cos(t * 2.8 + w)), 11);
      if (glow > 0.05) {
        const l = glow * 4;
        line(ctx, x - l, y - w * 0.42, x + l, y - w * 0.42, '#fffad7', 1.1);
        line(ctx, x, y - w * 0.42 - l, x, y - w * 0.42 + l, '#fffad7', 1.1);
      }
    }
    ctx.restore();
  }
  fieldLabels(ctx, g, ui) {
    const scale = 1 / this.scale;
    ctx.save();
    for (const o of g.ore) {
      if (!o.stock || !this.onScreen(o, 110)) continue;
      const detail = ui.hover === o.id || ui.build === 'refinery';
      if (!o.rich && !detail) continue;
      const visible = replay?.reveal || g.vision[this.local].lit[fogIndex(o)];
      const amount = visible && detail ? currency(Math.ceil(o.stock)) + ' cr' : '';
      const text = o.rich ? (amount ? amount + '  /  +50%' : '+50%') : amount || 'Crystals';
      const width = (text.length * 7.8 + 15) * scale;
      const x = o.x - width / 2,
        y = o.y - 45 - 20 * scale;
      ctx.fillStyle = '#0c1823e8';
      ctx.fillRect(x, y, width, 21 * scale);
      ctx.fillStyle = visible ? '#ffc757' : '#9d8351';
      ctx.fillRect(x, y + 19 * scale, width * (visible ? o.stock / o.total : 1), 2 * scale);
      label(ctx, text, o.x, y + 14 * scale, visible ? '#ffe3a1' : '#e0c58e', 12 * scale);
    }
    ctx.restore();
  }
  foundation(ctx, u) {
    const base = ['tower', 'antiair', 'nexus'].includes(u.type)
      ? 'grate'
      : u.team < 0 || u.type === 'barracks'
        ? 'slab'
        : 'apron';
    const w = u.width * (base === 'grate' ? 1.05 : 1.2);
    stamp(ctx, 'tracks', u.x, u.y + 4, w * 1.37, w * 0.82, 0.4);
    stamp(ctx, base, u.x, u.y + 2, w, w * 0.56, 0.96);
  }
  shadow(ctx, u) {
    const walker = walking.get(u);
    if (walker) return walkerShadow(ctx, u, walker, this.game.map);
    if (u.domain === 'sea') {
      drawWake(ctx, u, this.elapsed, this.scale);
      return;
    }
    if (fixedWing(u) || rotorcraft(u)) {
      const f = flying.get(u);
      ctx.save();
      ctx.globalAlpha = 0.33;
      ctx.drawImage(f.frame.shadow, u.x - f.size / 2 + 10, u.y - f.size / 2 + 2, f.size, f.size);
      ctx.restore();
      return;
    }
    if (modeledRover(u)) {
      const f = onRoad.get(u),
        w = u.width * 1.31;
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.drawImage(f.base.shadow, u.x - w * 0.468, u.y - w * 0.439, w, w);
      ctx.restore();
      contact(ctx, u.x + 1, u.y + 5, u.width * 0.62, u.width * 0.36, 0.96);
    } else
      contact(
        ctx,
        u.x + u.radius * 0.24,
        u.y + u.radius * 0.12,
        u.radius * 1.6,
        u.radius * 0.86,
        u.domain === 'air' ? 0.55 : 0.84
      );
  }
  ring(ctx, u, selected, hover) {
    const color = selected ? armyColor(this.game, u.team, this.local) : '#fff';
    const radius =
      u.type === 'hero' ? (u.legend === 3 || u.legend === 7 ? 39 : 29) : u.radius * (u.building ? 1.27 : 1.59);
    const lw = clamp(2.2 / this.scale, 1, 4);
    ctx.save();
    ctx.translate(u.x, u.y);
    if (u.team === this.local && selected && ui.selected.size === 1 && !ui.power && fieldKit(u)?.radius && !u.inside) {
      const kit = fieldKit(u);
      ctx.setLineDash([6 / this.scale, 7 / this.scale]);
      oval(ctx, 0, 0, kit.radius, kit.radius, kit.color + '08', kit.color + '96', 1.25 / this.scale);
      ctx.setLineDash([]);
    }
    if (u.building) {
      ctx.scale(1, 0.57);
      const diamond = [
        [0, -radius],
        [radius, 0],
        [0, radius],
        [-radius, 0],
      ];
      shape(ctx, diamond, null, '#08111688', lw * 3);
      shape(ctx, diamond, null, color, lw * 1.5);
    } else {
      oval(ctx, 0, 1, radius, radius * 0.54, selected ? color + '25' : '#00bfff25', '#031922b8', lw * 2.2);
      oval(ctx, 0, 1, radius, radius * 0.54, null, color, lw);
      if (selected || hover) {
        for (const s of [-1, 1]) {
          line(ctx, radius * s - 1 * s, 1, radius * s + 3 * s, 1, '#ebffff', lw * 1.1);
        }
      }
    }
    ctx.restore();
  }

  paint(image, side, owner) {
    const cache = this.paints?.[owner];
    if (!cache) return image;
    if (!cache.has(image)) cache.set(image, paintedSprite(image, side, this.game.options.colors[owner]));
    return cache.get(image);
  }
  image(u, paint = false) {
    if (u.type === 'district') return u.linked ? art[0][districtArt[u.district]] : this.frozen[u.district];
    const bank = art[u.side || 0];
    const image = (u.back && bank[u.type + 'Back']) || bank[u.type];
    return paint ? this.paint(image, u.side, u.team) : image;
  }
  bounds(u) {
    if (u.type === 'hero') {
      const h = heroWidth * heroGaits[u.legend].height;
      return { x: u.x - heroWidth / 2, y: u.y - h, w: heroWidth, h: h + 11 };
    }
    if (u.type === 'bridge') return { x: u.x - 152, y: u.y - 40, w: 304, h: 80 };
    if (u.domain === 'sea') return { x: u.x - u.width / 2, y: u.y - u.width * 0.46, w: u.width, h: u.width * 0.77 };
    if (fixedWing(u) || rotorcraft(u))
      return {
        x: u.x - u.width / 2,
        y: u.y - heightOf(u, this.elapsed) - 10 - u.width * 0.38,
        w: u.width,
        h: u.width * 0.76,
      };
    const sprite = this.image(u),
      w = u.width || types[u.type].width,
      h = (sprite.height * w) / sprite.width;
    return { x: u.x - w / 2, y: u.y - h * (u.building ? 0.77 : 0.7) - heightOf(u, this.elapsed), w, h };
  }
  sees(g, u) {
    return replay?.reveal ? !!u && u.hp > 0 && !u.inside : g.visible(u, this.local);
  }
  pick(game, p, touch = false) {
    let best = Infinity,
      choice = null;
    for (const u of game.actors) {
      if (!this.sees(game, u) || u.type === 'bridge') continue;
      const b = this.bounds(u),
        min = (touch ? 20 : 11) / this.scale;
      const dx = (p.x - u.x) / Math.max(min, b.w * 0.49);
      const dy = (p.y - b.y - b.h * 0.53) / Math.max(min, b.h * 0.54);
      const score = dx * dx + dy * dy + (u.building ? 0.09 : 0);
      if (score <= 1.25 && score < best) {
        choice = u;
        best = score;
      }
    }
    if (choice) return choice;
    return (
      game.ore.find(o => o.stock && Math.hypot(o.x - p.x, (o.y - p.y) * 1.28) < 63) ||
      game.actors.find(b => b.type === 'bridge' && Math.abs(b.x - p.x) < 156 && Math.abs(b.y - p.y) < 41) ||
      null
    );
  }
  fogLayer(g) {
    if (this.fogAt !== g.frame && (!g.frame || this.fogAt === -1 || g.frame - this.fogAt >= 3)) {
      this.fogAt = g.frame;
      const { seen, lit } = g.vision[this.local],
        data = this.mask.data;
      for (let i = 0; i < seen.length; i++) {
        const a = i * 4;
        data[a] = 4;
        data[a + 1] = 15;
        data[a + 2] = 26;
        data[a + 3] = lit[i] ? 0 : seen[i] ? 88 : 154;
      }
      this.fog.getContext('2d').putImageData(this.mask, 0, 0);
    }
  }
  ground(ctx) {
    const k = this.dpr * this.scale,
      x = this.left,
      y = this.top;
    // Panning draws the original map. With a stationary view, reuse a native
    // resolution crop and include enough overscan for camera shake.
    const plate = this.backdrop;
    if (
      this.scene ||
      this.canvas.width * this.canvas.height > 4400000 ||
      this.stillX !== x ||
      this.stillY !== y ||
      this.stillScale !== k
    ) {
      this.stillX = x;
      this.stillY = y;
      this.stillScale = k;
      this.still = 0;
      ctx.drawImage(this.map, 0, 0);
      return;
    }
    if (++this.still < 3) {
      ctx.drawImage(this.map, 0, 0);
      return;
    }
    const pad = Math.ceil(this.dpr * 18);
    const buffer = plate || surface(this.canvas.width + 2 * pad, this.canvas.height + 2 * pad);
    if (!plate || this.still === 3) {
      this.backdrop = buffer;
      const c = buffer.getContext('2d', { alpha: false });
      c.resetTransform();
      c.fillStyle = '#0b141c';
      c.fillRect(0, 0, buffer.width, buffer.height);
      c.setTransform(k, 0, 0, k, pad - x * k, pad - y * k);
      c.drawImage(this.map, 0, 0);
    }
    ctx.drawImage(buffer, x - pad / k, y - pad / k, buffer.width / k, buffer.height / k);
  }
  drawTunnel(ctx, t) {
    if (!settings.motion) t = 0;
    if (this.terrain === 'jianmen') {
      // A traveling glint follows the gold veins down both carved blades.
      for (const side of [-1, 1]) {
        const y = 1010 + side * 440;
        if (!this.onScreen({ x: 1536, y }, 390)) continue;
        const q = (t * 0.25) % 1;
        light(ctx, 1536, y, 295, '#09e7b9', 0.18 + 0.05 * Math.sin(t * 1.5));
        light(ctx, 1536, y + side * (200 - 402 * q), 92, '#91fff6', 0.47 * Math.sin(Math.PI * q));
        for (const x of [980, 2096]) light(ctx, x, y, 62, '#ffbd50', 0.48);
      }
      return;
    }
    for (const [x, y] of [
      [1510, 312],
      [1548, 1738],
      [1000, 347],
      [2038, 162],
      [1057, 1870],
      [2049, 1792],
    ]) {
      if (!this.onScreen({ x, y }, 235)) continue;
      light(ctx, x, y, 195, '#ff5a18', 0.24 + 0.08 * Math.cos(x + t * 3));
      if (!settings.weather) continue;
      for (let i = 0; i < 8; i++) {
        const p = (t * (0.4 + i * 0.022) + i * 0.39 + x * 0.003) % 1;
        light(ctx, x + Math.sin(x + i * 63 + p * 4) * 38, y - 162 * p, 4 + (i % 4), '#ffb431', 0.95 * (1 - p));
      }
    }
  }
  drawTerrain(ctx, t) {
    const g = this.game;
    this.ground(ctx);
    if (g.arena.tunnel && settings.quality !== 'low') this.drawTunnel(ctx, t);
    if (g.map === 'caldera') {
      light(ctx, 1537, 966, 200 + Math.sin(t * 3) * 14, '#ff5218', 0.32);
      for (let i = 0; i < 28; i++) {
        const q = (t * 0.3 + i * 0.32) % 1;
        light(
          ctx,
          1538 + Math.sin(i * 79) * 99 + q * 68,
          978 + Math.cos(i * 84) * 55 - q * 153,
          3 + q * 5,
          '#ff641a',
          1 - q
        );
      }
    }
    if (g.map === 'hollow' && this.onScreen({ x: 1536, y: 956 }, 570)) {
      light(ctx, 1536, 1253, 236 + Math.sin(t * 1.8) * 26, '#13dcff', 0.36);
      light(ctx, 1696, 735, 136 + Math.sin(t * 2) * 12, '#b555ff', 0.41);
      for (let i = 0; i < 56; i++) {
        const q = (t * (0.12 + (i % 7) * 0.01) + i * 0.319) % 1,
          theta = t * 0.54 + i * 9;
        light(
          ctx,
          1518 + Math.cos(theta) * q * 346,
          1290 - q * 690 + Math.sin(theta) * 62,
          5 + (i % 7),
          i % 3 ? '#2be8ff' : '#c670ff',
          Math.sin(q * Math.PI) * 0.84
        );
      }
    }
    this.water?.draw(ctx, t, this);
    for (const u of g.actors)
      if (u.type === 'bridge' && u.broken) {
        ctx.save();
        ctx.translate(u.x, u.y);
        ctx.drawImage(this.riverGap, -80, -102);
        stamp(ctx, 'foam', 7, 14 + 12 * Math.sin(t * 1.4), 102, 113, 0.34);
        for (const side of [-1, 1]) {
          ctx.scale(side, 1);
          stamp(ctx, 'ruin', 72, -24 + side * 4, 80, 83);
          stamp(ctx, 'scrap', 71, 19 - 5 * side, 67, 64);
          stamp(ctx, 'foam', 54, 48, 50, 38, 0.5 + 0.2 * Math.cos(t * 3 + side));
          ctx.scale(side, 1);
        }
        ctx.restore();
      }
    for (const a of this.scars)
      if (a.age >= 0 && this.onScreen(a, 115)) {
        ctx.globalAlpha = clamp(1 - a.age / 64, 0, 1);
        const w = Math.max(30, a.size * 1.2);
        stamp(ctx, a.size > 95 ? 'ruin' : a.size > 47 ? 'scrap' : 'crater', a.x, a.y - 3, w, w * 0.68);
        battleFX.wreck(ctx, a, w, this);
        ctx.globalAlpha = 1;
      }
    for (const o of g.ore) if (this.onScreen(o, 80)) this.drawOre(ctx, o, t);
    for (const c of g.crates)
      if (this.onScreen(c, 55)) {
        contact(ctx, c.x, c.y, 29, 15, 0.68);
        ctx.drawImage(scaled(art[0].crate, 42 * this.scale), c.x - 19, c.y - 29, 38, 38);
        light(ctx, c.x, c.y - 27, 12, '#ffbd37', 0.72 + Math.sin(4 * t) * 0.25);
      }
    for (const m of g.story.mines || []) {
      if (!this.onScreen(m, 48) || (!g.allied(this.local, m.team) && !replay?.reveal)) continue;
      const armed = m.armed <= g.time,
        color = armed ? '#ffb447' : '#86d6ef';
      oval(ctx, m.x, m.y, 15, 10, '#16202be8', color, 1.8);
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3 - Math.PI / 2;
        line(ctx, m.x, m.y, m.x + Math.cos(a) * 12, m.y + Math.sin(a) * 8, color, 2);
      }
      light(ctx, m.x, m.y, 10, color, armed && settings.motion ? 0.68 + Math.sin(t * 5) * 0.25 : 0.55);
    }
    if (g.teams[this.local].side === 2)
      for (const w of g.story.wrecks || []) {
        if (!this.onScreen(w, 48) || (g.options.fog && !replay?.reveal && !g.vision[this.local].lit[fogIndex(w)]))
          continue;
        oval(ctx, w.x, w.y, 27, 17, '#edac251f', '#ffdf7b', 1.5 / this.scale);
        stamp(ctx, 'scrap', w.x, w.y - 3, 42, 27);
        const r = 5 / this.scale,
          y = w.y - 19 - r;
        shape(
          ctx,
          [
            [w.x, y - r],
            [w.x + r, y],
            [w.x, y + r],
            [w.x - r, y],
          ],
          '#ffd356',
          '#362412',
          1.5 / this.scale
        );
      }
    if (g.options.fog && !replay?.reveal && !this.scene) {
      for (const c of Object.values(g.vision[this.local].contacts)) {
        if (!this.onScreen(c, 140) || g.vision[this.local].lit[fogIndex(c)]) continue;
        const b = this.bounds(c);
        ctx.globalAlpha = 0.62;
        ctx.drawImage(this.image(c, true), b.x, b.y, b.w, b.h);
        ctx.globalAlpha = 1;
      }
      ctx.drawImage(this.fog, 0, 0, WIDTH, HEIGHT);
    }
  }
  previewOrder(ctx, g, ui) {
    const { start, bearing, units, positions } = ui.previewOrder,
      scale = this.scale;
    const color = ui.action === 'attackMove' ? '#ffaf73' : '#89f3ff';
    const dx = Math.cos(bearing),
      dy = Math.sin(bearing),
      length = 64 / scale;
    const x = start.x + dx * length,
      y = start.y + dy * length;
    for (const [i, pos] of positions.entries()) {
      const u = units[i],
        radius = Math.max(u.radius * 1.08, 9 / scale);
      const tint = g.nav.free(pos.x, pos.y, u.domain) ? color : '#ff7665';
      oval(ctx, pos.x, pos.y, radius, radius * 0.64, tint + '40', '#06101ec4', 3.8 / scale);
      oval(ctx, pos.x, pos.y, radius, radius * 0.64, null, tint, 1.7 / scale);
      line(ctx, pos.x, pos.y, pos.x + radius * dx, pos.y + radius * 0.64 * dy, tint, 2.35 / scale);
    }
    line(ctx, start.x, start.y, x, y, '#101a24d9', 6 / scale);
    line(ctx, start.x, start.y, x, y, color, 2.9 / scale);
    const wing = sign => [x - (17 * dx + sign * 10 * dy) / scale, y - (17 * dy - sign * 10 * dx) / scale];
    shape(ctx, [wing(-1), [x, y], wing(1)], color, '#101a24', 1.7 / scale);
  }
  drawUnit(ctx, u, t) {
    const b = this.bounds(u),
      g = this.game;
    const d = types[u.type],
      air = u.domain === 'air',
      sea = u.domain === 'sea' || (u.domain === 'hover' && g.nav.terrain[indexAt(u.x, u.y)] === 2);
    const hover = u.domain === 'hover' || sea;
    const walker = walking.get(u);
    const floats = hover || u.legend === 1 || u.legend === 4;
    const bob = floats && settings.motion ? Math.sin((walker?.clock ?? t) * 3.5 + u.id) * 1.5 - 1 : 0;
    const landing = Math.max(0, (u.landing || 0) - g.time);
    if (
      !walker &&
      u.moving &&
      settings.motion &&
      settings.quality !== 'low' &&
      !fixedWing(u) &&
      !rotorcraft(u) &&
      u.domain !== 'sea'
    ) {
      const aim = u.route?.[0] || u.dest || u,
        angle = Math.atan2(aim.y - u.y, aim.x - u.x);
      for (let i = 0; i < 7; i++) {
        const f = (t * (sea ? 0.94 : 1.55) + i / 7) % 1;
        const r = u.radius * (sea ? 1.1 : 0.8) + f * (air ? 55 : sea ? 62 : 23);
        const x = u.x - Math.cos(angle) * r + Math.sin(i * 33) * 4;
        const y = u.y - Math.sin(angle) * r - f * 5 - heightOf(u, t);
        if (air) light(ctx, x, y, (1 - f) * 7 + 5, pulseColors[u.side], (1 - f) * 0.48);
        else if (sea)
          for (const sign of [-1, 1]) {
            const w = sign * r * 0.27;
            stamp(
              ctx,
              'foam',
              x - Math.sin(angle) * w,
              y + Math.cos(angle) * w,
              13 + 17 * f,
              8 + 12 * f,
              0.5 * (1 - f)
            );
          }
        else stamp(ctx, g.map === 'frost' ? 'steam' : 'dust', x, y, 12 + 27 * f, 10 + 23 * f, (1 - f) * 0.48);
      }
    }
    const y = b.y + bob - landing * 105;
    ctx.save();
    if (specialistWingTypes.has(u.type)) {
      drawSpecialistWing(ctx, u, t, g, this.scale * this.dpr, bob);
    } else if (u.domain === 'sea') {
      drawShip(ctx, u, bob, g, this.scale * this.dpr);
    } else if (modeledRover(u)) {
      if (specialistVehicles.includes(u.type)) drawSpecialistVehicle(ctx, u, t, g, this.scale * this.dpr, bob);
      else drawRover(ctx, u, t, g, this.scale * this.dpr, bob);
    } else if (fixedWing(u) || rotorcraft(u)) {
      if (rotorcraft(u)) drawRotorcraft(ctx, u, t, this.scale * this.dpr);
      else drawAircraft(ctx, u, t);
      if (g.time - u.hitAt < 0.115) light(ctx, 0, 0, b.w * 0.5, '#ffd27f', 0.57);
    } else {
      const sprite = walker
        ? walker.frame.tile
        : specialistBase(u, this) || this.image(u, !d.neutral && !d.strategic && !d.raid);
      ctx.translate(u.x, y);
      if (landing > 0) {
        oval(ctx, 0, -41, 34, 13, '#dddcd3ef', '#575b53', 1);
        line(ctx, -30, -42, 0, 14, '#434541');
        line(ctx, 30, -42, 0, 14, '#434541');
      }
      if (walker)
        ctx.translate((walker.frame.dx + walker.frame.w / 2) * u.width, u.y - b.y + u.width * walker.frame.dy);
      else if (!u.building && (u.back && art[u.side][u.type + 'Back'] ? u.facing < 0 : u.facing > 0)) ctx.scale(-1, 1);
      if ((d.stealth || u.veiled > g.time) && u.reveal <= g.time)
        ctx.globalAlpha = g.allied(this.local, u.team) ? 0.61 : 0.84;
      if (u.progress < 1) {
        ctx.globalAlpha = 0.25;
        ctx.drawImage(scaled(sprite, b.w * this.scale * this.dpr), -b.w / 2, 0, b.w, b.h);
        ctx.globalAlpha = 1;
        const top = b.h * (1 - u.progress);
        line(ctx, -b.w * 0.51, top, b.w * 0.51, top, '#90faff', 2.5);
        light(ctx, Math.sin(t * 6) * b.w * 0.45, top, 30, '#54eaff');
        ctx.beginPath();
        ctx.rect(-b.w / 2, top, b.w, b.h - top);
        ctx.clip();
      }
      const w = walker ? u.width * walker.frame.w : b.w,
        h = walker ? u.width * walker.frame.h : b.h;
      const image = scaled(sprite, w * this.scale * this.dpr);
      ctx.drawImage(image, -w / 2, 0, w, h);
      if (g.time - u.hitAt < 0.115) {
        ctx.globalAlpha = 0.24;
        ctx.globalCompositeOperation = 'screen';
        ctx.drawImage(image, -w / 2, 0, w, h);
      }
    }
    ctx.restore();
    if (u.type === 'hook' && u.hooked) drawGrapnelTether(ctx, u, g, this);
    if (u.guardian) shanhe.crown(ctx, u, t);
    if (u.wing || u.refit || u.heat || u.overclock) meridian.drawUnit(ctx, u, t, g, this);
    if (u.legend === 5 && fieldKit(u) && walker && !landing && !(u.veiled > g.time && u.reveal <= g.time))
      drawPhoenix(ctx, u, walker.clock);
    if (walker?.frame.lamps && !landing && !(u.veiled > g.time && u.reveal <= g.time)) {
      const intensity = settings.motion ? 0.65 + 0.16 * Math.cos(walker.clock * 4 + u.id) : 0.65;
      const k = u.width / 100;
      for (const [x, y, r] of walker.frame.lamps)
        light(
          ctx,
          u.x + x * k,
          u.y + y * k + bob,
          r * k,
          fieldKits[u.legend]?.color || (u.side ? '#ff7a1b' : '#36ffcd'),
          intensity
        );
    }
    if (u.progress < 1) return;
    if (u.building) {
      if (d.specialist) drawSpecialistWorks(ctx, u, t, g, this.scale * this.dpr, this);
      if (u.linked && (u.type === 'sunwell' || u.type === 'lantern')) {
        const px = u.x,
          py = b.y + b.h * (u.type === 'sunwell' ? 0.35 : 0.47);
        light(ctx, px, py, b.w * 0.44, '#ffb342', settings.motion ? 0.59 + 0.1 * Math.sin(t * 3) : 0.59);
        light(ctx, px, py, b.w * 0.14, '#ffedb0', 0.81);
      }
      if (u.type === 'district' && u.linked) {
        const [x, y, color] = [
          [0.54, 0.4, '#62ecc7'],
          [0.4, 0.68, '#ffa51c'],
          [0.5, 0.44, '#ff96c6'],
        ][u.district];
        light(ctx, b.x + b.w * x, b.y + b.h * y, b.w * 0.39, color, 0.71);
        for (const s of [-1, 1]) light(ctx, u.x + b.w * 0.25 * s, u.y - b.h * 0.07, 24, '#ffba49', 0.69);
      }
      if (u.type === 'loom' && u.queue.length && u.disabled <= g.time && g.teams[u.team].online)
        light(ctx, u.x, b.y + b.h * 0.77, 38, '#ffe486', settings.motion ? 0.62 + 0.2 * Math.sin(t * 8) : 0.65);
      if (u.type === 'gate' && pairedGate(g, u)) {
        light(ctx, u.x, b.y + b.h * 0.39, 39, '#55edff', 0.34 + 0.21 * Math.sin(t * 5));
        for (let j = 0; j < 11; j++) {
          const a = t * 2.1 + j * 0.58;
          light(ctx, u.x + Math.cos(a) * 19, b.y + b.h * 0.39 + Math.sin(a) * 27, 4, '#a5ffff', 0.93);
        }
      }
      if (u.type === 'forge' && g.teams[u.team].online)
        light(ctx, u.x, b.y + b.h * 0.64, 30 + Math.cos(t * 15) * 4, '#ff5d1f', 0.58);
      if (u.type === 'plant' || u.type === 'refinery' || (u.type === 'factory' && u.queue?.length)) {
        const x = b.x + b.w * (u.type === 'plant' ? 0.44 : 0.58),
          low = b.y + b.h * 0.1;
        for (let i = 0; i < 8; i++) {
          const f = (t * 0.44 + i / 8) % 1;
          stamp(
            ctx,
            'steam',
            x + f * 17 + Math.sin(7 * f + u.id) * 3,
            low - f * 40,
            10 + f * 27,
            11 + f * 26,
            0.38 * (1 - f)
          );
        }
      }
      if (u.type === 'hq' || u.type === 'relay' || u.type === 'hangar') {
        const [dx, dy] =
          u.type === 'hq' ? (u.side ? [0.55, 0.02] : [0.7, 0.03]) : u.type === 'relay' ? [0.85, 0.21] : [0.32, 0.03];
        const x = b.x + b.w * dx,
          y = b.y + b.h * dy;
        if (Math.sin(t * 4 + u.id) > 0.12) {
          light(ctx, x, y, 7, '#ff4316');
          oval(ctx, x, y, 1.65, 1.65, '#fff4bf');
        }
      }
      if (['nexus', 'tower', 'lab'].includes(u.type) && g.teams[u.team]?.online) {
        const hot = Math.max(0, 0.77 + Math.sin(t * 3 + u.id) * 0.18);
        light(ctx, u.x, y + b.h * 0.34, u.width * 0.25, pulseColors[u.side], hot * 0.65);
      }
      if (u.type === 'uplink' || u.type === 'pump' || u.type === 'depot' || (u.type === 'house' && u.team >= 0)) {
        const c = armyColor(g, u.team, this.local),
          top = b.y - 17;
        shape(
          ctx,
          [
            [u.x, top - 9],
            [u.x + 9, top],
            [u.x, top + 9],
            [u.x - 9, top],
          ],
          '#101c25e3',
          c,
          2.3
        );
        oval(ctx, u.x, top, 3.5, 3.5, c);
      }
    }
    if (d.raid) this.drawColossus(ctx, g, u, b, t);
    if (u.type === 'harvester' && u.work && u.dest) {
      for (let i = 0; i < 6; i++) {
        const p = (t * 1.6 + i / 6) % 1;
        const x = u.x + (u.dest.x - u.x) * (1 - p) * 0.82,
          y = u.y + (u.dest.y - u.y) * (1 - p) - Math.sin(p * Math.PI) * 18 - 10;
        light(ctx, x, y, 6, '#ffac27', 0.65);
        oval(ctx, x, y, 2.35, 1.85, '#ffe983');
      }
    }
    if (u.aegis > g.time || (u.shield > 0 && g.time - u.hitAt < 0.25)) {
      stamp(ctx, 'bubble', u.x, y + b.h * 0.5, b.w * 1.36, b.h * 1.32, 0.72);
      light(ctx, u.x, y, b.w * 0.37, '#49dcff', 0.34);
    }
    if (u.overdrive > g.time) light(ctx, u.x, u.y, b.w * 0.53, '#ff6438', 0.5);
    if (u.chilled > g.time) {
      const r = u.radius + 6;
      oval(ctx, u.x, u.y, r, r * 0.65, '#63caff38', '#93efffcc', 1.5);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        line(
          ctx,
          u.x + Math.cos(a) * r,
          u.y + Math.sin(a) * r * 0.65,
          u.x + Math.cos(a) * (r + 4),
          u.y + Math.sin(a) * (r + 4) * 0.65 - 6,
          '#cdffff',
          2
        );
      }
    }
    if (u.guarded > g.time && g.time - u.hitAt < 0.5)
      oval(ctx, u.x, y + b.h * 0.5, b.w * 0.58, b.h * 0.57, '#ffac5823', '#ffa856cb', 2);
    if (u.deployed)
      for (const s of [-1, 1])
        line(ctx, u.x + s * u.radius, u.y + 7, u.x + s * (u.radius + 16), u.y + 14, '#2b3b42', 5);
    if (u.repair && u.hp < u.max) label(ctx, '+', u.x, u.y - 10, '#96ffac', 22);
    if (u.disabled > g.time && !landing) {
      const c = '#ddedff';
      for (let i = 0; i < 3; i++)
        line(
          ctx,
          u.x + Math.sin(i * 5 + t * 20) * u.radius,
          b.y + b.h * 0.45,
          u.x + Math.cos(t * 22 + i) * u.radius,
          u.y + 2,
          c,
          1.5
        );
    }
    if (u.hp < u.max * 0.43 || u.burning > g.time) {
      const f = b.y + b.h * 0.28;
      for (let i = 0; i < 7; i++) {
        const q = (t * 0.65 + i / 7) % 1;
        stamp(
          ctx,
          'smoke',
          u.x + Math.sin(q * 9 + u.id) * 4 + q * 13,
          f - q * (u.radius + 17),
          14 + q * 28,
          12 + q * 33,
          0.65 * (1 - q)
        );
      }
      if (u.hp < u.max * 0.25 || u.burning > g.time) {
        const size = clamp(u.width * 0.55, 19, 46);
        stamp(ctx, 'flames', u.x, f, size, size * (1 + 0.16 * Math.sin(t * 15 + u.id)));
        light(ctx, u.x, f + 5, size * 0.73 + Math.sin(t * 28) * 4, '#ff5919');
      }
    }
  }

  drawColossus(ctx, g, u, b, t) {
    const water = g.story.water,
      color = water ? '#47ffff' : '#d656ff';
    if (u.building) {
      const boss = g.get(g.story.boss);
      if (!boss) return;
      const y = b.y + b.h * 0.31,
        tx = boss.x,
        ty = boss.y - boss.width * (water ? 0.331 : 0.356);
      const energy = 0.6 + 0.4 * Math.cos(t * 5 + u.id);
      light(ctx, u.x, y, 41, color, 0.61 + energy * 0.19);
      if (!boss.immune) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      line(ctx, u.x, y, tx, ty, color + '3f', 10 + energy * 5);
      line(ctx, u.x, y, tx, ty, color + 'b9', 2.1);
      for (let i = 0; i < 6; i++) {
        const f = (t * 0.35 + i / 6) % 1;
        light(ctx, u.x + (tx - u.x) * f, y + (ty - y) * f, 12, color, 0.78);
      }
      ctx.restore();
      return;
    }
    const py = u.y - b.w * (water ? 0.331 : 0.356);
    light(ctx, u.x, py, 46 + Math.sin(t * 6) * 7, color, 0.88);
    const mid = b.y + b.h * 0.51;
    if (u.immune) {
      stamp(ctx, 'bubble', u.x, mid, b.w * 1.26, b.h * 1.68, 0.64);
      oval(ctx, u.x, mid, b.w * 0.592, b.h * 0.716, color + '0d', color + '6a', 2.8);
    }
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4 + t * 1.54;
      const r = b.w * (u.immune ? 0.58 : 0.48);
      light(
        ctx,
        u.x + Math.cos(a) * r,
        mid + Math.sin(a) * r * 0.48 + Math.cos(t * 3 + i * 7) * 12,
        6 + (i % 9),
        color,
        0.42
      );
    }
  }
  health(ctx, u, selected, hover, g) {
    if (u.type === 'district') return;
    const b = this.bounds(u),
      ratio = clamp(u.hp / u.max, 0, 1);
    const offline = u.team >= 0 && types[u.type].power < 0 && !g.teams[u.team].online;
    const teamColor = armyColor(g, u.team, this.local);
    const enemy = g.hostile(this.local, u.team);
    const forced = selected || hover || u.progress < 1 || offline || u.disabled > g.time || u.pinned > g.time;
    const show =
      forced ||
      settings.bars === 'always' ||
      (settings.bars === 'adaptive' && (u.type === 'hero' || ratio < 0.997 || enemy || u.queue?.length));
    const scale = Math.max(0.56, this.scale);
    const gait = u.type === 'hero' ? heroGaits[u.legend] : walkerGaits[u.type],
      top = gait ? u.y - u.width * gait.height + (u.legend === 5 ? 12 * (1 - (walking.get(u)?.weight || 0)) : 0) : b.y,
      w = clamp(b.w * 0.78, 26 / scale, 82 / scale),
      h = 4 / scale,
      x = u.x - w / 2,
      y = top - (u.type === 'uplink' || u.type === 'pump' || u.type === 'depot' ? 37 : 9) / scale;
    if (types[u.type].raid && !u.building && !selected && !hover) return;
    if (u.type === 'hero') {
      ctx.save();
      ctx.translate(u.x, y - (show ? 10 : 1) / scale);
      ctx.scale(1 / scale, 1 / scale);
      const named = show && (hover || this.scale >= 0.76 || selected);
      if (named) {
        ctx.font = '700 13px Barlow, sans-serif';
        ctx.textAlign = 'left';
        const width = Math.max(Math.ceil(w * scale) + 2, Math.ceil(ctx.measureText(u.title).width) + 34);
        ctx.fillStyle = '#091522ec';
        ctx.fillRect(-width / 2, -9, width, 18);
        ctx.fillStyle = '#fff2ce';
        ctx.fillText(u.title, 24 - width / 2, 4);
        const age = g.time - u.lastTalent?.at;
        if (u.team === this.local && age >= 0 && age < 1.3 && !this.scene) {
          const kit = fieldKits[u.legend];
          ctx.save();
          ctx.globalAlpha = Math.min(1, (1.3 - age) * 3);
          label(ctx, u.lastTalent.value || kit.name, 0, -15 - (settings.motion ? age * 12 : 0), kit.color, 12);
          ctx.restore();
        }
        ctx.translate(12 - width / 2, 0);
        ctx.scale(0.8, 0.8);
      }
      shape(
        ctx,
        [
          [-9, -4],
          [-4, 0],
          [0, -6],
          [4, 0],
          [9, -4],
          [6, 4],
          [-6, 4],
        ],
        teamColor,
        '#0b1420',
        2
      );
      line(ctx, -5, 3, 5, 3, '#fff0b6', 1.5);
      ctx.restore();
      if (!show) return;
    }
    if (!show) {
      if (u.team >= 0 && (g.options.colors || u.team !== this.local || g.teams.length > 2) && u.type !== 'wall')
        oval(ctx, u.x, top - 4 / scale, 3.1 / scale, 3.1 / scale, teamColor, '#152130', 1 / scale);
      return;
    }
    const bar = (offset, amount, color, height = h) => {
      ctx.fillStyle = '#040911e3';
      ctx.fillRect(x - 1.3 / scale, y + offset - 1.3 / scale, w + 2.6 / scale, height + 2.6 / scale);
      ctx.fillStyle = color;
      ctx.fillRect(x, y + offset, w * clamp(amount, 0, 1), height);
    };
    bar(
      0,
      ratio,
      ratio < 0.29 ? '#fb604e' : ratio < 0.55 ? '#ffbd3e' : enemy ? teamColor : u.team < 0 ? '#fdd481' : '#89ee9f'
    );
    if (u.barrier) bar(-4 / scale, u.shield / u.barrier, '#65dfff', 2.2 / scale);
    if (g.options.colors && u.team >= 0)
      oval(ctx, x + w + 6 / scale, y + h / 2, 3.1 / scale, 3.1 / scale, teamColor, '#152130', 1 / scale);
    if (u.progress < 1) bar(6 / scale, u.progress, '#66daf9', 3 / scale);
    else if (u.queue?.length) bar(6 / scale, u.queue[0].progress, '#ffb942', 3 / scale);
    else if (u.pinned > g.time) bar(6 / scale, (u.pinned - g.time) / 1.6, '#ffaf53', 3 / scale);
    else if (u.type === 'interdictor' && u.fireAt > g.time)
      bar(6 / scale, 1 - (u.fireAt - g.time) / types.interdictor.delay, '#ffcd81', 3 / scale);
    else if (u.type === 'jackal' && u.mineAt > g.time)
      bar(6 / scale, 1 - (u.mineAt - g.time) / 12, '#ffcd81', 3 / scale);
    if (u.rank)
      for (let i = 0; i < u.rank; i++) {
        const sx = x - 8 / scale,
          sy = y + (5 - i * 4) / scale;
        line(ctx, sx - 3 / scale, sy, sx, sy - 2 / scale, '#ffdf72', 2 / scale);
        line(ctx, sx, sy - 2 / scale, sx + 3 / scale, sy, '#ffdf72', 2 / scale);
      }
    if (carrying(u)) label(ctx, '+' + carrying(u), u.x + w * 0.65, y + h, '#f5faff', 13 / scale);
    if (offline || u.disabled > g.time) label(ctx, '!', u.x, y - 5 / scale, '#ffc35b', 17 / scale);
    if (u.type === 'bridge' && u.broken) label(ctx, 'REPAIR', u.x, u.y, '#ffd579', 14 / scale);
  }
  powerLines(ctx, g, visible) {
    const s = 1 / this.scale,
      time = settings.motion ? this.elapsed : 0;
    const portY = u => u.y - (u.type === 'kite' ? heightOf(u, this.elapsed) + 18 : u.width * 0.24);
    for (const u of visible) {
      if (!u.linked || (u.team !== this.local && u.type !== 'district')) continue;
      if (!u.gridParent || !this.onScreen(u, GRID_REACH + 100)) continue;
      const source = g.get(u.gridParent);
      if (!source || !this.sees(g, source)) continue;
      const y = portY(source),
        end = portY(u),
        gold = u.type === 'district',
        color = gold ? '#ffd275' : '#72f6dc';
      line(ctx, source.x, y, u.x, end, '#051c22aa', 4.4 * s);
      line(ctx, source.x, y, u.x, end, color + '63', 3 * s);
      line(ctx, source.x, y, u.x, end, color, 1.3 * s);
      if (settings.quality !== 'low') {
        const f = (time * 0.56 + u.id * 0.34) % 1,
          x = source.x + (u.x - source.x) * f,
          py = y + (end - y) * f;
        light(ctx, x, py, 12 * s, color, 0.8);
        oval(ctx, x, py, 2 * s, 2 * s, '#ffffeb');
      }
    }
  }
  gridGuide(ctx, g, ui) {
    if (ui.power || ui.build || ui.selected.size !== 1) return;
    const single = g.get(ui.selected.values().next().value),
      s = 1 / this.scale;
    if (!single || single.team !== this.local) return;
    if (single.type === 'ox') {
      oval(ctx, single.x, single.y, OX_RADIUS, OX_RADIUS, '#fff1a80e', '#ffd57bce', 1.4 * s);
      return;
    }
    if (!types[single.type].grid) return;
    const p = single.type === 'kite' && !replay && (ui.previewOrder?.start || ui.pointer);
    const moving = p && !near(single, p, 28);
    // A moving Kite can only draw from the network that remains after takeoff.
    const source = moving ? closest(p, g.gridLinks(this.local, single).keys()) : single;
    const live = moving ? source && near(source, p, GRID_REACH) : single.linked;
    ctx.save();
    ctx.setLineDash([7 * s, 5 * s]);
    if (source) oval(ctx, source.x, source.y, GRID_REACH, GRID_REACH, null, '#72f6dcbb', 1.45 * s);
    if (moving && live) line(ctx, source.x, source.y, p.x, p.y, '#82ffdf', 2 * s);
    ctx.restore();
    this.showWarmth(ctx, g, moving ? p : single, live);
    if (moving && !live) label(ctx, 'Outside grid', p.x, p.y + 29 * s, '#ffc4b3', 13 * s);
  }
  showWarmth(ctx, g, p, linked) {
    const color = linked ? '#ffcf6a' : '#ff876b';
    oval(ctx, p.x, p.y, GRID_RADIUS, GRID_RADIUS, color + '15', color + 'cd', 1.7 / this.scale);
    if (linked && this.dawn) {
      for (const id of g.story.targets) {
        const district = g.get(id);
        if (!district || !near(district, p, GRID_RADIUS)) continue;
        line(ctx, p.x, p.y, district.x, district.y, '#ffdd8b', 2 / this.scale);
        light(ctx, district.x, district.y, 142, '#ffd56a', 0.51);
      }
    }
  }
  orderPath(ctx, u, ui) {
    const scale = this.scale,
      color = armyColor(this.game, u.team, this.local);
    if ((u.building || u.deployed) && reach(u))
      oval(ctx, u.x, u.y, reach(u), reach(u), color + '11', color + 'ba', 1.2 / scale);
    if (u.team !== this.local) return;
    if (u.type === 'factory' && u.side === 1 && factionPlay(this.game))
      oval(ctx, u.x, u.y, meridian.radius, meridian.radius, color + '10', color + 'a0', 1.4 / scale);
    const radius =
      u.type === 'crane'
        ? types.crane.detect * (this.game.teams[u.team].commander === 2 ? 1.35 : 1)
        : types[u.type].aura;
    if (radius) oval(ctx, u.x, u.y, radius, radius, color + '0f', color + 'a0', 1.4 / scale);
    if (u.type === 'jackal')
      for (const m of this.game.story.mines || [])
        if (m.source === u.id) oval(ctx, m.x, m.y, 43, 43, '#ffae4311', '#ffae43ad', 1.35 / scale);
    if (u.type === 'gate') {
      const exit = pairedGate(this.game, u);
      if (exit) {
        ctx.save();
        ctx.setLineDash([10 / scale, 12 / scale]);
        ctx.lineDashOffset = -this.elapsed * 48;
        line(ctx, u.x, u.y, exit.x, exit.y, '#62f2f8bf', 2.8 / scale);
        ctx.restore();
      }
    }
    const goal = u.building ? u.rally : u.order;
    if (!goal) return;
    const attack = ['attack', 'attackMove'].includes(goal.mode);
    const ink = attack ? '#ff9b70' : '#a9f8ff';
    if (ui.selected.size <= 7 || u.building || ui.planned?.has(u.id)) {
      ctx.setLineDash([5 / scale, 6 / scale]);
      ctx.lineDashOffset = -this.elapsed * 11;
      let last = u;
      const nodes = u.building ? [goal] : [...(u.route.length ? u.route : [goal]), ...u.orders];
      for (const next of nodes) {
        const planned = ui.planned?.has(u.id);
        if (planned) line(ctx, last.x, last.y, next.x, next.y, '#102132d9', 3.6 / scale);
        line(ctx, last.x, last.y, next.x, next.y, planned ? ink : ink + 'af', (planned ? 2.1 : 1.45) / scale);
        last = next;
      }
      ctx.setLineDash([]);
      for (const p of u.orders || []) oval(ctx, p.x, p.y, 4 / scale, 3 / scale, ink, '#202430', 1.3 / scale);
    }
    oval(ctx, goal.x, goal.y, 5, 3.4, ink, '#112635', 1.2);
    if (u.rally) {
      line(ctx, goal.x, goal.y, goal.x, goal.y - 25, '#ddebf1', 1.8);
      shape(
        ctx,
        [
          [goal.x, goal.y - 25],
          [goal.x + 16, goal.y - 21],
          [goal.x, goal.y - 15],
        ],
        color
      );
    }
  }
  drawShot(ctx, s, alpha) {
    if (s.phoenix) return;
    const t = Math.max(0, s.time - (1 - alpha) * STEP) / s.travel;
    const fromZ = s.legend == null ? s.height + (s.fromAir ? 46 : 0) : heroMuzzle[s.legend],
      toZ = s.toAir ? 56 : 11;
    const sample = q => [
      s.x + (s.tx - s.x) * q,
      s.y + (s.ty - s.y) * q - fromZ - (toZ - fromZ) * q - (s.arc ? Math.sin(Math.PI * q) * 86 : 0),
    ];
    const [x, y] = sample(t);
    if (!this.onScreen({ x, y }, 80)) return;
    if (this.game.options.fog && !replay?.reveal && !this.game.vision[this.local].lit[fogIndex({ x, y })]) return;
    const color = specialistLight[s.specialist] || fieldKits[s.legend]?.color || pulseColors[s.side];
    const r = s.heavy ? 4 : 2;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (s.specialist === 'kiln' && settings.quality !== 'low') {
      for (let i = 0; i < 8; i++) {
        const q = t * (1 - i / 9),
          [a, b] = sample(q);
        light(ctx, a, b - 5 * Math.sin(i * 2 + t * 4) * q, 9 + 20 * q, color, 0.53);
      }
    } else if (s.specialist === 'arbalest') {
      line(ctx, ...sample(Math.max(0, t - 0.4)), x, y, color, 3);
      line(ctx, ...sample(Math.max(0, t - 0.18)), x, y, '#ffffff', 1.5);
    } else if (s.specialist === 'silencer') {
      oval(ctx, x, y, 6 + 9 * t, 3 + 5 * t, null, color, 2);
    } else if (s.specialist === 'grenadier') {
      oval(ctx, x, y, 5, 5, '#ff7929', '#ffdb94', 1.5);
    }
    for (let i = 0; i < 7; i++) {
      const a = Math.max(0, t - i * 0.037),
        b = Math.max(0, a - 0.037);
      line(ctx, ...sample(a), ...sample(b), color, Math.max(0.4, r * (1 - i * 0.15)));
    }
    light(ctx, x, y, r * 4.5, color, 0.92);
    oval(ctx, x, y, r * 1.1, r * 0.88, '#fffadb');
    ctx.restore();
  }
  effect(e) {
    const { kind, x, y } = e;
    if (kind === 'explode' && e.domain !== 'sea' && e.size !== 170) {
      if (this.game.nav.terrain[indexAt(x, y)] !== 2) this.scars.push({ x, y, size: e.size, age: e.air ? -0.58 : 0 });
      if (this.scars.length > 140) this.scars.shift();
    }
    if (this.effects.length >= 360) this.effects.shift();
    const life =
      {
        fire: 0.13,
        impact: 0.29,
        explode: e.air || e.domain === 'sea' || e.size > 95 ? 1.65 : 1.19,
        heal: 0.4,
        deposit: 1.66,
        scan: 1.8,
        field: 1.55,
        surge: 2.2,
        drop: 1.2,
        ping: 2.65,
        promote: 1.3,
        alert: 2.7,
      }[kind] || 0.78;
    this.effects.push({ ...e, life, age: 0, seed: Math.random() * 60 });
    if (settings.motion && this.onScreen(e))
      this.shake = Math.max(this.shake, kind === 'surge' ? 13 : kind === 'explode' && e.size > 57 ? 3.8 : 0);
  }
  drawEffect(ctx, e) {
    const t = e.age / e.life,
      k = 1 - t,
      side = e.side || 0;
    const { x, kind } = e,
      y = e.y - (e.air ? 48 : 0);
    if (!this.onScreen(e, Math.max(190, e.radius || 0))) return;
    const primary = e.raid ? (side ? '#e372ff' : '#4cffff') : pulseColors[side];
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 2.5);
    if (kind === 'fire') {
      light(ctx, x, y - (heroMuzzle[e.legend] ?? 16), (e.heavy ? 30 : 19) * k, fieldKits[e.legend]?.color || primary);
    } else if (kind === 'warp') {
      light(ctx, x, y - 28, k * 55, '#60efff', k);
      for (let i = 0; i < 3; i++) oval(ctx, x, y - 80 * t + i * 12, 32 * k, 17 * k, null, '#97faff', k * 3.7);
    } else if (kind === 'arc' && e.intercept) {
      const tx = e.to.x,
        ty = e.to.y - 57;
      line(ctx, x, y - 48, tx, ty, e.color, 4 * k);
      line(ctx, x, y - 48, tx, ty, '#ffffed', 1.7 * k);
      oval(ctx, tx, ty, 5 + 23 * t, 5 + 23 * t, null, e.color, 2 * k);
    } else if (kind === 'arc') {
      const tx = e.to.x,
        ty = e.to.y - (e.air ? 48 : 0);
      let ox = x,
        oy = y - 13;
      for (let i = 1; i <= 9; i++) {
        const q = i / 9,
          off = i === 9 ? 0 : Math.sin(e.seed + Math.floor(t * 13) + i * 17) * 10;
        const nx = x + (tx - x) * q + off,
          ny = y - 13 + (ty - y) * q - off;
        line(ctx, ox, oy, nx, ny, e.color, 6 * k);
        line(ctx, ox, oy, nx, ny, '#fffefa', 2.1 * k);
        ox = nx;
        oy = ny;
      }
    } else if (kind === 'heal') {
      const dest = this.game.get(e.target) || e.to;
      line(ctx, x, y - 30, dest.x, dest.y - 12, '#96ffb1', 2);
      light(ctx, dest.x, dest.y - 12, 25, '#45ff8b', k);
    } else if (kind === 'deposit' || kind === 'promote') {
      label(
        ctx,
        kind === 'promote' ? '▲' : '+ ' + e.value,
        x,
        y - 60 - 45 * t,
        '#ffdd6b',
        clamp(15 / this.scale, 13, 24)
      );
    } else if (kind === 'explode' || kind === 'impact' || kind === 'surge') {
      battleFX.draw(ctx, this, e, primary);
    } else if (kind === 'built' || kind === 'capture' || kind === 'board') {
      const radius = kind === 'board' ? 25 : 67;
      oval(ctx, x, y, radius * flareOut(t), radius * 0.54 * flareOut(t), null, '#7ff8d0', 3 * k);
      light(ctx, x, y - 25, radius, '#56ffe4', k * 0.45);
    } else if (kind === 'scan' || kind === 'field' || kind === 'drop') {
      const radius = e.radius * flareOut(t);
      oval(ctx, x, y, radius, radius, primary + '14', primary + 'cd', 2.6 * k);
    } else if (['move', 'attack', 'ping', 'alert'].includes(kind)) {
      const r = (kind === 'ping' || kind === 'alert' ? 19 + 24 * ((t * 3) % 1) : 10 + 10 * k) / this.scale;
      const color = kind === 'attack' || kind === 'alert' ? '#ff8052' : '#72fff2';
      oval(ctx, x, y, r, r * 0.63, null, color, 2 / this.scale);
      for (let i = 0; i < 4; i++) {
        const a = Math.PI * 0.5 * i;
        line(
          ctx,
          x + Math.cos(a) * r * 0.5,
          y + Math.sin(a) * r * 0.35,
          x + Math.cos(a) * r * 1.25,
          y + Math.sin(a) * r * 0.87,
          color,
          2 / this.scale
        );
      }
    }
    ctx.restore();
  }
  drawZones(ctx, g) {
    for (const ring of [...g.scans, ...g.hazards]) {
      const scan = !('side' in ring);
      if (scan && !g.allied(ring.team, this.local)) continue;
      const r = ring.radius,
        color = scan ? '#51deef' : ring.raid ? (ring.side ? '#ec8aff' : '#48f4ff') : '#ff7442';
      const a = this.elapsed * 2;
      oval(ctx, ring.x, ring.y, r, r, color + '17', color + 'dc', 1.8 / this.scale);
      ctx.save();
      ctx.translate(ring.x, ring.y);
      ctx.rotate(a);
      if (scan) {
        const grad = ctx.createLinearGradient(0, -r * 0.46, 0, 0);
        grad.addColorStop(0, color + '00');
        grad.addColorStop(1, color + '4d');
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, -0.6, 0);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
        line(ctx, 0, 0, r, 0, color + 'd0', 2);
      } else {
        for (let j = 0; j < 4; j++) {
          ctx.rotate(Math.PI / 2);
          line(ctx, r * 0.68, 0, r + 10, 0, color, 4);
        }
        oval(
          ctx,
          0,
          0,
          Math.max(1, (r * (ring.until - g.time)) / 4.25),
          Math.max(1, (r * (ring.until - g.time)) / 4.25),
          null,
          ring.raid ? color : '#ffb578',
          3
        );
      }
      ctx.restore();
      if (!scan)
        label(ctx, (ring.until - g.time).toFixed(1), ring.x, ring.y, ring.raid ? color : '#ffb181', 22 / this.scale);
    }
  }
  markers(ctx, g) {
    if (!g.mission && !g.options.training && g.options.mode !== 'control' && g.options.mode !== 'raid') return;
    const { marks, unit } = objective(g, this.local);
    if (unit) {
      const r = unit.width * 0.63 + 8 + Math.sin(this.elapsed * 5) * 3;
      oval(ctx, unit.x, unit.y, r, r * 0.58, '#67eaff20', '#83faff', 2.3 / this.scale);
    }
    for (const u of marks) {
      if (!this.onScreen(u, 48)) continue;
      if (u.type === 'district') {
        this.districtLabel(ctx, u);
        continue;
      }
      const b = u.type ? this.bounds(u) : { y: u.y };
      if (!u.type && g.options.training) oval(ctx, u.x, u.y, 51, 31, '#fcbc4f4a', '#ffda66', 2.3 / this.scale);
      const s = 1 / this.scale,
        x = u.x,
        y = b.y - 32 * s + Math.sin(this.elapsed * 3) * 3 * s;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      shape(
        ctx,
        [
          [0, -12],
          [12, 0],
          [0, 12],
          [-12, 0],
        ],
        '#2b261cd1',
        '#ffca5d',
        2
      );
      oval(ctx, 0, 0, 3, 3, '#ffd373');
      shape(
        ctx,
        [
          [-5, 16],
          [5, 16],
          [0, 21],
        ],
        '#ffcc61'
      );
      ctx.restore();
    }
  }
  districtLabel(ctx, u) {
    const color = u.linked ? '#ffda88' : '#a6deff',
      s = 1 / this.scale,
      b = this.bounds(u);
    ctx.save();
    const beside = (b.y - this.top) * this.scale < 38;
    ctx.translate(beside ? b.x + b.w + 46 * s : u.x, beside ? b.y + b.h / 2 : b.y - 22 * s);
    ctx.scale(s, s);
    const small = this.w < 720 || this.scale < 0.5;
    ctx.font = '700 ' + (small ? 11 : 13) + 'px Barlow';
    ctx.textAlign = 'center';
    const title = small ? u.title.split(' ').at(-1) : u.title;
    const w = Math.ceil(ctx.measureText(title).width / 2) + 16;
    ctx.fillStyle = '#071722eb';
    ctx.fillRect(-w, -11, w * 2, 22);
    line(ctx, -w, 11, w, 11, color, 1.5);
    shape(
      ctx,
      beside
        ? [
            [-w, -4],
            [-w, 4],
            [-w - 5, 0],
          ]
        : [
            [-4, 12],
            [4, 12],
            [0, 16],
          ],
      color
    );
    oval(ctx, -w + 11, 0, 3.7, 3.7, u.linked ? color : null, color, 1.6);
    ctx.fillStyle = u.linked ? '#fff0be' : '#e3f6ff';
    ctx.fillText(title, 6, 4);
    ctx.restore();
  }
  preview(ctx, g, ui) {
    const p = ui.pointer,
      team = this.local,
      s = 1 / this.scale;
    if (ui.power?.slot != null) return previewSkill(ctx, g, ui.power.slot, p);
    if (ui.power?.faction) {
      const t = g.teams[team];
      return factionRules(t.side).preview(ctx, g, this, t, ui.power.faction, p);
    }
    if (ui.power) {
      const r = powers[ui.power].radius;
      const valid =
        ui.power === 'scan' ||
        g.vision[team].lit[fogIndex(p)] ||
        (ui.power === 'strike' && g.story.vent && near(p, g.story.vent, 180));
      const c = valid ? (ui.power === 'strike' ? '#ff9b5b' : '#69eaff') : '#ff6860';
      oval(ctx, p.x, p.y, r, r, c + '20', c, 2 * s);
      line(ctx, p.x - r, p.y, p.x + r, p.y, c + '95', s);
      line(ctx, p.x, p.y - r, p.x, p.y + r, c + '95', s);
      return;
    }
    if (!ui.build) return;
    const type = ui.build,
      d = types[type],
      moving = g.get(ui.relocate),
      links = moving && d.grid ? g.gridLinks(team, moving) : null;
    ctx.setLineDash([7 * s, 6 * s]);
    if (moving) line(ctx, moving.x, moving.y, p.x, p.y, '#f6cf90', 2 * s);
    if (type === 'refinery' && g.arena.rich)
      for (const o of g.ore)
        if (o.rich && o.stock && this.onScreen(o, 240)) oval(ctx, o.x, o.y, 240, 240, null, '#ffcd6699', 1.5 * s);
    for (const u of g.actors) {
      if (u.team !== team || u === moving) continue;
      const radius = g.buildReach(u, type, links);
      if (!radius || !this.onScreen(u, radius)) continue;
      if (
        u.type === 'engineer' &&
        type === 'refinery' &&
        !g.ore.some(o => o.rich && o.stock && near(u, o, radius + 240))
      )
        continue;
      oval(ctx, u.x, u.y, radius, radius, null, type === 'lantern' ? '#72f6dcbd' : '#a2fff953', 1.45 * s);
    }
    if (type === 'sunwell') {
      for (const u of g.actors) {
        if (
          u !== moving &&
          u.team === team &&
          types[u.type].grid &&
          !(links ? links.has(u) : u.linked) &&
          near(u, p, GRID_REACH)
        )
          line(ctx, u.x, u.y, p.x, p.y, '#72f6dc', 2 * s);
      }
    }
    if (type === 'lantern') {
      const source = closest(
        p,
        links ? links.keys() : g.actors,
        u => u.team === team && u.linked && near(u, p, GRID_REACH)
      );
      if (source) line(ctx, source.x, source.y, p.x, p.y, '#72f6dc', 2 * s);
    }
    ctx.setLineDash([]);
    const positions = type === 'wall' && ui.wall ? wallPoints(ui.wall, p) : [p];
    let error = '';
    for (const pos of positions) {
      const msg = g.placement(team, type, pos, moving);
      const color = msg ? '#ff684c' : '#68ffbb';
      const u = {
        type,
        team,
        width: d.width,
        building: true,
        side: g.teams[team].side,
        radius: d.width * 0.41,
        ...pos,
      };
      if (msg) error = msg;
      const b = this.bounds(u);
      if (type === 'sunwell' || type === 'lantern') this.showWarmth(ctx, g, pos, !msg);
      if (d.range) oval(ctx, u.x, u.y, d.range, d.range, color + '18', color + 'bd', 1.6 * s);
      const r = u.radius * 1.35;
      shape(
        ctx,
        [
          [u.x - r, u.y],
          [u.x, u.y - r * 0.61],
          [u.x + r, u.y],
          [u.x, u.y + r * 0.61],
        ],
        color + '6d',
        color,
        2 * s
      );
      ctx.globalAlpha = 0.76;
      ctx.drawImage(this.image(u, true), b.x, b.y, b.w, b.h);
      ctx.globalAlpha = 1;
    }
    if (error) label(ctx, error, p.x, p.y + d.width * 0.37 + 18 * s, '#ffd5c8', 14 * s);
  }

  drawMini(g, ui) {
    const ctx = this.mini;
    ctx.drawImage(this.minimap, 0, 0);
    ctx.save();
    ctx.scale(600 / WIDTH, 400 / HEIGHT);
    if (g.options.fog && !replay?.reveal) ctx.drawImage(this.fog, 0, 0, WIDTH, HEIGHT);
    for (const o of g.ore) {
      if (!o.stock) continue;
      if (o.rich) oval(ctx, o.x, o.y, 45, 45, '#342813', '#ffca42', 9);
      oval(ctx, o.x, o.y, 24, 20, '#ffca42', '#a76f19', 4);
    }
    for (const o of g.crates) oval(ctx, o.x, o.y, 13, 13, '#f9e6bd');
    if (!replay?.reveal)
      for (const v of Object.values(g.vision[this.local].contacts)) {
        ctx.fillStyle = armyColor(g, v.team, this.local) + '6b';
        ctx.fillRect(v.x - 22, v.y - 22, 44, 44);
      }
    for (const u of g.actors) {
      if (u.type === 'bridge' || !this.sees(g, u)) continue;
      const c = armyColor(g, u.team, this.local);
      if (u.building || u.type === 'caravan') {
        if (u.team === -1 && !types[u.type].strategic) continue;
        const r = isHeadquarters(u) ? 36 : u.type === 'wall' ? 10 : 22;
        ctx.fillStyle = c;
        ctx.strokeStyle = '#071725';
        ctx.lineWidth = 5;
        ctx.fillRect(u.x - r, u.y - r, 2 * r, 2 * r);
        ctx.strokeRect(u.x - r, u.y - r, 2 * r, 2 * r);
        if (isHeadquarters(u)) ((ctx.fillStyle = '#fff'), ctx.fillRect(u.x - 13, u.y - 13, 26, 26));
      } else if (u.type === 'hero') {
        shape(
          ctx,
          [
            [u.x, u.y - 52],
            [u.x + 42, u.y],
            [u.x, u.y + 52],
            [u.x - 42, u.y],
          ],
          c,
          '#06121d',
          7
        );
        oval(ctx, u.x, u.y, 16, 16, '#ffffff');
      } else if (types[u.type].raid) oval(ctx, u.x, u.y, 55, 55, g.story.water ? '#57ffff' : '#ea9aff', '#160f20', 8);
      else oval(ctx, u.x, u.y, 13, 13, ui.selected.has(u.id) ? '#fff' : c, '#092533', 3);
    }
    for (const p of objective(g, this.local).marks) {
      const r = 49 + (settings.motion ? Math.sin(this.elapsed * 4) * 8 : 0);
      const district = p.type === 'district',
        color = district && !p.linked ? '#9edcff' : '#ffc762';
      shape(
        ctx,
        [
          [p.x - r, p.y],
          [p.x, p.y - r],
          [p.x + r, p.y],
          [p.x, p.y + r],
        ],
        district ? '#081927ce' : null,
        color,
        8
      );
      if (district && p.linked) oval(ctx, p.x, p.y, 19, 19, color);
    }
    for (const e of this.effects)
      if (e.kind === 'ping' || e.kind === 'alert') {
        const r = 60 + ((e.age * 160) % 156);
        oval(ctx, e.x, e.y, r, r, null, e.kind === 'ping' ? '#5cf6ff' : '#ff664e', 12);
      }
    const x = Math.max(5, this.left),
      y = Math.max(5, this.top);
    const w = Math.min(WIDTH - 5, this.left + this.w / this.scale) - x,
      h = Math.min(HEIGHT - 5, this.top + this.h / this.scale) - y;
    ctx.strokeStyle = '#05131b89';
    ctx.lineWidth = 15;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = '#f7fffaff';
    ctx.lineWidth = 6;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }
  illuminate(ctx, g, actors, t) {
    const mode = settings.lighting;
    const local = {
      valley: this.dawn ? 0.87 - this.warmth * 0.7 : 0.03,
      basin: 0.1,
      sound: 0.05,
      junction: 0.78,
      frost: 0.08,
      caldera: 0.56,
      atoll: 0.08,
      hollow: 0.39,
      jianmen: 0.29,
      embervein: 0.23,
    };
    const night =
      mode === 'theater'
        ? local[g.map]
        : mode === 'night'
          ? 1
          : mode === 'cycle'
            ? (1 - Math.cos((g.time * Math.PI) / 120)) / 2
            : 0;
    if (night < 0.15) return;
    const overlay = this.lightMask,
      c = overlay.getContext('2d'),
      scale = this.scale * 0.5;
    const width = overlay.width,
      height = overlay.height;
    // Keep beams and movement smooth, but reuse the soft ambient layer between sensor ticks.
    if (t >= this.nextLight || this.lx !== this.left || this.ly !== this.top || this.ls !== this.scale) {
      this.nextLight = t + 0.08;
      this.lx = this.left;
      this.ly = this.top;
      this.ls = this.scale;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'source-over';
      c.clearRect(0, 0, width, height);
      const sky = c.createLinearGradient(0, 0, width * 0.6, height);
      sky.addColorStop(0, '#152953a8');
      sky.addColorStop(0.56, '#090f2cc5');
      sky.addColorStop(1, '#0c1636ab');
      c.fillStyle = sky;
      c.fillRect(0, 0, width, height);
      c.setTransform(scale, 0, 0, scale, -this.left * scale, -this.top * scale);
      c.globalCompositeOperation = 'destination-out';
      for (const u of actors) {
        if (u.type === 'wall' || u.type === 'bridge') continue;
        const lit = u.building && (u.type === 'district' ? u.linked : g.teams[u.team]?.online && active(u));
        const radius = u.width * (lit ? 1.7 : 1.06);
        contact(c, u.x, u.y - u.width * 0.22, radius, radius * 0.75, lit ? 0.91 : 0.67);
      }
      for (const o of g.ore) if (o.stock && this.onScreen(o, 120)) contact(c, o.x, o.y - 8, 105, 85, 0.46);
      for (const e of this.effects)
        if (['surge', 'impact', 'explode'].includes(e.kind)) {
          const r = e.kind === 'surge' ? 460 : e.size ? e.size * 2.3 : 80;
          contact(c, e.x, e.y, r, r, 1 - e.age / e.life);
        }
      if (g.map === 'caldera') contact(c, 1536, 970, 456, 335, 0.91);
      if (settings.quality !== 'low')
        for (const u of actors) {
          if (
            u.building &&
            active(u) &&
            u.team >= 0 &&
            u.type !== 'wall' &&
            g.teams[u.team].online &&
            u.disabled <= g.time
          ) {
            const w = u.width;
            light(c, u.x, u.y - w * 0.19, w * 0.8, pulseColors[u.side], 0.2 + 0.065 * Math.sin(t * 2 + u.id));
            for (const x of [-0.31, 0.29]) light(c, u.x + x * w, u.y - 0.02 * w, 10, '#ffda91', 0.8);
          }
        }
    }
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalAlpha = night;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(overlay, 0, 0, this.w, this.h);
    ctx.restore();
    if (settings.quality === 'low') return;
    for (const u of actors) {
      if (!active(u) || u.team < 0 || u.type === 'wall') continue;
      const w = u.width;
      if (u.building && g.teams[u.team].online && u.disabled <= g.time) {
        if (u.type === 'tower' || u.type === 'hq')
          this.headlamp(ctx, u.x, u.y - w * 0.45, t * (u.id % 2 ? -0.39 : 0.32) + u.id, 168, night * 0.72);
      } else if (!u.building && u.moving && u.width > 41 && u.domain !== 'air') {
        const dir = u.route?.[0] || u.dest;
        if (dir) this.headlamp(ctx, u.x, u.y, Math.atan2(dir.y - u.y, dir.x - u.x), u.width * 1.56, night * 0.66);
      }
    }
  }
  headlamp(ctx, x, y, angle, range, alpha) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(1, 0.79);
    ctx.rotate(angle);
    const beam = ctx.createLinearGradient(0, 0, range, 0);
    beam.addColorStop(0, '#fff2b463');
    beam.addColorStop(0.68, '#f2d6a220');
    beam.addColorStop(1, '#e7ecda00');
    shape(
      ctx,
      [
        [0, -3],
        [range, -range * 0.22],
        [range, range * 0.22],
        [0, 3],
      ],
      beam
    );
    light(ctx, 0, 0, 8, '#fff4d7', 1);
    ctx.restore();
  }
  weather(ctx, t) {
    if (!settings.weather || settings.quality === 'low') return;
    const cold = this.terrain === 'frost' || (this.dawn && settings.motion),
      rain = this.terrain === 'junction',
      hot = this.terrain === 'caldera' || this.terrain === 'embervein',
      dust = this.terrain === 'basin';
    if (rain) {
      ctx.fillStyle = '#14263b17';
      ctx.fillRect(0, 0, this.w, this.h);
    }
    if (this.terrain === 'hollow') {
      for (let i = 0; i < 75; i++) {
        const y = (i * 167.3 + t * (10 + (i % 21))) % (this.h + 55);
        const x = (i * 73.82 + 18 * Math.sin(t * 0.65 + i) + this.w) % this.w;
        light(ctx, x, this.h + 20 - y, 3 + (i % 5), i % 2 ? '#39fff8' : '#c48dff', 0.25 + 0.21 * Math.sin(t * 1.8 + i));
      }
    }
    if (cold || rain || hot || dust) {
      const count = this.dawn ? 125 * (1 - this.warmth) : rain ? 320 : cold ? 175 : 70;
      for (let i = 0; i < count; i++) {
        const x = ((i * 139.37 + t * (rain ? 158 : 30 + (i % 32))) % (this.w + 45)) - 22;
        const fall = ((i * 81.56 + t * (rain ? 733 : cold ? 34 + (i % 44) : 23 + (i % 12))) % (this.h + 42)) - 21;
        if (rain) line(ctx, x, fall, x + 3, fall + 14, '#cfedff40', 0.95);
        else if (hot) light(ctx, x, this.h - fall, 2 + (i % 5), '#ff5019', 0.34);
        else
          oval(
            ctx,
            x + Math.sin(t + i) * 12,
            fall,
            dust ? 3 : 0.8 + (i % 5) / 4,
            1.5,
            dust ? '#ffd59724' : '#f6fdff8e'
          );
      }
    }
  }
  // Sample the last complete tick and interpolate copies for the renderer.
  // Ownership, hit testing, networking and combat use simulation positions.
  sample(g) {
    for (const u of g.actors) {
      if (u.building || u.inside) continue;
      let s = this.samples.get(u);
      if (!s) {
        s = { pose: Object.create(u) };
        this.samples.set(u, s);
      }
      s.x = u.x;
      s.y = u.y;
      s.frame = g.frame + 1;
      s.alpha = 0;
    }
  }
  pose(u, frame, alpha) {
    let s = this.samples.get(u);
    if (!s && u.type === 'hero') {
      s = { pose: Object.create(u), frame: -1, alpha: 0, x: u.x, y: u.y };
      this.samples.set(u, s);
    }
    if (!s) return u;
    if (u.type === 'hero') s.pose.width = heroWidth;
    if (s.frame !== frame || !near(u, s, 38)) alpha = 1;
    s.alpha = Math.max(s.alpha, alpha);
    s.pose.x = s.x + (u.x - s.x) * s.alpha;
    s.pose.y = s.y + (u.y - s.y) * s.alpha;
    return s.pose;
  }
  render(g, ui, dt, alpha = 1) {
    const { ctx, dpr, scale } = this;
    this.elapsed += dt;
    const t = this.elapsed;
    this.shake = Math.max(0, this.shake - dt * 29);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#0b141c';
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.save();
    if (this.shake > 0) ctx.translate(Math.sin(t * 120) * this.shake, Math.cos(t * 100) * this.shake * 0.5);
    ctx.scale(scale, scale);
    ctx.translate(-this.left, -this.top);
    if (this.dawn) {
      const live = g.story.targets.filter(id => g.get(id)?.linked).length / 3;
      this.warmth += (live - this.warmth) * (settings.motion ? Math.min(1, dt * 1.6) : 1);
    }
    if (g.options.fog && !replay?.reveal && !this.scene) this.fogLayer(g);
    this.drawTerrain(ctx, t);
    if (factionPlay(g) && !this.scene) {
      shanhe.draw(ctx, g, this, t);
      clans.draw(ctx, g, this, t, ui);
    }
    this.drawZones(ctx, g);
    drawLegendEffects(ctx, g, this.local, false);
    const visible = this.scene
      ? g.actors.filter(u => active(u) && !types[u.type].stealth).concat(this.scene)
      : g.actors.filter(u => this.sees(g, u));
    const actors = visible
      .filter(u => this.onScreen(u, 175))
      .map(u => (u.building ? u : this.pose(u, g.frame, alpha)))
      .sort((a, b) => (a.domain === 'air') - (b.domain === 'air') || a.y - b.y);
    poseBudget = 5;
    for (const u of actors) {
      if (u.type === 'bridge' || u.span || u.screenWall) continue;
      if (u.building && u.type !== 'dock' && u.type !== 'wall') this.foundation(ctx, u);
      if (fixedWing(u)) prepareFlight(u, dt);
      else if (rotorcraft(u)) prepareRotorcraft(u, dt);
      if (u.domain === 'sea') prepareShip(u, dt, t);
      if (modeledRover(u)) prepareRover(u, dt, g);
      const gait = u.type === 'hero' ? heroGaits[u.legend] : walkerGaits[u.type];
      if (gait) prepareWalker(u, gait, g, (g.frame + alpha) * STEP, scale * dpr);
      this.shadow(ctx, u);
      if (u.type === 'district' && u.linked) light(ctx, u.x, u.y, 187, '#ffab47', 0.5);
    }
    if (!g.teams[this.local].side) this.powerLines(ctx, g, visible);
    for (const u of actors) {
      if (u.type === 'bridge') continue;
      const selected = ui.selected.has(u.id),
        hover = ui.hover === u.id;
      if (selected || hover) this.ring(ctx, u, selected, hover);
      if (selected || ui.planned?.has(u.id)) this.orderPath(ctx, u, ui);
    }
    for (const u of actors) if (u.type !== 'bridge' && !u.span && !u.screenWall) this.drawUnit(ctx, u, t);
    drawLegendEffects(ctx, g, this.local, true);
    this.illuminate(ctx, g, actors, t);
    for (const shot of g.shots) this.drawShot(ctx, shot, alpha);
    for (const e of this.effects) {
      e.age += dt;
      if (e.age < e.life) this.drawEffect(ctx, e);
    }
    this.effects = this.effects.filter(e => e.age < e.life);
    for (const c of this.scars) c.age += dt;
    while (this.scars[0]?.age > 64) this.scars.shift();
    if (!this.scene) {
      if (!g.teams[this.local].side) this.gridGuide(ctx, g, ui);
      if (g.skirmish) this.fieldLabels(ctx, g, ui);
      for (const u of actors) this.health(ctx, u, ui.selected.has(u.id), ui.hover === u.id, g);
      this.markers(ctx, g);
    }
    if ((ui.pointer && (ui.build || ui.power)) || ui.power?.slot != null) this.preview(ctx, g, ui);
    if (ui.previewOrder) this.previewOrder(ctx, g, ui);
    ctx.restore();
    this.weather(ctx, t);
    if (ui.box) {
      const { x, y, w, h } = ui.box;
      ctx.fillStyle = '#6cd6fe2b';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#b1f3ff';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x, y, w, h);
    }
    this.minimapTime -= dt;
    if (!this.scene && this.minimapTime <= 0) {
      this.drawMini(g, ui);
      this.minimapTime = 0.1;
    }
  }
}
const flareOut = t => 1 - (1 - t) ** 3;

function stamp(ctx, key, x, y, w, h, alpha = 1) {
  if (w < 1 || h < 1 || alpha <= 0) return;
  const img = art[0][key];
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(scaled(img, w), x - w / 2, y - h / 2, w, h);
  ctx.restore();
}
function tracks(ctx, p, q, rand, snow) {
  const a = Math.atan2(q.y - p.y, q.x - p.x),
    len = dist(p, q);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(a);
  for (let i = 0; i < len * 1.6; i++) {
    const x = rand() * len,
      y = (rand() + rand() + rand() - 1.5) * 20;
    oval(ctx, x, y, 3 + rand() * 10, rand() * 5, snow ? '#3548600e' : '#d5b06812');
  }
  for (const y of [-8, 8]) {
    ctx.setLineDash([3, 4]);
    line(ctx, 0, y, len, y, snow ? '#5d728937' : '#62543032', 3.6);
    line(ctx, 0, y + 3, len, y + 3, '#fff4d422', 1.2);
  }
  ctx.restore();
}
function dressTerrain(ctx, g) {
  ctx.resetTransform();
  const props = [];
  let seed = 3914;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const forest = g.map === 'valley',
    snow = g.map === 'frost',
    city = g.map === 'junction',
    coast = g.arena.islands;
  const foliage = {
    valley: 'oak',
    basin: 'cactus',
    sound: 'palm',
    junction: 'conduit',
    caldera: 'ash',
    frost: 'icepine',
    atoll: 'palm',
    hollow: 'rock',
    jianmen: 'conduit',
    embervein: 'rock',
  }[g.map];
  const clear = (x, y, r) =>
    !g.actors.some(u => near({ x, y }, u, r + u.radius)) && !g.ore.some(o => near({ x, y }, o, r + o.radius));
  // Map x, y, width and optional annex. Sites without an annex are orbital lifts.
  const settlements = {
    valley: [
      [144, 300, 221, 'terrace'],
      [358, 184, 151],
      [1388, 185, 178, 'terrace'],
      [1248, 842, 216, 'cabin'],
    ],
    basin: [
      [276, 175, 236, 'tanks'],
      [749, 241, 150],
      [1420, 164, 208, 'bazaar'],
      [755, 784, 211, 'conduit'],
    ],
    sound: [
      [91, 112, 183],
      [1419, 118, 203, 'bazaar'],
      [97, 896, 202, 'tanks'],
      [1423, 926, 184],
    ],
    frost: [
      [103, 222, 198, 'tanks'],
      [1380, 112, 151],
      [151, 928, 185],
      [1392, 931, 225, 'cabin'],
    ],
    junction: [
      [49, 448, 170, 'conduit'],
      [1388, 129, 214],
      [1490, 573, 166, 'lamp'],
      [103, 882, 233, 'bazaar'],
    ],
    caldera: [
      [175, 141, 198],
      [1415, 132, 220, 'conduit'],
      [151, 944, 209, 'conduit'],
      [1403, 939, 184],
    ],
    atoll: [
      [113, 112, 186, 'bazaar'],
      [1305, 95, 163],
      [292, 973, 178],
      [1312, 970, 204, 'tanks'],
    ],
    hollow: [
      [108, 205, 205, 'tanks'],
      [1390, 177, 172],
      [193, 892, 174],
      [1412, 884, 236, 'conduit'],
    ],
  }[g.map];
  for (const [x, y, w, annex] of settlements || []) {
    props.push([x * 2, y * 2, annex ? g.map : 'lift', w]);
    if (annex) props.push([x * 2 + (x < 768 ? 1 : -1) * w * 0.54, y * 2 + 12, annex, w * 0.49]);
  }
  for (const [x, y] of g.arena.bridges || [])
    for (const side of [-1, 1]) {
      const pier = x * 2 + side * (y < 512 ? 140 : 148);
      props.push([pier, y * 2 - (y < 512 ? 54 : 63), 'lamp', 35], [pier, y * 2 + 42, 'lamp', 35]);
    }
  for (let i = 0; !g.arena.tunnel && i < 1700; i++) {
    const x = rand() * WIDTH,
      y = rand() * HEIGHT;
    if (g.nav.terrain[indexAt(x, y)] !== 0) continue;
    const w = 24 + rand() * 125;
    if (forest || coast) stamp(ctx, 'grass', x, y, w, w * 0.61, rand() * 0.25);
    if (city) stamp(ctx, 'paving', x, y, w, w * 0.67, rand() * 0.27);
    if (i % 7 || snow || city || g.map === 'hollow' || !clear(x, y, 37)) continue;
    const small = 11 + rand() * 14;
    stamp(ctx, forest || coast ? 'bush' : 'cactus', x, y, small, small * 0.63, 0.54);
  }
  for (const t of g.teams) {
    if (t.raiders) continue;
    const m = t.home.x < WIDTH / 2 ? 1 : -1,
      n = t.home.y < HEIGHT / 2 ? 1 : -1;
    const local = (x, y) => ({ x: t.home.x + x * m, y: t.home.y + y * n });
    for (const p of [local(-240, 156), local(320, -92), local(180, 240), local(-94, -152)]) {
      if (g.nav.clear(t.home, p, 'land')) tracks(ctx, t.home, p, rand, snow);
    }
    const yard = g.list(t.id, 'refinery')[0];
    if (yard) tracks(ctx, yard, closest(yard, g.ore), rand, snow);
    for (const [x, y, k, w] of [
      [-205, -73, 'tanks', 53],
      [-56, -111, 'lamp', 32],
      [108, 105, 'boxes', 38],
      [-13, 154, 'conduit', 53],
      [48, -97, 'bazaar', 58],
      [227, 56, 'lamp', 27],
      [232, 75, 'conduit', 43],
    ]) {
      const p = local(x, y);
      if (g.nav.free(p.x, p.y) && clear(p.x, p.y, w * 0.26)) props.push([p.x, p.y, k, w]);
    }
  }
  for (const u of g.actors) {
    if (u.team >= 0 || !u.building || u.type === 'bridge') continue;
    const m = u.x > WIDTH / 2 ? -1 : 1;
    const choices =
      u.type === 'house'
        ? [
            [-80, 6, city ? 'lamp' : 'cabin', city ? 36 : 86],
            [-139, 28, foliage, 67],
            [67, -8, foliage, 69],
            [42, 44, 'bazaar', 48],
            [-85, 38, 'bush', 27],
          ]
        : u.type === 'pump'
          ? [
              [58, 4, 'tanks', 48],
              [-55, 24, 'boxes', 41],
              [62, -43, 'lamp', 31],
              [-58, -41, forest ? 'terrace' : g.arena.tunnel ? 'conduit' : g.map, 66],
            ]
          : [
              [52, 23, 'conduit', 40],
              [-54, 4, 'boxes', 34],
            ];
    stamp(ctx, 'paving', u.x, u.y, 221, 105, 0.46);
    for (const [dx, dy, k, w] of choices) {
      const x = u.x + dx * m,
        y = u.y + dy;
      if (g.nav.free(x, y) && clear(x, y, w * 0.15)) props.push([x, y, k, w]);
    }
  }
  if (forest) {
    for (const [a, b, key, w] of [
      [114, 398, 'oak', 85],
      [138, 414, 'rock', 47],
      [143, 385, 'fir', 80],
      [175, 391, 'bush', 44],
      [91, 426, 'fir', 69],
      [80, 418, 'oak', 66],
      [255, 317, 'oak', 98],
      [218, 330, 'fir', 84],
      [285, 323, 'rock', 48],
      [508, 343, 'fir', 97],
      [533, 351, 'oak', 83],
      [504, 366, 'rock', 62],
      [482, 353, 'bush', 53],
      [193, 702, 'oak', 96],
      [227, 688, 'rock', 62],
      [247, 704, 'fir', 98],
      [295, 680, 'bush', 30],
      [416, 660, 'oak', 75],
      [404, 671, 'fir', 66],
      [447, 659, 'rock', 44],
      [531, 647, 'terrace', 82],
      [568, 632, 'fir', 93],
      [608, 530, 'oak', 96],
      [598, 502, 'fir', 78],
      [1126, 686, 'oak', 100],
      [1019, 309, 'fir', 77],
      [1279, 651, 'rock', 45],
      [1188, 296, 'oak', 90],
      [1358, 389, 'fir', 76],
      [1061, 524, 'fir', 82],
      [1039, 538, 'rock', 44],
      [1370, 616, 'cabin', 82],
      [973, 652, 'oak', 96],
      [962, 634, 'fir', 67],
      [1365, 250, 'oak', 105],
      [1334, 256, 'bush', 56],
    ])
      if (clear(a * 2, b * 2, w * 0.27)) props.push([a * 2, b * 2, key, w]);
  } else if (!g.arena.tunnel) {
    for (let i = 0; i < 130; i++) {
      const x = rand() * WIDTH,
        y = rand() * HEIGHT,
        w = 37 + rand() * 42;
      if (!clear(x, y, 108) || g.nav.terrain[indexAt(x, y)] !== 0) continue;
      if (
        [
          [-68, 0],
          [0, -68],
          [68, 0],
          [0, 68],
        ].some(([a, b]) => g.nav.terrain[indexAt(x + a, y + b)] !== 0)
      )
        props.push([x, y, foliage, w]);
    }
  }
  if (g.arena.custom) {
    for (const [x, y] of g.arena.rocks) props.push([2 * x, 2 * y, 'rock', 140]);
    for (const [x, y] of g.arena.groves) {
      const tree = snow ? 'icepine' : coast ? 'palm' : forest ? 'oak' : 'fir';
      props.push([2 * x - 31, 2 * y - 10, tree, 87], [2 * x + 27, 2 * y - 2, tree, 102], [2 * x, 2 * y + 23, tree, 76]);
    }
  }
  for (const [x, y, k, w] of props.sort((a, b) => a[1] - b[1])) {
    const img = art[0][k],
      h = (w * img.height) / img.width;
    contact(ctx, x + w * 0.09, y, w * 0.71, h * 0.21, 0.51);
    stamp(ctx, k, x, y - h * 0.39, w, h);
    if (k === 'lamp') light(ctx, x, y - h * 0.55, w * 0.92, '#ff8f32', 0.5);
  }
}
