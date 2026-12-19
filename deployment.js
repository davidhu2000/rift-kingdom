'use strict';

const deployments = {
  from: 'skirmish',
  id: 1,
  open() {
    this.from = screenPage;
    this.id = cooperative(battleSetup.mode) ? 2 : 1;
    renderScreen('armies');
  },
  change(key, value) {
    const setup = battleSetup;
    if (key === 'army') this.id = +value;
    else if (key === 'position') setup.position = +value;
    else {
      setup.armies ??= {};
      const army = (setup.armies[this.id] ??= {});
      if (value === 'auto') delete army[key];
      else army[key] = key === 'captain' ? +value : value;
    }
    remember('skirmish', setup);
    renderScreen('armies', '', true);
  },
  reset() {
    delete battleSetup.armies;
    delete battleSetup.position;
    remember('skirmish', battleSetup);
    renderScreen('armies', '', true);
  },
  screen() {
    const o = battleSetup,
      arena = arenaFor(o),
      coop = cooperative(o.mode),
      online = this.from === 'host';
    const group = o.format === 'teams',
      points = landingPositions(o, arena),
      first = (o.position || 0) % points.length;
    const computer = coop ? (group && !online ? [2] : []) : group ? [1, 2, 3] : o.format === 'ffa' ? [1, 2, 3] : [1];
    const seat = this.id,
      army = o.armies?.[seat] || {};
    const label = i =>
      i === 0
        ? 'You'
        : coop && i === 1
          ? o.mode === 'raid'
            ? 'Colossus'
            : 'Waves'
          : group && i === 2
            ? 'Ally'
            : group
              ? 'Rival ' + (i === 1 ? 1 : 2)
              : 'Rival ' + i;
    const pins = points
      .map(([x, y], i) =>
        coop && i === 3
          ? ''
          : `<button data-choose="position" data-value="${first ^ i}" aria-label="Start at ${label(i)} position"
      style="left:${x / 15.36}%;top:${y / 10.24}%;--pin:${!i ? '#72dfff' : group && i === 2 ? '#8cfeb1' : '#ff8565'}" aria-pressed="${!i}">
      ${icon(i === 0 ? 'star' : coop && i === 1 ? 'attack' : 'location')}<b>${label(i)}</b></button>`
      )
      .join('');
    const mapMarks = ['deposits', 'uplinks', 'pumps', 'depots']
      .flatMap(key =>
        (arena[key] || []).map(
          ([x, y], i) => `<i class="map-mark ${key}${key === 'deposits' && arena.rich?.[i] ? ' rich' : ''}" style="left:${x / 15.36}%;top:${y / 10.24}%"></i>`
        )
      )
      .join('');
    const choose = (key, options, value) => segments(key, options, value, 'tactic-set');
    const portraits = Object.fromEntries(
      cast.map(([name], i) => [i, figure('cast ' + i, 120) + '<span>' + name + '</span>'])
    );
    const captain = army.captain;
    const style = army.style || 'balanced';
    const plans = Object.fromEntries(Object.entries(doctrines).map(([k, a]) => [k, a[0]]));
    const slots = Object.fromEntries(computer.map(i => [i, label(i)]));
    return `${heading('Army setup', rulesets[o.mode][0])}
    <div class="shell-content deploy-grid">
      <section class="drop-zone">
        <div class="cap"><b>${escapeText(arena.name)}</b><small>Starting positions</small></div>
        <div class="start-map">${figure(o.map, 1080, 720)}${mapMarks}${pins}</div>
        <div class="keyline"><span>Crystals</span><span>Uplinks</span><span>Pumps</span><span>Depots</span>${arena.rich ? '<span class="rich">Rich field +50%</span>' : ''}</div>
        <p>Select a marker to move your start. ${group ? 'Allies move together. ' : ''}${online ? 'Human players replace computer slots when they join.' : ''}</p>
      </section>
      <section class="army-roster">
        ${
          computer.length
            ? `<div class="cap"><b>Computer players</b><small>Army ${pad(seat + 1)}</small></div>
        ${choose('army', slots, seat)}
        <div class="auto-row"><small>Commander</small>${segments('captain', { auto: 'Automatic' }, captain == null ? 'auto' : '', 'auto-captain')}</div>
        ${segments('captain', portraits, captain, 'ai-picks')}
        <p class="special">${
          captain == null
            ? 'Random commander from ' + factions[defaultSide(o, seat)].name + '.'
            : `<b>${factions[Math.floor(captain / 3)].name}</b> · ${types[commanders[captain][0]].name} · ${commanders[captain][1]}<br>${skillNames(captain)}`
        }</p>
        <div><small>Difficulty</small>${choose('difficulty', { auto: 'Match', ...diffOptions }, army.difficulty || 'auto')}</div>
        <div><small>Strategy</small>${choose('style', plans, style)}</div>
        <p>${doctrines[style][1]}</p>`
            : o.mode === 'raid'
              ? `<div class="cap"><b>${raidName(arena)}</b><small>Colossus raid</small></div>
        ${unitPicture(raidType(arena), 0, 710, 390)}<p>${raidInfo(arena)}</p>`
              : `<div class="cap"><b>Last stand</b><small>Endless waves</small></div>
        ${figure('mission 6', 750, 350)}
        <p>Waves arrive from the marked position, even while you’re still fighting. After wave 10 they come faster and hit harder. Keep one allied HQ standing.</p>`
        }
        <div class="army-finish">${go('reset-armies', 'Reset', 'restart', 'outline')}${regularButton('back', 'Done', 'check')}</div>
      </section>
    </div>`;
  },
};
