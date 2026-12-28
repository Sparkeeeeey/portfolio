// One lobby for everyone. All browsers join one channel on a public relay (itty.ws), so there is only ever one lobby and nobody runs it.
// Any two browsers that can reach each other also open a direct link (WebRTC) for speed. Every update carries a number and the
// newest wins, so it does not matter which way it came. With no direct link the relay alone is enough.
window.G = window.G || {};
{
const CONF = window.ROOM_CONF || {}, URL_ = CONF.url || 'wss://itty.ws/c/roundhill-arena-sparkeeeeey-v3', DM = CONF.dm || (uid => '\u001f' + uid + '\u001f');
const ICE = CONF.ice || [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun1.l.google.com:3478' }, { urls: 'stun:global.stun.twilio.com:3478' }];
const me = 'u' + Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join(''), ID = /^u[0-9a-f]{12}$/;
const now = () => performance.now(), GAP = 66, BEAT = 1500, GONE = 9000;
const others = new Map(), links = new Map(), owner = new Map(); // people; direct links; which relay connection each person speaks from
let mine = {}, seq = 0, view = null, ws = null, up = false, fail = '', back = 500, sendT = 0, relayAt = -1e9, relayT = 0, on = false;
const lobby = {
  connected: () => up || [...links.values()].some(fine), why: () => fail,
  peers() { return view || (view = [{ peer: me, sameTab: true, kind: 'viewer', presence: mine }, ...others.values()]); },
  async presence(patch) { mine = { ...mine }; for (const k in patch) if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; view = null; if (!sendT) sendT = setTimeout(() => { sendT = 0; share(); }, 0); },
  onPeers: () => () => {},
};
const fine = l => !!l && !!l.dc && l.dc.readyState === 'open' && now() - l.heard < 3000;
const relay = (m, uid) => { if (!ws || ws.readyState !== 1 || ws.bufferedAmount > 40000) return false; try { ws.send((uid ? DM(uid) : '') + JSON.stringify(m)); return true; } catch { return false; } };
function share(all) {
  const m = { t: 'p', id: me, n: ++seq, w: Math.round(now()), p: mine }; let text = '';
  for (const l of links.values()) if (l.dc && l.dc.readyState === 'open' && l.dc.bufferedAmount < 60000) try { l.dc.send(text || (text = JSON.stringify(m))); } catch {}
  if (all || [...others.keys()].some(id => !fine(links.get(id)))) slow();
}
function slow() { // through the relay, at most 15 times a second
  const w = relayAt + GAP - now(); if (w > 0) { if (!relayT) relayT = setTimeout(() => { relayT = 0; slow(); }, w); return; }
  relayAt = now(); relay({ t: 'p', id: me, n: seq, w: Math.round(relayAt), p: mine });
}
function take(m, link) {
  if (typeof m.id !== 'string' || !ID.test(m.id) || m.id === me || !m.p || typeof m.p !== 'object' || !Number.isFinite(m.n)) return;
  let o = others.get(m.id); const at = now(); if (o) { o.at = at; if (m.n <= o.n) return; } else if (others.size > 24) return;
  if (!o) { others.set(m.id, o = { peer: m.id, sameTab: false, kind: 'viewer', q: [] }); view = null; setTimeout(() => share(true), Math.random() * 200); if (me < m.id) dial(m.id); }
  o.n = m.n; o.at = at; o.presence = m.p; o.fast = !!link;
  if (m.p.a) { o.q.push({ w: Number.isFinite(m.w) ? m.w / 1000 : at / 1000, at: at / 1000, a: m.p.a, b: m.p.b }); if (o.q.length > 30) o.q.shift(); }
}
function forget(id) { hang(id); owner.delete(id); if (others.delete(id)) view = null; }

/* ---------- the relay channel ---------- */
function open() {
  if (ws) return; let s; try { s = new WebSocket(URL_ + '?announce=true'); } catch { fail = 'relay'; return again(); }
  ws = s; const slowT = setTimeout(() => { if (s.readyState !== 1) s.close(); }, 10000);
  s.onopen = () => { clearTimeout(slowT); if (s !== ws) return; up = true; fail = ''; back = 500; owner.clear(); share(true); };
  s.onmessage = e => { if (s !== ws) return; let j; try { j = JSON.parse(e.data); } catch { return; }
    if (j.type === 'leave') { for (const [id, u] of owner) if (u === j.uid) { owner.delete(id); const o = others.get(id); if (o && !fine(links.get(id))) o.at = Math.min(o.at, now() - GONE + 2500); } return; }
    const m = j.message; if (!m || typeof m !== 'object' || typeof m.id !== 'string' || !ID.test(m.id) || m.id === me) return;
    const u = owner.get(m.id); if (u && u !== j.uid) return; if (!u) { if (owner.size > 40) return; owner.set(m.id, j.uid); } // nobody can speak as somebody else
    if (m.t === 'p') take(m); else if (m.t === 'x') forget(m.id); else if (m.t === 's' && m.to === me) signal(m.id, m);
  };
  s.onclose = s.onerror = () => { clearTimeout(slowT); if (s !== ws) return; ws = null; up = false; fail = 'relay'; again(); };
}
function again() { setTimeout(open, back + Math.random() * 400); back = Math.min(8000, back * 1.7); }

/* ---------- direct links: a bonus, never required ---------- */
const say = (id, l, d) => relay({ t: 's', id: me, to: id, k: l.k, d }, owner.get(id));
function hang(id) { const l = links.get(id); if (!l) return; links.delete(id); clearTimeout(l.timer); try { l.pc.close(); } catch {} }
const tries = new Map();
function link(id, k) {
  hang(id); const pc = new RTCPeerConnection({ iceServers: ICE }), l = { pc, k, dc: null, heard: 0, wait: [] }; links.set(id, l);
  pc.onicecandidate = e => { if (e.candidate && links.get(id) === l) say(id, l, { c: e.candidate.toJSON() }); };
  pc.onconnectionstatechange = () => { if (links.get(id) === l && pc.connectionState === 'failed') redial(id); };
  l.timer = setTimeout(() => { if (links.get(id) === l && !fine(l)) redial(id); }, 15000); return l;
}
function wire(id, l, dc) { l.dc = dc; dc.onopen = () => share(true); dc.onmessage = e => { if (links.get(id) !== l) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (!m || m.id !== id) return; l.heard = now(); if (m.t === 'p') take(m, l); }; dc.onclose = () => { if (links.get(id) === l) redial(id); }; }
async function dial(id) {
  if (CONF.relayOnly || !window.RTCPeerConnection || !others.has(id) || links.size > 14) return;
  try { const l = link(id, Math.random().toString(36).slice(2, 9)); wire(id, l, l.pc.createDataChannel('g', { ordered: false, maxRetransmits: 0 })); await l.pc.setLocalDescription(await l.pc.createOffer()); if (links.get(id) === l) say(id, l, { o: l.pc.localDescription.sdp }); } catch { hang(id); }
}
function redial(id) { hang(id); if (me > id) return; const n = (tries.get(id) || 0) + 1; tries.set(id, n); if (n < 4) setTimeout(() => { if (!links.has(id)) dial(id); }, n * 4000); } // the lower id always calls
async function signal(id, m) {
  const d = m.d; if (CONF.relayOnly || !window.RTCPeerConnection || !d || typeof d !== 'object' || typeof m.k !== 'string') return;
  try {
    let l = links.get(id);
    if (typeof d.o === 'string') { if (me < id || links.size > 14) return; l = link(id, m.k); l.pc.ondatachannel = e => wire(id, l, e.channel); await l.pc.setRemoteDescription({ type: 'offer', sdp: d.o }); await l.pc.setLocalDescription(await l.pc.createAnswer()); say(id, l, { a: l.pc.localDescription.sdp }); }
    else if (!l || l.k !== m.k) return;
    else if (typeof d.a === 'string') await l.pc.setRemoteDescription({ type: 'answer', sdp: d.a });
    else if (d.c) { if (l.pc.remoteDescription) await l.pc.addIceCandidate(d.c); else l.wait.push(d.c); return; }
    for (const c of l.wait.splice(0)) await l.pc.addIceCandidate(c);
  } catch { /* the relay keeps working */ }
}

setInterval(() => { if (!on) return; const t = now(); for (const [id, o] of others) if (t - o.at > GONE) { forget(id); tries.delete(id); } share(true); }, BEAT);
addEventListener('pagehide', () => { relay({ t: 'x', id: me }); });
addEventListener('pageshow', e => { if (e.persisted && on) { if (ws) { const s = ws; ws = null; up = false; try { s.close(); } catch {} } open(); } });
addEventListener('online', () => { back = 500; });
G.openRoom = async () => { if (!window.WebSocket) return null; on = true; open(); return lobby; };
G.webLobby = { me, get direct() { return [...links.values()].filter(fine).length; }, get relay() { return up; }, cut() { if (ws) ws.close(); } };
}
