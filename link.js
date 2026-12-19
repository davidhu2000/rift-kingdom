'use strict';

const roomAlphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const randomCode = (size = 6) =>
  Array.from(crypto.getRandomValues(new Uint8Array(size)), x => roomAlphabet[x % roomAlphabet.length]).join('');
const staticSite = document.documentElement.hasAttribute('data-static');
const onDevice = staticSite || location.protocol === 'file:';
const supportsOnline = staticSite && roomRelay && window.WebSocket;
const inviteParts = value => value.trim().match(/#(join|local)=([A-Z2-9]{6})$/i);
const inviteMode = invite => (invite[1].toLowerCase() === 'local' ? 'device' : 'online');

function roomColors({ players, options }) {
  // Swap each player's pick into their seat. Computers keep the remaining colors.
  const colors = armyPalette.map((_, i) => i);
  for (const { seat, color } of players) {
    const from = colors.indexOf(color);
    [colors[seat], colors[from]] = [color, colors[seat]];
  }
  return colors.slice(0, cooperative(options.mode) ? 3 : options.format === 'duel' ? 2 : 4);
}

function openInvite() {
  const invite = inviteParts(location.hash);
  if (!invite || net.room || game || !['main', 'multiplayer'].includes(screenPage)) return;
  if (supportsOnline) net.quality = inviteMode(invite);
  renderScreen('multiplayer');
}
window.addEventListener('hashchange', openInvite);

// A tab keeps its seat through short Wi-Fi drops and browser stream resets.
// Reopen explicitly so even a fatal EventSource error gets a retry.
function lanPort(path, opened) {
  let stream,
    deadline,
    retry,
    ready = false,
    closed = false,
    failed = false;
  let pending = Promise.resolve(),
    seq = 0,
    last = 0;
  function lost() {
    if (closed) return;
    failed = true;
    net.disconnected();
  }
  function listen() {
    deadline ??= setTimeout(lost, 4000);
    stream = new EventSource(path + (ready ? '?after=' + last : ''));
    stream.onopen = () => {
      clearTimeout(deadline);
      deadline = null;
      if (!ready) {
        ready = true;
        opened();
      }
    };
    stream.onmessage = event => {
      const n = Number(event.lastEventId);
      if (n <= last) return;
      if (n !== last + 1) {
        lost();
        return;
      }
      last = n;
      net.receive(JSON.parse(event.data));
    };
    stream.onerror = () => {
      stream.close();
      if (!closed) retry = setTimeout(listen, 250);
    };
  }
  async function send(body, leaving) {
    if (failed) return;
    const until = performance.now() + 4000;
    while (performance.now() < until) {
      try {
        const signal = AbortSignal.timeout(Math.max(1, Math.min(1200, Math.ceil(until - performance.now()))));
        const response = await fetch(path, { method: 'POST', body, keepalive: leaving, signal });
        if (response.ok) return;
        if (response.status < 500) break;
      } catch {}
      if (closed) return;
      await new Promise(resolve => setTimeout(resolve, 160));
    }
    lost();
  }
  listen();
  return {
    postMessage(data) {
      const body = JSON.stringify({ ...data, seq: ++seq }),
        leaving = data.type === 'bye';
      pending = pending.then(() => send(body, leaving));
    },
    close() {
      closed = true;
      clearTimeout(deadline);
      clearTimeout(retry);
      stream.close();
    },
  };
}
const net = {
  quality: supportsOnline ? 'online' : onDevice ? 'device' : 'lan',
  get label() {
    return { online: 'Online', device: 'Same browser', lan: 'Local network' }[this.quality];
  },
  active: false,
  room: null,
  port: null,
  id: null,
  hostId: null,
  players: [],
  options: null,
  mySide: null,
  get owner() {
    return !!this.hostId && this.hostId === this.id;
  },
  get invite() {
    if (this.quality === 'online')
      return location.origin + location.pathname + '?v=' + gameVersion + '#join=' + this.room;
    return onDevice ? this.room : (this.origin || location.origin) + '/#join=' + this.room;
  },
  get size() {
    return cooperative(this.options.mode) || this.options.format === 'duel' ? 2 : 4;
  },
  get seats() {
    const order = this.options.format === 'teams' ? [0, 2, 1, 3] : [0, 1, 2, 3];
    return order.slice(0, this.size);
  },
  get name() {
    return ($('nickname')?.value || recall('nickname', 'Commander')).trim().slice(0, 20) || 'Commander';
  },
  join() {
    const input = $('room-code').value.trim();
    const invite = inviteParts(input);
    const code = (invite?.[2] || input).toUpperCase();
    if (code.length !== 6 || [...code].some(c => !roomAlphabet.includes(c))) {
      toast('Enter a six-character code or paste the invite link.');
      return;
    }
    if (supportsOnline && invite) this.quality = inviteMode(invite);
    this.connect(code, false);
  },
  host() {
    this.options = { ...battleSetup, mission: null };
    this.connect(randomCode(), true);
  },
  takeOnline() {
    if (!supportsOnline || this.quality !== 'device' || !this.owner || this.active || this.players.length !== 1) return;
    const code = this.room,
      host = this.players[0];
    this.close();
    this.quality = 'online';
    this.connect(code, true, host);
  },
  connect(code, owner, host) {
    if (this.room) return;
    const name = host?.name ?? this.name;
    remember('nickname', name);
    this.id = randomCode(16);
    this.room = code;
    this.active = false;
    this.hostId = owner ? this.id : null;
    this.lobbyChat = [];
    this.draft = '';
    this.origin = null;
    this.players = [
      {
        id: this.id,
        name,
        seat: host?.seat ?? 0,
        ready: owner,
        color: host?.color ?? 0,
        side: host?.side ?? (owner ? (this.mySide ?? battleSetup.side) : battleSetup.side),
        commander: host?.commander ?? battleSetup.commander,
      },
    ];
    const opened = () => {
      if (owner) renderScreen('lobby');
      else {
        if (this.quality !== 'online') this.broadcast('hello', this.players[0]);
        this.joinTimer = setTimeout(() => {
          if (this.room === code && !this.hostId) {
            this.disconnected(
              this.quality === 'device'
                ? 'No room in this browser. For another device, ask the host for an Online invite link.'
                : 'The host did not respond. Check the code and keep the host lobby open.'
            );
          }
        }, 5200);
      }
    };
    if (this.quality === 'online') {
      renderScreen(
        'connecting',
        `<div class="confirm"><small>Online · ${code}</small>
        <h2 role="status">${owner ? 'Creating room' : 'Joining room'}…</h2>
        <div>${go('leave-room', 'Cancel', 'back', 'outline')}</div></div>`
      );
      this.port = onlinePort(code, owner, opened);
    } else if (onDevice) {
      if (!window.BroadcastChannel) {
        this.close();
        toast('Use the LAN edition in this browser.');
        return;
      }
      this.port = new BroadcastChannel('rift-kingdom-' + gameOptions.rulesVersion + '-' + code);
      this.port.onmessage = e => this.receive(e.data);
      opened();
    } else {
      this.port = lanPort('/rooms/' + code + '/' + this.id, opened);
      if (owner)
        fetch('/invite')
          .then(r => (r.ok ? r.text() : ''))
          .then(origin => {
            if (!/^http:\/\/[0-9.]+:\d+$/.test(origin)) return;
            this.origin = origin;
            if ($('invite')) $('invite').value = this.invite;
          })
          .catch(() => {});
    }
  },
  broadcast(type, data = {}) {
    this.port?.postMessage({ type, from: this.id, ...data });
  },
  share() {
    this.broadcast('lobby', { options: this.options, players: this.players });
    renderScreen('lobby', '', screenPage === 'lobby');
  },
  changeSlot(key, value) {
    if (this.owner) this.assign(this.players[0], key, value);
    else this.broadcast('pick', { key, value });
  },
  assign(player, key, value) {
    if (key === 'seat') {
      if (!this.seats.includes(value) || this.players.some(p => p.seat === value)) return;
    } else if (key === 'ready') value = !!value;
    else if (key === 'side') {
      if (!Number.isInteger(value) || !factions[value]) return;
    } else if (key === 'commander') {
      if (![0, 1, 2].includes(value)) return;
    } else if (key === 'color') {
      if (!Number.isInteger(value) || !armyPalette[value] || this.players.some(p => p.color === value)) return;
    } else return;
    player[key] = value;
    if (key !== 'ready' && player.id !== this.hostId) player.ready = false;
    this.share();
  },
  receive(msg) {
    if (!msg || !this.room || this.id === msg.from) return;
    if (this.quality === 'online') {
      if (['lobby', 'begin'].includes(msg.type) && !roomProtocol.lobby(msg, this.id))
        return this.disconnected('Incompatible match settings. Have everyone refresh the game and rejoin.');
      if (msg.type === 'frames' && (!this.active || !roomProtocol.frames(msg, this.until, game)))
        return this.disconnected('Match fell out of sync.');
    }
    const p = this.players.find(a => a.id === msg.from);
    if (this.owner) {
      if (msg.type === 'hello') {
        if (this.active || this.players.length >= this.size) {
          this.broadcast('reject', {
            target: msg.from,
            reason: this.active ? 'This match has started.' : 'This room is full.',
          });
          return;
        }
        const seat = this.seats.find(id => !this.players.some(a => a.seat === id));
        if (!p)
          this.players.push({
            id: msg.from,
            seat,
            ready: false,
            color: roomColors(this)[seat],
            name:
              String(msg.name || '')
                .trim()
                .slice(0, 20) || 'Commander',
            side: Number.isInteger(msg.side) && factions[msg.side] ? msg.side : 0,
            commander: [0, 1, 2].includes(msg.commander) ? msg.commander : 0,
          });
        this.share();
        return;
      }
      if (!p) return;
      if (msg.type === 'pick' && !this.active) this.assign(p, msg.key, msg.value);
      if (msg.type === 'order' && this.active && !game.result && (this.quality !== 'online' || msg.target === this.id))
        this.apply(p.seat, msg.cmd);
    }
    if (msg.type === 'reject' && msg.target === this.id && !this.hostId) {
      this.close();
      renderScreen('multiplayer');
      toast(msg.reason);
      return;
    }
    if (
      msg.type === 'lobby' &&
      !this.active &&
      (!this.hostId || this.hostId === msg.from) &&
      msg.players.some(a => a.id === this.id)
    ) {
      clearTimeout(this.joinTimer);
      this.hostId = msg.from;
      this.players = msg.players;
      this.options = msg.options;
      renderScreen('lobby', '', screenPage === 'lobby');
    }
    if (msg.type === 'bye' && p) {
      if (
        this.active &&
        p.id === this.hostId &&
        Number.isSafeInteger(msg.until) &&
        msg.until > this.until &&
        msg.until <= game.frame + 800
      )
        this.until = msg.until;
      this.depart(p);
      return;
    }
    if (msg.type === 'chat' && p) {
      const text = String(msg.text).slice(0, 150);
      if (this.active) chatLine(p.name, text);
      else lobbyLine(p.name, text);
    }
    if (msg.from !== this.hostId) return;
    if (msg.type === 'begin' && !this.active) {
      this.players = msg.players;
      this.start(msg.options);
    }
    if (msg.type === 'frames' && this.active && !game.result) {
      if (msg.until < this.until) return;
      this.until = msg.until;
      this.lastHostFrame = performance.now();
      this.inputs.push(...msg.inputs);
      for (const [frame, id, cmd] of msg.inputs) {
        if (id === seat && this.quality === 'online') this.orders.shift();
        groupLog.push([frame, cmd, id]);
      }
      if (msg.state) {
        // The host periodically corrects clock drift and browser math differences.
        game.importState(msg.state);
        this.inputs = [];
      }
      if (game.result) endGame();
    }
    if (msg.type === 'error' && msg.target === this.id) failure(msg.text);
  },
  launch() {
    if (!this.owner || this.players.length < 2 || this.active) return;
    const o = {
      ...this.options,
      humans: [],
      sides: [],
      leaders: [],
      names: [],
      colors: roomColors(this),
      seed: Math.floor(Math.random() * 2 ** 31) + 1,
    };
    for (const p of this.players) {
      o.humans.push(p.seat);
      o.sides[p.seat] = p.side;
      o.leaders[p.seat] = p.commander;
      o.names[p.seat] = p.name;
    }
    o.side = o.sides[0] ?? o.side;
    if (this.start(o)) this.broadcast('begin', { options: o, players: this.players });
  },
  start(opts) {
    this.options = opts;
    this.active = true;
    this.inputs = [];
    this.orders = [];
    this.lastHostFrame = performance.now();
    this.until = 0;
    const local = this.players.find(p => p.id === this.id);
    if (!beginGame(opts, null, null, local.seat)) {
      this.active = false;
      if (!this.owner) this.leave();
      return false;
    }
    this.lastFrameAt = performance.now();
    this.background = setInterval(() => {
      if (!document.hidden || !game || game.result || !this.active) return;
      const now = performance.now(),
        elapsed = clamp(Math.floor((now - this.lastFrameAt) / 50), 0, 40);
      for (let i = 0; i < elapsed && !game.result; i++) this.advance();
      if (game.result) endGame();
    }, 200);
    return true;
  },
  sendCommand(cmd) {
    if (cmd.ids?.length > MAX_CAP + 12) cmd.ids = cmd.ids.slice(0, MAX_CAP + 12);
    if (this.quality === 'online' && !roomProtocol.command(cmd)) return failure('Order unavailable online.');
    if (this.owner) this.apply(seat, cmd);
    else {
      if (this.quality === 'online') {
        if (this.orders.length >= 12) return failure('Waiting for the host to confirm orders.');
        this.orders.push(cmd);
      }
      this.broadcast('order', { cmd, target: this.hostId });
    }
  },
  record(id, cmd) {
    this.inputs.push([game.frame, id, cmd]);
    groupLog.push([game.frame, cmd, id]);
  },
  apply(id, cmd) {
    if (!cmd || cmd.act === 'takeover' || !Number.isInteger(id)) return;
    if (this.quality === 'online' && (!roomProtocol.command(cmd) || this.inputs.length >= 61)) return;
    const err = game.command(id, cmd);
    this.record(id, cmd);
    if (err) {
      if (id === seat) failure(err);
      else this.broadcast('error', { target: this.players.find(p => p.seat === id)?.id, text: err });
    }
  },
  clientTick() {
    while (this.inputs.length && this.inputs[0][0] <= game.frame) {
      const [, id, cmd] = this.inputs.shift();
      if (cmd?.act === 'takeover') game.teams[id].human = false;
      else game.command(id, cmd);
    }
    game.tick();
  },
  advance() {
    this.lastFrameAt = performance.now();
    if (!this.owner) {
      if (game.frame < this.until) {
        // Keep input and rendering responsive while replaying a long gap.
        do this.clientTick();
        while (game.frame < this.until - 3 && !game.result && performance.now() < this.lastFrameAt + 8);
      }
      return;
    }
    if (this.reconnecting) return;
    game.tick();
    if (game.frame % 2 === 0 || game.result) {
      const state = this.quality !== 'online' && (game.frame % 120 === 0 || game.result) ? game.exportState() : null;
      this.broadcast('frames', { until: game.frame, inputs: this.inputs.splice(0), state });
    }
  },
  depart(player) {
    this.players = this.players.filter(p => p !== player);
    const migrate = player.id === this.hostId;
    if (migrate) {
      this.hostId = this.players[0]?.id;
      if (this.owner && this.active) {
        while (game.frame < this.until && !game.result) this.clientTick();
        this.inputs = [];
      } else if (this.owner) this.players[0].ready = true;
    }
    if (this.active) {
      if (!game.result) {
        if (this.owner) {
          game.teams[player.seat].human = false;
          this.record(player.seat, { act: 'takeover' });
        }
        // A departing host may have received an order without publishing its tick.
        // Send only unconfirmed orders to the successor, addressed to that host.
        if (migrate) for (const cmd of this.orders.splice(0)) this.sendCommand(cmd);
        chatLine('System', player.name + ' left. Computer taking over.');
      }
    } else if (this.owner) this.share();
    else renderScreen('lobby');
  },
  disconnected(reason) {
    if (!this.room) return;
    const retry = !this.hostId && this.room;
    this.close();
    if (game) mainMenu();
    renderScreen('multiplayer');
    if (retry && reason) {
      $('room-code').value = retry;
      $('join-error').textContent = reason;
    } else toast(reason || 'Room connection lost. Check the LAN host.');
  },
  close() {
    clearTimeout(this.joinTimer);
    clearInterval(this.background);
    presence.reset();
    if (this.room) this.broadcast('bye');
    this.port?.close();
    this.port = null;
    this.ping = null;
    this.reconnecting = false;
    this.room = null;
    this.hostId = null;
    this.active = false;
    this.players = [];
  },
  leave() {
    this.close();
    renderScreen('multiplayer');
  },
  async copy() {
    const text = this.invite;
    try {
      await navigator.clipboard.writeText(text);
      toast('Invite copied');
    } catch {
      const input = $('invite');
      input.focus();
      input.select();
      if (document.execCommand?.('copy')) toast('Invite copied');
      else toast('Select and copy the invite.');
    }
  },
};

function networkScreen() {
  const code = inviteParts(location.hash)?.[2].toUpperCase() || '';
  const online = net.quality === 'online';
  return `${heading('Multiplayer', net.label)}<div class="shell-content net-screen">
    <section>
      ${supportsOnline ? segments('network', { online: 'Online', device: 'Same browser' }, net.quality) : ''}
      <small>Command identity</small><input id="nickname" aria-label="Commander name" maxlength="20" autocomplete="nickname" value="${escapeText(net.name)}">
      <div class="cap"><b>Create a match</b></div>
      <p>Challenge a friend, team up for a raid or fight a four-way battle.</p>
      ${regularButton('host', 'Host match', 'network')}
      <div class="cap"><b>Join a match</b></div>
      <div class="join-form"><input id="room-code" aria-label="Room code or invite link" maxlength="512" autocomplete="off" spellcheck="false" placeholder="Code or invite link" value="${code}">${regularButton('join-room', 'Join')}</div>
      <p id="join-error" role="alert"></p>
    </section>
    <section class="network-info">
      ${figure('mission 2', 780, 440)}<h3>${online ? 'Play across the world' : onDevice ? 'Play in another tab' : 'Invite your squad'}</h3>
      ${
        online
          ? '<p>Create a room and send the invite link. Friends can join from another device or network in their browser.</p><p>Up to four players. Anyone with the code can join before launch. Keep your tab open during the match.</p>'
          : onDevice
            ? `<p>Use the same browser profile on this device. Open a second tab and enter the room code.</p>
        <p>For separate devices, ${supportsOnline ? 'choose Online above' : '<a href="https://davidhu.io/rift-kingdom/" target="_blank" rel="noopener noreferrer">play online</a>'} or <a href="https://github.com/davidhu2000/rift-kingdom#play-on-a-trusted-local-network" target="_blank" rel="noopener noreferrer">set up the LAN edition</a> for a trusted local network.</p>`
            : '<p>Share the room link with players on the same network. Leave the LAN server running during the match. The host chooses the battlefield and rules. Every player picks their own faction.</p>'
      }
    </section></div>`;
}
function colorPicker(me) {
  const swatches = armyPalette
    .map(([name, color], i) => {
      const chosen = me.color === i,
        taken = net.players.find(p => p !== me && p.color === i),
        label = taken ? name + ' · Taken by ' + escapeText(taken.name) : name;
      return `<button data-choose="roomColor" data-value="${i}" style="--swatch:${color}"
        title="${label}" aria-label="${label}" aria-pressed="${chosen}" ${taken ? 'disabled' : ''}>
        ${chosen ? icon('check') : taken ? icon('lock') : ''}</button>`;
    })
    .join('');
  const [name, color] = armyPalette[me.color];
  return `<div class="army-colors" role="group" aria-label="Army color">
    <small>Your color <b style="color:${color}">${name}</b></small>${swatches}</div>`;
}
function lobbyScreen() {
  const me = net.players.find(p => p.id === net.id),
    o = net.options;
  const url = net.invite,
    arena = arenaFor(o),
    colors = roomColors(net),
    teams = o.format === 'teams';
  const spots = net.seats
    .map((id, i) => {
      const p = net.players.find(a => a.seat === id);
      const [name, color] = armyPalette[colors[id]];
      const label = teams ? (id % 2 ? 'B' : 'A') : pad(i + 1);
      const army = o.armies?.[id];
      const alternate = army?.captain == null ? 'Computer' : cast[army.captain][0];
      const state = p?.id === net.hostId ? 'Host' : p?.ready ? 'Ready' : 'Choosing';
      return (
        `<div class="${p === me ? 'current' : ''}" style="--swatch:${color}">
        <span title="${name}" aria-label="${label} · ${name}">${label}</span>` +
        (p
          ? '<b>' +
            escapeText(p.name) +
            (p === me ? ' · You' : '') +
            `</b><span title="${factions[p.side].name}">${teamMark(p.side)}` +
            cast[p.side * 3 + p.commander][0] +
            '</span><small class="' +
            (p.ready ? 'check-in' : '') +
            '">' +
            state +
            '</small>'
          : '<b>' +
            alternate +
            '</b><span>' +
            modes[army?.difficulty || o.difficulty].label +
            ' AI</span>' +
            go('sit-' + id, 'Take seat', 'next')) +
        '</div>'
      );
    })
    .join('');
  return `${heading('Match lobby', rulesets[o.mode][0])}
  <div class="shell-content net-screen lobby">
    <section>
      <div class="cap"><b>${net.label} · Room code</b><h3 class="code">${net.room}</h3></div>
      ${
        staticSite && net.quality === 'device'
          ? `<div class="local-room"><p>This code only works in this browser. <a href="#local=${net.room}" target="_blank" rel="noopener">Open another tab</a></p>
          ${supportsOnline && net.owner && net.players.length === 1 ? go('take-online', 'Take room online', 'network', 'outline') : ''}</div>`
          : `<div class="join-form"><input id="invite" readonly aria-label="Invite" value="${escapeText(url)}">${go('copy-code', onDevice && !staticSite ? 'Copy' : 'Copy link', 'copy', 'outline')}</div>`
      }
      <div class="cap"><b>Commanders</b><small>${net.players.length} / ${net.size}</small></div>
      <div class="players">${spots}</div>
      <p>${teams && !cooperative(o.mode) ? 'Take an A or B seat to pick a team. ' : ''}${net.size > 2 ? 'Empty seats use the host’s army settings.' : ''}</p>
      <div class="room-comms"><div id="lobby-chat" role="log" aria-label="Room chat">${lobbyMessages()}</div>
      <form class="join-form" id="room-form"><input id="lobby-input" placeholder="Message the room" aria-label="Room message" maxlength="150" autocomplete="off" value="${escapeText(net.draft)}"><button type="submit" aria-label="Send message">${icon('next')}</button></form></div>
      <div class="join-form">${go('leave-room', 'Leave', 'exit', 'outline')}${net.owner ? go('launch-room', 'Start battle', 'play', 'cta', net.players.length < 2) : go('ready-room', me.ready ? 'Ready · Undo' : 'Ready', 'check', me.ready ? 'outline checked' : 'cta')}</div>
    </section><section class="network-info">
      <div class="room-map">${figure(o.map, 815, 385)}<h3>${escapeText(arena.name)}</h3></div>
      <p>${rulesets[o.mode][1]}</p>
      ${colorPicker(me)}
      <small>Your faction</small>
      <div style="--team:${factions[me.side].color}">${factionPicker('roomSide', me.side)}</div>
      ${commanderPicker(me.side, me.commander, 'roomCommander', colors[me.seat])}</section>
  </div>`;
}
function lobbyMessages() {
  return (
    net.lobbyChat.map(([n, m]) => '<p><b>' + escapeText(n) + '</b> ' + escapeText(m) + '</p>').join('') ||
    '<p>Room chat</p>'
  );
}
function lobbyLine(name, text) {
  net.lobbyChat.push([name, text]);
  if (net.lobbyChat.length > 18) net.lobbyChat.shift();
  const box = $('lobby-chat');
  if (box) {
    box.innerHTML = lobbyMessages();
    box.scrollTop = box.scrollHeight;
  }
}
document.addEventListener('input', e => {
  if (e.target.id === 'lobby-input') net.draft = e.target.value;
  if (e.target.id === 'room-code') $('join-error').textContent = '';
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'room-form') return;
  e.preventDefault();
  const input = $('lobby-input'),
    text = input.value.trim();
  if (!text) return;
  net.broadcast('chat', { text });
  lobbyLine('You', text);
  input.value = net.draft = '';
  input.focus();
});
function chatLine(name, text) {
  const line = document.createElement('p');
  line.textContent = name + ' · ' + text;
  $('chat-log').append(line);
  if ($('chat-log').childElementCount > 5) $('chat-log').firstChild.remove();
  setTimeout(() => line.remove(), 12000);
}
function showChat() {
  $('chat-form').hidden = false;
  $('chat-input').focus();
}
$('chat').onclick = showChat;
$('chat-form').onsubmit = e => {
  e.preventDefault();
  const text = $('chat-input').value.trim();
  if (net.active && text) {
    net.broadcast('chat', { text });
    chatLine('You', text);
  }
  $('chat-input').value = '';
  $('chat-form').hidden = true;
};
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'room-code') net.join();
  if (e.key === 'Escape' && e.target.id === 'chat-input') {
    $('chat-form').hidden = true;
    $('chat-input').blur();
  }
});
window.addEventListener('pagehide', () => net.close());
