'use strict';

const $ = id => document.getElementById(id);
const rects = {
  hq: [11, 0, 395, 395],
  plant: [436, 49, 373, 338],
  barracks: [843, 63, 399, 322],
  refinery: [21, 436, 386, 360],
  factory: [415, 438, 430, 359],
  relay: [866, 411, 372, 411],
  tower: [38, 854, 338, 377],
  ore: [422, 865, 411, 340],
  pine: [870, 834, 362, 395],
};
const unitRects = {
  ranger: [
    [44, 40, 256, 303],
    [50, 370, 262, 340],
  ],
  strider: [
    [339, 2, 368, 346],
    [351, 353, 364, 353],
  ],
  skimmer: [
    [728, 68, 344, 275],
    [723, 413, 352, 289],
  ],
  vanguard: [
    [4, 735, 340, 331],
    [7, 1085, 340, 343],
  ],
  harvester: [
    [346, 710, 381, 359],
    [348, 1070, 380, 369],
  ],
  wisp: [
    [733, 744, 351, 330],
    [730, 1090, 354, 334],
  ],
};
function surface(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function sprite(image, [x, y, w, h], red = false) {
  const c = surface(w, h),
    ctx = c.getContext('2d');
  ctx.drawImage(image, x, y, w, h, 0, 0, w, h);
  if (red) {
    // Transfer the hue, retaining neutral metal, shading and the original silhouette.
    ctx.globalCompositeOperation = 'hue';
    ctx.fillStyle = '#ff2214';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(image, x, y, w, h, 0, 0, w, h);
  }
  return c;
}
const art = [{}, {}];
// Build the smaller sprite sizes once, instead of resampling full atlas cells on every frame.
const scaledImages = new WeakMap();
function scaled(image, pixels) {
  const width = Math.round(1.3 * 2 ** (Math.ceil(2 * Math.log2(pixels)) * 0.5));
  if (width >= image.width) return image;
  if (!scaledImages.has(image)) scaledImages.set(image, new Map());
  const sizes = scaledImages.get(image);
  if (!sizes.has(width)) {
    const c = surface(width, Math.round((image.height * width) / image.width));
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, c.width, c.height);
    sizes.set(width, c);
  }
  return sizes.get(width);
}
async function loadArt() {
  const files = ['assets/valley.png', 'assets/basin.png', 'assets/structures.png', 'assets/units.png'];
  const [valley, basin, buildings, units] = await Promise.all(
    files.map(async src => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    })
  );
  for (const team of [0, 1]) {
    for (const [name, rect] of Object.entries(rects)) art[team][name] = sprite(buildings, rect, team);
    for (const [name, [front, back]] of Object.entries(unitRects)) {
      art[team][name] = sprite(units, front, team);
      art[team][name + 'Back'] = sprite(units, back, team);
    }
  }
  return { valley, basin };
}
function portrait(canvas, type, team = 0) {
  const image = art[team][type],
    ctx = canvas.getContext('2d');
  const w = canvas.width,
    h = canvas.height;
  const factor = Math.min((w * 0.94) / image.width, (h * 0.94) / image.height);
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    image,
    (w - image.width * factor) / 2,
    (h - image.height * factor) / 2,
    image.width * factor,
    image.height * factor
  );
}
function oval(ctx, x, y, rx, ry, fill, stroke, lineWidth = 1) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}
function line(ctx, x1, y1, x2, y2, color, w = 1) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
}
function shape(ctx, points, fill, stroke, width = 1) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}
function label(ctx, text, x, y, color, size) {
  ctx.font = '700 ' + size + 'px Chakra, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#09151ae5';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// Static terrain details are drawn once. Use deterministic variation to keep saved games identical.
function landscape(image, game) {
  const canvas = surface(WIDTH * 2, HEIGHT * 2),
    ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  ctx.drawImage(image, 0, 0);
  ctx.fillStyle = game.map === 'basin' ? '#42263824' : '#0538431a';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  let seed = 337;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 3300; i++) {
    const x = rand() * WIDTH,
      y = rand() * HEIGHT;
    if (game.nav.terrain[indexAt(x, y)]) continue;
    const tint = rand() > 0.5 ? '#fbef9b6e' : '#123c273c';
    for (let j = 0; j < 3; j++) {
      const px = x + rand() * 5;
      line(ctx, px, y, px + rand() * 2 - 1, y - rand() * 2.8, tint, 0.75);
    }
  }
  if (game.map === 'basin') return canvas;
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
    oval(ctx, x + 3, y - 3, w * 0.5, w * 0.16, '#1828195e');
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
    this.elapsed = 0;
    this.minimapTime = 0;
    this.resize();
  }
  setMap(game) {
    if (this.terrain === game.map) return;
    this.terrain = game.map;
    this.map = landscape(this.images[game.map], game);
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
    const dpr = Math.min(2, window.devicePixelRatio || 1),
      ratio = this.scale / this.normal || 1;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.w = width;
    this.h = height;
    this.normal =
      width / height < 0.9 ? Math.max(width / 555, height / HEIGHT) : clamp(width / 820, height / 620, height / 510);
    this.fit = Math.min(width / WIDTH, height / HEIGHT);
    this.scale = clamp(ratio * this.normal, this.fit, this.normal * 2.65);
    this.dpr = dpr;
    if (this.x !== undefined) this.bound();
  }
  home() {
    this.scale = this.normal;
    this.center(this.w / this.h < 0.9 ? 325 : 400, 505);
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
  image(u) {
    return art[u.team][u.type + (!u.building && u.dy < -0.1 ? 'Back' : '')];
  }
  bounds(u) {
    const image = this.image(u),
      w = types[u.type].width;
    const h = (image.height * w) / image.width;
    return { x: u.x - w / 2, y: u.y - h * (u.building ? 0.76 : 0.73), w, h };
  }
  pick(game, p, touch = false) {
    let choice = null,
      best = Infinity;
    for (const u of game.actors) {
      if (!game.visible(u)) continue;
      const b = this.bounds(u);
      const r = Math.max((touch ? 19 : 11) / this.scale, b.w * 0.47);
      const dy = p.y - b.y - b.h * 0.52,
        dx = p.x - u.x;
      const d = Math.hypot(dx / r, dy / Math.max(r, b.h * 0.52));
      if (d <= 1.07 && d < best) {
        best = d;
        choice = u;
      }
    }
    return choice;
  }
  effect(type, a, b, value) {
    if (!this.onScreen(a, 130) && (!b || !this.onScreen(b, 130))) return;
    const life =
      { pulse: 0.22, heal: 0.38, burst: 0.7, ready: 0.65, build: 0.6, income: 1.5, ping: 0.7, attack: 0.7, move: 0.7 }[
        type
      ] || 0.7;
    this.effects.push({
      type,
      x: a.x,
      y: a.y,
      y1: a.y - (a.radius || 0) * 0.76,
      x2: b?.x,
      y2: b ? b.y - b.radius * 0.76 : 0,
      team: a.team,
      r: a.radius || 10,
      value,
      life,
      age: 0,
    });
  }
  drawTerrain(ctx, t) {
    ctx.drawImage(this.map, 0, 0, WIDTH, HEIGHT);
    if (this.terrain === 'basin') return;
    // Moving glints stay between the river banks, off the bridge decks.
    for (let i = 0; i < 110; i++) {
      const y = (i * 47 + t * (2 + (i % 4))) % HEIGHT;
      if (Math.abs(y - 259) < 48 || Math.abs(y - 698) < 46) continue;
      const j = banks.findIndex(s => s[0] >= y);
      if (j < 1) continue;
      const [y0, l, r] = banks[j - 1],
        [y1, l1, r1] = banks[j];
      const x = (l + r + ((l1 + r1 - l - r) * (y - y0)) / (y1 - y0)) * 0.5 + Math.sin(i * 97) * 22;
      const alpha = 0.26 + 0.25 * Math.sin(t * 2.5 + i);
      line(ctx, x, y, x + 4 + Math.sin(i) * 2, y - 0.6, 'rgba(203,255,251,' + alpha + ')', 0.8);
    }
  }
  drawOre(ctx, o, t) {
    if (!o.stock) return;
    const size = o.stock < 3600 ? 0.72 : 1;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(size, size);
    oval(ctx, 0, 0, 39, 20, '#57421269');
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
  foundation(ctx, u) {
    const r = u.radius;
    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.scale(r, r * 0.61);
    const corners = [
      [-1.24, -0.09],
      [-0.15, -1.17],
      [0.15, -1.17],
      [1.24, -0.09],
      [1.24, 0.09],
      [0.15, 1.17],
      [-0.15, 1.17],
      [-1.24, 0.09],
    ];
    shape(ctx, corners, '#6f705faa', '#3d3f2dc9', 0.07);
    ctx.scale(0.91, 0.91);
    shape(ctx, corners, '#656662', '#a9a78c', 0.045);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const x = s * (0.24 + 0.12 * i),
          y = 1.32 - Math.abs(x);
        line(ctx, x, y, x + s * 0.08, y - 0.08, i % 2 ? '#2c322c' : '#d6ac5e', 0.087);
      }
    }
    ctx.restore();
  }
  shadow(ctx, u) {
    ctx.save();
    ctx.translate(u.x + u.radius * 0.24, u.y + u.radius * 0.12);
    ctx.scale(u.radius * 1.45, u.radius * 0.74);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, '#081212b8');
    g.addColorStop(0.55, '#121e1a88');
    g.addColorStop(1, '#111b1800');
    oval(ctx, 0, 0, 1, 1, g);
    ctx.restore();
  }
  drawUnit(ctx, u, t) {
    const b = this.bounds(u),
      img = scaled(this.image(u), b.w * this.scale * this.dpr);
    const hover = u.type === 'skimmer' || u.type === 'wisp';
    const walk = u.type === 'ranger' || u.type === 'strider';
    const bob = hover
      ? Math.sin(t * 3 + u.id) * 1.5 - 1
      : u.moving && walk
        ? -Math.abs(Math.sin(t * 12 + u.id)) * 1.6
        : 0;
    if (u.moving && !hover) {
      const angle = Math.atan2(u.dy, u.dx);
      for (let i = 0; i < 5; i++) {
        const f = (t * 1.8 + i * 0.2) % 1;
        const d = u.radius * 0.5 + f * 17;
        oval(
          ctx,
          u.x - Math.cos(angle) * d + Math.sin(i * 33) * 4,
          u.y - Math.sin(angle) * d - f * 3,
          1 + 4 * f,
          1 + 3 * f,
          'rgba(228,206,156,' + 0.28 * (1 - f) + ')'
        );
      }
    }
    ctx.save();
    ctx.translate(u.x, b.y + bob);
    if (!u.building && (u.dy < -0.1 ? u.dx < 0 : u.dx > 0)) ctx.scale(-1, 1);
    if (u.progress < 1) {
      ctx.globalAlpha = 0.38;
      ctx.drawImage(img, -b.w / 2, 0, b.w, b.h);
      ctx.globalAlpha = 1;
      const h = b.h * (1 - u.progress);
      ctx.beginPath();
      ctx.rect(-b.w / 2, h, b.w, b.h - h);
      ctx.clip();
      line(ctx, -b.w * 0.5, h, b.w * 0.5, h, '#9efff9', 4);
    }
    ctx.drawImage(img, -b.w / 2, 0, b.w, b.h);
    ctx.restore();
    if (u.progress >= 1) {
      if (u.type === 'refinery' || u.type === 'plant') {
        for (let i = 0; i < 8; i++) {
          const f = (t * 0.44 + i / 8) % 1;
          const x = b.x + b.w * (u.type === 'plant' ? 0.39 : 0.58) + f * 11 + Math.sin(7 * f + u.id) * 2;
          oval(ctx, x, b.y + b.h * 0.1 - f * 29, 1 + f * 7, 1 + f * 6, 'rgba(230,240,238,' + 0.37 * (1 - f) + ')');
        }
      }
      if (u.type === 'hq' || u.type === 'relay') {
        const x = b.x + b.w * (u.type === 'hq' ? 0.75 : 0.81),
          y = b.y + b.h * (u.type === 'hq' ? 0.095 : 0.31);
        if (Math.sin(t * 4 + u.id) > 0.2) {
          oval(ctx, x, y, 3, 3, '#ff532b66');
          oval(ctx, x, y, 1.3, 1.3, '#ffdc89');
        }
      }
      if (u.type === 'harvester' && u.order === 'mine' && u.work > 0 && !u.cargo) {
        for (let i = 0; i < 5; i++) {
          const f = (t * 1.4 + i / 5) % 1;
          const length = Math.hypot(u.dx, u.dy);
          const x = u.x + (((1 - f) * u.dx) / length) * 26 + Math.sin(i * 61) * 3;
          const y = u.y + (((1 - f) * u.dy) / length) * 26 - 18 * Math.sin(f * 2.1);
          oval(ctx, x, y, 1.4, 1.4, '#ffdc55');
        }
      }
    }
    if (u.repairing) label(ctx, '+', u.x, u.y - 6, '#86f798', 18);
    if (u.hp < types[u.type].hp * 0.4 && u.progress === 1) {
      for (let i = 0; i < 7; i++) {
        const f = (t * 0.75 + i / 7) % 1;
        const x = u.x + Math.sin(f * 8 + u.id) * 3 + f * 8;
        oval(ctx, x, b.y + b.h * 0.28 - f * u.radius, 2 + f * 5, 2 + f * 5, 'rgba(42,41,41,' + 0.68 * (1 - f) + ')');
      }
    }
  }
  ring(ctx, u, selected, hover) {
    const color = u.team ? '#ff6251' : selected ? '#65efff' : '#fff';
    const radius = u.radius * (u.building ? 1.27 : 1.59);
    const lw = clamp(2.2 / this.scale, 1, 4);
    ctx.save();
    ctx.translate(u.x, u.y);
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
      oval(ctx, 0, 1, radius, radius * 0.54, '#00bfff25', '#031922b8', lw * 2.2);
      oval(ctx, 0, 1, radius, radius * 0.54, null, color, lw);
      if (selected || hover) {
        for (const s of [-1, 1]) {
          line(ctx, radius * s - 1 * s, 1, radius * s + 3 * s, 1, '#ebffff', lw * 1.1);
        }
      }
    }
    ctx.restore();
  }
  health(ctx, u, selected, hover, game) {
    const spec = types[u.type],
      b = this.bounds(u);
    const disabled = u.type === 'tower' && !game.teams[u.team].online;
    const ratio = u.hp / spec.hp;
    if (!hover && !selected && ratio > 0.999 && u.progress >= 1 && !disabled && !u.team) return;
    const scale = Math.max(0.7, this.scale);
    const w = clamp(b.w * 0.84, 22 / scale, 78 / scale),
      h = 5 / scale;
    const x = u.x - w / 2,
      y = b.y - 7 / scale;
    if (hover) {
      const text = spec.name + (u.team ? ' · Enemy' : '');
      label(ctx, text, u.x, y - 5 / scale, '#f7faff', 13 / scale);
    }
    ctx.fillStyle = '#070e10e6';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle =
      u.progress < 1 ? '#70cdff' : u.team ? '#fa695e' : ratio > 0.55 ? '#7af77a' : ratio > 0.25 ? '#f0d54f' : '#ff684b';
    ctx.fillRect(x + 1 / scale, y + 1 / scale, (w - 2 / scale) * (u.progress < 1 ? u.progress : ratio), h - 2 / scale);
    if (disabled) label(ctx, '!', u.x, y - 6 / scale, '#ffb53b', 14 / scale);
  }
  drawEffect(ctx, e) {
    const f = e.age / e.life,
      inv = 1 - f;
    const { type, x, y, y1, x2, y2 } = e;
    ctx.save();
    ctx.globalAlpha = Math.min(1, inv * 2);
    if (type === 'pulse' || type === 'heal') {
      const color = type === 'heal' ? '#54ff92' : e.team ? '#ff6f41' : '#5beaff';
      const a = type === 'heal' ? 0 : clamp(f * 2 - 0.55, 0, 1),
        b = type === 'heal' ? 1 : Math.min(1, f * 2.5);
      const xx = x + (x2 - x) * a,
        yy = y1 + (y2 - y1) * a,
        tx = x + (x2 - x) * b,
        ty = y1 + (y2 - y1) * b;
      line(ctx, xx, yy, tx, ty, color, 3.5);
      line(ctx, xx, yy, tx, ty, '#fff', 1);
      oval(ctx, tx, ty, 3.4, 3.4, color);
      if (f > 0.43) oval(ctx, x2, y2, 7 * inv, 7 * inv, '#fff8ce');
    } else if (type === 'burst') {
      const size = clamp(e.r * 1.45, 15, 60);
      for (let i = 0; i < 14; i++) {
        const a = i * 7.25,
          r = size * (0.52 + 0.44 * Math.sin(i * 61)) * f;
        const qx = x + Math.cos(a) * r,
          qy = y1 + Math.sin(a) * r - f * 15;
        const radius = (0.14 + f * 0.27) * size;
        oval(ctx, qx, qy, radius, radius, i % 3 === 0 ? '#4c4944a8' : f > 0.5 ? '#6c5f50aa' : '#f88528ca');
        if (f < 0.42) oval(ctx, qx, qy, radius * 0.66, radius * 0.66, '#fff5ad');
        line(ctx, qx, qy, qx + Math.sin(i) * 5, qy + 4, '#ffca58', 1.5);
      }
    } else if (type === 'income') {
      label(ctx, '+' + e.value, x, y - e.r - 16 - f * 24, '#ffe385', 14);
    } else {
      const r =
        type === 'ping' ? e.r + 9 + f * 21 : type === 'move' || type === 'attack' ? 6 + (1 - f) * 15 : e.r + f * 25;
      const color = type === 'attack' || type === 'ping' ? '#ff5446' : '#85fff1';
      oval(ctx, x, y, r, r * 0.52, null, '#101c2b77', 4);
      oval(ctx, x, y, r, r * 0.52, null, color, 2);
      for (const s of [-1, 1]) {
        line(ctx, x + r * s, y, x + (r + 6) * s, y, 'white', 1.5);
        line(ctx, x, y + r * 0.52 * s, x, y + (r * 0.52 + 4) * s, 'white', 1.5);
      }
    }
    ctx.restore();
  }
  preview(ctx, game, ui) {
    const type = ui.build,
      p = ui.pointer;
    const spec = types[type],
      r = spec.width * 0.44;
    const err = game.placement(0, type, p);
    const color = err ? '#ff5943' : '#70fff1';
    ctx.save();
    ctx.setLineDash([5, 5]);
    for (const u of game.actors) {
      if (u.team || !u.building || !active(u)) continue;
      oval(ctx, u.x, u.y, BUILD_RADIUS, BUILD_RADIUS, null, '#e8fcff69', 1.3);
    }
    ctx.setLineDash([]);
    const w = spec.width,
      h = (art[0][type].height * w) / art[0][type].width;
    if (spec.range) oval(ctx, p.x, p.y, spec.range, spec.range, color + '16', color + 'bd', 1);
    shape(
      ctx,
      [
        [p.x - r * 1.3, p.y],
        [p.x, p.y - r * 0.78],
        [p.x + r * 1.3, p.y],
        [p.x, p.y + r * 0.78],
      ],
      color + '6e',
      color,
      2
    );
    ctx.globalAlpha = 0.75;
    ctx.drawImage(art[0][type], p.x - w / 2, p.y - h * 0.76, w, h);
    ctx.globalAlpha = 1;
    label(ctx, err || spec.name, p.x, p.y + r * 0.8 + 15 / this.scale, color, 14 / this.scale);
    ctx.restore();
  }
  drawMini(game, ui) {
    const ctx = this.mini;
    ctx.drawImage(this.minimap, 0, 0);
    ctx.save();
    ctx.scale(600 / WIDTH, 400 / HEIGHT);
    for (const p of game.ore) {
      if (!p.stock) continue;
      shape(
        ctx,
        [
          [p.x, p.y - 16],
          [p.x + 16, p.y],
          [p.x, p.y + 16],
          [p.x - 16, p.y],
        ],
        '#ffd957',
        '#503009',
        3
      );
    }
    for (const u of game.actors) {
      if (!game.visible(u)) continue;
      const color = u.team ? '#ff4339' : '#54bbff';
      if (u.building) {
        const r = u.type === 'hq' ? 27 : u.type === 'tower' ? 13 : 19;
        ctx.lineWidth = 4;
        ctx.strokeStyle = u.team ? '#450c13' : '#0c3159';
        ctx.fillStyle = color;
        ctx.fillRect(u.x - r, u.y - r, r * 2, r * 2);
        ctx.strokeRect(u.x - r, u.y - r, r * 2, r * 2);
        if (u.type === 'hq') {
          line(ctx, u.x - 14, u.y, u.x + 14, u.y, '#fff', 7);
          line(ctx, u.x, u.y - 14, u.x, u.y + 14, '#fff', 7);
        }
      } else oval(ctx, u.x, u.y, 10, 10, ui.selected.has(u.id) ? '#f4fdff' : color, '#092233', 3);
    }
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#f8fce9';
    const x = Math.max(4, this.left),
      y = Math.max(4, this.top);
    ctx.strokeRect(
      x,
      y,
      Math.min(WIDTH - 4, this.left + this.w / this.scale) - x,
      Math.min(HEIGHT - 4, this.top + this.h / this.scale) - y
    );
    ctx.restore();
  }
  render(game, ui, dt) {
    const { ctx, dpr, scale } = this;
    this.elapsed += dt;
    const t = this.elapsed;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#10191f';
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.save();
    ctx.scale(scale, scale);
    ctx.translate(-this.left, -this.top);
    this.drawTerrain(ctx, t);
    for (const patch of game.ore) if (this.onScreen(patch, 55)) this.drawOre(ctx, patch, t);
    const actors = game.actors.filter(u => this.onScreen(u, 120) && game.visible(u)).sort((a, b) => a.y - b.y);
    for (const u of actors) {
      if (u.building) this.foundation(ctx, u);
      this.shadow(ctx, u);
    }
    for (const u of actors) {
      const selected = ui.selected.has(u.id);
      if (selected || ui.hover === u.id) this.ring(ctx, u, selected, ui.hover === u.id);
      if (!selected) continue;
      if (u.type === 'tower') {
        const r = types[u.type].range;
        oval(ctx, u.x, u.y, r, r, '#65dfff12', '#c4fff6c0', 1.25 / scale);
      }
      const goal = u.building ? u.rally : u.goal;
      if (goal && !u.target && (u.building || u.moving)) {
        ctx.setLineDash([4, 6]);
        if (ui.selected.size <= 5 || u.building) {
          let last = u;
          for (const next of u.building ? [goal] : u.path) {
            line(ctx, last.x, last.y, next.x, next.y, u.order === 'push' ? '#ffd2acbf' : '#e9ffffbf', 1.3 / scale);
            last = next;
          }
        }
        ctx.setLineDash([]);
        oval(ctx, goal.x, goal.y, 4, 2.5, u.order === 'push' ? '#ffd388' : '#64efff', '#1b424e', 1);
      }
    }
    for (const u of actors) this.drawUnit(ctx, u, t);
    for (const e of this.effects) {
      e.age += dt;
      if (e.age < e.life) this.drawEffect(ctx, e);
    }
    this.effects = this.effects.filter(e => e.age < e.life);
    for (const u of actors) this.health(ctx, u, ui.selected.has(u.id), ui.hover === u.id, game);
    if (ui.build && ui.pointer) this.preview(ctx, game, ui);
    ctx.restore();
    if (ui.box) {
      const { x, y, w, h } = ui.box;
      ctx.fillStyle = '#78deff25';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = '#bdffff';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, w, h);
    }
    this.minimapTime -= dt;
    if (this.minimapTime <= 0) {
      this.drawMini(game, ui);
      this.minimapTime = 0.1;
    }
  }
}
