'use strict';

// Keep old battle recordings on their original pair of skills. In new battles
// the third slot is always a direct attack and never consumes a support skill.
const strike = (kind, name, icon, cooldown, range, radius, impact, cap, desc, shape = 'circle') => ({
  ...skill(kind, name, icon, cooldown, range, radius, desc),
  impact,
  cap,
  shape,
});

const strikes = [
  strike(
    'tesla',
    'Forked Arc',
    'tesla',
    19,
    295,
    108,
    0.2,
    3,
    'Arc through up to three enemies for 85 damage each. Machines lose power for 1 second.'
  ),
  strike(
    'blossom',
    'Ice Lotus',
    'blossom',
    18,
    290,
    95,
    0.48,
    5,
    'Hit up to five enemies for 65 damage. Shatter chilled targets for 50 more.'
  ),
  strike(
    'broadside',
    'Crossfire',
    'broadside',
    16,
    255,
    90,
    0.4,
    6,
    'Split six 32-damage pistol rounds between marked enemies. Isolate one target for the full volley.'
  ),
  strike(
    'crescent',
    'Moon Cleave',
    'crescent',
    17,
    265,
    53,
    0.32,
    5,
    'Cut through up to five ground or naval targets in a wide lane, dealing 110 damage each.',
    'line'
  ),
  strike(
    'tribute',
    'Gilded Fan',
    'tribute',
    19,
    270,
    112,
    0.35,
    6,
    'Sweep a cone with six blades. Each strips up to 75 shield and deals 75 damage.',
    'fan'
  ),
  strike(
    'sunbird',
    'Sunbird',
    'sunbird',
    20,
    310,
    86,
    0.52,
    5,
    'Dive on up to five enemies for 76 damage and ignite them for 3 seconds.'
  ),
  strike(
    'hammer',
    'Iron Fist',
    'hammer',
    17,
    190,
    84,
    0.35,
    4,
    'Smash up to four ground or naval targets for 82 damage, or 142 against machines.'
  ),
  strike(
    'hunt',
    'Moon Hunt',
    'hunt',
    18,
    285,
    62,
    0.46,
    1,
    'Send three fox spirits after one enemy for 165 damage, or 220 if it is chilled.'
  ),
  strike(
    'lance',
    'Sky Lance',
    'lance',
    22,
    350,
    32,
    0.28,
    5,
    'Pierce up to five enemies in a narrow line for 126 damage each, including structures.',
    'line'
  ),
];
strikes.forEach((attack, i) => legends[i].push(attack));
const skillKeys = ['Q', 'E', 'R'];

// The aiming overlay, AI and simulation share the same lane, cone or circle.
function aimStrike(g, hero, spec, p, radius) {
  if (!g.nav.clearShot(hero, p)) return { error: 'Tunnel wall blocks the shot' };
  const { shape, kind } = spec;
  const round = shape === 'circle';
  const dx = p.x - hero.x,
    dy = p.y - hero.y,
    len = Math.hypot(dx, dy);
  if (!round && len < 1) return { error: 'Aim away from your commander' };
  const party = g
    .nearby(round ? p : hero, round ? radius : len + radius)
    .filter(u => {
      if (!active(u) || !g.hostile(hero.team, u.team) || u.immune || !g.visible(u, hero.team)) return false;
      if (!g.nav.clearShot(round ? p : hero, u)) return false;
      if (u.domain === 'air' && (kind === 'crescent' || kind === 'hammer')) return false;
      if (round) return true;
      const x = u.x - hero.x,
        y = u.y - hero.y;
      const along = (x * dx + y * dy) / len;
      const halfWidth = shape === 'fan' ? radius * clamp(along / len, 0, 1) : radius;
      return along >= 0 && along <= len + u.radius && Math.abs(x * dy - y * dx) <= halfWidth * len;
    })
    .sort((a, b) => dist2(p, a) - dist2(p, b) || a.id - b.id)
    .slice(0, spec.cap);
  return party.length
    ? { party }
    : { error: kind === 'crescent' || kind === 'hammer' ? 'Aim at ground or naval enemies' : 'Aim at visible enemies' };
}
function launchStrike(g, hero, area, party) {
  face(hero, area, true);
  area.origin = point(hero);
  area.hits = party.map(u => ({ ...point(u), id: u.id, air: u.domain === 'air' }));
  area.until = g.time + 1.25;
  hero.strikeAt = g.time;
  g.effect('fire', hero, {
    heavy: true,
    side: hero.side,
    legend: hero.legend,
    sound: area.kind,
    tx: area.x,
    ty: area.y,
  });
}
// Targets lock on click. Killed, friendly and embarked targets are skipped
// at impact, and shots assigned to them cannot be redirected or refunded.
function resolveStrike(g, a) {
  const { kind, team, hits } = a;
  for (const [i, h] of hits.entries()) {
    const u = g.get(h.id);
    if (!active(u) || !g.hostile(team, u.team) || u.immune) continue;
    const machine = !u.building && u.type !== 'hero' && !types[u.type].infantry;
    const boss = types[u.type].raid;
    let amount;
    switch (kind) {
      case 'tesla':
        amount = 85;
        if (machine && !boss) u.disabled = Math.max(u.disabled, g.time + 1);
        break;
      case 'blossom':
        amount = u.chilled > g.time ? 115 : 65;
        break;
      case 'broadside':
        amount = 32 * Math.ceil((6 - i) / hits.length);
        break;
      case 'crescent':
        amount = 110;
        break;
      case 'tribute':
        u.shield = Math.max(0, u.shield - 75);
        amount = 75;
        break;
      case 'sunbird':
        amount = 76;
        if (!(u.burning > g.time + 3)) {
          u.burning = g.time + 3;
          u.burnTeam = team;
        }
        break;
      case 'hammer':
        amount = machine ? 142 : 82;
        break;
      case 'hunt':
        amount = u.chilled > g.time ? 220 : 165;
        break;
      case 'lance':
        amount = 126;
        break;
    }
    hurt(g, u, amount, team, a.source);
  }
  a.resolved = true;
}
