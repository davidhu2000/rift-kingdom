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
  function project([x, y, z]) {
    const across = y * cr - z * sr,
      up = y * sr + z * cr,
      along = x * s + across * c;
    return [
      tileRadius + 2 * (x * c - across * s),
      tileRadius + 2 * (along * 0.7 - up * 0.714),
      2 * (along * 0.714 + up * 0.7),
    ];
  }
  const tile = renderModel(parts, project, tileSize, u.side, paint);
  const shadow = surface(80, 80),
    shade = shadow.getContext('2d');
  shade.drawImage(tile, 0, 0, 80, 80);
  shade.globalCompositeOperation = 'source-in';
  shade.fillStyle = '#07131b';
  shade.fillRect(0, 0, 80, 80);
  const frame = { tile, shadow, tails: vents.map(project), lamps: lamps?.map(project) };
  if (vehicleFrames.size > 144) vehicleFrames.delete(vehicleFrames.keys().next().value);
  vehicleFrames.set(key, frame);
  return frame;
}

function renderModel(parts, project, tileSize, side, paint) {
  const tile = surface(tileSize, tileSize),
    ctx = tile.getContext('2d');
  const pixels = ctx.createImageData(tileSize, tileSize),
    rgba = pixels.data;
  const z = new Float32Array(tileSize * tileSize).fill(-Infinity);
  for (const [color, A, B, C] of parts) {
    const [x, y, h] = project(A),
      [bx, by, bh] = project(B),
      [cx, cy, ch] = project(C);
    const dx = bx - x,
      dy = by - y,
      dz = bh - h,
      ex = cx - x,
      ey = cy - y,
      ez = ch - h;
    const det = dx * ey - dy * ex;
    if (Math.abs(det) < 0.02) continue;
    const left = Math.max(0, Math.floor(Math.min(x, bx, cx))),
      right = Math.min(tileSize - 1, Math.ceil(Math.max(x, bx, cx)));
    const top = Math.max(0, Math.floor(Math.min(y, by, cy))),
      bottom = Math.min(tileSize - 1, Math.ceil(Math.max(y, by, cy)));
    const nx = dy * ez - dz * ey,
      ny = dz * ex - dx * ez;
    const diffuse = (Math.sign(det) * (-0.51 * nx - 0.74 * ny + 0.44 * det)) / Math.hypot(nx, ny, det);
    const gloss = Math.max(0, diffuse) ** 18;
    const light = color === 0xffaf45 || color === 0x54ebff ? 1.25 : 0.71 + 0.43 * diffuse;
    const red = (color >> 16) * light + 46 * gloss,
      green = ((color >> 8) & 255) * light + 55 * gloss,
      blue = (color & 255) * light + 62 * gloss + 6;
    for (let py = top; py <= bottom; py++)
      for (let px = left; px <= right; px++) {
        const d = ((px - x) * ey - (py - y) * ex) / det,
          e = ((py - y) * dx - (px - x) * dy) / det;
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
  for (let i = tileSize; i < z.length - tileSize; i++)
    if (z[i] !== -Infinity) {
      const base = 4 * i;
      const gap = Math.max(z[i - 1], z[i + 1], z[i + tileSize], z[i - tileSize]) - z[i];
      const outer = Math.min(z[i - 1], z[i + 1], z[i + tileSize], z[i - tileSize]) === -Infinity;
      // Nearby higher surfaces shade the deck. Brighten edges facing the sky.
      const near = Math.max(z[i - 3], z[i - tileSize * 3], z[i - tileSize * 2 - 2]) - z[i];
      const ridge = z[i] - Math.min(z[i - 1], z[i - tileSize]);
      const light = outer ? 0.36 : gap > 4 ? 0.56 : near > 5 ? 0.73 : ridge > 2.2 ? 1.21 : 1;
      const grain = Math.imul(i ^ (i >>> 5), 0x77c9521d) >>> 28;
      for (let k = 0; k < 3; k++) rgba[base + k] = rgba[base + k] * light + grain * 0.63 - 4;
    }
  if (paint != null) paintArmy(rgba, side, paint);
  ctx.putImageData(pixels, 0, 0);
  return tile;
}
