'use strict';

const saveSlots = ['auto', 'quick', 1, 2, 3];
let game = null,
  view = null,
  seat = 0,
  replay = null,
  groupLog = [],
  speed = 1,
  lastSave = 0,
  waitingEnd = false,
  pauseForInfo = false;
let accumulator = 0,
  lastFrame = 0,
  hudAt = 0,
  radioUntil = 0,
  lastEvent = null;
const ui = {
  selected: new Set(),
  groups: new Map(),
  hover: null,
  pointer: null,
  box: null,
  tab: 'base',
  action: null,
  build: null,
  relocate: null,
  power: null,
};
const wonBattle = () => !game.teams[seat].withdrew && game.result.alliance === game.teams[seat].alliance;
const playing = () => !!game && !intro && shell.hidden;
const selected = () => [...ui.selected].map(id => game.get(id)).filter(u => u && u.hp > 0 && !u.inside);
const compact = () => matchMedia('(max-width:800px),(max-height:540px)').matches;
const titleFor = g => {
  if (g.options.training) return 'Training';
  if (g.options.province) return g.options.province.title;
  if (g.mission) return g.mission.name;
  const mode = g.story.kind === 'raid' ? raidName(g.arena) : rulesets[g.options.mode][0];
  const group = g.story.kind === 'survival' && g.story.cleared != null ? (g.story.coop ? ' · Co-op' : ' · Solo') : '';
  return g.arena.name + ' · ' + mode + group;
};

const retiredMission = meta => meta?.name === 'A Borrowed Grid';
const activeSave = meta =>
  !meta?.province || (meta.province === provinces.state?.id && meta.seed === provinces.state.pending?.seed);
// Replays run with their original rules, including ten-wave Last Stand.
const currentReplay = item =>
  [5, 6, 7, 8, 9, 10, 11, 12, gameOptions.rulesVersion].includes(item?.options?.rulesVersion);
function latestSave() {
  const slot = recall('resume', null);
  const meta = slot && recall('slot-' + slot + '-meta', null);
  return meta && !retiredMission(meta) && activeSave(meta) ? slot : null;
}
function saveSlot(slot, quiet = false) {
  if (!game || game.result || net.active || replay || (game.options.training && slot === 'auto')) return false;
  const camera = { x: view.x, y: view.y, scale: view.scale / view.normal };
  const data = {
    version: 3,
    state: game.exportState(),
    log: groupLog,
    camera,
    groups: [...ui.groups],
    selection: [...ui.selected],
    speed,
  };
  const meta = {
    name: titleFor(game),
    map: game.map,
    seed: game.options.seed,
    province: game.options.province?.id,
    at: Date.now(),
    when: new Date().toLocaleString(),
    ...(standScore() || { time: game.time }),
  };
  if (!remember('slot-' + slot, data) || !remember('slot-' + slot + '-meta', meta)) {
    if (!quiet) toast('Storage full or disabled. This save was not written.');
    return false;
  }
  remember('resume', slot);
  lastSave = game.time;
  if (!quiet) {
    toast('Battle saved');
    audio.speak('saved');
  }
  return true;
}
function loadSlot(slot) {
  const saved = recall('slot-' + slot, null);
  if (!saved?.state?.options || saved.version !== 3) {
    toast('This save is unavailable.');
    return;
  }
  const { options, actors, story } = saved.state;
  if (options.province && !provinces.current(options)) return toast('This campaign battle has already been resolved.');
  if (options.mission === 0 && story.kind !== missions[0].kind) return toast('This operation requires version 0.4.');
  if (options.rulesVersion === 4) for (const u of actors) if (u.type === 'plant' && !u.side) u.type = 'sunwell';
  beginGame(options, saved);
}
function storeDebrief() {
  if (game.options.training) {
    awardHonors();
    remember('profile', profile);
    if (recall('slot-' + latestSave() + '-meta', null)?.seed === game.options.seed) remember('resume', null);
    return;
  }
  if (game.options.province) {
    game.provinceReport = provinces.settle(game);
    if (!game.provinceReport) {
      game.provinceReport =
        game.provinceError || 'The campaign has already advanced. This battle was not counted again.';
      return;
    }
  }
  const t = game.teams[seat],
    win = wonBattle();
  const score = standScore();
  const meta = {
    name: titleFor(game),
    map: game.map,
    when: new Date().toLocaleString(),
    win,
    ...(score || { time: game.time }),
  };
  if (score) recordStand(score);
  profile.matches++;
  profile.victories += Number(win);
  profile.kills += t.kills;
  profile.lost += t.lost;
  profile.mined += t.mined;
  profile.seconds += game.time;
  profile.history.unshift(meta);
  profile.history.length = Math.min(20, profile.history.length);
  const mission = game.options.mission;
  if (win && game.mission) {
    const prev = profile.completed[mission];
    const levels = Object.keys(modes),
      best = Math.max(levels.indexOf(game.options.difficulty), levels.indexOf(prev?.difficulty));
    profile.completed[mission] = {
      kind: game.mission.kind,
      time: Math.min(game.time, prev?.time ?? Infinity),
      difficulty: levels[best],
      bonus: prev?.bonus || game.result.bonus,
    };
    if (mission + 1 < missions.length) {
      selectedMission = mission + 1;
      remember('mission', selectedMission);
    }
  }
  if (win || score) awardHonors();
  remember('profile', profile);
  if (!net.active && recall('slot-' + latestSave() + '-meta', null)?.seed === game.options.seed)
    remember('resume', null);
  // Orders from a battle resumed under changed rules cannot reproduce its opening.
  if (!currentReplay(game)) return;
  const item = {
    ...meta,
    time: game.time,
    seat,
    options: game.options,
    log: groupLog,
    frames: game.frame,
    alliance: game.result.alliance,
  };
  const videos = recall('replays', []).filter(
    r => r.options.seed !== game.options.seed || r.seat !== seat || r.frames !== game.frame
  );
  game.recording = item;
  for (let count = Math.min(3, videos.length); count >= 0 && !game.recorded; count--)
    game.recorded = remember('replays', [item, ...videos.slice(0, count)]);
  if (!game.recorded) toast('Storage full. Replay unavailable.');
}
function replayEntries() {
  const list = recall('replays', []);
  if (!list.length) return '<p>Complete a battle to watch it here. The last four are kept on this device.</p>';
  return (
    '<div class="slots">' +
    list
      .map(
        (v, i) =>
          '<article class="slot">' +
          figure(v.map, 240, 145) +
          '<section><small>' +
          recordLabel(v) +
          '</small><b>' +
          escapeText(v.name) +
          '</b><p>' +
          escapeText(v.when) +
          ' · ' +
          timing(v.time) +
          '</p></section>' +
          (currentReplay(v) ? go('watch-' + i, 'Watch', 'play', 'outline') : '<small>v0.4 only</small>') +
          '</article>'
      )
      .join('') +
    '</div>'
  );
}
function watchReplay(id) {
  const data = id === 'last' ? game?.recording : recall('replays', [])[id];
  if (currentReplay(data)) {
    if (net.active) net.close();
    beginGame(data.options, null, { ...data, cursor: 0, paused: false, checkpoints: new Map() }, data.seat || 0);
  } else toast('Replay unavailable');
}
function seekReplay(frame) {
  if (!replay || waitingEnd) return;
  const dest = clamp(Math.round(frame), 0, replay.frames);
  const checkpoint = Math.max(0, ...[...replay.checkpoints.keys()].filter(i => i <= dest));
  if (dest < game.frame || checkpoint > game.frame) {
    const saved = replay.checkpoints.get(checkpoint);
    if (saved) game.importState(JSON.parse(saved.state));
    else game = new Match(replay.options, onGameEvent);
    replay.cursor = saved?.cursor || 0;
    view.game = game;
    view.fogAt = -1;
  }
  view.effects = [];
  view.scars = [];
  view.minimapTime = 0;
  audio.stopVoice();
  $('radio').hidden = true;
  $('messages').replaceChildren();
  replay.seek = dest;
  hudAt = 0;
}
function replayPerspective() {
  if (!replay) return;
  seat = (seat + 1) % game.teams.length;
  view.local = seat;
  view.fogAt = -1;
  view.minimapTime = 0;
  $('game').style.setProperty('--team', armyColor(game, seat, seat));
  ui.selected.clear();
  view.home();
  updateReplayBar();
  updateHud(true);
}
function endGame() {
  if (waitingEnd || !game?.result) return;
  waitingEnd = true;
  if (replay) seat = replay.seat || 0;
  updateObjectives();
  const won = wonBattle();
  if (!replay) storeDebrief();
  renderScreen('debrief');
  audio.stopVoice();
  audio.play(won ? 'victory' : 'defeat');
  audio.speak(
    game.options.training
      ? 'trainingClear'
      : game.story.kind === 'raid'
        ? won
          ? 'raidWin'
          : 'raidLoss'
        : won && game.mission
          ? 'end' + game.options.mission
          : won
            ? 'win'
            : 'defeat',
    5
  );
}
function mainMenu() {
  if (settings.autosave) saveSlot('auto', true);
  if (net.active || net.room) net.close();
  audio.stopVoice();
  if (game) resetInput();
  game = null;
  replay = null;
  seat = 0;
  $('game').hidden = true;
  document.title = 'Rift Kingdom';
  document.body.classList.remove('film');
  renderScreen('main');
}
function resumeGame() {
  if (!game || game.result) return;
  pauseForInfo = false;
  shell.hidden = true;
  screenPage = '';
  lastFrame = performance.now();
  view.resize();
}
function beginGame(options, saved = null, playback = null, networkSeat = 0) {
  const settingsForBattle = {
    ...options,
    rulesVersion: playback ? options.rulesVersion : gameOptions.rulesVersion,
    seed: options.seed ?? Math.floor(Math.random() * 2 ** 31) + 1,
  };
  // Keep the current battle intact if a save or custom deployment cannot load.
  try {
    game = new Match(settingsForBattle, onGameEvent, saved?.state);
  } catch (error) {
    console.warn('Battle unavailable', error);
    toast(
      saved
        ? 'This save could not be loaded. Try another slot.'
        : playback
          ? 'This replay could not be opened.'
          : options.layout
            ? 'No room to deploy. Move the bases or clear nearby obstacles.'
            : 'This battle could not start. Choose a different setup.'
    );
    return false;
  }
  seat = networkSeat;
  replay = playback;
  audio.stopVoice();
  audio.play('launch');
  groupLog = saved?.log || [];
  speed = saved?.speed || 1;
  accumulator = 0;
  lastFrame = 0;
  waitingEnd = false;
  lastSave = game.time;
  radioUntil = 0;
  lastEvent = null;
  document.title = titleFor(game) + ' · Rift Kingdom';
  document.body.classList.remove('film');
  $('game').hidden = false;
  $('game').style.setProperty('--team', armyColor(game, seat, seat));
  shell.hidden = true;
  screenPage = '';
  $('messages').replaceChildren();
  $('radio').hidden = true;
  $('chat-log').replaceChildren();
  $('chat-log').hidden = !net.active;
  $('chat').hidden = !net.active;
  $('chat-form').hidden = true;
  $('speed').disabled = net.active;
  $('tactics').disabled = net.active || !!replay;
  planner.close();
  $('replay-bar').hidden = !replay;
  if (playback) updateReplayBar();
  guideLesson.last?.classList.remove('guided');
  guideLesson.last = null;
  $('coach').hidden = !game.options.training;
  $('coach').dataset.step = '';
  $('convoy').hidden = game.story.kind !== 'convoy';
  $('convoy').disabled = !!replay;
  $('game').classList.toggle('escort', game.story.kind === 'convoy');
  $('game').classList.toggle('observing', !!replay);
  if (!view) view = new Battlefield(pictures);
  view.resize();
  view.setMap(game, seat);
  view.home();
  resetInput();
  ui.groups = new Map(saved?.groups || []);
  ui.sightings = new Set();
  ui.nextReport = 0;
  ui.hover = null;
  ui.pointer = null;
  if (saved?.camera) {
    view.scale = clamp(saved.camera.scale * view.normal, view.fit, view.normal * 2.65);
    view.center(saved.camera.x, saved.camera.y);
  }
  const leader = leaderOf(game, seat);
  ui.selected = new Set(saved?.selection || (leader ? [leader.id] : game.list(seat, 'vanguard').map(u => u.id)));
  $('map-name').textContent = options.province ? provinces.worlds[options.province.index].name : game.arena.name;
  expandObjectives(true);
  initFieldReport();
  initRaidHud();
  tab('base', false);
  renderGroups();
  updateHud(true);
  if (game.options.training) audio.speak('school' + game.story.lesson, 5);
  else if (game.story.kind === 'raid' && !saved && !playback) radio(game.story.water ? 'tideStart' : 'crownStart');
  else if (game.mission && !saved && !playback && settings.cinematics && settings.motion && !options.seed)
    openSequence();
  else if (!saved && game.mission) radio('start' + game.options.mission);
  else if (!saved) audio.speak('ready');
  return true;
}
function dispatch(cmd) {
  if (!game || game.result || replay || game.teams[seat].out) return false;
  if (net.active) {
    net.sendCommand(cmd);
    return true;
  }
  const spent = game.teams[seat].spent;
  const error = game.command(seat, cmd);
  // A batch of five units or a wall can fill the queue or budget partway through.
  if (!error || game.teams[seat].spent !== spent) {
    groupLog.push([game.frame, cmd]);
    if (planner.active) planner.refresh();
  }
  if (error) {
    failure(error);
    return false;
  }
  hudAt = 0;
  return true;
}
function simulationStep() {
  if (replay) {
    while (replay.cursor < replay.log.length && replay.log[replay.cursor][0] <= game.frame) {
      const [, command, id = 0] = replay.log[replay.cursor++];
      if (command.act === 'takeover') game.teams[id].human = false;
      else game.command(id, command);
    }
  }
  if (net.active) net.advance();
  else game.tick();
  if (replay) {
    if (game.frame % 600 === 0 && !replay.checkpoints.has(game.frame)) {
      replay.checkpoints.set(game.frame, { cursor: replay.cursor, state: JSON.stringify(game.exportState()) });
      if (replay.checkpoints.size > 24) replay.checkpoints.delete(replay.checkpoints.keys().next().value);
    }
    if (game.frame >= replay.frames || game.result) {
      if (game.frame !== replay.frames || game.result?.alliance !== replay.alliance) {
        game.result = { alliance: -1, reason: 'This recording diverged from the original match.', time: game.time };
        replay.incomplete = true;
      }
    }
  }
}
function frame(now) {
  const dt = Math.min(0.2, Math.max(0, (now - (lastFrame || now)) / 1000));
  lastFrame = now;
  audio.update(game ? game.teams[seat].side + 1 : 0);
  if (intro) filmFrame(dt);
  else if (playing() || (net.active && game)) {
    if (replay?.seek != null) {
      // Budget the fast-forward loop so long seeks still leave time for input.
      const stop = performance.now() + 12;
      while (game.frame < replay.seek && !game.result && performance.now() < stop) simulationStep();
      if (game.frame >= replay.seek || game.result) replay.seek = null;
    } else if (!replay?.paused && !planner.active) {
      accumulator += dt * speed;
      while (accumulator >= STEP && !game.result) {
        if (accumulator < STEP * 2 && (!net.active || net.owner || game.frame < net.until)) view.sample(game);
        simulationStep();
        accumulator -= STEP;
      }
    }
    if (game.result) endGame();
    if (playing()) {
      const alpha =
        planner.active || replay?.paused || replay?.seek != null || !speed ? 1 : clamp(accumulator / STEP, 0, 1);
      panCamera(dt);
      view.render(game, ui, dt, alpha);
      if (now >= hudAt) {
        updateHud();
        hudAt = now + 125;
      }
      if (!net.active && !replay && settings.autosave && game.time - lastSave >= 60) {
        lastSave = game.time;
        saveSlot('auto', true);
      }
    }
  } else if (!game) drawSky(now / 1000);
  requestAnimationFrame(frame);
}

async function boot() {
  try {
    await loadArt();
    applySettings();
    audio.mix();
    renderScreen('main');
    openInvite();
    $('boot').hidden = true;
    requestAnimationFrame(frame);
  } catch (err) {
    console.error(err);
    $('boot').querySelector('small').textContent = 'Loading failed · ' + err.message;
  }
}
window.addEventListener('DOMContentLoaded', boot);
