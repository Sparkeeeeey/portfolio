// One lobby for everyone, browser to browser (WebRTC through PeerJS). No game server.
// The first browser in claims a fixed name and passes messages between the others. If it leaves, someone else claims the name.
window.G = window.G || {};
{
const NAME = 'roundhill-arena-sparkeeeeey-v1', CONF = window.PEER_CONF || {}, me = 'u' + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
const wait = ms => new Promise(f => setTimeout(f, ms)), now = () => performance.now();
const others = new Map(); let mine = {}, seq = 0, view = null, up = false, hub = false, peer = null, links = new Map(), wire = null, heard = 0, round = 0, sendT = 0, fail = '';
const lobby = {
  connected: () => up, why: () => fail,
  peers() { return view || (view = [{ peer: me, sameTab: true, kind: 'viewer', presence: mine }, ...others.values()]); },
  async presence(patch) { mine = { ...mine }; for (const k in patch) if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; view = null; if (!sendT) sendT = setTimeout(() => { sendT = 0; share(); }, 0); },
  onPeers: () => () => {},
};
const tell = (c, m) => { try { if (c.open && !(c.dataChannel && c.dataChannel.bufferedAmount > 60000)) c.send(m); } catch {} };
const share = () => { const m = { t: 'p', id: me, n: ++seq, p: mine }; if (hub) links.forEach(l => l.id && tell(l.c, m)); else if (wire) tell(wire, m); };
function take(m) { // newest state wins: messages may arrive out of order
  if (typeof m.id !== 'string' || !/^u[0-9a-f]{12}$/.test(m.id) || m.id === me || !m.p || typeof m.p !== 'object' || !Number.isFinite(m.n)) return false;
  const o = others.get(m.id); if (o && m.n <= o.n) return false; if (!o && others.size > 24) return false;
  others.set(m.id, { peer: m.id, sameTab: false, kind: 'viewer', presence: m.p, n: m.n }); view = null; return true;
}
const forget = id => { if (others.delete(id)) view = null; };
function drop(l) { if (!links.delete(l.c.connectionId)) return; if (l.id) { forget(l.id); links.forEach(k => k.id && tell(k.c, { t: 'x', id: l.id })); } try { l.c.close(); } catch {} }
function accept(c) { // running the lobby
  const l = { c, id: '', at: now() }; links.set(c.connectionId, l);
  c.on('data', m => {
    l.at = now(); if (!m || typeof m !== 'object') return;
    if (m.t === 'hi' && !l.id && /^u[0-9a-f]{12}$/.test(m.id) && m.id !== me) { links.forEach(k => k !== l && k.id === m.id && drop(k)); l.id = m.id; tell(c, { t: 'ok' }); tell(c, { t: 'p', id: me, n: ++seq, p: mine }); others.forEach(o => o.peer !== l.id && tell(c, { t: 'p', id: o.peer, n: o.n, p: o.presence })); }
    else if (m.t === 'ping') tell(c, { t: 'pong' });
    else if (m.t === 'p' && l.id && m.id === l.id && take(m)) links.forEach(k => k !== l && k.id && tell(k.c, m));
  });
  c.on('close', () => drop(l)); c.on('error', () => drop(l));
}
function restart(ms = 300) { // lost the lobby: look for it again, and take over if nobody has it
  round++; up = hub = false; wire = null; links.forEach(l => { try { l.c.close(); } catch {} }); links.clear(); others.clear(); view = null; const p = peer; peer = null; if (p) try { p.destroy(); } catch {}
  setTimeout(find, ms + Math.random() * 700);
}
const openPeer = id => new Promise(f => { let p, done = false; const end = (ok, e) => { if (done) return; done = true; if (!ok) try { p.destroy(); } catch {} f(ok ? p : e); }; try { p = id ? new Peer(id, CONF) : new Peer(CONF); } catch (e) { return f('no-peer'); } p.on('open', () => end(true)); p.on('error', e => end(false, e.type || 'error')); setTimeout(() => end(false, 'timeout'), 10000); });
async function find() {
  const r = ++round, late = p => { if (r === round) return false; if (p && p.destroy) p.destroy(); return true; };
  let p = await openPeer(NAME); if (late(p)) return;
  if (typeof p !== 'string') { // nobody is running it: we are
    peer = p; hub = up = true; fail = ''; view = null; p.on('connection', accept);
    p.on('disconnected', () => { if (r === round && !p.destroyed) setTimeout(() => { if (r === round && !p.destroyed && p.disconnected) p.reconnect(); }, 1000); });
    p.on('error', e => { if (r === round && e.type === 'unavailable-id') restart(); }); return;
  }
  if (p !== 'unavailable-id') { fail = p; return restart(2500); }
  p = await openPeer(''); if (late(p)) return; if (typeof p === 'string') { fail = p; return restart(2500); }
  peer = p; const c = p.connect(NAME, { reliable: false, serialization: 'json' }); let ok = false;
  const lost = () => { if (r === round) { fail = ok ? '' : 'no-path'; restart(); } };
  c.on('open', () => c.send({ t: 'hi', id: me }));
  c.on('data', m => { if (r !== round || !m || typeof m !== 'object') return; heard = now(); if (m.t === 'ok') { ok = true; wire = c; up = true; fail = ''; share(); } else if (m.t === 'p') take(m); else if (m.t === 'x') forget(m.id); });
  c.on('close', lost); c.on('error', lost); p.on('error', lost); p.on('disconnected', () => {}); setTimeout(() => { if (!ok) lost(); }, 14000);
}
setInterval(() => { const t = now(); if (hub) links.forEach(l => { if (t - l.at > 9000) drop(l); }); else if (wire) { tell(wire, { t: 'ping' }); if (t - heard > 8000) restart(); } }, 2000);
addEventListener('pagehide', () => { try { peer && peer.destroy(); } catch {} });
addEventListener('pageshow', e => { if (e.persisted) restart(0); });
G.openRoom = async () => { if (!window.Peer || !window.RTCPeerConnection) return null; find(); return lobby; };
G.webLobby = { get hub() { return hub; }, me };
}
