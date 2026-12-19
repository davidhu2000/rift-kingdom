'use strict';

// Factory wings share the hull, queue, rally point and power connection of their host.
const meridian = (() => {
  const radius = 260;
  const wings = {
    foundry: ['Armor bay', 500, 'unit', 'Vehicles build 25% faster. Refit siege guns without a Lab.'],
    deck: ['Flight deck', 600, 'air', 'Train aircraft here from the Aircraft tab, even without a Hangar.'],
  };
  const fittings = {
    vanguard: ['Main gun', 'unit', 'Return to a mobile anti-armor cannon.'],
    flak: ['Air defense', 'air', 'Long-range missiles against aircraft only.'],
    siege: ['Siege gun', 'deploy', 'Incendiary shells. Deploy for extra reach.'],
    breaker: ['Ironclad', 'hold', 'Assault hull. Front plates absorb 45% of direct ground fire.'],
  };

  function rate(g, t, u, spec) {
    if (u.type !== 'factory' || !t.online || u.disabled > g.time) return 1;
    const boost = u.overclock ? 2 : 1;
    if (u.wing === 'foundry' && spec.domain !== 'air') return boost * 1.25;
    if (u.wing === 'deck' && spec.source === 'hangar')
      return boost * (t.path === 'air' ? 1.4 : 1) * (t.commander === 5 ? 1.3 : 1);
    return boost;
  }

  function factoryError(g, t, u) {
    if (!active(u) || u.type !== 'factory' || u.team !== t.id) return 'Select a completed Factory';
    if (u.disabled > g.time) return 'Factory offline · ' + Math.ceil(u.disabled - g.time) + 's';
    if (!t.online) return 'Restore grid power';
    return '';
  }

  function wingError(g, t, u, wing) {
    if (!Object.hasOwn(wings, wing)) return 'Unknown Factory wing';
    return (
      factoryError(g, t, u) ||
      (u.wing ? 'Wing already installed' : t.credits < wings[wing][1] ? 'Insufficient credits' : '')
    );
  }

  const chassis = u => active(u) && !u.scripted && !u.expires && Object.hasOwn(fittings, u.type);
  // Quote and execute from the same rules. A mixed control group can include distant units.
  function quote(g, t, units, type) {
    const jobs = [];
    let cost = 0;
    const sites = g.active(t.id, 'factory').filter(u => u.disabled <= g.time);
    if (!t.online || !sites.length) return { jobs, error: 'Requires a powered Factory' };
    const needsBay = (type === 'siege' && !t.ready.lab) || (type === 'breaker' && !(t.ready.lab && t.ready.arsenal));
    if (needsBay && type === 'breaker' && t.path !== 'armor') return { jobs, error: 'Requires Siege Arsenal + Lab' };
    const heavy = t.path === 'armor';
    let error = 'Bring a chassis within 260 of a Factory';
    for (const u of units) {
      if (u.refit || u.type === type) continue;
      if (u.disabled > g.time) {
        error = 'Chassis temporarily disabled';
        continue;
      }
      const nearby = sites.filter(b => near(b, u, radius));
      if (!nearby.length) continue;
      // Prefer a bay for its tools, even if a plain factory is a little closer.
      const bay = closest(u, nearby, b => b.wing === 'foundry');
      if (needsBay && !bay) {
        error =
          type === 'siege' ? 'Requires a nearby Armor bay or a Lab' : 'Requires an Armor bay or Siege Arsenal + Lab';
        continue;
      }
      const price = Math.max(0, types[type].cost - types[u.type].cost) + (heavy ? 50 : 100);
      if (cost + price > t.credits) {
        error = 'Insufficient credits';
        continue;
      }
      const seconds = (heavy ? 4 : 6) - (bay ? 1 : 0);
      const factory = bay || closest(u, nearby);
      jobs.push({ id: u.id, bay: factory.id, price, seconds });
      cost += price;
    }
    return { jobs, cost, error: jobs.length ? '' : error };
  }

  // Surface the hottest running line when the player opens the council
  // from a heat warning without first selecting a specific Factory.
  function priorityFactory(g, t) {
    return g.active(t.id, 'factory').reduce((best, u) => {
      if (!best || (u.overclock && !best.overclock)) return u;
      return !!u.overclock === !!best.overclock && (u.heat || 0) > (best.heat || 0) ? u : best;
    }, null);
  }

  function actions(g, t, selection) {
    const list = [];
    const units = selection.filter(chassis);
    const pending = units.filter(u => u.refit);
    if (pending.length)
      list.push({
        action: 'cancelrefit',
        ids: pending.map(u => u.id),
        title: 'Cancel refit',
        icon: 'back',
        desc: 'Refund refit costs. The crew keeps its current weapon and orders.',
        badge: Math.ceil(Math.max(...pending.map(u => u.refit.until)) - g.time) + 's',
        group: 'Refit in progress',
      });
    if (units.length) {
      for (const [type, [title, icon, detail]] of Object.entries(fittings)) {
        if (!units.some(u => !u.refit && u.type !== type)) continue;
        const { jobs, cost, error } = quote(g, t, units, type);
        list.push({
          action: 'refit',
          type,
          ids: jobs.map(job => job.id),
          title,
          icon,
          badge: jobs.length ? cost + ' cr · ' + Math.max(...jobs.map(j => j.seconds)) + 's' : '',
          desc:
            detail +
            ' ' +
            (jobs.length ? 'Refit ' + jobs.length + ' of ' + units.length + ' selected chassis. ' : '') +
            'Crews keep rank and health percentage. The vehicle stops until ready.',
          disabled: error,
          group: 'Refit · Factory range 260',
        });
      }
      return list;
    }
    const factory = selection.find(u => u.type === 'factory') || priorityFactory(g, t);
    const group = 'Factory · ' + (factory?.wing ? wings[factory.wing][0] : 'Choose one wing');
    if (!factory?.wing)
      for (const [type, [title, price, icon, desc]] of Object.entries(wings)) {
        list.push({
          action: 'wing',
          type,
          id: factory?.id,
          title,
          icon,
          badge: price + ' cr',
          desc: desc + ' One permanent wing per Factory.',
          disabled: wingError(g, t, factory, type),
          group,
        });
      }
    list.push({
      action: 'overclock',
      id: factory?.id,
      title: factory?.overclock ? 'Cool down' : 'Overclock',
      icon: 'speed',
      badge: (factory?.heat || 0) + '% heat',
      active: !!factory?.overclock,
      hot: factory?.heat >= 75,
      group,
      desc: 'Double output. Heat rises by 10 per second while building. Cool before 100 to avoid an 8-second shutdown.',
      disabled: factoryError(g, t, factory),
    });
    return list;
  }

  function cancel(g, u) {
    g.spend(u.team, -u.refit.price);
    delete u.refit;
  }

  function order(g, t, cmd) {
    const { action, type } = cmd;
    if (action === 'wing' || action === 'overclock') {
      const factory = g.get(cmd.id);
      const error = action === 'wing' ? wingError(g, t, factory, type) : factoryError(g, t, factory);
      if (error) return error;
      if (action === 'overclock') {
        factory.overclock = !factory.overclock;
        g.message(t.id, 'queue', factory.overclock ? 'Overclock active · watch heat' : 'Factory cooling', factory);
      } else {
        g.spend(t.id, wings[type][1]);
        factory.wing = type;
        g.recount();
        g.effect('built', factory);
        g.message(t.id, 'built', wings[type][0] + ' online', factory);
      }
      return '';
    }
    if (!Array.isArray(cmd.ids)) return 'Select a chassis';
    const units = [...new Set(cmd.ids)].map(id => g.get(id)).filter(u => u?.team === t.id && chassis(u));
    if (action === 'cancelrefit') {
      if (!units.some(u => u.refit)) return 'No refit in progress';
      for (const u of units) if (u.refit) cancel(g, u);
      g.message(t.id, 'cancel', 'Refit canceled · credits returned', units[0]);
      return '';
    }
    if (action !== 'refit' || !Object.hasOwn(fittings, type)) return 'Unknown refit';
    if (!units.length) return 'Select a chassis';
    const { jobs, cost, error } = quote(g, t, units, type);
    if (error) return error;
    g.spend(t.id, cost);
    for (const { id, bay, price, seconds } of jobs) {
      const u = g.get(id);
      u.refit = { type, bay, price, until: g.time + seconds, seconds };
      u.moving = false;
      u.target = 0;
    }
    g.message(t.id, 'queue', fittings[type][0] + ' refit ×' + jobs.length, g.get(jobs[0].id));
    return '';
  }

  function refit(g, t, u) {
    const { bay, type, until } = u.refit;
    const site = g.get(bay);
    if (factoryError(g, t, site) || !near(u, site, radius) || u.disabled > g.time || u.inside) {
      cancel(g, u);
      g.message(t.id, 'cancel', 'Refit interrupted · credits returned', u, 1);
    } else if (g.time >= until) {
      const d = types[type];
      const max = Math.round(d.hp * 1.15);
      u.hp = (u.hp / u.max) * max;
      u.max = max;
      u.type = type;
      u.width = d.width;
      u.radius = Math.max(9, d.width * 0.3);
      u.deployed = false;
      delete u.refit;
      setOrder(u, u.order);
      g.effect('built', u);
      g.message(t.id, 'newunit', g.label(u) + ' refit complete', u, 1);
    }
  }

  function tick(g) {
    for (const u of g.actors) {
      if (u.side !== 1 || u.hp <= 0) continue;
      const t = g.teams[u.team];
      if (u.refit) refit(g, t, u);
      if (u.type !== 'factory' || !active(u)) continue;
      if (u.overclock || u.heat) {
        const running = u.overclock && !u.paused && u.queue.length && t.online && u.disabled <= g.time;
        u.heat = Math.max(0, (u.heat || 0) + (running ? 2 : -2));
        if (running && u.heat === 80) g.message(t.id, 'warning', 'Factory at 80% heat · switch off overclock', u, 1);
        if (u.heat === 100) {
          u.overclock = false;
          u.disabled = g.time + 8;
          g.effect('impact', u, { side: 1, heavy: true });
          g.message(t.id, 'low', 'Factory overheated · offline 8s', u);
        }
      }
      if (!t.online || u.disabled > g.time || !u.wing || g.frame % 20 !== 1) continue;
      const deck = u.wing === 'deck';
      if (t.path !== (deck ? 'air' : 'armor')) continue;
      for (const v of g.nearby(u, radius)) {
        if (
          !active(v) ||
          v.team !== u.team ||
          v.hp >= v.max ||
          v.refit ||
          v.servicedAt === g.time ||
          g.time - v.hitAt < 4
        )
          continue;
        if (deck ? v.domain !== 'air' : !chassis(v)) continue;
        v.hp = Math.min(v.max, v.hp + 35);
        v.servicedAt = g.time;
        g.effect('heal', u, { target: v.id, to: point(v) });
      }
    }
  }
  // Attach one pre-rendered module to the forecourt. Moving lights and gauges stay live.
  const wingTiles = new Map();
  function wingTile(wing) {
    if (wingTiles.has(wing)) return wingTiles.get(wing);
    const mesh = modelParts(),
      { pod, strut, parts } = mesh;
    const { both, black, steel, tin, brass, lamp, disc, rail } = wharfTools(mesh);
    const { paint, trim, skin } = hullFinishes[1];
    const ice = 0x93ebff;
    pod(0, 0, 84, 62, 0, 8, black, steel);
    pod(0, 0, 82, 58, 8, 5, trim, paint);
    for (let j = -2; j <= 2; j++) {
      pod(41, j * 8, 4, 5, 4, 7, steel, brass);
      pod(j * 9, 30, 6, 2, 4, 5, tin);
    }
    for (const side of both) {
      pod(side * 30, 28, 14, 9, 2, 16, steel, brass);
      pod(side * 30, 32, 7, 2, 7, 6, black, lamp);
    }
    if (wing === 'deck') {
      // Twin launch rails flank a landing pad and a glass observation tower.
      pod(0, 0, 103, 55, 13, 4, tin, black);
      for (const side of both) {
        pod(0, side * 25, 105, 6, 10, 8, trim, paint);
        pod(0, side * 19, 98, 2, 17, 1, ice);
        for (let x = -42; x <= 42; x += 12) pod(x, side * 25, 5, 3, 18, 2, ice);
        strut([26, side * 9, 19], [40, 0, 19], 2, 2, brass);
      }
      disc(-6, 0, 17, 17, 1, brass);
      disc(-6, 0, 18, 14, 1, steel);
      for (const s of both) pod(-6 + 6 * s, 0, 3, 17, 19, 1, ice);
      pod(-6, 0, 13, 3, 19, 1, ice);
      pod(-39, -13, 16, 17, 17, 33, steel, paint);
      pod(-39, -13, 23, 23, 46, 7, trim, brass);
      pod(-39, -13, 19, 19, 53, 7, ice);
      pod(-39, -13, 22, 21, 60, 5, paint, tin);
      disc(-41, -13, 65, 1.5, 15, tin, lamp);
      for (const s of both) {
        rail([-39 + s * 7, -4, 19], [-39 + s * 7, -4, 48], 1.5, brass);
        rail([-39 + s * 4, -4, 53], [-39 + s * 4, -4, 60], 0.8, skin);
        rail([-30, -13 + s * 4, 53], [-30, -13 + s * 4, 60], 0.8, skin);
      }
      for (const z of [23, 32, 41]) pod(-39, -13, 18, 18, z, 2, trim, tin);
      disc(-41, -13, 79, 2.3, 2, paint, lamp);
    } else {
      // A twin-piston press with a central molten trough and heat shielding.
      pod(0, 0, 66, 56, 13, 18, skin, black);
      pod(0, 0, 23, 59, 20, 12, 0xe54f13, lamp);
      for (const s of both) {
        const x = 25 * s;
        pod(x, 0, 26, 53, 18, 19, trim, paint);
        for (const y of [-16, 16]) {
          disc(x, y, 37, 10, 5, steel, tin);
          disc(x, y, 42, 6, 30, tin, steel);
          disc(x, y, 55, 8, 8, brass, steel);
          disc(x, y, 64, 10, 9, steel, brass);
        }
        for (const y of [-5, 1, 7]) pod(x, y, 20, 3, 37, 2, black);
        for (const y of [-16, -8, 0, 8, 16]) pod(x * 1.51, y, 4, 4, 19, 16, steel, tin);
        for (const z of [21, 27, 33]) pod(x, 26, 14, 3, z, 3, black, lamp);
      }
      pod(0, 0, 69, 43, 71, 10, trim, paint);
      pod(0, 0, 54, 35, 81, 7, steel, black);
      for (const x of [-22, -11, 0, 11, 22]) pod(x, 21, 6, 2, 73, 6, tin, brass);
      for (let i = -2; i <= 2; i++) pod(8 * i, 0, 5, 28, 88, 2, lamp);
      pod(0, 0, 20, 28, 56, 15, steel, tin);
      pod(0, 0, 28, 32, 48, 8, black, brass);
    }
    const tile = worksTile(parts, 0, 240);
    wingTiles.set(wing, tile);
    return tile;
  }

  function drawUnit(ctx, u, t, g, view) {
    if (u.side !== 1) return;
    const motion = settings.motion && settings.quality !== 'low',
      k = motion ? t : 0;
    const online = u.disabled <= g.time && g.teams[u.team].online;
    const scale = Math.max(0.55, view.scale);
    ctx.save();
    ctx.translate(u.x, u.y);
    if (u.wing) {
      const tile = view.paint(wingTile(u.wing), 1, u.team),
        w = 94;
      contact(ctx, 49, 10, 44, 22, 0.9);
      ctx.drawImage(scaled(tile, w * view.scale * view.dpr), 49 - w / 2, 10 - w * 0.77, w, w);
      if (online) {
        if (u.wing === 'deck') {
          for (const side of [-1, 1]) {
            const lane = motion ? 49 * (((k * 0.88) % 1) - 0.5) : 18;
            light(ctx, 49 + lane - side * 8, -1 + 0.37 * lane + side * 6, 10, '#68ecff', 0.87);
          }
        } else {
          const pulse = 0.55 + 0.35 * Math.sin(k * 4);
          light(ctx, 49, -43, 21, '#ff5c14', pulse);
          light(ctx, 40, 0, 18, '#ff711c', 0.9);
        }
      }
    }
    if (u.refit) {
      const r = u.width * 0.55,
        p = clamp(1 - (u.refit.until - g.time) / u.refit.seconds, 0, 1);
      oval(ctx, 0, 0, r, 0.55 * r, null, '#ffc874', 1.6 / scale);
      const y = motion ? -r * (0.52 + 0.47 * Math.sin(k * 6)) : -r * 0.56;
      line(ctx, -r, y, r, y, '#ffdfab', 2 / scale);
      light(ctx, r * 0.9 * Math.sin(k * 9), y, 14, '#ffa73d');
      line(ctx, -r, 10, r, 10, '#081721', 5 / scale);
      line(ctx, -r, 10, r * (2 * p - 1), 10, '#ffd17d', 3 / scale);
    }
    if (u.overclock || u.heat) {
      const heat = u.heat || 0,
        color = heat >= 75 ? '#ff5d42' : '#ffbe46';
      if (u.overclock && online) light(ctx, -18, -38, 39, color, 0.46 + 0.24 * Math.cos(k * 9));
      const y = 31;
      line(ctx, -34, y, 34, y, '#111620', 6 / scale);
      line(ctx, -33, y, 33, y, '#4b4143', 3 / scale);
      line(ctx, -33, y, -33 + 0.66 * heat, y, color, 3 / scale);
      for (let i = -4; i <= 4; i++) line(ctx, i * 6.6, y - 2 / scale, i * 6.6, y + 2 / scale, '#111620', 1 / scale);
      if (heat >= 75 || !online)
        label(ctx, online ? 'HEAT ' + heat + '%' : 'OFFLINE', 0, y + 14 / scale, '#ffb881', 12 / scale);
    }
    ctx.restore();
  }
  return { actions, order, rate, tick, drawUnit, radius, priorityFactory };
})();
