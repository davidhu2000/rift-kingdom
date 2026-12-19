import { DurableObject } from 'cloudflare:workers';

const code = /^[A-HJKMNP-Z2-9]{6}$/;
const id = /^[A-HJKMNP-Z2-9]{16}$/;
const ticket = /^[A-HJKMNP-Z2-9]{32}$/;
const origins = ['https://davidhu.io', 'https://www.davidhu.io', 'https://rift-kingdom.davidhu.workers.dev'];
const reconnectWindow = 30000;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/health') return Response.json({ service: 'rift-kingdom', protocol: 1 });
    const room = url.pathname.split('/')[2];
    if (url.pathname !== '/v1/' + room || !code.test(room)) return new Response('Room not found', { status: 404 });
    const origin = request.headers.get('Origin');
    const local =
      ['localhost', '127.0.0.1'].includes(url.hostname) && /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
    if (!local && !origins.includes(origin)) return new Response('Unsupported origin', { status: 403 });
    if (request.method !== 'GET' || request.headers.get('Upgrade') !== 'websocket')
      return new Response('WebSocket required', { status: 426 });
    const { success } = await env.CONNECTIONS.limit({ key: request.headers.get('CF-Connecting-IP') || 'local' });
    if (!success) return new Response('Try again later', { status: 429 });
    return env.ROOMS.getByName(room).fetch(request);
  },
};

function refuse(ws, reason) {
  ws.close(4000, reason);
}

// One object per invitation. Only the private handshake carries the reconnect
// ticket. Peers never see another player's ticket or choose a sender identity.
export class RiftKingdomRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.members = new Map();
    this.pending = new Map();
    const sockets = ctx.getWebSockets().map(ws => [ws, ws.deserializeAttachment()]);
    const saved = ctx.storage.kv.get('room');
    if (saved) {
      // A runtime restart can disconnect every WebSocket at once. Restore seats
      // in host order before accepting any reconnects, even if a guest is first.
      for (const { seat, history } of saved) {
        const ws = sockets.find(([, s]) => s?.id === seat.id)?.[0];
        const user = this.add(ws, seat, history);
        if (!ws) this.hold(user);
      }
    } else {
      // Sockets that hibernated before the first checkpoint-capable deployment.
      for (const [ws, seat] of sockets.filter(([, s]) => s).sort((a, b) => a[1].index - b[1].index)) this.add(ws, seat);
    }
  }

  get host() {
    return this.members.values().next().value;
  }

  add(ws, seat, history = []) {
    const user = { ws, seat, history, bytes: history.reduce((sum, body) => sum + body.length, 0) };
    this.members.set(seat.id, user);
    return user;
  }

  hold(user) {
    user.ws = null;
    user.expiry = setTimeout(() => this.leave(user), reconnectWindow);
  }

  save() {
    const storage = this.ctx.storage;
    if (!this.members.size) {
      storage.kv.delete('room');
      storage.deleteAlarm();
      return;
    }
    // Only reliable events enter the journal. Clock-only updates bypass it.
    storage.kv.put(
      'room',
      Array.from(this.members.values(), ({ seat, history }) => ({ seat, history }))
    );
  }

  alarm() {
    // A room with no surviving clients also expires after an unclean shutdown.
    if (this.members.size) return this.ctx.storage.setAlarm(Date.now() + 300000);
  }

  fetch() {
    if (this.pending.size >= 6) return new Response('Room busy', { status: 429 });
    const [client, ws] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(ws);
    this.pending.set(
      ws,
      setTimeout(() => refuse(ws, 'Connection timed out.'), 5000)
    );
    return new Response(null, { status: 101, webSocket: client });
  }

  connect(ws, msg) {
    clearTimeout(this.pending.get(ws));
    this.pending.delete(ws);
    if (
      typeof msg.id !== 'string' ||
      typeof msg.ticket !== 'string' ||
      !id.test(msg.id) ||
      !ticket.test(msg.ticket) ||
      !Number.isSafeInteger(msg.after)
    )
      return refuse(ws, 'Invalid invitation.');
    let user = this.members.get(msg.id);
    const host = this.host;
    if (user) {
      const { seat, history } = user;
      if (seat.ticket !== msg.ticket || msg.after < seat.sent - history.length || msg.after > seat.sent)
        return refuse(ws, 'Seat expired. Rejoin from the lobby.');
      clearTimeout(user.expiry);
      const old = user.ws;
      user.ws = ws;
      old?.close(4001, 'Reconnected');
    } else {
      if (msg.resume || msg.after !== 0) return refuse(ws, 'Your connection expired.');
      if (msg.create && host) return refuse(ws, 'Code in use. Create a new room.');
      if (!msg.create && !host)
        return refuse(ws, 'No online room found. Ask the host to choose Online and send the full invite link.');
      if (host?.seat.started) return refuse(ws, 'This match has started.');
      if (host && this.members.size >= host.seat.capacity) return refuse(ws, 'This room is full.');
      user = this.add(ws, {
        id: msg.id,
        ticket: msg.ticket,
        sent: 0,
        received: 0,
        started: false,
        clock: msg.clock === true,
        capacity: host?.seat.capacity ?? (msg.capacity === 4 ? 4 : 2),
        index: (Array.from(this.members.values()).at(-1)?.seat.index ?? -1) + 1,
      });
      // Admit guests in connection order so everyone picks the same next host,
      // even when two friends join or reconnect at almost the same time.
      if (host)
        this.deliver(host, {
          type: 'hello',
          from: msg.id,
          name: typeof msg.name === 'string' ? msg.name.slice(0, 20) : '',
          side: [1, 2].includes(msg.side) ? msg.side : 0,
          commander: [0, 1, 2].includes(msg.commander) ? msg.commander : 0,
        });
      if (!host) this.ctx.storage.setAlarm(Date.now() + 300000);
      this.save();
    }
    ws.serializeAttachment(user.seat);
    ws.send(JSON.stringify({ welcome: true, ack: user.seat.received, clock: user.seat.clock }));
    const first = user.seat.sent - user.history.length;
    for (const body of user.history.slice(msg.after - first)) ws.send(body);
  }

  deliver(user, data) {
    const body = JSON.stringify({ n: ++user.seat.sent, data });
    // Keep the sequence position without writing chat text to storage.
    const saved = data.type === 'chat' ? JSON.stringify({ n: user.seat.sent, data: { type: 'skip' } }) : body;
    user.history.push(saved);
    user.bytes += saved.length;
    while (user.history.length > 400 || user.bytes > 128 * 1024) user.bytes -= user.history.shift().length;
    if (user.ws?.readyState !== WebSocket.OPEN) return;
    user.ws.serializeAttachment(user.seat);
    user.ws.send(body);
  }

  webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 65536) return refuse(ws, 'Room message too large.');
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return refuse(ws, 'Invalid message.');
    }
    if (!msg || typeof msg !== 'object') return refuse(ws, 'Invalid message.');
    if (this.pending.has(ws)) return this.connect(ws, msg);
    const user = this.members.get(ws.deserializeAttachment()?.id);
    if (user?.ws !== ws) return;
    const { seat } = user;
    const now = Date.now();
    if (!user.window || now - user.window >= 1000) {
      user.window = now;
      user.count = user.volume = user.chats = 0;
    }
    if (++user.count > 60 || (user.volume += raw.length) > 256 * 1024) return refuse(ws, 'Too many messages.');
    if (Number.isFinite(msg.ping)) return ws.send(JSON.stringify({ pong: msg.ping, ack: seat.received }));
    if (seat.clock && Number.isSafeInteger(msg.tick) && user === this.host && seat.started) {
      // Empty ticks are replaceable. A later tick covers the whole interval.
      seat.frame = msg.tick;
      const update = JSON.stringify({ tick: msg.tick, from: seat.id });
      let legacy = false;
      for (const peer of this.members.values()) {
        if (peer === user) continue;
        if (peer.seat.clock) {
          if (peer.ws?.readyState === WebSocket.OPEN) peer.ws.send(update);
        } else {
          legacy = true;
          this.deliver(peer, { type: 'frames', from: seat.id, until: msg.tick, inputs: [] });
        }
      }
      if (legacy) this.save();
      return ws.send(JSON.stringify({ ack: seat.received }));
    }
    if (msg.n !== seat.received + 1 || !msg.data) return refuse(ws, 'Out of sequence.');
    const data = msg.data;
    if (data.type === 'bye') return this.leave(user);
    const host = this.host;
    const fromHost = user === host;
    const allowed = fromHost ? ['lobby', 'begin', 'frames', 'reject', 'error'] : ['pick', 'order'];
    if (data.type !== 'chat' && !allowed.includes(data.type)) return refuse(ws, 'Invalid participant role.');
    if (!fromHost && raw.length > 8192) return refuse(ws, 'Order too large.');
    seat.received++;
    if (data.type === 'frames' && Number.isSafeInteger(data.until)) seat.frame = data.until;
    if (data.type === 'begin') {
      if (seat.started || !Array.isArray(data.players)) return refuse(ws, 'Invalid start.');
      for (const peer of this.members.values()) {
        if (!data.players.some(p => p?.id === peer.seat.id)) {
          if (peer === host) return refuse(ws, 'Invalid host.');
          this.leave(peer, 'This match has started.');
        } else peer.seat.started = true;
      }
    }
    if (data.type === 'chat') {
      if (++user.chats > 4 || typeof data.text !== 'string') return refuse(ws, 'Too many messages.');
      data.text = data.text.slice(0, 150);
    }
    data.from = seat.id;
    if (!fromHost && data.type !== 'chat') this.deliver(host, data);
    else {
      for (const peer of this.members.values()) {
        if (peer !== user && (!['reject', 'error'].includes(data.type) || data.target === peer.seat.id))
          this.deliver(peer, data);
      }
    }
    this.save();
    ws.serializeAttachment(seat);
    ws.send(JSON.stringify({ ack: seat.received }));
  }

  leave(user, reason = 'Left room.') {
    const until = user === this.host ? user.seat.frame : undefined;
    if (!this.members.delete(user.seat.id)) return;
    clearTimeout(user.expiry);
    user.ws?.close(4000, reason);
    for (const peer of this.members.values()) this.deliver(peer, { type: 'bye', from: user.seat.id, until });
    this.save();
  }

  webSocketClose(ws) {
    clearTimeout(this.pending.get(ws));
    this.pending.delete(ws);
    const user = this.members.get(ws.deserializeAttachment()?.id);
    if (user?.ws !== ws) return;
    this.hold(user);
  }

  webSocketError(ws) {
    this.webSocketClose(ws);
  }
}
