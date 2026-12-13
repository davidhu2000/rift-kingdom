'use strict';

// Reuse mesh geometry and lit, depth-tested sprites across each fleet or squad.
const vehicleFrames = new Map();
function modelParts() {
  const parts = [];
  function deck(base, top, color, points, cap = color, taper = 0.9) {
    const low = points.map(([x, y]) => [x, y, base]);
    const mx = points.reduce((s, p) => s + p[0], 0) / points.length,
      my = points.reduce((s, p) => s + p[1], 0) / points.length;
    const high = points.map(([x, y]) => [mx + (x - mx) * taper, my + (y - my) * taper, top]);
    for (let i = 0; i < points.length; i++) {
      const j = (i + 1) % points.length;
      parts.push(
        [color, low[i], low[j], high[i]],
        [color, high[i], low[j], high[j]],
        [cap, [mx, my, top], high[i], high[j]]
      );
    }
  }
  function pod(x, y, length, width, z, h, color, cap = color, taper = 0.86) {
    const l = x - length / 2,
      r = x + length / 2,
      b = y + width / 2,
      t = y - width / 2,
      s = Math.min(length, width) * 0.21;
    deck(
      z,
      z + h,
      color,
      [
        [l + s, t],
        [r - s, t],
        [r, t + s],
        [r, b - s],
        [r - s, b],
        [l + s, b],
        [l, b - s],
        [l, t + s],
      ],
      cap,
      taper
    );
  }
  // A section is an axial position, radius, and color of the preceding band.
  function turn(x, y, z, axis, sections, count = 12) {
    let last;
    for (const [offset, radius, c] of sections) {
      const ring = [];
      for (let i = 0; i < count; i++) {
        const a = ((i + 0.5) * 2 * Math.PI) / count,
          b = Math.cos(a) * radius,
          d = Math.sin(a) * radius;
        ring.push(
          axis === 'x'
            ? [x + offset, y + b, z + d]
            : axis === 'y'
              ? [x + b, y + offset, z + d]
              : [x + b, y + d, z + offset]
        );
      }
      if (last)
        for (let i = 0; i < count; i++) {
          const j = (i + 1) % count;
          parts.push([c, last[i], last[j], ring[i]], [c, ring[i], last[j], ring[j]]);
        }
      last = ring;
    }
  }
  // Tapered square strut between two hinges. Keep the top facet facing up.
  function strut(a, b, width, tip, color, cap = color) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      run = Math.hypot(dx, dy),
      length = Math.hypot(run, dz);
    const x = run ? dx / run : 1,
      y = run ? dy / run : 0;
    function ring([cx, cy, cz], size) {
      return [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ].map(([u, v]) => [
        cx - size * (u * y + (v * x * dz) / length),
        cy + size * (u * x - (v * y * dz) / length),
        cz + (size * v * run) / length,
      ]);
    }
    const root = ring(a, width),
      end = ring(b, tip);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4,
        face = i ? color : cap;
      parts.push([face, root[i], root[j], end[i]], [face, end[i], root[j], end[j]]);
    }
    for (const box of [root, end]) parts.push([color, box[0], box[1], box[2]], [color, box[0], box[2], box[3]]);
  }
  return { parts, deck, pod, turn, strut };
}

// Store the hinges on the view, not the unit. Five poses share the tile cache.
function hingePose(f, open, dt) {
  const goal = open ? 1 : 0;
  if (!settings.motion || f.hinge == null) f.hinge = goal;
  f.hinge += clamp(goal - f.hinge, -dt * 2.4, dt * 2.4);
  return Math.round(f.hinge * 4);
}

const tileSize = 240,
  tileRadius = tileSize / 2;
function vehicleFrame(u, yaw, roll = 0, part = '') {
  const turn = ((Math.round((yaw * 16) / Math.PI) % 32) + 32) % 32,
    bank = Math.round(roll * 3);
  const paint = game?.options.colors?.[u.team];
  const key = u.type + part + '-' + u.side + '-' + turn + '-' + bank + '-' + (paint ?? '');
  if (vehicleFrames.has(key)) {
    const cached = vehicleFrames.get(key);
    vehicleFrames.delete(key);
    vehicleFrames.set(key, cached);
    return cached;
  }
  const {
    parts,
    vents = [],
    lamps,
  } = fixedWing(u)
    ? airframe(u.type, u.side)
    : rotorcraft(u)
      ? rotorModel(u.type, u.side, part)
      : u.domain === 'sea'
        ? fleetModel(u.type, u.side)
        : roverModel(u.type, u.side, part);
  const a = (turn * Math.PI) / 16,
    r = bank / 3;
  const c = Math.cos(a),
    s = Math.sin(a),
    cr = Math.cos(r),
    sr = Math.sin(r);
  function project([x, y, z], screen = []) {
    const across = y * cr - z * sr,
      up = y * sr + z * cr,
      along = x * s + across * c;
    screen[0] = tileRadius + 2 * (x * c - across * s);
    screen[1] = tileRadius + 2 * (along * 0.7 - up * 0.714);
    screen[2] = 2 * (along * 0.714 + up * 0.7);
    return screen;
  }
  const { tile } = renderModel(parts, project, tileSize, u.side, paint);
  const shadow = surface(80, 80),
    shade = shadow.getContext('2d');
  shade.drawImage(tile, 0, 0, 80, 80);
  shade.globalCompositeOperation = 'source-in';
  shade.fillStyle = '#07131b';
  shade.fillRect(0, 0, 80, 80);
  const frame = { tile, shadow, tails: vents.map(p => project(p)), lamps: lamps?.map(p => project(p)) };
  if (vehicleFrames.size > 144) vehicleFrames.delete(vehicleFrames.keys().next().value);
  vehicleFrames.set(key, frame);
  return frame;
}

// Reuse color and depth buffers. Only the finished canvas survives in a pose cache.
const modelBuffers = new Map();
function renderModel(parts, project, tileSize, side, paint, crop = false) {
  if (!modelBuffers.has(tileSize))
    modelBuffers.set(tileSize, { pixels: new ImageData(tileSize, tileSize), z: new Float32Array(tileSize * tileSize) });
  const { pixels, z } = modelBuffers.get(tileSize);
  const rgba = pixels.data;
  z.fill(-Infinity);
  rgba.fill(0);
  const a = [],
    b = [],
    c = [];
  let x0 = tileSize,
    y0 = tileSize,
    x1 = 0,
    y1 = 0;
  for (const triangle of parts) {
    const color = triangle[0];
    project(triangle[1], a);
    project(triangle[2], b);
    project(triangle[3], c);
    const x = a[0],
      y = a[1],
      h = a[2];
    const dx = b[0] - x,
      dy = b[1] - y,
      dz = b[2] - h,
      ex = c[0] - x,
      ey = c[1] - y,
      ez = c[2] - h;
    const det = dx * ey - dy * ex;
    if (Math.abs(det) < 0.02) continue;
    const left = Math.max(0, Math.ceil(Math.min(x, b[0], c[0]) - 0.02)),
      right = Math.min(tileSize - 1, Math.floor(Math.max(x, b[0], c[0]) + 0.02));
    const top = Math.max(0, Math.ceil(Math.min(y, b[1], c[1]) - 0.02)),
      bottom = Math.min(tileSize - 1, Math.floor(Math.max(y, b[1], c[1]) + 0.02));
    if (left > right || top > bottom) continue;
    x0 = Math.min(x0, left);
    y0 = Math.min(y0, top);
    x1 = Math.max(x1, right);
    y1 = Math.max(y1, bottom);
    const nx = dy * ez - dz * ey,
      ny = dz * ex - dx * ez;
    const diffuse = (Math.sign(det) * (-0.51 * nx - 0.74 * ny + 0.44 * det)) / Math.sqrt(nx * nx + ny * ny + det * det);
    const gloss = Math.max(0, diffuse) ** 18;
    const light = color === 0xffaf45 || color === 0x54ebff ? 1.25 : 0.71 + 0.43 * diffuse;
    const red = (color >> 16) * light + 46 * gloss,
      green = ((color >> 8) & 255) * light + 55 * gloss,
      blue = (color & 255) * light + 62 * gloss + 6;
    const inv = 1 / det;
    for (let py = top; py <= bottom; py++)
      for (let px = left; px <= right; px++) {
        const d = ((px - x) * ey - (py - y) * ex) * inv,
          e = ((py - y) * dx - (px - x) * dy) * inv;
        if (d < -0.001 || e < -0.001 || d + e > 1.001) continue;
        const index = py * tileSize + px,
          depth = h + d * dz + e * ez;
        if (depth < z[index]) continue;
        z[index] = depth;
        const i = index * 4;
        rgba[i] = red;
        rgba[i + 1] = green;
        rgba[i + 2] = blue;
        rgba[i + 3] = 255;
      }
  }
  // Fine silhouette and contact shading where hull sections overlap.
  const spread = Math.round(tileSize / 36);
  for (let i = Math.max(1, y0) * tileSize; i < Math.min(tileSize - 1, y1 + 1) * tileSize; i++)
    if (z[i] !== -Infinity) {
      const base = 4 * i;
      const gap = Math.max(z[i - 1], z[i + 1], z[i + tileSize], z[i - tileSize]) - z[i];
      const outer = Math.min(z[i - 1], z[i + 1], z[i + tileSize], z[i - tileSize]) === -Infinity;
      // Nearby higher surfaces shade the deck. Brighten edges facing the sky.
      const near = Math.max(z[i - 3], z[i - tileSize * 3], z[i - tileSize * 2 - 2]) - z[i];
      const ridge = z[i] - Math.min(z[i - 1], z[i - tileSize]);
      let light = outer ? 0.36 : gap > 4 ? 0.56 : near > 5 ? 0.73 : ridge > 2.2 ? 1.21 : 1;
      // Raised armor casts a wider soft shadow on the parts underneath it.
      if (crop && tileSize > 100) {
        const height = (0.828 * ((tileSize * 102) / 144 - i / tileSize) + 0.56 * z[i]) / tileSize;
        const cover = Math.max(z[i - spread * tileSize], z[i - spread * tileSize - spread], z[i - spread]) - z[i];
        light *= 0.83 + height * 0.36;
        if (cover > spread) light *= 1 - Math.min(0.27, ((cover - spread) * 0.05) / spread);
        if (!outer && gap < 1 && ridge > 1.5) light *= 1.14;
      }
      const grain = Math.imul(i ^ (i >>> 5), 0x77c9521d) >>> 28;
      for (let k = 0; k < 3; k++) rgba[base + k] = rgba[base + k] * light + grain * 0.63 - 4;
    }
  if (paint != null) paintArmy(rgba, side, paint);
  const tile = crop ? surface(x1 - x0 + 1, y1 - y0 + 1) : surface(tileSize, tileSize);
  tile.getContext('2d').putImageData(pixels, crop ? -x0 : 0, crop ? -y0 : 0);
  return { tile, x0, y0 };
}
