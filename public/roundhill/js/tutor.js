// Training course: one straight walled channel, one obstacle or drill per move. Runs alone, never touches the online lobby.
window.G = window.G || {};
{
const W = 3.2, B = [], pits = [], signs = [], gates = {}, cps = [];
const box = (x0, z0, x1, z1, y0, y1, mat, o) => { const b = Object.assign({ x0, y0, z0, x1, y1, z1, mat }, o); B.push(b); return b; };
// The channel runs towards -z. Every z below counts metres down the course, so floor(12, 24) covers z -12 to -24.
const floor = (a, b, w = W) => box(-w, -b, w, -a, -5, 0, 'stone', { rise: 1, top: 'paving' });
const sides = (a, b, h = 5, mat = 'concrete', w = W) => { box(-w - .8, -b, -w, -a, -5, h, mat, { tall: 1 }); box(w, -b, w + .8, -a, -5, h, mat, { tall: 1 }); };
const across = (a, b, y0, y1, mat, o, w = W) => box(-w, -b, w, -a, y0, y1, mat, o);
const pit = (a, b) => pits.push([a, b]);
const sign = (d, text, y = 3.5) => { signs.push({ z: -d, text, y }); box(-W, -d - .1, W, -d + .1, y, y + .9, 'wood', { plain: 1, ghost: 1, noshot: 1 }); };
const gate = (id, a, b, h, w = W) => { gates[id] = Object.assign(box(-w, -b, w, -a, 0, h, 'timber', { gate: id }), { open: 0 }); };

// 1 walk
across(-2.8, -2, -5, 5, 'concrete', { tall: 1 }); floor(-2, 25); sides(-2, 12); sign(1.6, 'WALK');
box(-W, -4.6, .5, -4.2, 0, 2.4, 'stone'); box(-.5, -8.4, W, -8, 0, 2.4, 'stone');
// 2 jump: two low walls, a tall step, a gap
sides(12, 31, 5, 'stone'); sign(12, 'JUMP'); across(14, 14.45, 0, .9, 'timber'); across(17, 17.45, 0, .9, 'timber'); across(20, 22.4, 0, 1.55, 'timber'); pit(25, 27.6); floor(27.6, 31);
// 3 stepping stones
sides(31, 44); sign(31, 'KEEP HOPPING'); pit(31, 44); for (const a of [32, 35, 38, 41]) box(-1.5, -a - 2, 1.5, -a, -5, 0, 'stone', { rise: 1, top: 'paving' });
// 4, 5 one dash, two dashes
floor(44, 49); sides(44, 73, 5, 'stone'); sign(45, 'DASH'); pit(49, 56); floor(56, 61); sign(57, 'DOUBLE DASH'); pit(61, 72.5);
// 6 flat: a slot under a wall
floor(72.5, 97.5); sides(73, 84); sign(74, 'GO FLAT'); across(76.5, 80, .75, 5, 'concrete', { tall: 1 });
// 7 super jump
sides(84, 90, 6.5, 'stone'); sign(82, 'SUPER JUMP'); across(86.5, 88, 0, 4.8, 'concrete');
// 8 team jump
sides(90, 100, 11); sign(91, 'TEAM JUMP'); across(96, 97.5, 0, 9, 'stone');
// 9 to 15 shooting range
floor(97.5, 122); sides(100, 122, 5, 'stone'); sign(101.5, 'SHOOTING RANGE');
for (const [a, b] of [[-W, -1], [1, W]]) box(a, -114.6, b, -114.2, 0, 1.06, 'stone');
const thin = box(-.9, -117.2, .9, -116.8, 0, 2.1, 'concrete'); gate('range', 121.4, 121.8, 3.4);
// 16 sneaking
floor(122, 134.5); sides(122, 134.5); sign(123, 'BE QUIET'); gate('guard', 133.6, 134, 3.4);
// 17 grenade over a wall
floor(134.5, 150); sides(134.5, 150, 5, 'stone'); sign(135.5, 'GRENADE'); gate('pit', 141, 141.5, 3.2); gate('arena', 149.2, 149.6, 3.4);
// 18, 19 small arena
const A = 8; floor(150, 169, A); sides(150, 169, 5, 'concrete', A); across(169, 169.8, -5, 5, 'concrete', { tall: 1 }, A + .8);
for (const s of [-1, 1]) box(Math.min(s * 4, s * (A + .8)), -150, Math.max(s * 4, s * (A + .8)), -149.2, -5, 5, 'concrete', { tall: 1 });
box(-5.6, -156.2, -3.2, -155.6, 0, 1.1, 'stone'); box(3.2, -156.2, 5.6, -155.6, 0, 1.1, 'stone'); box(-1.3, -154.4, 1.3, -153.8, 0, 2.3, 'concrete'); box(-7, -163, -5.4, -161.4, 0, 1.4, 'crate', { pen: true }); box(5.4, -163, 7, -161.4, 0, 1.4, 'crate', { pen: true }); box(-1.4, -165.4, 1.4, -164.8, 0, 1.1, 'stone');

// Safe spots to come back to after a fall: the furthest one you have reached counts
for (const d of [0, 13, 23.3, 28.6, 46, 58, 73.6, 82.4, 92, 100, 122.8, 135.6, 151.2]) cps.push(d);
const MAP = { name: 'Training', boxes: B, bounds: { x0: -A, x1: A, z0: -169, z1: 2 }, navBounds: { x0: -A, x1: A, z0: -169, z1: -150 }, zones: [], callouts: [], spawns: [{ x: 0, y: 0, z: 0, yaw: 0 }], nav: [{ x: 0, y: 0, z: -152 }] };

/* ---------- the lessons ---------- */
// api: what main.js lends us. {name} in a text is the player's own key for that action.
function make(api) {
  const { me, mk, drop, ents, W: GUN } = api, by = new Map(); let i = -1, n = 0, warn = 0, ring = null, held = 0, t = 0, falls = 0, over = false, quiet = 0, opened = [];
  const dummy = (id, x, d, o = {}) => { const e = mk(id, { bot: true, mine: true, dummy: true, team: 1, name: 'Dummy', main: 'knife', weapon: 'knife', x, y: 0, z: -d, home: [x, -d], face: Math.PI, hp: 100, shield: 0, alive: true, life: 1, ...o }); e.yaw = e.face; by.set(id, e); return e; };
  const clear = () => { for (const e of [...by.values()]) if (ents.has(e.id)) drop(e); by.clear(); };
  const open = id => { const g = gates[id]; if (g.open || !B.includes(g)) return; opened.push(g); B.splice(B.indexOf(g), 1); g.open = 1e-4; api.sound('zoneMine', .8); };
  const past = d => () => me().z < -d && me().ground;
  // a drill: put up dummies, count only the ones beaten the right way, put the others back
  const drill = (list, right, tip) => ({ begin() { n = 0; clear(); list.forEach(([x, d, o], k) => dummy('d' + k, x, d, o)); }, done: () => n >= list.length, count: () => list.length > 1 ? n + ' of ' + list.length : '',
    kill(v, w, part) { if (right(w, part, v)) { n++; return; } warn = 3; api.tip(tip); v.back = t + 1.2; } });
  const S = [
    { name: 'Look and walk', text: 'Look around with the mouse. Walk with {fwd} {left} {back} {right} and go around the walls.', done: past(10.5) },
    { name: 'Jump', text: 'Press {jump}. Hop the low walls, climb the big box, then clear the gap. If you just miss a ledge, you pull yourself up.', done: past(28) },
    { name: 'Keep hopping', text: 'Run, then hold {jump}: you jump again the moment you land. Cross the stones without stopping.', done: past(44.4) },
    { name: 'Dash', text: 'Press {dash} to dash, even in the air. Run, jump, then dash to clear this gap.', done: past(56.3) },
    { name: 'Double dash', text: 'You carry two dashes. Run, jump, dash, then dash again. In a match each one takes 9 seconds to come back.', done: past(72.8) },
    { name: 'Go flat', text: 'Hold {crouch} to go flat as a pancake and slide under the wall. Flat also hides you behind low cover.', done: past(80.6) },
    { name: 'Super jump', text: 'Go flat with {crouch}, then press {jump}. Hold {fwd} in the air to sail over the wall. It is ready again after 3 seconds.', done: past(88.4) },
    { name: 'Team jump', text: 'Two flat players stacked up fly almost twice as high. Walk onto your flat teammate, go flat with {crouch}, press {jump}, and hold {fwd}.', begin() { clear(); dummy('pal', 0, 94, { team: 0, name: 'Teammate', pal: true, face: 0 }); }, done: past(97.9) },
    { name: 'Shoot', text: 'Shoot with {fire}. Stop moving first, because running makes you miss. Knock out the 3 dummies.', ...drill([[-1.8, 107], [1.9, 109], [0, 112]], w => w !== 'knife' && w !== 'nade', 'Use your gun for this one') },
    { name: 'Reload', text: 'You reload by yourself when the gun is empty. Press {reload} to do it early.', begin() { clear(); const e = me(), w = e.weapon; if (!GUN[w].melee) e.mag[w] = Math.min(e.mag[w], GUN[w].mag - 4); }, done: () => { const e = me(), w = GUN[e.weapon]; return !w.melee && !e.reloading && e.mag[e.weapon] >= w.mag; } },
    { name: 'Headshots', text: 'Hold {ads} to aim. These two only show their heads. A head hit does more than double damage.', ...drill([[-2.1, 115.2], [2.1, 115.2]], (w, part) => part === 'head', 'Aim for the head') },
    { name: 'Sidearm', text: 'Press {pistol} for your sidearm and knock out the dummy with it. {ak} goes back to your main gun.', ...drill([[0, 108]], w => w === 'pistol', 'Use the sidearm') },
    { name: 'Shotgun', text: 'Press {store} for the store and pick the Shotgun. Get super close: one shot does it.', ...drill([[0, 107]], w => w === 'shotgun', 'Use the shotgun') },
    { name: 'Sniper', text: 'Open the store with {store} and pick the Sniper. Hold {ads} for the scope and hit the dummy at the far end.', ...drill([[2.2, 119.6]], w => w === 'sniper', 'Use the sniper') },
    { name: 'Shoot through walls', text: 'A sniper shot goes through thin walls and crates. Someone is hiding behind the painted target. Shoot it.', ...drill([[0, 118.2]], w => w === 'sniper', 'Use the sniper, through the wall'), end() { open('range'); } },
    { name: 'Sneak up', text: 'Press {knife} for the club. Hold {walk} to walk quietly behind the guard and hit him with {fire}. From behind, one hit is enough.', begin() { n = 0; clear(); dummy('d0', 0, 131.2, { name: 'Guard', face: 0, guard: true }); }, done: () => n > 0,
      kill(v, w) { const a = me(); if (w === 'knife' && Math.cos(a.yaw - v.yaw) > .5) { n++; return; } warn = 3; api.tip(w === 'knife' ? 'Hit him from behind' : 'Use the club'); v.back = t + 1.2; }, end() { open('guard'); } },
    { name: 'Grenade', text: 'Hold {nade} to throw further, let go to throw. Get it over the wall. It ticks, explodes, then leaves smoke for 5 seconds. Green balls are spare grenades.', pick: [[1.8, 138.5], [-1.8, 138.5]], ...drill([[-1.2, 145, { hp: 60 }], [1.2, 146, { hp: 60 }]], w => w === 'nade', 'Use a grenade'), end() { open('pit'); open('arena'); } },
    { name: 'Real fight', text: 'These two shoot back. Use the cover, your dashes and your jumps. Stay safe for 8 seconds and you start healing.', begin() { n = 0; clear(); }, run() { if (!by.size && me().z < -151.6) for (const [k, x] of [[0, -5], [1, 5]]) by.set('x' + k, api.rival('x' + k, x, -166.5)); }, done: () => n >= 2, count: () => n + ' of 2', kill() { n++; } },
    { name: 'Hold the ring', text: 'In King of the Hill, your team scores while you stand in the ring with no enemies inside. Hold it for 5 seconds.', begin() { clear(); held = 0; ring = { x: 0, y: 0, z: -159.5, r: 3 }; }, done: () => held >= 5, count: () => Math.min(5, held).toFixed(0) + ' of 5 seconds' },
  ];
  const enter = k => { i = k; const s = S[k]; api.picks((s.pick || []).map(([x, d], q) => [k * 10 + q + 1, x, 0, -d])); if (s.begin) s.begin(); api.show(k, S.length, s.name, s.text); };
  function next() { const s = S[i]; if (s.end) s.end(); if (i + 1 >= S.length) { over = true; ring = null; clear(); api.finish(t, falls); return; } api.sound('reloadEnd', .8); enter(i + 1); }
  const spot = () => { let d = 0; for (const c of cps) if (me().far >= c) d = c; return d; };
  const place = () => { const s = MAP.spawns[0]; s.z = -spot(); s.x = 0; };
  return {
    get ring() { return ring; }, get own() { return ring && Math.hypot(me().x - ring.x, me().z - ring.z) < ring.r ? 0 : -1; }, get step() { return i; }, S, gates,
    start() { enter(0); }, place,
    kill(v, a, w, part) { if (over || v === me()) return; const s = S[i]; if (a === me() && s.kill) s.kill(v, w, part); else if (by.has(v.id) && !v.rival) v.back = t + 1.2; else if (v.rival) n++; },
    // jump ahead: finish this lesson and stand where the next one starts
    skip() { if (over) return; const start = [0, 12.8, 29.2, 46, 58, 73.6, 82.4, 92, 102.5, 102.5, 102.5, 102.5, 102.5, 102.5, 102.5, 122.8, 135.6, 151.2, 151.2]; if (i === 14 || i === 13) open('range'); next(); if (over) return; const e = me(), d = start[i]; if (e.far < d) { e.far = d; api.move(0, -d); } },
    input(e) { return { yaw: e.face, pitch: 0, crouch: !!e.pal && !e.leap }; },
    tick(dt) {
      if (over) return; t += dt; const e = me(); if (warn > 0 && (warn -= dt) <= 0) api.tip('');
      if (e.alive && e.ground) e.far = Math.max(e.far || 0, -e.z); place();
      if (e.y < -1.6 && e.alive) { falls++; api.move(0, -spot()); api.sound('smoke', .5); }
      // practice comes back quickly here
      e.dashCd = Math.min(e.dashCd, 1.2); e.nadeCd = Math.min(e.nadeCd, 1.5);
      for (const v of by.values()) {
        if (!v.dummy) continue; if (!v.alive && v.back && t > v.back) { v.back = 0; Object.assign(v, { alive: true, hp: v.home[2] || 100, shield: 0, x: v.home[0], y: 0, z: v.home[1], vx: 0, vy: 0, vz: 0, life: v.life + 1, crouch: false }); v.model && v.model.reset(); }
        if (v.pal && v.ground && Math.hypot(v.x - v.home[0], v.z - v.home[1]) > .4) { v.x = v.home[0]; v.z = v.home[1]; }
        if (v.guard && v.alive) { if (api.heard(v, 9)) { if (quiet <= 0) { warn = 3; api.tip('He heard you. Back off, wait, then walk slowly'); } quiet = 2.6; } if (quiet > 0) { quiet -= dt; v.face = Math.atan2(-(e.x - v.x), -(e.z - v.z)); } else v.face = 0; }
      }
      if (ring) held = this.own === 0 && e.alive ? held + dt : 0;
      const s = S[i]; if (s.run) s.run(); api.count(s.count ? s.count() : ''); if (s.done()) next();
    },
    // gates sink into the floor
    gateTick(dt, f) { for (const g of opened) if (g.open < 1) { g.open = Math.min(1, g.open + dt / 1.1); f(g.gate, g.open); } },
    stop() { clear(); ring = null; for (const g of opened) { g.open = 0; B.push(g); } opened = []; MAP.spawns[0].z = 0; },
  };
}
G.Tutor = { MAP, pits, signs, gates, thin, make };
}
