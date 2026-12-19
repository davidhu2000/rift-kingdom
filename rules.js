'use strict';

const factions = [
  {
    name: 'Shanhe Works',
    short: 'Shanhe',
    color: '#5dd9ff',
    motto: 'Leave the keys with the people.',
    detail:
      'Chain Sun Kites across rivers, project walls and guns, and assemble a Jade Colossus from three machines. Route power to industry, shields or weapons.',
    bonus: 'Grid · Bridges · Machine fusion',
  },
  {
    name: 'Meridian Combine',
    short: 'Meridian',
    color: '#ff775c',
    motto: 'One grid. One seal.',
    detail:
      'Refit veteran tanks when the enemy changes tactics. Fit a wing on each Factory and overclock it for double output. Cool down before the line stalls.',
    bonus: 'Refits · Factory wings · Overclock',
  },
  {
    name: 'Nine Banners',
    short: 'Banners',
    color: '#ffcd59',
    motto: 'No charter. No chains.',
    detail:
      'Pack your Black Market and follow the fighting. Hire a clan, seize weakened vehicles and smuggle a squad past enemy defenses through a hidden outpost.',
    bonus: 'Mobile camps · Clans · Ambushes',
  },
];

const armyPalette = [
  ['Blue', '#5caaff'],
  ['Red', '#ff5e63'],
  ['Green', '#60eb8e'],
  ['Gold', '#ffde55'],
  ['Violet', '#bb91ff'],
  ['Orange', '#ff984a'],
  ['Pink', '#ff87d5'],
  ['Cyan', '#54ebef'],
];

const modes = {
  story: { label: 'Story', first: 125, period: 95, plan: 22, reserve: 1, size: 3, income: 0.78 },
  standard: { label: 'Standard', first: 82, period: 68, plan: 15, reserve: 2, size: 5, income: 1 },
  veteran: { label: 'Veteran', first: 58, period: 48, plan: 10, reserve: 3, size: 7, income: 1.15 },
  brutal: { label: 'Brutal', first: 41, period: 36, plan: 7, reserve: 3, size: 9, income: 1.38 },
};

const cooperative = mode => mode === 'survival' || mode === 'raid';
const rulesets = {
  conquest: ['Conquest', 'Destroy every enemy headquarters. Protect your own.'],
  control: [
    'Grid control',
    'Capture uplinks with engineers. The first alliance to bank 300 signal points wins. Each connected uplink scores one point a second.',
  ],
  elimination: [
    'Annihilation',
    'Remove every enemy base building and mobile constructor. Defenses and neutral sites do not count.',
  ],
  raid: [
    'Colossus raid',
    'Break two shield pylons and defeat the colossus before overload. Keep an allied headquarters online.',
  ],
  survival: ['Last stand', 'Face endless waves of stronger enemies. Keep at least one allied HQ standing.'],
};

const GRID_REACH = 440,
  GRID_RADIUS = 210,
  OX_RADIUS = 225;
const powerBuilding = side => (side ? 'plant' : 'sunwell');
const defaultSide = (o, seat) => (seat % 2 ? (o.side === 2 ? 0 : 1 - o.side) : o.side);
const isHeadquarters = u => u.type === 'hq' || u.type === 'caravan';
const worksResearch = ['mirrors', 'joinery', 'resonance'];
const worksUnits = ['kite', 'ox', 'qilin'];
const categories = {
  base: [
    'Construction',
    'structures',
    [
      'sunwell',
      'loom',
      'lantern',
      'plant',
      'market',
      'barracks',
      'refinery',
      'factory',
      'relay',
      'lab',
      'hangar',
      'dock',
      'nexus',
    ],
  ],
  works: ['Sky Loom', 'network', [...worksResearch, ...worksUnits]],
  market: ['Black Market', 'cash', ['corsair', 'chimera', 'ram', 'fox', 'barrage']],
  defense: ['Fortifications', 'hold', ['wall', 'tower', 'antiair', 'bunker', 'gate', 'forge']],
  infantry: ['Personnel', 'army', ['ranger', 'engineer', 'spy', 'strider']],
  motor: [
    'Vehicles',
    'unit',
    [
      'skimmer',
      'vanguard',
      'harvester',
      'wisp',
      'siege',
      'carrier',
      'builder',
      'titan',
      'prism',
      'rig',
      'aegir',
      'leech',
    ],
  ],
  air: ['Aircraft', 'air', ['fighter', 'bomber', 'dropship', 'mirage', 'manta']],
  fleet: ['Fleet', 'sea', ['cutter', 'cruiser', 'sub']],
  tech: ['Research', 'research', ['drills', 'optics', 'armor', 'servos', 'flux', 'mastery']],
};
const structures = [...categories.base[2], ...categories.defense[2]];
const troops = [
  ...worksUnits,
  ...categories.market[2],
  ...categories.infantry[2],
  ...categories.motor[2],
  ...categories.air[2],
  ...categories.fleet[2],
];
const techs = [...worksResearch, ...categories.tech[2]];
const MAX_QUEUE = 8,
  MAX_CAP = 90,
  BUILD_RADIUS = 320,
  STEP = 0.05;
const structure = (name, width, hp, cost, time, power, role, desc, spec = {}) => ({
  name,
  width,
  hp,
  cost,
  time,
  power,
  role,
  desc,
  building: true,
  ...spec,
});
const troop = (name, ember, source, width, hp, cost, time, speed, role, desc, spec = {}) => ({
  name,
  ember,
  source,
  width,
  hp,
  cost,
  time,
  speed,
  role,
  desc,
  ...spec,
});
const types = {
  redoubt: structure(
    'Pocket Fort',
    64,
    785,
    0,
    0,
    0,
    'Temporary gun tower',
    'Shen Zhao’s self-powered turret. Retracts after 30 seconds.',
    { defense: true, damage: 43, range: 192, delay: 0.94, faction: 0 }
  ),
  hero: troop(
    'Commander',
    null,
    null,
    49,
    720,
    0,
    0,
    78,
    'Field commander',
    'Leads from the front. Earns ranks from kills and nearby victories. Returns at a standing HQ after 45 seconds.',
    { sight: 355, range: 173, damage: 35, delay: 0.94, targets: 'any', unique: true }
  ),
  caravan: troop(
    'Banner Caravan',
    null,
    null,
    135,
    3650,
    0,
    0,
    42,
    'Mobile headquarters',
    'Your HQ is on the move. It still counts toward victory. Deploy on open land to build, collect income and bring fallen captains back.',
    { faction: 2, cap: 20, sight: 350 }
  ),
  hq: structure(
    'Command HQ',
    152,
    3650,
    0,
    0,
    45,
    'Headquarters',
    'Builds your base, generates 6 credits per second and provides 20 unit slots.',
    {
      cap: 20,
      sight: 410,
      banner: 'Banner Citadel',
      bannerDesc:
        'Builds your base and earns 6 credits a second. Press V to pack into a mobile Caravan. Deploy again on clear ground.',
    }
  ),
  sunwell: structure(
    'Sunwell',
    111,
    920,
    350,
    8,
    125,
    'Shanhe · Grid source',
    'Starts a power line. Link Lanterns and parked Sun Kites within 440. Nearby Shanhe shields recover faster. Silk Mirrors adds 30 power per Sunwell.',
    { faction: 0, grid: true, sight: 460 }
  ),
  loom: structure(
    'Sky Loom',
    136,
    1180,
    550,
    10,
    -20,
    'Shanhe · Research and fabrication',
    'Weave Silk Mirrors for Sun Kites and learn Cloud Joinery for Wooden Oxen. Combine both to research Jade Resonance and build Qilin guardians.',
    { faction: 0, requires: 'sunwell', cap: 8 }
  ),
  lantern: structure(
    'Lantern',
    69,
    540,
    150,
    4,
    -5,
    'Shanhe · Power relay',
    'Extends a line by 440. Build near a Sunwell, a lit Lantern or a linked Sun Kite. A broken line goes dark until reconnected.',
    { faction: 0, grid: true, requires: 'sunwell', sight: 460 }
  ),
  district: structure(
    'District',
    148,
    1800,
    0,
    0,
    0,
    'Yunxi · Civilian district',
    'Heat this district by parking a linked Sun Kite or building a powered node within 210.',
    { neutral: true }
  ),
  plant: structure(
    'Power Plant',
    110,
    920,
    350,
    8,
    125,
    'Energy',
    'Generates 125 power. An overloaded grid slows production and disables powered defenses.',
    { faction: 1 }
  ),
  market: structure(
    'Black Market',
    133,
    1180,
    550,
    10,
    -15,
    'Nine Banners · Mercenaries',
    'Hire Corsairs and your captain’s specialist. Collect scrap from wrecked vehicles to assemble Chimeras. Adds 8 unit slots.',
    { faction: 2, requires: 'plant', cap: 8 }
  ),
  barracks: structure(
    'Barracks',
    118,
    1050,
    450,
    8,
    -10,
    'Infantry production',
    'Trains personnel and walkers. Adds 12 slots.',
    { cap: 12 }
  ),
  refinery: structure(
    'Refinery',
    130,
    1320,
    850,
    14,
    -25,
    'Crystal processing',
    'Comes with a harvester. Place close to a crystal field for faster deposits.',
    { cap: 1 }
  ),
  factory: structure(
    'Factory',
    143,
    1500,
    1050,
    18,
    -35,
    'Vehicle production',
    'Assembles armor, transports and support units. Adds 12 slots.',
    { requires: 'barracks', cap: 12 }
  ),
  relay: structure(
    'Relay',
    101,
    830,
    650,
    12,
    -25,
    'Communications',
    'Detects hidden units, unlocks area scans and advanced production. Adds 6 slots.',
    { requires: 'plant', sight: 500, detect: 295, cap: 6 }
  ),
  lab: structure(
    'Lab',
    118,
    1180,
    1200,
    18,
    -40,
    'Research',
    'Develop permanent upgrades here. Unlocks siege vehicles, titans and the Nexus.',
    { requires: 'relay' }
  ),
  hangar: structure(
    'Hangar',
    145,
    1400,
    1000,
    16,
    -35,
    'Flight operations',
    'Launches aircraft and repairs nearby allied airframes. Unlocks an airborne squad. Adds 8 slots.',
    { requires: 'relay', cap: 8 }
  ),
  dock: structure(
    'Shipyard',
    144,
    1640,
    850,
    14,
    -25,
    'Naval production',
    'Place in coastal water near your base. Builds ships and services nearby vessels. Adds 10 slots.',
    { requires: 'plant', cap: 10 }
  ),
  nexus: structure(
    'Nexus',
    132,
    1650,
    2200,
    32,
    -100,
    'Strategic array',
    'Charges a faction-specific strategic power. Keep the grid online during the 120-second charge.',
    { requires: 'lab', unique: true }
  ),
  wall: structure(
    'Rampart',
    48,
    940,
    55,
    2,
    0,
    'Barricade',
    'Blocks ground movement. Drag a line to build several segments.',
    { defense: true }
  ),
  tower: structure(
    'Pulse Tower',
    69,
    900,
    500,
    10,
    -20,
    'Ground defense',
    'Powered. Detects infiltrators and protects against surface threats.',
    { requires: 'plant', damage: 45, delay: 0.95, range: 222, detect: 152, defense: true }
  ),
  antiair: structure(
    'Skyguard',
    76,
    760,
    480,
    9,
    -15,
    'Air defense',
    'Powered. Long-range tracking pulses against air targets only.',
    { requires: 'plant', damage: 54, delay: 0.82, range: 285, targets: 'air', defense: true }
  ),
  bunker: structure(
    'Bastion',
    97,
    1540,
    425,
    9,
    0,
    'Garrison',
    'Shelters up to five infantry. Rangers fire from cover, even without power.',
    { requires: 'barracks', seats: 5, range: 200, delay: 0.8, targets: 'any', defense: true }
  ),
  gate: structure(
    'Slipgate',
    115,
    1100,
    925,
    14,
    -30,
    'Shanhe transit',
    'Build a pair, then order ground units onto either gate. They emerge at the other end. Both gates need power.',
    { requires: 'lab', faction: 0, limit: 2 }
  ),
  forge: structure(
    'Scrapworks',
    128,
    1280,
    1250,
    17,
    -30,
    'Meridian salvage',
    'While powered, recover 30% of the cost of any vehicle, ship or aircraft lost within 520 units. Multiple yards cannot claim the same wreck.',
    { requires: 'lab', faction: 1, aura: 520 }
  ),
  uplink: structure(
    'Uplink',
    94,
    1600,
    0,
    0,
    0,
    'Capture site',
    'Capture with an engineer for extended vision and scans. Generates signal points in Grid control.',
    { strategic: true, sight: 455, detect: 240 }
  ),
  pump: structure(
    'Pump station',
    106,
    1450,
    0,
    0,
    0,
    'Capture site',
    'An engineer can connect this pump to generate 12 credits a second.',
    { strategic: true }
  ),
  house: structure(
    'Tenement',
    112,
    1480,
    0,
    0,
    0,
    'Urban cover',
    'Garrison up to six infantry. Rangers fire from the windows. Unload to leave.',
    { seats: 6, range: 178, delay: 0.8, targets: 'any', neutral: true }
  ),
  depot: structure(
    'Depot',
    130,
    1950,
    0,
    0,
    0,
    'Field logistics',
    'Capture with an engineer to restore allied units nearby and extend your build area.',
    { strategic: true }
  ),
  bridge: structure(
    'Crossing',
    265,
    1750,
    0,
    0,
    0,
    'Bridge',
    'Use a direct attack to break a crossing. Engineers can restore a broken bridge.',
    { neutral: true }
  ),
  tidal: structure(
    'Tide Pylon',
    123,
    1970,
    0,
    0,
    0,
    'Shield node',
    'Protects Xuanwu. Destroy both to remove the shield.',
    { raid: true, targets: 'any', range: 185, damage: 40, delay: 1.25 }
  ),
  shard: structure(
    'Crystal Pylon',
    123,
    1970,
    0,
    0,
    0,
    'Shield node',
    'Protects Taotie. Destroy both to remove the shield.',
    { raid: true, targets: 'any', range: 185, damage: 40, delay: 1.25 }
  ),
  tidemother: troop(
    'Xuanwu',
    null,
    null,
    285,
    12000,
    0,
    0,
    40,
    'Marine colossus',
    'A rogue floodgate keeper. Its wakes sweep through three zones. Move perpendicular to the warning.',
    { raid: true, domain: 'hover', damage: 85, range: 264, delay: 1.3, splash: 65, targets: 'any', sight: 610 }
  ),
  crown: troop(
    'Taotie',
    null,
    null,
    259,
    15750,
    0,
    0,
    32,
    'Crystal colossus',
    'A walking foundry that devours entire seams of ore. Leave the violet circles before they burst.',
    { raid: true, damage: 90, range: 248, delay: 1.24, splash: 64, targets: 'any', sight: 640 }
  ),
  kite: troop(
    'Sun Kite',
    null,
    'loom',
    70,
    260,
    290,
    6,
    123,
    'Shanhe · Flying relay',
    'Stops to relay power. Park within 440 of a live node to extend the line, recharge shields and build within 210, even across water. Moving breaks its link.',
    { faction: 0, requiresTech: ['mirrors'], grid: true, domain: 'air', sight: 460 }
  ),
  ox: troop(
    'Wooden Ox',
    null,
    'loom',
    82,
    810,
    620,
    11,
    65,
    'Shanhe · Mobile construction',
    'Park on land to build within 225 without an existing base. Nearby structures build 50% faster. Extra Oxen do not stack.',
    { faction: 0, requiresTech: ['joinery'], sight: 320 }
  ),
  qilin: troop(
    'Qilin',
    null,
    'loom',
    77,
    720,
    1060,
    16,
    76,
    'Shanhe · Grid guardian',
    'Crosses water. On a live line its arc reaches a second target and gains 50 range. Defends against both ground and air.',
    { faction: 0, requiresTech: ['resonance'], domain: 'hover', damage: 64, range: 167, delay: 1.25, targets: 'any' }
  ),
  corsair: troop(
    'Corsair',
    null,
    'market',
    50,
    265,
    325,
    7,
    115,
    'Raiding skiff',
    'Strips cargo from enemy harvesters and steals credits from refineries on hit. Crosses water and collects wrecks.',
    { faction: 2, domain: 'hover', range: 119, damage: 20, delay: 0.68, raidFreight: true }
  ),
  chimera: troop(
    'Chimera',
    null,
    'market',
    86,
    1040,
    460,
    13,
    54,
    'Salvaged heavy tank',
    'A Shanhe arc cannon and Meridian missile rack share one salvaged chassis. Chains shots to a second target. Engages aircraft.',
    { faction: 2, scrap: 2, range: 182, damage: 57, delay: 1.18, targets: 'any', chain: 1, antiAir: 1.45 }
  ),
  ram: troop(
    'Iron Ram',
    null,
    'market',
    74,
    1380,
    870,
    14,
    70,
    'Meng Qi · Breacher',
    'Crushes defenses at close range. Deals triple damage to buildings.',
    { range: 76, damage: 70, delay: 1.15, demolition: 3, splash: 44 }
  ),
  fox: troop(
    'Mist Fox',
    null,
    'market',
    53,
    500,
    820,
    13,
    121,
    'Bai Ning · Infiltrator',
    'A cloaked raider that plunders freight and spots stealth units. Firing breaks cover.',
    { domain: 'hover', range: 154, damage: 36, delay: 0.81, stealth: true, raidFreight: true, detect: 260, sight: 370 }
  ),
  barrage: troop(
    'Fire Arrow',
    null,
    'market',
    78,
    620,
    910,
    15,
    52,
    'Du Heng · Rocket artillery',
    'Launches incendiary rockets over defenses. Explosions ignite the primary target.',
    { range: 283, damage: 90, delay: 2.35, splash: 96, arc: true }
  ),
  ranger: troop(
    'Ranger',
    'Warden',
    'barracks',
    27,
    132,
    110,
    4,
    62,
    'Line infantry',
    'Basic all-purpose squad. Can garrison buildings and engage aircraft.',
    { infantry: true, range: 120, damage: 15, delay: 0.86, targets: 'any' }
  ),
  engineer: troop(
    'Engineer',
    'Mechanic',
    'barracks',
    27,
    116,
    280,
    6,
    59,
    'Field technician',
    'Capture neutral sites or damaged enemy buildings below half health. Repair allied structures and restore bridges.',
    { infantry: true }
  ),
  spy: troop(
    'Ghost',
    'Shade',
    'barracks',
    28,
    105,
    475,
    8,
    86,
    'Cloaked infiltrator',
    'Enter an enemy facility to steal credits, scout their base and interrupt power. Watch for detectors.',
    { infantry: true, requires: 'relay', stealth: true, sight: 285 }
  ),
  strider: troop(
    'Strider',
    'Scorpion',
    'barracks',
    55,
    490,
    570,
    11,
    46,
    'Heavy walker',
    'Armored walker. Deals double damage to buildings.',
    { requires: 'relay', range: 162, damage: 53, delay: 1.42, demolition: 2 }
  ),
  skimmer: troop(
    'Skimmer',
    'Viper',
    'factory',
    50,
    230,
    260,
    6,
    112,
    'Scout',
    'Detects hidden units and deals extra damage to infantry. Shanhe models traverse water.',
    { sight: 375, detect: 185, range: 133, damage: 19, delay: 0.75, antiInfantry: 2 }
  ),
  vanguard: troop(
    'Vanguard',
    'Juggernaut',
    'factory',
    60,
    490,
    480,
    9,
    62,
    'Battle rover',
    'Frontline armor. Concentrated energy is effective against other vehicles.',
    { range: 167, damage: 52, delay: 1.44, antiArmor: 1.22 }
  ),
  harvester: troop(
    'Harvester',
    'Collector',
    'factory',
    63,
    590,
    525,
    10,
    60,
    'Resource vehicle',
    'Collects crystals automatically. Returns 320 credits per load to the nearest refinery.'
  ),
  wisp: troop(
    'Wisp',
    'Firefly',
    'factory',
    45,
    185,
    360,
    7,
    92,
    'Repair drone',
    'Flying drone restores nearby allied units. Order it onto a unit to provide an escort.',
    { domain: 'air', requires: 'relay', range: 141, heal: 31, delay: 0.88 }
  ),
  siege: troop(
    'Lancer',
    'Kiln',
    'factory',
    72,
    315,
    780,
    14,
    45,
    'Siege crawler',
    'Long-range splash damage. Deploy for extra range. Meridian shots inflict burning damage.',
    { requires: 'lab', damage: 103, range: 282, delay: 2.65, splash: 65, arc: true, demolition: 1.65 }
  ),
  carrier: troop(
    'Hover ferry',
    'Barge',
    'factory',
    78,
    610,
    490,
    9,
    83,
    'Amphibious transport',
    'Carries up to six infantry or light vehicles over water. Select passengers and order them onto the carrier.',
    { domain: 'hover', seats: 6 }
  ),
  builder: troop(
    'Pioneer',
    'Foundry',
    'factory',
    79,
    880,
    1750,
    24,
    42,
    'Mobile construction',
    'Deploy on clear land to establish a second headquarters and expand your base.',
    { requires: 'relay' }
  ),
  titan: troop(
    'Atlas',
    'Manticore',
    'factory',
    98,
    1680,
    2100,
    30,
    43,
    'Command walker',
    'One per army. Heavy all-terrain fire support with automatic regeneration. Engages aircraft.',
    { requires: 'lab', damage: 95, delay: 1.29, range: 212, splash: 47, targets: 'any', unique: true }
  ),
  fighter: troop(
    'Kestrel',
    'Shrike',
    'hangar',
    73,
    265,
    560,
    10,
    153,
    'Interceptor',
    'Fast air cover. Prioritizes aircraft and also strafes surface targets.',
    { domain: 'air', range: 184, damage: 32, delay: 0.8, targets: 'any', antiAir: 1.95, sight: 320 }
  ),
  bomber: troop(
    'Albatross',
    'Harrier',
    'hangar',
    91,
    405,
    970,
    16,
    112,
    'Strike wing',
    'High-impact surface attack with splash damage. Vulnerable to air defenses.',
    { domain: 'air', requires: 'lab', range: 135, damage: 139, delay: 2.8, splash: 72, demolition: 1.6, arc: true }
  ),
  dropship: troop(
    'Pelican',
    'Condor',
    'hangar',
    95,
    490,
    660,
    11,
    125,
    'Air transport',
    'Carries eight passengers across any terrain. Unload above clear ground.',
    { domain: 'air', seats: 8 }
  ),
  cutter: troop(
    'Mako',
    'Marlin',
    'dock',
    82,
    510,
    480,
    8,
    104,
    'Patrol craft',
    'Fast ship with sonar. Detects submerged craft and defends against aircraft.',
    { domain: 'sea', detect: 258, damage: 38, range: 192, delay: 0.95, targets: 'any', sight: 315 }
  ),
  cruiser: troop(
    'Tempest',
    'Monsoon',
    'dock',
    118,
    1050,
    1120,
    19,
    63,
    'Heavy ship',
    'Long-range support. Excellent against shore installations and grouped units.',
    { domain: 'sea', requires: 'relay', damage: 115, range: 346, delay: 2.36, splash: 64, arc: true, demolition: 1.5 }
  ),
  sub: troop(
    'Narwhal',
    'Abyss',
    'dock',
    87,
    445,
    850,
    13,
    80,
    'Submersible',
    'Stealth vessel. Powerful against ships and shipyards. Firing briefly reveals it.',
    { domain: 'sea', requires: 'lab', stealth: true, damage: 160, range: 218, delay: 2, targets: 'sea' }
  ),
  prism: troop(
    'Prism',
    null,
    'factory',
    83,
    690,
    1250,
    20,
    104,
    'Lin Yue · Arc skiff',
    'Crosses water. Each discharge jumps to two more visible surface enemies near its target. One per army.',
    { domain: 'hover', requires: 'relay', damage: 72, range: 205, delay: 1.35, chain: 2 }
  ),
  rig: troop(
    'Lifeline',
    null,
    'factory',
    82,
    940,
    1090,
    17,
    69,
    'Shen Zhao · Mobile workshop',
    'Repairs nearby allied vehicles and buildings, including active defenses, at 23 health per second. One per army.',
    { requires: 'relay', heal: 23, range: 172, delay: 1, areaRepair: true, aura: 172 }
  ),
  mirage: troop(
    'Mirage',
    null,
    'hangar',
    81,
    430,
    1350,
    18,
    106,
    'Shen Bo · Cloaking drone',
    'Conceals allied ground troops within 160 units. Firing reveals them briefly. Detectors see through the veil. One per army.',
    { domain: 'air', detect: 270, sight: 390, damage: 17, targets: 'any', range: 167, delay: 1.1, aura: 160 }
  ),
  aegir: troop(
    'Aegir',
    null,
    'factory',
    90,
    1320,
    1450,
    23,
    51,
    'Wei Lan · Shield walker',
    'Absorbs 32% of incoming damage for other allied ground troops within 155 units. One per army.',
    { requires: 'relay', damage: 48, range: 145, delay: 1.29, aura: 155 }
  ),
  leech: troop(
    'Siphon',
    null,
    'factory',
    76,
    665,
    1275,
    19,
    85,
    'Guo Min · Energy harvester',
    'Restores 50% of damage dealt to enemy units as health. Excels against heavy vehicles. One per army.',
    { requires: 'relay', damage: 68, antiArmor: 1.32, range: 171, delay: 1.18 }
  ),
  manta: troop(
    'Stormray',
    null,
    'hangar',
    103,
    555,
    1490,
    23,
    173,
    'Lu Yan · Storm wing',
    'Strikes air or surface enemies. Jumps to a second nearby target on the same level and ignites both. One per army.',
    { domain: 'air', damage: 78, range: 185, delay: 1.67, targets: 'any', chain: 1 }
  ),
};

const fixedWing = u => u.type === 'fighter' || u.type === 'bomber' || u.type === 'manta';
const commanders = [
  ['rig', 'Structures go up 25% faster.'],
  ['prism', 'Recon sweeps recharge 50% faster.'],
  ['mirage', 'Detectors reach 35% farther.'],
  ['aegir', 'Buildings take 15% less damage.'],
  ['leech', 'Labs research upgrades 40% faster.'],
  ['manta', 'Hangars produce aircraft 30% faster.'],
  ['ram', 'Chimeras cost one scrap instead of two.'],
  ['fox', 'Freight raids steal twice as much.'],
  ['barrage', 'Black Market crews train 30% faster.'],
];
commanders.forEach(([id], i) => Object.assign(types[id], { faction: Math.floor(i / 3), commander: i, unique: true }));
function inRoster(type, side, commander) {
  if (type === 'plant') return side !== 0;
  const d = types[type];
  return (
    (d.faction == null || d.faction === side) && (commander == null || d.commander == null || d.commander === commander)
  );
}

const research = {
  mirrors: ['Silk Mirrors', 280, 7, 'Unlocks Sun Kites. Each Sunwell supplies 30 more power.', 'kite'],
  joinery: [
    'Cloud Joinery',
    390,
    9,
    'Unlocks the Wooden Ox for remote construction. Build faster wherever it parks.',
    'ox',
  ],
  resonance: [
    'Jade Resonance',
    740,
    14,
    'Unlocks the Qilin guardian. Shielded Shanhe units on the grid start recharging just one second after taking a hit.',
    'qilin',
  ],
  drills: ['Deep extraction', 700, 18, 'Harvesters carry 50% more and load faster.', 'harvester'],
  optics: ['Sensor mesh', 600, 14, 'Units and structures gain 25% longer vision.', 'relay'],
  armor: ['Ceramic shell', 1000, 22, 'Mobile units take 20% less damage.', 'vanguard'],
  servos: ['Vector drive', 850, 18, 'All mobile units move 20% faster.', 'skimmer'],
  flux: ['Flux amplifier', 1200, 25, 'All combat units deal 20% more damage.', 'siege'],
  mastery: ['Field doctrine', 1400, 26, 'New combat units enter at veteran rank.', 'titan'],
};
for (const [id, [name, cost, time, desc, icon]] of Object.entries(research))
  types[id] = { name, cost, time, desc, icon, role: 'Research', research: true, source: 'lab', unique: true };

for (const key of worksResearch) Object.assign(types[key], { faction: 0, source: 'loom', role: 'Shanhe · Research' });
types.resonance.requiresTech = ['mirrors', 'joinery'];

const powers = {
  scan: {
    name: 'Recon sweep',
    source: 'relay',
    cooldown: 42,
    radius: 360,
    desc: 'Reveal an area and detect hidden units for 16 seconds.',
  },
  drop: {
    name: 'Squad drop',
    source: 'hangar',
    cooldown: 85,
    radius: 85,
    desc: 'Deploy four infantry onto visible clear land.',
  },
  field: {
    name: 'Aegis',
    banner: 'Black Flag',
    bannerDesc:
      'Conceal allied units and boost their speed and attack rate for 12 seconds. Firing reveals them briefly.',
    ember: 'Overdrive',
    source: 'lab',
    cooldown: 75,
    radius: 235,
    desc: 'Protect a group for 18 seconds, cutting incoming damage by 65%.',
    emberDesc: 'Boost attack speed and mobility for 18 seconds.',
  },
  strike: {
    name: 'Ion tempest',
    ember: 'Sunfall',
    banner: 'Sunfall',
    source: 'nexus',
    cooldown: 120,
    radius: 194,
    desc: 'Call a storm that disables enemy systems and damages an area.',
    emberDesc: 'Release a surge of heat with lingering burn damage.',
    bannerDesc: 'Release a surge of heat with lingering burn damage.',
  },
};
const displayName = (def, side) => (side === 2 && def.banner) || (side === 1 && def.ember) || def.name;
const unitDescription = (def, side) => (side === 2 && def.bannerDesc) || (side === 1 && def.emberDesc) || def.desc;
const active = u => u && u.hp > 0 && u.progress >= 1 && !u.inside;
const movableBuilding = u =>
  u?.building && !u.protected && !u.scripted && (u.type === 'hq' || structures.includes(u.type));
const isFighter = u => !u.building && !u.inside && (types[u.type].damage || types[u.type].heal);
const unitDomain = (type, side) => (type === 'skimmer' && !side ? 'hover' : types[type].domain || 'land');
const timing = value => [Math.floor(value / 60), Math.floor(value % 60)].map(n => String(n).padStart(2, '0')).join(':');
