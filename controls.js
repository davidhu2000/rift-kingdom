'use strict';

const keys = new Set(),
  touchPoints = new Map(),
  cameraMarks = new WeakMap();
let drag = null,
  pinch = null,
  spaceDragged = false,
  lastPick = null,
  lastGroup = null,
  mouse = null,
  mapDrag = null;
function cancelMode() {
  council.close();
  ui.build = ui.relocate = ui.power = ui.action = ui.wall = ui.previewOrder = null;
  confirmSell = 0;
  $('mode').hidden = true;
  hudAt = 0;
  field.style.cursor = 'default';
  hideTip();
}
function showMode(text) {
  $('mode').hidden = false;
  $('mode').firstElementChild.textContent = text;
  field.style.cursor = 'crosshair';
}
function select(objects, append = false, toggle = false) {
  cancelMode();
  // Don't mix inspected enemy units or a selected building into a combat group.
  if (
    !append ||
    (objects.length && selected().some(u => u.team !== seat || u.building !== objects[0].building || u.scripted))
  )
    ui.selected.clear();
  for (const u of objects) {
    if (u.inside || !view.sees(game, u)) continue;
    if (toggle && ui.selected.has(u.id)) ui.selected.delete(u.id);
    else ui.selected.add(u.id);
  }
  const units = selected();
  if (units.length) {
    audio.play('select');
    if (units[0].team === seat && !replay) audio.speakUnit('choose', units);
    if (units.length === 1 && units[0].building && units[0].team === seat) {
      const category = {
        barracks: 'infantry',
        factory: units[0].wing === 'deck' ? 'air' : 'motor',
        dock: 'fleet',
        hangar: 'air',
        hq: 'base',
        lab: 'tech',
        loom: 'works',
        market: 'market',
      }[units[0].type];
      if (units[0].type === specialistWorks[units[0].side]) tab('motor', true, true);
      else if (category && !compact()) tab(category, false);
    }
  }
  drawSelection(true);
}
function focusAt(p) {
  if (!p) return;
  if (view.scale < view.normal * 0.7) view.scale = view.normal;
  view.center(p.x, p.y);
}
function focusSelection() {
  const units = selected();
  if (!units.length) {
    focusAt(lastEvent || game.teams[seat].home);
    return;
  }
  focusAt({
    x: units.reduce((sum, u) => sum + u.x, 0) / units.length,
    y: units.reduce((sum, u) => sum + u.y, 0) / units.length,
  });
}
function cameraMark(key, save) {
  if (!cameraMarks.has(game)) cameraMarks.set(game, {});
  const marks = cameraMarks.get(game);
  if (save) {
    marks[key] = { x: view.x, y: view.y, zoom: view.scale / view.normal };
    notify('Camera ' + key + ' saved');
  } else if (marks[key]) {
    const { x, y, zoom } = marks[key];
    view.scale = clamp(zoom * view.normal, view.fit, view.normal * 2.65);
    view.center(x, y);
    if (mouse) updatePointer(mouse);
  } else notify('Shift + ' + key + ' saves this view');
}
function selectMatching() {
  const kinds = new Set(
    selected()
      .filter(u => u.team === seat && !u.building && !u.scripted)
      .map(u => u.type)
  );
  if (!kinds.size) {
    notify('Select a unit first');
    return;
  }
  select(game.list(seat).filter(u => kinds.has(u.type) && !u.scripted && !u.inside));
}
function groupMembers(key) {
  return (ui.groups.get(key) || []).map(id => game.get(id)).filter(u => u?.team === seat && u.hp > 0);
}
function controlGroup(key, assign = false, add = false) {
  const members = groupMembers(key);
  showGroupPicker(false);
  if (assign) {
    const squad = selected().filter(u => u.team === seat && !u.scripted);
    if (!squad.length && (add || ui.selected.size)) return;
    if (add && members.some(u => u.building !== squad[0].building)) {
      notify('Keep buildings and units in separate groups');
      return;
    }
    if (squad.length) {
      const ids = new Set((add ? members.concat(squad) : squad).map(u => u.id));
      ui.groups.set(key, [...ids]);
      notify('Group ' + key + ' · ' + ids.size + ' assigned');
    } else if (ui.groups.delete(key)) notify('Group ' + key + ' cleared');
    lastGroup = { key, time: -Infinity };
    renderGroups();
    return;
  }
  const units = members.filter(u => !u.inside);
  if (!units.length) {
    if (members.length) notify('Group ' + key + ' is aboard');
    else if (!$('group-tool').hidden) notify('Group ' + key + ' empty · Ctrl + ' + key + ' assigns this selection');
    return;
  }
  const center = lastGroup?.key === key && performance.now() - lastGroup.time < 420;
  lastGroup = { key, time: performance.now() };
  select(units, add);
  if (center) focusSelection();
}
function action(key) {
  const units = selected(),
    u = units[0];
  if (key === 'council') return council.toggle();
  if (key === 'army') {
    select(game.list(seat).filter(v => isFighter(v) && !v.scripted));
    return;
  }
  if (!u) return;
  if (key === 'intel') {
    manualTab = u.type === 'hero' ? 'commanders' : 'roster';
    bookSide = u.side;
    bookEntry = u.type;
    renderScreen('manual');
    return;
  }
  if (replay || u.team !== seat) return;
  if (!selectionActions(units).includes(key)) return;
  if (key === 'sell' && confirmSell !== u.id) {
    cancelMode();
    confirmSell = u.id;
    showMode('Click Sell again to confirm');
    drawSelection(true);
    return;
  }
  const previous = ui.relocate ? 'relocate' : ui.action;
  cancelMode();
  if (key === 'relocate') {
    if (previous === key) return drawSelection(true);
    ui.relocate = u.id;
    ui.build = u.type;
    aside.classList.remove('open');
    showMode('Move ' + game.label(u) + ' · Choose new site');
    audio.play('select');
  } else if (['sell', 'cancel', 'fix', 'pause', 'primary'].includes(key)) {
    const act = key === 'cancel' ? 'sell' : key === 'fix' ? 'repair' : key;
    if (dispatch({ act, id: u.id })) audio.play('click');
  } else if (['stop', 'hold', 'seek', 'unload', 'deploy', 'formation'].includes(key)) {
    let mode = key;
    if (mode === 'formation') mode = formations[(formations.indexOf(u.formation || 'box') + 1) % formations.length];
    if (dispatch({ act: 'order', action: mode, ids: [...ui.selected] })) {
      audio.play('select');
      if (mode === 'stop') audio.speakUnit('stop', units);
      if (key === 'formation') notify('Formation · ' + mode);
    }
  } else if (previous !== key) {
    ui.action = key;
    showMode(
      commands[key][1] + (['move', 'attackMove'].includes(key) ? ' · Click or drag to face' : ' · Choose target')
    );
    audio.play('select');
  }
  drawSelection(true);
}
function issue(p, v, shift = false, bearing = null) {
  const units = selected().filter(u => u.team === seat && !u.scripted);
  if (!units.length || replay) return;
  let mode = ui.action || 'context';
  if (mode === 'attackMove' && v?.type && (game.hostile(seat, v.team) || v.type === 'bridge')) mode = 'attack';
  const direct = mode === 'attack' || (mode === 'context' && v?.team >= 0 && game.hostile(seat, v.team));
  const cmd = { act: 'order', ids: units.map(u => u.id), action: mode, ...point(p), target: v?.id, shift, bearing };
  if (dispatch(cmd)) {
    view.effect({ kind: direct ? 'attack' : 'move', ...point(p) });
    audio.play('move');
    audio.speakUnit(direct ? 'fire' : 'move', units);
    if (!shift) cancelMode();
  }
}
function place(p, shift) {
  if (ui.power?.faction) {
    const cmd = ui.power.faction,
      target = view.pick(game, p, true);
    if (cmd.action === 'board' && !(target?.id > 0)) return failure('Choose a damaged enemy vehicle');
    if (dispatch({ ...cmd, ...point(p), ...(cmd.action === 'board' && { target: target.id }) })) cancelMode();
    return;
  }
  if (ui.power) {
    const slot = ui.power.slot;
    if (slot != null) {
      const { error } = aimSkill(game, game.teams[seat], slot, p);
      if (error) return failure(error);
      if (dispatch({ act: 'skill', slot, ...point(p) })) cancelMode();
    } else if (dispatch({ act: 'power', type: ui.power, ...point(p) })) cancelMode();
    return;
  }
  if (ui.relocate) {
    const u = game.get(ui.relocate);
    if (u?.team !== seat) return cancelMode();
    const error = game.placement(seat, u.type, p, u);
    if (error) return failure(error);
    if (dispatch({ act: 'relocate', id: u.id, ...point(p) })) cancelMode();
    return;
  }
  const pos = ui.wall || p,
    type = ui.build;
  if (dispatch({ act: 'build', type, ...point(pos), ex: p.x, ey: p.y })) {
    if (!shift) cancelMode();
    ui.hover = null;
    hudAt = 0;
  }
  ui.wall = null;
}
function fieldClick(p, e, button) {
  if (!$('war-panel').hidden) {
    council.close();
    if (button === 2) return;
  }
  if (compact() && aside.classList.contains('open')) {
    aside.classList.remove('open');
    return;
  }
  if (button === 2 && (ui.build || ui.power || ui.action || confirmSell)) {
    cancelMode();
    return;
  }
  if (p.x < 0 || p.y < 0 || p.x > WIDTH || p.y > HEIGHT) return;
  if (e.altKey && !replay) {
    dispatch({ act: 'ping', ...point(p) });
    return;
  }
  if (ui.build || ui.power) {
    place(p, e.shiftKey);
    return;
  }
  const obj = view.pick(game, p, e.pointerType === 'touch'),
    own = obj?.team === seat;
  const units = selected().filter(a => a.team === seat && !a.scripted);
  const classic = settings.classic && e.pointerType !== 'touch';
  if (ui.action || button === 2) {
    issue(p, obj, e.shiftKey);
    return;
  }
  if (game.skirmish && obj?.stock && (classic || !units.length) && game.vision[seat].lit[fogIndex(obj)]) {
    toast(currency(Math.ceil(obj.stock)) + ' credits left' + (obj.rich ? ' · +50% per trip' : ''));
    return;
  }
  const transfer = own && units.some(u => canCarry(u, obj) || canTransit(u, obj)) && !e.shiftKey;
  const repair = own && obj.building && obj.hp < obj.max && units.length === 1 && units[0].type === 'engineer';
  if ((own && ((!transfer && !repair) || classic)) || (obj?.type && (classic || !units.length || replay))) {
    if (lastPick?.id === obj.id && performance.now() - lastPick.time < 330 && !obj.building && own) {
      select(
        game.list(seat, obj.type).filter(v => view.onScreen(v) && !v.inside),
        e.shiftKey
      );
      lastPick = null;
    } else {
      const append = e.shiftKey && own && units.length > 0 && !obj.building && !units.some(u => u.building);
      select([obj], append, append);
      lastPick = { id: obj.id, time: performance.now() };
    }
  } else if (replay || classic) select([]);
  else if (units.some(u => !u.building) || (units[0] && troops.some(t => canProduce(game, units[0], t))))
    issue(p, obj, e.shiftKey);
  else select([]);
}
function position(e, canvas = field) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function updatePointer(p) {
  mouse = p;
  const cursor = view.world(p.x, p.y),
    v = ui.build || ui.power ? null : view.pick(game, cursor);
  ui.pointer = cursor;
  ui.hover = v?.id || 0;
  const cross = ui.build || ui.power || ui.action || (v && game.hostile(seat, v.team));
  field.style.cursor = cross ? 'crosshair' : v ? 'pointer' : 'default';
}
function resetInput() {
  drag = pinch = mapDrag = mouse = ui.box = ui.pointer = ui.hover = null;
  spaceDragged = false;
  lastPick = lastGroup = null;
  touchPoints.clear();
  keys.clear();
  cancelMode();
}
function pinchData() {
  const [a, b] = touchPoints.values();
  return { d: Math.max(1, dist(a, b)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
field.oncontextmenu = e => e.preventDefault();
field.onpointerdown = e => {
  if (!playing() || e.button > 2) return;
  e.preventDefault();
  field.setPointerCapture(e.pointerId);
  const p = position(e),
    touch = e.pointerType === 'touch';
  if (touch) {
    touchPoints.set(e.pointerId, p);
    if (touchPoints.size > 1) {
      pinch = pinchData();
      drag = null;
      ui.box = ui.wall = ui.previewOrder = null;
      return;
    }
  }
  updatePointer(p);
  if (ui.build === 'wall' && !ui.relocate) ui.wall = point(ui.pointer);
  drag = {
    start: p,
    x: view.x,
    y: view.y,
    button: e.button,
    id: e.pointerId,
    moved: false,
    touch,
    when: performance.now(),
    pan: e.button !== 0 || keys.has(' ') || (touch && !ui.build && !ui.action && !ui.power),
  };
};
field.onpointermove = e => {
  if (!view || !playing()) return;
  const p = position(e);
  if (touchPoints.has(e.pointerId)) touchPoints.set(e.pointerId, p);
  if (touchPoints.size > 1) {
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
  if (!drag.moved && Math.hypot(w, h) > (drag.touch ? 9 : 5)) {
    if (drag.touch && performance.now() - drag.when > 325) drag.pan = false;
    drag.moved = true;
  }
  if (!drag.moved) return;
  if (drag.pan) {
    if (keys.has(' ')) spaceDragged = true;
    view.center(drag.x - w / view.scale, drag.y - h / view.scale);
    field.style.cursor = 'grabbing';
  } else if (['move', 'attackMove'].includes(ui.action)) {
    updatePointer(p);
    const start = view.world(drag.start.x, drag.start.y);
    const bearing = Math.atan2(h, w);
    const units = selected().filter(u => u.team === seat && !u.building && !u.scripted);
    ui.previewOrder = { start, bearing, units, positions: formationPlan(units, start, bearing, e.shiftKey) };
  } else if (ui.build || ui.action || ui.power) updatePointer(p);
  else ui.box = { ...drag.start, w, h };
};
field.onpointerup = e => {
  touchPoints.delete(e.pointerId);
  if (!drag || drag.id !== e.pointerId) return;
  const p = position(e),
    d = drag;
  drag = null;
  if (d.moved && ui.previewOrder) {
    const { start, bearing } = ui.previewOrder;
    issue(start, null, e.shiftKey, bearing);
    ui.previewOrder = null;
  } else if (d.moved && ui.box) {
    const a = view.world(d.start.x, d.start.y),
      b = view.world(p.x, p.y);
    const group = game.list(seat).filter(u => {
      const r = view.bounds(u);
      return (
        !u.building &&
        !u.inside &&
        !u.scripted &&
        u.x >= Math.min(a.x, b.x) - r.w * 0.24 &&
        u.x <= Math.max(a.x, b.x) + r.w * 0.24 &&
        r.y + r.h * 0.8 >= Math.min(a.y, b.y) &&
        r.y + r.h * 0.2 <= Math.max(a.y, b.y)
      );
    });
    select(group, e.shiftKey);
  } else if (!d.moved || !d.pan) fieldClick(view.world(p.x, p.y), e, d.button);
  ui.box = ui.wall = null;
  if (d.touch) ui.hover = ui.pointer = mouse = null;
  else updatePointer(p);
};
field.onpointercancel = resetInput;
field.onpointerleave = () => {
  ui.hover = ui.pointer = mouse = null;
};
field.onwheel = e => {
  e.preventDefault();
  if (!playing() || !view) return;
  const p = position(e);
  view.zoom(Math.exp(-clamp(e.deltaY, -200, 200) * 0.00172), p.x, p.y);
  updatePointer(p);
};
const minimap = $('mini');
function miniPoint(e) {
  const r = minimap.getBoundingClientRect();
  return {
    x: clamp((e.clientX - r.left) / r.width, 0, 1) * WIDTH,
    y: clamp((e.clientY - r.top) / r.height, 0, 1) * HEIGHT,
  };
}
function miniTarget(p, touch) {
  // Radar dots are at ground coordinates, even for flying units. Their hit
  // area depends on the minimap scale, not the battlefield camera zoom.
  const radius = clamp(((touch ? 6 : 3.5) * WIDTH) / minimap.clientWidth, 20, 72);
  const unit = closest(
    p,
    game.actors,
    u =>
      view.sees(game, u) &&
      u.type !== 'bridge' &&
      (u.team >= 0 || types[u.type].strategic) &&
      near(p, u, Math.max(radius, u.radius))
  );
  return (
    unit ||
    game.ore.find(o => o.stock && near(o, p, Math.max(radius, 32))) ||
    game.actors.find(u => u.type === 'bridge' && Math.abs(u.x - p.x) < 146 && Math.abs(u.y - p.y) < 42)
  );
}
minimap.onpointerdown = e => {
  if (!playing() || e.button > 2) return;
  e.preventDefault();
  const p = miniPoint(e);
  if (e.button === 2 && (ui.build || ui.power || ui.action || confirmSell)) {
    cancelMode();
    return;
  }
  if (e.altKey && !replay) {
    dispatch({ act: 'ping', ...p });
    return;
  }
  if (e.button !== 1) {
    if (ui.power || ui.build) {
      place(p, e.shiftKey);
      return;
    }
    if (e.button === 2 || ui.action) {
      issue(p, miniTarget(p, e.pointerType === 'touch'), e.shiftKey);
      return;
    }
  }
  mapDrag = e.pointerId;
  minimap.setPointerCapture(e.pointerId);
  if (view.scale <= view.fit + 0.001) focusAt(p);
  else view.center(p.x, p.y);
};
minimap.onpointermove = e => {
  if (!playing() || mapDrag !== e.pointerId) return;
  const p = miniPoint(e);
  view.center(p.x, p.y);
};
minimap.onlostpointercapture = e => {
  if (mapDrag === e.pointerId) mapDrag = null;
};
minimap.oncontextmenu = e => e.preventDefault();
function panCamera(dt) {
  if (drag?.pan || mapDrag != null || (pinch && touchPoints.size > 1)) return;
  const edge = !!(settings.edge && mouse && !drag);
  const x =
    Number(keys.has('d') || keys.has('arrowright') || (edge && mouse.x > view.w - 9)) -
    Number(keys.has('a') || keys.has('arrowleft') || (edge && mouse.x < 9));
  const y =
    Number(keys.has('s') || keys.has('arrowdown') || (edge && mouse.y > view.h - 9)) -
    Number(keys.has('w') || keys.has('arrowup') || (edge && mouse.y < 9));
  if (x || y) {
    const distance = (dt * settings.camera * 12) / (Math.max(0.65, view.scale) * Math.hypot(x, y));
    view.center(view.x + x * distance, view.y + y * distance);
    if (mouse) updatePointer(mouse);
  }
}

function pause() {
  if (playing() && !game.result) {
    document.body.classList.remove('film');
    renderScreen('pause');
  }
}
function nextIdle(kind) {
  const production = kind === 'production';
  const list = game.list(seat).filter(u => {
    if (!active(u) || u.scripted) return false;
    if (production)
      return (
        u.building &&
        !u.paused &&
        !u.queue.length &&
        u.disabled <= game.time &&
        troops.some(k => canProduce(game, u, k))
      );
    return kind ? u.type === kind : !u.order && !u.target && isFighter(u);
  });
  if (!list.length) {
    notify(production ? 'No idle production buildings' : kind ? 'No harvesters' : 'No idle combat units');
    return;
  }
  const current = ui.selected.size === 1 ? selected()[0]?.id : 0;
  select([list.find(u => u.id > current) || list[0]]);
  focusSelection();
}
function setSpeed() {
  if (net.active) return;
  speed = { 1: 1.5, 1.5: 2, 2: replay ? 4 : 0.5, 4: 0.5, 0.5: 1 }[speed];
  hudAt = 0;
  audio.play('select');
}
$('zoomin').onclick = () => view.zoom(1.22);
$('zoomout').onclick = () => view.zoom(1 / 1.22);
$('home').onclick = () => view.home();
$('overview').onclick = () => view.overview();
$('army').onclick = $('touchArmy').onclick = () => action('army');
$('sound').onclick = () => audio.mute();
$('speed').onclick = setSpeed;
$('pause').onclick = $('emblem').onclick = pause;
$('help').onclick = () => menuAction('manual');
$('portrait').onclick = focusSelection;
$('mode').querySelector('button').onclick = cancelMode;
$('closeTray').onclick = () => aside.classList.remove('open');
$('chat-input').addEventListener('focus', () => keys.clear());
$('convoy').onclick = () => dispatch({ act: 'convoy' });
$('objective').onclick = () => {
  if (game.story.kind === 'dawn' && !replay) return focusDawn();
  const p = objective(game, seat).target;
  if (p) {
    focusAt(p);
    view.effect({ kind: 'ping', ...point(p) });
  }
};
$('intel').onclick = () => {
  pauseForInfo = false;
  renderScreen('intel');
};
window.addEventListener('keydown', e => {
  if (playing() && planner.active && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (!e.repeat) planner.undo();
    return;
  }
  if (e.metaKey || e.altKey || e.target.id === 'chat-input') return;
  if (!playing()) {
    if (!e.repeat) menuKey(e);
    return;
  }
  const key = e.key.toLowerCase();
  // Shift turns the top number row into punctuation on many layouts.
  const group = /^(Digit|Numpad)[1-9]$/.test(e.code) ? e.code.slice(-1) : /^[1-9]$/.test(key) ? key : null;
  if (!$('group-picker').hidden && !group && !['shift', 'control'].includes(key)) {
    showGroupPicker(false);
    if (key === 'escape') return;
  }
  if (e.ctrlKey && !group) return;
  if (group || /^f[1-4]$/.test(key)) {
    e.preventDefault();
    if (!e.repeat) {
      if (group) controlGroup(group, e.ctrlKey || !$('group-picker').hidden, e.shiftKey);
      else cameraMark(key.toUpperCase(), e.shiftKey);
    }
    return;
  }
  if (['w', 'a', 's', 'd'].includes(key)) {
    e.preventDefault();
    if (e.repeat) return;
    if (!e.shiftKey) keys.add(key);
    else if (key === 'w') selectMatching();
    else if (!replay) action({ a: 'attackMove', s: 'stop', d: 'guard' }[key]);
    return;
  }
  if ([' ', 'tab', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'f5', 'f8', 'f9', 'enter'].includes(key))
    e.preventDefault();
  if (e.repeat) return;
  keys.add(key);
  if (key === 'escape') {
    if (!$('war-panel').hidden) return council.close();
    if (document.body.classList.contains('film')) {
      document.body.classList.remove('film');
      view.resize();
    } else if (ui.action || ui.build || ui.power || confirmSell) cancelMode();
    else if (aside.classList.contains('open')) aside.classList.remove('open');
    else if (ui.selected.size) select([]);
    else pause();
  } else if (key === 'p') pause();
  else if (key === 'k' || key === 'pause' || (key === 'enter' && planner.active)) planner.toggle();
  else if (key === '?' || key === '/') menuAction('manual');
  else if (key === 'tab') view.overview();
  else if (key === 'h') view.home();
  else if (key === '0') focusCommander();
  else if (e.shiftKey && skillKeys.includes(key.toUpperCase())) armSkill(skillKeys.indexOf(key.toUpperCase()));
  else if (key === 'f') action(e.shiftKey ? 'council' : 'army');
  else if (key === 'i') nextIdle();
  else if (key === 'j') nextIdle('harvester');
  else if (key === 'o') nextIdle('production');
  else if (key === 'b') tab(e.shiftKey ? ['works', 'base', 'market'][game.teams[seat].side] : 'base');
  else if (key === 't') tab('infantry');
  else if (key === 'y') tab('tech');
  else if (key === '+' || key === '=') view.zoom(1.23);
  else if (key === '-') view.zoom(1 / 1.23);
  else if (key === 'f5') saveSlot('quick');
  else if (key === 'f9' && !net.active && !replay) {
    if (recall('slot-quick-meta', null)) menuAction('load-quick');
    else failure('No quick save yet');
  } else if (key === 'f8') {
    document.body.classList.toggle('film');
    view.resize();
  } else if (key === 'enter' && net.active) showChat();
  else if (key === 'l' && lastEvent) focusAt(lastEvent);
  else if (!replay) {
    const power = Object.keys(powers).find(k => hotkeys[k].toLowerCase() === key);
    if (power) {
      armPower(power);
      return;
    }
    const orders = {
      m: selected()[0]?.building ? 'relocate' : 'move',
      g: 'hold',
      e: 'seek',
      r: selected()[0]?.building ? 'rally' : 'patrol',
      v: 'deploy',
      u: 'unload',
      q: 'formation',
    };
    if (orders[key]) action(orders[key]);
  }
});
window.addEventListener('keyup', e => {
  const key = e.key.toLowerCase();
  if (playing() && key === ' ' && keys.has(' ') && !spaceDragged) focusSelection();
  if (key === ' ') spaceDragged = false;
  keys.delete(key);
});
window.addEventListener('blur', resetInput);
window.addEventListener('resize', () => {
  hideTip();
  if (game && view) view.resize();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !net.active) {
    if (playing()) pause();
    audio.stopVoice();
    audio.ctx?.suspend().catch(() => {});
  } else if (!document.hidden && settings.sound && audio.ctx) audio.ctx.resume().catch(() => {});
});

// All planned commands belong to the same simulation tick. One snapshot plus
// the existing order log supports undo without cloning the entire battle per click.
const planner = {
  active: false,
  toggle() {
    if (!playing() || net.active || replay || game.result || game.teams[seat].out) return;
    if (this.active) {
      this.close();
      lastFrame = performance.now();
      audio.play('launch');
    } else {
      this.active = true;
      this.start = groupLog.length;
      this.before = JSON.stringify(game.exportState());
      this.refresh();
      if (compact()) toast('Tactical pause · Issue orders, then tap play');
      audio.play('select');
    }
    hideTip();
  },
  refresh() {
    ui.planned = new Set();
    for (let i = this.start; i < groupLog.length; i++) {
      const cmd = groupLog[i][1];
      if (cmd.ids) for (const id of cmd.ids) ui.planned.add(id);
    }
    $('game').classList.add('planning');
    $('planner').hidden = false;
    $('plan-count').textContent = groupLog.length - this.start;
    $('plan-clear').disabled = $('plan-undo').disabled = groupLog.length === this.start;
    hudAt = 0;
  },
  close() {
    this.active = false;
    this.before = null;
    ui.planned = null;
    $('game').classList.remove('planning');
    $('planner').hidden = true;
    hudAt = 0;
  },
  undo(all = false) {
    if (!this.active || groupLog.length <= this.start) return;
    groupLog.length = all ? this.start : groupLog.length - 1;
    game.importState(JSON.parse(this.before));
    game.emit = () => {};
    try {
      for (let i = this.start; i < groupLog.length; i++) game.command(seat, groupLog[i][1]);
    } finally {
      game.emit = onGameEvent;
    }
    view.effects = [];
    view.fogAt = -1;
    view.minimapTime = 0;
    ui.selected = new Set(selected().map(u => u.id));
    $('messages').replaceChildren();
    audio.stopVoice();
    audio.play('back');
    resetInput();
    this.refresh();
    updateHud(true);
  },
};
$('tactics').onclick = $('plan-commit').onclick = () => planner.toggle();
$('plan-undo').onclick = () => planner.undo();
$('plan-clear').onclick = () => planner.undo(true);
