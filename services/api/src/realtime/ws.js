const { WebSocketServer } = require('ws');

let wss = null;
const clients = new Set();

function initWebSocket(httpServer) {
  wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  wss.on('connection', (ws) => {
    const meta = { ws, channels: new Set(['global']), connectedAt: Date.now() };
    clients.add(meta);

    ws.send(
      JSON.stringify({
        type: 'CONNECTED',
        payload: { message: 'Nagpur Samadhan 360 Realtime Sync active', timestamp: new Date().toISOString() },
      })
    );

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'SUBSCRIBE' && Array.isArray(msg.channels)) {
          msg.channels.forEach((ch) => typeof ch === 'string' && meta.channels.add(ch));
        } else if (msg.type === 'UNSUBSCRIBE' && Array.isArray(msg.channels)) {
          msg.channels.forEach((ch) => meta.channels.delete(ch));
        } else if (msg.type === 'PING') {
          ws.send(JSON.stringify({ type: 'PONG', timestamp: Date.now() }));
        }
      } catch {
        // Ignore malformed messages
      }
    });

    ws.on('close', () => clients.delete(meta));
    ws.on('error', () => clients.delete(meta));
  });

  // Periodic keepalive ping
  const timer = setInterval(() => {
    for (const meta of clients) {
      if (meta.ws.readyState === 1) {
        meta.ws.ping();
      }
    }
  }, 25000);
  timer.unref();
  console.log('[WS] WebSocket hub mounted on /ws');
}

function broadcast(type, payload, targetChannels = ['global']) {
  if (!wss) return;
  const frame = JSON.stringify({ type, payload, timestamp: new Date().toISOString() });
  for (const meta of clients) {
    if (meta.ws.readyState !== 1) continue;
    if (targetChannels.includes('global') || targetChannels.some((ch) => meta.channels.has(ch))) {
      meta.ws.send(frame);
    }
  }
}

function getWsInfo() {
  return { activeConnections: clients.size };
}

module.exports = { initWebSocket, broadcast, getWsInfo };
