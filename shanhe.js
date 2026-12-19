'use strict';

// Shanhe projects live on ordinary actors. Losing a relay can cut the supply route,
// depower a guardian and start the countdown on every projection along the line.
const shanhe = (() => {
  const circuits = {
    industry: ['Industry', 'structures', 'Construction, research and training run 30% faster.'],
    shields: ['Shields', 'field', 'Units near a live node recover 8% of their shield per second, even under fire.'],
    weapons: ['Weapons', 'attack', 'Units near a live node and projected sentries deal 15% more damage.'],
  };
  const machines = ['skimmer', 'strider', 'vanguard', 'frostwheel'];
  const projects = {
    span: ['Jade Span', 'network', 420, 10],
    screen: ['Light wall', 'line', 180, 12],
    sentry: ['Sentry', 'deploy', 250, 16],
    beacon: ['Forward rally', 'rally', 0, 0],
    fusion: ['Jade Colossus', 'hammer', 520, 0],
  };
  const spanLimit = t => (t.path === 'mobile' ? 560 : 352);
  const lifetime = t => (t.path === 'fortress' ? 90 : 40);
  const lit = (g, t, u) =>
    u?.team === t.id && types[u.type].grid && active(u) && u.linked && !u.moving && u.disabled <= g.time;
  const link = (g, t, p, r = GRID_RADIUS) => closest(p, g.actors, u => lit(g, t, u) && near(p, u, r));

  function parts(g, t, ids) {
    const units = [],
      nodes = g.actors.filter(u => lit(g, t, u));
    for (const u of g.actors) {
      if (
        u.team !== t.id ||
        !machines.includes(u.type) ||
        !active(u) ||
        u.expires ||
        u.scripted ||
        u.moving ||
        u.disabled > g.time
      )
        continue;
      if (ids && !ids.includes(u.id)) continue;
      if (nodes.some(node => near(u, node, GRID_REACH))) units.push(u);
      if (units.length === 3) break;
    }
    return units;
  }

  function blocked(g, t, action, cost, ids) {
    if (!t.ready.sunwell) return 'Build a Sunwell';
    if (!t.online) return 'Restore power';
    const delay = t[action + 'Until'] - g.time;
    if (delay > 0) return 'Ready in ' + Math.ceil(delay) + 's';
    if (action === 'fusion') {
      if (g.list(t.id).some(u => u.type === 'titan' || u.queue?.some(j => j.type === 'titan')))
        return 'Walker limit reached';
      const n = parts(g, t, ids).length;
      if (n < 3) return n + '/3 machines near a live node';
    }
    return cost > t.credits ? 'Insufficient credits' : '';
  }

  function actions(g, t, selection = []) {
    const selected = selection.filter(u => machines.includes(u.type));
    const ids = selected.length >= 3 ? selected.slice(0, 3).map(u => u.id) : undefined;
    const life = lifetime(t) + 's';
    const notes = {
      span:
        'Target open water between two visible banks. Keep a live node within 440 of one bank. Both armies can cross or attack the center. ' +
        spanLimit(t) +
        ' max length · 120s.',
      screen:
        'Project three linked barriers on open ground within 210 of a live node. Blocks both armies for ' + life + '.',
      sentry:
        'Raise a temporary gun platform on clear ground within 210 of a live node. Covers surface targets for ' +
        life +
        '.',
      beacon:
        'Choose a live Sunwell, Lantern or parked Sun Kite. New infantry' +
        (t.path === 'mobile' ? ' and combat vehicles' : '') +
        ' arrive there. Target it again to clear.',
      fusion:
        'Consume ' +
        (ids ? 'three selected' : 'the first three') +
        ' parked Skimmers, Striders, Frostwheels or Vanguards within 440 of a node. The guardian hits hardest on the grid. Uses the Atlas slot.',
    };
    return [
      ...Object.entries(circuits).map(([type, [title, icon, desc]]) => ({
        action: 'grid',
        type,
        title,
        icon,
        desc: desc + ' Switch every 12s.',
        group: 'Power routing',
        active: t.gridFocus === type,
        disabled: t.gridFocus === type ? 'Already active' : blocked(g, t, 'grid', 0),
      })),
      ...Object.entries(projects).map(([action, [title, icon, cost]]) => ({
        action,
        title,
        icon,
        desc: notes[action],
        group: 'Field engineering',
        ...(action === 'fusion' ? (ids ? { ids } : {}) : { aim: 'point' }),
        badge: cost ? String(cost) : t.beacon ? 'Set' : 'Free',
        active: action === 'beacon' && !!t.beacon,
        disabled: blocked(g, t, action, cost, ids),
      })),
    ];
  }

  // Snap to cell centers. Each deck is five cells wide. Derive the same cells
  // from its endpoints for previews, route rebuilding and collapse.
  function deck(span, visit) {
    const { a, b, vertical } = span;
    const end = indexAt(b.x, b.y);
    for (let i = indexAt(a.x, a.y); i <= end; i += vertical ? COLS : 1)
      for (let j = -2; j <= 2; j++) if (visit(i + j * (vertical ? 1 : COLS)) === false) return false;
    return true;
  }

  function crossing(g, t, p) {
    const nav = g.nav;
    const center = centerOf(indexAt(p.x, p.y));
    if (nav.terrain[indexAt(p.x, p.y)] !== 2) return { error: 'Target open water' };
    let best,
      error = 'Choose a narrower crossing';
    for (const vertical of [false, true]) {
      const across = vertical ? center.x : center.y;
      if (across < 2 * CELL || across > (vertical ? WIDTH : HEIGHT) - 2 * CELL) continue;
      const bank = sign => {
        for (let d = CELL; d < spanLimit(t); d += CELL) {
          const q = { x: center.x + (vertical ? 0 : sign * d), y: center.y + (vertical ? sign * d : 0) };
          if (q.x < 0 || q.y < 0 || q.x >= WIDTH || q.y >= HEIGHT) break;
          const tile = nav.terrain[indexAt(q.x, q.y)];
          if (!tile) return q;
          if (tile !== 2) break;
        }
      };
      const a = bank(-1),
        b = bank(1);
      if (!a || !b || dist(a, b) > spanLimit(t) || dist(a, b) < 3 * CELL) continue;
      const span = { a, b, vertical };
      if (!link(g, t, a, GRID_REACH) && !link(g, t, b, GRID_REACH)) {
        error = 'Link a node within 440 of one bank';
        continue;
      }
      if (g.options.fog && !deck(span, i => !!g.vision[t.id].lit[fogIndex(centerOf(i))])) {
        error = 'Scout both banks and the crossing';
        continue;
      }
      if (
        !deck(span, i => (nav.terrain[i] === 2 ? nav.blocked[i] === land : !nav.terrain[i] && nav.blocked[i] === sea))
      ) {
        error = 'Keep the crossing clear of obstacles and other bridges';
        continue;
      }
      if (!best || dist(a, b) < dist(best.a, best.b)) best = span;
    }
    return best ? { span: best, points: [{ x: (best.a.x + best.b.x) / 2, y: (best.a.y + best.b.y) / 2 }] } : { error };
  }

  function pave(nav, u) {
    deck(u.span, i => {
      if (nav.terrain[i] === 2) nav.blocked[i] &= ~land;
    });
  }

  function evacuate(g, bridge) {
    const tiles = new Set();
    deck(bridge.span, i => {
      if (g.nav.terrain[i] === 2) tiles.add(i);
    });
    for (const u of g.actors) {
      if (u.building || !active(u) || u.domain !== 'land' || !tiles.has(indexAt(u.x, u.y))) continue;
      // Both landings might have been fortified since construction.
      let to = closest(u, [bridge.span.a, bridge.span.b], p => g.nav.free(p.x, p.y));
      if (!to) {
        for (let i = 0; i < g.nav.terrain.length; i++) {
          if (g.nav.terrain[i] || g.nav.blocked[i] & land) continue;
          const p = centerOf(i);
          if (!to || dist2(u, p) < dist2(u, to)) to = p;
        }
      }
      if (to) Object.assign(u, to, { dest: null, route: [], hp: u.hp * 0.75 });
    }
    g.message(bridge.team, 'destroy', 'Jade Span down', bridge);
  }

  function plan(g, t, action, p) {
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.y) || p.x < 0 || p.y < 0 || p.x >= WIDTH || p.y >= HEIGHT)
      return { error: 'Choose a site' };
    if (action === 'span') return crossing(g, t, p);
    if (action === 'beacon') {
      const node = link(g, t, p, 105);
      return node ? { node } : { error: 'Target a linked Sunwell, Lantern or parked Kite' };
    }
    const node = link(g, t, p);
    if (!node) return { error: 'Place within 210 of a live node' };
    if (action === 'sentry') return { points: [p], error: g.placement(t.id, 'redoubt', p) };
    const vertical = Math.abs(node.x - p.x) > Math.abs(node.y - p.y);
    for (const upright of [vertical, !vertical]) {
      const points = [-1, 0, 1].map(i => ({ x: p.x + (upright ? 0 : 42 * i), y: p.y + (upright ? 36 * i : 0) }));
      if (points.every(q => !g.placement(t.id, 'wall', q))) return { points, upright };
    }
    return { error: 'Find clear ground for three wall sections' };
  }

  function assemble(g, t, ids) {
    const units = parts(g, t, ids);
    let site;
    for (const u of units) {
      const p = openSpot(g, 'titan', u, 210);
      if (p && link(g, t, p, GRID_REACH)) {
        site = p;
        break;
      }
    }
    if (!site) return 'Make room near a powered node';
    const guardian = g.create(t.id, 'titan', site.x, site.y);
    guardian.guardian = true;
    guardian.title = 'Jade Colossus';
    guardian.width = 126;
    guardian.radius = 38;
    guardian.barrier = guardian.shield = 320;
    guardian.hp = (guardian.max * units.reduce((n, u) => n + u.hp / u.max, 0)) / 3;
    for (const u of units) {
      guardian.rank = Math.max(guardian.rank, u.rank);
      guardian.kills += u.kills;
      g.effect('arc', u, { to: site, color: '#56fddb' });
      u.removed = true;
      u.hp = 0;
    }
    g.cleanUp();
    g.indexUnits();
    g.effect('warp', guardian);
    g.message(t.id, 'newunit', 'Jade Colossus assembled', guardian);
    return '';
  }

  function order(g, t, cmd, pos) {
    const { action, type, ids } = cmd;
    if (t.side !== 0 || t.out || !factionPlay(g)) return 'Engineering unavailable';
    if (action === 'grid' && Object.hasOwn(circuits, type)) {
      const error = blocked(g, t, 'grid', 0);
      if (error) return error;
      if (t.gridFocus === type) return 'Already active';
      t.gridFocus = type;
      t.gridUntil = g.time + 12;
      g.message(t.id, 'power', 'Power routed to ' + circuits[type][0], t.home);
      return '';
    }
    if (!Object.hasOwn(projects, action) || (ids && !Array.isArray(ids))) return 'Unknown project';
    const [name, , cost, delay] = projects[action];
    const error = blocked(g, t, action, cost, ids);
    if (error) return error;
    if (action === 'fusion') {
      const failure = assemble(g, t, ids);
      if (failure) return failure;
    } else {
      const site = plan(g, t, action, pos);
      if (site.error) return site.error;
      if (action === 'beacon') {
        const u = site.node;
        t.beacon = t.beacon === u.id ? 0 : u.id;
        g.message(t.id, 'rally', t.beacon ? 'Forward rally set' : 'Forward rally cleared', u);
        return '';
      }
      for (const p of site.points) {
        const u = g.create(t.id, action === 'sentry' ? 'redoubt' : 'wall', p.x, p.y);
        u.title = name;
        u.protected = true;
        u.expires = g.time + (site.span ? 120 : lifetime(t));
        u.projector = point(pos);
        if (site.span) {
          u.span = site.span;
          u.max = u.hp = 1000;
        } else {
          if (action === 'screen') {
            u.screenWall = true;
            u.upright = site.upright;
          } else u.sentry = true;
          if (t.path === 'fortress') u.hp = u.max = u.max * 2;
        }
        g.effect('warp', u);
      }
      g.rebuild();
      g.recount();
      g.message(t.id, 'built', name + ' online', pos);
    }
    g.spend(t.id, cost);
    if (delay) t[action + 'Until'] = g.time + delay;
    return '';
  }

  function forward(g, source, type) {
    const t = g.teams[source.team];
    if (!t?.beacon || !t.online || !active(source)) return source;
    const unit = types[type],
      domain = unitDomain(type, t.side);
    if (!unit.infantry && !(t.path === 'mobile' && unit.damage && domain !== 'air' && domain !== 'sea')) return source;
    const node = g.get(t.beacon);
    if (!lit(g, t, node) || g.nav.nearest(node.x, node.y, domain, 6) < 0) return source;
    g.effect('warp', node);
    return node;
  }

  const production = t => (t.online && t.ready.sunwell && t.gridFocus === 'industry' ? 1.3 : 1);
  const weapons = (t, u) =>
    (u.guardian ? (u.energized ? 1.35 : 0.6) : 1) *
    (t.gridFocus === 'weapons' && t.online && (u.energized || (u.sentry && !u.fadeAt)) ? 1.15 : 1);

  function tick(g) {
    for (const u of g.actors) {
      if ((u.side !== 0 && !u.projector) || u.team < 0 || !active(u)) continue;
      const t = g.teams[u.team];
      if (u.energized && t.gridFocus === 'shields' && u.shield < u.barrier)
        u.shield = Math.min(u.barrier, u.shield + u.barrier * 0.08 * 4 * STEP);
      if (!u.projector) continue;
      const powered = u.span
        ? link(g, t, u.span.a, GRID_REACH) || link(g, t, u.span.b, GRID_REACH)
        : link(g, t, u.projector);
      if (powered) delete u.fadeAt;
      else if (!u.fadeAt) {
        u.fadeAt = g.time + 5;
        g.message(t.id, 'low', 'Line cut · reconnect within 5s', u, 3);
      } else if (u.fadeAt <= g.time) u.expires = g.time;
    }
    for (const t of g.teams)
      if (t.beacon && g.get(t.beacon)?.team !== t.id) {
        t.beacon = 0;
        g.message(t.id, 'low', 'Forward rally lost · training at home', t.home);
      }
  }

  // Two gold leaves enclose a suspended jade crystal. Its central socket is
  // also the target used to bring down a projected crossing.
  function seal(ctx, x, y, r, color) {
    for (const s of [1, -1]) {
      shape(
        ctx,
        [
          [x + s * r * 1.4, y],
          [x, y - r],
          [x + s * r * 0.7, y],
          [x, y + r],
        ],
        '#cf8836',
        '#ffe29d',
        1.3
      );
    }
    shape(
      ctx,
      [
        [x - r * 0.59, y],
        [x, y - r * 0.8],
        [x + r * 0.59, y],
        [x, y + r * 0.8],
      ],
      color,
      '#f9ffea',
      1.5
    );
    light(ctx, x, y, 1.6 * r, color, 0.66);
  }
  function crossingArt(ctx, span, color, time) {
    const d = dist(span.a, span.b);
    ctx.save();
    ctx.translate(span.a.x, span.a.y);
    if (span.vertical) ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#102636e8';
    ctx.fillRect(-8, -40, d + 16, 80);
    for (let i = -8; i < d + 8; i += CELL) {
      const glow = Math.cos((i - time * 40) * 0.06);
      ctx.fillStyle = glow > 0.65 ? color + '68' : color + '2d';
      ctx.fillRect(i + 1, -35, CELL - 2, 70);
    }
    for (const s of [1, -1]) {
      const y = 37 * s;
      line(ctx, -8, y, d + 8, y, '#705433', 7);
      line(ctx, -8, y, d + 8, y, color, 3);
      line(ctx, 0, 26 * s, d, 26 * s, '#f5ffed88', 1);
      for (let i = 0; i <= d; i += 48) {
        light(ctx, i, y, 13, color, 0.65);
        oval(ctx, i, y, 3, 3, '#fff1b5');
      }
    }
    for (const x of [0, d]) {
      line(ctx, x, -40, x, 40, '#162739', 9);
      for (const y of [-37, 37]) seal(ctx, x, y, 8, color);
    }
    oval(ctx, d / 2, 0, 24, 24, '#142e39ed', '#ffcd80', 2);
    seal(ctx, d / 2, 0, 14, color);
    ctx.restore();
  }

  function fence(ctx, p, upright, color, time) {
    const { x, y } = p;
    const w = upright ? 0 : 21,
      h = upright ? 18 : 0;
    shape(
      ctx,
      [
        [x - w, y - h],
        [x - w, y - h - 41],
        [x + w + 8, y + h - 41],
        [x + w, y + h],
      ],
      color + '75',
      color,
      1
    );
    for (let j = 0; j <= 4; j++) {
      const z = j * 10;
      line(ctx, x - w, y - h - z, x + w + z * 0.2, y + h - z, color, j === 4 ? 3 : 1);
    }
    oval(ctx, x, y, 12, 7, '#101e29', '#f9c56a', 2);
    line(ctx, x, y, x, y - 43, '#193144', 6);
    line(ctx, x, y, x, y - 43, color, 2);
    seal(ctx, x, y - 37 + Math.sin(time * 3) * 2, 8, color);
  }
  function draw(ctx, g, view, time) {
    const clock = settings.motion ? time : 0;
    for (const u of g.actors) {
      if (!u.projector || !view.onScreen(u, 330) || !view.sees(g, u)) continue;
      const color = u.fadeAt ? '#ff7455' : armyColor(g, u.team, view.local);
      if (u.span) crossingArt(ctx, u.span, color, clock);
      else if (u.screenWall) fence(ctx, u, u.upright, color, clock);
      else oval(ctx, u.x, u.y, 42, 23, color + '33', color, 2);
      if (u.fadeAt) label(ctx, Math.ceil(u.fadeAt - g.time) + 's', u.x, u.y - 55, color, 13 / view.scale);
    }
    const t = g.teams[view.local],
      u = g.get(t.beacon);
    if (u && view.onScreen(u, 80) && lit(g, t, u)) {
      for (const sign of [-1, 1]) {
        const r = 60 + sign * 5 * Math.sin(clock * 3);
        oval(ctx, u.x, u.y, r, r * 0.6, null, '#66ffcb', 2);
      }
      label(ctx, 'RALLY', u.x, u.y + 49, '#9affd7', 12 / view.scale);
    }
  }

  function preview(ctx, g, view, t, cmd, p) {
    const site = plan(g, t, cmd.action, p);
    const color = site.error ? '#ff7156' : '#6affdc';
    const clock = settings.motion ? view.elapsed : 0;
    ctx.save();
    ctx.globalAlpha = 0.75;
    if (site.error) oval(ctx, p.x, p.y, 34, 24, '#ff6d392e', color, 2);
    else if (site.span) crossingArt(ctx, site.span, color, clock);
    else if (site.node) oval(ctx, site.node.x, site.node.y, 60, 36, color + '21', color, 3);
    else if (cmd.action === 'screen') for (const q of site.points) fence(ctx, q, site.upright, color, clock);
    else {
      oval(ctx, p.x, p.y, types.redoubt.range, types.redoubt.range, color + '16', color, 2);
      const u = { type: 'redoubt', team: t.id, side: 0, x: p.x, y: p.y, width: types.redoubt.width, building: true };
      const b = view.bounds(u);
      ctx.drawImage(view.image(u, true), b.x, b.y, b.w, b.h);
    }
    ctx.restore();
    if (site.error) label(ctx, site.error, p.x, p.y - 45, color, 13 / view.scale);
  }

  // Mount the six hinged blades to the Atlas shoulder yoke. Track the
  // same hip bob and torso roll as the underlying articulated chassis.
  function guardianModel(phase, amount) {
    const model = bipedModel('titan', 0, phase, amount);
    if (phase == null) amount = 0;
    const cycle = phase * Math.PI * 2,
      weight = Math.sin(cycle - 0.25) * amount;
    const sway = 3.6 * weight,
      shoulder = 69 - 2.8 * Math.cos(2 * cycle - 0.6) * amount;
    const { parts, turn, pod, strut } = modelParts();
    const { brass, trim, paint, glass, skin, glow } = hullFinishes[0];
    const dark = 0x1c2f37,
      gold = 0xffd675;
    const chest = 3.2 * amount;
    // Raised central engine with a jade aperture above the backpack.
    pod(chest - 18, sway, 14, 26, shoulder - 13, 29, dark, brass);
    turn(chest - 24, sway, shoulder, 'x', [
      [0, 11],
      [-3, 11, brass],
      [-4, 9, trim],
      [-5, 8, gold],
      [-4, 6, glass],
      [-5, 0, glow],
    ]);
    for (const side of [-1, 1]) {
      const z = shoulder - side * weight * 1.5;
      const root = [chest - 17, sway + 24 * side, z];
      strut([chest - 13, sway, shoulder - 8], root, 9, 7, trim, paint);
      turn(
        ...root,
        'x',
        [
          [-9, 0],
          [-8, 8, brass],
          [-7, 10, trim],
          [-4, 11, gold],
          [1, 11, paint],
          [4, 9, brass],
          [5, 0, glass],
        ],
        8
      );
      // Faceted vanes project from the shoulder. Gold spars trace the leading edges.
      for (let i = 0; i < 3; i++) {
        const a = 1.1 - i * 0.6 + 0.04 * side * weight,
          len = 52 - i * 5;
        const c = Math.cos(a),
          s = Math.sin(a);
        const pointAt = (r, w, f = 0) => [root[0] - 0.35 * r + f, root[1] + side * (r * c - w * s), z + s * r + c * w];
        const base = pointAt(6, 0),
          tip = pointAt(len, 0),
          edge = pointAt(len * 0.48, 7),
          back = pointAt(len * 0.56, -6);
        for (const sign of [-1, 1]) {
          const crest = pointAt(len * 0.52, 0, 4 * sign);
          parts.push(
            [trim, base, crest, edge],
            [paint, base, back, crest],
            [glass, edge, crest, tip],
            [glow, tip, crest, back]
          );
        }
        strut(base, edge, 1.5, 2.2, brass, skin);
        strut(edge, tip, 2, 0.5, brass, gold);
        strut(base, back, 2, 1.7, dark, gold);
        strut(back, tip, 1.7, 0.3, brass, skin);
        strut(base, pointAt(len * 0.5, 0, 4), 1.3, 1.1, brass, gold);
      }
      const cheek = [chest + 12, sway + 7 * side, shoulder + 7];
      strut(cheek, [chest + 17, sway + 18 * side, shoulder + 23], 2.5, 0.5, brass, gold);
    }
    model.parts.push(...parts);
    return model;
  }

  function portrait(canvas, u) {
    const { tile } = gaitFrame(u, walkerGaits.titan, { weight: 0, yaw: 1.07, phase: 0 }, game.options.colors?.[u.team]);
    const ctx = canvas.getContext('2d'),
      scale = Math.min(canvas.width / tile.width, canvas.height / tile.height);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      tile,
      (canvas.width - scale * tile.width) / 2,
      (canvas.height - scale * tile.height) / 2,
      tile.width * scale,
      tile.height * scale
    );
  }
  function crown(ctx, u, time) {
    if (!u.energized) return;
    const t = settings.motion ? time : 0;
    const y = u.y - u.width * 0.82 + 1.8 * Math.sin(t * 3);
    oval(ctx, u.x, y, 22, 8, null, '#fff1a1', 1.5);
    for (let j = 0; j < 3; j++) {
      const a = t * 1.45 + (j * 2 * Math.PI) / 3;
      light(ctx, u.x + 22 * Math.cos(a), y + 8 * Math.sin(a), 9, '#74ffdc', 0.93);
    }
  }
  return {
    actions,
    order,
    plan,
    tick,
    draw,
    preview,
    crown,
    production,
    weapons,
    forward,
    pave,
    evacuate,
    guardianModel,
    portrait,
  };
})();
