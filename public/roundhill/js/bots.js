// Bot brains: grid navigation, senses, aim and decisions. Produces the same input a human would.
window.G = window.G || {};
{
const CELL = 0.6, WIDE = 0.42, rnd = Math.random, TAU = Math.PI * 2, D = Math.PI / 180;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const between = (a, b) => a + rnd() * (b - a);
const yawTo = (dx, dz) => Math.atan2(-dx, -dz);

// ---------- navigation ----------
let nav = null;
function buildNav() {
  const m = G.MAP, b = m.navBounds || m.bounds, P = G.P;
  const nx = Math.ceil((b.x1 - b.x0) / CELL), nz = Math.ceil((b.z1 - b.z0) / CELL);
  // Boxes near each cell, so walk tests never scan the whole map
  const near = Array.from({ length: nx * nz }, () => []), pad = 0.45;
  const cx = x => clamp(Math.floor((x - b.x0) / CELL), 0, nx - 1), cz = z => clamp(Math.floor((z - b.z0) / CELL), 0, nz - 1);
  for (const o of m.boxes) if (!o.ghost)
    for (let j = cz(o.z0 - pad); j <= cz(o.z1 + pad); j++) for (let i = cx(o.x0 - pad); i <= cx(o.x1 + pad); i++) near[j * nx + i].push(o);
  const hit = (x, y, z, h, r) => {
    for (const o of near[cz(z) * nx + cx(x)]) if (x + r > o.x0 && x - r < o.x1 && z + r > o.z0 && z - r < o.z1 && y + h > o.y0 + 1e-4 && y < P.topOf(o, x, z, P.R) - 1e-4) return o;
    return null;
  };
  const floor = (x, y, z, r) => {
    let f = -50;
    for (const o of near[cz(z) * nx + cx(x)]) if (x + r > o.x0 && x - r < o.x1 && z + r > o.z0 && z - r < o.z1 && o.y1 > f) { const t = P.topOf(o, x, z, P.R); if (t <= y + 1e-3 && t > f) f = t; }
    return f;
  };
  // Walk in a straight line like P.move does. Returns the height reached, or null when blocked.
  const walk = (x, y, z, tx, tz, r = P.R, drop = 4.5) => {
    const d = Math.hypot(tx - x, tz - z), n = Math.max(1, Math.ceil(d / 0.16)), sx = (tx - x) / n, sz = (tz - z) / n;
    for (let i = 0; i < n; i++) {
      x += sx; z += sz;
      const o = hit(x, y, z, 1.8, r);
      if (o) { const t = P.topOf(o, x, z, P.R); if (t - y > P.STEP || hit(x, t, z, 1.8, r)) return null; y = t; }
      const f = floor(x, y, z, r); if (y - f > drop) return null;
      y = f;
    }
    return y;
  };
  const N = [], cols = Array.from({ length: nx * nz }, () => []);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = b.x0 + (i + 0.5) * CELL, z = b.z0 + (j + 0.5) * CELL, c = j * nx + i, seen = new Set();
    for (const o of near[c]) {
      const y = P.topOf(o, x, z, P.R); if (y < o.y0 + .001 || seen.has(y) || floor(x, y, z, P.R) !== y || hit(x, y, z, 1.8, P.R)) continue;
      seen.add(y); const n = { id: N.length, x, y, z, i, j, links: [], pen: 0, ok: false }; N.push(n); cols[c].push(n);
    }
  }
  for (const n of N) for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
    const i = n.i + di, j = n.j + dj; if ((!di && !dj) || i < 0 || j < 0 || i >= nx || j >= nz || !cols[j * nx + i].length) continue;
    const t = cols[j * nx + i], y = walk(n.x, n.y, n.z, t[0].x, t[0].z);
    if (y == null) { n.pen += 0.12; continue; }
    const q = t.find(k => Math.abs(k.y - y) < 0.02);
    if (q) n.links.push(q, Math.hypot(di, dj) * CELL + Math.max(0, n.y - q.y - 0.5));
  }
  const nearest = (x, y, z, any) => {
    const ci = cx(x), cj = cz(z); let best = null, bs = 1e9;
    for (let r = 0; r <= 5 && !(best && r > 1 && bs < r * CELL); r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || i < 0 || j < 0 || i >= nx || j >= nz) continue;
      for (const n of cols[j * nx + i]) if (any || n.ok) { const dy = n.y - y, s = Math.hypot(n.x - x, n.z - z) + (dy > 0.55 ? dy * 8 : Math.abs(dy) * 1.5); if (s < bs) { bs = s; best = n; } }
    }
    return best;
  };
  // Only keep what can be reached from a spawn
  const open = []; for (const s of m.nav || m.spawns) { const n = nearest(s.x, s.y, s.z, true); if (n && !n.ok) { n.ok = true; open.push(n); } }
  while (open.length) { const n = open.pop(); for (let k = 0; k < n.links.length; k += 2) if (!n.links[k].ok) { n.links[k].ok = true; open.push(n.links[k]); } }
  // Places only a super jump reaches are fine to stand on, as long as there is a way down. Bots never plan a walk up there
  const ok = N.filter(n => n.ok), into = N.map(() => []); for (const n of N) for (let k = 0; k < n.links.length; k += 2) into[n.links[k].id].push(n);
  const down = [...ok]; while (down.length) for (const n of into[down.pop().id]) if (!n.ok) { n.ok = true; down.push(n); }
  nav = m.net = { map: m, N, ok, nearest, walk, g: new Float32Array(N.length), from: new Int32Array(N.length), mark: new Int32Array(N.length), run: 0 };
  return nav;
}
const getNav = () => nav && nav.map === G.MAP ? nav : nav = G.MAP.net || buildNav();

// A* with a binary heap. `lane` is a small random field so bots do not all take one route.
function search(V, a, b, lane) {
  const { N, g, from, mark } = V, run = ++V.run, hq = [], hf = [];
  const push = (id, f) => { let i = hq.length; while (i) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hq[i] = hq[p]; hf[i] = hf[p]; i = p; } hq[i] = id; hf[i] = f; };
  const pop = () => {
    const r = hq[0], q = hq.pop(), f = hf.pop(), n = hq.length; if (!n) return r; let i = 0;
    for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; hq[i] = hq[c]; hf[i] = hf[c]; i = c; }
    hq[i] = q; hf[i] = f; return r;
  };
  const h = n => Math.hypot(n.x - b.x, n.z - b.z), done = V.done || (V.done = new Int32Array(N.length));
  const trail = id => { const p = []; for (let k = id; k >= 0; k = from[k]) p.push(N[k]); return p.reverse(); }; let close = a, cd = h(a);
  g[a.id] = 0; from[a.id] = -1; mark[a.id] = run; push(a.id, h(a));
  while (hq.length) {
    const id = pop(); if (done[id] === run) continue; done[id] = run;
    if (id === b.id) return trail(id);
    const n = N[id], far = h(n); if (far < cd) { cd = far; close = n; }
    for (let k = 0; k < n.links.length; k += 2) {
      const m = n.links[k]; if (done[m.id] === run) continue;
      const c = g[id] + n.links[k + 1] * (1 + m.pen + lane[((m.x + 90) / 6 | 0) * 5 + ((m.z + 90) / 6 | 0) * 3 & 31]);
      if (mark[m.id] !== run || c < g[m.id]) { mark[m.id] = run; g[m.id] = c; from[m.id] = id; push(m.id, c + h(m)); }
    }
  }
  return close === a ? null : trail(close.id); // no way there: as near as possible
}
let budgetT = -1, budgetN = 0;
const mayPlan = t => { if (t !== budgetT) { budgetT = t; budgetN = 0; } return budgetN++ < 2; }; // at most two searches per frame

function goTo(B, me, x, y, z, t) {
  if (!mayPlan(t)) return false;
  const V = getNav(), a = V.nearest(me.x, me.y, me.z), b = V.nearest(x, y, z); if (!a || !b) return false;
  for (let i = 0; i < 32; i++) B.lane[i] = rnd() * 0.9;
  const p = search(V, a, b, B.lane); if (!p) return false;
  B.path = p; B.pi = 0; B.way = null; B.stuckN = 0; return true;
}
const stop = B => { B.path = null; B.way = null; };
// World direction to walk along the path, or null when there
function follow(B, me) {
  if (!B.path) return null;
  for (let k = 0; k < 3; k++) {
    if (B.way) {
      const dx = B.way.x - me.x, dz = B.way.z - me.z, d = Math.hypot(dx, dz), last = B.pi >= B.path.length - 1;
      if (d > (last ? 0.35 : 0.3) && (dx * B.wx + dz * B.wz > 0 || d > 0.9)) return { x: dx / d, z: dz / d, d };
      if (last) { stop(B); return null; }
    }
    const V = nav, p = B.path, from = B.way ? B.pi : -1; let j = Math.min(from + 1, p.length - 1);
    for (const s of [16, 11, 7, 4, 2]) {
      const q = Math.min(from + s, p.length - 1); if (q <= j) break;
      const y = V.walk(me.x, me.y, me.z, p[q].x, p[q].z, WIDE, 1.2); if (y != null && Math.abs(y - p[q].y) < 0.6) { j = q; break; }
    }
    B.pi = j; B.way = p[j]; const dx = B.way.x - me.x, dz = B.way.z - me.z, d = Math.hypot(dx, dz) || 1; B.wx = dx / d; B.wz = dz / d;
  }
  return null;
}

// ---------- brain ----------
function newBrain(skill = 0.5) {
  skill = clamp(skill, 0, 1);
  return { skill, lane: new Float32Array(32), boldness: rnd(), fresh: true, lastT: -1, path: null, way: null };
}
function wake(B, me, t) {
  stop(B);
  Object.assign(B, { fresh: false, yaw: me.yaw, pitch: me.pitch || 0, tgt: null, seen: new Map(), senseAt: t + rnd() * 0.1, last: null, hp: me.hp + (me.shield || 0) + (me.boost || 0), noiseT: t, lookUntil: 0,
    ex: 0, ey: 0, tx: 0, tz: 0, onFor: 0, burst: 0, pauseUntil: 0, shots: 0, shotAt: -9, mag: null, side: rnd() < 0.5 ? 1 : -1, phase: 'stop', phaseUntil: 0, push: 0, glance: 0, glanceAt: 0, scan: null, alertUntil: 0, quietAt: 0, checkAt: 0, look: null, crouchUntil: 0, headAim: false,
    goalAt: 0, hold: 0, zoneKey: '', want: '', leapAt: t + between(3, 12), squat: 0, askAt: -9, askW: null, reloadAt: -9, coverUntil: 0, stuckT: t, stuckX: me.x, stuckZ: me.z, stuckN: 0, jink: 0, runKnife: false, clickAt: 0, dryAt: 0, dashAt: t + between(0.5, 2.5), hopAt: t + between(1, 4) });
}

const chest = e => e.y + G.P.SHAPE(e.crouch).mid, head = e => e.y + G.P.SHAPE(e.crouch).hy;
function sense(B, me, W, t) {
  const eye = { x: me.x, y: me.y + G.P.EYE(me.crouch), z: me.z }, s = B.skill;
  let best = null, bs = 1e9;
  for (const e of W.ents) {
    if (e.id === me.id) continue;
    let k = B.seen.get(e.id);
    if (!e.alive) { if (k) B.seen.delete(e.id); continue; }
    const dx = e.x - me.x, dz = e.z - me.z, d = Math.hypot(dx, dz), off = Math.abs(wrap(yawTo(dx, dz) - B.yaw));
    let vis = d < 60 && (off < 58 * D || d < 1.6 || (k && k.vis && off < 90 * D)), body = false;
    if (vis) { body = G.P.sees(eye, { x: e.x, y: chest(e), z: e.z }); vis = body || G.P.sees(eye, { x: e.x, y: head(e), z: e.z }); }
    if (!vis) { if (k) k.vis = false; continue; }
    if (!k) B.seen.set(e.id, k = { vis: false, at: -9, ready: 0 });
    // Reaction: slower out at the edge of view and far away, quick when we just lost sight of them
    if (!k.vis && t - k.at > 0.6) k.ready = t + lerp(0.85, 0.32, s) * between(0.8, 1.35) + off * 0.12 + d * 0.004 - (t < B.alertUntil ? 0.08 : 0);
    k.vis = true; k.body = body; k.at = t;
    const score = d + off * 5 - (B.tgt === e.id ? 5 : 0); if (t >= k.ready && score < bs) { bs = score; best = e; }
  }
  if (best && best.id !== B.tgt) {
    const a = lerp(7, 3.5, s) * D; B.tgt = best.id; B.onFor = 0; B.ex = between(-a, a); B.ey = between(-a, a) * 0.3; B.burst = 0; B.pauseUntil = 0;
    B.headAim = rnd() < lerp(0, 0.16, s); B.phase = 'stop'; B.phaseUntil = t + between(0.3, 0.7);
  }
  if (!best) B.tgt = null;
}

const hidden = (n, e) => !G.P.los({ x: e.x, y: e.y + G.P.EYE(e.crouch), z: e.z }, { x: n.x, y: n.y + 1.25, z: n.z });
function findCover(B, me, foe, t) {
  const V = getNav(); let best = null, bs = 1e9;
  for (let i = 0; i < 16; i++) {
    const a = rnd() * TAU, r = between(1.5, 8), n = V.nearest(me.x + Math.cos(a) * r, me.y, me.z + Math.sin(a) * r); if (!n) continue;
    const s = Math.hypot(n.x - me.x, n.z - me.z) - 0.4 * Math.hypot(n.x - foe.x, n.z - foe.z); if (s < bs && hidden(n, foe)) { bs = s; best = n; }
  }
  return !!best && goTo(B, me, best.x, best.y, best.z, t);
}

function pickRoam(B, me, W, t) {
  const V = getNav(); if (!V.ok.length) return;
  let n = null;
  const others = W.ents.filter(e => e.alive && e.id !== me.id);
  if (others.length && rnd() < 0.3) { // a hunch: somewhere near somebody
    const e = others[rnd() * others.length | 0], a = rnd() * TAU, r = between(2, 9); n = V.nearest(e.x + Math.cos(a) * r, e.y, e.z + Math.sin(a) * r);
  }
  for (let i = 0; i < 6 && (!n || Math.hypot(n.x - me.x, n.z - me.z) < 8); i++) n = V.ok[rnd() * V.ok.length | 0];
  if (n && goTo(B, me, n.x, n.y, n.z, t)) { B.goalAt = t + 14; B.runKnife = rnd() < 0.22; }
}
function zoneGoal(B, me, z, t) {
  const V = getNav();
  for (let i = 0; i < 12; i++) {
    const a = rnd() * TAU, r = Math.sqrt(rnd()) * z.r * 0.78, n = V.nearest(z.x + Math.cos(a) * r, z.y, z.z + Math.sin(a) * r);
    if (n && Math.abs(n.y - z.y) < 1.2 && Math.hypot(n.x - z.x, n.z - z.z) < z.r * 0.85) return goTo(B, me, n.x, n.y, n.z, t);
  }
  return goTo(B, me, z.x, z.y, z.z, t);
}

function think(B, me, W, dt) {
  const t = W.time, s = B.skill, P = G.P;
  const I = { f: 0, s: 0, yaw: me.yaw, pitch: me.pitch || 0, jump: false, crouch: false, walk: false, fire: false, alt: false, dash: false, reload: false, ads: false, weapon: null };
  if (!me.alive) { B.fresh = true; return I; }
  const V = getNav();
  if (B.fresh || t < B.lastT || t - B.lastT > 1 || Math.hypot(me.x - B.px, me.z - B.pz) > 4) wake(B, me, t);
  B.lastT = t; B.px = me.x; B.pz = me.z;
  dt = Math.min(dt, 0.1);
  const zone = W.mode === 'koth' ? W.zone : null, zd = zone ? Math.hypot(me.x - zone.x, me.z - zone.z) : 0, inZone = zone && zd < zone.r * 0.92 && Math.abs(me.y - zone.y) < 2;

  if (t >= B.senseAt) { B.senseAt = t + 0.08 + rnd() * 0.03; sense(B, me, W, t); }
  let foe = null; if (B.tgt != null) { for (const e of W.ents) if (e.id === B.tgt) { foe = e; break; } if (!foe || !foe.alive) { foe = null; B.tgt = null; B.last = null; B.coverUntil = 0; } }
  const vis = foe && B.seen.get(foe.id);
  if (foe) B.last = { x: foe.x, y: foe.y, z: foe.z, t, id: foe.id };

  // Ears, and pain
  const hp = me.hp + (me.shield || 0) + (me.boost || 0), hurt = hp < B.hp - 1; B.hp = hp;
  let loud = null; for (const n of W.noises || []) if (n.id !== me.id && n.t > (hurt ? t - 0.6 : B.noiseT) && n.t <= t && Math.hypot(n.x - me.x, n.z - me.z) < 17 && (!loud || n.t > loud.t)) loud = n;
  if (loud && !foe) {
    if (!hurt) B.noiseT = loud.t;
    const d = Math.hypot(loud.x - me.x, loud.z - me.z), er = hurt ? 0.6 : d * 0.12;
    if (hurt || rnd() < 0.5) { B.look = { x: loud.x + between(-er, er), z: loud.z + between(-er, er), y: me.y + 1.4 }; B.lookAt = t + lerp(0.38, 0.18, s); B.lookUntil = t + between(0.8, 1.5); B.alertUntil = t + 3; }
    if (!zone && !B.last && t > B.coverUntil && t > B.checkAt && rnd() < 0.3 && goTo(B, me, loud.x + between(-2, 2), me.y, loud.z + between(-2, 2), t)) { B.goalAt = t + 9; B.checkAt = t + between(4, 9); B.runKnife = false; }
  }

  // ----- where to go -----
  const mag = me.mag || {}, main = me.main || 'ak', ak = mag[main] ?? 1, pi = mag.pistol ?? 1, have = me.weapon === 'knife' ? 1 : mag[me.weapon] ?? 1;
  const fd = foe ? Math.hypot(foe.x - me.x, foe.z - me.z) : 1e9;
  let dir = null, go = 1;
  if (zone) { const key = zone.x + ',' + zone.z; if (key !== B.zoneKey) { B.zoneKey = key; B.hold = 0; B.goalAt = 0; if (!foe) stop(B); } }

  const needCover = foe && have === 0 && fd > 2.6 && (me.weapon === 'pistol' || fd > 9) && t > B.coverUntil;
  if (needCover) { B.coverUntil = t + (findCover(B, me, foe, t) ? 3 : 1); B.runKnife = false; }
  const fleeing = t < B.coverUntil && B.path && (have === 0 || me.reloading);
  if (B.last && !foe && t - B.last.t > 5) B.last = null;

  if (foe && !fleeing) {
    if (!B.inFight) { B.inFight = true; stop(B); }
    dir = fight(B, me, foe, fd, zone, inZone, t);
    if (dir && dir.stop) { dir = null; go = 0; }
  } else {
    B.inFight = false;
    if (!B.path) {
      if (B.last && !fleeing && B.last.t > (B.pushed || -9) && have > 0 && t - B.last.t > lerp(0.9, 0.5, s) && (!zone || inZone && Math.hypot(B.last.x - zone.x, B.last.z - zone.z) < zone.r + 3 || !inZone && Math.hypot(B.last.x - me.x, B.last.z - me.z) < 8)) { if (goTo(B, me, B.last.x, B.last.y, B.last.z, t)) { B.pushed = t; B.goalAt = t + 7; } }
      else if (zone) {
        if (!inZone) zoneGoal(B, me, zone, t);
        else if (!B.hold) { B.hold = t + between(2.2, 5.5); B.holdCrouch = rnd() < 0.22; }
        else if (t > B.hold) { B.hold = 0; zoneGoal(B, me, zone, t); }
      } else if (!B.last || t - B.last.t > 0.9) pickRoam(B, me, W, t);
    } else if (t > B.goalAt && !zone) stop(B);
    dir = follow(B, me);
    if (B.last && !fleeing && dir && Math.hypot(B.last.x - me.x, B.last.z - me.z) < 5 && B.boldness < 0.5) I.walk = true;
  }

  // ----- stuck? -----
  if (dir && go) {
    if (t - B.stuckT > 0.45) {
      if (Math.hypot(me.x - B.stuckX, me.z - B.stuckZ) < 0.3 && !foe) {
        B.stuckN++; I.jump = B.stuckN % 2 === 1; B.jink = t + 0.25; B.jinkS = rnd() < 0.5 ? 1 : -1; B.way = B.stuckN < 2 ? B.way : null;
        if (B.stuckN >= 3) { stop(B); B.goalAt = 0; B.stuckN = 0; }
      }
      B.stuckT = t; B.stuckX = me.x; B.stuckZ = me.z;
    }
    if (t < B.jink) dir = { x: dir.x * 0.4 - dir.z * B.jinkS, z: dir.z * 0.4 + dir.x * B.jinkS, d: 1 };
  } else { B.stuckT = t; B.stuckX = me.x; B.stuckZ = me.z; }

  // ----- where to look -----
  const ey = me.y + P.EYE(me.crouch); let wy = B.yaw, wp = 0, sharp = lerp(6.5, 12, s);
  if (foe) {
    B.onFor += dt;
    // Wandering hand: error settles the longer we stay on somebody
    const settle = Math.exp(-B.onFor / 0.7), sig = (lerp(5.6, 1.7, s) + lerp(7.5, 3, s) * settle) * D, k = Math.min(1, dt / 0.3), q = Math.sqrt(2 * k) * sig;
    const g = () => (rnd() + rnd() + rnd() - 1.5) * 2;
    B.ex += -B.ex * k + g() * q; B.ey += -B.ey * k + g() * q * 0.36;
    const lead = lerp(0.35, 0.85, s) / sharp, lx = foe.x + (foe.vx || 0) * lead - me.x, lz = foe.z + (foe.vz || 0) * lead - me.z;
    const ay = foe.crouch ? chest(foe) + 0.05 : B.headAim || vis && !vis.body ? head(foe) - 0.05 : chest(foe) - lerp(0.25, 0.12, s);
    // Shaky while either of the two is in the air, steady on someone who stands still
    const fs = Math.hypot(foe.vx || 0, foe.vz || 0), m = (me.ground ? 1 : 3.2) * (foe.ground === false ? 1.8 : fs < 0.6 ? 0.6 : fs < 2.5 ? 0.9 : 1.15); B.shake = lerp(B.shake || 1, m, Math.min(1, dt * (m > (B.shake || 1) ? 14 : 3)));
    // Pull down against the climb, but never quite right
    const w = G.W[me.weapon], hold = lerp(0.8, 0.95, s), comp = (me.rp ?? (w && w.kick ? w.kick * Math.min(B.shots, 7) : 0)) * hold;
    B.trueYaw = yawTo(lx, lz) + B.ex * B.shake - (me.ry || 0) * hold; B.truePitch = Math.atan2(ay - ey, Math.hypot(lx, lz)) + B.ey * B.shake - comp;
    wy = B.trueYaw; wp = B.truePitch;
  } else if (B.look && t < B.lookUntil && t > B.lookAt) { wy = yawTo(B.look.x - me.x, B.look.z - me.z); }
  else if (B.last && !fleeing && t - B.last.t < 2.5) { wy = yawTo(B.last.x - me.x, B.last.z - me.z); wp = Math.atan2(B.last.y + 1.35 - ey, Math.hypot(B.last.x - me.x, B.last.z - me.z) + 0.5); }
  else {
    sharp *= 0.55;
    if (t > B.glanceAt) { B.glanceAt = t + between(0.7, 2); B.glance = rnd() < 0.45 ? between(-1, 1) * 0.9 : 0; if (!dir) B.scan = zone ? pickView(me) : B.yaw + between(-1.4, 1.4); }
    if (dir) { const p = B.path && B.path[Math.min(B.path.length - 1, B.pi + 3)]; wy = p && Math.hypot(p.x - me.x, p.z - me.z) > 1 ? yawTo(p.x - me.x, p.z - me.z) : yawTo(dir.x, dir.z); wy += B.glance; }
    else if (B.scan != null) wy = B.scan;
  }
  const cap = lerp(260, 560, s) * D * dt, kk = 1 - Math.exp(-sharp * dt);
  B.yaw = wrap(B.yaw + clamp(wrap(wy - B.yaw) * kk, -cap, cap));
  B.pitch = clamp(B.pitch + clamp((clamp(wp, -1.4, 1.4) - B.pitch) * kk, -cap, cap), -1.45, 1.45);
  I.yaw = B.yaw; I.pitch = B.pitch;

  // ----- legs -----
  const sy = Math.sin(B.yaw), cy = Math.cos(B.yaw), vx = me.vx || 0, vz = me.vz || 0, sp = Math.hypot(vx, vz);
  const steer = (x, z) => { I.f = clamp(-x * sy - z * cy, -1, 1); I.s = clamp(x * cy - z * sy, -1, 1); };
  if (dir && go) steer(dir.x, dir.z);
  else if (sp > 1.1) steer(-vx / sp, -vz / sp); // counter-strafe

  // ----- hands -----
  const busy = me.reloading; let want = main; const shot = main === 'shotgun', snipe = main === 'sniper';
  if (foe) {
    if (fd < 2.4 && have === 0) want = 'knife';
    else if (me.weapon === 'knife' && fd < 2.6 && B.runKnife) want = 'knife';
    else if (ak === 0 && pi > 0 && fd < (shot ? 4 : 13) && !(busy && me.weapon === main)) want = 'pistol'; // finish them off, then come back and load
    else if (pi > 0 && (shot && fd > (me.weapon === 'pistol' ? 10 : 15) || snipe && fd < (me.weapon === 'pistol' ? 6 : 4))) want = 'pistol'; // wrong distance for the big gun
  } else if (B.runKnife && dir && !B.last && !zone && t > B.quietAt && !busy) want = 'knife';
  else if (zone && !inZone && zd > 14 && !B.last && B.boldness > 0.45 && ak >= G.W[main].mag * .8) want = 'knife';
  if (hurt || loud && Math.hypot(loud.x - me.x, loud.z - me.z) < 12) B.quietAt = t + 2.5;
  if (want !== me.weapon && !(busy && !foe) && (B.askW !== want || t - B.askAt > 1.2)) { I.weapon = want; B.askW = want; B.askAt = t; }
  if (want === me.weapon) B.askW = null;

  const w = G.W[me.weapon];
  if (w && !w.melee) {
    const low = have === 0 && (!foe || fd > 2.4 || fleeing) || !foe && (!B.last || t - B.last.t > 1.6) && have < w.mag * 0.6;
    if (low && !busy && !I.weapon && t - B.reloadAt > 0.5) { I.reload = true; B.reloadAt = t; }
    if (B.mag != null && B.magW === me.weapon && have < B.mag) { B.shots += B.mag - have; B.shotAt = t; B.burst -= B.mag - have; }
    B.mag = have; B.magW = me.weapon; if (t - B.shotAt > w.reset) B.shots = 0;
    if (foe && vis && vis.vis && !busy && have > 0 && !fleeing) {
      const sn = me.weapon === 'sniper', sg = me.weapon === 'shotgun', tol = Math.max(0.42 / Math.max(fd, 1), 1.1 * D) * lerp(1.5, 1.05, s) * (sg ? 1.5 : 1), on = Math.abs(wrap(B.trueYaw - B.yaw)) < tol && Math.abs(B.truePitch - B.pitch) < tol * 1.6 + B.shots * w.kick;
      const calm = sg || sp < 1.3 || !sn && fd < 6 || me.weapon === 'pistol' && fd < 6;
      if (B.burst <= 0 && t > B.pauseUntil && on && !(sg && fd > 10) && !(sn && B.onFor < lerp(1.1, .55, s))) {
        B.burst = fd < 6 ? 6 + rnd() * 6 | 0 : fd < 14 ? 3 + rnd() * 4 | 0 : 1 + rnd() * 3 | 0;
        if (sn) B.burst = 1; else if (sg) B.burst = 2;
        B.pauseUntil = 0;
      }
      if (fd > (sn ? 6 : 13) && (sn || s > 0.3) && B.phase === 'stop') I.ads = true;
      if (B.burst > 0 && calm && (on || B.shots > 0 && t - B.shotAt < 0.25)) {
        if (w.auto) I.fire = true;
        else if (t >= B.clickAt) { I.fire = true; B.clickAt = t + w.gap * lerp(2, 1.25, s) * between(0.95, 1.4); }
      }
      if (B.burst <= 0 && !B.pauseUntil) { B.pauseUntil = t + lerp(0.75, 0.4, s) * between(0.8, 1.6) + fd * 0.01; if (B.phase === 'stop' && rnd() < 0.75) B.phaseUntil = t; }
    }
  } else if (w && foe && fd < w.range - 0.15 && Math.abs(wrap(yawTo(foe.x - me.x, foe.z - me.z) - B.yaw)) < 0.5 && t >= B.clickAt) {
    if (rnd() < 0.3) I.alt = true; else I.fire = true;
    B.clickAt = t + (I.alt ? w.altGap : w.gap) * between(1.05, 1.5);
  }

  // ----- dash and hop -----
  const clear = (x, z) => V.walk(me.x, me.y, me.z, me.x + x * 6.3, me.z + z * 6.3, P.R, 1) != null, keep = (x, z) => !inZone || Math.hypot(me.x + x * 6.3 - zone.x, me.z + z * 6.3 - zone.z) < zone.r + 1;
  if (me.dashReady && me.ground && t > B.dashAt && !B.fresh) {
    const spare = (me.dashN ?? 1) > 1; let d = null;
    if (foe && fd > 2 && !fleeing && me.weapon !== 'knife') { // out of the line of fire: sideways, closing in from afar and backing off up close
      const odds = hurt ? 0.8 : (spare ? 1.6 : 0.55) * lerp(0.7, 1.3, s) * dt;
      if (rnd() < odds) { const ux = (foe.x - me.x) / fd, uz = (foe.z - me.z) / fd, on = fd > 15 ? 0.8 : fd < 6 ? -0.4 : between(-0.2, 0.5);
        for (const k of rnd() < 0.5 ? [1, -1] : [-1, 1]) { let x = -uz * k + ux * on, z = ux * k + uz * on; const l = Math.hypot(x, z); x /= l; z /= l; if (clear(x, z) && keep(x, z)) { d = { x, z }; B.side = k; break; } } }
    } else if (dir && go) {
      const odds = fleeing ? 4 : hurt ? 30 : foe && me.weapon === 'knife' && fd < 9 ? 2.5 : !foe && dir.d > 5 && spare ? (zone && !inZone ? 1.6 : B.last ? 1.5 : 1) : 0;
      if (rnd() < odds * dt && clear(dir.x, dir.z)) d = dir;
    }
    if (d) { steer(d.x, d.z); I.dash = true; I.crouch = false; B.dashAt = t + (hurt ? between(0.8, 1.6) : between(1.2, 2.8)); if (foe) { B.phase = 'stop'; B.phaseUntil = t + between(0.25, 0.45); } }
  }
  if (!I.dash && dir && go && me.ground && !me.reloading && t > B.hopAt) { // hops keep speed over open ground, and now and then throw off someone's aim
    const far = !foe && dir.d > 5, dodge = foe && fd > 2.5 && fd < 22 && B.phase === 'strafe';
    if ((far || dodge && rnd() < 0.75) && V.walk(me.x, me.y, me.z, me.x + dir.x * 4, me.z + dir.z * 4, P.R, 0.5) != null) { I.jump = true; B.hopAt = t + (far ? (rnd() < 0.75 ? 0.35 : between(1.2, 3.5)) : between(1.2, 3)); } else B.hopAt = t + 0.4;
  }
  // ----- super jump: flat for a moment, then up. Now and then on the move, or to get out of trouble -----
  if (B.squat) { if (I.dash || !me.ground || t > B.squat + .5) B.squat = 0; else { I.crouch = true; if (t > B.squat) I.jump = true; else I.jump = false; } }
  else if (dir && go && me.ground && !me.leapCd && !me.reloading && !I.dash && !inZone && t > B.leapAt) { B.leapAt = t + (rnd() < .4 ? between(3, 6) : between(7, 16)); if (!foe && dir.d > 1.5 || hurt || fd > 9 && fd < 25) { B.squat = t + .24; I.crouch = true; I.jump = false; } }
  return I;
}

// Strafe, stop, shoot. Returns a direction, or {stop:true}
function fight(B, me, foe, fd, zone, inZone, t) {
  const V = nav, dx = (foe.x - me.x) / (fd || 1), dz = (foe.z - me.z) / (fd || 1);
  if (me.weapon === 'knife' && B.askW == null || fd < 3 && (me.mag || {})[me.weapon] === 0) return { x: dx, z: dz, d: fd, stop: fd < 1 };
  const rush = me.main === 'shotgun' && fd > 4; // useless from afar: close in, weaving
  if (rush && B.phase === 'stop' && !me.reloading) B.phaseUntil = 0;
  if (t > B.phaseUntil) {
    if (B.phase === 'stop') { B.phase = 'strafe'; B.phaseUntil = t + between(0.55, 1.35); B.flipAt = rnd() < 0.45 ? t + between(0.22, 0.6) : 1e9; if (rnd() < 0.5) B.side *= -1; B.push = rush ? 1.4 : me.weapon === 'sniper' && fd < 12 ? -0.5 : fd > 16 ? 0.7 : fd < 4 ? -0.35 : between(-0.25, 0.45); }
    else { B.phase = 'stop'; B.phaseUntil = t + lerp(0.6, 0.34, B.skill) * between(0.7, 1.4); }
  }
  if (B.phase === 'strafe' && t > B.flipAt) { B.flipAt = 1e9; B.side *= -1; } // a sudden change of direction
  if (B.phase === 'stop' && !me.reloading) return { stop: true };
  for (let i = 0; i < 2; i++) {
    let x = -dz * B.side + dx * B.push, z = dx * B.side + dz * B.push; const l = Math.hypot(x, z) || 1; x /= l; z /= l;
    const out = inZone && Math.hypot(me.x + x * 1.2 - zone.x, me.z + z * 1.2 - zone.z) > zone.r * 0.92;
    if (!out && V.walk(me.x, me.y, me.z, me.x + x * 0.8, me.z + z * 0.8, G.P.R, 0.6) != null) return { x, z, d: 1 };
    B.side *= -1;
  }
  return { stop: true };
}
// Face along an open line rather than into a wall
function pickView(me) {
  const o = { x: me.x, y: me.y + G.P.EYE(false), z: me.z }; let best = 0, bl = -1;
  for (let i = 0; i < 4; i++) { const a = rnd() * TAU, h = G.P.ray(o, G.dirOf(a, 0), 20), l = h ? h.t : 20; if (l > bl) { bl = l; best = a; } }
  return best;
}

G.Bots = {
  newBrain, think, nav: getNav,
  names: ['Marble', 'Cobble', 'Orbit', 'Pebble', 'Boulder', 'Cue', 'Globe', 'Bearing', 'Pinball', 'Rolo', 'Sphere', 'Buckshot', 'Pellet', 'Bocce', 'Gumball', 'Eclipse'],
};
}
