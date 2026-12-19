'use strict';

const galaxy = (() => {
  const { worlds, powers } = provinces;
  const tabs = { world: 'Province', pacts: 'Diplomacy', officers: 'Officers', log: 'Journal' };
  const who = n => (n === -2 ? 'Independent' : n === -1 ? 'Your fleet' : powers[n].name);
  const tint = n => (n === -2 ? '#dbe4ed' : n === -1 ? '#76e2ff' : powers[n].color);
  const crest = n => (n < 0 ? icon(n === -2 ? 'location' : 'star') : teamMark(powers[n].side));
  const buttons = () =>
    `${tool('sound', 'Toggle sound', settings.sound ? 'sound' : 'mute')}${tool('fullscreen', 'Fullscreen', document.fullscreenElement ? 'window' : 'fullscreen')}`;
  let index = 4,
    pane = 'world',
    difficulty = 'standard',
    showOpening = false;
  const battleSlot = () =>
    saveSlots
      .map(slot => ({ slot, meta: recall('slot-' + slot + '-meta', null) }))
      .filter(({ meta }) => meta?.province && activeSave(meta))
      .sort((a, b) => b.meta.at - a.meta.at)[0];

  function opening(war, ending) {
    const exit = war ? 'realm-return' : 'main';
    return `<section class="province-opening">
        <div class="heading">${go(exit, icon('back') + '<span>' + (war ? 'Star chart' : 'Back') + '</span>', '', 'back-button')}<div class="utilities">${buttons()}</div></div>
        <div class="province-story">
          <small>${ending ? 'Campaign complete · Turn ' + war.turn : 'A Rift Kingdom campaign'}</small>
          <h1>${ending ? escapeText(ending.title) : 'The Nine<br> Provinces'}</h1>
          <div class="province-rule"></div>
          ${
            ending
              ? `<p>${escapeText(ending.text)}</p><p>${provinces.read(index).held} worlds held · ${provinces.read(index).restored} restored · ${war.roster.length} officers</p>
          <div class="province-choices">${regularButton('realm-return', 'View star chart', 'location')}${go('realm-new', 'New campaign', 'restart', 'outline')}</div>`
              : `<p>I’m <b>Jiang Heng</b>. I used to build colonies for Meridian. When the payments stopped, they sent me back to cut the power.</p>
          <p>I took a repair ship instead. Tonight, three worlds are calling for help.</p>
          <div class="province-difficulty"><small>Battle difficulty</small>${segments('province-difficulty', diffOptions, difficulty)}</div>
          ${regularButton('realm-start', war ? 'Replace campaign' : 'Begin campaign', 'next')}
          <div class="province-save">${icon('save')}${war ? 'A new campaign will replace the current star chart.' : 'Single player · Progress saves in this browser'}</div>`
          }
        </div></section>`;
  }
  function links(war) {
    const lines = provinces.routes
      .map(([a, b]) => {
        const [x, y] = starChart.positions[a],
          [s, t] = starChart.positions[b];
        const owned = war.worlds[a].owner === -1 && war.worlds[b].owner === -1;
        const trade = owned && war.worlds[a].built && war.worlds[b].built;
        const from = war.threat?.from,
          to = war.threat?.index;
        const invasion = (a === from && b === to) || (a === to && b === from);
        const active = index === a || index === b;
        const key = invasion ? 'invading' : trade ? 'trading' : owned ? 'linked' : active ? 'nearby' : 'neutral';
        const path = `M${x} ${y}L${s} ${t}`;
        return (
          `<path d="${path}" class="${key}"/>` +
          (!invasion && !trade
            ? ''
            : `<path class="ships ${key}" d="${invasion && b === from ? `M${s} ${t}L${x} ${y}` : path}"/>`)
        );
      })
      .join('');
    return `<svg class="province-routes" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`;
  }
  function worldNode(war, i) {
    const [x, y, size, tilt] = starChart.positions[i],
      world = worlds[i],
      w = war.worlds[i];
    const selected = i === index,
      fleet = war.position === i;
    const alert = war.threat?.index === i || war.pending?.province.index === i;
    const status = alert
      ? war.pending
        ? 'In battle'
        : 'Invasion'
      : w.owner === -1
        ? w.built
          ? 'Restored'
          : 'Awaiting repairs'
        : w.owner === -2
          ? 'Distress call'
          : powers[w.owner].name;
    return `<button data-go="realm-world-${i}" aria-pressed="${selected}" class="province-node${alert ? ' besieged' : ''}"
      style="left:${x}%;top:${y}%;--scale:${size};--tilt:${tilt}deg;--owner:${tint(w.owner)}">
      <span class="orbit"></span>
      <canvas width="180" height="180" data-globe="${i}"></canvas>
      ${[1, 6, 8].includes(i) ? '<span class="planet-ring"></span>' : ''}
      ${fleet ? `<span class="your-fleet" title="Jiang Heng’s fleet">${icon('air')}</span>` : ''}
      <span class="planet-label"><b>${world.name}</b><span>${alert ? icon('error') : w.built ? icon('check') : crest(w.owner)}${status}</span></span>
    </button>`;
  }
  function map(war, info) {
    const news = war.threat
      ? `${powers[war.threat.enemy].name} attacks ${worlds[war.threat.index].name}. Respond before advancing.`
      : war.log[0];
    const logAction = war.threat ? 'world-' + war.threat.index : 'log';
    return `<section class="province-space" aria-label="Star chart">
        <canvas id="starfield" width="960" height="720"></canvas>
        <div class="province-goal">${icon('objective')}<span>${provinces.goal}</span>${tool('realm-help', 'How to play', 'info')}</div>
        <div class="province-map">${links(war)}${worlds.map((_, i) => worldNode(war, i)).join('')}</div>
        <div class="province-report">
        <div class="province-progress"><span>${icon('repair')}<b>${info.restored} / 6</b> restored</span><span>${icon('campaign')}<b>${war.pacts.filter(p => p.allied).length}</b> allied</span><span>${icon('network')}<b>${info.trade}</b> trade routes</span></div>
        ${go('realm-' + logAction, '<span>' + escapeText(news) + '</span>' + icon('chevron'), war.threat ? 'error' : 'chat', 'province-news' + (war.threat ? ' urgent' : ''))}
        </div>
      </section>`;
  }
  function actionButton(action, target, major = false) {
    const { id, label, cost, disabled, detail } = action;
    const price = cost ? `<span class="province-price">${icon('cash')}${cost}</span>` : icon('chevron');
    return `<div class="province-order">${go('realm-act-' + target + '-' + id, `<b>${label}</b>${price}`, '', major ? 'cta' : 'outline', disabled)}
      <p>${detail}${disabled && cost ? ` <span class="gold">Need ${cost - provinces.state.supplies} more.</span>` : ''}</p></div>`;
  }
  function orders(war, info) {
    const world = worlds[index],
      w = war.worlds[index],
      officer = world.captain;
    const pending = war.pending?.province;
    const hold = war.threat?.index;
    let actions = '';
    if (war.ending) actions = regularButton('realm-end', 'View ending', 'star');
    else if (pending && pending.index === index) {
      const save = battleSlot();
      actions =
        `<p class="war-alert">${pending.task}</p>` +
        regularButton('realm-resume', save ? 'Resume · ' + timing(save.meta.time) : 'Enter battle', 'play') +
        go('realm-abandon', 'Withdraw army', 'exit', 'outline');
    } else if (pending || (hold != null && hold !== index)) {
      const target = pending?.index ?? hold;
      actions = regularButton('realm-world-' + target, 'Go to ' + worlds[target].name, 'locate');
    } else {
      actions = info.actions.map((a, j) => actionButton(a, index, !j && !a.disabled)).join('');
      if (hold === index && provinces.diplomacy(war.threat.enemy).length)
        actions += go('realm-pacts', 'Negotiate with invader', 'chat', 'outline');
      else if (w.owner >= 0) actions += go('realm-pacts', 'Open diplomacy', 'chat', 'outline');
      if (!info.reachable && info.held === 0) {
        const refuge = war.worlds[4].owner === -2 ? 4 : war.worlds.findIndex(w => w.owner === -2);
        if (refuge >= 0) actions += go('realm-world-' + refuge, 'Go to ' + worlds[refuge].name, 'locate', 'outline');
      }
    }
    return `<article class="province-detail">
      <div class="province-scene" style="--owner:${tint(w.owner)}">
        ${figure(world.map, 840, 364)}
        <div><small>${crest(w.owner)}${who(w.owner)}</small><h3>${world.name}</h3></div>
        ${w.defenses.length ? `<span class="province-battery">${icon('hold')}${w.defenses.length} defenses</span>` : ''}
      </div>
      <p>${w.built ? world.restored : world.story}</p>
      <div class="province-project">
        ${figure('cast ' + officer, 132)}
        <div><b>${world.project} ${w.built ? icon('check') : ''}</b>
          <span>+${world.yield} supplies per turn ${w.built ? '' : 'when restored'}</span>
          <span>${cast[officer][0]} · ${war.roster.includes(officer) ? 'In your crew' : 'Local officer'}</span></div>
      </div>
      <div class="province-actions"><p class="province-status">${info.summary}</p>${actions}</div>
      </article>`;
  }
  function diplomacy(war) {
    const first = war.threat?.enemy ?? war.worlds[index].owner;
    return `<div class="province-list"><small>Foreign relations</small>
      <p>${war.pending ? 'Finish the current battle before negotiating.' : war.threat ? 'Only the invading power will negotiate this turn.' : 'Offer a truce first. Restore a province and spend 12 supplies to turn a truce into an alliance.'}</p>
      ${[0, 1, 2]
        .sort((a, b) => (b === first) - (a === first))
        .map(n => {
          const power = powers[n],
            pact = war.pacts[n];
          const count = war.worlds.filter(w => w.owner === n).length;
          const state = !count
            ? 'Displaced'
            : pact.broken
              ? 'Oath broken'
              : pact.allied
                ? 'Allied'
                : pact.truce
                  ? 'Truce · ' + pact.truce + ' left'
                  : 'Hostile';
          return `<section class="province-deal" style="--owner:${power.color}">
         <div class="province-envoy">${figure('cast ' + power.leader, 120)}<div><b>${power.name}</b><span>${state} · ${count} ${count === 1 ? 'world' : 'worlds'}</span></div>${teamMark(power.side)}</div>
         <p>“${power.motto}”</p>
         ${provinces
           .diplomacy(n)
           .map(a => actionButton(a, n))
           .join('')}</section>`;
        })
        .join('')}</div>`;
  }
  function officers(war) {
    return `<div class="province-list"><small>Field command · ${war.roster.length} / 9</small>
      <p>Jiang Heng commands the fleet. Your field officer brings their faction’s buildings, units and special attacks.</p>
      ${war.roster
        .map(id => {
          const active = id === war.captain;
          return `<button class="province-officer" aria-pressed="${active}" data-go="realm-captain-${id}" ${war.pending || war.ending ? 'disabled' : ''}>
          ${figure('commander ' + id, 156)}
          <span><b>${cast[id][0]}</b><strong>${factions[Math.floor(id / 3)].name}</strong>
          ${commanders[id][1]}<span>${skillNames(id, 3)}</span></span>
          ${icon(active ? 'check' : 'chevron')}</button>`;
        })
        .join('')}
      ${
        war.roster.length === 9
          ? ''
          : `<small>Recruit after restoration</small>
      ${worlds.map((w, i) => (war.roster.includes(w.captain) ? '' : go('realm-world-' + i, figure('cast ' + w.captain, 100) + `<span><b>${cast[w.captain][0]}</b>${w.name} · ${factions[Math.floor(w.captain / 3)].short}</span>` + icon('locate'), '', 'province-recruit'))).join('')}`
      }
    </div>`;
  }
  function journal(war) {
    return `<div class="province-list"><small>Jiang Heng’s journal</small>
      <div class="province-journal">${war.log
        .map(event => {
          const [when, ...rest] = event.split(' · ');
          return `<div><small>${escapeText(when)}</small><p>${escapeText(rest.join(' · '))}</p></div>`;
        })
        .join('')}</div></div>`;
  }
  function guide(war) {
    return `<div class="province-list"><small>Campaign guide · ${diffOptions[war.difficulty]}</small>
     <h3>The Nine Provinces</h3><p>${provinces.goal}</p>
     <b>Answer a distress call</b><p>Start with Yunxi, Canglan or Longmen. Build what the council needs and defend it. Select your field officer before launching.</p>
     <b>Restore and trade</b><p>Win a world, then spend supplies to restore it. The bright routes between restored neighbors earn extra supplies and battle credits. Rebuilt worlds can send help in combat.</p>
     <b>Expand your reach</b><p>Follow routes from your territory or an ally’s. With three ships your fleet can reach any world. Recruit officers and build escorts on restored worlds.</p>
     <b>Watch the border</b><p>Battles, construction, recruiting and ending the turn advance time. Defend, cede or negotiate when invaded. Up to 12 completed defenses stay on the planet, with towers and bunkers first.</p>
     <b>Campaign saves</b><p>This browser saves your star chart after each decision. In battle, use Save and load to keep a checkpoint. A resolved battle can only be replayed.</p>
     ${go('realm-new', 'New campaign', 'restart', 'outline')}</div>`;
  }
  function screen() {
    const war = provinces.state;
    if (!war || showOpening) return opening(war, showOpening === 'end' ? war?.ending : null);
    const info = provinces.read(index);
    const panes = { world: orders, pacts: diplomacy, officers, log: journal, help: guide };
    return `<div class="galaxy">
      <div class="province-bar">
        ${go('main', icon('back') + '<span>Back</span>', '', 'back-button')}
        <h2>The Nine Provinces</h2>
        <div class="province-resources">
          <span>${icon('clock')}Turn <b>${pad(war.turn)}</b></span>
          <span title="Supplies · +${info.income} per turn">${icon('cash')}<em>Supplies</em> <b>${war.supplies}</b> <strong>+${info.income}</strong></span>
          <span title="Ships">${icon('air')}<em>Fleet</em> <b>${war.fleet}/4</b></span>
          <span title="Held worlds">${icon('location')}<em>Worlds</em> <b>${info.held}/9</b></span>
        </div>
        <div class="utilities">${buttons()}</div>
      </div>
      ${map(war, info)}
      <section class="province-side">
        <nav aria-label="Campaign orders">${Object.entries(tabs)
          .map(([key, label]) => `<button data-go="realm-${key}" aria-pressed="${pane === key}">${label}</button>`)
          .join('')}</nav>
        <div class="province-body">${panes[pane](war, info)}</div>
        <footer>
         ${go('realm-officers', figure('cast ' + war.captain, 96) + `<span><small>Field command</small><b>${cast[war.captain][0]}</b></span>` + icon('chevron'))}
         ${tool('realm-help', 'Campaign guide and new campaign', 'help')}
        </footer>
      </section>
    </div>`;
  }
  function show(opening = false, focus = null) {
    showOpening = opening;
    renderScreen('provinces');
    if (focus) {
      screenEl.querySelector('[data-go="' + focus + '"]')?.focus({ preventScroll: true });
    }
  }
  function open(end = false) {
    if (game) mainMenu();
    const war = provinces.state;
    index = war?.pending?.province.index ?? war?.threat?.index ?? war?.position ?? 4;
    pane = 'world';
    show(war?.ending && end ? 'end' : false);
  }
  function back() {
    if (!provinces.state || (!showOpening && pane === 'world')) mainMenu();
    else {
      pane = 'world';
      show();
    }
  }
  function ask(title, message, action, label) {
    renderScreen('confirm', confirmation(title, message, 'realm-' + action, 'realm-return', label));
  }
  function handle(command) {
    const war = provinces.state;
    const [name, target, id] = command.split('-');
    const n = Number(target);
    if (name === 'return') return show();
    if (name === 'new') return show('new');
    if (name === 'end') return show('end');
    if (name === 'start' && war)
      return ask(
        'Replace this campaign?',
        'Your current star chart, unfinished battles and campaign progress will be replaced. Your other campaigns and replays will stay.',
        'reset',
        'Start over'
      );
    if (name === 'abandon')
      return ask(
        'Withdraw your army?',
        'This ends the battle as a defeat and costs one escort if you have one. You will lose the province if it is under siege.',
        'withdraw',
        'Withdraw'
      );
    if (name === 'resume') {
      if (!provinces.current(war?.pending)) return open();
      const save = battleSlot();
      return save ? loadSlot(save.slot) : beginGame(war.pending);
    }
    if (Object.hasOwn(tabs, name) || name === 'help') {
      pane = name;
      if (name === 'world' && target != null) index = n;
      show(false, 'realm-' + command);
      if (name === 'world' && target != null && matchMedia('(max-width: 720px) and (orientation: portrait)').matches)
        screenEl.querySelector('.province-side').scrollIntoView({ block: 'start' });
      return;
    }
    let result;
    if (name === 'start' || name === 'reset') result = provinces.start(difficulty);
    else if (name === 'withdraw') result = provinces.abandon();
    else if (name === 'captain') result = provinces.act('captain', n);
    else if (name === 'act' || name === 'confirm') {
      const action = (pane === 'pacts' ? provinces.diplomacy(n) : provinces.read(n).actions).find(a => a.id === id);
      if (!action || action.disabled) return show();
      if (action.confirm && name === 'act')
        return ask(action.label + '?', action.confirm, 'confirm-' + target + '-' + id, action.label);
      result = provinces.act(id, n);
    } else return;
    if (result.error) {
      open();
      toast(result.error);
      return;
    }
    if (result.options) {
      if (!beginGame(result.options)) open();
      return;
    }
    if (name === 'captain') show(false, 'realm-' + command);
    else if (pane === 'pacts' && !war?.threat && !provinces.state.ending && !provinces.state.threat) show();
    else open(true);
    if (result.message) toast(result.message);
  }
  function navigate(key) {
    if (showOpening || !provinces.state) return;
    const steps = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 };
    if (Object.hasOwn(steps, key)) handle('world-' + ((index + steps[key] + 9) % 9));
  }
  return {
    open,
    back,
    handle,
    screen,
    navigate,
    choose(value) {
      difficulty = value;
      show('new');
    },
  };
})();
