'use strict';

const council = (() => {
  const button = $('council'),
    panel = $('war-panel'),
    choices = $('war-choice'),
    orders = $('war-orders');
  const names = ['Grid engineering', 'Factory command', 'War camps'];
  const hints = [
    'Switch power between industry, shields and weapons. Use Sunwells, Lanterns and stationary Sun Kites as field nodes.',
    'Select a Factory to fit a wing. Select nearby Juggernauts, Cloudbreakers, Kilns or Ironclads to change their weapons.',
    'Select your Black Market and press V to pack it for travel. Keep raiders near enemy buildings to collect salvage.',
  ];
  let preview,
    hover,
    pending,
    entries = [],
    signature;
  const visible = () => !replay && !game.teams[seat].out && factionPlay(game);
  const keyOf = a => [a.action, a.id, a.type].join('-');

  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    button.setAttribute('aria-expanded', false);
    preview = hover = signature = pending = null;
    entries = [];
  }

  function toggle() {
    if (!panel.hidden) return close();
    if (!playing() || !visible()) return;
    cancelMode();
    showGroupPicker(false);
    if (compact()) aside.classList.remove('open');
    panel.hidden = false;
    button.setAttribute('aria-expanded', true);
    update();
    $('war-scroll').scrollTop = 0;
  }

  function pathsFor(t) {
    const paths = factionPaths[t.side],
      chosen = paths[t.path];
    const next = [t.side, t.path, preview].join('-');
    if (signature === next) return;
    signature = next;
    $('war-title').innerHTML =
      `${teamMark(t.side)}<div><small>${factions[t.side].name} · War Council</small><strong>${names[t.side]}</strong></div>`;
    panel.classList.toggle('engineering', t.side === 0);
    choices.innerHTML = chosen
      ? `<div class="war-locked">${unitPicture(chosen.art, t.side, 162, 124, seat)}<div><b>${icon('lock')}${chosen.name}</b><p>${chosen.desc}</p></div></div>`
      : `<div class="path-heading"><small>Choose a path</small>One per battle</div><div class="war-paths">${Object.entries(
          paths
        )
          .map(
            ([
              key,
              p,
            ]) => `<button data-path="${key}" aria-pressed="${preview === key}">${unitPicture(p.art, t.side, 222, 136, seat)}
        <b>${p.name}</b><p>${p.desc}</p>${icon(preview === key ? 'check' : 'plus')}</button>`
          )
          .join(
            ''
          )}</div>${preview ? `<button id="war-confirm">${icon('lock')}Commit to ${paths[preview].name}${icon('next')}</button>` : ''}`;
    drawAssets(choices);
  }

  function guide() {
    const entry = entries.find(a => keyOf(a) === (hover || pending));
    const msg = entry?.desc || hints[game.teams[seat].side];
    if ($('war-guide').textContent !== msg) $('war-guide').textContent = msg;
  }

  function optionsFor(t) {
    entries = factionRules(t.side).actions(
      game,
      t,
      selected().filter(u => u.team === seat && active(u) && !u.scripted)
    );
    // Preserve hover, keyboard focus and scroll while heat and timers tick.
    const keys = entries.map(a => keyOf(a) + a.group).join(',');
    if (orders.dataset.items !== keys) {
      orders.dataset.items = keys;
      hover = pending = null;
      orders.innerHTML = entries
        .map(
          (a, i) =>
            (entries[i - 1]?.group !== a.group ? `<small>${a.group}</small>` : '') +
            `<button data-war="${keyOf(a)}">${icon(a.icon)}<div><b></b><span></span></div></button>`
        )
        .join('');
    }
    orders.querySelectorAll('button').forEach((b, i) => {
      const a = entries[i],
        name = b.querySelector('b'),
        label = b.querySelector('span');
      const confirm = keyOf(a) === pending;
      const badge = /^\d+$/.test(a.badge) ? a.badge + ' cr' : a.badge;
      const text = a.disabled || (confirm ? 'Press again to confirm' : badge || 'Ready');
      if (name.textContent !== a.title) name.textContent = a.title;
      if (label.textContent !== text) label.textContent = text;
      b.classList.toggle('is-active', !!a.active);
      b.classList.toggle('hot', !!a.hot);
      b.classList.toggle('confirm', confirm);
      b.setAttribute('aria-disabled', !!a.disabled);
      b.setAttribute('aria-description', a.desc);
    });
    guide();
  }

  function update() {
    button.hidden = !visible();
    if (button.hidden) return close();
    const t = game.teams[seat],
      id = t.side + '-' + t.path;
    if (button.dataset.path !== id) {
      button.dataset.path = id;
      button.classList.toggle('available', !t.path);
      button.innerHTML = `${teamMark(t.side)}<b>${factionPaths[t.side][t.path]?.short || 'Choose path'}</b><small></small><span>⇧F</span>`;
    }
    const line = t.side === 1 && meridian.priorityFactory(game, t);
    const status =
      t.side === 0
        ? t.gridFocus
        : t.side === 1
          ? line?.overclock || line?.heat
            ? (line.heat || 0) + '% heat'
            : ''
          : t.hireAt > game.time
            ? 'Hire · ' + Math.ceil(t.hireAt - game.time) + 's'
            : t.auxClan
              ? 'Wind + Stone'
              : t.clan && t.clan + ' clan';
    if (button.querySelector('small').textContent !== (status || ''))
      button.querySelector('small').textContent = status || '';
    button.classList.toggle('hot', line?.heat >= 75);
    if (panel.hidden) return;
    pathsFor(t);
    optionsFor(t);
  }

  button.onclick = toggle;
  $('war-close').onclick = close;
  choices.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.path) {
      pending = null;
      preview = preview === b.dataset.path ? null : b.dataset.path;
      update();
      if (preview) $('war-confirm').scrollIntoView({ block: 'nearest' });
    } else if (b.id === 'war-confirm' && dispatch({ act: 'faction', action: 'path', type: preview })) {
      preview = null;
      update();
    }
  };

  orders.onpointerover = orders.onfocusin = e => {
    hover = e.target.closest('[data-war]')?.dataset.war;
    guide();
  };
  orders.onpointerleave = () => {
    hover = null;
    guide();
  };
  orders.onclick = e => {
    const key = e.target.closest('[data-war]')?.dataset.war;
    const entry = entries.find(a => keyOf(a) === key);
    if (!entry || entry.disabled) return;
    const { action, id, ids, type, aim } = entry;
    if (key !== pending && (e.pointerType === 'touch' || ['fusion', 'contract', 'wing'].includes(action))) {
      pending = hover = key;
      update();
      return;
    }
    pending = null;
    const cmd = { act: 'faction', action, id, ids, type };
    if (aim) {
      cancelMode();
      ui.power = { faction: cmd };
      showMode(entry.title + ' · ' + (aim === 'enemy' ? 'Choose enemy vehicle' : 'Choose location'));
    } else if (dispatch(cmd)) {
      update();
    }
  };

  document.addEventListener('pointerdown', e => {
    if (!panel.hidden && !e.target.closest('#council,#war-panel,[data-order="council"],#world')) close();
  });
  return { update, close, toggle };
})();
