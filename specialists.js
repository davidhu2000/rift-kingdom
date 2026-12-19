'use strict';

// Specialist workshops train directly into the existing vehicle and aircraft menus.
const specialistWorks = ['pavilion', 'arsenal', 'den'];
const specialistDefenses = ['bell', 'interdictor', 'deadfall'];
function addSpecialists(category, entries) {
  const list = category === 'base' || category === 'defense' ? structures : troops;
  for (const [id, entry] of Object.entries(entries)) {
    types[id] = { ...entry, specialist: true };
    const cards = categories[category][2];
    if (category === 'base') cards.splice(cards.indexOf('factory') + 1, 0, id);
    else if (id === 'flak') cards.splice(cards.indexOf('wisp') + 1, 0, id);
    else cards.push(id);
    list.push(id);
  }
}

addSpecialists('base', {
  pavilion: structure(
    'Jade Pavilion',
    134,
    1260,
    850,
    14,
    -25,
    'Shanhe · Specialist workshop',
    'Build Frostwheels and Star Bows in Vehicles and Cloud Cranes in Aircraft. Adds 6 slots.',
    { requires: 'factory', faction: 0, cap: 6 }
  ),
  arsenal: structure(
    'Siege Arsenal',
    151,
    1550,
    950,
    16,
    -30,
    'Meridian · Specialist workshop',
    'Build Ironclads and Cinder Rigs in Vehicles and Eclipses in Aircraft. Adds 6 slots.',
    { requires: 'factory', faction: 1, cap: 6 }
  ),
  den: structure(
    'Freeport',
    137,
    1220,
    780,
    13,
    -20,
    'Nine Banners · Specialist workshop',
    'Build Sand Jackals and Grapnels in Vehicles and Magpies in Aircraft. Adds 6 slots.',
    { requires: 'factory', faction: 2, cap: 6 }
  ),
});

addSpecialists('defense', {
  bell: structure(
    'Bell Spire',
    83,
    875,
    640,
    11,
    -25,
    'Shanhe · Shield support',
    'Pulses once a second to restore 16 shield to every shielded ally within 205, even in combat. Overlapping pulses do not stack.',
    { requires: 'pavilion', faction: 0, defense: true, range: 205, delay: 1 }
  ),
  interdictor: structure(
    'Intercept Array',
    95,
    975,
    810,
    13,
    -30,
    'Meridian · Point defense',
    'Intercepts one heavy arcing shell, bomb or missile within 210 every 2.8 seconds. Direct fire and massed volleys get through.',
    { requires: 'arsenal', faction: 1, defense: true, range: 210, delay: 2.8 }
  ),
  deadfall: structure(
    'Deadfall',
    76,
    720,
    565,
    10,
    -15,
    'Nine Banners · Ambush defense',
    'A concealed shrapnel bunker. Short bursts devastate packed infantry. Detectors expose it and firing breaks cover.',
    {
      requires: 'den',
      faction: 2,
      defense: true,
      stealth: true,
      range: 140,
      damage: 71,
      antiInfantry: 1.65,
      antiArmor: 0.45,
      demolition: 0.3,
      splash: 79,
      delay: 2,
    }
  ),
});

addSpecialists('infantry', {
  medic: troop(
    'Lifekeeper',
    null,
    'barracks',
    29,
    128,
    205,
    5,
    68,
    'Field medic',
    'Restores 24 health to injured allied infantry every second. Order a medic to guard a squad. Cannot repair armor.',
    { infantry: true, heal: 24, range: 115, delay: 1 }
  ),
  grenadier: troop(
    'Firepot',
    null,
    'barracks',
    32,
    152,
    210,
    6,
    57,
    'Close assault infantry',
    'Throws explosive charges at packed surface units. Strong against infantry, vulnerable to long-range fire.',
    { infantry: true, range: 98, damage: 42, antiInfantry: 1.4, splash: 66, delay: 1.85, arc: true }
  ),
});

addSpecialists('motor', {
  flak: troop(
    'Cloudbreaker',
    null,
    'factory',
    64,
    380,
    455,
    9,
    82,
    'Mobile air defense',
    'Launches tracking missiles exclusively at aircraft. Its long reach protects advancing armor. Needs a ground escort.',
    { range: 253, damage: 66, delay: 1.08, arc: true, targets: 'air', sight: 340 }
  ),
  frostwheel: troop(
    'Frostwheel',
    null,
    'pavilion',
    62,
    405,
    585,
    10,
    90,
    'Shanhe · Cryo skiff',
    'Crosses water. Chills a surface target for 1.8 seconds, halving movement and fire rate.',
    { faction: 0, domain: 'hover', range: 176, damage: 38, delay: 2.35 }
  ),
  arbalest: troop(
    'Star Bow',
    null,
    'pavilion',
    83,
    390,
    935,
    16,
    48,
    'Shanhe · Piercing artillery',
    'Bolts continue 160 beyond impact, dealing 65% damage to up to two more surface targets in line. Flank it or spread out.',
    { faction: 0, requires: 'lab', range: 271, damage: 94, delay: 2.45, antiArmor: 1.15 }
  ),
  breaker: troop(
    'Ironclad',
    null,
    'arsenal',
    87,
    1000,
    975,
    17,
    45,
    'Meridian · Assault tank',
    'Its forward armor absorbs 45% of direct fire from the ground. Move toward incoming fire. Aircraft, flankers and blast damage bypass the plates.',
    { faction: 1, requires: 'lab', range: 153, damage: 83, delay: 1.9, demolition: 1.28 }
  ),
  kiln: troop(
    'Cinder Rig',
    null,
    'arsenal',
    68,
    605,
    565,
    10,
    73,
    'Meridian · Incendiary sweeper',
    'Sprays fire over a tight cluster of surface targets. The primary target keeps burning for 4 seconds.',
    { faction: 1, range: 102, damage: 37, delay: 1.14, splash: 70, antiInfantry: 1.4 }
  ),
  jackal: troop(
    'Sand Jackal',
    null,
    'den',
    52,
    310,
    495,
    8,
    109,
    'Nine Banners · Minelayer',
    'Park for 2 seconds to lay a concealed mine. Move at least 78 to extend the line. Rearms in 12 seconds. Mines expire after 54 seconds. Detectors and scans sweep them. Up to 3 per Jackal and 12 per army.',
    { faction: 2, range: 105, damage: 17, delay: 0.85 }
  ),
  hook: troop(
    'Grapnel',
    null,
    'den',
    72,
    515,
    610,
    11,
    75,
    'Nine Banners · Harpoon truck',
    'Pins a surface unit for 1.6 seconds. Pinned targets can fire and resist another tether for a short time. Cannot pin commanders, bases or bosses.',
    { faction: 2, requires: 'relay', range: 191, damage: 54, delay: 2.4, antiArmor: 1.2 }
  ),
});

addSpecialists('air', {
  crane: troop(
    'Cloud Crane',
    null,
    'pavilion',
    61,
    160,
    375,
    8,
    108,
    'Shanhe · Cloaked scout',
    'An unarmed cloaked sensor craft. Detects hidden enemies and sweeps mines within 300. Enemy detectors can reveal it.',
    { faction: 0, requires: 'relay', domain: 'air', detect: 300, sight: 428, stealth: true }
  ),
  silencer: troop(
    'Eclipse',
    null,
    'arsenal',
    76,
    350,
    770,
    13,
    118,
    'Meridian · Suppression aircraft',
    'Pulse strikes disable powered defenses for 2.4 seconds. A defense can only be suppressed once every 5 seconds. Ground targets only.',
    { faction: 1, requires: 'relay', domain: 'air', range: 220, damage: 47, delay: 2.55, demolition: 1.5 }
  ),
  magpie: troop(
    'Magpie',
    null,
    'den',
    56,
    245,
    395,
    8,
    124,
    'Nine Banners · Recovery drone',
    'Flies over wrecks to collect scrap within 155. Light guns engage other aircraft and surface targets.',
    { faction: 2, domain: 'air', range: 120, damage: 14, delay: 0.81, targets: 'any', sight: 335 }
  ),
});

const specialistLines = specialistWorks.map(source => troops.filter(k => types[k].source === source));

// Shot tags survive the firer being destroyed or changing hands in flight.
function specialistShot(u, s) {
  s.specialist = u.type;
  if (u.type === 'frostwheel') s.chill = true;
  if (u.type === 'kiln') s.burn = true;
}

function specialistImpact(g, s, v) {
  if (s.specialist === 'arbalest') {
    const p = { x: s.tx, y: s.ty, team: s.team };
    const dx = p.x - s.x,
      dy = p.y - s.y,
      length = length2D(dx, dy);
    if (!length) return;
    const line = g.nearby(p, 160).filter(w => {
      if (w.id === s.target || w.domain === 'air' || !g.hostile(s.team, w.team) || w.inside || w.hp <= 0 || w.immune)
        return false;
      const x = w.x - p.x,
        y = w.y - p.y;
      return dx * x + dy * y > 0 && Math.abs(dx * y - dy * x) <= (w.radius + 8) * length && g.nav.clearShot(p, w);
    });
    line.sort((a, b) => dist2(a, p) - dist2(b, p));
    for (const w of line.slice(0, 2)) {
      hurt(g, w, s.damage * 0.65, s.team, s.source);
      if (g.visible(w, s.team)) g.effect('arc', p, { to: point(w), color: '#94ffed' });
    }
    return;
  }
  if (!active(v) || v.immune || !g.hostile(s.team, v.team)) return;
  const d = types[v.type];
  if (s.specialist === 'silencer' && d.defense && d.power < 0 && !(v.insulated > g.time)) {
    v.disabled = Math.max(v.disabled, g.time + 2.4);
    v.insulated = g.time + 5;
    g.effect('arc', s, { to: point(v), color: '#d49cff' });
  }
  if (
    s.specialist === 'hook' &&
    !v.building &&
    !d.raid &&
    v.type !== 'hero' &&
    v.type !== 'caravan' &&
    !v.scripted &&
    !(v.tetherImmune > g.time)
  ) {
    v.pinned = g.time + 1.6;
    v.tetherImmune = g.time + 4;
    v.tether = s.source;
    const truck = g.get(s.source);
    if (truck) truck.hooked = v.id;
  }
}

function frontArmor(v, s) {
  if (s.arc || s.fromAir) return 1;
  const angle = v.heading ?? (v.facing === 1 ? 0.78 : Math.PI - 0.78);
  const x = s.x - v.x,
    y = s.y - v.y;
  return simCos(angle) * x + simSin(angle) * y > 0.5 * length2D(x, y) ? 0.55 : 1;
}

function interceptShot(g, s) {
  // One point-defense check late in each heavy projectile's flight.
  if (!s.heavy || !s.arc || s.time < 0.76 * s.travel || s.checked) return false;
  s.checked = true;
  const p = { x: s.x + (s.tx - s.x) * 0.76, y: s.y + (s.ty - s.y) * 0.76, team: s.team };
  const u = closest(
    p,
    g.nearby(p, types.interdictor.range),
    w =>
      w.type === 'interdictor' &&
      active(w) &&
      w.fireAt <= g.time &&
      w.disabled <= g.time &&
      g.hostile(s.team, w.team) &&
      g.teams[w.team].online &&
      g.nav.clearShot(w, p)
  );
  if (!u) return false;
  u.fireAt = g.time + types.interdictor.delay;
  g.effect('arc', u, { to: point(p), color: '#ffcc82', intercept: true });
  g.effect('impact', p, { side: u.side, heavy: false, air: true });
  return true;
}

function ringBell(g, u) {
  if (u.fireAt > g.time || !g.teams[u.team].online) return;
  let target;
  for (const v of g.nearby(u, types.bell.range)) {
    if (!active(v) || !(v.shield < v.barrier) || v.bellUntil > g.time || !g.allied(u.team, v.team)) continue;
    v.shield = Math.min(v.barrier, v.shield + 16);
    v.bellUntil = g.time + types.bell.delay;
    target ??= v;
  }
  if (!target) return;
  u.fireAt = g.time + types.bell.delay;
  g.effect('heal', u, { target: target.id, to: point(target) });
}

function layMine(g, u) {
  if (u.moving || u.order || u.inside || u.disabled > g.time) {
    u.parkedSince = null;
    return;
  }
  u.parkedSince ??= g.time;
  if (u.parkedSince + 2 > g.time || u.mineAt > g.time) return;
  const mines = (g.story.mines ??= []);
  let own = 0,
    total = 0;
  for (const m of mines) {
    if (g.allied(m.team, u.team) && near(m, u, 78)) return;
    if (m.source === u.id && ++own >= 3) return;
    if (m.team === u.team && ++total >= 12) return;
  }
  mines.push({ ...point(u), team: u.team, source: u.id, armed: g.time + 2, until: g.time + 54 });
  u.mineAt = g.time + 12;
  g.effect('board', u);
}

function keepMine(g, m) {
  if (m.until <= g.time || g.teams[m.team].out) return false;
  const detector = g.teams.find(t => !t.out && g.hostile(m.team, t.id) && g.vision[t.id].detected[fogIndex(m)]);
  if (detector) {
    g.effect('capture', m);
    g.message(detector.id, 'objective', 'Mine swept', m, 4);
    return false;
  }
  if (m.armed > g.time) return true;
  const targets = g
    .nearby(m, 80)
    .filter(
      v =>
        !v.building &&
        (v.domain === 'land' || v.domain === 'hover') &&
        active(v) &&
        !v.immune &&
        g.hostile(m.team, v.team)
    );
  if (!targets.some(v => near(m, v, 43))) return true;
  for (const v of targets) hurt(g, v, 165 * Math.min(1, (80 - dist(m, v)) / 40), m.team, m.source);
  g.effect('impact', m, { side: g.teams[m.team].side, heavy: true, splash: 80 });
  return false;
}

function tickSpecialists(g) {
  for (const u of g.actors) {
    if (u.type === 'jackal' && u.hp > 0) layMine(g, u);
    if (u.type === 'bell' && active(u) && u.disabled <= g.time) ringBell(g, u);
  }
  if (g.story.mines?.length) g.story.mines = g.story.mines.filter(m => keepMine(g, m));
}
