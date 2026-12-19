'use strict';

const $ = id => document.getElementById(id);
const rects = {
  hq: [12, 2, 401, 409],
  plant: [421, 13, 406, 397],
  barracks: [839, 58, 411, 344],
  refinery: [6, 420, 409, 396],
  factory: [415, 417, 425, 407],
  relay: [867, 406, 375, 425],
  tower: [27, 833, 346, 409],
  ore: [419, 850, 403, 383],
  pine: [838, 846, 413, 399],
};
const unitRects = {
  ranger: [
    [41, 46, 246, 302],
    [44, 397, 246, 302],
  ],
  strider: [
    [339, 2, 360, 350],
    [353, 354, 360, 350],
  ],
  skimmer: [
    [730, 64, 326, 258],
    [732, 421, 326, 258],
  ],
  vanguard: [
    [19, 726, 324, 320],
    [16, 1076, 324, 320],
  ],
  harvester: [
    [343, 705, 368, 338],
    [347, 1060, 368, 338],
  ],
  wisp: [
    [725, 743, 352, 292],
    [725, 1082, 352, 292],
  ],
};
function surface(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
const art = [{}, {}, {}];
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
  if (type === 'hero') return castPortrait(canvas, game.teams[owner].commander);
  const image =
      owner == null ? (side === 2 ? bannerPortrait(type) : art[side][type]) : view.paint(art[side][type], side, owner),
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
  shanhe: 'assets/shanhe.png',
  specialists: 'assets/specialists.png',
  effects: 'assets/effects.png',
  props: 'assets/props.png',
  landmarks: 'assets/landmarks.png',
  ground: 'assets/ground.png',
  medals: 'assets/medals.png',
  frontier: 'assets/frontier.png',
  cast: 'assets/cast.png',
  captains: 'assets/captains.png',
  dawn: 'assets/dawn.png',
  union: 'assets/union.png',
  directorate: 'assets/directorate.png',
  raid: 'assets/raid.png',
  atoll: 'assets/atoll.png',
  hollow: 'assets/hollow.png',
  jianmen: 'assets/jianmen.png',
  embervein: 'assets/embervein.png',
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
      [4, 0, 417, 407],
      [422, 43, 407, 362],
      [830, 31, 424, 371],
      [3, 412, 409, 413],
      [412, 433, 430, 391],
      [843, 413, 409, 419],
      [13, 839, 383, 403],
      [402, 843, 428, 392],
      [831, 835, 423, 419],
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
      [31, 3, 262, 346],
      [320, 2, 403, 349],
      [725, 7, 360, 342],
      [42, 353, 262, 346],
      [320, 352, 403, 349],
      [718, 356, 360, 342],
      [3, 720, 344, 325],
      [347, 700, 380, 347],
      [730, 709, 354, 334],
      [6, 1078, 347, 325],
      [353, 1062, 380, 347],
      [730, 1069, 354, 334],
    ]
  );
  atlas(
    0,
    pictures.industry,
    ['lab', 'dock', 'hangar', 'nexus', 'antiair', 'bunker'],
    [
      [8, 2, 306, 301],
      [314, 2, 311, 308],
      [626, 2, 314, 311],
      [942, 8, 309, 301],
      [16, 624, 284, 308],
      [310, 648, 315, 265],
    ]
  );
  atlas(
    1,
    pictures.industry,
    ['hangar', 'nexus', 'antiair', 'bunker'],
    [
      [0, 310, 314, 314],
      [315, 313, 317, 309],
      [634, 316, 302, 303],
      [939, 318, 315, 294],
    ]
  );
  const shanhe = ['sunwell', 'loom', 'lantern', 'kite', 'ox', 'qilin', 'clinic', 'foundry', 'garden'];
  atlas(0, pictures.shanhe, shanhe, [
    [30, 1, 375, 423],
    [425, 0, 446, 423],
    [943, 2, 226, 425],
    [29, 439, 392, 334],
    [421, 427, 410, 368],
    [850, 477, 394, 265],
    [12, 797, 394, 415],
    [415, 801, 420, 415],
    [836, 797, 418, 418],
  ]);
  for (const name of shanhe) art[1][name] = art[0][name];
  art[0].district = art[1].district = art[0].clinic;
  delete pictures.shanhe;
  for (const side of [0, 1]) {
    atlas(
      side,
      pictures.raid,
      ['tidemother', 'crown', 'tidal', 'shard'],
      [
        [8, 0, 747, 475],
        [775, 8, 756, 462],
        [222, 480, 326, 544],
        [916, 480, 470, 532],
      ]
    );
    atlas(
      side,
      pictures.specialists,
      ['prism', 'rig', 'mirage', 'gate', 'aegir', 'leech', 'manta', 'forge'],
      [
        [14, 13, 422, 420],
        [455, 13, 429, 423],
        [904, 50, 401, 363],
        [1346, 0, 414, 429],
        [3, 469, 457, 392],
        [465, 454, 419, 415],
        [892, 448, 431, 405],
        [1330, 449, 441, 419],
      ]
    );
    atlas(
      side,
      pictures.industry,
      ['wall', 'uplink', 'pump', 'house', 'depot', 'crate'],
      [
        [632, 661, 307, 243],
        [954, 626, 294, 311],
        [4, 944, 313, 300],
        [318, 922, 297, 330],
        [617, 941, 337, 311],
        [960, 975, 278, 271],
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
            [24, 5, 288, 330],
            [361, 39, 361, 296],
            [722, 0, 372, 332],
            [1099, 5, 349, 329],
            [16, 366, 330, 304],
            [357, 411, 378, 225],
            [734, 376, 363, 286],
            [1105, 338, 331, 358],
            [2, 745, 352, 285],
            [356, 698, 367, 373],
            [
              723,
              754,
              368,
              283,
              [
                [723, 754],
                [1091, 754],
                [1091, 879],
                [1045, 1037],
                [723, 1037],
              ],
            ],
            [
              1073,
              718,
              369,
              328,
              [
                [1073, 1046],
                [1073, 912],
                [1120, 718],
                [1442, 718],
                [1442, 1046],
              ],
            ],
          ]
        : [
            [14, 1, 310, 320],
            [372, 30, 340, 310],
            [730, 18, 359, 291],
            [1089, 4, 359, 310],
            [4, 397, 354, 239],
            [358, 411, 370, 202],
            [729, 384, 359, 278],
            [1105, 358, 321, 339],
            [2, 740, 357, 295],
            [359, 724, 364, 333],
            [724, 761, 362, 270],
            [1087, 734, 359, 314],
          ]
    );
  }
  atlas(
    0,
    pictures.landmarks,
    ['valley', 'basin', 'sound', 'frost', 'junction', 'caldera', 'atoll', 'hollow'],
    [
      [5, 12, 431, 420],
      [448, 2, 431, 435],
      [894, 62, 420, 354],
      [1341, 33, 425, 390],
      [9, 436, 419, 440],
      [443, 454, 432, 424],
      [889, 459, 440, 406],
      [1335, 458, 436, 406],
    ]
  );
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
      'terrace',
      'bazaar',
      'lift',
      'lamp',
      'tanks',
      'boxes',
      'conduit',
    ],
    [
      [5, 24, 304, 279],
      [318, 2, 306, 300],
      [631, 73, 300, 218],
      [951, 5, 290, 303],
      [8, 316, 295, 297],
      [313, 345, 306, 261],
      [633, 312, 306, 296],
      [953, 313, 292, 299],
      [4, 619, 310, 311],
      [315, 634, 315, 280],
      [631, 642, 301, 272],
      [939, 619, 315, 313],
      [59, 935, 194, 307],
      [317, 942, 303, 292],
      [635, 969, 297, 255],
      [944, 963, 305, 255],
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
  art[2] = { ...art[1], ...bannerBuildings() };
  art[0].market = art[1].market = art[2].market;
  for (const type of privateerTypes) {
    const u = { type, side: 2, team: -1 },
      photo = surface(tileSize, tileSize),
      ctx = photo.getContext('2d');
    ctx.drawImage(vehicleFrame(u, 0.62).tile, 0, 0);
    if (rotatingCab(u)) ctx.drawImage(vehicleFrame(u, 0.62, 0, 'upper').tile, 0, 0);
    art[2][type] = photo;
  }
  for (const bank of art) bank.redoubt = bank.tower;
  delete pictures.raid;
  delete pictures.props;
  delete pictures.landmarks;
  delete pictures.ground;
  delete pictures.specialists;
  delete pictures.effects;
  for (const side of [0, 1, 2]) {
    art[side].hideout = hideoutArt(side);
    // A captured workshop or defense can change hands during play.
    for (const type of [...specialistWorks, ...specialistDefenses]) art[side][type] = specialistBuildingArt(type, side);
    for (const type of specialistVehicles)
      if (side === 2 || inRoster(type, side)) art[side][type] = specialistVehiclePortrait(type, side);
    for (const type of specialistWingTypes)
      if (inRoster(type, side)) art[side][type] = specialistWingPortrait(type, side);
  }
  for (const type of clanVehicles) art[2][type] = clanPortrait(type);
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
const bannerPortraits = new Map();
function bannerPortrait(type) {
  if (!bannerPortraits.has(type)) bannerPortraits.set(type, paintedSprite(art[2][type], 2, 3));
  return bannerPortraits.get(type);
}
function castPortrait(canvas, index) {
  if (index < 6) frameImage(canvas, 'cast', index, 3, 2);
  else frameImage(canvas, 'captains', index - 6, 3, 1);
}
function drawAssets(root = document) {
  for (const c of root.querySelectorAll('canvas[data-picture]')) {
    const [name, index = 0] = c.dataset.picture.split(' ');
    if (name === 'cast') castPortrait(c, +index);
    else if (name === 'commander') commanderPortrait(c, +index);
    else if (name === 'medals') frameImage(c, name, +index, 4, 3);
    else if (name === 'mission' && +index === 0) frameImage(c, 'dawn');
    else if (name === 'mission') frameImage(c, +index < 4 ? 'union' : 'directorate', +index % 4, 2, 2);
    else frameImage(c, name);
  }
  for (const c of root.querySelectorAll('canvas[data-sprite]')) {
    const [type, side = 0, owner] = c.dataset.sprite.split(' ');
    portrait(c, types[type]?.icon || type, +side, owner);
  }
}
