'use strict';

// The hosted game talks to one Cloudflare Durable Object per invitation.
// Local web builds use Wrangler. Offline files and the LAN server stay local.
const roomRelay = ['davidhu.io', 'www.davidhu.io', 'riftline-rooms.davidhu.workers.dev'].includes(location.hostname)
  ? 'wss://riftline-rooms.davidhu.workers.dev'
  : ['127.0.0.1', 'localhost'].includes(location.hostname)
    ? 'ws://127.0.0.1:8787'
    : '';

function onlinePort(code, create, opened) {
  const ticket = randomCode(32);
  const { name, side, commander } = net.players[0];
  const pending = new Map();
  let socket, retry, deadline, heartbeat, timeout;
  let sent = 0,
    received = 0,
    bytes = 0,
    clocks = 0,
    clock = false,
    attempts = 0,
    ready = false,
    joined = false,
    closed = false;

  function ping() {
    if (!ready) return;
    if (socket.readyState !== WebSocket.OPEN) return reconnect(socket);
    socket.send(JSON.stringify({ ping: performance.now() }));
    timeout = setTimeout(() => reconnect(socket), 6000);
  }
  function reconnect(ws) {
    if (closed || socket !== ws) return;
    ready = false;
    socket = null;
    clearTimeout(heartbeat);
    clearTimeout(timeout);
    ws.close();
    net.reconnecting = joined;
    deadline ??= setTimeout(() => net.disconnected('Could not reconnect. Your seat was released.'), 28000);
    retry = setTimeout(connect, Math.min(2500, 400 * 2 ** attempts++) + Math.random() * 200);
  }
  function connect() {
    const ws = (socket = new WebSocket(roomRelay + '/v1/' + code));
    ws.onopen = () => {
      if (ws !== socket) return;
      ws.send(
        JSON.stringify({
          id: net.id,
          ticket,
          clock: true,
          create,
          capacity: create ? net.size : undefined,
          resume: joined,
          after: received,
          name,
          side,
          commander,
        })
      );
    };
    ws.onclose = e => {
      if (closed || ws !== socket) return;
      if (e.code >= 4000) net.disconnected(e.reason);
      else reconnect(ws);
    };
    ws.onmessage = e => {
      if (closed || ws !== socket) return;
      const msg = JSON.parse(e.data);
      if (Number.isInteger(msg.ack)) {
        clocks = 0;
        for (const [n, body] of pending) {
          if (n > msg.ack) break;
          bytes -= body.length;
          pending.delete(n);
        }
      }
      if (msg.welcome) {
        clearTimeout(deadline);
        deadline = null;
        ready = true;
        attempts = 0;
        clock = msg.clock;
        net.reconnecting = false;
        // Replay only messages the room hadn't acknowledged before the drop.
        for (const body of pending.values()) ws.send(body);
        ping();
        if (!joined) {
          joined = true;
          opened();
        }
      } else if (Number.isFinite(msg.pong)) {
        clearTimeout(timeout);
        net.ping = Math.max(1, performance.now() - msg.pong);
        heartbeat = setTimeout(ping, net.active && !game?.result ? 3500 : 15000);
      } else if (Number.isSafeInteger(msg.tick)) {
        net.receive({ type: 'frames', from: msg.from, until: msg.tick, inputs: [] });
      } else if (msg.data) {
        if (msg.n !== received + 1) return net.disconnected('Room fell out of sync.');
        received = msg.n;
        net.receive(msg.data);
      }
    };
  }

  deadline = setTimeout(() => net.disconnected('Room server unavailable. Try again or choose Same browser.'), 8500);
  connect();
  return {
    postMessage(data) {
      if (closed) return;
      if (clock && data.type === 'frames' && !data.inputs.length && !game.result) {
        if (ready && socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ tick: data.until }));
        if (++clocks >= 20) reconnect(socket);
        return;
      }
      const body = JSON.stringify({ n: ++sent, data });
      pending.set(sent, body);
      bytes += body.length;
      if (pending.size > 200 || bytes > 512 * 1024) {
        if (data.type !== 'bye') net.disconnected('Room fell out of sync.');
        return;
      }
      if (!ready || socket.readyState !== WebSocket.OPEN) return;
      socket.send(body);
      // Two seconds without an acknowledgement. Pause before a replay burst
      // could exceed the room's rate limit or leave guests far behind.
      if (data.type === 'frames' && pending.size >= 20) reconnect(socket);
    },
    close() {
      closed = true;
      clearTimeout(retry);
      clearTimeout(deadline);
      clearTimeout(heartbeat);
      clearTimeout(timeout);
      socket?.close();
    },
  };
}
