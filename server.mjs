// Run beside RiftKingdom.html, or from a checkout after "node export.mjs".
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const standalone = join(dir, 'RiftKingdom.html');
const path = existsSync(standalone) ? standalone : join(dir, 'dist', 'RiftKingdom.html');
if (!existsSync(path)) throw Error('Place RiftKingdom.html next to server.mjs or run node export.mjs first.');
const html = readFileSync(path);
const port = Number(process.env.PORT) || 8765;
const network = Object.values(networkInterfaces())
  .flat()
  .filter(a => a.family === 'IPv4' && !a.internal);
const rooms = new Map();

// Hold a short, bounded history per recipient. A reconnect names the last
// complete event it processed, even if its old stream ended mid-message.
function deliver(peer, n, body) {
  peer.stream?.write('id: ' + n + '\ndata: ' + body + '\n\n');
}
function relay(room, id, body) {
  for (const [user, peer] of room) {
    if (user === id) continue;
    peer.history.push(body);
    peer.size += body.length;
    while (peer.history.length > 160 || peer.size > 3000000) peer.size -= peer.history.shift().length;
    deliver(peer, ++peer.sent, body);
  }
}
function leave(room, code, id, peer) {
  if (room.get(id) !== peer) return;
  room.delete(id);
  clearTimeout(peer.expiry);
  peer.stream?.end();
  if (!room.size) rooms.delete(code);
  else relay(room, id, JSON.stringify({ type: 'bye', from: id }));
}
const server = createServer(async (req, res) => {
  function answer(status, text = '') {
    res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(text);
  }
  if (req.method === 'GET' && (req.url === '/' || req.url === '/RiftKingdom.html')) {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': html.length,
      'Cache-Control': 'no-cache',
    });
    res.end(html);
    return;
  }
  if (req.method === 'GET' && req.url === '/invite') {
    const local = ['127.0.0.1', 'localhost'].includes(req.headers.host?.split(':')[0]);
    return answer(200, local && !process.env.HOST && network.length ? 'http://' + network[0].address + ':' + port : '');
  }
  const route = /^\/rooms\/([A-Z2-9]{6})\/([A-Z2-9]{16})(?:\?after=(\d+))?$/.exec(req.url);
  if (!route) return answer(404);
  if (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host) return answer(403);
  const [, code, id, after] = route;
  const room = rooms.get(code) || new Map();
  const peer = room.get(id) || { sent: 0, received: 0, history: [], size: 0 };
  if (req.method === 'GET') {
    if (!room.has(id) && after != null) return answer(409);
    if ((!room.has(id) && room.size >= 6) || (rooms.size >= 32 && !rooms.has(code))) return answer(429);
    const cursor = Number(after || 0),
      first = peer.sent - peer.history.length;
    if (cursor < first || cursor > peer.sent) return answer(409);
    clearTimeout(peer.expiry);
    rooms.set(code, room);
    room.set(id, peer);
    const old = peer.stream;
    peer.stream = res;
    old?.end();
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write(': ready\n\n');
    for (let n = cursor + 1; n <= peer.sent; n++) deliver(peer, n, peer.history[n - first - 1]);
    const heartbeat = setInterval(() => res.write('event: pulse\ndata: 1\n\n'), 8000);
    res.on('close', () => {
      clearInterval(heartbeat);
      if (room.get(id) !== peer || peer.stream !== res) return;
      peer.stream = null;
      peer.expiry = setTimeout(() => leave(room, code, id, peer), 5000);
    });
    return;
  }
  if (req.method !== 'POST' || !room.has(id)) return answer(403);
  try {
    req.setEncoding('utf8');
    let text = '';
    for await (const chunk of req) {
      text += chunk;
      if (text.length > 2000000) return answer(413);
    }
    const { seq, ...data } = JSON.parse(text);
    if (room.get(id) !== peer || !Number.isSafeInteger(seq)) return answer(400);
    // Serialized senders retry the same sequence after a lost HTTP response.
    if (seq <= peer.received) return answer(204);
    if (seq !== peer.received + 1) return answer(409);
    peer.received = seq;
    if (data.type === 'bye') leave(room, code, id, peer);
    else relay(room, id, JSON.stringify({ ...data, from: id }));
    answer(204);
  } catch {
    answer(400);
  }
});
server.listen(port, process.env.HOST || '0.0.0.0', () => {
  console.log('Rift Kingdom is ready. Use only on a trusted local network. Press Ctrl+C to stop.');
  console.log('On this computer    http://127.0.0.1:' + port);
  if (!process.env.HOST)
    for (const address of network) console.log('On other devices    http://' + address.address + ':' + port);
});
