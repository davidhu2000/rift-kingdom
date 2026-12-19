'use strict';

const aside = document.querySelector('aside'),
  field = $('world');
let lastSelection = '',
  lastQueue = '',
  lastPowers = '',
  tipTimer,
  confirmSell = 0;
const catalogTabs = Object.entries(categories);
const hotkeys = {
  base: 'B',
  works: 'Shift + B',
  market: 'Shift + B',
  infantry: 'T',
  tech: 'Y',
  scan: 'Z',
  drop: 'X',
  field: 'C',
  strike: 'N',
};
const commands = {
  council: ['star', 'War Council', '⇧F', 'Open faction orders for this selection and choose a path for this battle.'],
  works: ['network', 'Sky Loom', '⇧B', 'Open research and production at this Sky Loom.'],
  market: ['cash', 'Black Market', '⇧B', 'Hire mercenaries and spend scrap.'],
  move: [
    'move',
    'Move',
    'M',
    'Move without stopping to engage. Drag toward the direction to face. Units match the slowest speed when you drag.',
  ],
  attackMove: [
    'attack',
    'Attack move',
    'Shift + A',
    'Engage enemies while advancing. Click an enemy to focus fire, or drag to face in formation.',
  ],
  patrol: ['patrol', 'Patrol', 'R', 'Protect a route between here and a destination.'],
  guard: ['hold', 'Guard', 'Shift + D', 'Follow and protect a friendly unit.'],
  stop: ['stop', 'Stop', 'Shift + S', 'Clear orders and stay alert.'],
  hold: ['hold', 'Hold position', 'G', 'Fire within range without chasing.'],
  seek: ['seek', 'Aggressive stance', 'E', 'Pursue nearby opponents automatically.'],
  mine: ['mine', 'Harvest', '', 'Choose a crystal field.'],
  deploy: ['deploy', 'Deploy', 'V', 'Anchor siege crawlers or establish a new headquarters on clear land.'],
  unload: ['unload', 'Unload', 'U', 'Release passengers on nearby clear land.'],
  enter: ['unload', 'Board or garrison', '', 'Choose a transport, an empty building or one of your bastions.'],
  capture: ['rally', 'Capture', '', 'Select a neutral site or weakened enemy structure.'],
  repair: ['repair', 'Repair', '', 'Restore a crossing or an allied structure.'],
  infiltrate: ['eye', 'Infiltrate', '', 'Click an enemy building to steal funds, scout and disrupt power.'],
  rally: ['rally', 'Rally point', 'R', 'Send new units to a destination.'],
  relocate: [
    'move',
    'Move building',
    'M',
    'Choose a new site in construction range. Moving is free and keeps health, build progress and queued orders.',
  ],
  fix: ['repair', 'Automatic repairs', '', 'Spend credits to restore this building. Click again to disable.'],
  primary: ['star', 'Primary producer', '', 'Use this producer first whenever production queues are equal.'],
  sell: ['cash', 'Sell', '', 'Reclaim part of the cost. A second click confirms.'],
  cancel: ['close', 'Cancel build', '', 'Cancel construction and recover all credits.'],
  pause: ['pause', 'Pause production', '', 'Toggle this building’s production queue.'],
  formation: ['box', 'Formation', 'Q', 'Cycle through box, line, wedge and spread. The next move uses this formation.'],
  intel: ['info', 'Field manual', '?', 'View this entry in the field manual.'],
};
const tipAttr = text => escapeText(text);
function skirmishHint(type) {
  if (type === 'engineer' || type === 'refinery')
    return 'Send an engineer to a +50% field to build a refinery beyond your base.';
  if (type === 'harvester') return 'Ringed fields pay 50% more credits per trip.';
  return matchupHint(type);
}
function counterUnit(u) {
  if (u.type === 'hangar' || u.wing === 'deck' || u.domain === 'air') return 'flak';
  if (u.type === 'spy') return 'relay';
  if (tankHulls.includes(u.type)) return 'strider';
  if (u.type === 'strider') return 'ranger';
  if (matchups[u.type] === artilleryMatchup) return 'skimmer';
  if (lightRaiders.includes(u.type)) return 'vanguard';
  if (types[u.type].infantry && types[u.type].damage) return 'grenadier';
  if (types[u.type].defense) return 'siege';
}
// One clickable report per threat, based only on what the local army can see.
function reportSightings() {
  if (game.time < ui.nextReport) return;
  ui.nextReport = game.time + 1;
  let tanks = 0;
  for (const u of game.actors) {
    if (!game.hostile(seat, u.team) || !game.visible(u, seat)) continue;
    const counter = counterUnit(u);
    let text;
    if (counter === 'flak' && (u.building || types[u.type].damage))
      text = 'Enemy air power spotted. Build a Skyguard or Cloudbreaker.';
    else if (counter === 'relay') text = 'Infiltrator spotted. A Relay detects spies.';
    else if (counter === 'strider' && ++tanks >= 3)
      text = 'Tank group spotted. Train ' + displayName(types.strider, game.teams[seat].side) + ' walkers.';
    else if (u.type === 'refinery' && game.ore.some(o => o.rich && near(o, u, 240)))
      text = 'Enemy expansion spotted. Raid the harvesters.';
    if (!text || ui.sightings.has(text)) continue;
    ui.sightings.add(text);
    ui.nextReport = game.time + 15;
    notify(text, 'scan', u);
    return;
  }
}
function tipFor(type) {
  const d = types[type],
    side = game.teams[seat].side;
  const stats = [
    d.cost && currency(d.cost) + ' credits',
    d.scrap && scrapCost(game.teams[seat], d) + ' scrap',
    d.time && d.time + ' s',
    d.power && (d.power > 0 ? '+' : '') + d.power + ' power',
    d.cap && '+' + d.cap + ' slots',
  ];
  return [
    displayName(d, side),
    d.role + ' · ' + stats.filter(Boolean).join(' · '),
    factionPlay(game) ? factionDescription(type, side) : unitDescription(d, side),
    game.arena.rich ? skirmishHint(type) : game.skirmish ? matchupHint(type) : '',
  ].join('|');
}
function hideTip() {
  clearTimeout(tipTimer);
  $('tip').hidden = true;
}
function showTip(el) {
  hideTip();
  tipTimer = setTimeout(() => {
    if (!el.isConnected || !playing() || !el.matches(':hover')) return;
    const [name, ...words] = el.dataset.tip.split('|');
    const tip = $('tip');
    tip.replaceChildren();
    const title = document.createElement('b');
    title.textContent = name;
    tip.append(title);
    for (const text of words) {
      if (!text) continue;
      const p = document.createElement('p');
      p.textContent = text;
      tip.append(p);
    }
    tip.hidden = false;
    const b = el.getBoundingClientRect(),
      size = tip.getBoundingClientRect();
    const right = b.left > innerWidth * 0.68,
      above = b.bottom + size.height + 14 > innerHeight;
    tip.style.left = clamp(right ? b.left - size.width - 11 : b.left + 4, 8, innerWidth - size.width - 8) + 'px';
    tip.style.top =
      clamp(right ? b.top : above ? b.top - size.height - 10 : b.bottom + 10, 8, innerHeight - size.height - 8) + 'px';
  }, 340);
}
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse' || !matchMedia('(any-hover: hover)').matches || !playing()) return;
  const node = e.target.closest('[data-tip]');
  if (node && !node.contains(e.relatedTarget)) showTip(node);
});
document.addEventListener('pointerout', e => {
  const node = e.target.closest('[data-tip]');
  if (node && !node.contains(e.relatedTarget)) hideTip();
});
document.addEventListener('pointerdown', hideTip);
function notify(text, kind = 'ready', at = null) {
  const label = document.createElement('button');
  label.className = 'notice ' + kind;
  label.innerHTML = icon(kind);
  const span = document.createElement('span');
  span.textContent = text;
  label.append(span);
  if (at?.x != null) {
    const pos = point(at);
    lastEvent = pos;
    label.onclick = () => focusAt(pos);
  } else label.onclick = () => label.remove();
  const box = $('messages');
  box.prepend(label);
  if (box.children.length > 3) box.lastChild.remove();
  setTimeout(() => label.remove(), 3800);
}
function failure(text) {
  audio.play('error');
  if (text.includes('credits')) audio.speak('poor');
  if (text.includes('capacity')) audio.speak('cap');
  notify(text, 'error');
}
function radio(cue) {
  const event = cue.startsWith('update') ? 'update' : 'start';
  const [speaker, line] = raidComms[cue] || game.mission[event];
  audio.speak(cue, 5);
  if (!settings.subtitles) return;
  const box = $('radio');
  box.innerHTML =
    figure('cast ' + speaker, 150) +
    '<div><small>' +
    cast[speaker][0] +
    '</small><p>' +
    line +
    '</p></div>' +
    tool('quiet', 'Dismiss', 'close');
  box.querySelector('button').onclick = () => {
    box.hidden = true;
    audio.stopVoice();
  };
  drawAssets(box);
  box.hidden = false;
  radioUntil = performance.now() + Math.max(6200, cues[cue][1] * 1000 + 1150);
}
function onGameEvent(e) {
  if (!game || !view || e.kind === 'end' || replay?.seek != null) return;
  if (e.kind === 'radio') {
    radio(e.cue);
    return;
  }
  if (e.kind === 'lesson') {
    audio.play('capture');
    audio.speak('school' + e.step, 5);
    hudAt = 0;
    return;
  }
  if (e.kind === 'message') {
    if (e.team >= 0 && e.team !== seat) return;
    const urgent = ['attack', 'ally', 'low', 'destroy', 'warning', 'incoming', 'surgeAlert'].includes(e.key);
    notify(
      e.text,
      e.key === 'error' || e.key === 'lost' || urgent ? 'error' : e.key === 'promote' ? 'star' : 'ready',
      e
    );
    audio.speak(e.key, urgent ? 4 : 2);
    if (urgent && e.x != null) view.effect({ ...e, kind: 'alert' });
    return;
  }
  if (e.kind === 'ping' && !game.allied(e.team, seat)) return;
  if (
    e.team !== seat &&
    !['ping', 'surge', 'strike'].includes(e.kind) &&
    game.options.fog &&
    !replay?.reveal &&
    !game.vision[seat].lit[fogIndex(e)]
  )
    return;
  if (e.kind === 'fire' || e.kind === 'explode') audio.combat = 9;
  if (view.onScreen(e, 170) || ['surge', 'ping', 'strike'].includes(e.kind)) {
    const pan = clamp(((e.x - view.x) * view.scale * 1.5) / view.w, -1, 1);
    audio.play(e.sound || (e.kind === 'fire' && e.heavy ? 'heavy' : e.kind), pan, 0.93 - Math.abs(pan) * 0.38);
  }
  view.effect(e);
}
function tab(key, open = true, workshop = false) {
  const side = game.teams[seat].side;
  if (!categories[key] || (key === 'works' && side) || (key === 'market' && side !== 2)) return;
  ui.tab = key;
  if (open && compact()) aside.classList.add('open');
  else if (!open) aside.classList.remove('open');
  const [title, , cards] = workshop
    ? [types[specialistWorks[side]].name, null, [...specialistLines[side], specialistDefenses[side]]]
    : categories[key];
  const bar = $('tabbar');
  if (!bar.children.length) {
    bar.innerHTML = catalogTabs
      .map(
        ([id, [label, symbol]]) =>
          '<button data-tab="' +
          id +
          '" aria-label="' +
          label +
          '" data-tip="' +
          label +
          (hotkeys[id] ? ' · ' + hotkeys[id] : '') +
          '">' +
          icon(symbol) +
          '</button>'
      )
      .join('');
    bar.onclick = e => {
      const k = e.target.closest('[data-tab]')?.dataset.tab;
      if (!k) return;
      if (k === 'fleet' && !maps[game.map].naval) {
        failure('Fleet requires a coastal map');
        return;
      }
      if (compact() && aside.classList.contains('open') && ui.tab === k) aside.classList.remove('open');
      else {
        cancelMode();
        tab(k);
        audio.play('click');
      }
    };
  }
  for (const btn of bar.children) {
    btn.setAttribute('aria-pressed', btn.dataset.tab === key);
    btn.hidden =
      (btn.dataset.tab === 'works' && side !== 0) ||
      (btn.dataset.tab === 'market' && side !== 2) ||
      (btn.dataset.tab === 'fleet' && !maps[game.map].naval);
  }
  $('category-title').firstElementChild.textContent = title;
  $('category-title').querySelector('small').textContent = key === 'works' ? 'Research + build' : factions[side].short;
  const list = $('catalog');
  list.dataset.category = workshop ? 'specialists' : key;
  list.innerHTML = cards
    .filter(
      k =>
        inRoster(k, side, game.teams[seat].commander) &&
        !(k === 'factory' && side === 2 && factionPlay(game)) &&
        (!types[k].specialist || game.options.rulesVersion >= 10) &&
        !((k === 'dock' && !maps[game.map].naval) || (k === 'nexus' && !game.options.superpowers))
    )
    .map(k => {
      const d = types[k],
        name = displayName(d, side);
      if (key === 'works') return loomCard(k, d, side);
      return (
        '<button class="card" data-type="' +
        k +
        '" aria-label="' +
        name +
        '" data-tip="' +
        tipAttr(tipFor(k)) +
        '">' +
        unitPicture(d.icon || k, side, 190, 132, seat) +
        '<div><b>' +
        name +
        '</b><span>' +
        icon('cash') +
        currency(d.cost) +
        (d.scrap ? ' + ' + scrapCost(game.teams[seat], d) + ' scrap' : '') +
        (key === 'market' || workshop
          ? '</span><span class="contract">' + (workshop ? d.role.split(' · ').pop() : d.role)
          : '') +
        '</span></div><em></em></button>'
      );
    })
    .join('');
  drawAssets(list);
  list.scrollTop = 0;
  updateCards();
}
function loomCard(k, d, side) {
  const badge = d.research
    ? icon({ mirrors: 'scan', joinery: 'repair', resonance: 'field' }[k])
    : unitPicture(k, side, 190, 132, seat);
  const prerequisite = k === 'resonance' ? '<small>Mirrors + Joinery</small>' : '';
  return `<button class="card ${d.research ? 'blueprint' : 'project'}" data-type="${k}" aria-label="${d.name}" data-tip="${tipAttr(tipFor(k))}">
    ${badge}<div>${prerequisite}<b>${d.name}</b><span>${icon('cash')}${currency(d.cost)}<time>${d.time}s</time></span></div><em></em>
  </button>`;
}
function updateCards() {
  const t = game.teams[seat];
  const counts = {};
  for (const u of game.actors) {
    if (u.team !== seat) continue;
    if (u.progress < 1) counts[u.type] = (counts[u.type] || 0) + 1;
    if (u.queue) for (const job of u.queue) counts[job.type] = (counts[job.type] || 0) + 1;
  }
  for (const card of $('catalog').children) {
    const type = card.dataset.type,
      d = types[type],
      error = game.requirement(seat, type);
    const blocked = !!error && error !== 'Insufficient credits',
      complete = t.tech[type];
    const chosen = ui.build === type && !ui.relocate;
    const state = [error, counts[type], chosen, !!complete].join(',');
    if (card.dataset.state === state) continue;
    card.dataset.state = state;
    card.classList.toggle('locked', blocked && !complete);
    card.classList.toggle('poor', !!error && !blocked);
    card.classList.toggle('chosen', chosen);
    card.classList.toggle('complete', !!complete);
    card.classList.toggle('queued', !!counts[type]);
    card.dataset.tip = tipFor(type) + (error ? '|' + error : '');
    card.querySelector('em').innerHTML = complete
      ? icon('check')
      : counts[type]
        ? counts[type]
        : blocked
          ? icon('lock')
          : '';
  }
}
function useCard(type, shift = false) {
  if (replay) return;
  const error = game.requirement(seat, type);
  if (error) {
    failure(error);
    return;
  }
  const d = types[type];
  if (d.building) {
    const cancel = ui.build === type && !ui.relocate;
    cancelMode();
    if (cancel) return;
    ui.build = type;
    const detail = type === 'wall' ? ' · Drag a line' : type === 'dock' ? ' · Place in coastal water' : '';
    showMode(
      game.arena.rich && type === 'refinery'
        ? 'Refinery · Base or engineer at a +50% field'
        : 'Place ' + d.name + detail
    );
    aside.classList.remove('open');
    updateCards();
    audio.play('click');
  } else {
    const src = selected().find(u => u.team === seat && u.building && canProduce(game, u, type));
    if (dispatch({ act: 'train', type, id: src?.id, shift })) audio.play('select');
  }
}
$('catalog').onclick = e => {
  const b = e.target.closest('.card');
  if (b) useCard(b.dataset.type, e.shiftKey);
};
$('catalog').oncontextmenu = e => {
  e.preventDefault();
  const type = e.target.closest('.card')?.dataset.type;
  if (!type) return;
  if (ui.build) {
    cancelMode();
    return;
  }
  for (const b of game.list(seat)) {
    const i = b.queue?.map(j => j.type).lastIndexOf(type);
    if (i >= 0) {
      dispatch({ act: 'cancel', id: b.id, index: i });
      return;
    }
  }
};
function updateQueue(force) {
  const entries = [];
  for (const u of game.actors) {
    if (u.team !== seat || !u.building) continue;
    if (u.progress < 1) entries.push({ u, i: -1, type: u.type, job: u });
    u.queue.forEach((job, i) => entries.push({ u, i, type: job.type, job }));
  }
  entries.sort((a, b) => a.i - b.i || a.u.id - b.u.id);
  const key = entries.map(e => [e.u.id, e.i, e.type, e.u.paused].join('.')).join(',');
  if (force || lastQueue !== key) {
    lastQueue = key;
    const list = $('queue');
    $('queue-count').textContent = entries.length
      ? entries.length + (entries.length === 1 ? ' order' : ' orders')
      : 'Idle';
    list.innerHTML = entries
      .map(
        ({ u, i, type }) =>
          '<button data-producer="' +
          u.id +
          '" data-index="' +
          i +
          '" data-tip="' +
          tipAttr(displayName(types[type], u.side) + ' · ' + game.label(u) + '|Click to cancel and return credits.') +
          '">' +
          unitPicture(types[type].icon || type, u.side, 100, 76, seat) +
          '<div></div><span>' +
          (u.paused ? 'Ⅱ' : i > 0 ? i + 1 : '') +
          '</span></button>'
      )
      .join('');
    if (!entries.length) list.innerHTML = '<div class="empty-queue">' + icon('queue') + 'No active orders</div>';
    drawAssets(list);
  }
  entries.forEach(
    ({ job }, i) => ($('queue').children[i].querySelector('div').style.width = clamp(job.progress * 100, 0, 100) + '%')
  );
  if (ui.tab === 'works') {
    for (const card of $('catalog').querySelectorAll('.queued')) {
      const order = entries.find(e => e.type === card.dataset.type);
      if (order) card.style.setProperty('--progress', Math.floor(order.job.progress * 100) + '%');
    }
  }
}
$('queue').onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const id = Number(b.dataset.producer),
    index = Number(b.dataset.index);
  dispatch({ act: index < 0 ? 'sell' : 'cancel', id, index });
};
function updatePowers(force) {
  const t = game.teams[seat];
  const available = Object.keys(powers).filter(
    key => t.ready[powers[key].source] || (key === 'scan' && t.ready.uplink)
  );
  if (!game.options.superpowers && available.includes('strike')) available.splice(available.indexOf('strike'), 1);
  const key = available.join(',');
  if (force || lastPowers !== key) {
    lastPowers = key;
    $('powers').innerHTML = available
      .map(id => {
        const p = powers[id],
          side = game.powerSide(t, id),
          name = displayName(p, side),
          desc = unitDescription(p, side);
        return (
          '<button class="plate" aria-label="' +
          name +
          '" data-power="' +
          id +
          '" data-tip="' +
          tipAttr(name + ' · ' + hotkeys[id] + '|' + desc + '|Recharge · ' + p.cooldown + ' s') +
          '">' +
          icon(id) +
          '<span></span><small>' +
          hotkeys[id] +
          '</small></button>'
        );
      })
      .join('');
  }
  for (const b of $('powers').children) {
    const k = b.dataset.power,
      left = Math.ceil(powers[k].cooldown - (t.powers[k] || 0));
    b.classList.toggle('charging', left > 0 || !t.online);
    b.classList.toggle('armed', ui.power === k);
    b.querySelector('span').textContent = !t.online
      ? 'OFF'
      : left > 0
        ? timing(Math.ceil(left / (k === 'scan' && t.commander === 1 ? 1.5 : 1)))
        : '';
    b.style.setProperty('--charge', (1 - left / powers[k].cooldown) * 100 + '%');
  }
}
function armPower(key) {
  if (replay) return;
  const t = game.teams[seat],
    p = powers[key];
  if (!game.powerOnline(t, key)) {
    failure(t.online ? 'Requires ' + types[p.source].name : 'Restore power first');
    return;
  }
  if (!(t.powers[key] >= p.cooldown)) {
    failure('Still charging');
    return;
  }
  const old = ui.power;
  cancelMode();
  if (old === key) return;
  ui.power = key;
  showMode(displayName(p, game.powerSide(t, key)) + ' · Choose target');
  aside.classList.remove('open');
  audio.speak('target');
  updatePowers(true);
}
$('powers').onclick = e => {
  const b = e.target.closest('button');
  if (b) armPower(b.dataset.power);
};

function selectionActions(units) {
  const u = units[0],
    d = types[u.type];
  if (u.type === 'district') return [];
  if (u.team !== seat || u.scripted || replay) return ['intel'];
  if (u.building) {
    const buttons = movableBuilding(u) && units.length === 1 ? ['relocate'] : [];
    if (!active(u)) return [...buttons, 'cancel'];
    if (
      factionPlay(game) &&
      ['factory', 'hq', 'loom', 'kite', 'sunwell', 'lantern', 'market', 'hideout'].includes(u.type)
    )
      buttons.push('council');
    if (u.type === 'market' && u.side === 2 && factionPlay(game)) buttons.push('deploy');
    if (u.type === 'loom' && !game.teams[seat].side) buttons.push('works');
    if (u.type === 'market' && u.side === 2) buttons.push('market');
    if (u.type === 'hq' && u.side === 2) buttons.push('deploy');
    if (troops.some(k => canProduce(game, u, k))) buttons.push('rally', 'primary');
    if (carrying(u)) buttons.push('unload');
    if (u.queue.length) buttons.push('pause');
    buttons.push('fix');
    if (d.cost && !u.protected) buttons.push('sell');
    return buttons;
  }
  const buttons = ['move'];
  if (
    factionPlay(game) &&
    (u.side === 2 ||
      units.some(v =>
        ['kite', 'skimmer', 'strider', 'vanguard', 'frostwheel', 'flak', 'siege', 'breaker'].includes(v.type)
      ))
  )
    buttons.push('council');
  if (units.some(isFighter)) buttons.push('attackMove', 'guard', 'patrol');
  if (units.some(v => v.type === 'engineer')) buttons.push('capture', 'repair');
  if (units.some(v => v.type === 'spy')) buttons.push('infiltrate');
  if (units.some(v => v.type === 'harvester')) buttons.push('mine');
  if (units.some(v => ['siege', 'builder', 'caravan', 'camp'].includes(v.type))) buttons.push('deploy');
  if (units.some(v => types[v.type].infantry) && !units.some(v => v.building)) buttons.push('enter');
  if (units.some(v => v.passengers)) buttons.push('unload');
  if (units.length > 1) buttons.push('formation');
  if (units.some(isFighter)) buttons.push('hold', 'seek');
  if (u.type === 'hero' && units.length === 1) buttons.push('intel');
  buttons.push('stop');
  return buttons;
}
function actionButton(key, u) {
  if (key === 'deploy' && (u.type === 'market' || u.type === 'camp')) {
    const label = u.building ? 'Pack' : 'Deploy';
    return `<button class="caravan" data-order="deploy" data-label="${label}" aria-label="${label} camp" data-tip="${label} camp · V|Pack an idle Black Market to move. Deploy on open ground anywhere.">${icon('deploy')}<span>V</span></button>`;
  }
  if (key === 'deploy' && isHeadquarters(u)) {
    const label = u.building ? 'Pack' : 'Deploy';
    return `<button class="caravan" data-order="deploy" data-label="${label}" aria-label="${label} HQ" data-tip="${label} HQ · V|Keep your HQ health and army capacity. Deploy on open ground for income, construction and commander recovery.">${icon('deploy')}<span>V</span></button>`;
  }
  const [symbol, label, shortcut, desc] = commands[key];
  const confirmed = key === 'sell' && confirmSell === u.id;
  const name = confirmed
    ? 'Confirm sale'
    : key === 'deploy' && u.deployed
      ? 'Pack up'
      : key === 'formation'
        ? 'Formation · ' + (u.formation || 'box')
        : label;
  const pressed =
    ui.action === key ||
    (key === 'relocate' && ui.relocate === u.id) ||
    u.stance === key ||
    (key === 'pause' && u.paused) ||
    (key === 'fix' && u.repair) ||
    (key === 'primary' && u.primary) ||
    (key === 'deploy' && u.deployed);
  return (
    '<button data-order="' +
    key +
    '" aria-label="' +
    name +
    '" aria-pressed="' +
    !!pressed +
    '" class="' +
    (confirmed ? 'warning' : '') +
    '" data-tip="' +
    tipAttr(name + (shortcut ? ' · ' + shortcut : '') + '|' + desc) +
    '">' +
    icon(confirmed ? 'check' : key === 'formation' ? u.formation || 'box' : symbol) +
    (shortcut ? '<span>' + shortcut.replace('Shift + ', '⇧') + '</span>' : '') +
    '</button>'
  );
}
function specialistStatus(u) {
  if (u.disabled > game.time || (u.building && !game.teams[u.team].online)) return 'Offline';
  if (u.type === 'interdictor')
    return u.fireAt > game.time ? 'Reloading · ' + Math.ceil(u.fireAt - game.time) + 's' : 'Intercept ready';
  if (u.type === 'jackal') {
    const mines = game.story.mines || [];
    const count = mines.filter(m => m.source === u.id).length;
    const status =
      count >= 3 || mines.filter(m => m.team === u.team).length >= 12
        ? 'Limit reached'
        : u.mineAt > game.time
          ? 'Rearm ' + Math.ceil(u.mineAt - game.time) + 's'
          : mines.some(m => game.allied(m.team, u.team) && near(m, u, 78))
            ? 'Move to lay'
            : u.parkedSince == null
              ? 'Park to lay'
              : 'Laying mine';
    return count + '/3 mines · ' + status;
  }
}
function drawSelection(force = false) {
  const units = selected().filter(u => view.sees(game, u) && !u.inside);
  if (ui.relocate && (units[0]?.id !== ui.relocate || units[0].team !== seat)) cancelMode();
  ui.selected = new Set(units.map(u => u.id));
  $('group-tool').hidden = replay || game.teams[seat].out || !units.some(u => u.team === seat && !u.scripted);
  if ($('group-tool').hidden) showGroupPicker(false);
  renderGroups();
  const wrap = $('selection');
  wrap.hidden = !units.length;
  if (!units.length) {
    lastSelection = '';
    return;
  }
  const u = units[0],
    d = types[u.type];
  const gridStatus =
    units.length === 1 && active(u) && (u.team === seat || u.type === 'district')
      ? (u.guardian && (u.energized ? 'Grid powered' : 'Jade guardian')) ||
        (u.refit && 'Refitting') ||
        (u.type === 'factory' && u.overclock && 'Overclocked') ||
        (u.wing === 'foundry' && 'Armor bay') ||
        (u.wing === 'deck' && 'Flight deck') ||
        (d.specialist && specialistStatus(u)) ||
        {
          kite: u.moving ? 'In transit' : u.linked ? 'Grid linked' : 'No link',
          lantern: u.linked ? 'Grid linked' : 'No link',
          sunwell: u.linked ? 'Grid source' : 'Offline',
          district: u.linked ? 'Heated' : 'Freezing',
          ox: u.moving ? 'In transit' : 'Build +50%',
          qilin: u.energized ? 'Energized' : 'Off grid',
        }[u.type]
      : '';
  const hp = units.reduce((s, v) => s + v.hp, 0),
    max = units.reduce((s, v) => s + v.max, 0);
  const groups = [...new Set(units.map(v => v.type))];
  const signature = [
    ...ui.selected,
    ui.action,
    ui.relocate,
    confirmSell,
    u.rank,
    u.stance,
    u.formation,
    u.deployed,
    u.team,
    u.paused,
    u.repair,
    u.primary,
    carrying(u),
    !!u.queue?.length,
    active(u),
    u.type,
    gridStatus,
  ].join('|');
  if (force || signature !== lastSelection) {
    lastSelection = signature;
    if (u.guardian) shanhe.portrait($('portrait').querySelector('canvas'), u);
    else
      portrait(
        $('portrait').querySelector('canvas'),
        u.type === 'district' ? districtArt[u.district] : u.type,
        u.side,
        u.team
      );
    $('count').textContent = units.length > 1 ? '×' + units.length : '';
    $('role').textContent =
      units.length > 1
        ? 'Combat group'
        : u.team < 0
          ? d.role
          : u.team !== seat
            ? game.allied(u.team, seat)
              ? 'Allied'
              : 'Hostile'
            : u.rank
              ? rankName[u.rank] + ' · ' + u.kills + ' kills'
              : d.role;
    $('name').textContent = groups.length > 1 ? units.length + ' units' : game.label(u);
    if (gridStatus) $('role').textContent = gridStatus;
    if (game.skirmish && !replay && units.length === 1 && game.hostile(seat, u.team)) {
      const counter = counterUnit(u);
      if (counter) $('role').textContent = 'Use ' + displayName(types[counter], game.teams[seat].side);
    }
    if (units.length === 1 && u.team === seat && fieldKit(u)) $('role').textContent = fieldKit(u).role;
    const actions = selectionActions(units);
    $('actions').innerHTML = actions.map(k => actionButton(k, u)).join('');
    $('actions').classList.toggle('dense', actions.length > 6);
    const passengers = (u.passengers || []).map(id => game.get(id)).filter(Boolean),
      hasRiders = passengers.length > 0 && units.length === 1;
    const squad = $('squad');
    squad.hidden = !hasRiders && groups.length < 2;
    if (!squad.hidden) {
      const roster = hasRiders ? passengers : units;
      squad.innerHTML =
        (hasRiders ? '<small>On board</small>' : '') +
        [...new Set(roster.map(a => a.type))]
          .map(k => {
            const n = roster.filter(a => a.type === k).length;
            return (
              '<button data-unit-type="' +
              k +
              '" data-tip="' +
              tipAttr(
                displayName(types[k], u.side) + (hasRiders ? ' · On board' : '|Click to select this unit type.')
              ) +
              '">' +
              unitPicture(k, u.side, 78, 57, u.team) +
              '<span>' +
              n +
              '</span></button>'
            );
          })
          .join('');
      drawAssets(squad);
    }
  }
  $('health').firstChild.style.width = (100 * hp) / max + '%';
  $('health').firstChild.style.background =
    hp / max > 0.55 ? 'var(--green)' : hp / max > 0.28 ? 'var(--gold)' : 'var(--red)';
  let detail = currency(Math.ceil(hp)) + ' / ' + currency(max);
  if (u.expires && units.length === 1) detail += '  ·  ' + Math.ceil(u.expires - game.time) + 's left';
  else if (u.team === seat && d.raidFreight && units.length === 1)
    detail += ' · Loot ' + currency(game.teams[seat].plundered);
  else if (u.type === 'harvester' && units.length === 1) detail += '  ·  ' + Math.floor(u.cargo);
  else if (u.type === 'gate') detail += pairedGate(game, u) ? '  ·  Linked' : '  ·  Offline';
  else if (u.type === 'forge') detail += '  ·  +' + currency(game.teams[u.team].salvaged);
  else if (u.passengers && units.length === 1) detail += '  ·  ' + carrying(u) + ' / ' + d.seats;
  else if (units.length === 1 && u.barrier) detail += '  + ' + Math.floor(u.shield);
  $('hp').textContent = detail;
}
$('actions').onclick = e => {
  const key = e.target.closest('button')?.dataset.order;
  if (key === 'works' || key === 'market') {
    cancelMode();
    tab(key);
    return;
  }
  if (key) action(key);
};
$('squad').onclick = e => {
  const kind = e.target.closest('button')?.dataset.unitType;
  if (kind && selected().length > 1) select(selected().filter(u => u.type === kind));
};
function showGroupPicker(open) {
  if ($('group-picker').hidden === !open) return;
  $('group-picker').hidden = !open;
  $('assign-group').setAttribute('aria-expanded', open);
  if (!open) return;
  cancelMode();
  $('group-slots').innerHTML = Array.from({ length: 9 }, (_, i) => {
    const key = String(i + 1);
    const count = groupMembers(key).length;
    const label = count ? 'Replace group ' + key + ' · ' + count + ' assigned' : 'Assign to group ' + key;
    return `<button data-assign="${key}" class="${count ? 'occupied' : ''}" aria-label="${label}" data-tip="${label}">${key}</button>`;
  }).join('');
}
$('assign-group').onclick = () => showGroupPicker($('group-picker').hidden);
$('group-slots').onclick = e => {
  const key = e.target.closest('button')?.dataset.assign;
  if (key) controlGroup(key, true, e.shiftKey);
};
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#group-tool')) showGroupPicker(false);
});
window.addEventListener('blur', () => showGroupPicker(false));
let lastGroups = '';
function renderGroups() {
  const groups = [];
  let current;
  for (const key of [...ui.groups.keys()].sort()) {
    if (!/^[1-9]$/.test(key)) continue;
    const members = groupMembers(key).filter(u => !u.inside);
    if (!members.length) continue;
    if (
      (!current || key === lastGroup?.key) &&
      members.length === ui.selected.size &&
      members.every(u => ui.selected.has(u.id))
    )
      current = key;
    groups.push({ key, unit: members[0], count: members.length });
  }
  // Keep buttons stable across HUD refreshes so a second tap can center the group.
  const signature = [seat, current, ...groups.map(g => [g.key, g.unit.type, g.unit.side, g.count])].join('|');
  if (signature === lastGroups) return;
  lastGroups = signature;
  $('assign-group').querySelector('b').textContent = current ? 'Group ' + current : 'Assign group';
  $('groups').innerHTML = groups
    .map(({ key, unit, count }) => {
      const noun = (unit.building ? 'building' : 'unit') + (count === 1 ? '' : 's');
      return `<button class="plate" data-group="${key}" aria-label="Select group ${key}" aria-pressed="${key === current}"
      data-tip="Group ${key} · ${count} ${noun}|Click to select. Double-tap to center."><b>${key}</b>
      ${unitPicture(unit.type, unit.side, 80, 58, seat)}<span>${count}</span></button>`;
    })
    .join('');
  drawAssets($('groups'));
}
$('groups').onclick = e => {
  const n = e.target.closest('button')?.dataset.group;
  if (n) controlGroup(n, e.ctrlKey, e.shiftKey);
};
function updateReplayBar() {
  const row = $('replay-bar');
  row.innerHTML =
    '<button aria-label="Play or pause replay">' +
    icon(replay.paused ? 'play' : 'pause') +
    '</button><small>Replay</small><button class="jump" data-by="-10" aria-label="Back 10 seconds">−10s</button><input type="range" min="0" max="' +
    replay.frames +
    '" value="' +
    game.frame +
    '" aria-label="Seek replay"><button class="jump" data-by="10" aria-label="Forward 10 seconds">+10s</button><time></time><button aria-label="Reveal entire map" aria-pressed="' +
    !!replay.reveal +
    '" data-tip="Reveal entire map|Show every army and hidden unit during playback.">' +
    icon('eye') +
    '</button><button data-tip="Switch viewpoint" aria-label="Switch viewpoint">' +
    icon('locate') +
    (seat + 1) +
    '</button>';
  row.querySelector('button').onclick = () => {
    replay.paused = !replay.paused;
    updateReplayBar();
  };
  row.querySelector('[aria-pressed]').onclick = () => {
    replay.reveal = !replay.reveal;
    view.fogAt = -1;
    view.minimapTime = 0;
    ui.selected.clear();
    updateReplayBar();
    updateHud(true);
  };
  row.lastElementChild.onclick = replayPerspective;
  for (const button of row.querySelectorAll('.jump'))
    button.onclick = () => seekReplay((replay.seek ?? game.frame) + Number(button.dataset.by) / STEP);
  const scrub = row.querySelector('input');
  scrub.oninput = () =>
    (row.querySelector('time').textContent = timing(scrub.value * STEP) + ' / ' + timing(replay.time));
  scrub.onchange = () => seekReplay(+scrub.value);
}
const districtArt = ['clinic', 'foundry', 'garden'];
function initDawn() {
  const orders = $('orders'),
    dawn = game.story.kind === 'dawn';
  orders.classList.toggle('dawn', dawn);
  $('freeze')?.remove();
  $('districts')?.remove();
  $('objective').dataset.tip = 'Locate objective|Click to focus the camera.';
  if (!dawn) return;
  $('directive').insertAdjacentHTML(
    'beforeend',
    `<div id="freeze" class="plate"><small>Frost in</small><time></time></div>
    <div id="districts" class="plate" role="group" aria-label="Heat two districts">
    ${game.story.targets
      .map((id, i) => {
        const district = game.get(id);
        return `<button data-site="${id}">
        ${unitPicture(districtArt[i], 0, 84, 72)}
        <div><b>${escapeText(district.title.split(' ').pop())}</b><span></span></div>${icon('power')}
      </button>`;
      })
      .join('')}</div>`
  );
  drawAssets($('districts'));
  $('districts').onclick = e => {
    const button = e.target.closest('button');
    const district = game.get(Number(button?.dataset.site));
    if (!district) return;
    aside.classList.remove('open');
    if (button.classList.contains('send') && selectedKite()) {
      issue(district);
      return;
    }
    focusAt(district);
    view.effect({ kind: 'ping', ...point(district) });
  };
}
function selectedKite() {
  if (replay || ui.build || ui.power || ui.selected.size !== 1) return;
  const u = selected()[0];
  // The shortcut must never pull a relay out of an existing line.
  if (u?.type === 'kite' && u.team === seat && !u.order && !game.actors.some(v => v.gridParent === u.id)) return u;
}
function focusDawn() {
  const task = objective(game, seat);
  if (task.type) {
    cancelMode();
    tab(task.category);
    $('catalog').querySelector(`[data-type="${task.type}"]`)?.scrollIntoView({ block: 'nearest' });
    if (types[task.type].building) view.home();
    return;
  }
  aside.classList.remove('open');
  if (task.unit) {
    select([task.unit]);
    if (!view.onScreen(task.unit)) focusAt(task.unit);
    return;
  }
  if (task.target) {
    focusAt(task.target);
    view.effect({ kind: 'ping', ...point(task.target) });
  }
}
function updateDawn(task) {
  const s = game.story,
    left = Math.max(0, Math.ceil(s.deadline - game.time));
  const kite = selectedKite();
  $('freeze').querySelector('time').textContent = timing(left);
  $('freeze').classList.toggle('urgent', left <= 60);
  $('districts').style.setProperty('--thaw', Math.min(100, (s.held * 100) / s.holdTime) + '%');
  for (const button of $('districts').children) {
    const district = game.get(+button.dataset.site),
      reward = ['Wisp', 'Qilin', '1,000'][district.district],
      send = !!kite && !district.linked,
      status = district.linked ? 'Heated' : send ? 'Send Kite' : district.litOnce ? 'Unlinked' : '+' + reward;
    if (button.dataset.status === status) continue;
    const action = (send ? 'Send Sun Kite to ' : 'Locate ') + district.title;
    button.dataset.status = status;
    button.classList.toggle('warm', district.linked);
    button.classList.toggle('send', send);
    button.setAttribute('aria-label', action + (district.linked ? ' · Heated' : ' · Freezing'));
    button.dataset.tip = action + '|First heat grants ' + reward + (district.district === 2 ? ' credits.' : '.');
    button.querySelector('span').textContent = status;
  }
  if (replay) return;
  const pick = task.unit && !kite;
  if (pick) $('objective').querySelector('b').textContent = 'Select Sun Kite';
  $('objective').classList.toggle('prompt', !!pick);
  $('objective').dataset.tip = 'Show me|' + task.text;
  guideCard(task);
}
function initFieldReport() {
  initDawn();
  const panel = $('field-report'),
    watching = !!replay || game.teams[seat].out;
  panel.hidden = game.story.kind !== 'convoy' && !watching;
  if (panel.hidden) return;
  const roster = watching ? game.teams : game.story.targets;
  panel.innerHTML =
    '<small>' +
    (watching ? 'Battle overview' : 'Heating convoy') +
    '</small>' +
    roster
      .map((item, i) => {
        const name = watching
          ? item.id === (replay?.seat ?? seat)
            ? 'You · ' + factions[item.side].short
            : armyName(item)
          : 'Crawler ' + pad(i + 1);
        const portrait = watching
          ? item.raiders && game.story.kind === 'raid'
            ? raidType(game.arena)
            : 'hq'
          : 'harvester';
        return (
          '<button>' +
          unitPicture(portrait, watching ? item.side : 0, 120, 88, watching ? item.id : undefined) +
          '<div><b>' +
          name +
          '</b><span></span><em></em></div></button>'
        );
      })
      .join('') +
    (watching ? '' : '<p>' + game.mission.hint + '</p>');
  drawAssets(panel);
  [...panel.querySelectorAll('button')].forEach((button, i) => {
    button.onclick = () => {
      if (replay) {
        seat = i - 1;
        replayPerspective();
        return;
      }
      if (watching) {
        focusAt(game.teams[i].home);
        return;
      }
      const v = game.get(game.story.targets[i]);
      if (v && !v.arrived) {
        select([v]);
        focusAt(v);
      }
    };
  });
}
function updateFieldReport() {
  const panel = $('field-report'),
    watching = !!replay || game.teams[seat].out;
  if (panel.hidden) return;
  for (const [i, button] of [...panel.querySelectorAll('button')].entries()) {
    const v = watching ? game.teams[i] : game.get(game.story.targets[i]);
    button.disabled = !v || v.arrived;
    if (watching) {
      button.hidden = !replay && !game.spectator(seat) && !game.allied(seat, i);
      button.setAttribute('aria-pressed', seat === i);
      button.querySelector('b').style.color = armyColor(game, i, seat);
      button.querySelector('span').textContent = v.out
        ? v.withdrew
          ? 'Withdrew'
          : 'Defeated'
        : v.count + ' units · ' + v.kills + ' kills';
      button.querySelector('em').style.width = (100 * v.count) / Math.max(v.count, v.cap, 1) + '%';
    } else {
      button.querySelector('span').textContent = !v
        ? 'Lost'
        : v.arrived
          ? 'Delivered'
          : Math.ceil((v.hp / v.max) * 100) + '%';
      button.querySelector('em').style.width = (v ? v.hp / v.max : 0) * 100 + '%';
    }
  }
}
function expandObjectives(open) {
  const list = $('objective-list');
  $('objectives-toggle').setAttribute('aria-expanded', String(open));
  list.hidden = !open;
  if (open) {
    delete list.dataset.state;
    delete list.dataset.next;
  }
}
$('objectives-toggle').onclick = () => expandObjectives($('objective-list').hidden);

function updateObjectives() {
  const panel = $('objectives'),
    list = $('objective-list');
  panel.hidden = game.teams[seat].out && !game.mission && !game.story.coop;
  if (panel.hidden) return;
  const steps = objectiveSteps(game, seat);
  const signature = JSON.stringify(steps);
  if (list.dataset.state === signature) return;
  list.dataset.state = signature;
  const main = steps.filter(s => !s.bonus);
  const count = main.filter(s => s.done).length;
  const progress = count + ' / ' + main.length;
  if ($('objective-count').textContent !== progress) {
    $('objective-count').textContent = progress;
    $('objective-meter').style.setProperty('--done', (100 * count) / main.length + '%');
  }
  const next = main.find(s => !s.done);
  if (list.children.length !== steps.length) {
    list.innerHTML = steps.map(() => '<li><i>' + glyph('check') + '</i><span></span><b></b></li>').join('');
  }
  for (const [i, s] of steps.entries()) {
    const row = list.children[i];
    const status = s.failed ? 'Failed' : s.done ? 'Complete' : 'Pending';
    row.className = [s.bonus && 'bonus', s.done && 'done', s.failed && 'failed', s === next && 'next']
      .filter(Boolean)
      .join(' ');
    const label = (s.bonus ? 'Bonus · ' : '') + s.label;
    if (row.children[1].textContent !== label) row.children[1].textContent = label;
    row.lastChild.textContent = s.progress || '';
    row.setAttribute('aria-label', [label, status, s.progress].filter(Boolean).join(', '));
  }
  if (!list.hidden && next && list.dataset.next !== next.label) {
    list.dataset.next = next.label;
    const row = list.querySelector('.next');
    if (row.offsetTop < list.scrollTop || row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = Math.max(0, row.offsetTop - row.offsetHeight);
  }
}
function updateHud(force = false) {
  const t = game.teams[seat],
    task = objective(game, seat);
  if (game.skirmish && !replay && !t.out && !game.result) reportSightings();
  const vals = {
    credits: currency(Math.max(0, t.credits)),
    used: t.demand,
    supply: t.supply,
    deployed: t.count,
    capacity: t.cap,
    clock: timing(game.time),
  };
  for (const [key, v] of Object.entries(vals)) if ($(key).textContent !== String(v)) $(key).textContent = v;
  $('power').classList.toggle('overload', !t.online);
  if (game.story.kind === 'raid') updateRaidHud();
  $('speed').querySelector('span').textContent = speed + '×';
  if (t.out && !replay && !$('game').classList.contains('observing')) {
    resetInput();
    ui.selected.clear();
    $('game').classList.add('observing');
    $('tactics').disabled = true;
    initFieldReport();
    view.resize();
  }
  $('objective').querySelector('small').textContent = t.out ? 'Spectating' : task.name;
  $('objective').querySelector('b').textContent = t.out
    ? game.spectator(seat)
      ? 'Full battlefield · ' + game.teams.filter(t => !t.out).length + ' remain'
      : 'Allied vision'
    : task.label;
  if (game.story.kind === 'dawn') updateDawn(task);
  updateObjectives();
  updateCommandCard(t);
  if (game.story.kind === 'convoy') {
    const current = game.story.hold ? 'Resume convoy' : 'Hold convoy';
    if ($('convoy').textContent !== current) $('convoy').textContent = current;
  }
  if (performance.now() >= radioUntil) $('radio').hidden = true;
  if (replay) {
    const scrub = $('replay-bar').querySelector('input');
    if (!scrub.matches(':active')) {
      $('replay-bar').querySelector('time').textContent = timing(game.time) + ' / ' + timing(replay.time);
      scrub.value = replay.seek ?? game.frame;
    }
  }
  if (game.options.training) guideLesson(task);
  if (replay || t.out || game.story.kind === 'convoy') updateFieldReport();
  else {
    updateCards();
    updateQueue(force);
  }
  updatePowers(force);
  drawSelection(force);
  council.update();
  presence.update();
}

function guideLesson(task) {
  const box = $('coach');
  const step = game.story.lesson;
  if (box.dataset.step !== task.text) {
    box.dataset.step = task.text;
    box.innerHTML =
      figure('cast 1', 105) +
      '<div><small>Lin Yue · Instructor</small><p>' +
      escapeText(task.text) +
      '</p>' +
      '<button>' +
      icon('locate') +
      ' Show me</button></div>';
    drawAssets(box);
    box.querySelector('button').onclick = () => {
      const plan = lessonPlan(game);
      if (plan.unit) {
        select([plan.unit]);
        focusAt({ x: (plan.unit.x + plan.target.x) / 2, y: (plan.unit.y + plan.target.y) / 2 });
      } else if (plan.type) {
        cancelMode();
        view.home();
        tab(plan.category);
        $('catalog')
          .querySelector('[data-type="' + plan.type + '"]')
          ?.scrollIntoView({ block: 'nearest' });
      } else if (step === 7) {
        action('army');
        action('attackMove');
        focusAt(plan.target);
      } else focusAt(plan.target);
      audio.speak('school' + step, 5);
    };
  }
  guideCard(task, step === 7);
}
function guideCard(task, cueAttack = false) {
  let hint;
  if (task.type && !ui.build) {
    const showCard = ui.tab === task.category && (!compact() || aside.classList.contains('open'));
    hint = showCard ? '[data-type="' + task.type + '"]' : '[data-tab="' + task.category + '"]';
  } else if (cueAttack)
    hint = ui.action
      ? null
      : selected().some(isFighter)
        ? '[data-order="attackMove"]'
        : compact()
          ? '#touchArmy'
          : '#army';
  const el = hint ? document.querySelector(hint) : null;
  if (guideLesson.last !== el) {
    guideLesson.last?.classList.remove('guided');
    guideLesson.last = el;
    el?.classList.add('guided');
  }
}

function initRaidHud() {
  const panel = $('raid-hud');
  panel.hidden = game.story.kind !== 'raid';
  if (panel.hidden) return;
  panel.style.setProperty('--boss', game.story.water ? '#73f5fa' : '#e196ff');
  panel.innerHTML =
    unitPicture(raidType(game.arena), 0, 128, 94) +
    '<div><small>' +
    raidName(game.arena) +
    '</small><strong></strong><span><i></i></span></div>';
  drawAssets(panel);
  panel.onclick = () => focusAt(game.get(game.story.boss));
}
function updateRaidHud() {
  const boss = game.get(game.story.boss);
  if (!boss) return;
  const panel = $('raid-hud'),
    health = (100 * boss.hp) / boss.max;
  panel.querySelector('strong').textContent = boss.immune ? 'Shielded' : Math.ceil(health) + '%';
  panel.querySelector('i').style.width = health + '%';
}
