'use strict';

// Style and terrain come first. Use public faction picks to bias the coin
// toss toward mobility against fortifications and raiding against armor.
function choosePath(g, t) {
  const air = g.arena.islands || t.style === 'air',
    holding = t.style === 'fortify' || t.ai.opening === 'expand' || g.story.kind === 'survival',
    raiding = t.style === 'rush' || t.style === 'spy',
    foes = g.teams.filter(v => g.hostile(t.id, v.id)),
    counter = foes.some(v => v.side === (t.side === 2 ? 1 : 0)),
    alternate = (((g.options.seed || g.seed) + t.id) & 3) < (counter ? 3 : 2);
  if (!t.side) {
    if (holding) return 'fortress';
    return air || raiding || g.options.mode === 'control' || alternate ? 'mobile' : 'fortress';
  }
  if (t.side === 1) {
    if (air) return 'air';
    if (holding || t.ai.airUntil > g.time) return 'armor';
    return t.ai.fortsUntil > g.time || (!raiding && alternate) ? 'air' : 'armor';
  }
  if (raiding) return 'guerrilla';
  return air || holding || t.ai.armorUntil > g.time || !alternate ? 'legion' : 'guerrilla';
}

function factionTactics(g, t, units, goal) {
  const order = (action, args) => !g.command(t.id, { act: 'faction', action, ...args });
  if (!t.path) order('path', { type: choosePath(g, t) });

  // Cool each assembly line independently. React before the next long plan
  // cycle, even when resources run out or a player hands over a hot factory.
  if (t.side === 1 && t.online) {
    for (const u of units) {
      if (u.type !== 'factory' || !active(u) || u.disabled > g.time) continue;
      const busy = !u.paused && u.queue.length;
      if (u.overclock ? !busy || u.heat >= 68 : busy && !(u.heat > 10)) order('overclock', { id: u.id });
    }
  }
  if (t.ai.nextTactic > g.time) return;
  t.ai.nextTactic = g.time + 4;
  // Preserve the first refinery, flight deck or infiltrator budget before
  // commissioning optional refits, fusions and mercenary contracts.
  if (g.skirmish && t.credits < (t.ai.saving || 0) + 600) return;
  if (g.skirmish && !t.ai.wave && t.credits < 2200) {
    if (t.ai.opening === 'expand' && !t.ai.expanded) return;
    if (t.style === 'spy' && !t.ai.spyAt) return;
    if (t.style === 'air' && t.side !== 1) return;
  }
  if (t.side === 0) directGrid(g, t, units, goal, order);
  else if (t.side === 1) refitDivision(g, t, units, order);
  else directClans(g, t, units, goal, order);
}

function directGrid(g, t, units, goal, order) {
  if (!t.online || !t.ready.sunwell) return;
  const fighting = units.filter(u => active(u) && u.energized && (u.target || g.time - u.hitAt < 3));
  const focus = !fighting.length ? 'industry' : fighting.some(u => u.shield < u.barrier / 3) ? 'shields' : 'weapons';
  if (t.gridFocus !== focus && !(t.gridUntil > g.time)) order('grid', { type: focus });
  const stand = g.story.kind === 'survival',
    front = closest(goal, units, u => u.linked && !u.moving && (!stand || near(u, t.home, 460)));
  if (!front) return;
  if (front.id !== t.beacon) order('beacon', point(front));
  if (!t.ready.refinery || t.credits < 730) return;
  if (t.credits > 1250 && !units.some(u => u.type === 'titan') && order('fusion')) return;

  const foe = closest(
    front,
    g.actors,
    v => g.hostile(t.id, v.team) && isFighter(v) && near(v, front, 475) && g.visible(v, t.id)
  );
  const bearing = simAngle((foe || goal).y - front.y, (foe || goal).x - front.x);
  const site = (r, flanking) => ({
    x: front.x + simCos(bearing + flanking) * r,
    y: front.y + simSin(bearing + flanking) * r,
  });
  if (foe && foe.domain !== 'air') {
    // Leave a central lane open for units emerging from the beacon.
    for (const action of ['sentry', 'screen']) {
      const existing = action === 'screen' ? 'screenWall' : 'sentry';
      if (t[action + 'Until'] > g.time || units.some(u => u[existing] && near(u, front, 210))) continue;
      for (const angle of [0.6, -0.6, 1.1, -1.1]) {
        const p = site(action === 'sentry' ? 108 : 166, angle);
        if (!shanhe.plan(g, t, action, p).error && order(action, p)) return;
      }
    }
  } else if (
    !foe &&
    !stand &&
    t.path === 'mobile' &&
    t.credits > 1500 &&
    !(t.spanUntil > g.time) &&
    !units.some(u => u.span)
  ) {
    // Probe only scouted water between the last relay and our destination.
    for (let r = 0; r < GRID_REACH; r += 48) {
      const p = site(r, 0);
      if (g.nav.terrain[indexAt(p.x, p.y)] !== 2 || !g.vision[t.id].lit[fogIndex(p)]) continue;
      if (!shanhe.plan(g, t, 'span', p).error && order('span', p)) break;
    }
  }
}

function refitDivision(g, t, units, order) {
  if (!t.online || !t.ready.refinery || t.credits < 1050) return;
  const factories = units.filter(u => u.type === 'factory' && active(u) && u.disabled <= g.time);
  const open = factories.find(u => !u.wing);
  if (open) {
    const flight =
      t.path === 'air' ? !factories.some(u => u.wing === 'deck') : factories.some(u => u.wing === 'foundry');
    if (order('wing', { id: open.id, type: flight ? 'deck' : 'foundry' })) return;
  }
  const tanks = units.filter(u => u.type === 'vanguard' && active(u) && !u.refit && !u.order && !u.target);
  const tank = tanks.find(u => factories.some(b => near(b, u, 260)));
  if (!tank) return;
  const has = type => units.some(u => u.type === type || u.refit?.type === type);
  const type =
    t.ai.airUntil > g.time && !has('flak')
      ? 'flak'
      : (t.ai.fortsUntil > g.time || has('breaker')) && !has('siege')
        ? 'siege'
        : t.path === 'armor' && (!has('breaker') || tanks.length > 1)
          ? 'breaker'
          : null;
  if (type) order('refit', { ids: [tank.id], type });
}

function directClans(g, t, units, goal, order) {
  for (const u of units) {
    if (u.type !== 'camp' || !active(u) || u.order || u.disabled > g.time) continue;
    if (!order('camp', { id: u.id })) {
      const site = openSpot(g, 'market', u, 240);
      if (site && canReachFront(g, u, site)) giveOrder(g, [u], 'move', site);
    }
  }
  if (!(t.boardAt > g.time)) {
    const prize = g.actors.find(v => clans.canBoard(g, t, v));
    if (prize && order('board', { target: prize.id })) return;
  }
  if (!t.online || !t.ready.market) return;
  const stand = g.story.kind === 'survival';
  // Keep one vehicle line running at home. Reinforce a captured objective
  // with the spare market once the route is clear.
  if (!stand && t.ready.market > 1 && !units.some(u => u.type === 'camp')) {
    const markets = units.filter(u => u.type === 'market' && active(u) && near(u, t.home, 475));
    const spare = markets.length > 1 && markets.find(u => !u.primary && !u.queue.length && !u.protected);
    const post = spare && closest(goal, units, u => types[u.type].strategic && !near(u, t.home, 820));
    if (post && !g.actors.some(u => g.hostile(t.id, u.team) && near(u, post, 400) && g.visible(u, t.id))) {
      const site = openSpot(g, 'market', post, 175);
      if (site && canReachFront(g, spare, site) && order('camp', { id: spare.id })) giveOrder(g, [spare], 'move', site);
    }
  }
  const outpost = closest(goal, units, u => u.type === 'hideout' && active(u));
  if (!stand && outpost && !(t.ambushAt > g.time)) {
    const crew = units.filter(u => !u.target && !u.order && !u.service && clans.canAmbush(g, t, u)).slice(0, 5);
    if (crew.length >= 2 && order('ambush', { id: outpost.id, ids: crew.map(u => u.id) })) {
      giveOrder(g, crew, 'attackMove', goal);
      return;
    }
  }
  if (!t.ready.refinery || t.credits < 675) return;
  const wind = g.arena.islands || t.ai.airUntil > g.time || t.path === 'guerrilla';
  if (!t.clan) {
    order('contract', { type: wind ? 'wind' : 'stone' });
    return;
  }
  const hideouts = units.filter(u => u.type === 'hideout');
  if (!stand && (!hideouts.length || (t.path === 'guerrilla' && hideouts.length === 1))) {
    const scout = closest(
      goal,
      units,
      u => active(u) && isFighter(u) && g.buildReach(u, 'hideout') && !near(u, t.home, 500)
    );
    if (scout && (!hideouts.length || dist(goal, scout) + 420 < dist(goal, hideouts[0]))) {
      const site = openSpot(g, 'hideout', scout, 160);
      if (site && !g.placement(t.id, 'hideout', site) && order('outpost', point(site))) return;
    }
  }
  if (
    t.path === 'legion' &&
    t.hireAt &&
    !t.auxClan &&
    t.credits > 800 &&
    order('contract', { type: t.clan === 'wind' ? 'stone' : 'wind' })
  )
    return;
  if (t.count + t.queued >= Math.min(t.cap, modes[t.difficulty].size * 5 + 8) || t.hireAt > g.time) return;
  if (t.blueprint && t.credits > types[t.blueprint].cost * 0.8 + 370 && order('copy')) return;
  const riders = units.filter(u => u.type === 'windrider').length;
  const type = t.auxClan ? (wind || !riders ? 'wind' : 'stone') : t.clan;
  if (t.credits > (type === 'wind' ? 765 : 960)) order('hire', { type });
}
