// Practice range: a walled yard with fixed targets on the left and room for bots on the right. Runs alone, never touches the online lobby.
window.G = window.G || {};
{
const B = [], X = 17, FAR = -45, signs = [], rnd = Math.random, clamp = (v, a, b) => v < a ? a : v > b ? b : v, between = (a, b) => a + rnd() * (b - a);
const box = (x0, z0, x1, z1, y0, y1, mat, o) => { const b = Object.assign({ x0, y0, z0, x1, y1, z1, mat }, o); B.push(b); return b; };
box(-X, FAR, X, 3, -5, 0, 'stone', { rise: 1, top: 'paving' });
for (const [a, b, c, d] of [[-X - .8, FAR - .8, -X, 3.8], [X, FAR - .8, X + .8, 3.8], [-X, FAR - .8, X, FAR], [-X, 3, X, 3.8]]) box(a, b, c, d, -5, 5.5, 'concrete', { tall: 1 });
// left: a lane with a target every few metres, behind a low fence you can hop
box(-8, -43, -7.7, -3, 0, .9, 'timber');
const LANE = [[-10, 5], [-14.6, 10], [-10.2, 20], [-14.2, 30], [-10.6, 40]];
for (const [x, d] of LANE) { const s = x < -12 ? -16.2 : -8.7; box(s - .06, -d - .06, s + .06, -d + .06, 0, 2.1, 'wood', { plain: 1 }); box(s - .62, -d - .05, s + .62, -d + .05, 2.1, 2.7, 'wood', { plain: 1 }); signs.push({ x: s, y: 1.95, z: -d + .05 - .1, w: 3.4, text: d + ' M' }); }
// right: cover, two decks with ramps, crates a sniper shoots through
const low = (x0, z0, x1, z1, h = 1.1) => box(x0, z0, x1, z1, 0, h, 'stone'), crate = (x, z, s = 2, h = 1.4) => box(x, z, x + s, z + s, 0, h, 'crate', { pen: true });
low(-4.2, -14, -1.2, -13.4); low(5, -12.6, 8, -12); crate(12, -16); crate(1, -22); box(-5.6, -24, -2.6, -23.4, 0, 2.3, 'concrete');
box(7, -27, 12, -22.5, 0, 1.2, 'stone', { rise: 1 }); box(7, -22.5, 12, -19, 0, 1.2, 'stone', { ramp: 'z-' }); box(12, -27, 15.4, -24.4, 0, 1.2, 'stone', { ramp: 'x-' });
low(-3, -33, 2, -32.4); crate(8, -35); box(12, -38, 15.6, -37.4, 0, 2.3, 'concrete');
box(-6.4, -42.6, 0, -38.6, 0, 2, 'stone', { rise: 1 }); box(0, -42.6, 5, -39.4, 0, 2, 'stone', { ramp: 'x-' });
const MAP = { name: 'Practice range', boxes: B, bounds: { x0: -X, x1: X, z0: FAR, z1: 3 }, navBounds: { x0: -7.3, x1: X, z0: FAR, z1: -6 }, zones: [], callouts: [], spawns: [{ x: 1, y: 0, z: 0, yaw: 0 }], nav: [{ x: 4, y: 0, z: -9 }] };

const MODES = {
  one: ['One at a time', 'A bot pops up, you shoot it, the next one pops up somewhere else. 30 in a row, and you get a score.'],
  slide: ['Back and forth', 'Bots step left and right. Good for tracking.'],
  still: ['Stand still', 'A bunch of bots stand still. Good for aiming at heads.'],
  run: ['Run around', 'Bots run, jump and dash all over the yard.'],
};
const ROUND = 30, MAX = 12, TIME = { slow: 3, normal: 1.8, fast: 1 }, PACE = { slow: .45, normal: .7, fast: 1 };

// api: what main.js lends us. set: the player's saved choices (rMode, rN, rSpeed, rShoot, rHp, rBack)
function make(api) {
  const { me, mk, drop, ents, set } = api, bots = new Set(), lane = []; let t = 0, id = 0, test = null, shots = 0, hits = 0, heads = 0, beaten = 0, landed = false, line = '';
  const nav = () => G.Bots.nav(), eye = () => { const e = me(); return { x: e.x, y: e.y + G.P.EYE(e.crouch), z: e.z }; };
  const clearOf = n => { for (const b of bots) if (b.alive && Math.hypot(b.x - n.x, b.z - n.z) < 1.7) return false; return true; };
  const wide = (V, n) => V.walk(n.x, n.y, n.z, n.x + 2, n.z, G.P.R, .3) != null && V.walk(n.x, n.y, n.z, n.x - 2, n.z, G.P.R, .3) != null;
  // Somewhere to stand: in plain sight of the player, except for bots that run around anyway
  function spot(mode) {
    const V = nav(), o = eye(), a = me(); let back = null;
    for (let i = 0; i < 90; i++) {
      const n = V.ok[rnd() * V.ok.length | 0], d = Math.hypot(n.x - a.x, n.z - a.z); if (d < 6 || !clearOf(n)) continue; back = back || n; if (mode === 'run') return n;
      if (d > 38 || mode === 'slide' && !wide(V, n) || !G.P.los(o, { x: n.x, y: n.y + .7, z: n.z }) || !G.P.los(o, { x: n.x, y: n.y + 1.3, z: n.z })) continue; return n;
    }
    return back || V.ok[0];
  }
  const faceMe = e => Math.atan2(-(me().x - e.x), -(me().z - e.z));
  function put(e, n) {
    api.spawn(e); const one = set.rHp === 'one'; Object.assign(e, { x: n.x, y: n.y, z: n.z, safeT: 0, hp: one ? 1 : 100, shield: one ? 0 : 50, born: t, gone: 0, way: rnd() < .5 ? 1 : -1, flip: t + between(.6, 1.6), hx: n.x }); e.yaw = faceMe(e); if (e.brain) e.brain.fresh = true;
  }
  function add(n) {
    const names = G.Bots.names, k = id++, gun = ['ak', 'shotgun', 'sniper'][k % 3], e = mk('r' + k, { bot: true, mine: true, dummy: true, team: 1, color: 1, name: names[k % names.length], main: gun, weapon: gun, brain: G.Bots.newBrain(.5) }); bots.add(e); put(e, n || spot(set.rMode)); return e;
  }
  const lose = e => { bots.delete(e); if (ents.has(e.id)) drop(e); }, clear = () => { for (const e of [...bots]) lose(e); };
  function show() {
    const m = set.rMode, on = test && !test.over, s = [m, on, test && test.over, bots.size].join(); if (s === line) return; line = s;
    api.show(MODES[m][0], m === 'one' ? on ? 'Shoot each bot before it is gone.' : test ? 'Press {addbot} to go again, or {bots} for the bot menu.' : 'Press {addbot} to start, or {bots} for the bot menu.' : '{bots} opens the bot menu. {addbot} adds a bot where you aim.');
  }
  const wipe = () => { shots = hits = heads = beaten = 0; };
  // starts the chosen mode from scratch
  function go() { clear(); wipe(); test = null; if (set.rMode === 'one') { test = { n: 0, got: 0, miss: 0, at: t + 1.2, sum: 0, over: false }; api.say('Get ready', ROUND + ' bots, one at a time'); } else for (let i = 0; i < set.rN; i++) add(); line = ''; show(); }
  function next(dt) {
    const q = test; if (!q || q.over) return; const e = [...bots].find(b => b.alive);
    if (e) { if (t - e.born > TIME[set.rSpeed]) { q.miss++; q.at = t + .25; lose(e); api.sound('empty', 1); } return; }
    if (t < q.at) return; if (q.n >= ROUND) { q.over = true; const best = set.rBest || (set.rBest = {}), old = best[set.rSpeed] | 0; best[set.rSpeed] = Math.max(old, q.got); api.save(); api.say(q.got + ' of ' + ROUND, (q.got ? 'About ' + (q.sum / q.got).toFixed(2) + ' seconds each. ' : '') + (q.got > old ? 'New best!' : 'Your best: ' + Math.max(old, q.got)), 6); api.sound(q.got * 2 >= ROUND ? 'win' : 'count', .8); return; }
    q.n++; add(); api.sound('ui', 1);
  }
  return {
    range: true, ring: null, own: -1, MODES, MAX, bots, get stats() { return { shots, hits, heads, beaten, test }; }, go, clear: () => { clear(); test = null; },
    start() { for (const [x, d] of LANE) { const e = mk('t' + d, { bot: true, mine: true, dummy: true, still: true, team: 1, color: 1, name: d + ' m', main: 'knife', weapon: 'knife', x, y: 0, z: -d, yaw: Math.PI, hp: 100, shield: 50, alive: true, life: 1 }); lane.push(e); } show(); },
    // {addbot}: one more where you aim, or the start of a one-at-a-time round
    more() {
      if (set.rMode === 'one') return go(); if (bots.size >= MAX) return api.say('', 'That is the most: ' + MAX + ' bots', 1.6);
      const a = me(), o = eye(), d = G.dirOf(a.yaw, a.pitch), h = G.P.ray(o, d, 40), l = Math.max(0, (h ? h.t : 14) - .5), n = nav().nearest(o.x + d.x * l, Math.max(0, o.y + d.y * l), o.z + d.z * l); add(n && Math.hypot(n.x - a.x, n.z - a.z) > 1.5 && clearOf(n) ? n : null); api.sound('respawn', .7);
    },
    count(n) { set.rN = clamp(n, 0, MAX); if (set.rMode === 'one') return; while (bots.size > set.rN) lose([...bots].pop()); while (bots.size < set.rN) add(); },
    wipe,
    kill(v, a) { if (v === me()) return; if (a === me() && !v.still) beaten++; if (v.still) { v.back = t + 1.2; return; } v.gone = t; if (test && !test.over) { test.got++; test.sum += t - v.born; test.at = t + .35; } },
    hit(part, w) { if (w === 'nade' || w === 'knife') return; landed = true; if (part === 'head') heads++; }, shot() { shots++; if (landed) hits++; landed = false; },
    lock() {}, threw() {}, boom() {},
    input(e) {
      if (e.still) return { yaw: Math.PI, pitch: 0 }; if (!e.alive) return { yaw: e.yaw, pitch: 0 };
      const fights = set.rShoot !== 'off', m = set.rMode, dt = api.dt(), b = e.brain; b.skill = { easy: .15, normal: .5, hard: .85 }[set.rShoot] ?? .5;
      if (m !== 'run' && b.tgt == null) { b.yaw = faceMe(e); b.pitch = 0; if (!fights) return this.legs(e, { yaw: b.yaw, pitch: 0 }, m); }
      const I = G.Bots.think(b, e, { ents: fights && me().alive && me().safeT <= 0 ? [e, me()] : [e], mode: 'ffa', zone: null, time: api.time(), noises: fights ? api.noises() : [] }, dt) || { yaw: e.yaw, pitch: 0 };
      if (m === 'run') return I; I.jump = I.dash = I.crouch = false; I.f = I.s = 0; return this.legs(e, I, m);
    },
    legs(e, I, m) {
      if (m !== 'slide') return I; const w = e.way; if (Math.abs(e.x - e.hx) > 2 && (e.x - e.hx) * w > 0 || t > e.flip || t > e.flip - .5 && Math.abs(e.vx) < .1) { e.way = Math.abs(e.x - e.hx) > 2 ? Math.sign(e.hx - e.x) : -w; e.flip = t + between(.6, 1.7); }
      const x = e.way * PACE[set.rSpeed]; I.f = -x * Math.sin(I.yaw); I.s = x * Math.cos(I.yaw); return I;
    },
    tick(dt) {
      t += dt; const e = me(); e.dashCd = Math.min(e.dashCd, 1.2); e.nadeCd = Math.min(e.nadeCd, 1.5);
      for (const v of lane) if (!v.alive && t > v.back) { Object.assign(v, { alive: true, hp: 100, shield: 50, life: v.life + 1 }); v.model && v.model.reset(); }
      for (const v of [...bots]) if (!v.alive) { const again = set.rMode !== 'one' && set.rBack === 'on'; if (again ? t - v.gone > 1 : t - v.gone > 1.5) again ? put(v, spot(set.rMode)) : lose(v); }
      next(dt); show(); const q = test, pct = shots ? Math.round(hits / shots * 100) + '% hit' : ''; api.count(q ? `${q.got} of ${q.over ? ROUND : q.n}${pct ? ', ' + pct : ''}` : `${beaten} beaten${pct ? ', ' + pct : ''}${heads ? ', ' + heads + ' head' : ''}`);
    },
    gateTick() {}, stop() { clear(); for (const e of lane) if (ents.has(e.id)) drop(e); lane.length = 0; test = null; },
  };
}
G.Range = { MAP, make, MODES, MAX, pits: [], signs, gates: {}, wide: 1 };
}
