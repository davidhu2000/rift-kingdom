'use strict';

// Original skills in campaign and lobby order. strikes.js adds the attack slot.
const skill = (kind, name, icon, cooldown, range, radius, desc) => ({
  kind,
  name,
  icon,
  cooldown,
  range,
  radius,
  desc,
});
const legends = [
  [
    skill(
      'redoubt',
      'Pocket Fort',
      'structures',
      40,
      325,
      66,
      'Unfold a self-powered gun tower on open ground for 30 seconds.'
    ),
    skill(
      'swarm',
      'Repair Swarm',
      'repair',
      34,
      365,
      160,
      'Drones repair allied troops and structures inside the field for 8 seconds.'
    ),
  ],
  [
    skill('spring', 'Jade Spring', 'plus', 32, 365, 155, 'Heal allied units, refill their shields and put out fires.'),
    skill(
      'frost',
      'Cold Current',
      'clock',
      28,
      395,
      156,
      'Chill a zone for 8 seconds. Enemies inside move and fire at half speed.'
    ),
  ],
  [
    skill(
      'veil',
      'Ghost Sails',
      'eye',
      32,
      370,
      166,
      'Cloak allied units for 14 seconds. Firing reveals them, and detectors see through the veil.'
    ),
    skill('marines', 'Boarding Party', 'drop', 48, 405, 75, 'Drop three veteran Rangers onto land for 24 seconds.'),
  ],
  [
    skill(
      'charge',
      'Breakthrough',
      'wedge',
      29,
      370,
      165,
      'Lead nearby ground troops toward the target at increased speed and rate of fire for 9 seconds.'
    ),
    skill(
      'rampart',
      'Skywall',
      'field',
      42,
      315,
      175,
      'Project a shield dome for 10 seconds, cutting damage to allies inside by 65%.'
    ),
  ],
  [
    skill(
      'lien',
      'Asset Freeze',
      'lock',
      42,
      350,
      130,
      'Shut down enemy facilities in the area for 9 seconds and seize up to 350 credits.'
    ),
    skill(
      'drain',
      'Blood Tithe',
      'power',
      34,
      330,
      155,
      'Allied units recover half the damage they deal to enemy units for 12 seconds.'
    ),
  ],
  [
    skill(
      'orbital',
      'Starfall',
      'strike',
      48,
      465,
      132,
      'Call an orbital strike on a visible area. It hits after a 2.2-second warning.'
    ),
    skill(
      'escort',
      'Phoenix Wing',
      'air',
      54,
      455,
      105,
      'Summon two Shrikes for 22 seconds. They attack the target area and follow your orders.'
    ),
  ],
  [
    skill(
      'refit',
      'Hot Refit',
      'repair',
      32,
      325,
      155,
      'Patch up allied machines and commanders and overdrive them for 8 seconds.'
    ),
    skill(
      'shrapnel',
      'Scrap Cannon',
      'attack',
      38,
      335,
      125,
      'Blast enemy units. A hit on a vehicle or ship tears off one scrap for your market.'
    ),
  ],
  [
    skill(
      'heist',
      'Inside Job',
      'key',
      48,
      340,
      103,
      'Steal a technology and up to 450 credits from a visible enemy facility.'
    ),
    skill(
      'ambush',
      'Silent Running',
      'seek',
      36,
      325,
      165,
      'Conceal and accelerate allied units for 9 seconds. Firing reveals them.'
    ),
  ],
  [
    skill(
      'snare',
      'Anchor Chain',
      'hold',
      28,
      360,
      114,
      'Pin enemy troops in place for 3.5 seconds and interrupt their weapons. Bosses are immune.'
    ),
    skill(
      'salvo',
      'Fire Fleet',
      'strike',
      47,
      430,
      149,
      'Fire an incendiary salvo after 2.2 seconds. Targets burn for another 8 seconds.'
    ),
  ],
];
const rankTargets = [3, 8, 15];
const skillRadius = (spec, rank) => Math.round(spec.radius * (1 + 0.08 * rank));
const skillCooldown = (spec, rank) => Math.round(spec.cooldown * (1 - 0.1 * rank));
const leaderOf = (g, team) => g.get(g.teams[team].heroId);

function deployCommander(g, t, home) {
  const anchor = { x: home.x + (home.x < WIDTH / 2 ? 195 : -195), y: home.y + 90 };
  const p = openSpot(g, 'hero', anchor) || centerOf(g.nav.nearest(home.x, home.y));
  const hero = g.create(t.id, 'hero', p.x, p.y);
  Object.assign(hero, { legend: t.commander, title: cast[t.commander][0], rank: t.heroRank || 0 });
  if (g.options.rulesVersion >= 8) {
    const kit = fieldKits[t.commander];
    Object.assign(hero, { specialReady: 0, speed: kit.speed, domain: kit.domain || 'land' });
  }
  t.heroId = hero.id;
  t.heroReturn = 0;
  t.valor ??= 0;
  t.skillReady ??= g.options.rulesVersion >= 8 ? [0, 0, 0] : [0, 0];
  return hero;
}
function rallyCommanders(g) {
  for (const t of g.teams) {
    if (!t.heroReturn || t.out || g.time < t.heroReturn) continue;
    const base = g.active(t.id, 'hq')[0];
    if (!base) continue;
    const hero = deployCommander(g, t, base);
    g.effect('warp', hero);
    g.message(t.id, 'ready', hero.title + ' returned to the field', hero);
  }
}
function awardValor(g, team, defeated, source) {
  const t = g.teams[team],
    hero = g.get(t.heroId);
  if (!active(hero) || defeated.expires) return;
  if (
    hero.legend === 4 &&
    hero.specialReady <= g.time &&
    hero.disabled <= g.time &&
    near(hero, defeated, fieldKits[4].radius)
  ) {
    t.credits += 45;
    g.effect('deposit', hero, { value: 45 });
    useTalent(g, hero, defeated, '+45 credits');
  }
  if (hero.rank >= 3) return;
  const direct = hero.id === source;
  if (!direct && !near(hero, defeated, 390)) return;
  t.valor += direct ? 2 : 1;
  if (t.valor < rankTargets[hero.rank]) return;
  hero.rank++;
  hero.hp = Math.min(hero.max, hero.hp + hero.max * 0.28);
  g.effect('promote', hero);
  g.message(team, 'promote', hero.title + ' · ' + rankName[hero.rank] + ' · Faster, wider skills', hero);
}
// Read-only so the cursor and the simulation resolve the same recipients.
function aimSkill(g, t, slot, p) {
  const hero = g.get(t.heroId);
  if (!hero || hero.hp <= 0) return { error: 'Commander unavailable' };
  if (hero.inside) return { error: 'Unload your commander first' };
  if (hero.disabled > g.time) return { error: 'Commander disabled' };
  if (slot >= t.skillReady.length) return { error: 'Skill unavailable in this battle' };
  const spec = legends[t.commander][slot];
  if (t.skillReady[slot] > g.time)
    return { error: spec.name + ' recharging · ' + Math.ceil(t.skillReady[slot] - g.time) + 's' };
  if (!p) return {};
  if (!near(hero, p, spec.range)) return { error: 'Move your commander closer' };
  if (!g.vision[t.id].lit[fogIndex(p)]) return { error: 'Reveal the target first' };
  const { kind } = spec,
    radius = skillRadius(spec, hero.rank);
  if (spec.impact) return aimStrike(g, hero, spec, p, radius);
  if (kind === 'redoubt') {
    const site = openSpot(g, 'redoubt', p, radius);
    return site && g.vision[t.id].lit[fogIndex(site)] ? { site } : { error: 'Choose clear ground for the fort' };
  }
  if (kind === 'charge' && !g.nav.free(p.x, p.y) && g.nav.nearest(p.x, p.y, 'land', 4) < 0)
    return { error: 'Choose a ground target' };
  if (kind === 'marines' || kind === 'escort') {
    const air = kind === 'escort',
      spots = [];
    if (!air && !g.nav.free(p.x, p.y)) return { error: 'Choose open land for the boarding party' };
    for (let i = 0; i < (air ? 2 : 3); i++) {
      const cell = g.nav.nearest(p.x + (i - 1) * 36, p.y + (i % 2 ? 24 : -24), air ? 'air' : 'land', 5);
      if (cell < 0) return { error: 'Choose clear ground for the squad' };
      spots.push(centerOf(cell));
    }
    return { spots };
  }
  if (['spring', 'veil', 'drain', 'refit', 'ambush'].includes(kind)) {
    const party = g
      .nearby(p, radius)
      .filter(u => active(u) && g.allied(t.id, u.team) && !u.building && (kind !== 'refit' || !types[u.type].infantry));
    return party.length
      ? { party }
      : { error: kind === 'refit' ? 'Target allied vehicles or commanders' : 'Target allied troops' };
  }
  if (!['lien', 'heist', 'snare', 'shrapnel'].includes(kind)) return {};
  const enemies = g
    .nearby(p, radius)
    .filter(u => active(u) && g.hostile(t.id, u.team) && !u.immune && g.visible(u, t.id));
  if (kind === 'lien' || kind === 'heist') {
    const facilities = enemies.filter(
      u => u.building && u.type !== 'wall' && !types[u.type].strategic && !types[u.type].raid
    );
    const target = closest(p, facilities);
    return target
      ? { target, party: kind === 'heist' ? [target] : facilities }
      : { error: 'Target a visible enemy facility' };
  }
  const party = enemies.filter(u => !u.building && (kind === 'shrapnel' || !types[u.type].raid));
  return party.length ? { party } : { error: 'Target enemy troops' };
}
function castSkill(g, t, slot, p) {
  const { error, party, target, site, spots } = aimSkill(g, t, slot, p);
  if (error) return error;
  const hero = g.get(t.heroId),
    spec = legends[t.commander][slot],
    { kind } = spec;
  const radius = skillRadius(spec, hero.rank),
    team = t.id,
    now = g.time;
  const area = { ...p, kind, team, radius, source: hero.id, start: now, until: now + 1.5 };
  const buff = (u, key, duration) => (u[key] = Math.max(u[key] || 0, now + duration));
  const heal = (u, hp) => {
    u.hp = Math.min(u.max, u.hp + hp);
    u.burning = 0;
    g.effect('heal', hero, { to: point(u), target: u.id });
  };
  if (spec.impact) launchStrike(g, hero, area, party);
  else
    switch (kind) {
      case 'redoubt': {
        Object.assign(area, site);
        const tower = g.create(team, 'redoubt', site.x, site.y);
        tower.expires = now + 30;
        tower.protected = true;
        g.rebuild();
        g.effect('built', tower);
        break;
      }
      case 'swarm':
      case 'frost':
      case 'rampart':
        area.until = now + (kind === 'rampart' ? 10 : 8);
        break;
      case 'spring':
      case 'veil':
      case 'drain':
      case 'refit':
      case 'ambush': {
        for (const u of party) {
          if (kind === 'spring') {
            heal(u, 210);
            u.shield = u.barrier;
          } else if (kind === 'refit') {
            heal(u, 175);
            buff(u, 'overdrive', 8);
          } else if (kind === 'drain') buff(u, 'siphon', 12);
          else {
            buff(u, 'veiled', kind === 'veil' ? 14 : 9);
            if (kind === 'ambush') buff(u, 'overdrive', 9);
          }
        }
        break;
      }
      case 'charge': {
        const party = g
          .nearby(hero, radius)
          .filter(
            u =>
              u.team === team &&
              active(u) &&
              isFighter(u) &&
              !u.deployed &&
              !u.scripted &&
              ['land', 'hover'].includes(u.domain)
          );
        for (const u of party) buff(u, 'overdrive', 9);
        giveOrder(g, party, 'attackMove', p);
        Object.assign(area, point(hero), { tx: p.x, ty: p.y, until: now + 1 });
        break;
      }
      case 'marines':
      case 'escort': {
        const air = kind === 'escort';
        for (const pos of spots) {
          const u = g.create(team, air ? 'fighter' : 'ranger', pos.x, pos.y);
          u.expires = now + (air ? 22 : 24);
          if (!air) {
            u.landing = u.disabled = now + 1.05;
            u.rank = 1;
          }
          giveOrder(g, [u], 'attackMove', p);
        }
        break;
      }
      case 'lien':
      case 'heist': {
        if (kind === 'lien') for (const u of party) buff(u, 'disabled', 9);
        else stealTech(g, t, target);
        const enemy = g.teams[target.team],
          value = Math.min(Math.floor(enemy.credits), kind === 'lien' ? 350 : 450);
        enemy.credits -= value;
        t.credits += value;
        g.effect('deposit', target, { value });
        g.message(enemy.id, 'attack', spec.name + ' · Lost ' + value + ' credits', target);
        break;
      }
      case 'snare':
      case 'shrapnel': {
        if (kind === 'snare') {
          area.until = now + 3.5;
          for (const u of party) buff(u, 'disabled', 3.5);
        } else {
          if (party.some(canSalvage)) gainScrap(g, t, hero);
          for (const u of party) hurt(g, u, canSalvage(u) ? 230 : 110, team, hero.id);
          g.effect('impact', area, { side: t.side, heavy: true, splash: radius });
        }
        break;
      }
      case 'orbital':
      case 'salvo':
        area.until = now + 2.2;
        break;
    }
  t.skillReady[slot] = now + skillCooldown(spec, hero.rank);
  hero.reveal = now + 0.9;
  (g.story.fields ??= []).push(area);
  g.recount();
  g.message(team, 'field', spec.name + ' deployed', p);
  return '';
}

function tickFields(g) {
  const fields = g.story.fields;
  if (!fields?.length) return;
  for (const a of fields) {
    const { kind, team, radius } = a;
    const expired = a.until <= g.time;
    if (a.hits) {
      if (!a.resolved && g.time - a.start + 1e-6 >= strikes[g.teams[team].commander].impact) resolveStrike(g, a);
      continue;
    }
    if (expired && (kind === 'orbital' || kind === 'salvo')) {
      const fire = kind === 'salvo';
      for (const u of g.nearby(a, radius)) {
        if (!g.hostile(team, u.team) || u.immune) continue;
        hurt(g, u, (fire ? 205 : 360) * (1 - (0.45 * dist(a, u)) / radius), team, a.source);
        if (fire && u.hp > 0 && g.hostile(team, u.team)) {
          u.burning = Math.max(u.burning || 0, g.time + 8);
          u.burnTeam = team;
        }
      }
      g.effect('surge', a, { side: fire ? 1 : 0, radius });
    }
    if (expired || g.frame % 4 || !['swarm', 'rampart', 'frost'].includes(kind)) continue;
    for (const u of g.nearby(a, radius)) {
      if (!active(u)) continue;
      if (kind === 'frost') {
        if (g.hostile(team, u.team) && !u.building && !types[u.type].raid)
          u.chilled = Math.max(u.chilled || 0, g.time + 0.25);
      } else if (g.allied(team, u.team)) {
        if (kind === 'rampart') u.aegis = Math.max(u.aegis || 0, g.time + 0.25);
        else if (u.hp < u.max) {
          u.hp = Math.min(u.max, u.hp + 8);
          if (g.frame % 20 === 0) g.effect('heal', a, { to: point(u), target: u.id });
        }
      }
    }
  }
  if (fields.some(a => a.until <= g.time)) g.story.fields = fields.filter(a => a.until > g.time);
}
