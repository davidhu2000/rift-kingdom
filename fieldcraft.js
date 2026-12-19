'use strict';

// Basic weapons stay near a line tank's sustained damage. Specialties trigger
// automatically and never spend any of the three aimed skills.
const fieldKits = [
  {
    name: 'Forge Hands',
    role: 'Field engineer',
    mount: 'Power boots',
    icon: 'repair',
    color: '#ffb55f',
    speed: 77,
    range: 176,
    damage: 30,
    delay: 0.9,
    radius: 225,
    cooldown: 4,
    summary: 'Repairs nearby machines',
    desc: 'Repair up to 52 HP on the most damaged allied machine or structure within 225.',
  },
  {
    name: 'Jade Petals',
    role: 'Field medic',
    mount: 'Lotus glider',
    icon: 'plus',
    color: '#6bffcb',
    speed: 71,
    range: 181,
    damage: 28,
    delay: 0.95,
    radius: 190,
    cooldown: 5,
    summary: 'Heals three nearby allies',
    desc: 'Restore 22 HP and put out fires on up to three other allied units within 190.',
  },
  {
    name: 'Trick Shot',
    role: 'River duelist',
    mount: 'Dragon skiff',
    icon: 'drop',
    color: '#71edff',
    speed: 105,
    range: 157,
    damage: 17,
    delay: 0.5,
    cooldown: 3,
    domain: 'hover',
    summary: 'Shots bounce twice',
    desc: 'Skim over water. A pistol round ricochets to two more visible enemies, losing damage each time.',
  },
  {
    name: 'Tiger Guard',
    role: 'Cavalry marshal',
    mount: 'Ivory warhorse',
    icon: 'field',
    color: '#ffd677',
    speed: 101,
    range: 128,
    damage: 44,
    delay: 1.2,
    radius: 175,
    cooldown: 7,
    summary: 'Shields a wounded ally',
    desc: 'Guard a wounded allied unit within 175 under fire, reducing incoming damage by 32% for 4 seconds.',
  },
  {
    name: 'War Dividend',
    role: 'Quartermaster',
    mount: 'Cloud coins',
    icon: 'mine',
    color: '#f6ce68',
    speed: 74,
    range: 196,
    damage: 33,
    delay: 1.05,
    radius: 295,
    cooldown: 6,
    summary: 'Earns 45 credits per bounty',
    desc: 'Gain 45 credits when your army destroys an enemy within 295. Summoned units pay nothing.',
  },
  {
    name: 'Phoenix Scout',
    role: 'Wing leader',
    mount: 'Phoenix wings',
    icon: 'air',
    color: '#ffac58',
    speed: 110,
    range: 189,
    damage: 24,
    delay: 0.8,
    radius: 235,
    cooldown: 5,
    domain: 'hover',
    sight: 420,
    summary: 'Spots stealth · Extra shot',
    desc: 'Cross water in low flight. Your phoenix always reveals stealth within 235 and adds a 38-damage shot when you fire.',
  },
  {
    name: 'Magnet Winch',
    role: 'Salvage chief',
    mount: 'Crawler treads',
    icon: 'mine',
    color: '#ffb949',
    speed: 80,
    range: 141,
    damage: 51,
    delay: 1.35,
    radius: 310,
    cooldown: 4,
    summary: 'Pulls scrap from twice as far',
    desc: 'Pull a wreck from up to 310 away and restore up to 45 HP to yourself. Crews closer to the wreck still get first pick.',
  },
  {
    name: 'Fox Bite',
    role: 'Spirit rider',
    mount: 'Moon fox',
    icon: 'seek',
    color: '#78fff3',
    speed: 119,
    range: 152,
    damage: 24,
    delay: 0.7,
    cooldown: 6,
    summary: 'Slows movement and fire',
    desc: 'Chill an enemy unit for 1.8 seconds, halving movement and fire rate. Bosses are immune.',
  },
  {
    name: 'Dragon Shell',
    role: 'Siege master',
    mount: 'Siege greaves',
    icon: 'strike',
    color: '#ff8051',
    speed: 57,
    range: 219,
    damage: 50,
    delay: 1.6,
    cooldown: 6,
    summary: 'Blasts clustered enemies',
    desc: 'Fire an explosive shell with a blast radius of 88. The primary target burns for 4 seconds.',
  },
];

// Old saves and recordings use their original common weapon and movement rules.
const fieldKit = u => (u.specialReady == null ? null : fieldKits[u.legend]);
function useTalent(g, hero, target, value) {
  hero.specialReady = g.time + fieldKits[hero.legend].cooldown;
  hero.lastTalent = { ...point(target), at: g.time, value };
}

function supportSquad(g, hero) {
  const id = hero.legend;
  if (id !== 0 && id !== 1 && id !== 3) return;
  const allies = g
    .nearby(hero, fieldKits[id].radius)
    .filter(a => {
      if (a === hero || !active(a) || !g.allied(hero.team, a.team)) return false;
      if (id === 0) return a.hp < a.max && a.type !== 'hero' && !types[a.type].infantry;
      if (a.building) return false;
      if (id === 1) return a.hp < a.max || a.burning > g.time;
      return a.hp < a.max && g.time - a.hitAt < 1 && !(a.guarded > g.time || a.aegis > g.time);
    })
    .sort((a, b) => a.hp / a.max - b.hp / b.max || a.id - b.id);
  if (!allies.length) return;
  if (id === 3) {
    const unit = allies[0];
    unit.guarded = g.time + 4;
    g.effect('arc', hero, { to: point(unit), color: fieldKits[id].color });
    useTalent(g, hero, unit, 'Guarded');
    return;
  }
  let total = 0;
  for (const unit of allies.slice(0, id === 0 ? 1 : 3)) {
    const amount = Math.min(id === 0 ? 52 : 22, unit.max - unit.hp);
    unit.hp += amount;
    total += amount;
    if (id === 1) unit.burning = 0;
    g.effect('heal', hero, { to: point(unit), target: unit.id });
  }
  useTalent(g, hero, allies[0], total ? '+' + Math.ceil(total) + ' HP' : 'Fire out');
}

function commanderShot(g, hero, enemy, shot) {
  shot.legend = hero.legend;
  if (hero.legend === 8) shot.arc = true;
  if (hero.specialReady > g.time || !g.hostile(hero.team, enemy.team)) return;
  switch (hero.legend) {
    case 2:
      shot.chain = 2;
      break;
    case 5:
      g.shots.push({ ...shot, phoenix: true, travel: 0.55, damage: 38 });
      break;
    case 7:
      if (enemy.building || types[enemy.type].raid) return;
      shot.chill = true;
      break;
    case 8:
      shot.splash = 88;
      shot.burn = true;
      break;
    default:
      return;
  }
  useTalent(g, hero, enemy);
}
