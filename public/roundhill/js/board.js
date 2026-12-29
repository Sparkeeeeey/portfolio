// Accounts and the all-time leaderboard. There is no server: an account is a key pair made in this browser, its totals are signed with it,
// and every open copy of the game keeps the whole list and passes on whatever another copy is missing. A total can only be changed by its owner.
window.G = window.G || {};
{
const KEY = 'woodyville-account', LIST = 'woodyville-board', MAX = 500, TOP = 999999, R = window.ROOM_CONF;
const URL_ = R ? R.board : 'wss://itty.ws/c/woodyville-board-sparkeeeeey-v1', C = window.crypto && crypto.subtle, ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const int = v => Number.isInteger(v) && v >= 0 && v <= TOP, body = r => new TextEncoder().encode(JSON.stringify(['wv1', r.i, r.n, r.k, r.p, r.d, r.b, r.t, ...(r.c ? [r.c] : [])]));
const ok = r => r && typeof r === 'object' && typeof r.i === 'string' && /^[\w-]{86}$/.test(r.i) && typeof r.n === 'string' && r.n.length <= 14 && int(r.k) && int(r.p) && int(r.d) && int(r.b) && r.p <= r.k && r.b <= r.k && Number.isInteger(r.t) && r.t < Date.now() + 864e5 && (r.c === undefined || Number.isInteger(r.c) && r.c > 0 && r.c <= r.t) && typeof r.s === 'string' && /^[\w-]{86}$/.test(r.s);
const pick = r => ({ i: r.i, n: r.n, k: r.k, p: r.p, d: r.d, b: r.b, t: r.t, s: r.s, ...(r.c ? { c: r.c } : {}) });
const pub = i => ({ kty: 'EC', crv: 'P-256', x: i.slice(0, 43), y: i.slice(43) });
// me: i = public key, n = name, k = kills with bots, p = kills on real players (what the board ranks and shows), d = deaths, b = best streak, t = when it last changed, c = when this name was taken: the earliest owner keeps it
const list = new Map(), me = { i: '', n: 'Player', k: 0, p: 0, d: 0, b: 0, t: 0, s: '' }; let priv = null, jwk = null, subs = [], ready;
const tell = () => subs.forEach(f => f());
for (const r of load(LIST, [])) if (ok(r)) list.set(r.i, r);
const store = () => { const a = [...list.values()].sort((x, y) => y.p - x.p || y.k - x.k); for (const r of a.splice(MAX)) if (r.i !== me.i) list.delete(r.i); keep(LIST, a); };
const save = () => keep(KEY, { jwk, r: pick(me) });
async function use(j) { priv = await crypto.subtle.importKey('jwk', { ...j, key_ops: ['sign'], ext: true }, ALG, true, ['sign']); jwk = { kty: 'EC', crv: 'P-256', d: j.d, x: j.x, y: j.y }; me.i = j.x + j.y; }
async function begin() {
  const a = load(KEY, null); if (a && a.r) for (const k of ['k', 'p', 'd', 'b']) if (int(a.r[k])) me[k] = a.r[k];
  if (a && a.r && typeof a.r.n === 'string') me.n = a.r.n.slice(0, 14); if (a && a.r && a.r.c > 0) me.c = a.r.c;
  if (C) try { if (a && a.jwk) await use(a.jwk); else { const k = await crypto.subtle.generateKey(ALG, true, ['sign', 'verify']); await use(await crypto.subtle.exportKey('jwk', k.privateKey)); } } catch { priv = null; }
  grow(list.get(me.i)); await sign(); tell(); open();
}
const grow = r => { let c = false; if (r) for (const k of ['k', 'p', 'd', 'b']) if (r[k] > me[k]) { me[k] = r[k]; c = true; } return c; }; // same account on another computer: never go down
// Names: capitals, spaces and dots make no difference
const same = n => String(n).normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), since = r => r.c || r.t || 9e15;
const holder = n => { const k = same(n); let h = null; for (const r of list.values()) if (r.i !== me.i && same(r.n) === k && (!h || since(r) < since(h))) h = r; return h; };
let signT = 0;
async function sign() { save(); if (!priv || !me.k && !me.c) return; const r = { ...pick(me), t: Math.max(Date.now(), me.t + 1) }; r.s = b64(await crypto.subtle.sign(SIG, priv, body(r))); me.t = r.t; me.s = r.s; list.set(me.i, r); store(); save(); tell(); post({ r: [r] }); }
const changed = () => { save(); tell(); if (!signT) signT = setTimeout(() => { signT = 0; sign(); }, 2500); };
async function learn(rs) {
  let c = false; for (const x of rs.slice(0, 12)) { if (!ok(x)) continue; const r = pick(x), o = list.get(r.i); if (o && o.t >= r.t || (!o && list.size >= MAX && r.p <= Math.min(...[...list.values()].map(v => v.p)))) continue;
    try { if (!await crypto.subtle.verify(SIG, await crypto.subtle.importKey('jwk', pub(r.i), ALG, true, ['verify']), raw(r.s), body(r))) continue; } catch { continue; }
    if (r.i === me.i) { if (grow(r)) changed(); continue; } list.set(r.i, r); c = true; }
  if (c) { store(); tell(); }
}

/* ---------- passing the list around: say what I have, get what I am missing ---------- */
let ws = null, back = 1500, askT = 0, owe = new Map(), oweT = 0;
const post = m => { if (ws && ws.readyState === 1 && ws.bufferedAmount < 40000) try { ws.send(JSON.stringify({ b: 1, ...m })); } catch {} };
const ask = () => { askT = Date.now(); post({ q: [...list.values()].sort((a, b) => b.p - a.p || b.k - a.k).slice(0, 200).map(r => [r.i.slice(0, 12), r.t]) }); };
function pay() { oweT = 0; const a = [...owe.values()].slice(0, 8); for (const r of a) owe.delete(r.i); if (a.length) post({ r: a }); if (owe.size) oweT = setTimeout(pay, 700); }
function open() {
  if (!URL_ || !C || ws) return; let s; try { s = new WebSocket(URL_ + '?announce=true'); } catch { return; } ws = s;
  s.onopen = () => { back = 1500; ask(); };
  s.onmessage = e => { let m; try { m = JSON.parse(e.data).message; } catch { return; } if (!m || m.b !== 1) return;
    if (Array.isArray(m.r)) { for (const r of m.r) if (r && owe.has(r.i) && r.t >= owe.get(r.i).t) owe.delete(r.i); learn(m.r); } // somebody else already sent it
    if (Array.isArray(m.q)) { const has = new Map(m.q.filter(Array.isArray).slice(0, 200)); let less = false; for (const r of list.values()) { const t = has.get(r.i.slice(0, 12)); if (t === undefined ? has.size < 200 : t < r.t) owe.set(r.i, r); } for (const [i, t] of has) { const r = [...list.values()].find(v => v.i.slice(0, 12) === i); if (!r || r.t < t) less = true; }
      if (owe.size && !oweT) oweT = setTimeout(pay, 200 + Math.random() * 1200); if (less && Date.now() - askT > 15000) setTimeout(ask, Math.random() * 1500); } };
  s.onclose = s.onerror = () => { if (ws !== s) return; ws = null; setTimeout(open, back + Math.random() * 1000); back = Math.min(60000, back * 2); };
}
G.Board = {
  me, on: f => subs.push(f), top: () => [...list.values()].filter(r => r.p > 0 && r.i !== me.i).concat(me.p ? [me] : []).sort((a, b) => b.p - a.p || a.d - b.d),
  kill(person, run) { me.k = Math.min(TOP, me.k + 1); if (person) me.p++; me.b = Math.max(me.b, Math.min(me.k, run | 0)); changed(); }, death() { me.d = Math.min(TOP, me.d + 1); changed(); },
  // taken by somebody else? Mine if I had it first
  taken(n) { const h = holder(n); return !!h && !(same(n) === same(me.n) && me.c && since(me) <= since(h)); },
  name(n) { if (n && (n !== me.n || !me.c)) { if (same(n) !== same(me.n) || !me.c) me.c = Date.now(); me.n = n.slice(0, 14); changed(); } },
  code: () => jwk ? ['WV1', jwk.d, jwk.x, jwk.y, me.k, me.p, me.d, me.b, encodeURIComponent(me.n).replace(/\./g, '%2E'), G.Skins ? b64(new TextEncoder().encode(JSON.stringify(G.Skins.bundle()))) : ''].join('.') : '',
  async load(text) { const a = String(text).trim().split('.'), v = a.slice(4, 8).map(Number); if (a[0] !== 'WV1' || a.length < 9 || !v.every(int)) return false; const old = jwk;
    try { await use({ kty: 'EC', crv: 'P-256', d: a[1], x: a[2], y: a[3] }); } catch { if (old) await use(old); return false; }
    [me.k, me.p, me.d, me.b] = v; me.t = 0; me.c = (list.get(me.i) || {}).c || Date.now(); try { me.n = decodeURIComponent(a[8]).slice(0, 14) || 'Player'; } catch {} if (a[9] && G.Skins) try { G.Skins.restore(JSON.parse(new TextDecoder().decode(raw(a[9])))); } catch {} grow(list.get(me.i)); await sign(); tell(); ask(); return true; },
};
ready = begin(); G.Board.ready = ready;
}
