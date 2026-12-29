// Training course: one straight walled channel, one obstacle or drill per move. Runs alone, never touches the online lobby.
window.G = window.G || {};
{
const W = 3.2, B = [], pits = [], signs = [], gates = {}, cps = [], PAD = 8;
// The first 8 lessons each end in a pad: a bot in front of a closed gate. CUTS is where the pads go; Z() turns a plain course distance into the real one with the pads added,
// so floors and side walls that cross a cut simply stretch.
const CUTS = [11, 29.5, 44.5, 56.5, 73.2, 81, 89, 98.5], Z = d => d + PAD * CUTS.filter(c => c < d).length, raw = (x0, z0, x1, z1, y0, y1, mat, o) => { const b = Object.assign({ x0, y0, z0, x1, y1, z1, mat }, o); B.push(b); return b; };
const box = (x0, z0, x1, z1, ...r) => raw(x0, -Z(-z0), x1, -Z(-z1), ...r);
// The channel runs towards -z. Every z below counts metres down the course, so floor(12, 24) covers z -12 to -24.
const floor = (a, b, w = W) => box(-w, -b, w, -a, -5, 0, 'stone', { rise: 1, top: 'paving' });
const sides = (a, b, h = 5, mat = 'concrete', w = W) => { box(-w - .8, -b, -w, -a, -5, h, mat, { tall: 1 }); box(w, -b, w + .8, -a, -5, h, mat, { tall: 1 }); };
const across = (a, b, y0, y1, mat, o, w = W) => box(-w, -b, w, -a, y0, y1, mat, o);
const pit = (a, b) => pits.push([Z(a), Z(b)]);
const sign = (d, text, y = 3.5) => { signs.push({ z: -Z(d), text, y }); box(-W, -d - .1, W, -d + .1, y, y + .9, 'wood', { plain: 1, ghost: 1, noshot: 1 }); };
// Gates are solid at any height, so nothing jumps over them. Shots and grenades still clear a low one.
const gate = (id, a, b, h, w = W) => { gates[id] = Object.assign(box(-w, -b, w, -a, 0, h, 'timber', { gate: id, tall: 1 }), { open: 0 }); };
// Firing lines: invisible, solid for people at any height, open to shots and grenades. Only a stripe on the floor shows. They go away with the target.
const line = (id, z) => { gates[id] = Object.assign(raw(-W, -z - .1, W, -z, 0, 5, 'line', { gate: id, line: 1, tall: 1, noshot: 1 }), { open: 0 }); };
CUTS.forEach((c, k) => { const p = Z(c); line('l' + k, p + 2); gates['s' + k] = Object.assign(raw(-W, -p - 7.4, W, -p - 7, 0, 5, 'timber', { gate: 's' + k, tall: 1 }), { open: 0 }); signs.push({ z: -p - 6.85, text: 'SHOOT THE BOT', y: 3.6 }); raw(-W, -p - 6.95, W, -p - 6.75, 3.6, 4.5, 'wood', { plain: 1, ghost: 1, noshot: 1 }); });

// 1 walk
across(-2.8, -2, -5, 5, 'concrete', { tall: 1 }); floor(-2, 25); sides(-2, 12); sign(1.6, 'WALK');
box(-W, -4.6, .5, -4.2, 0, 2.4, 'stone'); box(-.5, -8.4, W, -8, 0, 2.4, 'stone');
// 2 jump: two low walls, a tall step, a gap
sides(12, 31, 5, 'stone'); sign(12, 'JUMP'); across(14, 14.45, 0, .9, 'timber'); across(17, 17.45, 0, .9, 'timber'); across(20, 22.4, 0, 1.55, 'timber'); pit(25, 27.6); floor(27.6, 31);
// 3 stepping stones
sides(31, 44); sign(31, 'KEEP HOPPING'); pit(31, 42.9); for (const a of [31.9, 34.65, 37.4, 40.15]) box(-1.5, -a - 1.7, 1.5, -a, /* spaced to match held-jump hops */ -5, 0, 'stone', { rise: 1, top: 'paving' });
// 4, 5 one dash, two dashes
floor(42.9, 49); sides(44, 73, 5, 'stone'); sign(45, 'DASH'); pit(49, 56); floor(56, 61); sign(57, 'DOUBLE DASH'); pit(61, 72.5);
// 6 flat: a slot under a wall
floor(72.5, 97.5); sides(73, 84); sign(74, 'GO FLAT'); across(76.5, 80, .75, 5, 'concrete', { tall: 1 });
// 7 super jump
sides(84, 90, 6.5, 'stone'); sign(82, 'SUPER JUMP'); across(86.5, 88, 0, 3.9, 'concrete');
// 8 team jump
sides(90, 100, 11); sign(91, 'TEAM JUMP'); across(96, 97.5, 0, 9, 'stone');
// 9 to 15 shooting range
floor(97.5, 122); sides(100, 122, 5, 'stone'); sign(101.5, 'SHOOTING RANGE');
for (const [a, b] of [[-W, -1], [1, W]]) box(a, -114.6, b, -114.2, 0, 1.06, 'stone');
const thin = box(-.9, -117.2, .9, -116.8, 0, 2.1, 'concrete'); gate('range', 121.4, 121.8, 3.4); line('lrange', Z(105));
// 16 sneaking
floor(122, 134.5); sides(122, 134.5); sign(123, 'BE QUIET'); gate('guard', 133.6, 134, 3.4);
// 17 grenade across a gap, with the landing circle in plain sight
floor(134.5, 140.5); pit(140.5, 143); floor(143, 150); sides(134.5, 150, 5, 'stone'); sign(135.5, 'GRENADE'); sign(144.2, 'LAND IT HERE', 3.7); line('lnade', Z(140.3)); const target = { z: -Z(145.6), r: 2.4 }; gate('arena', 149.2, 149.6, 3.4);
// 18, 19 small arena
const A = 8; floor(150, 169, A); sides(150, 169, 5, 'concrete', A); across(169, 169.8, -5, 5, 'concrete', { tall: 1 }, A + .8);
for (const s of [-1, 1]) box(Math.min(s * 4, s * (A + .8)), -150, Math.max(s * 4, s * (A + .8)), -149.2, -5, 5, 'concrete', { tall: 1 });
box(-5.6, -156.2, -3.2, -155.6, 0, 1.1, 'stone'); box(3.2, -156.2, 5.6, -155.6, 0, 1.1, 'stone'); box(-1.3, -154.4, 1.3, -153.8, 0, 2.3, 'concrete'); box(-7, -163, -5.4, -161.4, 0, 1.4, 'crate', { pen: true }); box(5.4, -163, 7, -161.4, 0, 1.4, 'crate', { pen: true }); box(-1.4, -165.4, 1.4, -164.8, 0, 1.1, 'stone');

// Safe spots to come back to after a fall: the furthest one you have reached counts
for (const d of [0, 13, 23.3, 28.6, 30.1, 46, 58, 73.6, 82.4, 92, 100, 122.8, 135.6, 151.2]) cps.push(Z(d));
const MAP = { name: 'Training', boxes: B, bounds: { x0: -A, x1: A, z0: -Z(169), z1: 2 }, navBounds: { x0: -A, x1: A, z0: -Z(169), z1: -Z(150) }, zones: [], callouts: [], spawns: [{ x: 0, y: 0, z: 0, yaw: 0 }], nav: [{ x: 0, y: 0, z: -Z(152) }] };

/* ---------- the lessons ---------- */
// api: what main.js lends us. {name} in a text is the player's own key for that action.
const LOAD = .4; // how full the throw bar has to be for a grenade to count
function make(api) {
  const { me, mk, drop, ents, W: GUN } = api, by = new Map(); let i = -1, n = 0, warn = 0, ring = null, load = 0, far = true, hops = 0, vy = 0, held = 0, t = 0, falls = 0, over = false, quiet = 0, opened = [];
  const dummy = (id, x, d, o = {}) => { const e = mk(id, { bot: true, mine: true, dummy: true, team: 1, name: 'Dummy', main: 'knife', weapon: 'knife', x, y: 0, z: -Z(d), home: [x, -Z(d)], face: Math.PI, hp: 100, shield: 0, alive: true, life: 1, ...o }); e.yaw = e.face; by.set(id, e); return e; };
  const clear = () => { for (const e of [...by.values()]) if (ents.has(e.id)) drop(e); by.clear(); };
  const open = id => { const g = gates[id]; if (g.open || !B.includes(g)) return; opened.push(g); B.splice(B.indexOf(g), 1); g.open = 1e-4; api.sound('zoneMine', .8); };
  // A moving lesson: get past the obstacle, then a bot drops in at the gate. Shooting it is the only way on.
  let up = false, shot = false;
  const past = d => ({ pad: true, over: () => me().z < -Z(d) && me().ground, done: () => shot });
  const guardBot = k => { up = true; const p = Z(CUTS[k]) + 5.2, e = dummy('g' + k, 0, 0, { name: 'Gatekeeper', slide: k > 1 ? 1 : 0 }); e.z = e.home[1] = -p; api.sound('respawn', .8); api.show(k, S.length, 'Shoot the bot', k ? 'That is the move. Now shoot the bot with {fire} to open the gate.' : 'Now aim at the bot and shoot it with {fire}. Every gate opens this way.'); };
  // a drill: put up dummies, count only the ones beaten the right way, put the others back
  const drill = (list, right, tip) => ({ begin() { n = 0; clear(); list.forEach(([x, d, o], k) => dummy('d' + k, x, d, o)); }, done: () => n >= list.length, count: () => list.length > 1 ? n + ' of ' + list.length : '',
    kill(v, w, part) { if (right(w, part, v)) { n++; return; } warn = 3; api.tip(tip); v.back = t + 1.2; } });
  const S = [
    { name: 'Look and walk', text: 'Look around with the mouse. Walk with {fwd} {left} {back} {right} and go around the walls.', ...past(10.5) },
    { name: 'Jump', text: 'Press {jump}. Hop the low walls, climb the big box, then clear the gap. If you just miss a ledge, you pull yourself up.', ...past(28) },
    { name: 'Keep hopping', text: 'Run, then hold {jump}: you jump again the moment you land. Cross the stones without stopping.', ...past(44.4) },
    { name: 'Dash', text: 'Press {dash} to dash, even in the air. Run, jump, then dash to clear this gap.', ...past(56.3) },
    { name: 'Double dash', text: 'You carry two dashes. Run, jump, dash, then dash again. In a match each one takes 9 seconds to come back.', ...past(72.8) },
    { name: 'Go flat', text: 'Hold {crouch} to go flat as a pancake and slide under the wall. Flat also hides you behind low cover.', ...past(80.6) },
    { name: 'Super jump', text: 'Go flat with {crouch}, then press {jump}. Hold {fwd} in the air to get over the wall. It takes you up one floor and is ready again after 3 seconds.', ...past(88.4) },
    { name: 'Team jump', text: 'Two flat players stacked up fly almost twice as high. Walk onto your flat teammate, go flat with {crouch}, press {jump}, and hold {fwd}.', begin() { clear(); dummy('pal', 0, 94, { team: 0, name: 'Teammate', pal: true, face: 0 }); }, ...past(97.9) },
    { name: 'Shoot', text: 'Shoot with {fire}. Stop moving first, because running makes you miss. Knock out the 3 dummies.', ...drill([[-1.8, 107], [1.9, 109], [0, 112]], w => w !== 'knife' && w !== 'nade', 'Use your gun for this one') },
    { name: 'Reload', text: 'You reload by yourself when the gun is empty. Press {reload} to do it early.', begin() { clear(); const e = me(), w = e.weapon; if (!GUN[w].melee) e.mag[w] = Math.min(e.mag[w], GUN[w].mag - 4); }, done: () => { const e = me(), w = GUN[e.weapon]; return !w.melee && !e.reloading && e.mag[e.weapon] >= w.mag; } },
    { name: 'Headshots', text: 'Hold {ads} to aim. These two only show their heads. A head hit does more than double damage.', ...drill([[-2.1, 115.2], [2.1, 115.2]], (w, part) => part === 'head', 'Aim for the head') },
    { name: 'Laser', text: 'Press {pistol} for your laser. Hold {fire} and keep the beam on the dummy until it pops. {ak} goes back to your main gun.', ...drill([[0, 108]], w => w === 'pistol', 'Use the laser') },
    { name: 'Shotgun', text: 'Press {store} for the store and pick the Shotgun. Get super close: one shot does it.', ...drill([[0, 107]], w => w === 'shotgun', 'Use the shotgun') },
    { name: 'Sniper', text: 'Open the store with {store} and pick the Sniper. Hold {ads} for the scope and hit the dummy at the far end.', ...drill([[2.2, 119.6]], w => w === 'sniper', 'Use the sniper') },
    { name: 'Shoot through walls', text: 'A sniper shot goes through thin walls and crates. Someone is hiding behind the painted target. Shoot it.', ...drill([[0, 118.2]], w => w === 'sniper', 'Use the sniper, through the wall'), end() { open('range'); open('lrange'); } },
    { name: 'Sneak up', text: 'Press {knife} for the club. Hold {walk} to walk quietly behind the guard and hit him with {fire}. From behind, one hit is enough. If he hears you, you start this part again.', begin() { n = 0; clear(); dummy('d0', 0, 131.2, { name: 'Guard', face: 0, guard: true }); }, done: () => n > 0,
      kill(v, w) { const a = me(); if (w === 'knife' && Math.cos(a.yaw - v.yaw) > .5) { n++; return; } warn = 3; api.tip(w === 'knife' ? 'Hit him from behind' : 'Use the club'); v.back = t + 1.2; }, end() { open('guard'); } },
    { name: 'Grenade', text: 'Hold {nade} to load it: the bar fills up. Let go to throw it across the gap and land it in the red circle. A quick tap does not count.', pick: [[1.8, 138.5], [-1.8, 138.5]], ...drill([[-1.1, 145.2, { hp: 60 }], [1.1, 146, { hp: 60 }]], w => w === 'nade', 'Use a grenade'), kill(v, w) { if (w === 'nade' && far && load >= LOAD) { n++; return; } warn = 3; api.tip(w === 'nade' ? far ? 'Hold it longer to load the throw' : 'Throw it from before the gap' : 'Use a grenade'); v.back = t + 1.2; }, end() { open('arena'); open('lnade'); } },
    { name: 'Real fight', text: 'These two shoot back. Use the cover, your dashes and your jumps. Stay safe for 8 seconds and you start healing.', begin() { n = 0; clear(); }, run() { if (!by.size && me().z < -Z(151.6)) for (const [k, x] of [[0, -5], [1, 5]]) by.set('x' + k, api.rival('x' + k, x, -Z(166.5))); }, done: () => n >= 2, count: () => n + ' of 2', kill() { n++; } },
    { name: 'Hold the ring', text: 'In King of the Hill, your team scores while you stand in the ring with no enemies inside. Hold it for 5 seconds.', begin() { clear(); held = 0; ring = { x: 0, y: 0, z: -Z(159.5), r: 3 }; }, done: () => held >= 5, count: () => Math.min(5, held).toFixed(0) + ' of 5 seconds' },
  ];
  const enter = k => { i = k; up = shot = false; hops = 0; const s = S[k]; api.picks((s.pick || []).map(([x, d], q) => [k * 10 + q + 1, x, 0, -Z(d)])); if (s.begin) s.begin(); api.show(k, S.length, s.name, s.text); };
  function next() { const s = S[i]; if (s.pad) { open('s' + i); open('l' + i); } if (s.end) s.end(); if (i + 1 >= S.length) { over = true; ring = null; clear(); api.finish(t, falls); return; } api.sound('reloadEnd', .8); enter(i + 1); }
  const spot = () => { let d = 0; for (const c of cps) if (me().far >= c) d = c; return d; };
  const place = () => { const s = MAP.spawns[0]; s.z = -spot(); s.x = 0; };
  return {
    get ring() { return ring; }, get own() { return ring && Math.hypot(me().x - ring.x, me().z - ring.z) < ring.r ? 0 : -1; }, get step() { return i; }, S, gates,
    start() { enter(0); }, place,
    kill(v, a, w, part) { if (over || v === me()) return; const s = S[i]; if (s.pad) { if (v.id === 'g' + i) { if (a === me() && w !== 'knife') shot = true; else { warn = 3; api.tip('Shoot it with your gun'); v.back = t + 1.2; } } return; } if (a === me() && s.kill) s.kill(v, w, part); else if (by.has(v.id) && !v.rival) v.back = t + 1.2; else if (v.rival) n++; },
    // Moves stay locked until the lesson that teaches them, so no part of the course can be skipped
    lock(inp) { const no = (k, name) => { warn = 2.5; api.tip(name + ' unlocks in step ' + (k + 1)); }; if (i < 3 && inp.dash) { inp.dash = null; no(3, 'Dash'); } if (i < 5 && inp.crouch) { inp.crouch = false; no(5, 'Going flat'); } if (i < 16 && (inp.nade || inp.nadeHold)) { inp.nade = null; inp.nadeHold = false; no(16, 'The grenade'); } },
    threw(p) { far = me().z > -Z(141); if (i === 16 && !far) { warn = 3; api.tip('Throw it from before the gap'); } else if (i === 16 && p < LOAD) { warn = 3; api.tip('Too short. Hold it longer to load the throw'); } },
    boom(b) { load = b.p || 0; if (i === 16 && far && load >= LOAD && Math.hypot(b.x, b.z - target.z) > target.r + .6) { warn = 3; api.tip('Missed. Land it in the red circle'); } },
    input(e) { if (e.slide && Math.abs(e.x) > 1.9) e.slide = e.x > 0 ? 1 : -1; return { yaw: e.face, pitch: 0, crouch: !!e.pal && !e.leap, s: e.slide ? e.slide * .45 : 0 }; },
    tick(dt) {
      if (over) return; t += dt; const e = me(); if (warn > 0 && (warn -= dt) <= 0) api.tip('');
      if (e.alive && e.ground) e.far = Math.max(e.far || 0, -e.z); place();
      if (e.y < -1.6 && e.alive) { falls++; api.move(0, -spot()); api.sound('smoke', .5); }
      // practice comes back quickly here
      e.dashCd = Math.min(e.dashCd, 1.2); e.nadeCd = Math.min(e.nadeCd, 1.5);
      for (const v of by.values()) {
        if (!v.dummy) continue; if (!v.alive && v.back && t > v.back) { v.back = 0; Object.assign(v, { alive: true, hp: v.home[2] || 100, shield: 0, x: v.home[0], y: 0, z: v.home[1], vx: 0, vy: 0, vz: 0, life: v.life + 1, crouch: false }); v.model && v.model.reset(); }
        if (v.pal && v.ground && Math.hypot(v.x - v.home[0], v.z - v.home[1]) > .4) { v.x = v.home[0]; v.z = v.home[1]; }
        if (v.guard && v.alive) { if (n < 1 && api.heard(v, 7.5)) { quiet = 1.6; api.move(0, -Z(122.8)); api.sound('zoneTheirs', .8); warn = 3.5; api.tip('He heard you. Back to the start: hold the quiet walk key'); } if (quiet > 0) { quiet -= dt; v.face = Math.atan2(-(e.x - v.x), -(e.z - v.z)); } else v.face = 0; }
      }
      if (ring) held = this.own === 0 && e.alive ? held + dt : 0;
      const s = S[i]; if (i === 2) { if (e.vy > 3 && vy < 1 && -e.z > Z(30) && -e.z < Z(43)) hops++; vy = e.vy; }
      if (s.pad && !up && s.over()) { if (i === 2 && hops < 3) { hops = 0; api.move(0, -Z(30.1)); warn = 3.5; api.tip('Hop from stone to stone. Hold the jump key the whole way'); } else guardBot(i); } if (e.y < -1) hops = 0; if (s.run) s.run(); api.count(s.count ? s.count() : ''); if (s.done()) next();
    },
    // gates sink into the floor
    gateTick(dt, f) { for (const g of opened) if (g.open < 1) { g.open = Math.min(1, g.open + dt / 1.1); f(g.gate, g.open); } },
    stop() { clear(); ring = null; for (const g of opened) { g.open = 0; B.push(g); } opened = []; MAP.spawns[0].z = 0; },
  };
}
G.Tutor = { MAP, Z, target, pits, signs, gates, thin, make };
}
