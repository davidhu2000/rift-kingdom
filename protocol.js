'use strict';

// Online peers send setup and player decisions only. Never hydrate a remote Match.
const roomProtocol = (() => {
  const fields = (v, keys) =>
    v !== null && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every(k => keys.includes(k));
  const integer = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
  const known = (list, key) => typeof key === 'string' && Object.hasOwn(list, key);
  const actor = id => integer(id, 1, 0x7fffffff);
  const point = (x, y) => Number.isFinite(x) && Number.isFinite(y);
  const settings = [...Object.keys(gameOptions), 'position', 'armies', 'layout'];
  const launch = [...settings, 'seed', 'humans', 'names', 'leaders', 'sides', 'colors'];

  function army(a) {
    return (
      fields(a, ['difficulty', 'style', 'captain']) &&
      (a.difficulty === undefined || known(modes, a.difficulty)) &&
      (a.style === undefined || known(doctrines, a.style)) &&
      (a.captain === undefined || integer(a.captain, 0, commanders.length - 1))
    );
  }

  function setup(o, begin) {
    if (
      !fields(o, begin ? launch : settings) ||
      o.rulesVersion !== gameOptions.rulesVersion ||
      o.mission !== null ||
      !known(maps, o.map) ||
      !known(modes, o.difficulty) ||
      !known(rulesets, o.mode) ||
      !['duel', 'teams', 'ffa'].includes(o.format) ||
      (cooperative(o.mode) && o.format !== 'teams') ||
      !['outpost', 'base', 'fortress'].includes(o.start) ||
      ![2000, 4200, 8000, 16000].includes(o.credits) ||
      !integer(o.side, 0, factions.length - 1) ||
      !integer(o.commander, 0, 2) ||
      ![o.fog, o.crates, o.superpowers].every(v => typeof v === 'boolean') ||
      (o.position !== undefined && !integer(o.position, 0, 3)) ||
      (o.armies !== undefined && (!fields(o.armies, ['1', '2', '3']) || !Object.values(o.armies).every(army)))
    )
      return false;
    if (o.layout !== undefined) {
      if (!fields(o.layout, ['version', 'name', 'map', 'starts', ...landscapeFields])) return false;
      try {
        const layout = parseLayout(JSON.stringify(o.layout));
        if (!layout.name || o.layout.name.length > 32 || !layout.deposits.length || !layout.uplinks.length)
          return false;
      } catch {
        return false;
      }
    }
    return true;
  }

  function lobby(msg, localId) {
    const begin = msg?.type === 'begin';
    if (!begin && msg?.type !== 'lobby') return false;
    const { options: o, players } = msg;
    if (!setup(o, begin) || !Array.isArray(players) || !integer(players.length, begin ? 2 : 1, 4)) return false;
    const seats = cooperative(o.mode) ? [0, 2] : o.format === 'duel' ? [0, 1] : [0, 1, 2, 3];
    const ids = new Set(),
      colors = new Set(),
      bySeat = new Map();
    for (const p of players) {
      if (
        !fields(p, ['id', 'seat', 'name', 'ready', 'side', 'commander', 'color']) ||
        typeof p.id !== 'string' ||
        !/^[A-HJKMNP-Z2-9]{16}$/.test(p.id) ||
        ids.has(p.id) ||
        !seats.includes(p.seat) ||
        bySeat.has(p.seat) ||
        typeof p.name !== 'string' ||
        !integer(p.name.length, 1, 20) ||
        typeof p.ready !== 'boolean' ||
        !integer(p.color, 0, armyPalette.length - 1) ||
        colors.has(p.color) ||
        !integer(p.side, 0, factions.length - 1) ||
        !integer(p.commander, 0, 2)
      )
        return false;
      ids.add(p.id);
      colors.add(p.color);
      bySeat.set(p.seat, p);
    }
    if (players[0].id !== msg.from) return false;
    if (!begin) return true;
    if (!ids.has(localId) || !integer(o.seed, 1, 2 ** 31)) return false;
    const expected = roomColors(msg);
    if (!Array.isArray(o.colors) || o.colors.length !== expected.length || !expected.every((c, i) => c === o.colors[i]))
      return false;
    if (
      !Array.isArray(o.humans) ||
      o.humans.length !== players.length ||
      !players.every((p, i) => p.seat === o.humans[i])
    )
      return false;
    // Arrays keyed by seat have nulls in the wire format wherever an AI plays.
    const size = Math.max(...o.humans) + 1;
    for (const [list, key] of [
      [o.names, 'name'],
      [o.sides, 'side'],
      [o.leaders, 'commander'],
    ]) {
      if (!Array.isArray(list) || list.length !== size) return false;
      for (let i = 0; i < size; i++) if ((list[i] ?? null) !== (bySeat.get(i)?.[key] ?? null)) return false;
    }
    return true;
  }

  function command(c) {
    if (!c || (c.shift !== undefined && typeof c.shift !== 'boolean')) return false;
    switch (c.act) {
      case 'withdraw':
        return fields(c, ['act']);
      case 'faction':
        return (
          fields(c, ['act', 'action', 'id', 'ids', 'type', 'target', 'x', 'y']) &&
          factionCommands.has(c.action) &&
          (c.type === undefined || (typeof c.type === 'string' && /^[a-z]{1,24}$/.test(c.type))) &&
          (c.id === undefined || actor(c.id)) &&
          (c.ids === undefined || (Array.isArray(c.ids) && c.ids.length <= MAX_CAP + 12 && c.ids.every(actor))) &&
          (c.target === undefined || actor(c.target)) &&
          ((c.x === undefined && c.y === undefined) || point(c.x, c.y))
        );
      case 'sell':
        return fields(c, ['act', 'id', 'index']) && actor(c.id) && (c.index === undefined || c.index === -1);
      case 'cancel':
        return fields(c, ['act', 'id', 'index']) && actor(c.id) && integer(c.index, 0, MAX_QUEUE - 1);
      case 'repair':
      case 'pause':
      case 'primary':
        return fields(c, ['act', 'id']) && actor(c.id);
      case 'train':
        return (
          fields(c, ['act', 'type', 'id', 'shift']) &&
          (c.id === undefined || actor(c.id)) &&
          (troops.includes(c.type) || techs.includes(c.type))
        );
      case 'ping':
        return fields(c, ['act', 'x', 'y']) && point(c.x, c.y);
      case 'relocate':
        return fields(c, ['act', 'id', 'x', 'y']) && actor(c.id) && point(c.x, c.y);
      case 'power':
        return fields(c, ['act', 'type', 'x', 'y']) && known(powers, c.type) && point(c.x, c.y);
      case 'skill':
        return fields(c, ['act', 'slot', 'x', 'y']) && integer(c.slot, 0, 2) && point(c.x, c.y);
      case 'build':
        return (
          fields(c, ['act', 'type', 'x', 'y', 'ex', 'ey']) &&
          structures.includes(c.type) &&
          point(c.x, c.y) &&
          ((c.ex === undefined && c.ey === undefined) || point(c.ex, c.ey))
        );
      case 'order': {
        const a = c.action;
        return (
          fields(c, ['act', 'action', 'ids', 'target', 'shift', 'bearing', 'x', 'y']) &&
          Array.isArray(c.ids) &&
          integer(c.ids.length, 1, MAX_CAP + 12) &&
          c.ids.every(actor) &&
          (c.target == null || actor(c.target) || integer(c.target, -layoutLimit('deposits'), -1)) &&
          (c.bearing == null || (Number.isFinite(c.bearing) && Math.abs(c.bearing) <= Math.PI)) &&
          (a === 'context' || fieldOrders.includes(a) || specialOrders.includes(a) || formations.includes(a)) &&
          (point(c.x, c.y) ||
            (c.x === undefined && c.y === undefined && (specialOrders.includes(a) || formations.includes(a))))
        );
      }
      default:
        return false;
    }
  }

  function frames(msg, lastUntil, { frame, teams }) {
    if (
      msg?.type !== 'frames' ||
      msg.state != null ||
      // After a reconnect the next clock can span missed order-free ticks.
      !integer(msg.until, lastUntil + 1, frame + 800) ||
      !Array.isArray(msg.inputs) ||
      msg.inputs.length > 64
    )
      return false;
    let next = lastUntil;
    for (const input of msg.inputs) {
      if (!Array.isArray(input) || input.length !== 3) return false;
      const [frame, id, c] = input;
      if (!integer(frame, next, msg.until - 1) || !integer(id, 0, teams.length - 1) || !teams[id]?.human) return false;
      if (c?.act === 'takeover' ? !fields(c, ['act']) : !command(c)) return false;
      next = frame;
    }
    return true;
  }
  return { lobby, command, frames };
})();
