'use strict';

const presence = (() => {
  const root = document.createElement('div');
  root.id = 'presence';
  root.hidden = true;
  root.innerHTML = `
    <button aria-expanded="false" aria-controls="roster" aria-keyshortcuts="&#96;">
      <svg viewBox="0 0 18 16" fill="currentColor" aria-hidden="true">
        <path d="M0 11h3v5H0zM5 8h3v8H5zM10 4h3v12h-3zM15 0h3v16h-3z"/>
      </svg><span></span>
    </button>
    <section id="roster" class="plate" aria-label="Match roster" hidden>
      <div><small>Commanders</small><button aria-label="Close roster">${icon('close')}</button></div>
      <ol></ol><p></p>
    </section>`;
  $('speed').before(root);
  const toggle = root.querySelector('button'),
    panel = $('roster'),
    close = panel.querySelector('button'),
    list = panel.querySelector('ol'),
    status = panel.querySelector('p');
  let rows = '';

  function dismiss() {
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }
  function reset() {
    dismiss();
    root.hidden = true;
    rows = '';
    list.replaceChildren();
  }
  function update() {
    if (!net.active || !playing() || replay || document.body.classList.contains('film')) {
      if (!root.hidden) reset();
      return;
    }
    root.hidden = false;
    const mode = { online: 'Online', lan: 'LAN', device: 'Same browser' }[net.quality],
      ping = Number.isFinite(net.ping) ? Math.round(net.ping) + ' ms' : '',
      waiting = net.quality === 'online' && !net.owner && performance.now() - net.lastHostFrame > 2000,
      label = net.reconnecting
        ? 'Reconnecting…'
        : waiting
          ? 'Waiting for host…'
          : mode + (ping ? ' · Your ping ' + ping : '');
    if (status.textContent !== label) {
      status.textContent = label;
      toggle.setAttribute('aria-label', 'Match roster · ' + label);
      toggle.title = 'Match roster (`) · ' + label;
      toggle.querySelector('span').textContent = net.reconnecting
        ? 'Retrying'
        : waiting
          ? 'Waiting'
          : ping || (net.quality === 'device' ? 'Local' : mode);
      root.dataset.signal = net.reconnecting ? 'lost' : waiting || net.ping > 180 ? 'slow' : 'live';
    }
    if (panel.hidden) return;
    const next = game.teams
      .map(({ id, human, raiders }) => {
        const player = net.players.find(p => p.seat === id),
          name = player?.name || game.options.names?.[id] || (raiders ? 'Raiders' : 'Computer'),
          role = id === seat ? 'You' : game.allied(id, seat) ? 'Ally' : 'Opponent',
          host = id === seat ? net.owner : player?.id === net.hostId,
          detail = !human && game.options.humans.includes(id) ? 'Computer takeover' : host ? 'Host' : '';
        return `<li style="--seat:${armyColor(game, id, seat)}"><strong>${id + 1}</strong>
        <div><bdi>${escapeText(name)}</bdi>${detail ? '<span>' + detail + '</span>' : ''}</div>
        <small>${role}</small></li>`;
      })
      .join('');
    if (rows !== next) list.innerHTML = rows = next;
  }

  toggle.onclick = () => {
    if (!panel.hidden) return dismiss();
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    update();
  };
  close.onclick = () => {
    dismiss();
    toggle.focus();
  };
  document.addEventListener(
    'pointerdown',
    e => {
      if (!panel.hidden && !root.contains(e.target)) dismiss();
    },
    true
  );
  document.addEventListener(
    'keydown',
    e => {
      if (root.hidden || !playing() || e.target.id === 'chat-input' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '`' && !e.repeat) {
        toggle.click();
        (panel.hidden ? toggle : close).focus();
      }
      if (panel.hidden) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        close.click();
      } else if (['Enter', 'F8', 'p', 'P', '?', '/'].includes(e.key)) dismiss();
    },
    true
  );
  return { update, reset };
})();
