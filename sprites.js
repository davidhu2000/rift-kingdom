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
const art = [{}, {}];
const armyHues = armyPalette.map(([, hex]) => {
  const rgb = hex
    .slice(1)
    .match(/../g)
    .map(x => parseInt(x, 16));
  const low = Math.min(...rgb),
    range = Math.max(...rgb) - low;
  return rgb.map(x => (x - low) / range);
});
// Replace the saturated faction paint and preserve the original shading.
function paintArmy(pixels, side, index) {
  const hue = armyHues[index];
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    const base = pixels[i + (side ? 0 : 2)],
      green = pixels[i + 1],
      other = pixels[i + (side ? 2 : 0)],
      strength = base - Math.max(green, other);
    if (strength <= 9) continue;
    const shade = Math.min(other, green),
      chroma = base - shade,
      mix = Math.min(1, (strength - 9) / 24, 5 * (strength / chroma - (side ? 0.5 : 0.32)));
    if (mix <= 0) continue;
    for (let c = 0; c < 3; c++) pixels[i + c] += mix * (shade + chroma * hue[c] - pixels[i + c]);
  }
}
function paintedSprite(image, side, index) {
  const copy = surface(image.width, image.height),
    ctx = copy.getContext('2d');
  ctx.drawImage(image, 0, 0);
  let pixels;
  try {
    pixels = ctx.getImageData(0, 0, copy.width, copy.height);
  } catch (error) {
    // Some browsers restrict canvas readback for an unbundled file:// checkout.
    if (error.name === 'SecurityError') return image;
    throw error;
  }
  paintArmy(pixels.data, side, index);
  ctx.putImageData(pixels, 0, 0);
  return copy;
}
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
function portrait(canvas, type, side = 0, owner) {
  const image = owner == null ? art[side][type] : view.paint(art[side][type], side, owner),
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

const assetFiles = {
  specialists: 'assets/specialists.png',
  effects: 'assets/effects.png',
  props: 'assets/props.png',
  ground: 'assets/ground.png',
  medals: 'assets/medals.png',
  frontier: 'assets/frontier.png',
  cast: 'assets/cast.png',
  union: 'assets/union.png',
  directorate: 'assets/directorate.png',
  raid: 'assets/raid.png',
  atoll: 'assets/atoll.png',
  hollow: 'assets/hollow.png',
  valley: 'assets/valley.png',
  basin: 'assets/basin.png',
  junction: 'assets/junction.png',
  sound: 'assets/sound.png',
  frost: 'assets/frost.png',
  caldera: 'assets/caldera.png',
  buildings: 'assets/structures.png',
  units: 'assets/units.png',
  ember: 'assets/ember.png',
  legion: 'assets/legion.png',
  industry: 'assets/infrastructure.png',
  blue: 'assets/vanguard.png',
  red: 'assets/furnace.png',
};
const pictures = {};
function sprite(image, [x, y, w, h, outline]) {
  const frame = surface(w, h),
    ctx = frame.getContext('2d');
  // Some diagonal silhouettes share a rectangular crop with their neighbors.
  if (outline) {
    ctx.beginPath();
    for (const [a, b] of outline) ctx.lineTo(a - x, b - y);
    ctx.closePath();
    ctx.clip();
  }
  ctx.drawImage(image, x, y, w, h, 0, 0, w, h);
  return frame;
}
function atlas(side, image, names, crops) {
  names.forEach((name, i) => {
    art[side][name] = sprite(image, crops[i]);
  });
}
async function loadArt() {
  const all = Object.entries(assetFiles);
  let count = 0;
  await Promise.all(
    all.map(async ([name, src]) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      pictures[name] = image;
      $('boot-progress').style.width = (++count * 100) / all.length + '%';
    })
  );
  for (const [name, box] of Object.entries(rects)) art[0][name] = sprite(pictures.buildings, box);
  for (const [name, [front, back]] of Object.entries(unitRects)) {
    art[0][name] = sprite(pictures.units, front);
    art[0][name + 'Back'] = sprite(pictures.units, back);
  }
  atlas(
    1,
    pictures.ember,
    ['hq', 'plant', 'barracks', 'refinery', 'factory', 'relay', 'tower', 'lab', 'dock'],
    [
      [5, 2, 412, 402],
      [428, 54, 400, 340],
      [839, 45, 414, 346],
      [1, 418, 409, 400],
      [415, 449, 424, 368],
      [842, 416, 408, 404],
      [31, 851, 355, 372],
      [411, 850, 415, 371],
      [836, 838, 415, 409],
    ]
  );
  atlas(
    1,
    pictures.legion,
    [
      'ranger',
      'strider',
      'skimmer',
      'rangerBack',
      'striderBack',
      'skimmerBack',
      'vanguard',
      'harvester',
      'wisp',
      'vanguardBack',
      'harvesterBack',
      'wispBack',
    ],
    [
      [49, 6, 238, 345],
      [343, 0, 372, 347],
      [729, 20, 357, 321],
      [63, 365, 222, 326],
      [351, 354, 357, 341],
      [737, 404, 343, 267],
      [2, 726, 357, 325],
      [362, 709, 363, 344],
      [739, 723, 347, 315],
      [2, 1095, 359, 330],
      [366, 1089, 360, 330],
      [735, 1110, 350, 288],
    ]
  );
  atlas(
    0,
    pictures.industry,
    ['lab', 'dock', 'hangar', 'nexus', 'antiair', 'bunker'],
    [
      [5, 0, 311, 304],
      [316, 9, 312, 301],
      [631, 0, 312, 316],
      [946, 5, 305, 304],
      [19, 630, 281, 295],
      [309, 666, 319, 246],
    ]
  );
  atlas(
    1,
    pictures.industry,
    ['hangar', 'nexus', 'antiair', 'bunker'],
    [
      [0, 310, 314, 314],
      [315, 310, 312, 309],
      [628, 318, 306, 293],
      [937, 314, 317, 295],
    ]
  );
  for (const side of [0, 1]) {
    atlas(
      side,
      pictures.raid,
      ['tidemother', 'crown', 'tidal', 'shard'],
      [
        [0, 0, 766, 475],
        [787, 0, 736, 489],
        [178, 500, 429, 514],
        [925, 501, 465, 506],
      ]
    );
    atlas(
      side,
      pictures.specialists,
      ['prism', 'rig', 'mirage', 'gate', 'aegir', 'leech', 'manta', 'forge'],
      [
        [6, 20, 432, 405],
        [457, 13, 420, 416],
        [888, 42, 397, 350],
        [1317, 9, 452, 418],
        [1, 457, 449, 399],
        [451, 454, 427, 407],
        [883, 444, 433, 400],
        [1320, 441, 454, 420],
      ]
    );
    atlas(
      side,
      pictures.industry,
      ['wall', 'uplink', 'pump', 'house', 'depot', 'crate'],
      [
        [640, 667, 291, 236],
        [953, 628, 295, 307],
        [1, 951, 320, 296],
        [329, 929, 275, 325],
        [612, 946, 340, 300],
        [972, 975, 255, 257],
      ]
    );
    art[side].bridge = art[side].wall;
    atlas(
      side,
      side ? pictures.red : pictures.blue,
      [
        'engineer',
        'spy',
        'siege',
        'carrier',
        'fighter',
        'bomber',
        'dropship',
        'titan',
        'cutter',
        'cruiser',
        'sub',
        'builder',
      ],
      side
        ? [
            [19, 6, 299, 331],
            [401, 32, 310, 306],
            [723, 10, 362, 332],
            [1090, 9, 358, 307],
            [10, 349, 339, 336],
            [357, 386, 385, 256],
            [740, 354, 354, 297],
            [1099, 339, 335, 348],
            [3, 706, 357, 333],
            [
              361,
              686,
              368,
              360,
              [
                [361, 686],
                [729, 686],
                [729, 916],
                [696, 1046],
                [361, 1046],
              ],
            ],
            [
              720,
              721,
              372,
              303,
              [
                [746, 721],
                [1092, 721],
                [1092, 889],
                [1066, 1024],
                [720, 1024],
                [720, 894],
              ],
            ],
            [1090, 699, 357, 340],
          ]
        : [
            [5, 12, 314, 345],
            [352, 27, 355, 329],
            [727, 1, 331, 350],
            [1066, 3, 382, 344],
            [5, 370, 357, 302],
            [364, 403, 364, 243],
            [728, 377, 374, 292],
            [1108, 354, 322, 342],
            [
              3,
              710,
              362,
              332,
              [
                [3, 710],
                [365, 710],
                [365, 910],
                [265, 1042],
                [3, 1042],
              ],
            ],
            [
              320,
              666,
              426,
              401,
              [
                [368, 666],
                [746, 666],
                [746, 864],
                [660, 1006],
                [660, 1067],
                [320, 1067],
                [320, 956],
                [368, 905],
              ],
            ],
            [
              690,
              716,
              395,
              337,
              [
                [750, 716],
                [1085, 716],
                [1085, 845],
                [1040, 907],
                [1040, 1053],
                [690, 1053],
                [690, 925],
                [750, 852],
              ],
            ],
            [
              1043,
              698,
              398,
              365,
              [
                [1092, 698],
                [1441, 698],
                [1441, 1063],
                [1043, 1063],
                [1043, 887],
                [1092, 816],
              ],
            ],
          ]
    );
  }
  atlas(
    0,
    pictures.props,
    [
      'oak',
      'fir',
      'bush',
      'rock',
      'palm',
      'cactus',
      'icepine',
      'ash',
      'cabin',
      'shed',
      'tent',
      'truck',
      'lamp',
      'tanks',
      'boxes',
      'blocks',
    ],
    [
      [8, 5, 303, 307],
      [331, 0, 280, 311],
      [637, 80, 300, 224],
      [950, 67, 298, 235],
      [12, 310, 297, 316],
      [322, 393, 296, 233],
      [620, 311, 310, 318],
      [954, 313, 292, 313],
      [7, 630, 309, 302],
      [329, 633, 280, 297],
      [619, 656, 322, 262],
      [948, 671, 305, 245],
      [64, 931, 199, 314],
      [314, 945, 296, 289],
      [625, 944, 318, 286],
      [939, 951, 314, 286],
    ]
  );
  atlas(
    0,
    pictures.ground,
    ['apron', 'slab', 'grate', 'tracks', 'grass', 'paving', 'crater', 'ruin', 'scrap'],
    [
      [11, 92, 413, 313],
      [436, 96, 390, 308],
      [849, 102, 384, 291],
      [6, 461, 409, 324],
      [422, 458, 403, 321],
      [835, 463, 411, 328],
      [7, 811, 404, 357],
      [417, 834, 409, 327],
      [840, 880, 405, 262],
    ]
  );
  atlas(
    0,
    pictures.effects,
    [
      'flash',
      'fireball',
      'embercloud',
      'soot',
      'smoke',
      'steam',
      'dust',
      'foam',
      'plasma',
      'starburst',
      'bubble',
      'flames',
    ],
    [
      [20, 13, 322, 334],
      [365, 6, 354, 349],
      [731, 9, 349, 344],
      [1090, 4, 352, 347],
      [12, 367, 344, 345],
      [365, 366, 355, 354],
      [730, 370, 353, 347],
      [1090, 361, 353, 352],
      [8, 725, 347, 353],
      [370, 730, 348, 347],
      [739, 736, 337, 335],
      [1094, 727, 346, 347],
    ]
  );
  delete pictures.raid;
  delete pictures.props;
  delete pictures.ground;
  delete pictures.specialists;
  delete pictures.effects;
  $('horizon').replaceChildren(pictures.frontier);
  for (const name of ['buildings', 'units', 'ember', 'legion', 'industry', 'blue', 'red']) delete pictures[name];
}
function frameImage(canvas, source, index = 0, columns = 1, rows = 1) {
  const image = pictures[source],
    ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  const cellW = image.width / columns,
    cellH = image.height / rows;
  const sw = Math.min(cellW - 2, ((cellH - 2) * w) / h),
    sh = (sw * h) / w;
  const sx = (index % columns) * cellW + (cellW - sw) / 2,
    sy = Math.floor(index / columns) * cellH + (cellH - sh) / 2;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, w, h);
}
function drawAssets(root = document) {
  for (const c of root.querySelectorAll('canvas[data-picture]')) {
    const [name, index = 0] = c.dataset.picture.split(' ');
    if (name === 'cast') frameImage(c, name, +index, 3, 2);
    else if (name === 'medals') frameImage(c, name, +index, 4, 3);
    else if (name === 'mission') frameImage(c, +index < 4 ? 'union' : 'directorate', +index % 4, 2, 2);
    else frameImage(c, name);
  }
  for (const c of root.querySelectorAll('canvas[data-sprite]')) {
    const [type, side = 0, owner] = c.dataset.sprite.split(' ');
    portrait(c, types[type]?.icon || type, +side, owner);
  }
}
