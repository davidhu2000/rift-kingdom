'use strict';

// The strategic layer advances only on the map or when a live battle settles.
// Every battlefield input travels in options so saves and replays are self-contained.
const provinces = (() => {
  const free = -2,
    ours = -1;
  // Longmen uses the Gate's industrial terrain. Keep the crossroads open,
  // with rival camps on the north and south yards and groves on the medians.
  const opposite = (x, y) => [
    [x, y],
    [1536 - x, 992 - y],
  ];
  const longmen = {
    version: 1,
    name: 'Longmen',
    map: 'junction',
    starts: opposite(982, 797),
    deposits: [...opposite(787, 869), ...opposite(1140, 860), ...opposite(446, 825), ...opposite(1297, 476)],
    houses: [...opposite(577, 488), ...opposite(1112, 586), ...opposite(1296, 352)],
    uplinks: opposite(746, 666),
    pumps: opposite(1177, 445),
    depots: opposite(568, 725),
    crates: [...opposite(750, 498), ...opposite(488, 538), ...opposite(847, 728)],
    rocks: [],
    groves: [...opposite(1130, 696), ...opposite(1083, 667), ...opposite(445, 692), ...opposite(391, 722)],
  };
  const powers = [
    {
      name: 'Jade Court',
      side: 0,
      color: '#66d497',
      leader: 2,
      motto: 'The charter binds even a governor.',
      style: 'fortify',
    },
    {
      name: 'Meridian Combine',
      side: 1,
      color: '#ff775c',
      leader: 3,
      motto: 'A partner with four rebuilt worlds is a rival.',
      style: 'air',
    },
    { name: 'Nine Banners', side: 2, color: '#ffcd59', leader: 8, motto: 'Every captain gets a share.', style: 'rush' },
  ];
  const worlds = [
    {
      name: 'Beichen',
      restored:
        'The midnight shuttle lands on warm concrete. The return flight carries medics to the outer settlements.',
      map: 'frost',
      owner: 0,
      captain: 5,
      project: 'Polar runway',
      yield: 2,
      story: 'The Court impounded every medical shuttle. Lu Yan has the pilots and needs a thawed runway.',
    },
    {
      name: 'Tianjin Gate',
      restored:
        'The ferry bells ring at dawn. Families cross for free on the first boat. Grain barges fill the next five.',
      map: 'junction',
      owner: 0,
      captain: 2,
      project: 'Ferry locks',
      yield: 2,
      story:
        'Shen Bo ferries families past the toll guns in a cargo skiff. Restore the locks and his boats can carry freight again.',
    },
    {
      name: 'Chisha',
      restored:
        'The miners turned their ration cups into seed pots. The first tomatoes are ripening beside the pump house.',
      map: 'basin',
      owner: 1,
      captain: 4,
      project: 'Deep wells',
      yield: 3,
      story: 'Miners live on a cup of water a day. Guo Min found three wells missing from the company ledger.',
    },
    {
      name: 'Canglan',
      restored: 'Both docks are open. At dusk, traders hang lanterns where the spotters used to watch for bombers.',
      map: 'sound',
      owner: free,
      captain: 7,
      project: 'Floating market',
      yield: 2,
      need: 'antiair',
      story:
        'Bai Ning lights the sea lanes with lanterns. Bombers follow them too. The islanders need guns over both docks.',
    },
    {
      name: 'Yunxi',
      restored:
        'The incubators hum through the night. Lin Yue left the spare battery on a shelf beside the river pump.',
      map: 'valley',
      owner: free,
      captain: 1,
      project: 'River clinic',
      yield: 2,
      need: 'plant',
      story: 'Lin Yue has one battery left. Twice a night she carries it between the incubators and the river pump.',
    },
    {
      name: 'Mount Kunlun',
      restored: 'The mirrors follow the sun again. A ring of greenhouses has taken root along the crater rim.',
      map: 'caldera',
      owner: 1,
      captain: 3,
      project: 'Mirror array',
      yield: 3,
      story: 'Wei Lan refused to burn a town for missed payments. The company locked the mirrors on the empty crater.',
    },
    {
      name: 'Starfall Shoals',
      restored: 'Shipwrights cut the old flagship into ribs for six rescue boats. The first one is already at sea.',
      map: 'atoll',
      owner: 2,
      captain: 8,
      project: 'Orbital drydock',
      yield: 2,
      story:
        'Du Heng scuttled his flagship across the dock mouth to keep raiders out. Clear the wreck and the yards can work again.',
    },
    {
      name: 'Wuzhang',
      restored:
        'The morning train brings ore to the foundry. On the return trip its passenger cars are full of students.',
      map: 'hollow',
      owner: 2,
      captain: 6,
      project: 'Rail foundry',
      yield: 3,
      story:
        'The last ore train left with soldiers aboard. Meng Qi is cutting up derelict warships to replace the rails.',
    },
    {
      name: 'Longmen',
      restored: 'High tide came and went without an evacuation bell. The school on the lower bank opens tomorrow.',
      map: 'junction',
      layout: longmen,
      owner: free,
      captain: 0,
      project: 'Flood gates',
      yield: 2,
      need: 'refinery',
      story: 'Shen Zhao built a second city beyond the Gate. The flood gates need fresh alloy before the next tide.',
    },
  ];
  const routes = [
    [0, 1],
    [1, 2],
    [3, 4],
    [4, 5],
    [6, 7],
    [7, 8],
    [0, 3],
    [3, 6],
    [1, 4],
    [4, 7],
    [2, 5],
    [5, 8],
    [0, 4],
    [4, 8],
  ];
  const goal = 'Restore six provinces and secure one alliance, or bring all nine under your flag.';
  let war = recall('provinces', null);
  const count = owner => war.worlds.filter(w => w.owner === owner).length;
  const neighbors = i => routes.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : []));
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const error = message => ({ error: message });
  const changed = 'Another tab changed the campaign. Check the map before issuing new orders.';
  function outdated() {
    const latest = recall('provinces', null);
    if (latest?.revision === war?.revision) return false;
    war = latest;
    return true;
  }
  function commit(message = '', options = null) {
    war.revision = Math.random().toString(36).slice(2);
    if (!remember('provinces', war)) {
      war = recall('provinces', null);
      return error('Could not save the campaign. Free browser storage and try again.');
    }
    return { message, options };
  }
  function start(difficulty = 'standard') {
    if (outdated()) return error(changed);
    war = {
      id: Date.now().toString(36),
      turn: 1,
      difficulty,
      position: 4,
      supplies: 6,
      fleet: 1,
      captain: 0,
      roster: [0],
      worlds: worlds.map(w => ({ owner: w.owner, built: false, defenses: [] })),
      pacts: powers.map(() => ({ allied: false, truce: 0, broken: false })),
      pending: null,
      threat: null,
      ending: null,
      log: ['Turn 1 · Jiang Heng left Meridian with a construction ship. Three distress calls are waiting.'],
    };
    return commit();
  }
  function journal(message) {
    war.log.unshift('Turn ' + war.turn + ' · ' + message);
    war.log.length = Math.min(60, war.log.length);
  }
  function economy() {
    const held = count(ours);
    const restored = war.worlds.filter(w => w.built).length;
    const trade = routes.filter(([a, b]) => war.worlds[a].built && war.worlds[b].built).length;
    const income = 1 + trade + war.worlds.reduce((total, w, i) => total + (w.built ? worlds[i].yield : 0), 0);
    return { held, restored, trade, income };
  }
  function action(id, label, detail, cost = 0, confirm = '') {
    return { id, label, detail, cost, disabled: cost > war.supplies, confirm };
  }
  function diplomacy(i) {
    const pact = war.pacts[i],
      power = powers[i];
    if (!pact || war.pending || war.ending || !count(i) || pact.broken) return [];
    const warning = war.threat;
    if (warning && warning.enemy !== i) return [];
    if (!pact.truce && !pact.allied)
      return [
        action(
          'truce',
          'Offer truce',
          warning
            ? 'Call off this invasion and hold peace for three turns.'
            : 'Neither side may attack the other for three turns.',
          5
        ),
      ];
    const actions = [];
    if (!pact.allied && economy().restored && (i !== 1 || economy().restored < 4))
      actions.push(
        action(
          'ally',
          'Sign alliance',
          i === 1
            ? 'Access their routes until you restore your fourth world. Then Meridian will betray you.'
            : 'Gain access to their routes and 800 extra credits in every battle.',
          12
        )
      );
    actions.push(
      action(
        'break',
        pact.allied ? 'Betray ally' : 'Break truce',
        'Open their worlds to attack. They will refuse future deals.',
        0,
        'Break your word to ' + power.name + '? They will never negotiate with you again.'
      )
    );
    return actions;
  }
  function read(i) {
    const w = war.worlds[i],
      world = worlds[i],
      stats = economy(),
      threat = war.threat;
    const reachable =
      w.owner === ours ||
      (!stats.held
        ? w.owner === free || !count(free)
        : war.fleet >= 3 ||
          neighbors(i).some(j => war.worlds[j].owner === ours || war.pacts[war.worlds[j].owner]?.allied));
    const actions = [];
    let summary = '';
    const pact = war.pacts[w.owner];
    if (war.ending) summary = war.ending.title;
    else if (war.pending) summary = 'Resolve the battle at ' + worlds[war.pending.province.index].name + '.';
    else if (threat) {
      const invader = powers[threat.enemy].name;
      summary = invader + ' is attacking ' + worlds[threat.index].name + ' from ' + worlds[threat.from].name + '.';
      if (threat.index === i) {
        actions.push(
          action(
            'defend',
            'Defend ' + world.name,
            'Hold your headquarters through ' + waveCount() + ' waves. Your surviving defenses return.'
          )
        );
        actions.push(
          action(
            'cede',
            'Cede province',
            'Lose this province, its project and its defenses.',
            0,
            'Withdraw from ' + world.name + ' and leave it to ' + invader + '?'
          )
        );
      }
    } else if (w.owner === ours) {
      summary = w.built
        ? world.project + ' online. Neighbors trade when both projects are complete.'
        : 'The council needs help rebuilding.';
      if (!w.built)
        actions.push(
          action(
            'build',
            'Restore ' + world.project,
            'Earn +' + world.yield + ' supplies each turn and open trade routes.',
            6
          )
        );
      if (w.built && !war.roster.includes(world.captain))
        actions.push(
          action(
            'recruit',
            'Recruit ' + cast[world.captain][0],
            'Take command of ' + factions[Math.floor(world.captain / 3)].name + ' in your next battle.',
            4
          )
        );
      if (w.built && war.fleet < 4)
        actions.push(
          action(
            'fleet',
            'Build escort',
            [
              '',
              'Deploy a fighter in each battle.',
              'Add a second fighter. Reach every province.',
              'Add a bomber to your fighter wing.',
            ][war.fleet],
            war.fleet * 9
          )
        );
      actions.push(action('wait', 'End turn', 'Collect ' + stats.income + ' supplies. Rival fleets will move.'));
    } else if (!reachable) {
      summary = stats.held
        ? 'Take a neighboring world, ally with a neighbor or reach fleet size 3.'
        : 'Answer a distress call at ' + worlds[war.worlds.findIndex(s => s.owner === free)].name + ' first.';
    } else if (w.owner === free) {
      const task = projectTask(i);
      summary = 'Independent council requesting help.';
      actions.push(action('rescue', 'Answer distress call', task + ' Survive three waves.'));
    } else if (pact.allied || pact.truce) {
      summary = pact.allied
        ? 'Protected by your alliance.'
        : 'Truce in force for ' + pact.truce + ' more turn' + (pact.truce === 1 ? '' : 's') + '.';
    } else {
      summary = powers[w.owner].name + ' holds the province.';
      actions.push(action('assault', 'Liberate ' + world.name, 'Destroy the enemy headquarters and protect your own.'));
    }
    return { ...stats, reachable, summary, actions };
  }
  function ending() {
    const { held, restored } = economy();
    const ally = war.pacts.findIndex(p => p.allied);
    if (held === worlds.length) {
      war.ending =
        restored >= 6
          ? {
              title: 'The open charter',
              text: 'All nine provinces chose Jiang Heng to keep the gates open. His first order handed the keys to the people who had built them.',
            }
          : {
              title: 'One seal, nine skies',
              text: 'Jiang Heng owns every gate. Repair crews still wait for parts while the new governor decides who gets through.',
            };
    } else if (restored >= 6 && ally >= 0) {
      war.ending = {
        title: 'The river oath renewed',
        text:
          'Six councils lit their beacons together. ' +
          powers[ally].name +
          ' signed a pact to protect the new trade routes. Jiang Heng left the ceremony early to catch a distress call.',
      };
    }
    if (war.ending) journal(war.ending.title);
  }
  function lose(i, enemy) {
    war.worlds[i] = { owner: enemy, built: false, defenses: [] };
    return powers[enemy].name + ' took ' + worlds[i].name + '. The crews evacuated.';
  }
  function advance(message) {
    journal(message);
    war.turn++;
    war.threat = null;
    for (const pact of war.pacts) if (pact.truce) pact.truce--;
    const stats = economy();
    war.supplies += stats.income;
    const betrayal = war.pacts[1].allied && stats.restored >= 4;
    if (betrayal) {
      Object.assign(war.pacts[1], { allied: false, broken: true });
      journal('Meridian revoked its charter. Your fourth restored province made you a competitor.');
    }
    ending();
    if (war.ending) return;

    // Every move across a frontier goes along a visible supply route.
    const attacks = [],
      disputes = [];
    war.worlds.forEach(({ owner: enemy }, from) => {
      if (enemy < 0) return;
      for (const index of neighbors(from)) {
        const target = war.worlds[index].owner;
        if (target === enemy) continue;
        const pact = war.pacts[enemy];
        if (target === ours) {
          if (!pact.allied && !pact.truce) attacks.push({ enemy, from, index });
        } else if (target === free ? stats.held && war.turn > 3 : count(target) > 1) {
          disputes.push({ enemy, from, index });
        }
      }
    });
    if (betrayal) war.threat = pick(attacks.filter(a => a.enemy === 1)) || null;
    if (!war.threat && war.turn % 4 === 1 && attacks.length) war.threat = pick(attacks);
    if (war.threat) {
      const { enemy, from, index } = war.threat;
      journal(powers[enemy].name + ' launched from ' + worlds[from].name + ' toward ' + worlds[index].name + '.');
    } else if (war.turn % 3 === 0 && disputes.length) {
      const { enemy, from, index } = pick(disputes);
      war.worlds[index].owner = enemy;
      journal(powers[enemy].name + ' seized ' + worlds[index].name + ' from a base on ' + worlds[from].name + '.');
    }
  }
  function projectTask(i) {
    const need = worlds[i].need;
    if (need === 'refinery') return 'Run two Refineries.';
    if (need === 'antiair') return 'Power two Skyguards.';
    return war.captain < 3 ? 'Power two Sunwells.' : 'Run two Power Plants.';
  }
  const waveCount = () => Math.min(6, 3 + Math.floor(economy().held / 2));
  function launch(kind, index) {
    const w = war.worlds[index],
      world = worlds[index];
    const assault = kind === 'assault',
      rescue = kind === 'rescue';
    const enemy = kind === 'defend' ? war.threat.enemy : w.owner;
    const power = powers[enemy],
      side = Math.floor(war.captain / 3);
    const title = (rescue ? 'Relief of ' : assault ? 'Battle of ' : 'Siege of ') + world.name;
    const waves = assault ? 0 : rescue ? 3 : waveCount();
    const support = pick(war.worlds.flatMap((s, i) => (s.built && i !== index ? [i] : []))) ?? null;
    const task = assault
      ? 'Destroy all enemy headquarters. Protect your own.'
      : (rescue ? projectTask(index) + ' ' : '') + 'Defend an HQ through ' + waves + ' waves.';
    const hint = assault
      ? maps[world.map].islands
        ? 'Train aircraft or land troops by transport to reach the far shore.'
        : 'Keep an Engineer with your front line to restore damaged towers.'
      : maps[world.map].islands
        ? 'Build Skyguards and intercept the bombers.'
        : 'Place Pulse Towers on the approach. Keep your grid online.';
    const boost = war.pacts.filter(p => p.allied).length * 800 + economy().trade * 300;
    // Mix the opposing officer when their regular field commander has defected.
    const leader = power?.leader ?? 7;
    const officers = [0, 1, 2].map(i => 3 * (power?.side ?? 2) + i).filter(i => i !== war.captain);
    const rival = war.roster.includes(leader) ? (officers.find(i => !war.roster.includes(i)) ?? officers[0]) : leader;
    const options = {
      ...gameOptions,
      map: world.map,
      ...(world.layout && { layout: world.layout }),
      side,
      commander: war.captain % 3,
      difficulty: war.difficulty,
      seed: Math.floor(Math.random() * 0x7fffffff) + 1,
      sides: [side, power?.side ?? 2],
      names: [cast[war.captain][0], power?.name ?? 'Unbound raiders'],
      armies: { 1: { captain: rival, style: power?.style || 'rush' } },
      province: {
        id: war.id,
        turn: war.turn,
        index,
        kind,
        enemy,
        title,
        task,
        hint,
        project: rescue ? projectTask(index).slice(0, -1) : null,
        need: rescue ? world.need : null,
        waves,
        boost,
        support,
        fleet: war.fleet,
        defenses: w.defenses,
      },
    };
    war.pending = options;
    return commit(title, options);
  }
  function act(id, i) {
    if (outdated()) return error(changed);
    if (!war || war.ending || war.pending) return error('No orders available.');
    if (id === 'captain' && war.roster.includes(i)) {
      war.captain = i;
      return commit(cast[i][0] + ' takes command.');
    }
    const treaty = ['ally', 'truce', 'break'].includes(id);
    if (!Number.isInteger(i) || i < 0 || i >= (treaty ? powers : worlds).length) return error('Unknown destination.');
    const choice = (treaty ? diplomacy(i) : read(i).actions).find(a => a.id === id);
    if (!choice || choice.disabled) return error('That order is unavailable.');
    if (['rescue', 'assault', 'defend'].includes(id)) return launch(id, i);
    war.supplies -= choice.cost;
    let message;
    if (treaty) {
      war.pacts[i] = { truce: id === 'truce' ? 3 : 0, allied: id === 'ally', broken: id === 'break' };
      message =
        { truce: 'Peace agreed with ', ally: 'Signed a charter with ', break: 'Broke faith with ' }[id] +
        powers[i].name +
        '.';
      if (war.threat) {
        advance(message);
        war.pacts[i].truce = 3;
      } else {
        journal(message);
        ending();
      }
      return commit(message);
    }
    const world = worlds[i];
    if (id === 'build') {
      war.worlds[i].built = true;
      message = world.name + ' restored its ' + world.project + '.';
    } else if (id === 'recruit') {
      war.roster.push(world.captain);
      war.captain = world.captain;
      message = cast[world.captain][0] + ' joined your fleet and took field command.';
    } else if (id === 'fleet') {
      war.fleet++;
      message = world.name + ' launched an escort. Fleet size ' + war.fleet + '.';
    } else if (id === 'cede') message = lose(i, war.threat.enemy);
    else message = 'Your crews resupplied at ' + world.name + '.';
    war.position = i;
    advance(message);
    return commit(message);
  }
  function current(options) {
    if (outdated()) return false;
    const p = options?.province,
      battle = war?.pending;
    return (
      !!p &&
      !!battle &&
      p.id === war.id &&
      p.turn === war.turn &&
      p.index === battle.province.index &&
      p.kind === battle.province.kind &&
      options.seed === battle.seed
    );
  }
  function resolve(g) {
    const { index, kind, enemy } = war.pending.province;
    const w = war.worlds[index],
      world = worlds[index];
    const win = g?.result?.alliance === 0 && !g.teams[0].withdrew;
    let message;
    if (win) {
      w.owner = ours;
      w.defenses = g
        .list(0)
        .filter(u => active(u) && types[u.type].defense && !u.expires && u.type !== 'hideout')
        .sort((a, b) => Number(a.type === 'wall') - Number(b.type === 'wall'))
        .slice(0, 12)
        .map(({ type, x, y, hp }) => ({ type, x, y, hp }));
      message =
        kind === 'defend'
          ? world.name + ' held the line.'
          : world.name + ' joined your fleet. Rebuild the ' + world.project + '.';
    } else {
      message =
        kind === 'defend' ? lose(index, enemy) : 'Withdrew from ' + world.name + '. The construction ship escaped.';
      if (war.fleet > 1) {
        war.fleet--;
        message += ' One escort lost.';
      }
    }
    war.position = index;
    war.pending = null;
    advance(message);
    return commit(message);
  }
  function settle(g) {
    if (!g.result || !current(g.options)) return '';
    const result = resolve(g);
    if (result.error) g.provinceError = result.error;
    return result.message || '';
  }
  function abandon() {
    if (outdated()) return error(changed);
    return war?.pending ? resolve(null) : error('No battle in progress.');
  }
  return {
    worlds,
    powers,
    routes,
    goal,
    get state() {
      return war;
    },
    start,
    read,
    diplomacy,
    act,
    current,
    settle,
    abandon,
  };
})();

function deployProvince(g) {
  const p = g.options.province,
    t = g.teams[0];
  t.credits += p.boost;
  if (p.waves) Object.assign(g.story, { kind: 'siege', nextWave: 35, maxWaves: p.waves });
  if (p.kind === 'defend') {
    // A different field commander may change the footprint of the initial base.
    for (const old of p.defenses) {
      const pos = openSpot(g, old.type, old, 650);
      if (pos) g.create(0, old.type, pos.x, pos.y).hp = old.hp;
    }
  }
  if (p.waves && g.arena.islands && !g.list(0, 'antiair').length) siteAt(g, t, 'antiair', 175, 156);
  const escorts = ['fighter', 'fighter', 'bomber'].slice(0, p.fleet - 1);
  reinforce(g, 0, escorts, t.home);
}

function provinceRelief(g) {
  const p = g.options.province,
    s = g.story,
    t = g.teams[0];
  if (p.support == null || s.relieved || t.out) return;
  const base = g.list(0).find(isHeadquarters);
  if (!base || (g.time < 42 && base.hp > base.max * 0.55)) return;
  s.relieved = true;
  const world = provinces.worlds[p.support];
  const wing = reinforce(g, 0, ['fighter', 'fighter', p.support === 4 ? 'wisp' : 'bomber'], base);
  for (const ship of wing) g.effect('warp', ship);
  g.message(0, 'objective', world.name + ' answered · Relief wing deployed', wing[0]);
}
