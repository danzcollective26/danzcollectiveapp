// Conexión en estrella: una persona abre la mesa (y calcula la partida) y se le unen hasta tres.
//  - dentro de Claude: la "sala" de la propia página
//  - en una web normal: conexión directa entre navegadores (WebRTC con PeerJS)
// open(code, host, on) -> { me(), send(obj), close() }
// on: { join(id), leave(id), data(id, obj), fail(motivo) }. Para quien se une, solo existe el id 'host'.
export const IN_CLAUDE = typeof window.claude?.use === 'function';
const PREFIX = 'futbolin-pena-2-', MAX = 3;
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => ABC[n % 32]).join('');
export const cleanCode = (s) => String(s).split(/#|[?&]sala=/).pop() // vale pegar el enlace entero
 .toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
export const open = (code, host, on) => (IN_CLAUDE ? viaRoom : viaPeer)(code, host, on);

async function viaRoom(code, host, on) {
  const lobby = await window.claude.use('room');
  if (!lobby) { on.fail('off'); return null; }
  let room;
  try { room = await lobby.join('mesa-' + code.toLowerCase()); } catch { on.fail('off'); return null; }
  const seen = new Map(); let closed = false, boss = null; // seen: última marca de tiempo de cada uno
  await room.presence({ role: host ? 'h' : 'g' }).catch(() => {});
  room.onPeers(({ peers }) => {
    if (closed) return;
    for (const id of [...seen.keys()]) if (!peers.some((p) => p.peer === id)) { seen.delete(id); if (id === boss) boss = null; on.leave(host ? id : 'host'); }
    for (const p of peers) {
      const d = p.presence; if (p.sameTab || d.role !== (host ? 'g' : 'h')) continue;
      if (!host && boss && boss !== p.peer) { if (d.m?.t === undefined || seen.get(p.peer) === d.m.t) continue; }
      if (!seen.has(p.peer)) { seen.set(p.peer, -1); if (!host) boss = p.peer; on.join(host ? p.peer : 'host'); }
      if (d.m && d.m.t !== seen.get(p.peer)) { seen.set(p.peer, d.m.t); if (!host) boss = p.peer; on.data(host ? p.peer : 'host', d.m); }
    }
  }, () => on.fail('off'));
  return {
    me: () => room.peers().find((p) => p.sameTab)?.peer,
    send(m) { if (!closed) room.presence({ m }).catch(() => {}); },
    close() { closed = true; room.leave().catch(() => {}); },
  };
}

function script(src) {
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
}
async function viaPeer(code, host, on) {
  try { if (!window.Peer) await script('lib/peerjs.min.js'); } catch { on.fail('off'); return null; }
  const links = new Map(); let closed = false, tries = 0, timer = 0;
  const peer = new window.Peer(host ? PREFIX + code : undefined, window.PEER_OPTS);
  const wire = (c, id) => {
    c.on('open', () => { clearTimeout(timer); tries = 0; links.set(id, c); on.join(id); });
    c.on('data', (d) => { if (!closed && d && links.get(id) === c) on.data(id, d); });
    c.on('close', () => { if (closed || links.get(id) !== c) return; links.delete(id); on.leave(id); if (!host) retry(); });
  };
  const dial = () => {
    if (closed || links.size) return;
    wire(peer.connect(PREFIX + code, { reliable: false, serialization: 'json' }), 'host');
    clearTimeout(timer); timer = setTimeout(() => { if (!links.size) retry(); }, 8000);
  };
  const retry = () => { if (closed) return; if (++tries > 9) return on.fail('none'); clearTimeout(timer); timer = setTimeout(dial, 1500); };
  peer.on('open', () => { if (!host) dial(); });
  peer.on('connection', (c) => { if (host && links.size < MAX + 2) wire(c, 'p-' + c.peer); else c.on('open', () => c.close()); });
  peer.on('error', (e) => {
    if (closed || links.size) return;
    if (e.type === 'peer-unavailable') retry();
    else if (e.type === 'browser-incompatible') on.fail('off');
    else if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) on.fail('net');
  });
  // Al salir a WhatsApp a mandar el enlace, el móvil puede cortar la conexión con el servidor de encuentros.
  const wake = () => { if (!document.hidden && peer.disconnected && !peer.destroyed) peer.reconnect(); };
  document.addEventListener('visibilitychange', wake);
  return {
    me: () => 'p-' + peer.id, // con prefijo: nadie puede hacerse pasar por 'host'
    send(m) { for (const c of links.values()) if (c.open && (c.dataChannel?.bufferedAmount ?? 0) < 20000) c.send(m); },
    close() { closed = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); peer.destroy(); },
  };
}
