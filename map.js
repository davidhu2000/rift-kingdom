'use strict';

// Terrain, entity positions, and the camera all use the original map's pixel coordinates.
const WIDTH = 1536,
  HEIGHT = 1024,
  CELL = 8;
const COLS = WIDTH / CELL,
  ROWS = HEIGHT / CELL;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const indexAt = (x, y) => clamp(Math.floor(y / CELL), 0, ROWS - 1) * COLS + clamp(Math.floor(x / CELL), 0, COLS - 1);
const centerOf = i => ({ x: ((i % COLS) + 0.5) * CELL, y: (Math.floor(i / COLS) + 0.5) * CELL });

// Each cross section gives the left and right edges of the water at that height.
const banks = [
  [0, 736, 858],
  [82, 672, 792],
  [162, 708, 832],
  [226, 662, 822],
  [290, 664, 819],
  [391, 636, 780],
  [519, 725, 875],
  [642, 672, 811],
  [725, 685, 839],
  [842, 720, 855],
  [939, 656, 786],
  [1024, 610, 752],
];
const cliffs = [
  [
    [0, 0],
    [700, 0],
    [620, 73],
    [509, 65],
    [391, 28],
    [430, 118],
    [359, 219],
    [249, 195],
    [120, 106],
    [22, 176],
    [0, 139],
  ],
  [
    [0, 141],
    [100, 117],
    [226, 226],
    [224, 301],
    [57, 338],
    [0, 456],
  ],
  [
    [0, 581],
    [57, 631],
    [69, 743],
    [223, 808],
    [252, 891],
    [318, 944],
    [380, 859],
    [432, 878],
    [515, 1024],
    [0, 1024],
  ],
  [
    [882, 0],
    [1536, 0],
    [1536, 388],
    [1467, 305],
    [1439, 215],
    [1292, 158],
    [1192, 70],
    [1024, 42],
    [1000, 119],
    [875, 101],
  ],
  [
    [1536, 503],
    [1536, 1024],
    [925, 1024],
    [1004, 972],
    [1067, 884],
    [1161, 867],
    [1220, 732],
    [1339, 718],
    [1451, 635],
  ],
];
const outcrops = [
  [546, 203, 23, 21],
  [650, 154, 39, 28],
  [487, 39, 43, 22],
  [594, 892, 43, 32],
  [622, 991, 39, 36],
  [848, 941, 58, 33],
  [1133, 29, 58, 33],
  [1215, 203, 34, 24],
  [1402, 475, 42, 28],
  [1227, 663, 46, 35],
  [1150, 811, 33, 22],
  [1370, 789, 60, 48],
  [1490, 368, 25, 37],
  [1495, 572, 32, 43],
];
function inRiver(x, y) {
  const i = banks.findIndex(b => b[0] >= y);
  const [y0, l0, r0] = banks[Math.max(0, i - 1)],
    [y1, l1, r1] = banks[Math.max(0, i)];
  const t = (y - y0) / (y1 - y0 || 1);
  return x >= l0 + (l1 - l0) * t && x <= r0 + (r1 - r0) * t;
}
function inside(x, y, polygon) {
  let hit = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [ax, ay] = polygon[i],
      [bx, by] = polygon[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
}

const mesas = [
  [
    [0, 0],
    [1536, 0],
    [1536, 296],
    [1439, 216],
    [1322, 180],
    [1206, 184],
    [1156, 129],
    [968, 123],
    [842, 219],
    [812, 299],
    [760, 368],
    [682, 289],
    [648, 174],
    [554, 134],
    [436, 161],
    [362, 200],
    [159, 204],
    [0, 313],
  ],
  [
    [0, 742],
    [190, 863],
    [414, 885],
    [532, 871],
    [631, 794],
    [702, 652],
    [753, 618],
    [820, 702],
    [882, 868],
    [1067, 864],
    [1192, 788],
    [1305, 820],
    [1536, 661],
    [1536, 1024],
    [0, 1024],
  ],
];
const maps = {
  valley: {
    name: 'Twin Crossing',
    description: 'Two bridges and rich crystal fields behind each base.',
    deposits: [
      [110, 668],
      [475, 788],
      [465, 175],
      [1388, 291],
      [1065, 741],
      [1044, 175],
    ],
  },
  basin: {
    name: 'Red Basin',
    description: 'An open canyon with two contested crystal fields in the pass.',
    deposits: [
      [110, 668],
      [691, 407],
      [1388, 291],
      [845, 581],
    ],
  },
};
function makeTerrain(map) {
  return Uint8Array.from({ length: COLS * ROWS }, (_, i) => {
    const { x, y } = centerOf(i);
    if (x < 16 || x > WIDTH - 16 || y < 16 || y > HEIGHT - 16) return 1;
    if (map === 'basin') return Number(mesas.some(p => inside(x, y, p)));
    if (inRiver(x, y)) return (y >= 240 && y <= 274) || (y >= 680 && y <= 717) ? 2 : 1;
    return Number(
      cliffs.some(p => inside(x, y, p)) ||
        outcrops.some(([cx, cy, w, h]) => ((x - cx) / w) ** 2 + ((y - cy) / h) ** 2 < 1)
    );
  });
}

// Search storage is shared between orders. Only structures change walkability.
class Navigation {
  constructor(map) {
    const terrain = (this.terrain = makeTerrain(map));
    this.blocked = new Uint8Array(terrain.length);
    this.parent = new Int32Array(terrain.length);
    this.queue = new Int32Array(terrain.length);
    this.version = 0;
  }
  rebuild(buildings, ore) {
    const { terrain } = this;
    for (let i = 0; i < terrain.length; i++) this.blocked[i] = terrain[i] === 1;
    for (const obj of [...buildings, ...ore]) {
      if (obj.hp <= 0 || obj.stock <= 0) continue;
      const rx = obj.radius + 6,
        ry = obj.radius * 0.67 + 6;
      for (let y = obj.y - ry - CELL; y <= obj.y + ry + CELL; y += CELL) {
        for (let x = obj.x - rx - CELL; x <= obj.x + rx + CELL; x += CELL) {
          const i = indexAt(x, y),
            p = centerOf(i);
          if (((p.x - obj.x) / rx) ** 2 + ((p.y - obj.y) / ry) ** 2 <= 1) this.blocked[i] = 1;
        }
      }
    }
    this.version++;
  }
  free(x, y) {
    return x >= 0 && y >= 0 && x < WIDTH && y < HEIGHT && !this.blocked[indexAt(x, y)];
  }
  nearest(x, y) {
    const here = indexAt(x, y);
    if (!this.blocked[here]) return here;
    const col = here % COLS,
      row = Math.floor(here / COLS);
    for (let r = 1; r < Math.max(COLS, ROWS); r++) {
      let best = -1,
        score = Infinity;
      for (let a = -r; a <= r; a++) {
        for (const edge of [-r, r]) {
          for (const [dx, dy] of [
            [a, edge],
            [edge, a],
          ]) {
            const xx = col + dx,
              yy = row + dy,
              i = yy * COLS + xx;
            if (xx < 0 || yy < 0 || xx >= COLS || yy >= ROWS || this.blocked[i]) continue;
            const d = (xx * CELL + 4 - x) ** 2 + (yy * CELL + 4 - y) ** 2;
            if (d < score) {
              best = i;
              score = d;
            }
          }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  clear(a, b) {
    // Visit every cell crossed by the segment, even if it just clips a corner.
    let i = indexAt(a.x, a.y);
    const end = indexAt(b.x, b.y),
      dx = b.x - a.x,
      dy = b.y - a.y;
    const sx = Math.sign(dx),
      sy = Math.sign(dy) * COLS;
    const tx = CELL / Math.abs(dx),
      ty = CELL / Math.abs(dy);
    let x = dx ? ((Math.floor(a.x / CELL) + (dx > 0)) * CELL - a.x) / dx : Infinity;
    let y = dy ? ((Math.floor(a.y / CELL) + (dy > 0)) * CELL - a.y) / dy : Infinity;
    while (i !== end) {
      if (Math.floor(i / COLS) === Math.floor(end / COLS) || (i % COLS !== end % COLS && x < y)) {
        i += sx;
        x += tx;
      } else {
        i += sy;
        y += ty;
      }
      if (this.blocked[i]) return false;
    }
    return true;
  }
  path(from, to) {
    const start = this.nearest(from.x, from.y),
      end = this.nearest(to.x, to.y);
    if (start < 0 || end < 0) return [];
    const goal = this.free(to.x, to.y) ? { x: to.x, y: to.y } : centerOf(end);
    if (this.clear(from, goal)) return [goal];
    const { parent, queue, blocked } = this;
    parent.fill(-1);
    queue[0] = start;
    parent[start] = start;
    let tail = 1,
      closest = start,
      best = Infinity;
    for (let head = 0; head < tail; head++) {
      const i = queue[head];
      if (i === end) {
        closest = i;
        break;
      }
      const score = ((i % COLS) - (end % COLS)) ** 2 + (Math.floor(i / COLS) - Math.floor(end / COLS)) ** 2;
      if (score < best) {
        best = score;
        closest = i;
      }
      for (let dy = -COLS; dy <= COLS; dy += COLS) {
        for (let dx = -1; dx <= 1; dx++) {
          const n = i + dx + dy;
          if (blocked[n] || parent[n] !== -1 || blocked[i + dx] || blocked[i + dy]) continue;
          parent[n] = i;
          queue[tail++] = n;
        }
      }
    }
    const points = [];
    for (let i = closest; i !== start; i = parent[i]) points.push(centerOf(i));
    if (closest === end) points[0] = goal;
    const route = [];
    let last = from;
    for (let i = points.length - 1; i >= 0;) {
      while (i > 0 && this.clear(last, points[i - 1])) i--;
      route.push((last = points[i--]));
    }
    return route;
  }
}
