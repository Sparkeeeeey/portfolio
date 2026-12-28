// One lobby for everyone, browser to browser (WebRTC through PeerJS). No game server.
// The first browser in claims a fixed name and passes messages between the others. If it leaves, someone else claims the name.
window.G = window.G || {};
{
// Several doors to the same lobby: if whoever holds the first one is asleep and never answers, everyone moves to the next
const DOORS = [0, 1, 2, 3].map(i => 'roundhill-arena-sparkeeeeey-v2-' + i), ANSWER = 7000, PATIENT = 11000,
  // Address lookup servers. Players on different networks can only find each other if at least one answers, and some networks
  // block the PeerJS defaults, so several companies are listed. The last entry is PeerJS's own relay.
  ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun1.l.google.com:3478' }, { urls: 'stun:global.stun.twilio.com:3478' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }],
  CONF = Object.assign({ config: { iceServers: ICE, sdpSemantics: 'unified-plan' } }, window.PEER_CONF), me = 'u' + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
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
let door = 0, away = false;
function restart(ms = 300) { // lost the lobby: look for it again, and take over if nobody has it
  round++; up = hub = false; wire = null; links.forEach(l => { try { l.c.close(); } catch {} }); links.clear(); others.clear(); view = null; const p = peer; peer = null; if (p) try { p.destroy(); } catch {}
  if (!away) setTimeout(find, ms + Math.random() * 700);
}
const openPeer = id => new Promise(f => { let p, done = false; const end = (ok, e) => { if (done) return; done = true; if (!ok) try { p.destroy(); } catch {} f(ok ? p : e); }; try { p = id ? new Peer(id, CONF) : new Peer(CONF); } catch (e) { return f('no-peer'); } p.on('open', () => end(true)); p.on('error', e => end(false, e.type || 'error')); setTimeout(() => end(false, 'timeout'), 10000); });
async function find() {
  if (away) return; const r = ++round, stale = p => { if (r === round) return false; if (p && p.destroy) p.destroy(); return true; };
  for (let k = 0; k < DOORS.length; k++) {
    let p = await openPeer(DOORS[k]); if (stale(p)) return;
    if (typeof p !== 'string') { // nobody holds this door: we run the lobby from here
      peer = p; door = k; hub = up = true; fail = ''; view = null; p.on('connection', accept);
      p.on('disconnected', () => { if (r === round && !p.destroyed) setTimeout(() => { if (r === round && !p.destroyed && p.disconnected) p.reconnect(); }, 1000); });
      p.on('error', e => { if (r === round && e.type === 'unavailable-id') restart(); }); return;
    }
    if (p !== 'unavailable-id') { fail = p; return restart(2500); }
    p = await openPeer(''); if (stale(p)) return; if (typeof p === 'string') { fail = p; return restart(2500); }
    if (await enter(p, k, r)) return; if (r !== round) return; // no answer: try the next door
  }
  fail = 'no-path'; restart(2000);
}
// Join through a door someone else holds. Resolves false if they never answer.
const enter = (p, k, r) => new Promise(f => {
  let ok = false, over = false; const c = p.connect(DOORS[k], { reliable: false, serialization: 'json' });
  const lost = () => { if (over) return; over = true; if (ok) { if (r === round) restart(); } else { p.destroy(); f(false); } };
  c.on('open', () => c.send({ t: 'hi', id: me }));
  c.on('data', m => { if (over || r !== round || !m || typeof m !== 'object') return; heard = now(); if (m.t === 'ok' && !ok) { ok = true; peer = p; door = k; wire = c; up = true; fail = ''; share(); f(true); } else if (m.t === 'p') take(m); else if (m.t === 'x') forget(m.id); });
  c.on('close', lost); c.on('error', lost); p.on('error', lost); setTimeout(() => { if (ok || over) return; const pc = c.peerConnection; // they did reply, the path is just slow: give it longer
    if (pc && pc.remoteDescription && pc.iceConnectionState !== 'failed') setTimeout(() => { if (!ok) lost(); }, PATIENT - ANSWER); else lost(); }, ANSWER);
});
// Running the lobby from a later door: keep knocking on the earlier ones, and if one is answered, bring everybody over
setInterval(() => {
  if (!hub || !door || !peer || peer.disconnected) return; const r = round;
  for (let k = 0; k < door; k++) { const c = peer.connect(DOORS[k], { reliable: false, serialization: 'json' }); if (!c) continue; c.on('open', () => c.send({ t: 'ping' })); c.on('data', m => { if (m && m.t === 'pong' && r === round) restart(0); }); c.on('error', () => {}); setTimeout(() => { try { c.close(); } catch {} }, 11000); }
}, 12000);
// A tab in the background must not hold the lobby: it lets go after a few seconds and comes back when looked at
let hideT = 0; document.addEventListener('visibilitychange', () => {
  clearTimeout(hideT); if (document.hidden) hideT = setTimeout(() => { away = true; restart(); }, 4000); else if (away) { away = false; restart(0); }
});
document.addEventListener('freeze', () => { away = true; restart(); });
document.addEventListener('resume', () => { if (!document.hidden) { away = false; restart(0); } });
setInterval(() => { const t = now(); if (hub) links.forEach(l => { if (t - l.at > 9000) drop(l); }); else if (wire) { tell(wire, { t: 'ping' }); if (t - heard > 8000) restart(); } }, 2000);
addEventListener('pagehide', () => { try { peer && peer.destroy(); } catch {} });
addEventListener('pageshow', e => { if (e.persisted) restart(0); });
G.openRoom = async () => { if (!window.Peer || !window.RTCPeerConnection) return null; find(); return lobby; };
G.webLobby = { get hub() { return hub; }, get door() { return door; }, me };
}
