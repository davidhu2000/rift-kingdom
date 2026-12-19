'use strict';

// Map coordinates are authored at atlas resolution. Navigation and simulation use double that resolution.
const WIDTH = 3072,
  HEIGHT = 2048,
  CELL = 16;
const COLS = WIDTH / CELL,
  ROWS = HEIGHT / CELL;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
// Engines can disagree on the last bit of hypot and trigonometric functions.
// Keep the same precision on every host before paths or targets can diverge.
const length2D = (x, y) => Math.sqrt(x * x + y * y);
const quantize = n => Math.round(n * 1e9) / 1e9 || 0;
const simSin = a => quantize(Math.sin(a));
const simCos = a => quantize(Math.cos(a));
const simAngle = (y, x) => quantize(Math.atan2(y, x));
const dist = (a, b) => length2D(a.x - b.x, a.y - b.y);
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
function inRiver(x, y, banks) {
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

const worldPoint = ([x, y]) => ({ x: x * 2, y: y * 2 });
const soundCoast = [
  [0, 450, 1090],
  [75, 467, 1080],
  [132, 433, 986],
  [213, 489, 958],
  [275, 487, 992],
  [342, 546, 1010],
  [412, 530, 984],
  [493, 460, 951],
  [545, 443, 998],
  [606, 468, 1037],
  [664, 460, 1019],
  [733, 504, 1005],
  [810, 455, 1085],
  [875, 414, 1113],
  [920, 416, 1120],
  [975, 360, 1150],
  [1024, 355, 1158],
];
const iceCoast = [
  [425, 633, 635],
  [450, 566, 681],
  [498, 533, 919],
  [541, 499, 959],
  [586, 436, 1068],
  [631, 415, 1092],
  [695, 406, 1050],
  [749, 406, 1051],
  [791, 382, 1106],
  [873, 339, 1184],
  [1024, 245, 1265],
];
const atollCoast = [
  [0, 324, 666],
  [60, 338, 662],
  [140, 316, 683],
  [216, 337, 661],
  [344, 322, 665],
  [426, 326, 685],
  [500, 317, 671],
  [584, 329, 683],
  [650, 324, 659],
  [751, 320, 673],
  [814, 313, 659],
  [900, 335, 679],
  [987, 319, 685],
  [1070, 335, 662],
  [1144, 321, 672],
  [1250, 337, 661],
  [1340, 318, 668],
  [1410, 323, 677],
  [1536, 324, 667],
];
const maps = {
  valley: {
    name: 'Yunxi',
    description: 'Two repairable bridges link the terrace farms to the eastern grid.',
    weather: 'Breeze',
    spawns: [
      [285, 510],
      [1238, 461],
    ],
    teams: [
      [340, 328],
      [1178, 618],
      [313, 695],
      [1184, 300],
    ],
    deposits: [
      [123, 651],
      [482, 772],
      [475, 181],
      [1391, 296],
      [1065, 741],
      [1044, 175],
      [157, 366],
      [1377, 590],
    ],
    uplinks: [
      [895, 248],
      [610, 699],
    ],
    pumps: [
      [527, 450],
      [962, 563],
    ],
    bridges: [
      [743, 257],
      [759, 699],
    ],
    houses: [
      [547, 586],
      [978, 362],
    ],
    crates: [
      [562, 290],
      [972, 688],
      [889, 888],
      [573, 125],
    ],
  },
  basin: {
    name: 'Chisha',
    description: 'The canyon’s two central seams lie exposed on either side of the depot.',
    weather: 'Dust',
    spawns: [
      [292, 491],
      [1244, 492],
    ],
    teams: [
      [315, 340],
      [1220, 680],
      [315, 681],
      [1218, 344],
    ],
    deposits: [
      [130, 676],
      [693, 406],
      [1388, 302],
      [844, 580],
      [159, 307],
      [1375, 700],
      [539, 252],
      [973, 756],
    ],
    uplinks: [
      [655, 555],
      [873, 443],
    ],
    pumps: [
      [536, 653],
      [1008, 311],
    ],
    depots: [[765, 495]],
    crates: [
      [588, 378],
      [940, 606],
      [480, 776],
      [1028, 213],
    ],
  },
  sound: {
    name: 'Canglan',
    description: 'Two orbital ports share a reef uplink. Ferry engineers or fly them in.',
    weather: 'Sea mist',
    naval: true,
    islands: true,
    spawns: [
      [241, 478],
      [1283, 493],
    ],
    teams: [
      [253, 271],
      [1242, 729],
      [248, 727],
      [1243, 283],
    ],
    deposits: [
      [103, 660],
      [335, 139],
      [1405, 325],
      [1186, 830],
      [98, 293],
      [1397, 696],
      [341, 827],
      [1177, 171],
    ],
    uplinks: [
      [754, 495],
      [383, 577],
      [1095, 441],
    ],
    pumps: [
      [394, 345],
      [1141, 658],
    ],
    crates: [
      [354, 649],
      [1089, 540],
      [313, 901],
      [1115, 298],
    ],
  },
  frost: {
    name: 'Beichen',
    description: 'The ice road feeds the greenhouses. Outflank a blockade through the bay.',
    weather: 'Snow',
    naval: true,
    spawns: [
      [272, 505],
      [1258, 496],
    ],
    teams: [
      [328, 271],
      [1273, 652],
      [235, 647],
      [1208, 275],
    ],
    deposits: [
      [112, 613],
      [366, 178],
      [1410, 584],
      [1161, 186],
      [609, 197],
      [925, 324],
      [190, 316],
      [1368, 356],
    ],
    uplinks: [
      [704, 325],
      [861, 182],
    ],
    pumps: [
      [496, 325],
      [1034, 338],
    ],
    houses: [
      [609, 298],
      [911, 221],
    ],
    crates: [
      [555, 184],
      [936, 371],
      [368, 586],
      [1174, 629],
    ],
  },
  junction: {
    name: 'Tianjin Gate',
    description: 'Garrison the tenements above Meridian’s freight junction.',
    weather: 'Rain',
    spawns: [
      [311, 502],
      [1223, 506],
    ],
    teams: [
      [368, 306],
      [1162, 681],
      [376, 693],
      [1160, 307],
    ],
    deposits: [
      [207, 695],
      [556, 162],
      [1318, 317],
      [982, 849],
      [196, 319],
      [1317, 687],
      [974, 148],
      [542, 856],
    ],
    uplinks: [
      [779, 292],
      [765, 722],
      [766, 500],
    ],
    pumps: [
      [472, 500],
      [1058, 498],
    ],
    depots: [
      [768, 126],
      [761, 877],
    ],
    houses: [
      [571, 350],
      [940, 362],
      [579, 645],
      [947, 625],
      [188, 486],
      [1347, 478],
      [654, 475],
      [874, 527],
    ],
    crates: [
      [504, 260],
      [1034, 752],
      [542, 744],
      [1029, 235],
    ],
  },
  caldera: {
    name: 'Mount Kunlun',
    description: 'This vent powers the orbital grid. Circle it to reach both uplinks.',
    weather: 'Ashfall',
    spawns: [
      [330, 512],
      [1206, 512],
    ],
    teams: [
      [330, 308],
      [1206, 707],
      [330, 707],
      [1206, 308],
    ],
    deposits: [
      [159, 672],
      [518, 180],
      [1372, 312],
      [1018, 839],
      [170, 322],
      [1357, 713],
      [1005, 179],
      [511, 831],
    ],
    uplinks: [
      [768, 277],
      [768, 720],
    ],
    pumps: [
      [533, 512],
      [1008, 512],
    ],
    depots: [
      [306, 512],
      [1230, 512],
    ],
    crates: [
      [597, 326],
      [944, 698],
      [595, 688],
      [962, 318],
    ],
  },
  atoll: {
    name: 'Starfall Shoals',
    description: 'Cross from the glass gardens by air or sea to claim the island uplink.',
    weather: 'Golden tide',
    naval: true,
    islands: true,
    horizontal: true,
    spawns: [
      [496, 177],
      [1041, 824],
    ],
    teams: [
      [378, 190],
      [1165, 814],
      [1139, 185],
      [381, 816],
    ],
    deposits: [
      [196, 171],
      [633, 119],
      [894, 168],
      [1361, 214],
      [117, 788],
      [609, 836],
      [878, 900],
      [1292, 750],
    ],
    uplinks: [
      [758, 504],
      [765, 249],
      [770, 762],
    ],
    pumps: [
      [92, 241],
      [1434, 836],
    ],
    depots: [
      [1450, 161],
      [182, 882],
    ],
    crates: [
      [667, 502],
      [848, 498],
      [289, 281],
      [1209, 724],
      [1095, 261],
      [427, 716],
    ],
  },
  hollow: {
    name: 'Wuzhang',
    description: 'Hold the rim below the ruined observatory to cover both roads.',
    weather: 'Drifting spores',
    spawns: [
      [281, 476],
      [1241, 496],
    ],
    teams: [
      [313, 305],
      [1217, 656],
      [316, 657],
      [1213, 307],
    ],
    deposits: [
      [116, 343],
      [502, 241],
      [1077, 248],
      [1379, 352],
      [133, 590],
      [482, 734],
      [1027, 731],
      [1396, 573],
    ],
    uplinks: [
      [739, 171],
      [796, 814],
    ],
    pumps: [
      [444, 463],
      [1088, 508],
    ],
    depots: [
      [538, 574],
      [979, 389],
    ],
    crates: [
      [226, 238],
      [1316, 737],
      [601, 301],
      [937, 678],
      [757, 891],
      [760, 100],
    ],
  },
  // The painted floor outlines constrain land and hover formations.
  jianmen: {
    name: 'Sword Gate',
    description: 'One straight tunnel for ground forces. Hold the gate with siege guns or fly over the ridges to flank it.',
    weather: 'Jade lanterns',
    tunnel: true,
    floor: [
      [30, 112], [95, 49], [369, 49], [436, 98], [459, 201], [480, 236],
      [480, 394], [536, 450], [1000, 450], [1056, 394], [1056, 236],
      [1077, 201], [1100, 98], [1167, 49], [1441, 49], [1506, 112],
      [1506, 910], [1440, 979], [1165, 979], [1099, 913], [1075, 812],
      [1056, 779], [1056, 617], [1000, 561], [536, 561], [480, 617],
      [480, 779], [461, 812], [437, 913], [371, 979], [96, 979], [30, 910],
    ],
    spawns: [[255, 512], [1281, 512]],
    teams: [[255, 292], [1281, 732], [255, 732], [1281, 292]],
    deposits: [
      [111, 384], [1425, 640], [388, 168], [1148, 856],
      [111, 640], [1425, 384], [388, 856], [1148, 168],
    ],
    uplinks: [[768, 471]],
    pumps: [[429, 588], [1107, 588]],
    crates: [[506, 503], [673, 510], [251, 143], [1030, 503], [863, 510], [1285, 143]],
  },
  embervein: {
    name: 'Ember Vein',
    description: 'One winding ground route. Use the bends for cover or fly over the rock to strike behind enemy lines.',
    weather: 'Cinders',
    tunnel: true,
    floor: [
      [24, 111], [97, 45], [361, 45], [394, 62], [429, 126], [429, 224],
      [445, 260], [478, 281], [518, 288], [634, 288], [687, 302], [723, 321],
      [759, 355], [780, 398], [786, 435], [778, 530], [785, 568], [800, 592],
      [830, 611], [879, 627], [1020, 627], [1055, 617], [1076, 599], [1092, 567],
      [1070, 341], [1077, 250], [1094, 185], [1100, 124], [1147, 64], [1195, 43],
      [1435, 43], [1498, 92], [1511, 208], [1505, 887], [1475, 948], [1409, 982],
      [1162, 982], [1110, 926], [1082, 811], [1078, 742], [1053, 720], [1013, 711],
      [890, 713], [846, 706], [803, 695], [772, 676], [739, 646], [710, 603],
      [698, 547], [710, 444], [704, 412], [686, 390], [658, 374], [614, 361],
      [518, 361], [476, 368], [444, 391], [430, 424], [447, 534], [427, 764],
      [424, 864], [387, 953], [347, 982], [111, 982], [52, 940], [25, 878],
    ],
    spawns: [[225, 450], [1311, 536]],
    teams: [[225, 286], [1311, 700], [225, 700], [1311, 286]],
    deposits: [
      [98, 372], [1438, 614], [362, 146], [1174, 840],
      [98, 645], [1438, 341], [362, 840], [1174, 146],
    ],
    uplinks: [[759, 495]],
    depots: [[388, 407], [1148, 579]],
    crates: [[473, 318], [684, 345], [232, 140], [1063, 668], [824, 652], [1304, 846]],
  },
};
function terrainType(map, x, y) {
  if (x < 12 || x > 1524 || y < 12 || y > 1012) return 1;
  const ellipse = (cx, cy, w, h) => ((x - cx) / w) ** 2 + ((y - cy) / h) ** 2 < 1;
  switch (map) {
    case 'jianmen':
    case 'embervein':
      return Number(!inside(x, y, maps[map].floor));
    case 'valley':
      if (inRiver(x, y, banks)) return y >= 236 && y <= 279 ? 3 : y >= 677 && y <= 721 ? 4 : 2;
      return Number(cliffs.some(p => inside(x, y, p)) || outcrops.some(o => ellipse(...o)));
    case 'basin':
      return Number(mesas.some(p => inside(x, y, p)));
    case 'sound':
      if (ellipse(754, 495, 68, 38)) return 0;
      if (inRiver(x, y, soundCoast)) return 2;
      return Number(
        ellipse(0, 0, 236, 149) ||
          ellipse(1536, 0, 265, 168) ||
          ellipse(0, 1024, 198, 224) ||
          ellipse(1536, 1024, 244, 240)
      );
    case 'frost':
      if (y >= 425 && (inRiver(x, y, iceCoast) || ellipse(881, 493, 75, 65))) return 2;
      return Number(
        y < 69 ||
          ellipse(0, 0, 523, 151) ||
          ellipse(1536, 0, 603, 123) ||
          ellipse(0, 0, 174, 432) ||
          ellipse(1536, 0, 166, 442) ||
          ellipse(0, 1024, 262, 229) ||
          ellipse(1536, 1024, 294, 201)
      );
    case 'junction':
      return Number(
        y < 68 ||
          y > 943 ||
          x < 78 ||
          x > 1451 ||
          ellipse(0, 1024, 225, 259) ||
          ellipse(1536, 0, 344, 171) ||
          ellipse(1536, 1024, 166, 216)
      );
    case 'atoll':
      if (ellipse(759, 504, 141, 63)) return 0;
      if (inRiver(y, x, atollCoast)) return 2;
      return Number(
        y < 51 ||
          y > 969 ||
          ellipse(0, 0, 266, 148) ||
          ellipse(1304, 0, 283, 108) ||
          ellipse(125, 1024, 384, 117) ||
          ellipse(1442, 1024, 310, 132)
      );
    case 'hollow':
      return Number(
        y < 70 ||
          y > 934 ||
          x < 38 ||
          x > 1495 ||
          ellipse(759, 479, 194, 211) ||
          ellipse(0, 0, 206, 282) ||
          ellipse(1536, 0, 243, 275) ||
          ellipse(0, 1024, 301, 285) ||
          ellipse(1536, 1024, 239, 300)
      );
    case 'caldera':
      return Number(
        x < 61 ||
          x > 1463 ||
          y < 59 ||
          y > 925 ||
          ellipse(767, 484, 118, 88) ||
          ellipse(0, 0, 310, 204) ||
          ellipse(1536, 0, 252, 207) ||
          ellipse(0, 1024, 234, 244) ||
          ellipse(1536, 1024, 245, 235)
      );
  }
}
const terrainCache = new Map();
const landscapeFields = ['deposits', 'crates', 'uplinks', 'pumps', 'houses', 'depots', 'rocks', 'groves'];
const launchSlots = format => (format === 'duel' ? 2 : 4);
// Move four existing crystal fields toward the approaches in competitive play.
// The other four stay by the starting positions. Workshop coordinates are always preserved.
const richSites = {
  valley: { 1: [534, 818], 2: [607, 237], 4: [999, 788], 5: [989, 163] },
  basin: { 1: [693, 406], 3: [844, 580], 6: [539, 252], 7: [973, 756] },
  sound: { 1: [398, 103], 3: [1185, 916], 6: [370, 892], 7: [1077, 132] },
  frost: { 4: [609, 197], 5: [925, 324], 6: [475, 493], 7: [1021, 519] },
  junction: { 1: [601, 172], 3: [931, 842], 6: [934, 164], 7: [598, 852] },
  caldera: { 1: [564, 180], 3: [972, 839], 6: [971, 179], 7: [565, 831] },
  atoll: { 1: [710, 117], 2: [894, 168], 5: [609, 836], 6: [826, 907] },
  hollow: { 1: [548, 207], 2: [967, 232], 5: [548, 776], 6: [981, 778] },
  jianmen: { 2: [437, 417], 3: [1100, 742], 6: [437, 742], 7: [1099, 417] },
  embervein: { 2: [385, 137], 3: [1146, 840], 6: [388, 551], 7: [1145, 429] },
};
function landingPositions(o, arena = arenaFor(o)) {
  const points = o.format === 'duel' ? arena.spawns : arena.teams;
  const first = (o.position || 0) % points.length;
  return points.map((_, i) => points[first ^ i]);
}
function workshopFields(layout) {
  const fields = layout.deposits.map(worldPoint),
    starts = layout.starts.map(worldPoint),
    rich = {};
  for (const [i, field] of fields.entries()) {
    // Preserve authored sites. Moved or new fields earn the bonus away from spawn.
    const site = richSites[layout.map][i],
      original = site || maps[layout.map].deposits[i],
      unchanged = original && near(worldPoint(original), field, 0);
    if (unchanged && !site) continue;
    if (starts.every(s => !near(s, field, unchanged ? 360 : 480))) rich[i] = layout.deposits[i];
  }
  // Keep at least one standard field inside the workshop's 310 atlas-pixel home radius.
  for (const s of starts)
    if (!fields.some((f, i) => !rich[i] && near(s, f, 620))) delete rich[fields.indexOf(closest(s, fields))];
  return rich;
}
function arenaFor(o) {
  const arena = maps[o.map],
    layout = o.layout;
  if (o.mission != null || !layout || o.map !== layout.map || layout.starts.length !== launchSlots(o.format)) {
    if (!competitiveBattle(o)) return arena;
    const rich = richSites[o.map];
    return { ...arena, deposits: arena.deposits.map((p, i) => rich[i] || p), rich };
  }
  const changes = Object.fromEntries(landscapeFields.map(k => [k, layout[k]]));
  changes[o.format === 'duel' ? 'spawns' : 'teams'] = layout.starts;
  if (competitiveBattle(o)) {
    const rich = workshopFields(layout);
    if (Object.keys(rich).length) changes.rich = rich;
  }
  return { ...arena, ...changes, name: layout.name, custom: true };
}
function makeTerrain(map) {
  if (!terrainCache.has(map))
    terrainCache.set(
      map,
      Uint8Array.from({ length: COLS * ROWS }, (_, i) => {
        const p = centerOf(i);
        return terrainType(map, p.x / 2, p.y / 2);
      })
    );
  return terrainCache.get(map);
}

// The terrain mask ignores structures so ground units can find the front
// of a barricade without cutting through rock. Aircraft normally ignore both.
const land = 1,
  sea = 2,
  hover = 4,
  terrainOnly = 8;
class Navigation {
  constructor(map, arena = maps[map], rulesVersion = gameOptions.rulesVersion) {
    this.tunnel = !!arena.tunnel;
    this.ceiling = this.tunnel && rulesVersion < 12; // Preserve 0.13.0 saves and replays.
    this.routeMask = { land, sea, hover, terrain: terrainOnly, air: this.ceiling ? terrainOnly : 0 };
    this.terrain = makeTerrain(map);
    if (arena.custom) {
      this.terrain = this.terrain.slice();
      for (const [cx, cy] of [...arena.rocks, ...arena.groves]) {
        for (let i = -4; i <= 4; i++)
          for (let j = -3; j <= 3; j++) {
            const off = indexAt(cx * 2 + i * CELL, cy * 2 + j * CELL),
              q = centerOf(off);
            if (((q.x - cx * 2) / 52) ** 2 + ((q.y - cy * 2) / 37) ** 2 < 1) this.terrain[off] = 1;
          }
      }
    }
    this.blocked = new Uint8Array(COLS * ROWS);
    this.cost = new Int32Array(COLS * ROWS);
    this.version = 0;
    this.routes = new Map();
    this.rebuild([], []);
  }
  rebuild(buildings, ore) {
    const broken = buildings.filter(u => u.type === 'bridge' && u.broken).map(u => u.crossing);
    const rock = land | sea | hover | terrainOnly;
    for (let i = 0; i < this.terrain.length; i++) {
      const t = this.terrain[i];
      this.blocked[i] = t === 1 ? rock : t === 2 || broken.includes(t) ? land : sea;
    }
    for (const u of buildings) if (u.span && u.hp > 0) shanhe.pave(this,u);
    for (const obj of [...buildings, ...ore]) {
      if (obj.span) continue;
      if (obj.type === 'bridge' || obj.hp <= 0 || obj.stock <= 0) continue;
      const rx = obj.radius + (obj.type === 'wall' ? 2 : 7),
        ry = obj.radius * 0.71 + 7;
      for (let y = obj.y - ry - CELL; y <= obj.y + ry + CELL; y += CELL)
        for (let x = obj.x - rx - CELL; x <= obj.x + rx + CELL; x += CELL) {
          const i = indexAt(x, y),
            p = centerOf(i);
          if (((p.x - obj.x) / rx) ** 2 + ((p.y - obj.y) / ry) ** 2 <= 1) this.blocked[i] |= land | sea | hover;
        }
    }
    this.version++;
    this.routes.clear();
  }
  free(x, y, domain = 'land') {
    return (
      x >= 10 && y >= 10 && x < WIDTH - 10 && y < HEIGHT - 10 && !(this.blocked[indexAt(x, y)] & this.routeMask[domain])
    );
  }
  nearest(x, y, domain = 'land', limit = COLS) {
    const cell = indexAt(x, y),
      mask = this.routeMask[domain];
    if (!(this.blocked[cell] & mask)) return cell;
    const cx = cell % COLS,
      cy = Math.floor(cell / COLS);
    for (let r = 1; r <= limit; r++) {
      let best = -1,
        score = Infinity;
      for (let dy = -r; dy <= r; dy++) {
        const b = cy + dy;
        if (b < 0 || b >= ROWS) continue;
        for (let dx = -r; dx <= r; dx += Math.abs(dy) === r ? 1 : r * 2) {
          const a = cx + dx,
            i = b * COLS + a;
          if (a < 0 || a >= COLS || this.blocked[i] & mask) continue;
          const d = ((a + 0.5) * CELL - x) ** 2 + ((b + 0.5) * CELL - y) ** 2;
          if (d < score) {
            best = i;
            score = d;
          }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  clearShot(a, b) {
    return !this.tunnel || (!this.ceiling && (a.domain === 'air' || b.domain === 'air')) || this.clear(a, b, 'terrain');
  }
  clear(a, b, domain, includeFace = false) {
    let i = indexAt(a.x, a.y);
    const end = indexAt(b.x, b.y),
      dx = b.x - a.x,
      dy = b.y - a.y;
    const sx = Math.sign(dx),
      sy = Math.sign(dy) * COLS,
      mask = this.routeMask[domain];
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
      if (this.blocked[i] & mask) return includeFace && i === end;
    }
    return true;
  }
  flow(end, mask) {
    const key = end * 16 + mask;
    if (this.routes.has(key)) return this.routes.get(key);
    const { cost, blocked } = this;
    // Bucketed Dijkstra keeps diagonal movement from creating long zigzags.
    const next = new Int16Array(blocked.length).fill(-1);
    const buckets = [[end], [], [], []];
    cost.fill(1e8);
    cost[end] = 0;
    next[end] = end;
    let queued = 1,
      distance = 0;
    while (queued) {
      const bucket = buckets[distance % 4];
      if (!bucket.length) {
        distance++;
        continue;
      }
      const i = bucket.pop();
      queued--;
      if (cost[i] !== distance) continue;
      for (let dy = -COLS; dy <= COLS; dy += COLS)
        for (let dx = -1; dx <= 1; dx++) {
          const n = i + dx + dy;
          const alt = distance + (dx && dy ? 3 : 2);
          if (cost[n] <= alt || (blocked[n] | blocked[i + dx] | blocked[i + dy]) & mask) continue;
          cost[n] = alt;
          next[n] = i;
          buckets[alt % 4].push(n);
          queued++;
        }
    }
    if (this.routes.size >= 84) this.routes.delete(this.routes.keys().next().value);
    this.routes.set(key, next);
    return next;
  }
  path(from, to, domain = 'land') {
    const dest = { x: clamp(to.x, 24, WIDTH - 24), y: clamp(to.y, 24, HEIGHT - 24) };
    if (domain === 'air' && !this.ceiling) return [dest];
    const start = this.nearest(from.x, from.y, domain),
      end = this.nearest(dest.x, dest.y, domain);
    if (start < 0 || end < 0) return [];
    const goal = this.free(dest.x, dest.y, domain) ? dest : centerOf(end);
    if (this.clear(from, goal, domain)) return [goal];

    // A formation shares one flow field. Trace both ends toward its center,
    // then smooth across the join so units fan out before the last turn.
    const mask = this.routeMask[domain],
      anchor = to.anchor;
    let via = anchor ? this.nearest(anchor.x, anchor.y, domain) : end;
    let next = this.flow(via, mask);
    if (via !== end && (next[start] < 0 || next[end] < 0)) {
      via = end;
      next = this.flow(end, mask);
    }
    if (next[start] < 0) {
      // A barricade can seal the only lane. Attack-move closes to firing
      // range on this side, then the breached wall invalidates the route.
      if (!this.tunnel || to.mode !== 'attackMove' || domain === 'air') return [];
      const corridor = this.flow(end, terrainOnly),
        accessible = this.flow(start, mask);
      let front = start;
      for (let i = start; i >= 0 && i !== end; i = corridor[i]) if (accessible[i] >= 0) front = i;
      return front === start ? [] : this.path(from, centerOf(front), domain);
    }
    const route = [],
      tail = [];
    let last = from,
      previous = start;
    const visit = i => {
      const p = i === end ? goal : centerOf(i);
      if (previous !== start && !this.clear(last, p, domain)) route.push((last = centerOf(previous)));
      previous = i;
    };
    for (let i = end; i !== via; i = next[i]) tail.push(i);
    for (let i = start; i !== via; i = next[i]) {
      if (via !== end && i !== start && this.clear(centerOf(i), goal, domain)) {
        visit(end);
        route.push(goal);
        return route;
      }
      visit(next[i]);
    }
    while (tail.length) visit(tail.pop());
    route.push(goal);
    return route;
  }
}
