'use strict';

const canSalvage = u => !u.building && !u.expires && !types[u.type].infantry && types[u.type].cost > 0;
const scrapCost = (t, d) => (d.scrap ? d.scrap - Number(t.commander === 6) : 0);

function gainScrap(g, t, unit) {
  t.scrap++;
  g.effect('arc', unit, { to: { x: unit.x, y: unit.y - 42 }, color: '#ffdc61' });
  g.message(t.id, 'salvage', '+1 scrap · ' + t.scrap + ' in stock', unit, 1);
}

// Wrecks are neutral. A raiding crew must stay near the fight or return before
// another captain claims the hull. Resolve ties in stable actor order.
function recoverWrecks(g) {
  if (!g.story.wrecks?.length) return;
  g.story.wrecks = g.story.wrecks.filter(w => {
    if (w.until <= g.time) return false;
    const crew = closest(
      w,
      g.nearby(w, g.options.rulesVersion >= 8 ? fieldKits[6].radius : 155),
      u =>
        u.side === 2 &&
        active(u) &&
        u.disabled <= g.time &&
        (near(w, u, 155) || (u.legend === 6 && u.specialReady <= g.time)) &&
        (u.type === 'hero' || u.type === 'caravan' || u.type === 'magpie' || (canSalvage(u) && u.domain !== 'air'))
    );
    if (!crew) return true;
    if (crew.legend === 6 && crew.specialReady <= g.time) {
      crew.hp = Math.min(crew.max, crew.hp + 45);
      useTalent(g, crew, w, '+1 scrap');
    }
    gainScrap(g, g.teams[crew.team], crew);
    g.effect('arc', w, { to: point(crew), color: '#ffdc61' });
    return false;
  });
}

function plunder(g, attacker, target) {
  const t = g.teams[attacker.team],
    enemy = g.teams[target.team];
  if (!g.hostile(t.id, target.team) || target.scripted || target.looted > g.time) return;
  const freight = target.type === 'harvester';
  if (!freight && target.type !== 'refinery') return;
  const amount = Math.min(
    Math.floor(freight ? target.cargo : enemy.credits),
    (freight ? 80 : 65) * (t.commander === 7 ? 2 : 1)
  );
  if (!amount) return;
  if (freight) target.cargo -= amount;
  else enemy.credits -= amount;
  target.looted = g.time + 3;
  t.credits += amount;
  t.plundered += amount;
  g.effect('deposit', attacker, { value: amount });
  g.effect('arc', target, { to: point(attacker), color: '#ffd355' });
  g.message(t.id, 'salvage', 'Freight raid · +' + amount + ' credits', target, 2.5);
  g.message(enemy.id, 'attack', 'Supply raid · ' + amount + ' stolen', target, 5);
}

// Copy an actual enemy upgrade first. A crew can also reverse-engineer the
// equipment at an unresearched installation, even early in the battle.
function stealTech(g, t, facility) {
  const enemy = g.teams[facility.team];
  const plans = {
    refinery: 'drills',
    factory: 'servos',
    barracks: 'mastery',
    relay: 'optics',
    lab: 'flux',
    hq: 'armor',
  };
  const pending = new Set(g.list(t.id, 'lab').flatMap(u => u.queue.map(j => j.type)));
  const tech = [...enemy.upgrades, plans[facility.type] || 'optics'].find(
    k => categories.tech[2].includes(k) && !t.tech[k] && !pending.has(k)
  );
  if (!tech) {
    gainScrap(g, t, facility);
    return;
  }
  t.tech[tech] = true;
  t.upgrades.push(tech);
  g.message(t.id, 'research', 'Stolen plans · ' + types[tech].name, facility);
  g.effect('capture', facility);
}

function toggleCaravan(g, u) {
  if (u.side !== 2 || !isHeadquarters(u) || !active(u) || u.disabled > g.time || u.protected) return 'HQ unavailable';
  const t = g.teams[u.team],
    pack = u.building;
  if (!pack) {
    const error = g.placement(t.id, 'hq', u, u);
    if (error) return error + ' · Move to clear ground to deploy';
  }
  // Keep identity, damage and incoming shots across the change of footprint.
  u.type = pack ? 'caravan' : 'hq';
  u.building = !pack;
  u.width = types[u.type].width;
  u.radius = u.width * (pack ? 0.3 : 0.41);
  u.repair = false;
  u.queue = [];
  u.route = [];
  u.orders = [];
  u.stance = 'guard';
  setOrder(u, null);
  if (!pack) t.home = point(u);
  g.rebuild();
  g.recount();
  g.updateVision();
  g.effect(pack ? 'warp' : 'built', u);
  g.message(t.id, 'move', pack ? 'Caravan ready · Move, then deploy on clear land' : 'Citadel online', u);
  return '';
}
