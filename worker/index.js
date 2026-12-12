import { DurableObject } from 'cloudflare:workers';

const code = /^[A-HJKMNP-Z2-9]{6}$/;
const id = /^[A-HJKMNP-Z2-9]{16}$/;
const ticket = /^[A-HJKMNP-Z2-9]{32}$/;
const origins = ['https://davidhu.io', 'https://www.davidhu.io', 'https://riftline-rooms.davidhu.workers.dev'];

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/health') return Response.json({ service: 'riftline-rooms', protocol: 1 });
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
export class RiftlineRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.members = new Map();
    this.pending = new Map();
    const sockets = ctx.getWebSockets().map(ws => [ws, ws.deserializeAttachment()]);
    for (const [ws, seat] of sockets.filter(([, s]) => s).sort((a, b) => a[1].index - b[1].index)) this.add(ws, seat);
  }

  get host() {
    return this.members.values().next().value;
  }

  add(ws, seat) {
    const user = { ws, seat, history: [], bytes: 0 };
    this.members.set(seat.id, user);
    return user;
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
          side: msg.side === 1 ? 1 : 0,
          commander: [0, 1, 2].includes(msg.commander) ? msg.commander : 0,
        });
    }
    ws.serializeAttachment(user.seat);
    ws.send(JSON.stringify({ welcome: true, ack: user.seat.received }));
    const first = user.seat.sent - user.history.length;
    for (const body of user.history.slice(msg.after - first)) ws.send(body);
  }

  deliver(user, data) {
    const body = JSON.stringify({ n: ++user.seat.sent, data });
    user.history.push(body);
    user.bytes += body.length;
    while (user.history.length > 200 || user.bytes > 512 * 1024) user.bytes -= user.history.shift().length;
    if (!user.ws) return;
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
    if (msg.n !== seat.received + 1 || !msg.data) return refuse(ws, 'Out of sequence.');
    const data = msg.data;
    if (data.type === 'bye') return this.leave(user);
    const host = this.host;
    const fromHost = user === host;
    const allowed = fromHost ? ['lobby', 'begin', 'frames', 'reject', 'error'] : ['pick', 'order'];
    if (data.type !== 'chat' && !allowed.includes(data.type)) return refuse(ws, 'Invalid participant role.');
    if (!fromHost && raw.length > 8192) return refuse(ws, 'Order too large.');
    seat.received++;
    if (data.type === 'begin') {
      if (seat.started || !Array.isArray(data.players)) return refuse(ws, 'Invalid start.');
      for (const peer of this.members.values()) {
        if (!data.players.some(p => p?.id === peer.seat.id)) {
          if (peer === host) return refuse(ws, 'Invalid host.');
          this.leave(peer, 'This match has started.');
        } else peer.seat.started = true;
      }
    }
    ws.serializeAttachment(seat);
    ws.send(JSON.stringify({ ack: seat.received }));
    if (data.type === 'chat') {
      if (++user.chats > 4 || typeof data.text !== 'string') return;
      data.text = data.text.slice(0, 150);
    }
    data.from = seat.id;
    if (!fromHost && data.type !== 'chat') return this.deliver(host, data);
    for (const peer of this.members.values()) {
      if (peer !== user && (!['reject', 'error'].includes(data.type) || data.target === peer.seat.id))
        this.deliver(peer, data);
    }
  }

  leave(user, reason = 'Left room.') {
    if (!this.members.delete(user.seat.id)) return;
    clearTimeout(user.expiry);
    user.ws?.close(4000, reason);
    for (const peer of this.members.values()) this.deliver(peer, { type: 'bye', from: user.seat.id });
  }

  webSocketClose(ws) {
    clearTimeout(this.pending.get(ws));
    this.pending.delete(ws);
    const user = this.members.get(ws.deserializeAttachment()?.id);
    if (user?.ws !== ws) return;
    user.ws = null;
    user.expiry = setTimeout(() => this.leave(user), 12000);
  }

  webSocketError(ws) {
    this.webSocketClose(ws);
  }
}
