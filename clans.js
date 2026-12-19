'use strict';

// Only clan orders can create these units. They use the same collision, combat
// and ownership rules as the regular army, without a second production queue.
const clans = (() => {
  types.camp = troop(
    'Rolling Camp',
    null,
    null,
    85,
    types.market.hp,
    0,
    0,
    76,
    'Nine Banners · Mobile market',
    'Deploy on clear land with V to hire crews and launch ambushes.',
    { faction: 2 }
  );
  types.hideout = structure(
    'Hideout',
    80,
    430,
    300,
    5,
    -10,
    'Nine Banners · Ambush route',
    'Smuggle a squad here from a deployed Black Market. Scans and detectors expose the entrance.',
    { faction: 2, defense: true, stealth: true, sight: 265 }
  );
  types.windrider = troop(
    'Windrider',
    null,
    'market',
    61,
    325,
    395,
    12,
    128,
    'Wind Clan · River cavalry',
    'Cross rivers, steal cargo from supply lines and hunt aircraft with twin cannons.',
    { faction: 2, domain: 'hover', targets: 'any', raidFreight: true, damage: 23, antiAir: 2, range: 161, delay: 0.85 }
  );
  types.rockbreaker = troop(
    'Rockbreaker',
    null,
    'market',
    84,
    580,
    590,
    15,
    49,
    'Stone Clan · Siege crew',
    'A slow railgun carriage that tears through armored vehicles and defenses. Needs air cover.',
    { faction: 2, damage: 75, antiArmor: 1.6, demolition: 1.75, antiInfantry: 0.48, range: 213, delay: 2.25 }
  );

  const contracts = { wind: 'windrider', stone: 'rockbreaker' };
  const vehicles = [
    'vanguard',
    'siege',
    'flak',
    'skimmer',
    'chimera',
    'jackal',
    'hook',
    'breaker',
    'kiln',
    'arbalest',
    'frostwheel',
  ];
  const ready = (g, u) => active(u) && u.disabled <= g.time;
  const signed = (t, clan) => t.clan === clan || t.auxClan === clan;
  const markets = (g, t) => g.list(t.id, 'market').filter(u => ready(g, u));
  const full = t => t.count + t.queued >= t.cap;
  const recovering = (g, at) => (at > g.time ? Math.ceil(at - g.time) + 's remaining' : '');
  const fee = (t, cost) => (t.credits < cost ? 'Needs ' + cost + ' credits' : '');
  const copyCost = t => Math.round(types[t.blueprint].cost * 0.8);
  const boardRange = t => (t.path === 'guerrilla' ? 220 : 170);
  const threshold = t => (t.path === 'guerrilla' ? 60 : 45);
  const canBoardFrom = (g, t, u) =>
    u.team === t.id && ready(g, u) && (u.type === 'hero' || u.type === 'engineer' || types[u.type].raidFreight);
  const hideoutLimit = t => (t.path === 'guerrilla' ? 2 : 1);
  const loadRadius = 185;

  function toggle(g, u) {
    const t = g.teams[u?.team],
      pack = u?.type === 'market';
    if (!factionPlay(g) || t?.side !== 2 || (!pack && u.type !== 'camp') || !ready(g, u) || u.protected)
      return 'Camp unavailable';
    if (pack && u.queue.length) return 'Finish or cancel queued orders first';
    if (u.pinned > g.time) return 'Camp pinned';
    if (!pack) {
      const error = g.placement(t.id, 'market', u, u);
      if (error) return error + ' · Drive to clear ground';
    }
    // Keep the same actor, health and incoming shots across a change in footprint.
    u.type = pack ? 'camp' : 'market';
    u.building = !pack;
    u.width = types[u.type].width;
    u.radius = u.width * (pack ? 0.3 : 0.41);
    u.queue = [];
    u.orders = [];
    u.primary = false;
    u.repair = u.paused = false;
    u.rally = null;
    u.stance = 'guard';
    setOrder(u, null);
    g.rebuild();
    g.recount();
    g.updateVision();
    g.effect(pack ? 'warp' : 'built', u);
    g.message(t.id, 'move', pack ? 'Rolling Camp · Press V to deploy' : 'Black Market deployed', u);
    return '';
  }

  function crew(g, t, v) {
    return closest(v, g.nearby(v, boardRange(t)), u => canBoardFrom(g, t, u) && g.nav.clearShot(u, v));
  }
  function boardError(g, t, v) {
    if (!active(v) || !g.hostile(t.id, v.team) || !g.visible(v, t.id)) return 'Target a visible enemy vehicle';
    if (!vehicles.includes(v.type) || v.scripted || v.immune || v.protected || v.refit || v.expires)
      return 'This vehicle cannot be seized';
    if (full(t)) return 'Unit capacity reached';
    if (v.hp > (v.max * threshold(t)) / 100) return 'Reduce vehicle health to ' + threshold(t) + '%';
    if (!crew(g, t, v)) return 'Move a commander, engineer or freight raider within ' + boardRange(t);
    return recovering(g, t.boardAt);
  }
  function board(g, t, v) {
    const error = boardError(g, t, v);
    if (error) return error;
    const boarding = crew(g, t, v);
    g.message(v.team, 'attack', g.label(v) + ' seized by Nine Banners', v);
    // Normalize wave scaling and faction bonuses. Keep actual damage, veteran
    // rank and identity so existing shots still track the stolen hull.
    v.hp *= types[v.type].hp / v.max;
    v.max = types[v.type].hp;
    v.team = t.id;
    v.side = t.side;
    v.shield = v.barrier = v.veiled = v.aegis = v.overdrive = 0;
    v.deployed = false;
    v.orders = [];
    v.stance = 'guard';
    delete v.wave;
    delete v.destination;
    delete v.service;
    delete v.hooked;
    delete v.parkedSince;
    // Fired shots and laid mines still belong to the original crew.
    for (const shot of g.shots) if (shot.source === v.id) shot.source = 0;
    for (const mine of g.story.mines || []) if (mine.source === v.id) mine.source = 0;
    setOrder(v, null);
    t.captured++;
    t.boardAt = g.time + 30;
    t.blueprint = v.type;
    t.blueprintDomain = v.domain;
    g.recount();
    g.updateVision();
    g.effect('arc', boarding, { to: point(v), color: '#ffcf65' });
    g.effect('capture', v);
    g.message(t.id, 'capture', g.label(v) + ' seized · Design available at Black Market', v);
    return '';
  }

  function recruit(g, t, c) {
    const copying = c.action === 'copy',
      clan = c.type ?? t.clan;
    if (copying && !vehicles.includes(t.blueprint)) return 'Seize a vehicle to learn its design';
    if (!copying && (!Object.hasOwn(contracts, clan) || !signed(t, clan))) return 'Sign this clan first';
    const marketsOpen = markets(g, t);
    const source =
      c.id == null ? marketsOpen.find(u => u.primary) || marketsOpen[0] : marketsOpen.find(u => u.id === c.id);
    if (!source) return 'Deploy a Black Market';
    if (full(t)) return 'Unit capacity reached';
    const type = copying ? t.blueprint : contracts[clan],
      d = types[type];
    const cost = copying ? copyCost(t) : d.cost;
    const error = recovering(g, t.hireAt) || fee(t, cost);
    if (error) return error;
    const unit = g.spawn(source, type);
    if (!unit) return 'Clear the camp exit';
    // A Shanhe Skimmer's amphibious drive is part of its stolen design.
    if (copying && t.blueprintDomain) unit.domain = t.blueprintDomain;
    g.spend(t.id, cost);
    t.hireAt = g.time + (copying ? Math.max(12, d.time) : d.time) * (t.path === 'legion' ? 0.65 : 1);
    t.trained++;
    g.recount();
    g.effect('warp', unit);
    g.message(t.id, 'newunit', g.label(unit) + (copying ? ' copied' : ' joined your army'), unit);
    return '';
  }

  function canAmbush(g, t, u, sources = markets(g, t)) {
    return (
      ready(g, u) &&
      u.team === t.id &&
      !u.scripted &&
      !u.expires &&
      !u.deployed &&
      !(u.pinned > g.time) &&
      isFighter(u) &&
      (u.domain === 'land' || u.domain === 'hover') &&
      sources.some(v => near(v, u, loadRadius))
    );
  }
  function ambush(g, t, exit, ids) {
    if (!ready(g, exit) || exit.team !== t.id || exit.type !== 'hideout') return 'Choose a ready hideout';
    if (t.ambushAt > g.time) return recovering(g, t.ambushAt);
    const sources = markets(g, t);
    let moved = 0;
    for (const id of new Set(Array.isArray(ids) ? ids : [])) {
      const u = g.get(id);
      if (!canAmbush(g, t, u, sources)) continue;
      const angle = moved * 2.39996;
      const cell = g.nav.nearest(exit.x + 87 * simCos(angle), exit.y + 87 * simSin(angle), u.domain, 6);
      if (cell < 0) continue;
      u.orders = [];
      setOrder(u, null);
      g.effect('warp', u);
      Object.assign(u, centerOf(cell), { disabled: g.time + 0.32 });
      if (t.path === 'guerrilla') {
        u.veiled = Math.max(u.veiled || 0, g.time + 5);
        u.reveal = 0;
      }
      g.effect('warp', u);
      if (++moved === 5) break;
    }
    if (!moved) return 'Move surface fighters within ' + loadRadius + ' of a deployed market';
    exit.reveal = g.time + 7;
    t.ambushAt = g.time + 30;
    g.indexUnits();
    g.updateVision();
    g.message(t.id, 'landing', 'Ambush · ' + moved + ' deployed', exit);
    return '';
  }

  function order(g, t, c, p) {
    const u = g.get(c.id);
    if (c.action === 'camp') return u?.team === t.id ? toggle(g, u) : 'Select your camp';
    if (c.action === 'board') return board(g, t, g.get(c.target));
    if (c.action === 'recall') {
      if (u?.team !== t.id || u.type !== 'hideout' || u.hp <= 0) return 'Select your hideout';
      u.removed = true;
      u.hp = 0;
      g.cleanUp();
      return '';
    }
    if (!t.online) return 'Restore power first';
    if (!markets(g, t).length) return 'Deploy a Black Market';
    if (c.action === 'contract') {
      const clan = c.type;
      if (!Object.hasOwn(contracts, clan) || signed(t, clan)) return 'Choose a new clan';
      if (t.clan && t.path !== 'legion') return 'Mercenary empire required for a second clan';
      if (fee(t, 360)) return fee(t, 360);
      g.spend(t.id, 360);
      if (t.clan) t.auxClan = clan;
      else t.clan = clan;
      g.message(t.id, 'research', types[contracts[clan]].name + ' contract signed', t.home);
      return '';
    }
    if (c.action === 'hire' || c.action === 'copy') return recruit(g, t, c);
    if (c.action === 'ambush') return ambush(g, t, u, c.ids);
    if (c.action === 'outpost' && p) {
      if (g.list(t.id, 'hideout').length >= hideoutLimit(t)) return 'Recall a hideout first';
      const error = fee(t, types.hideout.cost) || g.placement(t.id, 'hideout', p);
      if (error) return error;
      g.spend(t.id, types.hideout.cost);
      g.create(t.id, 'hideout', p.x, p.y, 0).protected = true;
      g.rebuild();
      g.message(t.id, 'building', 'Hideout started', p);
      return '';
    }
    return 'Unknown camp order';
  }

  // Rubble belongs to whoever gets there first. Selling, abandoning unfinished
  // projects and destroying your own structures must never generate a windfall.
  function reclaim(g, u) {
    const price = types[u.type].cost;
    if (!g.story.wrecks || u.team < 0 || u.progress < 1 || u.expires || u.protected || !price || u.type === 'wall')
      return;
    (g.story.ruins ??= []).push({ ...point(u), team: u.team, value: Math.round(price * 0.3), until: g.time + 45 });
  }
  function tick(g) {
    if (!g.story.ruins?.length) return;
    g.story.ruins = g.story.ruins.filter(r => {
      if (r.until <= g.time) return false;
      const picker = closest(
        r,
        g.nearby(r, 155),
        u =>
          u.side === 2 &&
          ready(g, u) &&
          g.hostile(u.team, r.team) &&
          (['hero', 'engineer', 'camp', 'caravan', 'magpie'].includes(u.type) || (canSalvage(u) && u.domain !== 'air'))
      );
      if (!picker) return true;
      const t = g.teams[picker.team];
      t.credits += r.value;
      t.salvaged += r.value;
      g.effect('arc', r, { to: point(picker), color: '#ffcf65' });
      g.effect('deposit', picker, { value: r.value });
      g.message(t.id, 'salvage', 'Ruins reclaimed · +' + r.value + ' credits', picker, 1);
      return false;
    });
  }

  function actions(g, t, selection) {
    const result = [];
    const sources = markets(g, t),
      camp = selection.find(u => u.type === 'market' || u.type === 'camp');
    const id = camp?.type === 'market' ? camp.id : undefined;
    const offline = !sources.length ? 'Deploy a Black Market' : !t.online ? 'Restore power first' : '';
    const hiring =
      offline ||
      (id && !ready(g, camp) ? 'Camp unavailable' : '') ||
      recovering(g, t.hireAt) ||
      (full(t) ? 'Unit capacity reached' : '');
    const hideouts = g.list(t.id, 'hideout');
    if (camp) {
      const pack = camp.type === 'market';
      result.push({
        action: 'camp',
        id: camp.id,
        icon: 'deploy',
        title: pack ? 'Pack camp' : 'Deploy camp',
        badge: 'V',
        desc: pack
          ? 'Turn this market into a mobile camp. Move it to the front, then press V to deploy.'
          : 'Reopen the Black Market here. The camp can deploy on clear land away from your base.',
        disabled:
          !ready(g, camp) || camp.pinned > g.time
            ? 'Camp unavailable'
            : pack && camp.queue.length
              ? 'Finish queued orders'
              : '',
        group: 'Caravan',
      });
    }
    for (const [clan, type] of Object.entries(contracts)) {
      const d = types[type];
      if (signed(t, clan)) {
        result.push({
          action: 'hire',
          type: clan,
          id,
          title: 'Hire ' + d.name,
          icon: 'army',
          badge: d.cost + ' cr',
          desc: d.desc + ' Arrives immediately. Shares hiring cooldown with copies.',
          disabled: hiring || fee(t, d.cost),
          group: 'Mercenaries',
        });
      } else if (!t.clan || t.path === 'legion') {
        result.push({
          action: 'contract',
          type: clan,
          title: clan === 'wind' ? 'Sign Wind Clan' : 'Sign Stone Clan',
          icon: clan === 'wind' ? 'sunbird' : 'hammer',
          badge: '360 cr',
          desc:
            'Unlock ' +
            d.name +
            ' for ' +
            d.cost +
            ' credits per hire. ' +
            d.desc +
            ' Only Mercenary empire may sign both clans.',
          disabled: offline || fee(t, 360),
          group: 'Mercenaries',
        });
      }
    }
    result.push({
      action: 'board',
      aim: 'enemy',
      title: 'Seize vehicle',
      icon: 'hunt',
      badge: threshold(t) + '% HP',
      desc:
        'Target a damaged enemy combat vehicle within ' +
        boardRange(t) +
        ' of your commander, engineer or freight raider. Learn its design. Recharges in 30s.',
      disabled: recovering(g, t.boardAt) || (full(t) ? 'Unit capacity reached' : ''),
      group: 'Spoils',
    });
    if (t.blueprint)
      result.push({
        action: 'copy',
        id,
        title: 'Copy ' + types[t.blueprint].name,
        icon: 'copy',
        badge: copyCost(t) + ' cr',
        desc: 'Build a copy of the last vehicle seized for 80% of its base cost. Shares the mercenary cooldown.',
        disabled: hiring || fee(t, copyCost(t)),
        group: 'Spoils',
      });
    if (hideouts.length < hideoutLimit(t))
      result.push({
        action: 'outpost',
        title: 'Place hideout',
        aim: 'point',
        icon: 'location',
        badge: types.hideout.cost + ' cr',
        desc: 'Place within 220 of your surface unit. After 5s, send troops from a market. Needs 10 power. Scans reveal hideouts.',
        disabled: offline || fee(t, types.hideout.cost),
        group: 'Ambush routes',
      });
    if (!hideouts.length) return result;
    const fighters = selection.some(u => !u.building) ? selection : g.list(t.id);
    const ids = fighters
      .filter(u => canAmbush(g, t, u, sources))
      .slice(0, 5)
      .map(u => u.id);
    hideouts.forEach((exit, i) => {
      const name = hideouts.length > 1 ? ' ' + (i + 1) : '';
      result.push({
        action: 'ambush',
        id: exit.id,
        ids,
        title: 'Ambush' + name,
        icon: 'drop',
        badge: ids.length + '/5',
        desc:
          'Send up to 5 surface fighters within ' +
          loadRadius +
          ' of a market to this hideout. Select fighters to choose who goes. Reveals the exit for 7s.',
        disabled:
          offline ||
          (!ready(g, exit) ? 'Hideout unavailable' : '') ||
          recovering(g, t.ambushAt) ||
          (!ids.length ? 'Gather fighters at market' : ''),
        group: 'Ambush routes',
      });
      if (selection.includes(exit))
        result.push({
          action: 'recall',
          id: exit.id,
          title: 'Recall hideout' + name,
          icon: 'exit',
          desc: 'Remove this entrance without a refund to open a new route.',
          group: 'Ambush routes',
        });
    });
    return result;
  }

  function draw(ctx, g, view, time, ui) {
    const t = g.teams[view.local];
    if (t.side !== 2) return;
    ctx.save();
    const scale = Math.max(0.6, view.scale);
    for (const r of g.story.ruins || []) {
      if (!view.onScreen(r, 60) || !g.hostile(t.id, r.team) || (!replay?.reveal && !g.vision[t.id].lit[fogIndex(r)]))
        continue;
      oval(ctx, r.x, r.y, 34, 20, '#ffbd2829', '#fed677', 1.5 / scale);
      stamp(ctx, 'scrap', r.x, r.y, 53, 35);
      label(ctx, '+' + r.value + ' cr', r.x, r.y - 20, '#ffde7f', 13 / scale);
    }
    const hideouts = g.list(t.id, 'hideout');
    if (hideouts.length) {
      const sources = markets(g, t);
      const selected = ui?.selected;
      const squad = selected && [...selected].some(id => canAmbush(g, t, g.get(id), sources));
      for (const market of sources) {
        if (squad || selected?.has(market.id))
          oval(ctx, market.x, market.y, loadRadius, loadRadius, '#fecd6b0a', '#fecd6b9a', 1.5 / scale);
      }
      hideouts.forEach((u, i) => {
        const source = closest(u, sources);
        const color = ready(g, u) && t.online && source && !(t.ambushAt > g.time) ? '#ffcf65' : '#a1adba';
        if (source && (squad || selected?.has(u.id) || selected?.has(source.id))) {
          ctx.save();
          ctx.setLineDash([10 / scale, 10 / scale]);
          if (settings.motion) ctx.lineDashOffset = -time * 34;
          line(ctx, source.x, source.y - 25, u.x, u.y - u.width * 0.2, color + 'ad', 1.65 / scale);
          ctx.restore();
        }
        if (hideouts.length > 1) label(ctx, String(i + 1), u.x, u.y + 24, color, 13 / scale);
      });
    }
    ctx.restore();
  }

  function preview(ctx, g, view, t, cmd, p) {
    ctx.save();
    const w = 1.5 / view.scale;
    if (cmd.action === 'outpost') {
      for (const u of g.list(t.id)) {
        const r = g.buildReach(u, 'hideout');
        if (r && near(u, p, r + 55)) oval(ctx, u.x, u.y, r, r, '#fbc36109', '#ffcc66ac', w);
      }
      const color = g.placement(t.id, 'hideout', p) ? '#ff675c' : '#7af5ae';
      oval(ctx, p.x, p.y, 38, 27, color + '40', color, w);
      const market = closest(p, markets(g, t));
      if (market) line(ctx, market.x, market.y, p.x, p.y, color + '8c', w);
    } else if (cmd.action === 'board') {
      for (const u of g.actors) {
        if (!view.onScreen(u, boardRange(t))) continue;
        if (canBoardFrom(g, t, u)) oval(ctx, u.x, u.y, boardRange(t), boardRange(t), '#ffcb560a', '#ffcb569f', w);
        if (!boardError(g, t, u)) oval(ctx, u.x, u.y, u.radius + 11, u.radius + 7, '#69ee952f', '#72ffb2', w * 2);
      }
    }
    ctx.restore();
  }

  return {
    actions,
    order,
    toggle,
    reclaim,
    tick,
    draw,
    preview,
    canAmbush,
    canBoard: (g, t, v) => !boardError(g, t, v),
  };
})();
