'use strict';

const gameVersion = '0.14.0';
const shell = $('shell'),
  screenEl = $('screen');
const escapeText = str =>
  String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad = n => String(n).padStart(2, '0');
const currency = n => Math.floor(n).toLocaleString('en-US');
const figure = (name, w = 240, h = w) =>
  '<canvas data-picture="' + name + '" width="' + w + '" height="' + h + '"></canvas>';
const unitPicture = (type, side, w = 154, h = 118, owner) =>
  `<canvas data-sprite="${type} ${side}${owner == null ? '' : ' ' + owner}" width="${w}" height="${h}"></canvas>`;
const go = (action, label, symbol = '', cls = '', disabled = false) =>
  '<button class="' +
  cls +
  '" data-go="' +
  action +
  '"' +
  (disabled ? ' disabled' : '') +
  '>' +
  (symbol ? icon(symbol) : '') +
  label +
  '</button>';
const tool = (key, title, symbol) =>
  '<button data-go="' + key + '" aria-label="' + title + '" title="' + title + '">' + icon(symbol) + '</button>';
const seals = [
  'M30 3 35 10 30 16 25 10zM3 22Q20 23 30 15 40 23 57 22l-6 6H9zM12 31h6v10l12-12 12 12V31h6v18l-8-1-10-10-10 10-8 1zM5 53q12-5 23-1t27-1q-6 9-24 6T5 55z',
  'M5 5h50v50H5zm5 5v40h40V10zm4 3h32v5H33v6h11v21H34V30h-8v15H16V24h11v-6H14zm7 16v11h2V29zm16 0v11h2V29z',
  'M30 2l6 8-6 8-6-8zM19 12v22L4 30l7-6-6-6zm22 0 14 6-6 6 7 6-15 4zM23 16l7 7 7-7v21l-7 4-7-4zM2 34l18 6 10 7 10-7 18-6-12 16-16 8-16-8z',
];
const teamMark = side =>
  `<svg class="sigil" viewBox="0 0 60 60" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="${seals[side]}"/></svg>`;
const factionPicker = (key, side) =>
  segments(
    key,
    factions.map((f, i) => teamMark(i) + (key === 'side' ? f.name : f.short)),
    side,
    'faction-switch command-side'
  );
const regularButton = (id, label, symbol = 'next') => go(id, label + icon(symbol), '', 'cta');
const speakerChip = i =>
  '<div class="speaker">' +
  figure('cast ' + i, 110) +
  '<span><small>' +
  cast[i][1] +
  '</small><b>' +
  cast[i][0] +
  '</b></span></div>';
const wordmark = `<svg class="wordmark" role="img" aria-label="Rift Kingdom" viewBox="0 0 540 154">
  <defs><linearGradient id="gilt" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#fff7dd"/><stop offset=".45" stop-color="#f6dfac"/><stop offset=".83" stop-color="#dab87c"/><stop offset="1" stop-color="#b38548"/>
  </linearGradient></defs>
  <g fill="url(#gilt)" text-anchor="middle" font-family="Cinzel,Georgia,serif" font-weight="600">
    <text x="279" y="52" font-size="61" letter-spacing="18">RIFT</text>
    <text x="270" y="139" font-size="93" textLength="528" lengthAdjust="spacingAndGlyphs">KINGDOM</text>
  </g>
  <path d="M7 35h129l9-4m388 4H404l-9-4" stroke="#e7c58b"/>
  <path d="m134 35 9-4 9 4-9 4zm272 0-9-4-9 4 9 4z" fill="#8ce1c7"/>
</svg>`;
const progressDefaults = {
  completed: {},
  honors: {},
  leaders: {},
  lastStand: {},
  matches: 0,
  victories: 0,
  lost: 0,
  kills: 0,
  mined: 0,
  seconds: 0,
  history: [],
};
const profile = { ...progressDefaults, ...recall('profile', {}) };
// Keep the old unlock without applying its bonus or clear time to The Dying Sun.
if (profile.completed[0] && !profile.completed[0].kind) {
  profile.borrowedGrid = profile.completed[0];
  delete profile.completed[0];
}
let screenPage = '',
  selectedMission = recall('mission', 0),
  manualTab = 'controls',
  bookSide = 0,
  bookEntry = 'vanguard',
  archiveTab = 'saves';
const battleSetup = {
  ...gameOptions,
  credits: 2000,
  ...recall('skirmish', {}),
  rulesVersion: gameOptions.rulesVersion,
};
const modeCredits = { competitive: 2000, cooperative: gameOptions.credits };
let missionDifficulty = recall('difficulty', 'standard'),
  dialogPrevious = '',
  lastScroll = 0;
function toast(text) {
  $('toast').textContent = text;
  $('toast').hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => ($('toast').hidden = true), 3100);
}
function homeMenu() {
  const save = latestSave();
  const items = [
    ...(save ? [['continue', 'Continue']] : []),
    ['provinces', 'The Nine Provinces'],
    ['campaign', 'Story campaign'],
    ['skirmish', 'Skirmish'],
    ['multiplayer', 'Multiplayer'],
    ['training', 'Training'],
    ['archive', 'War room'],
    ['manual', 'Field manual'],
    ['settings', 'Settings'],
  ];
  return `<div class="landing">
    <div class="mast">${wordmark}<div><em></em><span>THE JADE MANDATE</span><em></em></div></div>
    <nav id="primary-menu" aria-label="Main menu">${items
      .map(([id, title], i) =>
        go(id, '<span>' + title + '</span><i>' + glyph('chevron') + '</i>', '', i === 0 ? 'focused' : '')
      )
      .join('')}</nav>
    <footer><div class="build-stamp"><img src="assets/mark.svg" alt="">RIFT KINGDOM <span>/</span> V${gameVersion}</div>
      <div class="utilities">${tool('sound', 'Toggle sound', settings.sound ? 'sound' : 'mute')}${tool('fullscreen', 'Fullscreen', document.fullscreenElement ? 'window' : 'fullscreen')}</div>
    </footer></div>`;
}
function heading(title, sub = '', back = 'back') {
  return `<div class="heading">${go(back, icon('back') + '<span>Back</span>', '', 'back-button')}<span></span><h2>${title}</h2><small>${sub}</small>
    <div class="utilities">${tool('sound', 'Toggle sound', settings.sound ? 'sound' : 'mute')}${tool('fullscreen', 'Fullscreen', document.fullscreenElement ? 'window' : 'fullscreen')}</div></div>`;
}
function segments(key, options, value, cls = '') {
  return (
    '<div class="segments ' +
    cls +
    '">' +
    Object.entries(options)
      .map(
        ([k, label]) =>
          '<button data-choose="' +
          key +
          '" data-value="' +
          k +
          '" aria-pressed="' +
          (String(value) === k) +
          '">' +
          label +
          '</button>'
      )
      .join('') +
    '</div>'
  );
}
const diffOptions = Object.fromEntries(Object.entries(modes).map(([k, v]) => [k, v.label]));
function toggle(id, label, value, disabled = false) {
  return (
    '<button class="toggle" data-toggle="' +
    id +
    '" role="switch" aria-checked="' +
    value +
    '"' +
    (disabled ? ' disabled' : '') +
    '><span>' +
    label +
    '</span><i></i></button>'
  );
}
function missionUnlocked(i) {
  return i % 4 === 0 || !!profile.completed[i - 1] || !!profile.completed[i] || (i === 1 && !!profile.borrowedGrid);
}
function campaignScreen() {
  const i = selectedMission,
    m = missions[i],
    side = i < 4 ? 0 : 1,
    arc = campaigns[side];
  const list = missions
    .map((v, n) => {
      if (Math.floor(n / 4) !== side) return '';
      const clear = profile.completed[n];
      return go(
        'mission-' + n,
        '<span>' +
          pad(n + 1) +
          '</span><div><b>' +
          v.name +
          '</b><small>' +
          maps[v.map].name +
          '</small></div>' +
          icon(!missionUnlocked(n) ? 'lock' : clear?.bonus ? 'star' : clear ? 'check' : 'chevron'),
        '',
        n === i ? 'current' : '',
        !missionUnlocked(n)
      );
    })
    .join('');
  return `${heading('The Jade Mandate', 'Operation ' + pad(i + 1) + ' / ' + pad(missions.length))}
  <div class="operation shell-content" style="--team:${factions[side].color}">
    <section class="campaign-list">
      ${segments('campaign', { 0: teamMark(0) + 'Act I', 1: teamMark(1) + 'Act II' }, side, 'faction-switch')}
      <div class="arc"><small>${side ? 'Meridian defectors' : factions[0].name}</small><h3>${arc[0]}</h3><p>${arc[1]}</p></div>
      <div class="mission-cards">${list}</div>
      <div class="difficulty"><small>Difficulty</small>${segments('difficulty', diffOptions, missionDifficulty)}</div>
    </section>
    <section class="brief">
      <div class="mission-art">${figure('mission ' + i, 1120, 630)}
        <div class="film-label"><span></span>${maps[m.map].name} &nbsp; / &nbsp; OP ${pad(i + 1)}</div>
        <h3>${m.name}</h3>
      </div>
      <div class="story-text"><div>${speakerChip(m.voice)}${tool('replay-brief', 'Replay briefing', 'sound')}</div><p>“${m.intro}”</p></div>
      <div class="mission-task">
        <div><p>${icon('objective')}${m.task}</p><p>${icon('star')}${m.bonus}</p></div>
        ${regularButton('launch-mission', 'Deploy')}
      </div>
    </section>
  </div>`;
}
function mapTile(key, m, active) {
  return `<button data-choose="map" data-value="${key}" class="map-tile" aria-pressed="${active}">
    ${figure(key, 365, 243)}<span>${m.name}</span>${m.tunnel ? '<small>Tunnel</small>' : ''}<i>${glyph('check')}</i></button>`;
}
const skillNames = (index, count = 3) =>
  legends[index]
    .slice(0, count)
    .map(skill => skill.name)
    .join(' · ');
function commanderPicker(side, slot, choice = 'commander', paint) {
  const index = side * 3 + slot,
    kit = fieldKits[index],
    [type, perk] = commanders[index],
    unit = types[type];
  const options = Object.fromEntries(
    [0, 1, 2].map(i => {
      const n = side * 3 + i;
      return [i, figure('cast ' + n, 132) + '<span>' + cast[n][0] + '</span>'];
    })
  );
  return `<div class="commanders" style="--team:${factions[side].color}">
    ${segments(choice, options, slot, 'command-picks')}
    <div class="commander-details">
      <canvas data-picture="commander ${index}" ${paint == null ? '' : 'data-paint="' + paint + '"'} width="240" height="222"></canvas>
      <div>
        <p class="loadout"><b>${kit.role}</b> · ${kit.mount}</p>
        <p class="innate" title="${escapeText(kit.desc)}">${kit.name} · ${kit.summary}</p>
        <div class="skill-pair">${legends[index]
          .map(
            (skill, i) =>
              `<span title="Shift + ${skillKeys[i]} · ${escapeText(skill.desc)}">${icon(skill.icon)}${skill.name}</span>`
          )
          .join('')}</div>
        <div class="trait" title="${escapeText(unit.desc)}">${unitPicture(type, side, 108, 82)}
          <p><b>${unit.name}</b> · ${perk}</p>
        </div>
      </div>
    </div>
  </div>`;
}
function setupScreen(online = false) {
  const o = battleSetup,
    survival = cooperative(o.mode);
  const formats = online
    ? survival
      ? { teams: 'Co-op' }
      : { duel: '1 vs 1', teams: '2 vs 2', ffa: 'Free-for-all' }
    : survival
      ? { duel: 'Solo', teams: 'With ally' }
      : { duel: '1 vs 1', teams: '2 vs 2', ffa: 'Free-for-all' };
  if (!Object.hasOwn(formats, o.format)) o.format = Object.keys(formats)[0];
  const selected = online ? (net.mySide ?? o.side) : o.side,
    arena = arenaFor(o);
  return `${heading(online ? 'Host match' : 'Skirmish', online ? net.label : 'Custom battle')}
    <div class="shell-content setup">
      <section class="map-select" style="--team:${factions[selected].color}">
        <div class="cap"><b>Battlefield</b><div class="map-tools"><small>${arena.weather} ${arena.naval ? ' &nbsp; / &nbsp; Naval' : ''}</small>${go('workshop', 'Edit map', 'editor')}</div></div>
        <div class="map-tiles">${Object.entries(maps)
          .map(([k, a]) => mapTile(k, a, k === o.map))
          .join('')}</div>
        <div class="map-info">${icon('location')}${arena.custom ? '<b>' + escapeText(arena.name) + '</b> · Custom ' + go('default-map', 'Use original', 'restart') : arena.description}</div>
        <div class="cap"><b>Command</b><small>${factions[selected].bonus}</small></div>
        ${factionPicker('side', selected)}
        ${commanderPicker(selected, o.commander)}
      </section>
      <section class="parameters">
        <div class="cap"><b>Match rules</b><div class="map-tools">${go('armies', 'Army setup', 'army')}</div></div>
        ${segments('mode', { conquest: 'Conquest', control: 'Grid control', elimination: 'Annihilation', survival: 'Last Stand', raid: 'Colossus raid' }, o.mode, 'mode-picks')}
        <p>${o.mode === 'raid' ? '<strong>' + raidName(arena) + '</strong> · ' : ''}${rulesets[o.mode][1]}
        ${o.mode === 'survival' ? '<br><strong>' + standBest(o.format === 'teams') + '</strong>' : ''}
        ${arena.rich ? '<br>Ringed fields pay <strong>+50% credits</strong>. Send an engineer to build a refinery there.' : ''}</p>
        <div><small>Armies</small>${segments('format', formats, o.format)}</div>
        <div><small>AI difficulty</small>${segments('difficulty', diffOptions, o.difficulty)}</div>
        <div><small>Opening forces</small>${segments('start', { outpost: 'Outpost', base: 'Base', fortress: 'Fortress' }, o.start)}</div>
        <div><small>Starting credits</small>${segments('credits', { 2000: '2,000', 4200: '4,200', 8000: '8,000', 16000: '16,000' }, o.credits)}</div>
        <div class="switches">${toggle('fog', 'Fog of war', o.fog)}${toggle('superpowers', 'Strategic powers', o.superpowers)}${toggle('crates', 'Supply crates', o.crates)}</div>
        ${regularButton(online ? 'host-room' : 'deploy', online ? 'Create room' : 'Start battle')}
      </section>
    </div>`;
}
function settingsScreen() {
  const slider = (id, name, min = 0, max = 100) =>
    `<label class="range"><span>${name}</span><input data-slider="${id}" aria-label="${name}" type="range" min="${min}" max="${max}" value="${settings[id]}"><b>${settings[id]}</b></label>`;
  return `${heading('Settings', 'Saved on this device')}<div class="shell-content preferences">
    <section>
      <div class="cap"><b>${icon('sound')} Audio</b></div>
      ${toggle('sound', 'Master audio', settings.sound)}
      ${slider('music', 'Music')}${slider('effects', 'Effects')}${slider('ambience', 'Ambience')}${slider('voices', 'Radio')}
      <small>Soundtrack</small>${segments('track', { auto: 'Adaptive', ...score.map(s => s.name) }, settings.track)}
      ${toggle('subtitles', 'Radio subtitles', settings.subtitles)}
      ${toggle('cinematics', 'Mission introductions', settings.cinematics, !settings.motion)}
      <div class="cap"><b>${icon('save')} Progress</b></div>
      ${toggle('autosave', 'Autosave once a minute', settings.autosave)}
    </section>
    <section>
      <div class="cap"><b>${icon('eye')} Display</b></div>
      <small>Detail</small>${segments('quality', { low: 'Performance', high: 'High' }, settings.quality)}
      <small>Health bars</small>${segments('bars', { selected: 'Selected', adaptive: 'Adaptive', always: 'Always' }, settings.bars)}
      <small>Battlefield lighting</small>${segments('lighting', { theater: 'Theater', day: 'Day', night: 'Night', cycle: 'Cycle' }, settings.lighting)}
      ${slider('brightness', 'Brightness', 65, 130)}
      ${toggle('weather', 'Weather effects', settings.weather)}${toggle('motion', 'Camera shake and motion', settings.motion)}
      <div class="cap"><b>${icon('move')} Controls</b></div>
      ${slider('camera', 'Pan speed', 15, 100)}${toggle('edge', 'Pan at screen edge', settings.edge)}${toggle('classic', 'Left click selects, right click commands', settings.classic)}
    </section>
    <div class="prefs-footer">${go('reset-settings', 'Restore defaults', 'restart', 'outline')}${regularButton('back', 'Done', 'check')}</div>
  </div>`;
}

const manualKeys = [
  ['Select units', 'Click or drag a box'],
  ['Add to selection', 'Shift + click or drag'],
  ['Select a unit type', 'Double-click a unit'],
  ['Selected types across the map', 'Shift + W'],
  ['Give a contextual order', 'Click or right-click'],
  ['Queue another order', 'Hold Shift'],
  ['Train five at once', 'Shift + click a unit card'],
  ['Pan the camera', 'WASD, arrows or right / middle drag'],
  ['Zoom', 'Wheel, pinch or + / −'],
  ['Tactical overview', 'Tab'],
  ['Focus selection / base', 'Space / H'],
  ['Select and center commander', '0'],
  ['Commander skills', 'Shift + Q / Shift + E'],
  ['Special attack', 'Shift + R'],
  ['Select army / idle units', 'F / I'],
  ['Select next harvester', 'J'],
  ['Cycle idle producers', 'O'],
  ['Center last alert', 'L'],
  ['Save / recall camera', 'Shift + F1–F4 / F1–F4'],
  ['Assign / recall group', 'Ctrl + 1–9 / 1–9'],
  ['Center a group', 'Press its number twice'],
  ['Append units to group', 'Ctrl + Shift + 1–9'],
  ['Add group to selection', 'Shift + 1–9'],
  ['Minimap command', 'Right-click or Shift + A then click'],
  ['Move / attack move', 'M / Shift + A'],
  ['Move a building', 'Select it, press M, choose a site'],
  ['Change formation', 'Q'],
  ['Move in formation', 'M or Shift + A, then drag to face'],
  ['Patrol / guard', 'R / Shift + D'],
  ['Stop / hold / seek', 'Shift + S / G / E'],
  ['Deploy / unload', 'V / U'],
  ['Build / train / research', 'B / T / Y'],
  ['Area powers', 'Z / X / C / N'],
  ['Tactical pause / execute', 'K / Enter'],
  ['Undo planned order', 'Ctrl or ⌘ + Z'],
  ['Cancel / pause', 'Esc / P'],
  ['War Council · Paths and faction orders', 'Shift + F'],
  ['Sky Loom · Shanhe', 'Shift + B'],
  ['Black Market · Nine Banners', 'Shift + B'],
  ['Pack or deploy HQ or market · Nine Banners', 'V'],
  ['Quick save / load', 'F5 / F9'],
  ['Chat / ping', 'Enter / Alt + click'],
  ['Match roster and connection', 'Backtick / signal bars'],
  ['Request allied AI support', 'Alt + click a location'],
  ['Hide interface', 'F8'],
];
function commanderGuide(side) {
  const faction = factions[side];
  const profiles = commanders.slice(side * 3, side * 3 + 3).map(([type, perk], slot) => {
    const index = side * 3 + slot,
      kit = fieldKits[index];
    return `<article>
      <div class="commander-id">${speakerChip(index)}${figure('commander ' + index, 252)}</div>
      <p><b>${kit.role}</b> · ${kit.mount}<br>Speed ${kit.speed} · Range ${kit.range}<br>${perk}</p>
      <div class="skill-entry"><b>${icon(kit.icon)}${kit.name}</b><small>Automatic · ${kit.cooldown}s recharge</small><p>${kit.desc}</p></div>
      ${legends[index]
        .map(
          (skill, i) => `<div class="skill-entry">
          <b>${icon(skill.icon)}${skill.name}</b>
          <small>${i === 2 ? 'Special attack · ' : ''}Shift + ${skillKeys[i]} · ${skill.cooldown}s recharge</small>
          <p>${skill.desc}</p>
        </div>`
        )
        .join('')}
      <div class="trait">${unitPicture(type, side)}<div><small>Signature unit</small><b>${types[type].name}</b></div></div>
    </article>`;
  });
  return `<div class="commander-guide" style="--team:${faction.color}">
    ${factionPicker('bookside', side)}
    <p>${faction.detail}</p>
    <div class="profiles">${profiles.join('')}</div>
    <p>Press <b>0</b> to select and center your commander. Aim skills with <b>Shift + Q</b> or <b>Shift + E</b>. Use <b>Shift + R</b> for a special attack. Click to fire at marked enemies. Kills and nearby victories earn promotions that widen all three skills and shorten their cooldowns. A fallen commander returns after 45 seconds at a deployed HQ.</p>
  </div>`;
}
function manualScreen() {
  const pages = {
    controls: 'Controls',
    commanders: 'Commanders',
    field: 'Fieldcraft',
    roster: 'Arsenal',
    specialists: 'Specialists',
    research: 'Technology',
  };
  let body = '';
  if (manualTab === 'controls')
    body = `<div class="keys">${manualKeys.map(([a, b]) => '<div><span>' + a + '</span><b>' + b + '</b></div>').join('')}</div>
    <p class="touch-note">Touch controls · Tap a unit, then a destination or target. Drag to pan. Pinch to zoom. Tap the bottom icons for production. Hold and drag to select units. Tap Assign group and choose a number. Tap its portrait to select, or double-tap to center. To move a building, select it, tap Move and choose a green site.</p>`;
  if (manualTab === 'commanders') body = commanderGuide(bookSide);
  if (manualTab === 'field') {
    const lessons = [
      [
        'bell',
        'Open the War Council',
        'Press Shift + F or tap your faction crest at the top left. Orders are available immediately. Scout first, then choose one of two paths for this battle. Training and Jade Mandate use their own rules.',
      ],
      [
        'kite',
        'Shanhe · Change the battlefield',
        'Switch grid power every 12s. Target water to span two clear banks, or place walls and guns beside a live node. Fortress engineering makes defenses last longer. Mobile warfare extends bridges and sends armor to forward rallies.',
      ],
      [
        'strider',
        'Shanhe · Assemble a guardian',
        'Park three Skimmers, Striders, Frostwheels or Vanguards near your grid. Choose Jade Colossus to combine them for 520 credits. The guardian draws strength from the grid and takes the Atlas slot.',
      ],
      [
        'factory',
        'Meridian · Choose a wing',
        'Fit one permanent wing to each Factory. Armor bays speed vehicle production. Flight decks build aircraft. Overclock doubles output, but 100% heat stops production for 8s. Switch it off to cool.',
        1,
      ],
      [
        'breaker',
        'Meridian · Keep the crew',
        'Select Juggernauts, Kilns, Cloudbreakers or Ironclads within 260 of a Factory to refit them. Heavy mechanized gets cheaper refits and early Ironclads. Air supremacy launches bombers from Flight decks without a Lab.',
        1,
      ],
      [
        'camp',
        'Nine Banners · Fight on the move',
        'Press V to pack an idle Black Market. Deploy near the front and sign Wind for anti-air Windriders or Stone for Rockbreakers. Mercenary empire can sign both. Send raiders to enemy ruins within 45s to recover credits.',
        2,
      ],
      [
        'hideout',
        'Nine Banners · Strike from cover',
        'Place a hideout beside a scout. Ambush sends up to five fighters from a market to that hideout. Guerrilla warfare cloaks the squad for 5s. Bring a commander, engineer or raider near a damaged vehicle to seize and copy it.',
        2,
      ],
      [
        'refinery',
        'Fund the base',
        'Each refinery brings a harvester. In competitive skirmishes, send an engineer to a ringed crystal field and build a refinery nearby. These fields pay 50% more credits per trip. Protect the harvester and build defenses from your new foothold.',
      ],
      [
        'arsenal',
        'Open a workshop',
        'A Sky Loom opens the Jade Pavilion, a Factory opens the Siege Arsenal and a Black Market opens the Freeport. Select the workshop to train its three units or place its defense. The Specialists page lists each unit’s requirements.',
        1,
      ],
      [
        'factory',
        'Move a building',
        'Select a building, tap Move or press M, then choose a green site within range of another builder or structure. Moving is free and preserves health, construction and queued orders. Check your power lines afterward.',
      ],
      [
        'sunwell',
        'Carry sunlight',
        'Shanhe Sunwells power Lanterns and stationary Sun Kites within 440. Chain them across a river to build on the far bank. Moving a Kite interrupts every link that depends on it.',
      ],
      [
        'loom',
        'Master the Sky Loom',
        'Press Shift + B as Shanhe. Silk Mirrors unlocks Sun Kites. Cloud Joinery unlocks Wooden Oxen for remote construction. Research both to learn Jade Resonance and field Qilin guardians.',
      ],
      [
        'caravan',
        'Pack the Banner Citadel',
        'Select your Nine Banners HQ and press V to pack it for travel. Drive to clear ground and press V again to deploy. Keep an HQ deployed to bring back a fallen commander.',
        2,
      ],
      [
        'market',
        'Raid the supply lines',
        'As Nine Banners, use Corsairs to rob harvesters and refineries. Send spies into enemy buildings to steal research. Salvage wrecks and press Shift + B to hire mercenaries or build a Chimera at the Black Market.',
        2,
      ],
      [
        'plant',
        'Keep the grid online',
        'Watch power consumption against supply. A blackout slows construction and suspends defenses and power charging. Select a damaged building to turn on paid repairs.',
      ],
      [
        'engineer',
        'Capture and repair',
        'Send engineers to gold sites. Pumps earn credits, uplinks reveal territory and depots service units. Engineers repair allied buildings and broken bridges. Taking an enemy building below half health consumes the engineer.',
      ],
      [
        'spy',
        'Cloak and infiltrate',
        'Ghosts and Shades can enter an enemy building to steal credits, disrupt power and scan the enemy base. Scouts, towers, relays and scans reveal them. The infiltrator stays behind.',
      ],
      [
        'carrier',
        'Move passengers',
        'Select infantry or light vehicles, then click your transport. Move to clear land, select the transport and unload. Rangers can also occupy civilian buildings and bunkers to fire from cover.',
      ],
      [
        'siege',
        'Manage engagements',
        'Attack move engages enemies along a route. Guard follows a friendly unit. Patrol repeats a route. Deploy a siege crawler for extra reach. Attack a bridge directly to break it.',
      ],
      [
        'builder',
        'Expand production',
        'Deploy a constructor on clear land for a new headquarters. Each factory has its own queue. Choose a producing building and set a rally point to direct reinforcements. Click a queued item for a refund.',
      ],
      [
        'nexus',
        'Use command powers',
        'A Relay enables recon. Hangars drop infantry, Labs unlock a faction field, and a Nexus charges a strategic attack. Use a scan to see a distant target before designating it.',
      ],
      [
        'sub',
        'Control the sea',
        'Build a shipyard in shallow water. Cutters detect hidden vessels and attack aircraft. Submersibles hunt ships. Use cruisers for distant shores and transports for landings.',
      ],
      [
        'tower',
        'Endless Last Stand',
        'Keep one allied HQ standing. Clear a wave by taking out every attacker, even when the next wave arrives early. Armor and damage increase after wave ten. Solo and co-op scores are separate. Longer survival breaks ties.',
      ],
    ];
    body =
      '<div class="lessons">' +
      lessons
        .map(
          ([type, title, text, side = 0]) =>
            '<article>' + unitPicture(type, side) + '<div><b>' + title + '</b><p>' + text + '</p></div></article>'
        )
        .join('') +
      '</div>';
  }
  if (manualTab === 'roster' || manualTab === 'research' || manualTab === 'specialists') {
    const tech = manualTab === 'research',
      catalog = tech
        ? [...techs.filter(k => inRoster(k, bookSide)), ...Object.keys(powers)]
        : manualTab === 'specialists'
          ? [
              specialistWorks[bookSide],
              ...specialistLines[bookSide],
              specialistDefenses[bookSide],
              'medic',
              'grenadier',
              'flak',
            ]
          : [
              'hq',
              'caravan',
              'camp',
              'hideout',
              'windrider',
              'rockbreaker',
              ...structures,
              ...troops,
              'uplink',
              'pump',
              'house',
              'depot',
              'tidemother',
              'crown',
              'tidal',
              'shard',
            ].filter(k => inRoster(k, bookSide) && !(bookSide === 2 && k === 'factory'));
    if (!catalog.includes(bookEntry)) bookEntry = catalog[0];
    const d = types[bookEntry] || powers[bookEntry],
      side = bookSide,
      perk = !types[bookEntry],
      clan = { windrider: 'Wind Clan', rockbreaker: 'Stone Clan' }[bookEntry],
      needs = {
        camp: 'Pack a Black Market',
        hideout: 'War Council + Black Market',
        skimmer: !side && 'Sky Loom or Factory',
      }[bookEntry];
    const values = {
      Integrity: d.hp ? Math.round(d.hp * (side === 1 && !d.building ? 1.15 : 1)) : 0,
      Damage: d.damage ? Math.round(d.damage * (side === 1 ? 1.1 : 1)) : 0,
      Range: d.range,
      Speed: d.speed ? Math.round(d.speed * (side ? 1 : 1.12)) : 0,
      Power: d.power,
      Capacity: d.cap,
      Cost: d.cost ? currency(d.cost) : 0,
      Scrap: bookEntry === 'chimera' && '2 (1 with Meng Qi)',
      Time: clan ? 'Instant hire' : d.time && d.time + ' s',
      Cooldown: d.cooldown && d.cooldown + ' s',
      Requires: clan
        ? 'Black Market + ' + clan
        : needs ||
          [d.source, bookEntry === 'pavilion' ? 'loom' : d.requires, ...(d.requiresTech || [])]
            .filter(Boolean)
            .map(k =>
              displayName(
                types[k === 'plant' ? powerBuilding(side) : k === 'factory' && side === 2 ? 'market' : k],
                side
              )
            )
            .join(' + '),
      Commander: d.commander == null ? '' : cast[d.commander][0],
    };
    body = `<div class="book"><section><div class="catalog-index">${catalog
      .map(k =>
        go(
          'book-' + k,
          (types[k] ? unitPicture(types[k].icon || k, side, 100, 75) : icon(k)) +
            '<span>' +
            displayName(types[k] || powers[k], side) +
            '</span>',
          '',
          bookEntry === k ? 'current' : ''
        )
      )
      .join('')}</div></section>
      <section class="spec" style="--team:${factions[side].color}">${factionPicker('bookside', side)}
      <div class="spec-image">${perk ? icon(bookEntry) : unitPicture(d.icon || bookEntry, side, 600, 400)}</div>
      <small>${d.role || 'Command power'}</small><h3>${displayName(d, side)}</h3><p>${perk ? unitDescription(d, side) : factionDescription(bookEntry, side)}</p>
      ${skirmishHint(bookEntry) ? '<p class="matchup"><b>Skirmish</b> ' + skirmishHint(bookEntry) + '</p>' : ''}
      <div class="spec-values">${Object.entries(values)
        .filter(([, v]) => v)
        .map(([k, v]) => '<div>' + k + ' <b>' + v + '</b></div>')
        .join('')}</div></section></div>`;
  }
  return `${heading('Field manual', 'Command reference')}<div class="shell-content manual">${segments('manual', pages, manualTab)}${body}</div>`;
}
function pauseScreen() {
  const live = !!net.active;
  return `<div class="pause-screen">
    <div class="mast">${wordmark}</div><small>${escapeText(game.arena.name)} &nbsp; / &nbsp; ${timing(game.time)}</small>
    <h2>${live ? 'Command menu' : replay ? 'Replay paused' : 'Paused'}</h2>
    ${live ? '<p>The match continues while this menu is open.</p>' : ''}
    <div class="pause-buttons">
      ${regularButton('resume', 'Resume', 'play')}
      ${live || replay || game.teams[seat].out ? '' : go('planning', planner.active ? 'Execute orders' : 'Plan orders', 'clock')}
      ${go('intel', 'Objectives', 'objective')}
      ${live || replay ? '' : go('save', 'Save and load', 'save') + go('restart', 'Restart', 'restart')}
      ${go('manual', 'Field manual', 'manual')}${go('settings', 'Settings', 'settings')}
      ${replay || game.options.training || game.teams[seat].out ? '' : go('withdraw', 'Withdraw army', 'rally')}
      ${go('leave', live ? 'Leave match' : game.options.province && !replay ? 'Star chart' : 'Main menu', 'exit')}
    </div>
  </div>`;
}
function intelScreen() {
  const m = game.mission,
    goal = objective(game, seat),
    o = game.options,
    t = game.teams[seat];
  const details =
    goal.text ||
    o.province?.hint ||
    m?.hint ||
    (o.mode === 'survival'
      ? 'Build defenses along the approach and prepare interceptors. Hunt down stragglers to finish a wave, even if the next one has begun.'
      : o.mode === 'control'
        ? 'Select an engineer and order it onto a marked uplink. Defend each connected station for as long as possible.'
        : 'Harvest crystals, build up production and scout enemy positions. Use attack move to engage forces on your way. Capture pump stations for extra income.');
  const task = o.training
    ? goal.label
    : o.mode === 'survival' && game.story.maxWaves
      ? 'Repel all ten waves and keep an allied HQ standing.'
      : o.province?.task || m?.task || rulesets[o.mode][1];
  return `${heading('Objectives', escapeText(game.arena.name))}<div class="shell-content dossier"><section>${m ? figure('mission ' + o.mission, 800, 450) : figure(game.map, 800, 470)}</section>
    <section><small>${factions[t.side].name} &nbsp; / &nbsp; ${modes[o.difficulty].label}</small><h3>${goal.name}</h3>
      <p class="primary-task">${icon('objective')}${task}</p>
      ${m ? '<p class="bonus">' + icon('star') + m.bonus + '</p>' : ''}
      <p>${details}</p>
      <p class="commander-intel"><b>${cast[t.commander][0]}</b> · ${commanders[t.commander][1]} Signature unit · ${types[commanders[t.commander][0]].name}
      ${o.training ? '' : '<br>Skills · ' + skillNames(t.commander, t.skillReady?.length)}
      ${t.skillReady?.length === 3 ? '<br>' + fieldKits[t.commander].name + ' · ' + fieldKits[t.commander].desc : ''}</p>
      <div class="standings">${game.teams
        .filter(a => !a.raiders)
        .map(
          a =>
            '<div><span style="color:' +
            armyColor(game, a.id, seat) +
            '">' +
            (a.id === seat ? 'You' : game.allied(a.id, seat) ? 'Ally' : 'Rival') +
            ' · ' +
            armyName(a) +
            '</span><b>' +
            (a.out ? 'Defeated' : o.mode === 'control' ? Math.floor(a.signal) + ' pts' : a.kills + ' kills') +
            '</b></div>'
        )
        .join('')}</div>
      ${regularButton('locate', 'Show objective', 'locate')}
    </section></div>`;
}
function saveEntry(slot, writing) {
  const v = recall('slot-' + slot + '-meta', null),
    name = slot === 'auto' ? 'Autosave' : slot === 'quick' ? 'Quick save' : 'Slot ' + slot;
  return `<article class="slot">${v ? figure(v.map, 240, 145) : '<div class="empty-slot">' + icon('save') + '</div>'}<section>
    <small>${name}${v?.cleared != null ? ' · ' + wavesCleared(v.cleared) : ''}</small><b>${v ? escapeText(v.name) : 'Empty'}</b>
    ${v ? '<p>' + escapeText(v.when) + ' · ' + timing(v.time) + '</p>' : ''}</section>
    <div>${writing && Number.isInteger(slot) ? go('write-' + slot, 'Save', 'save', 'outline') : ''}
    ${retiredMission(v) ? '<small>v0.4 only</small>' : !activeSave(v) ? '<small>Resolved</small>' : v ? go('load-' + slot, 'Load', 'load', 'outline') : ''}</div></article>`;
}
function archiveScreen(writing) {
  const title = writing ? 'Save and load' : 'War room';
  const stats = [
    ['Battles', profile.matches],
    ['Victories', profile.victories],
    ['Destroyed', profile.kills],
    ['Mined', profile.mined],
  ];
  return `${heading(title, 'Local records')}<div class="shell-content archive">
    ${writing ? '' : segments('archive', { saves: 'Saved games', records: 'Service record', honors: 'Honors', replays: 'Replays' }, archiveTab)}
    ${writing || archiveTab === 'saves' ? '<div class="slots">' + saveSlots.map(k => saveEntry(k, writing)).join('') + '</div>' : ''}
    ${
      !writing && archiveTab === 'records'
        ? `<div class="career">${stats.map(([k, v]) => '<div><small>' + k + '</small><b>' + currency(v) + '</b></div>').join('')}</div>
      <div class="record-list">${profile.history.length ? profile.history.map(e => '<article><b class="' + (e.cleared != null ? 'gold' : e.win ? 'cyan' : 'red') + '">' + recordLabel(e) + '</b><span>' + escapeText(e.name) + '</span><span>' + escapeText(e.when) + '</span><b>' + timing(e.time) + '</b></article>').join('') : '<p>Completed battles will appear here.</p>'}</div>`
        : ''
    }
    ${!writing && archiveTab === 'honors' ? honorRoll() : ''}
    ${!writing && archiveTab === 'replays' ? replayEntries() : ''}
  </div>`;
}
function confirmation(title, text, next, back, label = 'Confirm') {
  dialogPrevious = back;
  return `<div class="confirm"><small>Command decision</small><h2>${title}</h2><p>${text}</p><div>${go(back, 'Cancel', 'back', 'outline')}${regularButton(next, label)}</div></div>`;
}
function armyName(army) {
  if (game.options.province) return escapeText(game.options.names[army.id]);
  if (game.mission) return escapeText(game.options.names[army.id]);
  if (army.raiders)
    return game.story.kind === 'raid' ? raidName(game.arena) : game.options.training ? 'Outpost' : 'Raiders';
  return escapeText(game.options.names?.[army.id] || cast[army.commander][0]) + (army.human ? '' : ' · AI');
}
function debriefScreen() {
  const t = game.teams[seat],
    win = wonBattle(),
    score = replay?.incomplete ? null : standScore(),
    m = game.mission,
    id = game.options.mission;
  const next = m && win && id + 1 < missions.length;
  const sector = game.options.province;
  return `<div class="shell-content debrief">
    <section class="outcome ${score ? 'stand' : win ? 'win' : 'loss'}"><small>${replay ? 'Replay' : 'After action'} &nbsp; / &nbsp; ${score || sector ? escapeText(titleFor(game)) : m?.name || escapeText(game.arena.name)}${m ? ' &nbsp; · &nbsp; ' + $('objective-count').textContent + ' objectives' : ''}</small>
    <h2>${score ? wavesCleared(score.cleared) : replay?.incomplete ? 'Replay stopped' : t.withdrew ? 'Withdrew' : win ? 'Victory' : game.result.alliance === -1 ? 'Draw' : 'Defeat'}</h2>
    ${score ? standSummary(score) : ''}
    ${game.provinceReport ? '<p class="bonus">' + escapeText(game.provinceReport) + '</p>' : ''}
    <p>${t.withdrew ? 'Your army left the battlefield.' : escapeText(game.result.reason)}</p>
    ${m && win ? `<div class="last-word">${speakerChip(m.end[0])}<p>“${m.end[1]}”</p></div><p class="bonus">${icon(game.result.bonus ? 'star' : 'close')}${m.bonus}</p>` : ''}
    ${battleHonors()}
    <div class="end-actions">${sector ? regularButton('provinces', 'Star chart', 'location') : game.options.training ? regularButton('campaign', 'Campaign') : next ? regularButton('next-mission', 'Next mission') : m && win ? regularButton('campaign', 'Campaign') : !net.active && !(replay && game.options.humans) ? regularButton('rematch', m ? 'Retry mission' : 'Play again', 'restart') : ''}
    ${game.recording ? go('watch-last', 'Replay', 'repeat', 'outline') : ''}${go('main', 'Main menu', 'exit', 'outline')}</div></section>
    <section class="performance">
      <div class="cap"><b>Battle report</b><small id="report-name"></small></div>
      <div class="totals" id="totals"></div>
      ${segments('graph', ['Units', 'Credits mined', 'Destroyed'], 0, 'metrics')}
      <canvas id="strength" aria-label="Battle timeline" tabindex="0" role="slider" width="880" height="300"></canvas>
      <div class="legend" aria-label="Inspect an army">${game.teams.map(a => '<button style="--army:' + armyColor(game, a.id, seat) + '" data-army="' + a.id + '">' + (a.id === seat ? 'You' : armyName(a)) + ' <b></b></button>').join('')}</div>
    </section></div>`;
}

function renderScreen(page, body = '', keepPosition = false) {
  if (!keepPosition) lastScroll = 0;
  else lastScroll = screenEl.scrollTop;
  const chatCursor = document.activeElement?.id === 'lobby-input' ? document.activeElement.selectionStart : null;
  const colorFocus = document.activeElement?.closest('.army-colors button')?.dataset.value;
  const bookScroll = keepPosition ? screenEl.querySelector('.catalog-index')?.scrollTop : 0;
  screenEl.classList.toggle('refresh', screenPage === page);
  screenPage = page;
  shell.hidden = false;
  shell.dataset.screen = page;
  shell.classList.toggle('ingame', !!game);
  if (game) {
    resetInput();
    hideTip();
  }
  const pageRenderers = {
    main: homeMenu,
    provinces: galaxy.screen,
    campaign: campaignScreen,
    skirmish: setupScreen,
    settings: settingsScreen,
    manual: manualScreen,
    pause: pauseScreen,
    archive: () => archiveScreen(false),
    save: () => archiveScreen(true),
    intel: intelScreen,
    armies: () => deployments.screen(),
    multiplayer: () => networkScreen(),
    host: () => setupScreen(true),
    lobby: () => lobbyScreen(),
    debrief: debriefScreen,
  };
  screenEl.innerHTML = body || pageRenderers[page]();
  drawAssets(screenEl);
  if (page === 'provinces') starChart.paint();
  if (page === 'debrief') battleReport();
  if (page === 'lobby') {
    $('lobby-chat').scrollTop = $('lobby-chat').scrollHeight;
    if (colorFocus != null)
      screenEl.querySelector(`.army-colors [data-value="${colorFocus}"]`)?.focus({ preventScroll: true });
    if (chatCursor != null) {
      $('lobby-input').focus();
      $('lobby-input').setSelectionRange(chatCursor, chatCursor);
    }
  }
  if (bookScroll && screenEl.querySelector('.catalog-index'))
    screenEl.querySelector('.catalog-index').scrollTop = bookScroll;
  screenEl.scrollTop = lastScroll;
}
function briefing() {
  renderScreen('campaign');
  remember('mission', selectedMission);
  audio.speak('brief' + selectedMission, 5);
}
function menuBack() {
  if (screenPage === 'provinces') galaxy.back();
  else if (screenPage === 'armies') renderScreen(deployments.from);
  else if (screenPage === 'workshop') workshop.leave();
  else if (screenPage === 'pause') resumeGame();
  else if (screenPage === 'confirm') menuAction(dialogPrevious);
  else if (screenPage === 'lobby' || screenPage === 'connecting') net.leave();
  else if (screenPage === 'host') renderScreen('multiplayer');
  else if (screenPage === 'main') return;
  else if (screenPage === 'debrief') mainMenu();
  else if (screenPage === 'intel' && !pauseForInfo) resumeGame();
  else if (game) renderScreen('pause');
  else {
    audio.stopVoice();
    renderScreen('main');
  }
}
function selectOption(key, value) {
  if (key === 'province-difficulty') return galaxy.choose(value);
  if (screenPage === 'armies') {
    deployments.change(key, value);
    return;
  }
  if (key === 'campaign') {
    if (+value !== Math.floor(selectedMission / 4)) {
      const start = +value * 4;
      selectedMission = missions.findIndex(
        (_, i) => i >= start && i < start + 4 && !profile.completed[i] && missionUnlocked(i)
      );
      if (selectedMission < 0) selectedMission = start;
      briefing();
    }
    return;
  }
  if (key === 'network') {
    remember('nickname', net.name);
    net.quality = value;
  } else if (key === 'manual') manualTab = value;
  else if (key === 'bookside') bookSide = +value;
  else if (key === 'archive') archiveTab = value;
  else if (key === 'difficulty' && screenPage === 'campaign') {
    missionDifficulty = value;
    remember('difficulty', value);
  } else if (screenPage === 'settings') {
    settings[key] = value;
    applySettings();
  } else if (['roomSide', 'roomCommander', 'roomColor'].includes(key)) {
    net.changeSlot(key.slice(4).toLowerCase(), +value);
    return;
  } else {
    if (key === 'mode' && cooperative(value) !== cooperative(battleSetup.mode)) {
      modeCredits[cooperative(battleSetup.mode) ? 'cooperative' : 'competitive'] = battleSetup.credits;
      battleSetup.credits = modeCredits[cooperative(value) ? 'cooperative' : 'competitive'];
    }
    battleSetup[key] = ['side', 'credits', 'commander'].includes(key) ? Number(value) : value;
    if (screenPage === 'host' && key === 'side') net.mySide = +value;
    remember('skirmish', battleSetup);
  }
  renderScreen(screenPage, '', true);
}
function applySettings() {
  remember('settings', settings);
  document.body.classList.toggle('reduced', !settings.motion);
  $('world').style.filter = settings.brightness === 100 ? '' : 'brightness(' + settings.brightness + '%)';
  audio.mix();
  if (game) view.resize();
}
function fullscreen() {
  const task = document.fullscreenElement
    ? document.exitFullscreen?.()
    : document.documentElement.requestFullscreen?.();
  if (task) task.catch(() => toast('Fullscreen unavailable. Try the browser menu.'));
  else toast('Use your browser’s fullscreen control.');
}
document.addEventListener('fullscreenchange', () => {
  for (const el of document.querySelectorAll('[data-go="fullscreen"]'))
    el.innerHTML = icon(document.fullscreenElement ? 'window' : 'fullscreen');
});
function menuAction(action) {
  if (action.startsWith('realm-')) return galaxy.handle(action.slice(6));
  switch (action) {
    case 'provinces':
      galaxy.open(!!game?.result && !replay);
      return;
    case 'sound':
      audio.mute();
      return;
    case 'fullscreen':
      fullscreen();
      return;
    case 'resume':
      resumeGame();
      return;
    case 'planning':
      resumeGame();
      planner.toggle();
      return;
    case 'back':
      menuBack();
      return;
    case 'main':
      mainMenu();
      return;
    case 'pause':
      renderScreen('pause');
      return;
    case 'continue':
      loadSlot(latestSave());
      return;
    case 'campaign':
      if (game) mainMenu();
      briefing();
      return;
    case 'replay-brief':
      audio.speak('brief' + selectedMission, 5);
      return;
    case 'deploy':
      remember('skirmish', battleSetup);
      beginGame({ ...battleSetup, mission: null });
      return;
    case 'training':
      beginGame({
        training: true,
        map: 'valley',
        start: 'outpost',
        side: 0,
        commander: 1,
        credits: 14000,
        difficulty: 'story',
        crates: false,
      });
      return;
    case 'launch-mission':
      beginGame({ mission: selectedMission, difficulty: missionDifficulty });
      return;
    case 'next-mission':
      selectedMission = game.options.mission + 1;
      mainMenu();
      briefing();
      return;
    case 'manual':
      manualTab = 'controls';
      bookSide = game?.teams[seat].side ?? battleSetup.side;
      break;
    case 'reset-settings':
      settings = { ...defaultSettings };
      applySettings();
      renderScreen('settings');
      return;
    case 'archive':
      archiveTab = 'saves';
      break;
    case 'restart':
      renderScreen(
        'confirm',
        confirmation(
          'Restart operation?',
          'Your unsaved progress in this battle will be lost.',
          'rematch',
          'pause',
          'Restart'
        )
      );
      return;
    case 'rematch': {
      const next = { ...game.options };
      if (game.skirmish && game.result) {
        const seed = Math.floor(Math.random() * 2 ** 31) + 1;
        next.seed = openingIndex(seed) === openingIndex(next.seed) ? seed + 1 : seed;
      }
      beginGame(next);
      return;
    }
    case 'withdraw':
      renderScreen(
        'confirm',
        confirmation(
          'Withdraw your army?',
          game.options.province
            ? 'This ends the battle as a defeat. You lose an escort if you have one. An invading fleet will take the world you are defending.'
            : standScore()
              ? game.story.coop
                ? 'Your score stops here. Your ally can keep fighting while you spectate.'
                : 'This ends your run and records the waves you cleared.'
              : game.mission || game.teams.length === 2
                ? 'This ends the battle and records a defeat.'
                : 'Your forces will leave the field. You can spectate while the remaining armies fight. This counts as a defeat.',
          'withdraw-now',
          'pause',
          'Withdraw'
        )
      );
      return;
    case 'withdraw-now':
      planner.close();
      resumeGame();
      dispatch({ act: 'withdraw' });
      return;
    case 'leave':
      if (replay) {
        mainMenu();
        return;
      }
      renderScreen(
        'confirm',
        confirmation(
          'Leave the battlefield?',
          net.active
            ? 'A computer player will take command of your army.'
            : 'You can continue from your most recent save.',
          game.options.province ? 'provinces' : 'main',
          'pause',
          'Leave'
        )
      );
      return;
    case 'intel':
      pauseForInfo = true;
      break;
    case 'locate':
      resumeGame();
      focusAt(objective(game, seat).target);
      return;
    case 'host':
      remember('nickname', net.name);
      net.mySide = battleSetup.side;
      break;
    case 'armies':
      deployments.open();
      return;
    case 'reset-armies':
      deployments.reset();
      return;
    case 'workshop':
      workshop.open();
      return;
    case 'default-map':
      delete battleSetup.layout;
      remember('skirmish', battleSetup);
      renderScreen(screenPage, '', true);
      return;
    case 'host-room':
      net.host();
      return;
    case 'take-online':
      net.takeOnline();
      return;
    case 'join-room':
      net.join();
      return;
    case 'copy-code':
      net.copy();
      return;
    case 'leave-room':
      net.leave();
      return;
    case 'launch-room':
      net.launch();
      return;
    case 'ready-room':
      net.changeSlot('ready', !net.players.find(p => p.id === net.id).ready);
      return;
    case 'watch-last':
      watchReplay('last');
      return;
    default: {
      const [key, id] = action.split('-');
      if (key === 'sit') {
        net.changeSlot('seat', +id);
        return;
      }
      if (key === 'mission' && missionUnlocked(+id)) {
        selectedMission = +id;
        briefing();
        return;
      }
      if (key === 'book') {
        bookEntry = id;
        renderScreen('manual', '', true);
        return;
      }
      if (key === 'write') {
        if (recall('slot-' + id + '-meta', null))
          renderScreen(
            'confirm',
            confirmation(
              'Overwrite slot ' + id + '?',
              'Replace this save with the current battle.',
              'overwrite-' + id,
              'save',
              'Overwrite'
            )
          );
        else {
          if (saveSlot(id)) resumeGame();
        }
        return;
      }
      if (key === 'overwrite') {
        if (saveSlot(id)) resumeGame();
        else renderScreen('save');
        return;
      }
      if (key === 'load') {
        if (retiredMission(recall('slot-' + id + '-meta', null))) return toast('This operation requires version 0.4.');
        if (game)
          renderScreen(
            'confirm',
            confirmation('Load saved game?', 'This will end your current battle.', 'read-' + id, 'save', 'Load')
          );
        else loadSlot(id);
        return;
      }
      if (key === 'read') {
        loadSlot(id);
        return;
      }
      if (key === 'watch') {
        watchReplay(+id);
        return;
      }
    }
  }
  renderScreen(action);
}
screenEl.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  const data = b.dataset;
  audio.play(data.go === 'back' ? 'back' : 'click');
  if (data.choose === 'graph') return;
  if (data.go) menuAction(data.go);
  else if (data.choose) selectOption(data.choose, data.value);
  else if (data.toggle) {
    const key = data.toggle;
    if (screenPage === 'settings') {
      if (key === 'sound') audio.mute();
      else settings[key] = !settings[key];
      applySettings();
      b.setAttribute('aria-checked', settings[key]);
      if (key === 'motion') shell.querySelector('[data-toggle="cinematics"]').disabled = !settings.motion;
    } else {
      battleSetup[key] = !battleSetup[key];
      b.setAttribute('aria-checked', battleSetup[key]);
      remember('skirmish', battleSetup);
    }
  }
});
screenEl.addEventListener('input', e => {
  const key = e.target.dataset.slider;
  if (!key) return;
  settings[key] = +e.target.value;
  e.target.nextElementSibling.textContent = e.target.value;
  applySettings();
});
function focusMain(b) {
  if (!b?.closest('#primary-menu')) return;
  for (const item of $('primary-menu').children) item.classList.toggle('focused', item === b);
}
screenEl.addEventListener('pointerover', e => focusMain(e.target.closest('button')));
screenEl.addEventListener('focusin', e => focusMain(e.target.closest('button')));
function menuKey(e) {
  if (e.key === 'Escape') {
    e.preventDefault();
    menuBack();
    return;
  }
  if (e.target.matches('input,textarea,select')) return;
  if (e.key === 'F11') return;
  if (screenPage === 'provinces' && e.key.startsWith('Arrow')) {
    e.preventDefault();
    galaxy.navigate(e.key);
    return;
  }
  if (screenPage === 'workshop' && (e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
    e.preventDefault();
    workshop.edit(e.shiftKey || e.key.toLowerCase() === 'y' ? 'redo' : 'undo');
    return;
  }
  if (screenPage === 'main') {
    const active = $('primary-menu').querySelector('.focused');
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      (e.key === 'ArrowDown'
        ? active.nextElementSibling || $('primary-menu').firstElementChild
        : active.previousElementSibling || $('primary-menu').lastElementChild
      ).focus();
    } else if (e.key === 'Enter' && !e.target.matches('button')) active.click();
  } else if (e.code === 'KeyP' && screenPage === 'pause') resumeGame();
  else if (e.key === 'Enter' && !e.target.matches('button')) {
    if (screenPage === 'campaign') menuAction('launch-mission');
    if (screenPage === 'skirmish') menuAction('deploy');
  }
}
function drawSky(time) {
  if (!settings.motion || game || screenPage !== 'main') return;
  const c = $('atmosphere'),
    w = innerWidth,
    h = innerHeight;
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 112; i++) {
    const q = (i * 111.427 + time * (0.037 + (i % 7) * 0.004)) % 1;
    const x = (0.29 + 0.74 * ((i * 0.61803) % 1) + Math.sin(time * 0.65 + i) * 0.012 - q * 0.08) * w;
    const y = h * (1.05 - q * 0.94);
    const r = 0.45 + (i % 8) * 0.13 + Math.sin(i) * 0.3;
    ctx.globalAlpha = (1 - q) * 0.62 * (0.65 + Math.sin(i * 14 + time * 6) * 0.35);
    line(ctx, x, y, x + 1.5 * r, y + r * 1.9, '#ff8139', r * 1.45);
    oval(ctx, x, y, r * 2.5, r * 2.5, '#ff531d4d');
  }
  ctx.globalAlpha = 1;
}
