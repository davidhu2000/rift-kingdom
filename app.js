'use strict';

const paths = {
  cash: 'M3 8 12 3l9 5-9 5z M3 8v4l9 5 9-5V8 M3 15v2l9 5 9-5v-2 M12 13v4',
  power: 'M14 2 4 14h7l-1 8 10-13h-7z',
  army: 'M16 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M16 4a4 4 0 0 1 0 7 M17 14q5 1 5 6v1',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
  speed: 'M3 5v14l9-7z M13 5v14l9-7z',
  sound: 'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q6 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3z M16 9l6 6 M16 15l6-6',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17v.3',
  pause: 'M6 4h4v16H6z M14 4h4v16h-4z',
  play: 'M6 4v16l14-8z',
  objective: 'M12 2 22 12 12 22 2 12z M12 8v8 M8 12h8',
  locate: 'M9 3H3v6 M15 3h6v6 M3 15v6h6 M21 15v6h-6 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  plus: 'M5 12h14 M12 5v14',
  minus: 'M5 12h14',
  close: 'M5 5l14 14 M5 19 19 5',
  home: 'M3 10 12 3l9 7 M5 9v12h5v-7h4v7h5V9',
  location: 'M19 10a7 7 0 0 0-14 0q0 5 7 12 7-7 7-12 M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  expand: 'M3 9V3h6 M15 3h6v6 M3 15v6h6 M21 15v6h-6 M3 3l6 6 M15 15l6 6 M3 21l6-6 M21 3l-6 6',
  select: 'M8 3H3v5 M16 3h5v5 M3 16v5h5 M21 16v5h-5 M7 15l5-5 5 5 M7 10l5-5 5 5 M12 11v7',
  structures: 'M2 21h20 M4 21V9l8-4 8 4v12 M12 5V2 M9 21v-7h6v7 M7 11h10',
  unit: 'M2 16q0-3 3-3h14a3 3 0 0 1 0 6H5q-3 0-3-3 M6 13l2-6h8l2 6 M15 8l6-4 M6 16h.1 M12 16h.1 M18 16h.1',
  queue: 'M8 5h13 M8 12h13 M8 19h13 M3 5h.5 M3 12h.5 M3 19h.5',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 15v2',
  error: 'M12 3 2 21h20z M12 10v4 M12 17v.2',
  ready: 'M21 12a9 9 0 1 1-9-9 M8 12l4 4 10-11',
  move: 'M12 2v20 M2 12h20 M8 6l4-4 4 4 M8 18l4 4 4-4 M6 8l-4 4 4 4 M18 8l4 4-4 4',
  attack: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 1v6 M12 17v6 M1 12h6 M17 12h6 M12 12h.1',
  hold: 'M12 2 4 5v6q0 7 8 11 8-4 8-11V5z M12 7v9 M8 10h8',
  follow: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
  stop: 'M5 5h14v14H5z',
  mine: 'M2 10 7 4h10l5 6-10 11z M2 10h20 M7 4l5 17 5-17',
  rally: 'M5 22V3 M5 4q4-3 8 0t8 0v10q-4 3-8 0t-8 0',
  repair: 'M21 5a6 6 0 0 1-7 8L6 21l-3-3 8-8a6 6 0 0 1 8-7l-4 4 2 2z',
  save: 'M4 3h13l4 4v14H3V3z M8 3v6h8V3 M7 21v-7h10v7',
  load: 'M4 5h6l3 3h7v3 M3 5v15h16l3-9H7l-4 9',
  restart: 'M4 11a8 8 0 1 1 2 7 M4 4v7h7',
  back: 'M20 12H4 M11 5l-7 7 7 7',
};
function glyph(key) {
  const solid = ['pause', 'play', 'speed', 'power', 'stop'].includes(key);
  return (
    '<svg viewBox="0 0 24 24" fill="' +
    (solid ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="' +
    (solid ? 1 : 1.9) +
    '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    paths[key] +
    '"/></svg>'
  );
}
const icon = key => '<i>' + glyph(key) + '</i>';
for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = glyph(el.dataset.icon);

const format = n => Math.floor(n).toLocaleString('en-US');
const clock = t => [Math.floor(t / 60), Math.floor(t % 60)].map(n => String(n).padStart(2, '0')).join(':');
const compact = () => matchMedia('(max-width:760px)').matches;
const aside = document.querySelector('aside'),
  dialog = $('dialog');
const ui = { selected: new Set(), hover: null, tab: 'structures', pointer: null, box: null, build: null, action: null };
const groups = new Map(),
  keys = new Set(),
  touchPoints = new Map();
let game,
  view,
  speed = 1,
  modal = '',
  choice = 'standard',
  mapChoice = 'valley',
  paused = false,
  saved = false;
let lastFrame = 0,
  accumulator = 0,
  hudTime = 0,
  endAt = 0,
  prevSelection = '',
  lastPick = null,
  drag = null,
  pinch = null,
  confirmSell = 0;
const audio = {
  on: true,
  ctx: null,
  unlock() {
    if (!this.on || !window.AudioContext) return;
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  },
  tone(start, end, duration, gain = 0.045, shape = 'sine', offset = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.on || ctx.state !== 'running') return;
    const osc = ctx.createOscillator(),
      vol = ctx.createGain(),
      t = ctx.currentTime + offset;
    osc.type = shape;
    osc.frequency.setValueAtTime(start, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + duration);
    vol.gain.setValueAtTime(0.0001, t);
    vol.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    vol.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(vol).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  },
  play(name) {
    if (!this.on) return;
    if (name === 'pulse') {
      if (this.last && performance.now() - this.last < 85) return;
      this.last = performance.now();
      this.tone(460, 65, 0.17, 0.035, 'triangle');
    } else if (name === 'burst') {
      this.tone(117, 32, 0.44, 0.075, 'sawtooth');
      this.tone(200, 40, 0.23, 0.07, 'triangle');
    } else if (name === 'move' || name === 'attack') {
      this.tone(465, 677, 0.1);
      this.tone(680, 760, 0.095, 0.03, 'sine', 0.09);
    } else if (name === 'error' || name === 'warning') {
      this.tone(280, 150, 0.28, 0.05, 'triangle');
      this.tone(230, 128, 0.19, 0.04, 'triangle', 0.09);
    } else if (name === 'ready' || name === 'victory') {
      for (const [i, hz] of (name === 'ready' ? [587, 784] : [392, 494, 587, 784, 988]).entries())
        this.tone(hz, hz, 0.34, 0.05, 'sine', i * 0.105);
    } else if (name === 'defeat') {
      this.tone(220, 82, 1, 0.08, 'triangle');
    } else if (name === 'build') this.tone(130, 380, 0.22, 0.075, 'triangle');
    else this.tone(670, 580, 0.09, 0.038);
  },
};
document.addEventListener(
  'pointerdown',
  e => {
    if (e.pointerType === 'mouse') audio.unlock();
  },
  true
);
document.addEventListener(
  'pointerup',
  e => {
    if (e.pointerType !== 'mouse') audio.unlock();
  },
  true
);

function notify(text, kind = 'ready', unit = null) {
  const messages = $('messages');
  const item = document.createElement(unit ? 'button' : 'div');
  item.className = 'notice ' + kind;
  item.innerHTML = icon(kind === 'warning' ? 'error' : kind);
  item.append(document.createTextNode(text));
  if (unit)
    item.onclick = () => {
      focusAt(unit);
      item.remove();
    };
  messages.append(item);
  if (messages.children.length > 3) messages.firstChild.remove();
  setTimeout(() => item.remove(), 3300);
  audio.play(kind);
}
function effect(kind, a, b, value) {
  if (kind === 'burst' && a.type === 'hq') focusAt(a);
  view.effect(kind, a, b, value);
  if (['burst', 'pulse', 'build'].includes(kind) && view.onScreen(a)) audio.play(kind);
}
function selected() {
  return [...ui.selected].map(id => game.get(id)).filter(Boolean);
}
function focusAt(point) {
  if (view.scale < view.normal * 0.75) view.scale = view.normal;
  view.center(point.x, point.y);
}
function focusSelection() {
  const units = selected();
  if (!units.length) {
    view.home();
    return;
  }
  const x = units.reduce((n, u) => n + u.x, 0) / units.length,
    y = units.reduce((n, u) => n + u.y, 0) / units.length;
  focusAt({ x, y });
}
function select(objects, append = false) {
  cancelMode();
  if (!append || objects.some(u => u.building) || selected().some(u => u.building)) ui.selected.clear();
  for (const obj of objects) {
    if (obj.team) continue;
    if (append && objects.length === 1 && ui.selected.has(obj.id)) ui.selected.delete(obj.id);
    else ui.selected.add(obj.id);
  }
  prevSelection = '';
  hudTime = 0;
  drawSelection();
  view.minimapTime = 0;
}
function cancelMode() {
  ui.build = ui.action = null;
  confirmSell = 0;
  $('mode').hidden = true;
  $('world').style.cursor = 'default';
  for (const node of document.querySelectorAll('.on')) node.classList.remove('on');
  prevSelection = '';
}
function showMode(text) {
  $('mode').hidden = false;
  $('mode').firstElementChild.textContent = text;
  $('world').style.cursor = 'crosshair';
  aside.classList.remove('open');
}
function cardTip(type) {
  const spec = types[type];
  const meta = [spec.time + 's'];
  if (spec.power) meta.push((spec.power > 0 ? '+' : '') + spec.power + ' power');
  if (spec.speed) meta.push(spec.hp + ' HP');
  const req = game.requirement(0, type);
  return (
    spec.name +
    '  ·  ' +
    meta.join('  ·  ') +
    '|' +
    spec.desc +
    '|' +
    (req || (spec.speed ? 'Click to train' : 'Click to place'))
  );
}
function useCard(type) {
  const error = game.requirement(0, type);
  if (error) {
    notify(error, 'error');
    return;
  }
  if (isBuilding(type)) {
    if (ui.build === type) {
      cancelMode();
      return;
    }
    cancelMode();
    ui.build = type;
    document.querySelector('[data-type="' + type + '"]').classList.add('on');
    showMode('Place ' + types[type].name + ' near your base');
    audio.play('select');
  } else if (game.train(0, type, selected()[0])) audio.play('select');
  hideTip();
  hudTime = 0;
}
function tab(kind, open = true) {
  ui.tab = kind;
  if (open) {
    cancelMode();
    aside.classList.add('open');
  }
  for (const btn of document.querySelectorAll('[data-tab]')) btn.setAttribute('aria-pressed', btn.dataset.tab === kind);
  const catalog = $('catalog');
  catalog.replaceChildren();
  for (const type of kind === 'structures' ? structures : troops) {
    const spec = types[type],
      button = document.createElement('button');
    button.className = 'card';
    button.dataset.type = type;
    button.innerHTML =
      '<div class="art"><canvas width="256" height="212"></canvas></div>' +
      '<div class="info"><b>' +
      spec.name +
      '</b><span class="cost">' +
      icon('cash') +
      spec.cost +
      '</span></div>' +
      '<span class="lock" hidden>' +
      icon('lock') +
      '</span><span class="num" hidden></span><span class="work"></span>';
    button.onclick = () => useCard(type);
    button.oncontextmenu = e => {
      e.preventDefault();
      if (spec.speed) {
        const i = game.teams[0].queue.findLastIndex(j => j.type === type);
        if (i >= 0) cancelQueue(i);
      } else cancelMode();
    };
    portrait(button.querySelector('canvas'), type);
    catalog.append(button);
  }
  hudTime = 0;
}
function cancelQueue(i) {
  game.cancelJob(0, i);
  hudTime = 0;
  hideTip();
  audio.play('select');
}
function updateQueue(t) {
  const box = $('queue');
  const sig = t.queue.map(job => job.type).join(',');
  if (box.dataset.signature !== sig) {
    box.replaceChildren();
    box.dataset.signature = sig;
    for (let i = 0; i < MAX_QUEUE; i++) {
      const job = t.queue[i],
        el = document.createElement('button');
      el.className = 'slot';
      if (job) {
        const spec = types[job.type];
        el.classList.add('queued');
        el.dataset.tip = 'Cancel ' + spec.name + '|Click to refund ' + spec.cost + ' credits.';
        el.setAttribute('aria-label', 'Cancel ' + spec.name);
        el.innerHTML =
          '<canvas width="120" height="110"></canvas><span class="meter"></span><span class="timer"></span>';
        portrait(el.firstElementChild, job.type);
        el.onclick = () => cancelQueue(i);
      } else {
        el.innerHTML = icon('plus');
        el.setAttribute('aria-label', 'Open unit production');
        el.dataset.tip = 'Open unit production';
        el.onclick = () => tab('units');
      }
      box.append(el);
    }
  }
  if (t.queue[0]) {
    const job = t.queue[0],
      time = types[job.type].time;
    const rate = (t.online ? 1 : 0.35) * (1 + 0.25 * (t.ready[types[job.type].source] - 1));
    box.querySelector('.meter').style.width = (job.elapsed / time) * 100 + '%';
    box.querySelector('.timer').textContent = t.count >= t.cap ? 'Full' : Math.ceil((time - job.elapsed) / rate) + 's';
  }
  $('queue-count').textContent = t.queue.length + ' / ' + MAX_QUEUE;
}

const actions = {
  move: ['Move', 'M', 'Select a destination. Units travel directly and defend themselves on arrival.'],
  attack: ['Attack', 'A', 'Click an enemy to focus fire or a location to engage enemies along the way.'],
  hold: ['Hold', 'G', 'Stay in position and engage enemies within range.'],
  stop: ['Stop', 'S', 'Cancel current orders. Units will still engage nearby enemies.'],
  mine: ['Harvest', 'C', 'Resume automatic harvesting, or right-click a specific crystal field.'],
  follow: ['Follow', 'R', 'Choose an allied unit for this Wisp to follow and repair.'],
  rally: ['Rally', 'R', 'Choose where newly trained units should gather.'],
  repair: ['Repair', 'R', 'Restore 3 health per credit. Click again to stop.'],
  cash: ['Sell', '', 'Sell this building for up to half its cost.'],
  close: ['Cancel', '', 'Cancel construction and refund the cost.'],
  unit: ['Train', 'T', 'Open unit production.'],
  structures: ['Build', 'B', 'Open structures.'],
  army: ['Army', 'F', 'Select all your combat units.'],
};
function action(key) {
  const group = selected(),
    u = group[0];
  if (!u && !['army', 'structures'].includes(key)) return;
  if (ui.action === key) {
    cancelMode();
    return;
  }
  const sell = confirmSell === u?.id;
  cancelMode();
  if (key === 'unit' || key === 'structures') {
    tab(key === 'unit' ? 'units' : 'structures');
    return;
  }
  if (key === 'army') {
    select(game.list(0).filter(isFighter));
    aside.classList.remove('open');
    return;
  }
  if (key === 'repair') {
    if (u.hp >= types[u.type].hp) {
      notify('Structure at full health', 'error');
      return;
    }
    u.repairing = !u.repairing;
  } else if (key === 'cash' || key === 'close') {
    if (key === 'cash' && !sell) {
      confirmSell = u.id;
      const value = Math.floor((types[u.type].cost * 0.5 * u.hp) / types[u.type].hp);
      showMode('Click Sell again to confirm  ·  +' + value + ' credits');
      return;
    }
    game.sell(u);
    select([]);
    hideTip();
  } else if (['move', 'attack', 'rally', 'follow'].includes(key)) {
    ui.action = key;
    showMode(
      {
        attack: 'Choose an enemy or attack-move destination',
        rally: 'Set rally point',
        move: 'Choose a destination',
        follow: 'Choose an allied unit to follow',
      }[key]
    );
  } else {
    game.command(group, key === 'stop' ? 'idle' : key);
    if (key === 'hold') notify('Holding position', 'ready');
  }
  audio.play('select');
  hudTime = 0;
}
function drawSelection() {
  for (const id of ui.selected) if (!game.get(id)) ui.selected.delete(id);
  const group = selected(),
    u = group[0],
    spec = u && types[u.type];
  if (!u && (ui.action || confirmSell)) cancelMode();
  const mixed = group.some(v => v.type !== u.type);
  const hp = group.reduce((n, v) => n + v.hp, 0),
    max = group.reduce((n, v) => n + types[v.type].hp, 0);
  const sig = [...ui.selected, ui.action, confirmSell, u?.repairing, active(u), u?.order].join('|');
  if (sig !== prevSelection) {
    prevSelection = sig;
    const build = u?.building;
    $('portrait').hidden = !u;
    if (u) portrait($('portrait').querySelector('canvas'), u.type);
    $('count').textContent = group.length > 1 ? '×' + group.length : '';
    $('name').textContent = !u ? 'No selection' : mixed ? 'Task force' : spec.name;
    $('role').textContent = !u ? 'Command' : mixed ? group.length + ' units' : spec.role;
    $('health').hidden = !u;
    const buttons = $('actions');
    buttons.replaceChildren();
    let options = ['move', 'attack', 'hold', 'stop'];
    if (!u) options = ['army', 'structures'];
    else if (build) {
      options = u.type === 'hq' ? ['structures', 'repair', 'army'] : ['repair', 'cash'];
      if (['barracks', 'factory'].includes(u.type)) options.unshift('unit', 'rally');
      if (!active(u)) options = ['close'];
    } else if (group.every(v => v.type === 'harvester')) options = ['move', 'mine', 'stop'];
    else if (group.every(v => v.type === 'wisp')) options = ['move', 'follow', 'hold', 'stop'];
    for (const key of options) {
      const [caption, shortcut, desc] = actions[key];
      const btn = document.createElement('button');
      btn.dataset.cmd = key;
      btn.innerHTML = (shortcut ? '<kbd>' + shortcut + '</kbd>' : '') + icon(key) + '<span>' + caption + '</span>';
      btn.dataset.tip = caption + (shortcut ? '  ·  ' + shortcut : '') + '|' + desc;
      btn.onclick = () => action(key);
      btn.classList.toggle(
        'on',
        ui.action === key ||
          (key === 'hold' && u?.order === 'hold') ||
          (key === 'repair' && u?.repairing) ||
          (key === 'cash' && !!confirmSell)
      );
      buttons.append(btn);
    }
  }
  if (!u) {
    $('hp').textContent = 'Select a unit';
    return;
  }
  const meter = $('health').firstElementChild;
  meter.style.width = (active(u) ? hp / max : u.progress) * 100 + '%';
  meter.style.background = !active(u)
    ? 'var(--blue)'
    : hp / max > 0.55
      ? 'var(--green)'
      : hp / max > 0.25
        ? 'var(--gold)'
        : 'var(--red)';
  $('hp').textContent = active(u)
    ? format(Math.ceil(hp)) + ' / ' + format(max) + ' HP'
    : Math.floor(u.progress * 100) + '% complete';
}
function updateHud() {
  const t = game.teams[0];
  $('start').hidden = game.started;
  $('time').hidden = !game.started;
  $('clock').textContent = clock(game.time);
  $('credits').textContent = format(t.credits);
  $('used').textContent = t.demand;
  $('supply').textContent = t.supply;
  $('power').classList.toggle('red', !t.online);
  $('deployed').textContent = t.count;
  $('capacity').textContent = t.cap;
  $('speed').lastElementChild.textContent = speed + '×';
  for (const button of $('catalog').children) {
    const type = button.dataset.type,
      spec = types[type];
    const error = game.requirement(0, type);
    const locked = error.startsWith('Requires');
    button.classList.toggle('locked', locked);
    button.querySelector('.lock').hidden = !locked;
    button.querySelector('.cost').classList.toggle('red', spec.cost > t.credits);
    button.dataset.tip = cardTip(type);
    button.setAttribute('aria-label', spec.name + ', ' + spec.cost + ' credits' + (error ? ', ' + error : ''));
    const jobs = spec.speed
      ? t.queue.filter(j => j.type === type)
      : game.actors.filter(u => !u.team && u.type === type && !active(u));
    const n = button.querySelector('.num');
    n.hidden = !jobs.length;
    n.textContent = '×' + jobs.length;
    const progress = jobs.length ? (spec.speed ? jobs[0].elapsed / spec.time : jobs[0].progress) : 0;
    button.querySelector('.work').style.width = progress * 100 + '%';
  }
  updateQueue(t);
  drawSelection();
}

let tipTimer;
function hideTip() {
  clearTimeout(tipTimer);
  $('tip').hidden = true;
}
function showTip(target) {
  if (!target.isConnected || paused || compact()) return;
  const tip = $('tip'),
    [headline, description, note] = target.dataset.tip.split('|');
  tip.replaceChildren();
  for (const [text, tag, cls] of [
    [headline, 'b', ''],
    [description, 'p', ''],
    [note, 'p', 'note'],
  ]) {
    if (!text) continue;
    const item = document.createElement(tag);
    item.textContent = text;
    item.className = cls;
    tip.append(item);
  }
  tip.hidden = false;
  const box = target.getBoundingClientRect(),
    w = tip.offsetWidth,
    h = tip.offsetHeight;
  let x = box.left + (box.width - w) / 2,
    y = box.top - h - 9;
  if (target.closest('aside')) {
    x = aside.getBoundingClientRect().left - w - 10;
    y = box.top;
  } else if (y < 4) y = box.bottom + 10;
  tip.style.left = clamp(x, 8, innerWidth - w - 8) + 'px';
  tip.style.top = clamp(y, 8, innerHeight - h - 8) + 'px';
}
document.addEventListener('pointerover', e => {
  const el = e.target.closest('[data-tip]');
  if (!el || el.contains(e.relatedTarget) || e.pointerType === 'touch') return;
  hideTip();
  tipTimer = setTimeout(() => showTip(el), 350);
});
document.addEventListener('pointerout', e => {
  const el = e.target.closest('[data-tip]');
  if (el && !el.contains(e.relatedTarget)) hideTip();
});

function issue(p, target) {
  const units = selected();
  if (!units.length) return;
  const u = units[0];
  if (u.building) {
    if (active(u) && ['barracks', 'factory'].includes(u.type)) {
      game.started = true;
      u.rally = viewPoint(p);
      cancelMode();
      view.effect('move', u.rally);
      audio.play('move');
    } else cancelMode();
    return;
  }
  const patch = game.ore.find(o => o.stock && dist(o, p) < o.radius + 5);
  let order = 'move',
    focus = null;
  if (ui.action === 'follow') {
    if (!target || target.team || target.building || !units.some(v => v !== target)) {
      notify('Choose another allied unit', 'error');
      return;
    }
    order = 'heal';
    focus = target;
  } else if (target?.team === 1 && ui.action !== 'move' && units.some(v => types[v.type].damage)) {
    order = 'attack';
    focus = target;
  } else if (ui.action === 'attack') order = 'push';
  else if (!ui.action && patch && units.some(v => v.type === 'harvester')) {
    order = 'mine';
    focus = patch;
  } else if (
    !ui.action &&
    target &&
    !target.team &&
    !target.building &&
    units.some(v => v.type === 'wisp' && v !== target)
  ) {
    order = 'heal';
    focus = target;
  }
  const marker = order === 'attack' || order === 'push' ? 'attack' : 'move';
  const point = focus || viewPoint(p);
  game.command(units, order, point, focus);
  view.effect(marker, point);
  audio.play(marker);
  cancelMode();
  hudTime = 0;
}
function viewPoint(p) {
  return game.nav.free(p.x, p.y) ? p : centerOf(game.nav.nearest(p.x, p.y));
}
function place(p) {
  const u = game.build(0, ui.build, p);
  if (u) {
    select([u]);
    ui.hover = null;
    hudTime = 0;
  }
}
function fieldClick(p, e, button) {
  if (compact() && aside.classList.contains('open')) {
    aside.classList.remove('open');
    return;
  }
  if (button === 2 && (ui.build || ui.action || confirmSell)) {
    cancelMode();
    return;
  }
  if (p.x < 0 || p.y < 0 || p.x > WIDTH || p.y > HEIGHT) return;
  if (ui.build) {
    place(p);
    return;
  }
  const obj = view.pick(game, p, e.pointerType === 'touch');
  if (ui.action || button === 2) {
    issue(p, obj);
    return;
  }
  if (obj && !obj.team) {
    if (lastPick && obj.id === lastPick.id && performance.now() - lastPick.time < 320 && !obj.building) {
      select(
        game.list(0, obj.type).filter(v => view.onScreen(v)),
        e.shiftKey
      );
      lastPick = null;
    } else {
      select([obj], e.shiftKey);
      lastPick = { id: obj.id, time: performance.now() };
    }
    audio.play('select');
    return;
  }
  if (selected().some(u => !u.building)) issue(p, obj);
  else select([]);
}
function position(e, canvas = $('world')) {
  const rect = canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}
function updatePointer(p) {
  const point = view.world(p.x, p.y);
  ui.pointer = point;
  const obj = !ui.build && view.pick(game, point);
  ui.hover = obj?.id;
  const ore = game.ore.find(o => o.stock && dist(o, point) < o.radius);
  $('world').style.cursor = ui.build || ui.action || obj?.team ? 'crosshair' : obj || ore ? 'pointer' : 'default';
}
function resetInput() {
  drag = pinch = ui.box = ui.pointer = ui.hover = null;
  spaceDragged = false;
  touchPoints.clear();
  keys.clear();
  if (view) $('world').style.cursor = 'default';
}
function pinchData() {
  const [a, b] = touchPoints.values();
  return { d: Math.max(1, dist(a, b)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
const field = $('world');
field.oncontextmenu = e => e.preventDefault();
field.onpointerdown = e => {
  if (!game || paused || e.button > 2) return;
  e.preventDefault();
  field.setPointerCapture(e.pointerId);
  const p = position(e);
  if (e.pointerType === 'touch') {
    touchPoints.set(e.pointerId, p);
    if (touchPoints.size > 1) {
      pinch = pinchData();
      drag = null;
      ui.box = null;
      return;
    }
    if (ui.build) updatePointer(p);
  }
  drag = {
    start: p,
    x: view.x,
    y: view.y,
    button: e.button,
    id: e.pointerId,
    moved: false,
    pan: e.button !== 0 || keys.has(' ') || (e.pointerType === 'touch' && !ui.build),
  };
};
field.onpointermove = e => {
  if (!view || paused) return;
  const p = position(e);
  if (touchPoints.has(e.pointerId)) touchPoints.set(e.pointerId, p);
  if (touchPoints.size >= 2) {
    const next = pinchData();
    view.zoom(next.d / pinch.d, pinch.x, pinch.y);
    view.center(view.x + (pinch.x - next.x) / view.scale, view.y + (pinch.y - next.y) / view.scale);
    pinch = next;
    return;
  }
  if (!drag) {
    updatePointer(p);
    return;
  }
  if (drag.id !== e.pointerId) return;
  const w = p.x - drag.start.x,
    h = p.y - drag.start.y;
  if (Math.hypot(w, h) > (e.pointerType === 'touch' ? 8 : 5)) drag.moved = true;
  if (!drag.moved) return;
  if (drag.pan) {
    if (keys.has(' ')) spaceDragged = true;
    view.center(drag.x - w / view.scale, drag.y - h / view.scale);
    field.style.cursor = 'grabbing';
  } else if (ui.build || ui.action) updatePointer(p);
  else ui.box = { ...drag.start, w, h };
};
field.onpointerup = e => {
  touchPoints.delete(e.pointerId);
  if (!drag || drag.id !== e.pointerId) return;
  const p = position(e),
    d = drag;
  drag = null;
  if (d.moved && ui.box) {
    const a = view.world(d.start.x, d.start.y),
      b = view.world(p.x, p.y);
    const group = game.list(0).filter(u => {
      const rect = view.bounds(u);
      return (
        !u.building &&
        u.x >= Math.min(a.x, b.x) - rect.w * 0.25 &&
        u.x <= Math.max(a.x, b.x) + rect.w * 0.25 &&
        u.y >= Math.min(a.y, b.y) - rect.h * 0.18 &&
        u.y <= Math.max(a.y, b.y) + rect.h * 0.55
      );
    });
    select(group, e.shiftKey);
    if (group.length) audio.play('select');
  } else if (!d.moved || !d.pan) fieldClick(view.world(p.x, p.y), e, d.button);
  ui.box = null;
  if (e.pointerType === 'touch') ui.hover = ui.pointer = null;
  else updatePointer(p);
};
field.onpointercancel = resetInput;
field.onpointerleave = () => {
  ui.hover = ui.pointer = null;
};
field.onwheel = e => {
  e.preventDefault();
  if (paused || !view) return;
  const p = position(e);
  view.zoom(Math.exp(-clamp(e.deltaY, -200, 200) * 0.00165), p.x, p.y);
  updatePointer(p);
};
const minimap = $('mini');
function mapInput(e) {
  const { x, y } = position(e, minimap);
  const p = { x: clamp(x / minimap.clientWidth, 0, 1) * WIDTH, y: clamp(y / minimap.clientHeight, 0, 1) * HEIGHT };
  if (e.button === 2 || ui.action) {
    if (e.type === 'pointerdown') issue(p, view.pick(game, p));
  } else if (view.scale <= view.fit + 0.001) focusAt(p);
  else view.center(p.x, p.y);
}
minimap.onpointerdown = e => {
  if (paused || !game) return;
  e.preventDefault();
  if (e.button === 0 && !ui.action) minimap.setPointerCapture(e.pointerId);
  mapInput(e);
};
minimap.onpointermove = e => {
  if (minimap.hasPointerCapture(e.pointerId)) mapInput(e);
};
minimap.oncontextmenu = e => e.preventDefault();

function changeSpeed() {
  speed = { 1: 1.5, 1.5: 2, 2: 0.5, 0.5: 1 }[speed];
  hudTime = 0;
  audio.play('select');
  hideTip();
}
function changeSound() {
  audio.on = !audio.on;
  audio.unlock();
  $('sound').innerHTML = icon(audio.on ? 'sound' : 'mute');
  $('sound').dataset.tip = audio.on ? 'Sound on' : 'Sound off';
  $('sound').setAttribute('aria-pressed', audio.on);
  audio.play('select');
  hideTip();
}
$('zoomin').onclick = () => view.zoom(1.23);
$('zoomout').onclick = () => view.zoom(1 / 1.23);
$('home').onclick = () => view.home();
$('overview').onclick = () => view.overview();
$('army').onclick = $('touchArmy').onclick = () => action('army');
$('sound').onclick = changeSound;
$('start').onclick = () => {
  game.started = true;
  audio.play('ready');
  hideTip();
  hudTime = 0;
};
$('speed').onclick = changeSpeed;
$('pause').onclick = () => menu('pause');
$('help').onclick = () => menu('help');
$('portrait').onclick = focusSelection;
$('mode').querySelector('button').onclick = cancelMode;
$('closeTray').onclick = () => aside.classList.remove('open');
$('objective').onclick = () => {
  const target = game.list(1, 'hq')[0];
  if (target) {
    focusAt(target);
    view.effect('ping', target);
  }
};
for (const button of document.querySelectorAll('[data-tab]')) {
  button.onclick = () => {
    if (compact() && aside.classList.contains('open') && ui.tab === button.dataset.tab) aside.classList.remove('open');
    else tab(button.dataset.tab);
  };
}
window.addEventListener('keydown', e => {
  if (!game || game.result || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (paused) {
    if (key === 'p' && !e.repeat && modal === 'pause') resume();
    return;
  }
  if (e.ctrlKey && !/^[1-9]$/.test(key)) return;
  if ([' ', 'tab', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
  if (e.repeat) return;
  keys.add(key);
  audio.unlock();
  if (key === 'escape') {
    if (ui.action || ui.build || confirmSell) cancelMode();
    else if (compact() && aside.classList.contains('open')) aside.classList.remove('open');
    else if (ui.selected.size) select([]);
    else menu('pause');
  } else if (key === 'p') menu('pause');
  else if (key === '?' || key === '/') menu('help');
  else if (key === 'tab') view.overview();
  else if (key === 'h') view.home();
  else if (key === 'f') action('army');
  else if (key === 'b') tab('structures');
  else if (key === 't') tab('units');
  else if (key === '+' || key === '=') view.zoom(1.23);
  else if (key === '-') view.zoom(1 / 1.23);
  else if (/^[1-9]$/.test(key)) {
    e.preventDefault();
    if (e.ctrlKey) {
      groups.set(key, [...ui.selected]);
      notify('Group ' + key + ' assigned', 'ready');
    } else if (groups.has(key)) {
      const units = groups
        .get(key)
        .map(id => game.get(id))
        .filter(Boolean);
      if (units.length) {
        select(units, e.shiftKey);
        focusSelection();
      }
    }
  } else {
    const btn = [...$('actions').children].find(b => actions[b.dataset.cmd][1].toLowerCase() === key);
    if (btn) btn.click();
  }
});
window.addEventListener('keyup', e => {
  if (e.key === ' ' && keys.has(' ') && !drag && !paused && !spaceDragged) focusSelection();
  if (e.key === ' ') spaceDragged = false;
  keys.delete(e.key.toLowerCase());
});
let spaceDragged = false;
window.addEventListener('blur', resetInput);
window.addEventListener('resize', () => {
  view?.resize();
  resetInput();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game?.started && !game.result && !paused) menu('pause');
  lastFrame = performance.now();
});

const SAVE = 'riftline.match.1';
const stateKeys = ['difficulty', 'time', 'started', 'teams', 'actors', 'nextId', 'ai', 'alertAt', 'ore'];
function saveMatch() {
  const state = Object.fromEntries(stateKeys.map(k => [k, game[k]]));
  state.camera = [view.x, view.y, view.scale / view.normal];
  state.map = game.map;
  state.selection = [...ui.selected];
  state.groups = [...groups];
  state.speed = speed;
  try {
    localStorage.setItem(SAVE, JSON.stringify(state));
    saved = true;
    resume();
    notify('Skirmish saved on this device', 'ready');
  } catch {
    showError('Storage unavailable. Allow local storage to save this match.');
  }
}
function loadMatch() {
  try {
    const state = JSON.parse(localStorage.getItem(SAVE));
    if (!state || !modes[state.difficulty] || !stateKeys.every(key => key in state)) throw Error();
    const next = new Match(state.difficulty, notify, effect, state.map);
    for (const key of stateKeys) next[key] = state[key];
    next.byId = new Map(next.actors.map(u => [u.id, u]));
    next.rebuild();
    begin(next);
    speed = state.speed;
    const [x, y, ratio] = state.camera;
    view.scale = clamp(ratio * view.normal, view.fit, view.normal * 2.65);
    view.center(x, y);
    select(state.selection.map(id => game.get(id)).filter(Boolean));
    for (const [key, ids] of state.groups) groups.set(key, ids);
    resume();
    notify('Skirmish restored', 'ready');
  } catch {
    showError('No readable save found for this browser.');
  }
}
function showError(text) {
  $('dialog-body').querySelector('.red')?.remove();
  const p = document.createElement('p');
  p.className = 'red';
  p.textContent = text;
  $('dialog-body').append(p);
}
function menuButton(id, text, art = '', cls = '', disabled = false) {
  return (
    '<button data-action="' +
    id +
    '" class="' +
    cls +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    (art ? icon(art) : '') +
    text +
    '</button>'
  );
}
function menu(kind) {
  const from = modal;
  modal = kind;
  paused = true;
  resetInput();
  hideTip();
  const end = !!game.result;
  const title = {
    pause: 'Game paused',
    help: 'How to play',
    new: 'New skirmish',
    load: 'Load skirmish',
    victory: 'Victory',
    defeat: 'Defeat',
  };
  $('eyebrow').textContent =
    kind === 'new'
      ? 'Select battlefield'
      : maps[game.map].name + '  /  ' + modes[game.difficulty].label + '  /  ' + clock(game.time);
  $('title').textContent = title[kind];
  dialog.querySelector('.dialog-top button').hidden = end && kind === game.result;
  const back = menuButton('back', 'Back', 'back');
  const start = menuButton('new', 'New skirmish', 'restart');
  const load = menuButton('load', 'Load game', 'load', '', !saved);
  let content = '';
  if (kind === 'pause') {
    content =
      menuButton('resume', 'Resume', 'play', 'primary') +
      '<div class="buttons">' +
      menuButton('save', 'Save game', 'save') +
      load +
      '</div>' +
      start +
      menuButton('help', 'How to play', 'help') +
      '<div class="buttons">' +
      menuButton('audio', audio.on ? 'Sound on' : 'Sound off', audio.on ? 'sound' : 'mute') +
      menuButton('speed', 'Speed ' + speed + '×', 'speed') +
      '</div>';
  } else if (kind === 'help') {
    const help =
      matchMedia('(pointer:coarse)').matches || compact()
        ? [
            ['Select a unit', 'Tap it'],
            ['Select army', 'Squad icon by zoom or minimap'],
            ['Move or attack', 'Tap ground or enemy'],
            ['Pan and zoom', 'Drag or pinch'],
            ['Go to location', 'Tap minimap'],
          ]
        : [
            ['Select / add to selection', 'Click / Shift + click'],
            ['Select squad / same type', 'Drag / double-click'],
            ['Move or attack', 'Click ground or enemy'],
            ['Attack-move / hold / stop', 'A / G / S'],
            ['Select army / focus selection', 'F / Space'],
            ['Save or recall a group', 'Ctrl + 1–9 / 1–9'],
            ['Pan camera', 'Arrows / right-drag'],
            ['Zoom / overview / base', 'Wheel / Tab / H'],
            ['Structures / units', 'B / T'],
            ['Cancel order / pause', 'Esc / P'],
          ];
    content =
      '<p><strong>Destroy the red HQ to the east.</strong> The skirmish begins with your first order. Protect your blue HQ from incoming squads.</p>' +
      '<p>Harvesters collect gold crystals automatically. Train units, expand near existing buildings, and keep power consumption below supply. Build a Relay to reveal enemy squads.</p>' +
      help.map(([what, how]) => '<div class="keys"><span>' + what + '</span><kbd>' + how + '</kbd></div>').join('') +
      (from === 'pause' ? back : menuButton('resume', 'Got it', 'ready', 'primary'));
  } else if (kind === 'new') {
    if (from !== 'new') {
      choice = game.difficulty;
      mapChoice = game.map;
    }
    content =
      '<div class="buttons maps">' +
      Object.entries(maps)
        .map(
          ([id, m]) =>
            '<button data-map="' +
            id +
            '" class="' +
            (mapChoice === id ? 'chosen' : '') +
            '"><canvas width="300" height="152"></canvas>' +
            m.name +
            '</button>'
        )
        .join('') +
      '</div>' +
      '<p>' +
      maps[mapChoice].description +
      '</p><small>Opponent</small>' +
      '<div class="buttons">' +
      Object.entries(modes)
        .map(([id, m]) => menuButton(id, m.label, '', choice === id ? 'chosen' : ''))
        .join('') +
      '</div>' +
      '<p>First wave at ' +
      clock(modes[choice].first) +
      '. ' +
      {
        relaxed: 'Smaller squads and longer breaks between attacks.',
        standard: 'Steady pressure with time to expand.',
        veteran: 'Frequent attacks and a larger defending force.',
      }[choice] +
      '</p>' +
      (game.started && !end ? '<p>Starting over replaces the current match.</p>' : '') +
      menuButton('start', 'Start skirmish', 'play', 'primary') +
      back;
  } else if (kind === 'load') {
    content =
      '<p>Restore the saved skirmish on this device? Unsaved progress will be lost.</p>' +
      menuButton('restore', 'Load saved game', 'load', 'primary') +
      back;
  } else {
    const t = game.teams[0];
    content =
      '<p>' +
      (kind === 'victory'
        ? 'Enemy headquarters destroyed. ' + maps[game.map].name + ' is yours.'
        : 'Your headquarters fell. Reinforce your base before the next push.') +
      '</p>' +
      '<div class="summary"><span><b>' +
      t.kills +
      '</b>Destroyed</span><span><b>' +
      t.lost +
      '</b>Lost</span><span><b>' +
      format(t.mined) +
      '</b>Credits mined</span></div>' +
      menuButton('start', 'Play again', 'play', 'primary') +
      start +
      (saved ? load : '');
    choice = game.difficulty;
    mapChoice = game.map;
    audio.play(kind);
  }
  $('dialog-body').innerHTML = content;
  for (const button of dialog.querySelectorAll('[data-map]')) {
    const ctx = button.firstElementChild.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(view.images[button.dataset.map], 0, 0, 300, 152);
    button.onclick = () => {
      mapChoice = button.dataset.map;
      menu('new');
    };
  }
  if (!dialog.open) dialog.showModal();
}
function resume() {
  if (game.result) {
    menu(game.result);
    return;
  }
  dialog.close();
  paused = false;
  modal = '';
  lastFrame = performance.now();
}
dialog.addEventListener('cancel', e => {
  e.preventDefault();
  resume();
});
dialog.addEventListener('click', e => {
  const id = e.target.closest('[data-action]')?.dataset.action;
  if (!id) return;
  if (id === 'resume') resume();
  else if (id === 'back') menu(game.result || 'pause');
  else if (id === 'save') saveMatch();
  else if (id === 'restore' || (id === 'load' && !game.started)) loadMatch();
  else if (id === 'start') {
    begin(new Match(choice, notify, effect, mapChoice));
    resume();
  } else if (id === 'audio') {
    changeSound();
    menu('pause');
  } else if (id === 'speed') {
    changeSpeed();
    menu('pause');
  } else if (id in modes) {
    choice = id;
    menu('new');
  } else menu(id);
});

function begin(next) {
  game = next;
  endAt = 0;
  document.querySelector('main').inert = document.querySelector('header').inert = false;
  view.setMap(game);
  $('map-name').textContent = maps[game.map].name;
  document.title = 'Riftline · ' + maps[game.map].name;
  groups.clear();
  resetInput();
  accumulator = 0;
  speed = 1;
  $('messages').replaceChildren();
  aside.classList.remove('open');
  view.effects = [];
  view.home();
  tab('structures', false);
  select(game.list(0, 'vanguard'));
  updateHud();
}
function frame(now) {
  const dt = clamp((now - lastFrame) / 1000, 0, 0.16);
  lastFrame = now;
  if (!paused) {
    const dx = Number(keys.has('arrowright')) - Number(keys.has('arrowleft'));
    const dy = Number(keys.has('arrowdown')) - Number(keys.has('arrowup'));
    if (dx || dy) {
      const delta = (dt * 560) / view.scale;
      const { left, top } = view;
      view.center(view.x + dx * delta, view.y + dy * delta);
      if (ui.pointer) {
        ui.pointer.x += view.left - left;
        ui.pointer.y += view.top - top;
      }
    }
    accumulator += dt * speed;
    while (accumulator >= 0.04) {
      game.tick(0.04);
      accumulator -= 0.04;
    }
    view.render(game, ui, dt);
    hudTime -= dt;
    if (hudTime <= 0) {
      updateHud();
      hudTime = 0.14;
    }
    if (game.result && !endAt) {
      resetInput();
      cancelMode();
      hideTip();
      document.querySelector('main').inert = document.querySelector('header').inert = true;
      endAt = now + 850;
    }
    if (endAt && now >= endAt) menu(game.result);
  }
  requestAnimationFrame(frame);
}
async function run() {
  try {
    const image = await loadArt();
    view = new Battlefield(image);
    try {
      saved = !!localStorage.getItem(SAVE);
    } catch {}
    begin(new Match('standard', notify, effect));
    lastFrame = performance.now();
    frame(lastFrame);
    $('boot').hidden = true;
  } catch (error) {
    console.error(error);
    $('boot').querySelector('small').textContent =
      'Unable to load. Keep the assets folder alongside index.html, then reload.';
  }
}
run();
