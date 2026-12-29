// The game: input, movement, gunplay, modes, sync, HUD.
{
let MAP = G.MAP, tut = null; // tut: the running tutorial, if any
const { P, W, Art, Sfx, Net, Bots } = G, $ = id => document.getElementById(id), WN = ['ak', 'pistol', 'knife', 'sniper', 'shotgun'], MAIN = ['ak', 'sniper', 'shotgun'], AMMO = ['ak', 'sniper', 'shotgun', 'pistol'];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = Math.random, now = () => performance.now() / 1000;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), num = (v, d = 0) => Number.isFinite(v) ? v : d, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const Board = G.Board, Skins = G.Skins;
const COLORS = ['#d8452e', '#2f7fd6', '#f0a81e', '#8a4fd0', '#e8468f', '#18b3c4', '#f2f2ee', '#3b3f8f'];
// Colours are relative to whoever is looking: you and your team are blue, every enemy is red
const BLUE = '#2f7fd6', RED = '#d8452e', sideC = t => !me || t === me.team ? BLUE : RED;
const RULES = { ffa: { name: 'Free for all', time: 300 }, koth: { name: 'King of the Hill', time: 300, move: 45 } };
const CAP = 12, HP = 100, SH = 50, DASH_CD = 9, DASHES = 2, REST = 8, REGEN = 3, BOTS = { ffa: 9, koth: 8 }, GOAL = 15, FULL = 10, // free for all: bots fill the match up to 10 players, each person takes a bot's place. King of the Hill: 4 bots a team
  MOST = 14, SKILL = { off: 0, easy: .2, normal: .48, hard: .8 }, HOP_STEP = .8, HOP_MAX = 7.2, SUPER = 12.9, SQUASH = .15, LEAP_CD = 0, TEAM = 20.4;

/* ---------- settings ---------- */
const set = { name: '', sens: 0.45, fov: 103, vol: 0.7, gfx: 'low', bots: 'normal', chat: 'on', gun: 'ak', bang: 4, mode: 'ffa', rMode: 'still', rN: 6, rSpeed: 'normal', rShoot: 'off', rHp: 'full', rBack: 'on', xType: 'cross', xColor: '#7dffb2', xSize: 7, xThick: 2, xGap: 3, xAlpha: 1, xOutW: 1, xOutC: '#000000', xMove: 'on', xDot: 'off', xDotSize: 3, xTall: 0, xRot: 0, xOuter: 'off', xOuterL: 4, xOuterG: 8, xHit: 'on', xHitC: '#ffffff', xHitS: 1, xAds: 4, xAdsC: '#ff4b2b', binds: {} };
try { Object.assign(set, JSON.parse(localStorage.getItem('roundhill') || '{}')); } catch {}
delete set.skin;
// crosshairs saved by older versions
if (/-dot$/.test(set.xType)) { set.xType = set.xType.slice(0, -4); set.xDot = 'on'; set.xDotSize = set.xThick + 1; } if (set.xType === 'dot') { set.xType = 'none'; set.xDot = 'on'; set.xDotSize = set.xThick + 1; } if (set.xOut === 'off') set.xOutW = 0; delete set.xOut;
// action: [label, default key]. Mouse buttons are Mouse0-4; the wheel is WheelUp / WheelDown.
const ACTS = { fwd: ['Forward', 'KeyW'], back: ['Back', 'KeyS'], left: ['Left', 'KeyA'], right: ['Right', 'KeyD'], jump: ['Jump', 'Space'], crouch: ['Go flat (crouch)', 'KeyC'], walk: ['Walk quietly', 'ShiftLeft'], dash: ['Dash', 'KeyE'], fire: ['Shoot', 'Mouse0'], ads: ['Aim, heavy swing', 'Mouse2'], nade: ['Grenade, hold for distance', 'KeyG'], reload: ['Reload', 'KeyR'], store: ['Store', 'KeyB'], ak: ['Main gun', 'Digit1'], pistol: ['Laser', 'Digit2'], knife: ['Club', 'Digit3'], last: ['Last weapon', 'KeyQ'], scores: ['Scores', 'Tab'], bots: ['Practice range: bot menu', 'KeyF'], addbot: ['Practice range: add a bot, start', 'KeyT'], chat: ['Chat', 'Enter'] };
{ const b = {}; for (const a in ACTS) b[a] = set.binds && typeof set.binds[a] === 'string' ? set.binds[a] : ACTS[a][1]; set.binds = b; }
const keyName = c => !c ? 'Not set' : ({ Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5', WheelUp: 'Wheel up', WheelDown: 'Wheel down', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', AltRight: 'Right Alt', CapsLock: 'Caps' })[c] || c.replace(/^(Key|Digit|Arrow)/, '');
const actsOf = c => Object.keys(ACTS).filter(a => set.binds[a] === c);
if (!set.b5) { set.b5 = 1; set.bang = 4; } // Piledriver is the house sound
if (set.v !== 2) { set.v = 2; set.gfx = 'low'; } // everyone starts on Low once; High can still be chosen
const save = () => { try { localStorage.setItem('roundhill', JSON.stringify(set)); } catch {} };
if (['Roundboy', 'Orb Gary', 'Marble', 'Cueball', 'Boulder', 'Player'].includes(set.name)) set.name = ''; // the old random names: everyone picks their own now

/* ---------- scene ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: set.gfx === 'high', alpha: false, powerPreference: 'high-performance' });
renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, 1, 0.03, 300); cam.rotation.order = 'YXZ'; scene.add(cam);
const world3 = MAP.build(scene), fx = Art.makeFx(scene), vm = Art.makeViewmodel(cam);
const ring = new THREE.Group(); {
  const m = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false }), wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .55, 48, 1, true), m);
  wall.position.y = .28; const disc = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 48), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .8, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = .03; ring.add(wall, disc); ring.visible = false; scene.add(ring);
}
const baseFov = () => { const h = set.fov * Math.PI / 180; return 2 * Math.atan(Math.tan(h / 2) / (16 / 9)) * 180 / Math.PI; };
let resK = 1, slowN = 0, frN = 0, frSum = 0, shN = 0;
// If frames keep running late, lower the drawing resolution a step instead of stuttering.
// Keeps 60 frames a second: when frames run late the picture gets a little less sharp, step by step, and sharper again once there is room.
// If less sharpness does not help, the screen or something else is the limit, so it goes back.
let calmN = 0, calmNeed = 24, tried = [], stuck = 0;
const ratio = () => Math.min(devicePixelRatio || 1, set.gfx === 'high' ? 1.25 : .85) * resK;
function pace(dt) {
  if (dt > .09 || document.hidden) { frN = frSum = 0; return; } frSum += dt; if (++frN < 45) return; const avg = frSum / frN; txt('fps', Math.round(1 / avg) + ' FPS'); frN = frSum = 0;
  if (stuck > 0) { stuck--; return; } const late = avg > .0182; slowN = late ? slowN + 1 : 0; calmN = late ? 0 : calmN + 1;
  if (slowN >= 2 && resK > .55) { tried.push(avg); if (tried.length >= 3 && tried[tried.length - 3] < avg * 1.06) { resK = Math.min(1, resK / .7225); tried = []; stuck = 40; } else { resK = Math.max(.55, resK * .85); calmNeed = Math.min(400, calmNeed * 1.6); } slowN = 0; renderer.setPixelRatio(ratio()); }
  else if (calmN >= calmNeed && resK < 1) { resK = Math.min(1, resK * 1.08); calmN = 0; tried = []; renderer.setPixelRatio(ratio()); }
}
let lastQ = ''; function size() { if (lastQ !== set.gfx) { lastQ = set.gfx; world3.quality(set.gfx === 'low'); fx.quality(set.gfx === 'low'); document.documentElement.classList.toggle('low', set.gfx === 'low'); } const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio()); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); renderer.shadowMap.enabled = set.gfx === 'high'; scene.traverse(o => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.needsUpdate = true); }); }
addEventListener('resize', size);

/* ---------- entities ---------- */
const ents = new Map(); let me = null, T = 0, playing = false, noises = [];
function mk(id, o = {}) {
  const e = { id, name: '?', color: 0, team: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, crouch: false, ground: true, alive: false, hp: HP, shield: SH, boost: 0, main: 'ak', weapon: 'ak', last: 'pistol', mag: {}, kills: 0, deaths: 0, life: 0,
    fireT: 0, equipT: 0, relT: 0, reloading: false, shots: 0, bloom: 0, shotAt: -9, rp: 0, ry: 0, dashN: DASHES, dashCd: 0, nadeCd: 0, leapCd: 0, dashT: 0, dx: 0, dz: 0, dashReady: true, streak: 0, hurtAt: -9, safeT: 0, deadAt: -9, stepD: 0, ads: 0, trig: false, snaps: [], mine: false, ...o };
  ents.set(id, e); return e;
}
function drop(e) { if (e.tag) { e.tag.material.map.dispose(); e.tag.material.dispose(); e.tag = null; } if (e.bar) { scene.remove(e.bar); e.bar = null; } if (e.model) { scene.remove(e.model.group); e.model.dispose(); e.model = null; } ents.delete(e.id); }
const css = e => e === me || ((match.mode === 'koth' || tut) && me && e.team === me.team) ? BLUE : RED;
const foe = (a, b) => a !== b && (match.mode === 'ffa' && !tut || a.team !== b.team);
function dress(e) { const c = css(e); if (e.model && e.tint === c) return; if (e.model) { scene.remove(e.model.group); e.model.dispose(); } e.model = Art.makeCharacter(c); e.tint = c; e.model.group.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(e.model.group); e.model.group.visible = false; }
const ARMS = ['ak', 'shotgun', 'sniper']; // what bots carry, picked again every life
function spawn(e) {
  if (e.bot && !tut) e.main = ARMS[rnd() * ARMS.length | 0];
  let best = null, bs = -1e9;
  for (const s of MAP.spawns) {
    let sc = rnd() * 4, near = 999;
    for (const o of ents.values()) if (o.alive && foe(e, o)) { const d = Math.hypot(o.x - s.x, o.z - s.z); sc -= 60 / (d + 1); near = Math.min(near, d); if (d < 24 && P.los({ x: s.x, y: s.y + 1.5, z: s.z }, { x: o.x, y: o.y + 1.5, z: o.z })) sc -= 14; }
    if (near < 999 && near > 24) sc -= (near - 24) * .6; // big map: come back near the action, not a long walk from it
    if (match.mode === 'koth') { const z = MAP.zones[match.z]; sc -= Math.hypot(z.x - s.x, z.z - s.z) * .12; }
    if (sc > bs) { bs = sc; best = s; }
  }
  Object.assign(e, { x: best.x, y: best.y, z: best.z, yaw: best.yaw, pitch: 0, vx: 0, vy: 0, vz: 0, hp: HP, shield: SH, alive: true, ground: true, crouch: false, leap: false, flatT: 0, leapCd: 0, reloading: false, relT: 0, cook: false, spare: 0, dashT: 0, dashN: DASHES, dashCd: 0, dashReady: true, streak: 0, rp: 0, ry: 0, bloom: 0, shots: 0, bn: 0, safeT: 1.5, weapon: e.main, last: 'pistol', equipT: .4, fireT: 0, ads: 0, life: e.life + 1, boost: 0, hurtBy: null });
  for (const w of AMMO) e.mag[w] = W[w].mag; // spare ammo never runs out, only the magazine does
  if (e.model) e.model.reset();
  if (e === me) { look.yaw = e.yaw; look.pitch = 0; vm.set(e.main); Sfx.play('respawn', null, .6); $('dead').hidden = true; }
}

/* ---------- match ---------- */
const match = { id: 0, mode: 'ffa', left: 0, ph: 'play', z: 0, zt: 0, sc: [0, 0], own: -1, pk: [], bl: 'normal' };
let evenT = 0, host = false, hostGone = 0, acc = 0, evS = [], evH = [], seq = 1, joinT = 0; const seen = new Map();
const pushS = a => { evS.push([seq++, ...a]); if (evS.length > 18) evS.shift(); }, pushH = a => { evH.push([seq++, ...a]); if (evH.length > 14) evH.shift(); };
function fresh() { Object.assign(match, { id: match.id + 1, left: RULES[match.mode].time, ph: 'play', z: 0, zt: RULES.koth.move, sc: [0, 0], own: -1 }); reset(); }
function reset() { nades.length = 0; G.smokes.length = 0; if (host) match.pk = []; for (const e of ents.values()) { e.kills = 0; e.deaths = 0; e.aids = 0; e.run = 0; e.powT = 0; if (e.mine) spawn(e); } $('end').hidden = true; feed.textContent = ''; if (playing) say(RULES[match.mode].name, match.mode === 'ffa' ? `First to ${GOAL} kills on real players. Bots only give points.` : 'Hold the ring. Most points in 5 minutes wins.', 3); }
const leader = () => [...ents.values()].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths)[0];
const humans = () => [...ents.values()].filter(e => !e.bot);
// Bots belong to the match, not to one player: anyone can change them, whoever runs the match carries it out
function setBots(v, tell = true) {
  if (!(v in SKILL)) return; set.bots = v; save(); if (!playing) return; if (host) useBots(v); else if (tell) pushH(['b', v]);
}
function useBots(v) { if (match.bl === v) return; match.bl = v; for (const e of ents.values()) if (e.bot && e.brain) e.brain.skill = SKILL[v]; botNews(); }
function botNews() { say('', match.bl === 'off' ? 'Bots turned off' : 'Bots set to ' + match.bl, 2.2); }
function hostTick(dt) {
  const R = RULES[match.mode], hs = humans(), bots = [...ents.values()].filter(e => e.bot), want = match.bl === 'off' ? 0 : Math.min(BOTS[match.mode], Math.max(0, (match.mode === 'ffa' ? FULL : MOST) - hs.length) & (match.mode === 'koth' ? ~1 : ~0));
  const nb = [0, 0]; for (const b of bots) nb[b.team]++; const more = nb[0] > nb[1] ? 0 : 1; // bots are split evenly, people even themselves out in sync()
  if (bots.length > want) drop(bots.filter(b => match.mode !== 'koth' || b.team === more).sort((a, b) => a.kills - b.kills)[0]);
  else if (bots.length < want) {
    let i = 0; while (ents.has('b' + i)) i++;
    const used = new Set(bots.map(b => b.ni)); let ni = 0; do ni = rnd() * Bots.names.length | 0; while (used.has(ni));
    spawn(mk('b' + i, { bot: true, mine: true, ni, name: Bots.names[ni], color: i + 1, team: nb[0] === nb[1] ? i % 2 : 1 - more, brain: Bots.newBrain(clamp(SKILL[match.bl] + (rnd() - .5) * .2, 0, 1)) }));
  } else if (match.mode === 'koth' && nb[more] - nb[1 - more] > 1) { const b = bots.find(b => b.team === more); b.team = 1 - more; spawn(b); }
  if (match.ph === 'play' && ents.size < 2) return; // alone: the clock and scoring wait for someone to join
  match.left -= dt;
  if (match.ph === 'end') { if (match.left <= 0) fresh(); return; }
  if (match.mode === 'koth') {
    const z = MAP.zones[match.z], inn = [0, 0];
    for (const e of ents.values()) if (e.alive && Math.hypot(e.x - z.x, e.z - z.z) < z.r && Math.abs(e.y - z.y) < 1.8) inn[e.team]++;
    match.own = inn[0] && inn[1] ? 2 : inn[0] ? 0 : inn[1] ? 1 : -1;
    if (match.own === 0 || match.own === 1) match.sc[match.own] += dt;
    match.zt -= dt; if (match.zt <= 0) { match.zt = R.move; match.z = (match.z + 1) % MAP.zones.length; match.own = -1; }
  }
  if (match.left <= 0 || match.mode === 'ffa' && match.ph === 'play' && match.left < R.time - 5 && leader().kills >= GOAL) { // free for all: time is up, or somebody got there first. The first seconds are skipped: last round's score can still be on its way
    match.ph = 'end'; match.left = 9; }
}
let shownEnd = 0;
function endScreen() {
  if (match.ph !== 'end') { shownEnd = 0; return; }
  if (shownEnd === match.id) { $('endt').textContent = 'Next round in ' + Math.max(0, Math.ceil(match.left)); return; }
  shownEnd = match.id; let win, txt;
  if (match.mode === 'ffa') { const l = leader(); win = l === me; txt = win ? 'You win' : l.name + ' wins'; }
  else { const [a, b] = match.sc, t = a > b ? 0 : 1; win = a !== b && me.team === t; txt = Math.floor(a) === Math.floor(b) ? 'Draw' : (me.team === t ? 'Your team wins' : 'Enemy team wins'); }
  $('endh').textContent = txt; $('ends').textContent = `You: ${me.kills} kills, ${me.aids | 0} assists, ${me.deaths} deaths`; $('end').hidden = false; Sfx.play(win ? 'win' : 'lose', null); if (win) { Skins.earn(50); $('ends').textContent += ', +50 points'; }
}

/* ---------- combat ---------- */
// Assists: anyone else who did at least 20 damage in the last 10 seconds
const AID_T = 10, AID_MIN = 20, AID = 2, helpers = (v, by) => tut ? [] : Object.entries(v.hurtBy || {}).filter(([id, q]) => id !== by && id !== v.id && q.n >= AID_MIN && T - q.t <= AID_T && ents.has(id)).sort((a, b) => b[1].n - a[1].n).slice(0, 3).map(([id]) => id);
function damage(v, dmg, by, part, w) {
  if (!v.alive || match.ph !== 'play' || v.safeT > 0) return;
  const dmg0 = dmg, x = Math.min(v.boost || 0, dmg); v.boost = (v.boost || 0) - x; dmg -= x; // bonus shield goes first and never comes back by itself
  const s = Math.min(v.shield, dmg); v.shield -= s; v.hp -= dmg - s; v.hurtAt = T;
  const a = ents.get(by); if (a && a !== v) { const h = v.hurtBy || (v.hurtBy = {}), q = h[by] || (h[by] = { n: 0, t: T }); if (T - q.t > AID_T) q.n = 0; q.n += dmg0; q.t = T; }
  if (v === me) { Sfx.play('hurt', null); if (a) hurtFrom(a); }
  if (v.hp <= 0) { v.hp = 0; const aid = helpers(v, by); pushH(['k', v.id, by, w, part, aid]); onKill(v.id, by, w, part, aid); }
}
// Kill streak titles: kills in a row without dying. Everyone counts everyone from the kills they hear about
const TITLES = [[2, 'Double Trouble'], [3, 'On a Roll'], [5, 'Wrecking Ball'], [7, 'Rampage'], [10, 'Unstoppable'], [15, 'Woodyville Legend']];
const titleOf = n => { let t = ''; for (const [k, name] of TITLES) if (n >= k) t = name; return t; };
function feedLine(parts, mine) { const li = document.createElement('li'); for (const [t, c, k] of parts) { const s = document.createElement('span'); s.textContent = t; if (c) s.style.color = c; if (k) s.className = k; li.append(s); } if (mine) li.className = 'me'; feed.append(li); while (feed.children.length > 5) feed.firstChild.remove(); setTimeout(() => li.remove(), 6000); }
// Streak rewards: 5 in a row gives a 100 point bonus shield, 10 doubles your damage for 10 seconds, and so on, taking turns
const BOOST = 100, POWER = 10, power = e => T < (e.powT || 0), gift = n => n < 5 || n % 5 ? '' : n % 10 ? 'Bonus shield: +100 health' : `Double damage for ${POWER} seconds`;
function streaks(v, a) {
  const was = v.run | 0; v.run = 0; v.powT = 0; if (!a || a === v) return; a.run = (a.run | 0) + 1; const n = a.run, hit = TITLES.find(t => t[0] === n) || (n > 15 && n % 5 === 0);
  if (was >= 3) feedLine([[a.name, css(a)], ['ended ' + titleOf(was), '', 'w'], [v.name, css(v)]], a === me || v === me);
  const won = gift(n); if (won && n % 10 === 0) a.powT = T + POWER; else if (won && a.mine && a.alive) a.boost = BOOST;
  if (!hit) return; const t = titleOf(n); if (a === me) { say(t, n + ' kills in a row' + (won ? '. ' + won : ''), won ? 3.6 : 2.4); Sfx.play('zoneMine', null, .8); } if (n >= 3) feedLine([[a.name, css(a)], [t + ', ' + n + ' in a row' + (won ? n % 10 === 0 ? ', double damage' : ', +100 shield' : ''), '', 'st']], a === me);
}
function onKill(vid, by, w, part, aid = []) {
  const v = ents.get(vid), a = ents.get(by); if (!v) return; v.hurtBy = null;
  const help = aid.map(id => ents.get(id)).filter(e => e && e !== a && e !== v); for (const e of help) { if (e.mine) e.aids = (e.aids | 0) + 1; if (e === me) { Skins.earn(AID); say('', `Assist: ${v.name}  +${AID} points`, 1.6); Sfx.play('zoneMine', null, .6); } }
  if (v.mine) { v.deaths++; v.reloading = false; }
  v.alive = false; v.deadAt = T; v.hp = 0; if (tut) tut.kill(v, a, w, part);
  if (v.model && v !== me) { const d = a ? { x: v.x - a.x, y: 0, z: v.z - a.z } : { x: 0, y: 0, z: 1 }, l = Math.hypot(d.x, d.z) || 1; v.model.die({ x: d.x / l, y: 0, z: d.z / l }); }
  if (v === me) Sfx.play('fah', null); // everyone pops like a balloon: the model does it, see Art.onPop
  if (a && a !== v && a.mine) { if (!v.bot) a.kills++; a.streak++; if (a.streak % 2 === 0 && a.dashN < DASHES && ++a.dashN === DASHES) a.dashCd = 0; }
  if (a === me && v !== me) { Sfx.play('kill', null); marker('kill'); say('', (part === 'head' ? 'Headshot: ' : 'Eliminated: ') + v.name + (tut ? '' : `  +${v.bot ? 10 : 20} points`), 1.6); }
  if (v === me) { tip('dtip'); deathCam(); $('dead').hidden = false; $('killer').textContent = a && a !== me ? a.name : 'yourself'; $('killw').textContent = a ? `${W[w] ? W[w].name : ''}${part === 'head' ? ', headshot' : ''}, ${Math.max(0, Math.ceil(a.hp + a.shield + (a.boost || 0)))} health left` : ''; keys.ads = false; }
  if (!tut) { if (a === me && v !== me) { Board.kill(!v.bot, (me.run | 0) + 1); Skins.earn(v.bot ? 10 : 20); } if (v === me) Board.death(); }
  const all = e => !tut && e && !e.bot ? [['\u2605' + (e === me ? Board.me.p : e.all | 0).toLocaleString('en-US'), '', 'all']] : []; // people show their all-time kills
  feedLine([[a ? a.name : '?', a && css(a)], ...(a === v ? [] : all(a)), ...help.flatMap(e => [['+', '', 'w'], [e.name, css(e), 'aid']]), [(W[w] ? W[w].name : '') + (part === 'head' ? ' headshot' : ''), '', 'w'], [v.name, css(v)], ...all(v)], a === me || v === me); if (!tut) streaks(v, a);
}
function strike(a, v, dmg, part, w, p) {
  if (match.ph !== 'play') return; if (power(a)) dmg *= 2;
  fx.hit(p, part === 'head'); if (v.model && v !== me) v.model.jiggle(clamp(dmg / 45, .5, 2));
  if (tut && tut.hit && a === me) tut.hit(part, w); if (a === me) { marker(part === 'head' ? 'head' : 'hit'); Sfx.play(part === 'head' ? 'headshot' : 'hit', null); }
  if (v.mine) damage(v, dmg, a.id, part, w); else pushH(['h', v.id, a.id, dmg, part, w, v.life]);
}
const nearest = (a, o, d, max) => { let r = null; for (const v of ents.values()) { if (!v.alive || !foe(a, v)) continue; const h = P.rayBody(o, d, v); if (h && h.t < max && (!r || h.t < r.t)) r = { ...h, v }; } return r; };
const at = (o, d, t) => ({ x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t });
const tmp = new THREE.Vector3();
const eyeOf = e => ({ x: e.x, y: e.y + (e.eye || P.EYE(e.crouch)), z: e.z });
function spreadOf(e, w) {
  const sp = Math.hypot(e.vx, e.vz) / w.run; let s = w.spread + e.bloom;
  if (!e.ground) s += w.moveSpread * (e.bot ? 2.4 : 1.5); else if (sp > .3) s += w.moveSpread * Math.min(1, (sp - .3) * 1.6);
  if (w.scope) return s - w.spread * Math.min(1, e.ads * 1.02); // the scope removes everything but movement
  return s * (e.crouch && e.ground ? .8 : 1) * lerp(1, .7, e.ads);
}
const RELOAD = { pistol: 'reloadPistol', shotgun: 'reloadShotgun' };
function shoot(e, w) {
  if (w.pellets) return blast(e, w);
  const o = eyeOf(e), s = spreadOf(e, w) * Math.sqrt(rnd()), an = rnd() * 6.283, d = G.dirOf(e.yaw + e.ry + Math.cos(an) * s, e.pitch + e.rp + Math.sin(an) * s);
  let from = 0, mul = 1, end = 90, skip = null, hit = null, oo = o;
  for (let i = 0; i < 3; i++) {
    const wall = P.ray(oo, d, 90 - from, skip), h = nearest(e, o, d, wall ? from + wall.t : 90);
    if (h) { hit = h; end = h.t; break; }
    if (!wall) { end = 90; break; }
    end = from + wall.t; fx.impact(at(o, d, end), wall.n);
    if ((w.pierce ? wall.box.mat !== 'ground' && wall.exit - wall.t < w.pierce : wall.box.pen && wall.exit - wall.t < 2.2) && i < 2) { skip = wall.box; from += wall.exit + .01; oo = at(o, d, from); if (w.pierce) fx.impact(oo, d); else mul *= .6; } else break;
  }
  const b = at(o, d, end);
  if (hit && w.beam) hit.part = 'body'; // the laser has no headshots
  if (hit && e.bot && hit.part === 'head') { // a bot gets one headshot per life of the person it is shooting, the rest count as body hits
    const k = e.heads || (e.heads = {}); if (k[hit.v.id] === hit.v.life) hit.part = 'body'; else k[hit.v.id] = hit.v.life; }
  if (hit) strike(e, hit.v, Math.round(w[hit.part] * mul * G.falloff(w, end)), hit.part, e.weapon, b);
  shotFx(e, e.weapon, b); pushS([e.id, WN.indexOf(e.weapon), r2(b.x), r2(b.y), r2(b.z)]);
  // recoil: climbs, then sways; the view carries it, so shots stay on the crosshair
  const n = e.shots, ak = e.weapon === 'ak', climb = ak ? (n < 2 ? .55 : n < 8 ? 1.35 : .35) : 1;
  e.rp += w.kick * climb * lerp(1, .8, e.ads); if (ak && n > 4) e.ry += w.kick * .95 * Math.sin((n - 4) * .62) * (e.crouch ? .8 : 1); else e.ry += (rnd() - .5) * w.kick * .4;
  e.bloom = Math.min(w.maxBloom, e.bloom + w.bloom); e.shots++; e.shotAt = T; e.safeT = 0;
}
// Shotgun: pellets land separately, damage on each person is added up and dealt as one hit
function blast(e, w) {
  const o = eyeOf(e), cone = spreadOf(e, w), got = new Map(), ends = [];
  for (let k = 0; k < w.pellets; k++) {
    const s = k ? cone * Math.sqrt((k - rnd() * .8) / (w.pellets - 1)) : 0, an = k * 2.4 + rnd() * .9, d = G.dirOf(e.yaw + e.ry + Math.cos(an) * s, e.pitch + e.rp + Math.sin(an) * s), wall = P.ray(o, d, 60), h = nearest(e, o, d, wall ? wall.t : 60), end = h ? h.t : wall ? wall.t : 60, b = at(o, d, end); ends.push(b);
    if (h) { const g = got.get(h.v) || { dmg: 0, head: 0, n: 0, b }; g.dmg += w[h.part] * G.falloff(w, end); g.n++; if (h.part === 'head') g.head++; got.set(h.v, g); } else if (wall) fx.impact(b, wall.n);
  }
  for (const [v, g] of got) { const dmg = Math.round(g.dmg); if (dmg > 0) strike(e, v, dmg, g.head * 2 > g.n ? 'head' : 'body', e.weapon, g.b); }
  const b = ends[0]; shotFx(e, e.weapon, b, ends); pushS([e.id, WN.indexOf(e.weapon), r2(b.x), r2(b.y), r2(b.z)]);
  e.rp += w.kick * lerp(1, .8, e.ads); e.ry += (rnd() - .5) * w.kick * .4; e.shots++; e.shotAt = T; e.safeT = 0;
}
function shotFx(e, wn, b, ends) {
  if (tut && tut.shot && e === me) tut.shot(); if (e === me) { vm.muzzle(tmp); vm.fire(false); } else if (e.model) { e.model.muzzle(tmp); e.model.fire(W[wn].beam ? .2 : 1); } else return;
  const a = { x: tmp.x, y: tmp.y, z: tmp.z }; const tint = e === me ? 0xffd04d : foe(me, e) ? 0xff5a3c : 0x5ab4ff; if (W[wn].beam) { if (!e.beam || T - e.beamT > .2) e.beam = { x: b.x, y: b.y, z: b.z }; e.beamTo = b; e.beamT = T; } else if (wn === 'ak') fx.bolt(a, b, tint); else fx.tracer(a, b, tint, wn === 'sniper' ? 'heavy' : W[wn] && W[wn].pellets ? 'thin' : ''); if (W[wn] && W[wn].pellets) for (let k = 1; k < 7; k++) { // the other pellets: real ones for your own shots, a matching spray for others
    if (ends) fx.tracer(a, ends[k], tint, 'thin'); else { const l = Math.min(12, Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)), u = l / (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) || 1), j = () => (rnd() - .5) * l * .11; fx.tracer(a, { x: a.x + (b.x - a.x) * u + j(), y: a.y + (b.y - a.y) * u + j(), z: a.z + (b.z - a.z) * u + j() }, tint, 'thin'); } }
  if (e !== me && !W[wn].beam) fx.flash(a); { const deep = Skins.shaped(e === me ? Skins.look() : e.skin), at = e === me ? null : e; Sfx.play(wn, at, 1, deep ? .6 : 1); if (deep && !W[wn].beam) Sfx.play('deep', at, wn === 'ak' ? .8 : 1); } noises.push({ x: e.x, z: e.z, t: T, id: e.id });
}
function stab(e, alt) {
  const w = W.knife, o = eyeOf(e); let r = null, bd = null;
  for (const a of [0, .14, -.14, .28, -.28]) { const d = G.dirOf(e.yaw + a, e.pitch), wall = P.ray(o, d, w.range), h = nearest(e, o, d, wall ? wall.t : w.range); if (h) { r = h; bd = d; break; } }
  if (e === me) vm.fire(alt); else e.model && e.model.melee();
  Sfx.play('knife', e === me ? null : e); pushS([e.id, 2, 0, 0, 0]); e.safeT = 0;
  if (r) { const back = Math.cos(wrap(r.v.yaw - e.yaw)) > .6; Sfx.play('knifeHit', r.v); strike(e, r.v, (alt ? w.alt : w.dmg) * (back ? 2 : 1), 'body', 'knife', at(o, bd, r.t)); }
}
function swap(e, wn) { if (!wn || wn === e.weapon || !W[wn]) return; e.last = e.weapon; e.weapon = wn; e.equipT = W[wn].equip; e.reloading = false; e.shots = 0; e.bloom = 0; e.ads = 0; e.boltAt = 0; if (e === me) { vm.set(wn); Sfx.play('equip', null, .6); } }

/* ---------- grenades: every browser flies its own copy, only the thrower's copy deals damage ---------- */
const nades = [], shells = [...Array(14)].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.11, 12, 8), new THREE.MeshLambertMaterial({ color: '#22282b' })); m.visible = false; scene.add(m); return m; });
const blasts = [...Array(6)].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: '#ffb35c', transparent: true, opacity: 0, depthWrite: false })); m.visible = false; m.t = 9; scene.add(m); return m; });
const DARK = new THREE.Color('#22282b'), HOT = new THREE.Color('#ff3b1f'); let nadeAcc = 0;
function launch(id, p, v) { if (nades.length >= shells.length) nades.shift(); nades.push({ id, x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, t: W.nade.fuse, ping: 0, tk: 0 }); }
function toss(e, q) { // q: 0 for a tap, 1 for a full hold
  const w = W.nade, sp = lerp(w.near, w.far, q), o = eyeOf(e), d = G.dirOf(e.yaw, e.pitch), wall = P.ray(o, d, .6), p = at(o, d, wall ? Math.max(0, wall.t - .15) : .45), v = { x: d.x * sp + e.vx * .5, y: d.y * sp + 2 + 1.5 * q, z: d.z * sp + e.vz * .5 };
  if (e.nadeCd <= 0) e.nadeCd = w.cd; else e.spare--; e.safeT = 0; launch(e.id, p, v); pushH(['g', e.id, r2(p.x), r2(p.y), r2(p.z), r2(v.x), r2(v.y), r2(v.z)]); Sfx.play('throw', e === me ? null : e); if (e === me) vm.dash();
}
function fly(n, h) {
  n.vy -= P.GRAV * h; let left = h;
  for (let k = 0; k < 3 && left > 1e-5; k++) {
    const s = Math.hypot(n.vx, n.vy, n.vz); if (s < .02) return; const d = { x: n.vx / s, y: n.vy / s, z: n.vz / s }, hit = P.ray(n, d, s * left + .11);
    if (!hit) { n.x += n.vx * left; n.y += n.vy * left; n.z += n.vz * left; return; }
    const go = Math.max(0, hit.t - .11), b = n.vx * hit.n.x + n.vy * hit.n.y + n.vz * hit.n.z; n.x += d.x * go; n.y += d.y * go; n.z += d.z * go; left -= go / s;
    n.vx = (n.vx - 1.42 * b * hit.n.x) * .78; n.vy = (n.vy - 1.42 * b * hit.n.y) * .78; n.vz = (n.vz - 1.42 * b * hit.n.z) * .78; if (Math.abs(b) > 2 && T - n.ping > .1) { n.ping = T; Sfx.play('bounce', n); }
  }
}
// the edge of the map sends it back, even above the wall
function keepIn(n) { const b = MAP.bounds, r = .12; if (n.x < b.x0 + r) { n.x = b.x0 + r; n.vx = Math.abs(n.vx) * .4; } else if (n.x > b.x1 - r) { n.x = b.x1 - r; n.vx = -Math.abs(n.vx) * .4; } if (n.z < b.z0 + r) { n.z = b.z0 + r; n.vz = Math.abs(n.vz) * .4; } else if (n.z > b.z1 - r) { n.z = b.z1 - r; n.vz = -Math.abs(n.vz) * .4; } }
function boom(n) {
  if (tut) tut.boom(n);
  const w = W.nade, m = blasts.sort((a, b) => b.t - a.t)[0], c = { x: n.x, y: n.y + .15, z: n.z }; m.t = 0; m.position.set(c.x, c.y, c.z); Sfx.play('boom', n); fx.steam({ x: n.x, y: n.y + .4, z: n.z }, true);
  const a = ents.get(n.id); if (!a || !a.mine) return;
  for (const v of [...ents.values()]) {
    if (!v.alive || (v !== a && !foe(a, v))) continue; const mid = { x: v.x, y: v.y + P.SHAPE(v.crouch).mid, z: v.z }, d = Math.max(0, Math.hypot(mid.x - c.x, mid.y - c.y, mid.z - c.z) - .4); if (d >= w.radius) continue;
    if (!P.los(c, mid) && !P.los(c, { x: v.x, y: v.y + P.SHAPE(v.crouch).hy, z: v.z })) continue;
    const dmg = Math.round(w.dmg * (1 - .85 * d / w.radius)); if (v === a) damage(v, Math.round(dmg * .6), a.id, 'body', 'nade'); else strike(a, v, dmg, 'body', 'nade', mid);
  }
}
// Smoke bomb: a solid cloud for five seconds. The same balls for everyone, so nobody gets a clearer view
const cloudGeo = (() => { const p = [], n = [], q = new THREE.Vector3(); let k = 5; const rr = () => (k = k * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 15; i++) { const g = new THREE.IcosahedronGeometry(i ? 1.15 + rr() * .3 : 1.9, 1).toNonIndexed(), a = i * 2.39996, y = i ? 1 - (i - .5) / 7 : 0, h = Math.sqrt(Math.max(0, 1 - y * y)), R = i ? 1.6 : 0; g.translate(Math.cos(a) * h * R, y * R * .8, Math.sin(a) * h * R); g.computeVertexNormals(); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; })();
const cloudMat = new THREE.MeshLambertMaterial({ color: '#767d80', emissive: '#2a2e30', side: THREE.DoubleSide }), clouds = [...Array(8)].map(() => { const m = new THREE.Mesh(cloudGeo, cloudMat); m.visible = false; scene.add(m); return m; });
function puffUp(n) { const f = P.floorAt(n.x, n.y + .3, n.z), y = Math.max(n.y, f) - f < 2.5 ? f + 1.1 : n.y; if (G.smokes.length >= clouds.length) G.smokes.shift(); G.smokes.push({ x: n.x, y, z: n.z, t: 0, r: 0, spin: rnd() * 6 }); Sfx.play('smoke', n); }
function smokeTick(dt) {
  const L = W.smoke; for (let i = G.smokes.length - 1; i >= 0; i--) { const s = G.smokes[i]; s.t += dt; s.k = Math.min(1, 1 - Math.pow(1 - Math.min(1, s.t / .45), 3)) * clamp((L.last - s.t) / .5, 0, 1); s.r = L.radius * s.k; if (s.t >= L.last) G.smokes.splice(i, 1); }
  clouds.forEach((m, i) => { const s = G.smokes[i]; m.visible = !!s && s.k > .01; if (m.visible) { m.position.set(s.x, s.y, s.z); m.scale.setScalar(s.k); m.rotation.y = s.spin + s.t * .12; } });
  let q = 0; for (const s of G.smokes) q = Math.max(q, clamp((s.r + .35 - Math.hypot(cam.position.x - s.x, cam.position.y - s.y, cam.position.z - s.z)) / .5, 0, 1)); const v = $('fogged'); if (v.hidden === q > 0) v.hidden = !(q > 0); if (q > 0) v.style.opacity = (q * .97).toFixed(2);
}
function nadeTick(dt) {
  smokeTick(dt);
  nadeAcc = Math.min(.1, nadeAcc + dt); while (nadeAcc >= 1 / 120) { nadeAcc -= 1 / 120; for (let i = nades.length - 1; i >= 0; i--) { const n = nades[i]; fly(n, 1 / 120); keepIn(n); if ((n.tk -= 1 / 120) <= 0) { n.tk = lerp(.06, .26, Math.max(0, n.t / W.nade.fuse)); Sfx.play('tick', n); } /* ticks faster and faster */ if ((n.t -= 1 / 120) <= 0) { nades.splice(i, 1); boom(n); puffUp(n); } } }
  shells.forEach((m, i) => { const n = nades[i]; m.visible = !!n; if (n) { m.position.set(n.x, n.y, n.z); m.material.color.copy(Math.sin((W.nade.fuse - n.t) * (14 + 16 * (1 - n.t / W.nade.fuse))) > .2 ? HOT : DARK); } });
  for (const m of blasts) { m.t += dt; const q = m.t / .32; m.visible = q < 1; if (q < 1) { m.scale.setScalar(.6 + 3.2 * Math.sqrt(q)); m.material.opacity = .55 * (1 - q); } }
}

/* ---------- grenades lying around: whoever runs the match places them, touching one picks it up ---------- */
const PICKS = 5, EVERY = 6, SPARE = 2; let pickT = 3, pickId = 1; const taken = new Set();
const pickM = [...Array(PICKS)].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(.19, 14, 10), new THREE.MeshBasicMaterial({ color: '#b6e33c' })), r = new THREE.Mesh(new THREE.RingGeometry(.34, .46, 24), new THREE.MeshBasicMaterial({ color: '#b6e33c', transparent: true, opacity: .75, depthWrite: false })); r.rotation.x = -Math.PI / 2; const g = new THREE.Group(); m.position.y = .5; r.position.y = .03; g.add(m, r); g.visible = false; scene.add(g); return g; });
function placePick() { // a random open spot on the ground, away from people and other grenades
  for (let k = 0; k < 40; k++) {
    const x = MAP.bounds.x0 + 1.2 + rnd() * (MAP.bounds.x1 - MAP.bounds.x0 - 2.4), z = MAP.bounds.z0 + 1.2 + rnd() * (MAP.bounds.z1 - MAP.bounds.z0 - 2.4), y = P.floorAt(x, 1.21, z); if (y < -.1 || P.hitBox(x, y + .002, z, 1.8)) continue;
    if (match.pk.some(p => Math.hypot(p[1] - x, p[3] - z) < 7) || [...ents.values()].some(e => e.alive && Math.hypot(e.x - x, e.z - z) < 5)) continue;
    match.pk.push([pickId = Math.max(pickId, ...match.pk.map(p => p[0])) + 1, r2(x), r2(y), r2(z)]); return;
  }
}
function pickTick(dt) {
  if (host && match.ph === 'play') { match.pk = match.pk.filter(p => !taken.has(p[0])); if ((pickT -= dt) <= 0) { pickT = EVERY; if (match.pk.length < PICKS) placePick(); } }
  if (me.alive && me.spare < SPARE) for (const p of match.pk) if (!taken.has(p[0]) && Math.hypot(p[1] - me.x, p[3] - me.z) < .95 && Math.abs(p[2] - me.y) < 1.2) { taken.add(p[0]); me.spare++; pushH(['t', p[0]]); Sfx.play('reloadEnd', null); say('', 'Picked up a grenade', 1.4); break; }
  pickM.forEach((g, i) => { const p = match.pk[i]; g.visible = !!p && !taken.has(p[0]); if (g.visible) { g.position.set(p[1], p[2], p[3]); g.children[0].position.y = .5 + Math.sin(T * 2.4 + i) * .07; } });
}

/* ---------- health bars over everyone you can see ---------- */
const BAR = .86, plane = new THREE.PlaneGeometry(1, 1).translate(.5, 0, 0), flat = (c, o) => new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true, opacity: o, depthWrite: false }), barMat = [flat('#0b0f11', .85), flat(RED, 1), flat('#eef3f5', 1), flat('#ffc928', 1)], barBlue = flat(BLUE, 1);
function barOf(e) { const g = new THREE.Group(); e.bars = barMat.map((m, i) => { const q = new THREE.Mesh(plane, m); q.renderOrder = 20 + i; q.position.z = i * .002; g.add(q); return q; }); e.bars[0].scale.set(BAR + .05, .14, 1); e.bars[0].position.x = -BAR / 2 - .025; g.visible = false; scene.add(g); e.bar = g; }
// Name over the bar, with the streak title above it, redrawn only when either changes
const tagPlane = new THREE.PlaneGeometry(1, 1);
function tagOf(e) {
  const title = e.run >= 3 ? titleOf(e.run) + (power(e) ? ' x2' : '') : '', key = e.name + '|' + title; if (e.tagK === key) return; e.tagK = key;
  if (!e.tag) { const c = document.createElement('canvas'); c.width = 384; c.height = 116; const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.encoding = THREE.sRGBEncoding; e.tag = new THREE.Mesh(tagPlane, new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false })); e.tag.scale.set(1.76, .532, 1); e.tag.position.set(0, .351, 0); e.tag.renderOrder = 23; e.tag.cv = c; e.bar.add(e.tag); }
  const g = e.tag.cv.getContext('2d'); g.clearRect(0, 0, 384, 116); g.font = '800 46px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = 'rgba(10,14,16,.9)'; g.strokeText(e.name, 192, 82, 364); g.fillStyle = '#fff'; g.fillText(e.name, 192, 82, 364); if (title) { g.font = '800 33px system-ui, sans-serif'; g.strokeText(title, 192, 27, 364); g.fillStyle = '#ffd84d'; g.fillText(title, 192, 27, 364); } e.tag.material.map.needsUpdate = true;
}
let barN = 0;
function barTick() {
  barN++; let i = 0; const eye = cam.position;
  for (const e of ents.values()) {
    if (e === me) continue; if (!e.bar) barOf(e); const top = e.crouch ? .75 : 1.7;
    if ((barN + i++) % 6 === 0 || e.seeL !== e.life) { e.seeL = e.life; e.see = !foe(me, e) || P.sees(eye, { x: e.x, y: e.y + P.SHAPE(e.crouch).hy, z: e.z }) || P.sees(eye, { x: e.x, y: e.y + P.SHAPE(e.crouch).mid, z: e.z }); }
    e.bar.visible = e.alive && e.see && me.alive; if (!e.bar.visible) continue; tagOf(e); e.bars[1].material = css(e) === BLUE ? barBlue : barMat[1];
    e.bar.position.set(e.x, (e.showY === undefined ? e.y : e.showY) + top, e.z); e.bar.quaternion.copy(cam.quaternion); const d = Math.hypot(e.x - eye.x, e.z - eye.z); e.bar.scale.setScalar(clamp(d / 14, 1, 2) * cam.fov / 70 + .0001);
    const full = Math.max(HP + SH, e.hp + e.shield + (e.boost || 0)), h = Math.max(.0001, e.hp / full * BAR), s = Math.max(.0001, e.shield / full * BAR), x = Math.max(.0001, (e.boost || 0) / full * BAR); e.bars[3].scale.set(x, .09, 1); e.bars[3].position.x = -BAR / 2 + h + s; e.bars[3].visible = e.boost > 0; e.bars[1].scale.set(h, .09, 1); e.bars[1].position.x = -BAR / 2; e.bars[2].scale.set(s, .09, 1); e.bars[2].position.x = -BAR / 2 + h; e.bars[2].visible = e.shield > 0;
  }
}

// Team super jump: step onto someone who is flat, go flat on top, and when either jumps both fly, far higher than alone
const FLATH = .39;
const pal = e => { if (e.crouch) for (const o of ents.values()) if (o !== e && o.alive && o.crouch && Math.hypot(o.x - e.x, o.z - e.z) < .85 && Math.abs(o.y - e.y) > .15 && Math.abs(o.y - e.y) < .7) return o; return null; };
function perch(e) { // a flat body is something to stand on
  let on = null; if (e.vy <= 0) for (const o of ents.values()) {
    if (o === e || !o.alive || !o.crouch || Math.hypot(o.x - e.x, o.z - e.z) > .75) continue; const top = o.y + FLATH;
    if (e.y > top + .02 || top - e.y > .55 || o.y > e.y + .2 || !(e.on === o.id || !e.crouch || e.y > o.y + .2) || P.hitBox(e.x, top, e.z, P.H(e.crouch))) continue;
    e.y = top; e.vy = 0; e.ground = true; on = o.id; break;
  }
  e.on = on;
}
function fling(e, v) { e.leapCd = LEAP_CD; e.vy = v; e.ground = false; e.jumpT = e.flatT = 0; e.leap = true; e.on = null; if (!P.hitBox(e.x, e.y, e.z, 1.8)) e.crouch = false; leapFx(e); if (v === TEAM) { Sfx.play('boom', e === me ? null : e, .35); if (e === me) say('Team jump', '', 1.1); } }
const leapFx = e => { fx.steam({ x: e.x, y: e.y + .15, z: e.z }, true); const p = e === me ? null : e; Sfx.play('jump', p, 1); Sfx.play('dash', p, .7); };
/* ---------- one step of one fighter: same rules for everyone ---------- */
function step(e, i, dt) {
  if (!e.alive) { if (e.dummy || e.rival) return; if (T - e.deadAt > 2.6 && match.ph === 'play') spawn(e); return; }
  e.yaw = i.yaw; e.pitch = clamp(i.pitch, -1.5, 1.5); const w = W[e.weapon]; let stop = match.ph !== 'play';
  for (const k of ['fireT', 'equipT', 'dashCd', 'nadeCd', 'safeT', 'leapCd']) e[k] = Math.max(0, e[k] - dt);
  if (e.dashN < DASHES && e.dashCd <= 0) { e.dashN++; e.dashCd = e.dashN < DASHES ? DASH_CD : 0; }
  if (i.weapon) swap(e, i.weapon);
  if ((i.crouch || e.crouch && e.ground && e.jumpT > 0 && e.flatT < SQUASH && !e.leapCd) && !e.leap) e.crouch = true; else if (e.crouch && !P.hitBox(e.x, e.y, e.z, 1.8)) e.crouch = false;
  e.eye = lerp(e.eye || 1.32, P.EYE(e.crouch), 1 - Math.exp(-dt * 14));
  e.ads = clamp(e.ads + (i.ads && !(w.bolt && e.fireT > .07) && !w.melee && !e.reloading && !e.equipT ? 1 : -1) * dt / (w.adsTime || .16), 0, 1);
  // movement
  let f = stop ? 0 : i.f || 0, s = stop ? 0 : i.s || 0; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
  const sy = Math.sin(e.yaw), cy = Math.cos(e.yaw), wx = -sy * f + cy * s, wz = -cy * f - sy * s;
  if (i.dash && e.dashN > 0 && e.dashT <= 0 && !stop) {
    const n = Math.hypot(wx, wz); e.dx = n > .1 ? wx / n : -sy; e.dz = n > .1 ? wz / n : -cy; e.dashT = .22; if (e.dashN === DASHES) e.dashCd = DASH_CD; e.dashN--;
    fx.dash({ x: e.x, y: e.y + .9, z: e.z }, { x: e.dx, y: 0, z: e.dz }); Sfx.play('dash', e === me ? null : e); if (e === me) vm.dash();
  }
  if ((i.nadeHold || i.nade) && (e.nadeCd <= 0 || e.spare > 0) && !stop) { if (!e.cook) { e.cook = true; e.power = 0; } e.power = Math.min(1, e.power + dt / W.nade.charge); }
  if (e.cook && (stop || !i.nadeHold)) { e.cook = false; if (!stop) { toss(e, e.power); if (tut && e === me) { nades[nades.length - 1].p = e.power; tut.threw(e.power); } } }
  e.dashReady = e.dashN > 0;
  if (e.dashT > 0) { e.dashT -= dt; e.vx = e.dx * 23; e.vz = e.dz * 23; e.vy = 0; if (e.dashT <= 0) { e.vx = e.dx * 4; e.vz = e.dz * 4; } }
  else {
    // the club is much faster on foot, but sneaking stays quiet, and in the tutorial it keeps the old speed so the gaps still need a dash
    const quick = w.melee && !(tut && !tut.range), HM = quick ? w.hop : HOP_MAX, top = (w.melee && !quick ? 5.9 : w.run) * (e.crouch ? .5 : i.walk ? .52 : 1) * (quick && (e.crouch || i.walk) ? .8 : 1) * lerp(1, w.adsRun || .76, e.ads), tx = wx * top, tz = wz * top, ax = tx - e.vx, az = tz - e.vz, al = Math.hypot(ax, az), back = tx * e.vx + tz * e.vz < 0;
    // Bunny hopping: a jump pressed up to 0.12 s early still counts, holding jump repeats it, and a hop on landing skips ground grip.
    // Flat on the ground for a moment, then jump: a super jump, one floor up: ground to the upper level, upper level to the roofs. Tapping jump too early waits for it.
    e.flatT = e.crouch && e.ground ? (e.flatT || 0) + dt : 0; const winding = e.crouch && e.ground && e.flatT < SQUASH && !e.leapCd;
    e.jumpT = i.jump ? .12 : winding ? e.jumpT || 0 : Math.max(0, (e.jumpT || 0) - dt);
    if (e.jumpT > 0 && e.ground && !stop && e.crouch && !winding && !e.leapCd) {
      const o = pal(e); if (o) { if (o.mine) fling(o, TEAM); else pushH(['u', o.id, e.id]); } fling(e, o ? TEAM : SUPER);
    } else if (e.jumpT > 0 && e.ground && !stop && !winding) { e.vy = 6.9; e.ground = false; e.jumpT = 0; Sfx.play('jump', e === me ? null : e, .5); }
    if (e.leap && !e.ground) { // full steering in the air during a super jump, building up to top speed: enough to cross a roof
      if (l > .05) { const n = Math.hypot(wx, wz), dx = wx / n * HM - e.vx, dz = wz / n * HM - e.vz, q = Math.hypot(dx, dz), k = q > 0 ? Math.min(1, 16 * dt / q) : 0; e.vx += dx * k; e.vz += dz * k; }
    } else if (e.ground || e.bot) {
      const a = (e.bot ? (e.ground ? 27 : 8) : l > .05 ? (back ? 150 : 95) : 70) * dt; if (!(!e.ground && l < .05) && al > 0) { const k = Math.min(1, a / al); e.vx += ax * k; e.vz += az * k; }
    } else if (l > .05) { // in the air, speed is only gained by steering across your direction of travel
      const n = Math.hypot(wx, wz), ux = wx / n, uz = wz / n, sp = Math.hypot(e.vx, e.vz), cur = e.vx * ux + e.vz * uz, slow = sp < top * .75, add = Math.min(top, slow ? top * .75 : HOP_STEP) - cur;
      if (add > 0) { const g = Math.min(add, (slow ? 16 : 60) * dt); e.vx += ux * g; e.vz += uz * g; }
      const v = Math.hypot(e.vx, e.vz), cap = Math.max(HM, sp); if (v > cap) { e.vx *= cap / v; e.vz *= cap / v; }
    }
  }
  const land = P.move(e, dt); if (e.crouch && !e.on) P.tuck(e, dt); perch(e); if (e.ground) e.leap = false; if (e.dashT <= 0) apart(e, dt); if (land > 4) { if (!(e.jumpT > 0 || i.jump)) { e.vx *= .8; e.vz *= .8; } Sfx.play('land', e === me ? null : e, .7); }
  if (e.y < -12) { damage(e, 999, e.id, 'body', 'knife'); return; }
  // weapon
  const hold = Math.min(.24, (w.gap || 0) * 1.07); // recoil only settles once you stop firing
  if (T - e.shotAt > hold) { const k = Math.exp(-dt * 9); e.rp *= k; e.ry *= k; }
  if (T - e.shotAt > hold * .85) e.bloom *= Math.exp(-dt * 8);
  if (!w.melee && T - e.shotAt > w.reset) e.shots = 0;
  if (e.reloading) { e.relT -= dt; if (e.relT <= 0) { e.mag[e.weapon] = w.mag; e.reloading = false; if (e === me) Sfx.play((RELOAD[e.weapon] || 'reload') + 'End', null); } }
  const dry = !w.melee && e.mag[e.weapon] <= 0, canRel = !w.melee && !e.reloading && !e.equipT && e.mag[e.weapon] < w.mag;
  if (canRel && (i.reload || (dry && T - e.shotAt > .15))) { e.reloading = true; e.relT = w.reload; if (e === me) vm.reload(w.reload); Sfx.play(RELOAD[e.weapon] || 'reload', e === me ? null : e, .7, e.weapon === 'shotgun' ? 1.6 : 1); }
  if (e.boltAt && T >= e.boltAt) { e.boltAt = 0; if (!e.reloading) Sfx.play('bolt', e === me ? null : e); }
  const press = (i.fire || (w.melee && i.alt)) && (w.auto || !e.trig || w.melee || e.bot);
  if (press && !stop && e.fireT <= 0 && !e.equipT && !e.reloading && e.dashT <= 0 && !e.cook) {
    if (w.melee) { const alt = !!i.alt && !i.fire; stab(e, alt); e.fireT = alt ? w.altGap : w.gap; }
    else if (dry) { if (!e.trig && e === me) Sfx.play('empty', null); }
    else { e.mag[e.weapon]--; shoot(e, w); e.fireT = w.gap * lerp(1, 1.1, w.bolt ? 0 : e.ads); if (w.bolt && e.mag[e.weapon] > 0) e.boltAt = T + .2; }
  }
  e.trig = !!i.fire;
  if (T - e.hurtAt > REST) { if (e.hp < HP) e.hp = Math.min(HP, e.hp + REGEN * dt); else e.shield = Math.min(SH, e.shield + REGEN * dt); }
}
const GAP = .76;
function apart(e, dt) {
  for (const o of ents.values()) {
    if (o === e || !o.alive || o.dashT > 0 || Math.abs(o.y - e.y) > 1.3) continue; let dx = e.x - o.x, dz = e.z - o.z, d = Math.hypot(dx, dz); if (d >= GAP) continue;
    if (o.crouch !== e.crouch || o.crouch && Math.abs(o.y - e.y) > .12) continue; // flat people can be stood on
    if (d < .01) { dx = e.id < o.id ? 1 : -1; dz = 0; d = 1; } dx /= d; dz /= d; const into = e.vx * dx + e.vz * dz; if (into < 0) { e.vx -= dx * into; e.vz -= dz * into; }
    const k = Math.min((GAP - Math.min(d, GAP)) * .5 + .002, 4 * dt), x = e.x + dx * k, z = e.z + dz * k; if (!P.hitBox(x, e.y + .02, z, P.H(e.crouch))) { e.x = x; e.z = z; }
  }
}
function feet(e, dt) { const v = Math.hypot(e.vx, e.vz); if (e.alive && e.ground && v > 3.6 && v < 12) { e.stepD += v * dt; if (e.stepD > 2.2) { e.stepD = 0; Sfx.play('step', e === me ? null : e, e === me ? .35 : .9); noises.push({ x: e.x, z: e.z, t: T, id: e.id }); } } }

/* ---------- sync ---------- */
const enc = e => [r2(e.x), r2(e.y), r2(e.z), r3(wrap(e.yaw)), r3(e.pitch), (e.crouch ? 1 : 0) | (e.ground ? 2 : 0) | (e.reloading ? 4 : 0) | (e.dashT > 0 ? 8 : 0) | (e.alive ? 16 : 0) | (e.safeT > 0 ? 32 : 0), WN.indexOf(e.weapon), Math.ceil(e.hp), Math.ceil(e.shield), e.kills, e.deaths, e.life, e.team, Math.ceil(e.boost || 0), e.aids | 0];
// Updates arrive unevenly. Each one says when it was sent, so movement is replayed at the pace it really happened,
// late enough (100 to 400 ms) that the usual unevenness of that player's connection is hidden.
const clocks = new Map();
function when(peer, w, at) {
  const late = at - w; let c = clocks.get(peer); if (!c || Math.abs(late - c.off) > 5) clocks.set(peer, c = { off: late, rough: .04 });
  c.off = late < c.off ? late : c.off + (late - c.off) * .002; const x = Math.min(.5, late - c.off); c.rough = x > c.rough ? lerp(c.rough, x, .25) : lerp(c.rough, x, .012); return w + c.off;
}
function dec(e, a, t = now(), peer = '') {
  if (!Array.isArray(a)) return; const n = a.map(v => num(v)), al = !!(n[5] & 16);
  if (e.life !== n[11] || !e.snaps.length) { if (e.life !== n[11] && al) { e.snaps.length = 0; e.alive = true; e.model && e.model.reset(); } }
  e.life = n[11]; if (!al && e.alive) { e.alive = false; e.deadAt = T; }
  const pv = e.snaps[e.snaps.length - 1]; if (pv && t <= pv.t) t = pv.t + .001; e.from = peer;
  e.snaps.push({ t, x: clamp(n[0], -99, 99), y: clamp(n[1], -20, 40), z: clamp(n[2], -99, 99), yaw: n[3], pitch: clamp(n[4], -1.5, 1.5) }); if (e.snaps.length > 24) e.snaps.shift();
  const flat = e.crouch && e.ground; e.crouch = !!(n[5] & 1); e.ground = !!(n[5] & 2); if (flat && !e.crouch && !e.ground && al && T - (e.leapAt || -9) > .3) { e.leapAt = T; leapFx(e); } e.reloading = !!(n[5] & 4);
  if (n[5] & 8 && !e.wasDash) { fx.dash({ x: e.x, y: e.y + .9, z: e.z }, { x: 0, y: 0, z: 0 }); Sfx.play('dash', e); } e.wasDash = !!(n[5] & 8); e.dashT = e.wasDash ? .1 : 0;
  e.weapon = WN[n[6]] || 'ak'; e.hp = clamp(n[7], 0, HP); e.shield = clamp(n[8], 0, SH); e.boost = clamp(n[13] || 0, 0, BOOST); e.aids = clamp(n[14] | 0, 0, 999); e.kills = n[9] | 0; e.deaths = n[10] | 0; e.team = n[12] ? 1 : 0; e.safeT = n[5] & 32 ? 1 : 0;
}
function glide(e, dt) { // show others slightly in the past, between two known positions
  const c = clocks.get(e.from), want = clamp(.06 + (c ? c.rough : .04) * 1.15, .1, .4); e.back = e.back === undefined ? want : e.back + clamp(want - e.back, -dt * .08, dt * .3);
  const s = e.snaps, t = now() - e.back; if (!s.length) return; let a = s[0], b = s[s.length - 1];
  for (let i = s.length - 1; i > 0; i--) if (s[i - 1].t <= t) { a = s[i - 1]; b = s[i]; break; }
  const k = b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 1, x = lerp(a.x, b.x, k), z = lerp(a.z, b.z, k), y = lerp(a.y, b.y, k);
  if (dt > 0) { e.vx = lerp(e.vx, clamp((x - e.x) / dt, -28, 28), .35); e.vz = lerp(e.vz, clamp((z - e.z) / dt, -28, 28), .35); }
  e.x = x; e.y = y; e.z = z; e.yaw = a.yaw + wrap(b.yaw - a.yaw) * k; e.pitch = lerp(a.pitch, b.pitch, k); e.eye = P.EYE(e.crouch);
}
function hear(peer, p) {
  let s = seen.get(peer); const S = Array.isArray(p.s) ? p.s : [], H = Array.isArray(p.h) ? p.h : [], top = Math.max(0, ...S.map(v => num(v && v[0])), ...H.map(v => num(v && v[0])));
  if (!s) { seen.set(peer, { n: top }); return; }
  for (const v of S) if (Array.isArray(v) && v[0] > s.n) { const e = ents.get(v[1]), wn = WN[v[2]]; if (!e || e.mine || !wn) continue; if (wn === 'knife') { e.model && e.model.melee(); Sfx.play('knife', e); } else shotFx(e, wn, { x: num(v[3]), y: num(v[4]), z: num(v[5]) }); }
  for (const v of H) if (Array.isArray(v) && v[0] > s.n) {
    if (v[1] === 'h') { const e = ents.get(v[2]); if (e && e.mine && e.life === v[7] && ents.has(v[3])) damage(e, clamp(num(v[4]), 0, 400), v[3], String(v[5]), String(v[6])); }
    else if (v[1] === 'b') { if (host && v[2] in SKILL) useBots(v[2]); }
    else if (v[1] === 'm') heardChat(peer, v[2]);
    else if (v[1] === 't') taken.add(v[2]);
    else if (v[1] === 'u') { const e = ents.get(v[2]); if (e && e.mine && e.alive && e.crouch) fling(e, TEAM); }
    else if (v[1] === 'g') { const e = ents.get(v[2]), g = v.slice(3, 9).map(x => clamp(num(x), -60, 60)); if (e && !e.mine && g.length === 6) { launch(e.id, { x: g[0], y: g[1], z: g[2] }, { x: g[3], y: g[4], z: g[5] }); Sfx.play('throw', e); } }
    else if (v[1] === 'k') { const e = ents.get(v[2]); if (e && !e.mine) onKill(v[2], v[3], String(v[4]), String(v[5]), Array.isArray(v[6]) ? v[6].filter(i => typeof i === 'string').slice(0, 3) : []); }
  }
  s.n = Math.max(s.n, top);
}
function takeMatch(m) {
  if (!m || typeof m !== 'object') return; if (typeof m.bl === 'string' && m.bl in SKILL && m.bl !== match.bl) { const first = !match.id; match.bl = m.bl; if (!first) botNews(); }
  const id = m.id | 0, mode = m.mode === 'koth' ? 'koth' : 'ffa', fresh = id !== match.id || mode !== match.mode; match.mode = mode;
  Object.assign(match, { id, left: num(m.left), ph: m.ph === 'end' ? 'end' : 'play', z: clamp(m.z | 0, 0, MAP.zones.length - 1), zt: num(m.zt), sc: [num(m.sc && m.sc[0]), num(m.sc && m.sc[1])], own: num(m.own, -1), pk: (Array.isArray(m.pk) ? m.pk : []).slice(0, PICKS).filter(p => Array.isArray(p) && p.length === 4 && p.every(Number.isFinite)) }); if (fresh) reset();
}
function sync(dt) {
  const ps = Net.peers(), others = ps.filter(p => !p.sameTab), live = new Set([me.id]);
  let hp = null; for (const p of others) if (p.presence.m && (!hp || p.peer < hp.peer)) hp = p;
  const selfP = ps.find(p => p.sameTab), pid = selfP ? selfP.peer : 'me';
  if (pid !== me.id) { ents.delete(me.id); me.id = pid; ents.set(pid, me); live.add(pid); }
  if (host && hp && hp.peer < pid) { host = false; for (const e of [...ents.values()]) if (e.bot) drop(e); Net.send({ m: null, b: null }); }
  if (!host && !hp) { hostGone += dt; const first = others.filter(p => p.presence.a && !p.presence.idle).every(p => num(p.presence.j) > joinT || (num(p.presence.j) === joinT && p.peer > pid));
    if ((hostGone > (T - startT < 3 && others.length ? 1.6 : .5) || !others.length) && first && !document.hidden) { host = true; for (const e of ents.values()) if (e.bot) { e.mine = true; if (MAIN.includes(e.weapon)) e.main = e.weapon; e.brain = Bots.newBrain(SKILL[match.bl] || .5); for (const w of AMMO) e.mag[w] = W[w].mag; } if (!match.id) fresh(); } } else hostGone = 0;
  for (const p of others) {
    const q = p.presence; if (!q.a || q.idle) continue; live.add(p.peer); let e = ents.get(p.peer);
    if (!e) e = mk(p.peer, { run: clamp(num(q.r) | 0, 0, 999) });
    e.name = String(q.n || 'Player').slice(0, 14); e.all = clamp(num(q.t) | 0, 0, 999999); e.skin = Skins.valid(q.g); const c = num(q.c) | 0; e.color = Math.abs(c) % COLORS.length;
    const got = p.q ? p.q.splice(0) : []; for (const g of got) { g.t = when(p.peer, g.w, g.at); dec(e, g.a, g.t, p.peer); }
    if (p === hp && !host) { takeMatch(q.m);
      for (const b of Array.isArray(q.b) ? q.b.slice(0, 10) : []) { if (!Array.isArray(b) || !/^b\d+$/.test(b[0])) continue; live.add(b[0]); const x = ents.get(b[0]) || mk(b[0], { bot: true }); x.ni = Math.abs(b[1] | 0) % Bots.names.length; x.name = Bots.names[x.ni]; x.color = Math.abs(b[2] | 0); for (const g of got) { const y = Array.isArray(g.b) && g.b.find(v => Array.isArray(v) && v[0] === b[0]); if (y) dec(x, y.slice(3), g.t, p.peer); } } }
    hear(p.peer, q);
  }
  for (const e of [...ents.values()]) if (!live.has(e.id) && !(e.bot && (host || !hp))) drop(e);
  for (const k of [...seen.keys()]) if (!others.some(p => p.peer === k)) { seen.delete(k); clocks.delete(k); }
  if (match.mode === 'koth' && (evenT += dt) > 1.5) { evenT = 0;
    const n = [0, 0]; for (const e of humans()) n[e.team]++;
    if (n[me.team] - n[1 - me.team] > 1 && others.every(p => { const e = ents.get(p.peer); return !e || e.team !== me.team || num(p.presence.j) < joinT || (num(p.presence.j) === joinT && p.peer < pid); })) { me.team = 1 - me.team; spawn(me); say('Teams evened up', 'You switched sides. Your team is still blue.', 3); }
  }
  acc += dt; if (acc > .045) { acc = 0;
    const o = { n: set.name, r: me.run | 0, t: Board.me.p, g: Skins.look() || null, c: me.color, j: joinT, a: enc(me), s: evS.slice(), h: evH.slice(), idle: null };
    if (host) { o.m = { id: match.id, mode: match.mode, left: r2(match.left), ph: match.ph, z: match.z, zt: r2(match.zt), sc: match.sc.map(r2), own: match.own, pk: match.pk, bl: match.bl }; o.b = [...ents.values()].filter(e => e.bot).map(e => [e.id, e.ni, e.color, ...enc(e)]); }
    Net.send(o); }
}
document.addEventListener('visibilitychange', () => { if (!playing) return; if (document.hidden && Net.online) { host = false; Net.send({ idle: 1, m: null, b: null }); } });

/* ---------- input ---------- */
const keys = { ads: false }, look = { yaw: 0, pitch: 0 }, edge = {}; let locked = false, free = false, sway = [0, 0];
const canvas = $('view'), typing = () => /INPUT|SELECT/.test(document.activeElement && document.activeElement.tagName);
function lock() { Sfx.init(); if (free) { locked = true; pause(false); return; } 
  // Ask for raw mouse input first (no system smoothing or acceleration), then the ordinary kind.
  const plain = () => { rawTry = false; rawMode('off'); try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(noLock); } catch { noLock(); } };
  rawTry = true; try { const p = canvas.requestPointerLock({ unadjustedMovement: true }); if (p && p.then) p.then(() => { rawTry = false; rawMode('on'); }, e => e && e.name === 'NotSupportedError' ? plain() : (rawTry = false, noLock(e))); else rawTry = false; } catch { plain(); } }
let rawTry = false; const rawMode = m => txt('raw', m === 'on' ? 'Raw mouse input is on: no acceleration.' : 'This browser refused raw input, so your system\'s mouse acceleration still applies. On Windows, turn off Enhance pointer precision.');
function noLock(e) { if (e && /exit|SecurityError/i.test(e.name + e.message) && performance.now() - unl < 1800) { $('ptip').textContent = 'One second, then click again.'; return; } free = true; locked = true; pause(false); say('', 'Mouse capture is blocked in this browser. Try Chrome or Edge.', 5); }
let unl = -9999;
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (!locked) { unl = performance.now(); for (const k in keys) keys[k] = false; if (playing && !storeOn && $('tutend').hidden && $('yard').hidden) pause(true); } else pause(false); });
document.addEventListener('pointerlockerror', () => { if (!rawTry) noLock(); });
const pause = on => { if (on) closeChat(); if (on && $('pause').hidden && playing) tip('patip'); $('pause').hidden = !on || !playing; if (on) $('ptip').textContent = tut ? tut.range ? 'The practice range waits for you.' : 'The tutorial waits for you.' : 'The match keeps going while you are here.'; };
document.addEventListener('mousemove', e => { if (!playing || !locked || !me.alive) return; const mx = clamp(e.movementX, -2000, 2000), my = clamp(e.movementY, -2000, 2000), k = set.sens * .07 * Math.PI / 180 / lerp(1, W[me.weapon].adsZoom || 1, me.ads); look.yaw -= mx * k; look.pitch = clamp(look.pitch - my * k, -1.5, 1.5); sway[0] += mx; sway[1] += my; });
const WHEEL = /^Wheel/;
function press(c) { for (const a of actsOf(c)) {
  if (a === 'chat') { openChat(); continue; } if (a === 'bots' || a === 'addbot') { if (tut && tut.range) a === 'bots' ? yard(true) : tut.more(); continue; } if (a === 'scores') { board(true); continue; } if (a === 'ak' || a === 'pistol' || a === 'knife') { edge.weapon = a === 'ak' ? me.main : a; continue; } if (a === 'store') { store(true); continue; } if (a === 'last') { edge.weapon = me.last; continue; }
  if (!WHEEL.test(c)) keys[a] = true; edge[a] = true;
} }
function release(c) { for (const a of actsOf(c)) { keys[a] = false; if (a === 'scores') board(false); } }
canvas.addEventListener('mousedown', e => { if (!playing) return; e.preventDefault(); if (chatOn) { closeChat(); return; } if (!locked) { lock(); return; } press('Mouse' + e.button); });
/* ---------- chat: goes out with the hits and kills, to everyone in the match ---------- */
let chatOn = false, chatAt = -9; const talk = new Map(), CHAT_N = 100, tidy = t => String(t).replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, CHAT_N);
function openChat() { if (tut || !playing || chatOn) return; if (set.chat === 'off') return say('', 'Chat is off. Turn it on in Settings.', 2.2); chatOn = true; for (const k in keys) keys[k] = false; for (const k in edge) delete edge[k]; $('chat').classList.add('on'); $('chatin').hidden = false; $('chatin').value = ''; $('chatin').focus(); }
function closeChat() { if (!chatOn) return; chatOn = false; $('chat').classList.remove('on'); $('chatin').hidden = true; $('chatin').blur(); }
function chatLine(e, text) { if (set.chat === 'off') return; const li = document.createElement('li'), b = document.createElement('b'); b.textContent = e.name; b.style.color = css(e) === BLUE ? '#7db8f5' : '#ff8b78'; li.append(b, ' ' + text); $('chatlog').append(li); while ($('chatlog').children.length > 30) $('chatlog').firstChild.remove(); $('chatlog').scrollTop = 1e6; setTimeout(() => li.classList.add('old'), 12000); if (e !== me) Sfx.play('ui', null, 1.6); }
function heardChat(id, text) { const e = ents.get(id), q = (talk.get(id) || []).filter(t => T - t < 6); if (!e || typeof text !== 'string' || q.length >= 5) return; talk.set(id, [...q, T]); text = tidy(text); if (text) chatLine(e, text); }
$('chatin').addEventListener('keydown', e => { e.stopPropagation(); if (e.isComposing) return; if (e.key === 'Escape') { e.preventDefault(); return closeChat(); } if (e.key === 'Tab') return e.preventDefault(); if (e.key !== 'Enter') return; e.preventDefault(); if (e.repeat) return; const t = tidy($('chatin').value); if (t && T - chatAt < .8) return; if (t) { chatAt = T; pushH(['m', t]); chatLine(me, t); } closeChat(); });
$('chatin').addEventListener('blur', () => closeChat());
addEventListener('mouseup', e => { if (playing && e.button > 2) e.preventDefault(); release('Mouse' + e.button); });
canvas.addEventListener('contextmenu', e => e.preventDefault());
let wheelAt = 0; addEventListener('wheel', e => { if (!playing || !locked || !e.deltaY || performance.now() - wheelAt < 60) return; wheelAt = performance.now(); const c = e.deltaY > 0 ? 'WheelDown' : 'WheelUp'; if (actsOf(c).length) press(c); else { const L = [me.main, 'pistol', 'knife']; edge.weapon = L[(Math.max(0, L.indexOf(me.weapon)) + (e.deltaY > 0 ? 1 : 2)) % 3]; } }, { passive: true });
addEventListener('keydown', e => {
  if (!$('yard').hidden) { if (!e.repeat && (e.code === 'Escape' || e.code === set.binds.bots)) { e.preventDefault(); yard(false); } return; }
  if (storeOn) { if (!e.repeat) { if (e.code === 'Digit1') buy('ak'); else if (e.code === 'Digit2') buy('sniper'); else if (e.code === 'Digit3') buy('shotgun'); else if (e.code === 'Escape' || e.code === set.binds.store) { e.preventDefault(); store(false); } } return; }
  if (!playing || typing() || !$('settings').hidden) return; if (free && e.code === 'Escape') { locked = false; pause(true); return; }
  if (e.code !== 'Escape' && !/^F\d/.test(e.code) && (locked || e.code === 'Tab' && $('pause').hidden)) e.preventDefault(); if (e.repeat) return; if (locked || set.binds.scores === e.code) press(e.code);
});
addEventListener('keyup', e => release(e.code));
addEventListener('blur', () => { for (const k in keys) keys[k] = false; board(false); });
function input() {
  const i = { yaw: look.yaw, pitch: look.pitch, f: 0, s: 0 }; if (!locked) { me.cook = false; for (const k in edge) delete edge[k]; return i; } // pausing or shopping puts the grenade away
  i.f = (keys.fwd ? 1 : 0) - (keys.back ? 1 : 0); i.s = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  Object.assign(i, { walk: keys.walk, crouch: keys.crouch, jump: keys.jump || edge.jump, dash: edge.dash, nade: edge.nade, nadeHold: keys.nade, reload: edge.reload, weapon: edge.weapon, fire: keys.fire || edge.fire, ads: keys.ads, alt: keys.ads || edge.ads });
  for (const k in edge) delete edge[k]; return i;
}

/* ---------- store: pick the main gun. Ammo stays with each gun until you respawn, so switching is not a free reload ---------- */
let storeOn = false;
function store(on) {
  if (!playing) return; storeOn = on; $('store').hidden = !on; for (const k in keys) keys[k] = false;
  if (on) { rack(); pause(false); document.querySelectorAll('#store [data-gun]').forEach(b => { const own = b.dataset.gun === me.main; b.classList.toggle('own', own); b.querySelector('em').textContent = own ? 'In use' : 'Free'; }); if (document.pointerLockElement) document.exitPointerLock(); locked = false; }
  else lock();
}
function rack() { document.querySelectorAll('#store [data-gun]').forEach(b => { const o = b.querySelector('svg'); if (!o) return; const c = Art.picture(renderer, b.dataset.gun); c.setAttribute('aria-hidden', 'true'); o.replaceWith(c); }); }
function buy(g) {
  if (!MAIN.includes(g)) return; const held = MAIN.includes(me.weapon); set.gun = g; save();
  if (me.main !== g) { me.main = g; if (MAIN.includes(me.last)) me.last = g; if (me.alive && held) { const l = me.last; swap(me, g); me.last = l; } slotOn = ''; labels(); Sfx.play('equip', null, .7); }
  store(false);
}
function labels() { const n = a => keyName(set.binds[a]), g = me ? me.main : set.gun, L = [g, 'pistol', 'knife'], K = ['ak', 'pistol', 'knife']; document.querySelectorAll('#slots b').forEach((b, i) => b.textContent = n(K[i]) + ' ' + W[L[i]].name); $('storek').textContent = n('store') + ' Store'; }

/* ---------- crosshair ---------- */
function drawCross(cv, gap) {
  const c = cv.getContext('2d'), k = Math.max(1, Math.round(devicePixelRatio || 1)), S = 240; if (cv.width !== S * k) cv.width = cv.height = S * k;
  c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, S, S); c.translate(S / 2, S / 2); c.globalAlpha = set.xAlpha;
  drawX(c, gap);
}
// Shapes are lists of rectangles [x, y, w, h, turn] and outlines [points or radius]; the outline colour is painted first, a little larger
function drawX(c, gap) {
  const t = set.xType, L = set.xSize, V = set.xTall || L, w = set.xThick, h = w / 2, o = set.xOutW, bars = [], paths = [];
  const arms = (g, a, b) => { if (t === 'prong') for (const r of [0, 120, 240]) bars.push([-h, -g - a, w, a, r]); else { bars.push([g, -h, a, w], [-g - a, -h, a, w], [-h, g, w, b]); if (t !== 'tee') bars.push([-h, -g - b, w, b]); } };
  const lined = /^(cross|tee|prong)$/.test(t); if (lined) arms(gap, L, V); if (lined && set.xOuter === 'on') arms(gap + (t === 'prong' ? L : Math.max(L, V)) + set.xOuterG, set.xOuterL, set.xOuterL);
  const x = L + gap, y = V + gap;
  if (t === 'circle') paths.push([x, y]); if (t === 'square') paths.push([[-x, -y], [x, -y], [x, y], [-x, y], 1]); if (t === 'chevron') paths.push([[-L, gap + V], [0, gap], [L, gap + V]]);
  if (t === 'brackets') for (const s of [-1, 1]) paths.push([[s * (x - Math.max(2, L * .5)), -y], [s * x, -y], [s * x, y], [s * (x - Math.max(2, L * .5)), y]]);
  if (!lined && t !== 'none' && set.xOuter === 'on') { const g = set.xOuterG; for (const [a, b, p, q] of [[x + g, -h, set.xOuterL, w], [-x - g - set.xOuterL, -h, set.xOuterL, w], [-h, y + g, w, set.xOuterL], [-h, -y - g - set.xOuterL, w, set.xOuterL]]) bars.push([a, b, p, q]); }
  if (set.xDot === 'on') { const d = set.xDotSize; bars.push([-d / 2, -d / 2, d, d, 0, 1]); }
  c.rotate(set.xRot * Math.PI / 180); c.lineJoin = 'miter';
  for (const pass of o > 0 ? [o, 0] : [0]) {
    c.fillStyle = c.strokeStyle = pass ? set.xOutC : set.xColor;
    for (const p of paths) { c.lineWidth = w + pass * 2; c.beginPath(); if (typeof p[0] === 'number') c.ellipse(0, 0, p[0], p[1], 0, 0, 7); else p.forEach((q, i) => q === 1 ? c.closePath() : i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); }
    for (const [a, b, q, r, turn] of bars) { c.save(); if (turn) c.rotate(turn * Math.PI / 180); c.fillRect(a - pass, b - pass, q + pass * 2, r + pass * 2); c.restore(); }
  }
}
let crossG = -1; const recross = () => { crossG = -1; drawCross($('xprev'), set.xGap); const m = $('mark').style, d = $('dot').style; m.setProperty('--hit', set.xHitC); m.scale = set.xHitS; m.display = set.xHit === 'on' ? '' : 'none'; d.width = d.height = set.xAds + 'px'; d.margin = -set.xAds / 2 + 'px'; d.background = set.xAdsC; };

/* ---------- HUD ---------- */
const feed = $('feed'), txt = (id, v) => { const e = typeof id === 'string' ? $(id) : id; v = String(v); if (e.textContent !== v) e.textContent = v; };
let sayT = 0, mkT = 0; function say(a, b, s) { $('sayh').textContent = a; $('sayp').textContent = b; $('say').hidden = false; sayT = s; }
function marker(k) { const m = $('mark'); m.className = k; m.style.opacity = 1; mkT = k === 'kill' ? .35 : .16; }
const hurts = [], hurtEl = [0, 1, 2, 3].map(() => { const i = document.createElement('i'); i.style.opacity = 0; $('hurt').append(i); return i; }); function hurtFrom(a) { hurts.push({ x: a.x, z: a.z, t: T }); if (hurts.length > 4) hurts.shift(); }
// Always on screen: every player and their kills, Rows are reused, not rebuilt.
const ROWS = [...Array(14)].map(() => { const li = document.createElement('li'), i = document.createElement('i'), n = document.createElement('span'), k = document.createElement('b'); li.append(i, n, k); li.hidden = true; $('list').append(li); return { li, i, n, k }; });
function drawList() {
  const l = [...ents.values()].sort((a, b) => b.kills - a.kills || a.deaths - b.deaths || (a.id < b.id ? -1 : 1));
  ROWS.forEach((r, x) => { const e = l[x]; r.li.hidden = !e; if (!e) return; const c = css(e); if (r.c !== c) r.i.style.background = r.c = c; txt(r.n, e.name + (e.bot ? ' (bot)' : e === me ? ' (you)' : '')); txt(r.k, e.kills); r.li.className = (e === me ? 'me' : '') + (e.bot ? ' bot' : ''); });
}
function board(on) { $('board').hidden = !on; if (on) drawBoard(); }
function drawBoard() {
  const l = [...ents.values()].sort((a, b) => (match.mode === 'koth' ? a.team - b.team : 0) || b.kills - a.kills || a.deaths - b.deaths);
  $('rows').replaceChildren(...l.map(e => { const tr = document.createElement('tr'); if (e === me) tr.className = 'me'; for (const [v, c] of [[e.name, css(e)], [e.kills], [e.aids | 0], [e.deaths], [e.bot ? '' : (e === me ? Board.me.p : e.all | 0).toLocaleString('en-US')]]) { const td = document.createElement('td'); td.textContent = v; if (c) { const i = document.createElement('i'); i.style.background = c; td.prepend(i); const tt = titleOf(e.run); if (tt) { const s = document.createElement('small'); s.textContent = tt; td.append(s); } } tr.append(td); } return tr; }));
  txt('bhead', RULES[match.mode].name + (Net.online ? ', online' : ', offline'));
}
const mm = $('map').getContext('2d'), mB = MAP.bounds, mS = 168 / Math.max(mB.x1 - mB.x0, mB.z1 - mB.z0), base = document.createElement('canvas'); {
  base.width = base.height = 336; const c = base.getContext('2d'); c.scale(2, 2); c.fillStyle = '#5f7d4c'; c.fillRect(0, 0, (mB.x1 - mB.x0) * mS, (mB.z1 - mB.z0) * mS);
  for (const b of [...MAP.boxes].sort((a, b) => a.y1 - b.y1)) { if (b.y1 < .3 || b.y0 > 1.9 || b.ghost) continue; c.fillStyle = b.ramp ? '#a9b06a' : b.rise ? '#87a05c' : b.y1 > 2 ? '#e6e8e4' : b.y1 > 1 ? '#b9c0b8' : '#8fa083'; c.fillRect((b.x0 - mB.x0) * mS, (b.z0 - mB.z0) * mS, (b.x1 - b.x0) * mS, (b.z1 - b.z0) * mS); } }
$('map').width = 336; $('map').height = Math.ceil((mB.z1 - mB.z0) * mS * 2); $('map').style.height = $('map').height / 2 + 'px';
function minimap() {
  mm.setTransform(1, 0, 0, 1, 0, 0); mm.clearRect(0, 0, 336, 336); mm.drawImage(base, 0, 0); mm.scale(2, 2); const X = x => (x - mB.x0) * mS, Z = z => (z - mB.z0) * mS;
  if (match.mode === 'koth') { const z = MAP.zones[match.z]; mm.strokeStyle = match.own === 0 || match.own === 1 ? sideC(match.own) : '#fff'; mm.lineWidth = 2.5; mm.beginPath(); mm.arc(X(z.x), Z(z.z), z.r * mS, 0, 7); mm.stroke(); }
  mm.fillStyle = '#d4ff4f'; mm.strokeStyle = '#10161a'; mm.lineWidth = 1; for (const p of match.pk) if (!taken.has(p[0])) { mm.beginPath(); mm.arc(X(p[1]), Z(p[3]), 3, 0, 7); mm.fill(); mm.stroke(); }
  for (const e of ents.values()) { if (!e.alive || (e !== me && foe(me, e) && !(T - (e.loud || -9) < 1.2))) continue; mm.save(); mm.translate(X(e.x), Z(e.z)); mm.rotate(-e.yaw); mm.fillStyle = css(e); mm.strokeStyle = e === me ? '#fff' : '#10161a'; mm.lineWidth = e === me ? 2 : 1; mm.beginPath(); mm.moveTo(0, -6); mm.lineTo(4.2, 4.5); mm.lineTo(-4.2, 4.5); mm.closePath(); mm.fill(); mm.stroke(); mm.restore(); }
}
const proj = new THREE.Vector3(); let scoped = false, hudN = 0, slotOn = '', vigV = '';
function hud(dt) {
  const w = W[me.weapon]; txt('hp', Math.ceil(me.hp)); txt('sh', Math.ceil(me.shield)); $('hpb').style.width = me.hp + '%'; $('shb').style.width = me.shield * 2 + '%'; { const b = Math.ceil(me.boost || 0), on = b > 0; if ($('bob').hidden === on) $('bob').hidden = $('bos').hidden = !on; if (on) { $('bobf').style.width = b / BOOST * 100 + '%'; txt('bos', 'Bonus shield ' + b); } if ($('x2').hidden === power(me)) $('x2').hidden = !power(me); if (power(me)) txt('x2', 'Double damage ' + Math.ceil(me.powT - T)); }
  { const on = me.alive && me.reloading; if ($('relo').hidden === on) $('relo').hidden = !on; if (on) $('relo').style.setProperty('--q', ((1 - me.relT / w.reload) * 100).toFixed(0) + '%'); }
  txt('mag', w.melee ? '' : me.mag[me.weapon]); txt('res', w.melee ? '' : '\u221e'); txt('wname', me.reloading ? 'Reloading' : w.name); $('ammo').classList.toggle('low', !w.melee && me.mag[me.weapon] <= w.mag * .35);
  if (slotOn !== me.weapon) { slotOn = me.weapon; document.querySelectorAll('#slots b').forEach((b, i) => b.classList.toggle('on', [me.main, 'pistol', 'knife'][i] === me.weapon)); }
  $('dash').className = 'n' + me.dashN; $('dashf').style.transform = `scaleY(${me.dashN === DASHES ? 1 : (1 - me.dashCd / DASH_CD).toFixed(2)})`; txt('dasht', me.dashN ? dashKey : Math.ceil(me.dashCd));
  $('nade').className = me.nadeCd > 0 && !me.spare ? '' : 'on'; { const c = me.spare + (me.nadeCd <= 0 ? 1 : 0); txt('naden', c > 1 ? 'x' + c : ''); } $('nadef').style.transform = `scaleY(${(1 - me.nadeCd / W.nade.cd).toFixed(2)})`; { const c = !!me.cook && me.alive; if ($('charge').hidden === c) $('charge').hidden = !c; if (c) $('chargef').style.transform = `scaleX(${me.power.toFixed(2)})`; } $('leapb').className = me.leapCd > 0 ? '' : 'on'; $('leapf').style.transform = `scaleX(${(LEAP_CD ? 1 - me.leapCd / LEAP_CD : 1).toFixed(2)})`; txt('leapt', me.leapCd > 0 ? 'Super jump ' + Math.ceil(me.leapCd) : pal(me) ? 'Team jump ready' : me.on && !me.crouch ? 'Go flat, then jump' : 'Super jump'); txt('nadet', me.nadeCd > 0 && !me.spare ? Math.ceil(me.nadeCd) : nadeKey);
  const t = Math.max(0, match.left | 0); txt('clock', match.ph === 'end' ? '0:00' : (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'));
  if (match.mode === 'ffa') { const l = [...ents.values()].filter(e => e !== me).sort((a, b) => b.kills - a.kills)[0]; txt('sa', me.kills); txt('sb', l ? l.kills : 0); txt('la', 'You'); txt('lb', l ? l.name : ''); $('sa').style.background = css(me); $('sb').style.background = l ? css(l) : '#555'; txt('sub', 'First to ' + GOAL); }
  else { const m = me.team, s = match.sc; txt('sa', s[m] | 0); txt('sb', s[1 - m] | 0); txt('la', 'Your team'); txt('lb', 'Enemies'); $('sa').style.background = BLUE; $('sb').style.background = RED; txt('sub', match.own === 2 ? 'Contested' : match.own < 0 ? 'Ring is open' : (match.own === m ? 'Your team holds it' : 'Enemies hold it')); }
  if (ents.size < 2 && match.ph === 'play') { txt('sub', 'Waiting for players'); txt('lb', ''); }
  // crosshair: gap follows the real spread
  const px = clamp(spreadOf(me, w) / (cam.fov * Math.PI / 180) * innerHeight, 0, 80), gap = Math.round((set.xGap + (w.melee || set.xMove !== 'on' ? 0 : px * .8)) * 1) / 1; if (gap !== crossG) { crossG = gap; drawCross($('cross'), gap); } $('cross').style.opacity = me.alive && me.ads < .6 ? 1 : 0; $('dot').style.opacity = me.alive && me.ads >= .6 ? 1 : 0;
  const sc = me.alive && !!w.scope && me.ads > .85; if (sc !== scoped) { scoped = sc; $('scope').hidden = !sc; } if (sc) $('dot').style.opacity = 0;
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').hidden = true; if (mkT > 0 && (mkT -= dt) <= 0) $('mark').style.opacity = 0;
  for (let i = 0; i < 4; i++) { const h = hurts[i], a = h ? 1 - (T - h.t) : 0, q = hurtEl[i]; if (a > 0) { q.style.transform = `rotate(${(Math.atan2(h.x - me.x, -(h.z - me.z)) + look.yaw).toFixed(3)}rad)`; q.style.opacity = a.toFixed(2); q.on = 1; } else if (q.on) { q.style.opacity = 0; q.on = 0; } } while (hurts.length && T - hurts[0].t > 1.1) hurts.shift();
  { const v = me.alive ? (clamp((60 - me.hp) / 60, 0, 1) * .6 + clamp(.3 - (T - me.hurtAt), 0, .3) * .6).toFixed(2) : '0.00'; if (v !== vigV) $('vig').style.opacity = vigV = v; }
  if (!me.alive) txt('back', Math.max(0, Math.ceil(2.6 - (T - me.deadAt))));
  const zm = $('zm'); if (match.mode === 'koth') { const z = MAP.zones[match.z]; proj.set(z.x, z.y + 2.4, z.z).project(cam); const beh = proj.z > 1; let x = (proj.x * (beh ? -1 : 1) * .5 + .5) * innerWidth, y = beh ? innerHeight * .82 : (-proj.y * .5 + .5) * innerHeight; if (beh) x = proj.x < 0 ? innerWidth - 60 : 60; zm.hidden = false; zm.style.transform = `translate(${clamp(x, 50, innerWidth - 50)}px,${clamp(y, 110, innerHeight - 130)}px) translate(-50%,-50%)`; zm.style.background = match.own === 0 || match.own === 1 ? sideC(match.own) : '#10161a'; txt('zd', Math.round(Math.hypot(z.x - me.x, z.z - me.z)) + ' m'); txt('zn', z.name); } else zm.hidden = true;
  if (hudN++ % (set.gfx === 'high' ? 4 : 8) === 0) minimap(); if (hudN % 15 === 0) { drawList(); if (!$('board').hidden) drawBoard(); const c = MAP.callouts.find(c => me.x >= c.x0 && me.x <= c.x1 && me.z >= c.z0 && me.z <= c.z1); txt('place', c ? c.name : MAP.name); txt('net', Net.online ? `${humans().length} playing, ${Net.info().here} connected` : 'Offline'); }
}

/* ---------- names over friends ---------- */
/* ---------- loop ---------- */
// Death camera: your own body where it fell, and the clearest high viewpoint around it
let fallen = null, ghost = null;
function deathCam() {
  if (!ghost) { ghost = Art.makeCharacter(BLUE); scene.add(ghost.group); }
  const c = { x: me.x, y: me.y + .7, z: me.z }; let best = null, bs = -1;
  for (const el of [1.15, .9, .65, 1.45]) for (let i = 0; i < 12; i++) { const a = look.yaw + Math.PI + i * Math.PI / 6 * (i % 2 ? 1 : -1), d = { x: -Math.sin(a) * Math.cos(el), y: Math.sin(el), z: -Math.cos(a) * Math.cos(el) }, h = P.ray(c, d, 8.5), l = (h ? h.t - .35 : 8.5), s = Math.min(l, 8) + (el === 1.15 ? .6 : 0) - i * .04; if (l > .6 && s > bs) { bs = s; best = { x: c.x + d.x * l, y: c.y + d.y * l, z: c.z + d.z * l }; } }
  best = best || { x: c.x, y: c.y + .8, z: c.z + .01 }; const m = new THREE.Matrix4().lookAt(new THREE.Vector3(best.x, best.y, best.z), new THREE.Vector3(c.x, c.y - .4, c.z), new THREE.Vector3(0, 1, 0));
  fallen = { t: 0, p0: cam.position.clone(), q0: cam.quaternion.clone(), p1: new THREE.Vector3(best.x, best.y, best.z), q1: new THREE.Quaternion().setFromRotationMatrix(m) };
  ghost.reset(); ghost.group.visible = true; ghost.skin(Skins.look()); ghost.group.position.set(me.x, me.y, me.z); ghost.group.rotation.y = look.yaw; ghost.update(.001, { vx: 0, vz: 0, yaw: look.yaw, pitch: 0, crouch: me.crouch, ground: true, weapon: me.weapon }); ghost.group.updateMatrixWorld(true); ghost.die(G.dirOf(look.yaw + Math.PI, 0)); me.ads = 0;
}
let last = now(), startT = 0, bob = 0, camY = 0, zTick = 0, lastZ = -1, lastOwn = -1, menuA = 0, hero = null;
// laser beams: redrawn every frame from the muzzle, so your own never trails behind the crosshair
const rays = [];
function beams(dt) {
  rays.length = 0; for (const e of ents.values()) {
    if (!e.beam || !e.alive || e.weapon !== 'pistol' || T - e.beamT > .17) continue;
    if (e === me) { const o = eyeOf(e), d = G.dirOf(look.yaw, look.pitch), wall = P.ray(o, d, 90), h = nearest(e, o, d, wall ? wall.t : 90); Object.assign(e.beam, at(o, d, h ? h.t : wall ? wall.t : 90)); vm.muzzle(tmp); }
    else { const k = 1 - Math.exp(-25 * dt); for (const q of ['x', 'y', 'z']) e.beam[q] += (e.beamTo[q] - e.beam[q]) * k; if (!e.model) continue; e.model.muzzle(tmp); }
    rays.push([{ x: tmp.x, y: tmp.y, z: tmp.z }, e.beam, foe(me, e) ? 0xff2a1a : 0x2aa8ff]);
  }
  fx.beams(rays, T);
}
function frame() {
  requestAnimationFrame(frame); const t = now(); let dt = Math.min(.1, t - last); last = t; if (G.paused) return; pace(dt); tick(dt); if (set.gfx === 'high' && shN++ % 2 === 0) renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam);
}
function tick(dt) {
  T += dt; world3 && world3.update && world3.update(dt, T, cam.position.x, cam.position.z); fx.update(dt); if (!playing) return menuCam(dt);
  if (tut) { if (!$('pause').hidden || !$('tutend').hidden || !$('yard').hidden) return; soloDt = dt; } else { sync(dt); if (host) hostTick(dt); }
  noises = noises.filter(n => T - n.t < 3); const n = Math.max(1, Math.ceil(dt / .018)), h = dt / n, inp = input(), all = [...ents.values()]; if (tut) tut.lock(inp);
  const zone = tut ? tut.ring : match.mode === 'koth' ? MAP.zones[match.z] : null;
  for (const e of all) if (e.mine && e.bot) {
    if (e.dummy) { e.inp = tut.input(e); continue; }
    if (e.alive) { const w = { ents: all.filter(o => o === e || (foe(e, o) && o.safeT <= 0)), mode: match.mode, zone, time: T, noises: noises.filter(q => { const o = ents.get(q.id); return o && foe(e, o); }) }; try { e.inp = Bots.think(e.brain, e, w, dt) || {}; } catch (err) { if (!G.botErr) console.error(G.botErr = err); e.inp = { yaw: e.yaw, pitch: e.pitch }; } }
    if (!Number.isFinite(e.inp && e.inp.yaw)) e.inp = { yaw: e.yaw, pitch: 0 };
  }
  for (let k = 0; k < n; k++) for (const e of all) if (e.mine && ents.has(e.id)) step(e, e === me ? inp : e.inp || { yaw: e.yaw, pitch: 0 }, h), e === me && (inp.nade = inp.dash = inp.weapon = inp.reload = null, inp.jump = keys.jump, inp.fire = keys.fire, inp.alt = keys.ads);
  nadeTick(dt); pickTick(dt); if (tut) tutTick(dt);
  for (const e of all) { if (!e.mine) glide(e, dt); feet(e, dt); if (T - e.shotAt < .1) e.loud = T; }
  for (const q of noises) if (T - q.t < .05) { const o = ents.get(q.id); if (o) o.loud = T; }
  for (const e of ents.values()) {
    if (e === me) continue; dress(e); e.model.skin(e.skin || ''); const g = e.model.group; g.visible = e.alive || T - e.deadAt < 1.6; if (!e.alive && !e.snaps.length && !e.life) g.visible = false;
    if (e.showL !== e.life) { e.showL = e.life; e.showY = e.y; e.showR = e.yaw; } const kr = 1 - Math.exp(-dt * 12); e.showR += wrap(e.yaw - e.showR) * kr; e.showY = Math.abs(e.y - e.showY) > .6 || !e.ground ? e.y : lerp(e.showY, e.y, 1 - Math.exp(-dt * 25));
    g.position.set(e.x, e.showY, e.z); g.rotation.y = e.showR; e.model.update(dt, { vx: e.vx, vz: e.vz, yaw: e.yaw, pitch: e.pitch, crouch: e.crouch, ground: e.ground, weapon: e.weapon, reload: e.reloading, dash: e.dashT > 0 });
  }
  // camera
  camY = me.alive ? (Math.abs(me.y - camY) > 1.2 ? me.y : lerp(camY, me.y, 1 - Math.exp(-dt * 34))) : camY; const sp = Math.hypot(me.vx, me.vz); if (me.ground && me.alive) bob += sp * dt * 1.5;
  if (me.alive || !fallen) {
    cam.position.set(me.x, camY + (me.eye || 1.32) + Math.sin(bob * 2) * .006 * Math.min(1, sp / 5), me.z); cam.rotation.set(clamp(look.pitch + me.rp, -1.55, 1.55), look.yaw + me.ry, 0);
    if (fallen) { fallen = null; ghost.group.visible = false; }
  } else { // you died: rise up and look down at the spot while the match goes on
    const f = fallen; f.t += dt; const u = Math.min(1, f.t / .9), k = u * u * (3 - 2 * u); cam.position.lerpVectors(f.p0, f.p1, k); cam.quaternion.copy(f.q0).slerp(f.q1, Math.min(1, k * 1.25)); ghost.update(dt);
  }
  const fv = baseFov(), f2 = 2 * Math.atan(Math.tan(fv * Math.PI / 360) / lerp(1, W[me.weapon].adsZoom || 1, me.ads)) * 180 / Math.PI + (me.dashT > 0 ? 7 : 0), nf = lerp(cam.fov, f2, 1 - Math.exp(-dt * (W[me.weapon].scope ? 48 : 24))); if (Math.abs(nf - cam.fov) > .01) { cam.fov = nf; cam.updateProjectionMatrix(); }
  barTick(); vm.group.visible = me.alive && !(W[me.weapon].scope && me.ads > .85); vm.update(dt, { speed: sp, ground: me.ground, ads: me.ads, swayX: sway[0], swayY: sway[1] }); sway = [0, 0]; beams(dt); Sfx.listener(cam.position.x, cam.position.y, cam.position.z, look.yaw);
  if (zone) { ring.visible = true; ring.position.set(zone.x, zone.y, zone.z); ring.scale.set(zone.r, 1, zone.r); const c = match.own === 0 || match.own === 1 ? sideC(match.own) : match.own === 2 ? '#ffdf5a' : '#ffffff'; ring.children.forEach(m => m.material.color.set(c)); if (match.z !== lastZ) { if (lastZ >= 0) { say('Hill moved', zone.name, 2.5); Sfx.play('count', null); } lastZ = match.z; } if (match.own !== lastOwn) { if (match.own === me.team) Sfx.play('zoneMine', null, .7); lastOwn = match.own; } if ((zTick += dt) > 1) { zTick = 0; if (match.own === 0 || match.own === 1) Sfx.play('zoneTick', null, .25); } } else ring.visible = false;
  endScreen(); hud(dt);
}
function menuCam(dt) {
  menuA += dt * .06; const z = MAP.zones[0], yw = .5 + Math.sin(menuA) * .5; vm.group.visible = false; ring.visible = false;
  if (!hero) { hero = Art.makeCharacter(BLUE); scene.add(hero.group); } hero.skin(Skins.look());
  hero.group.visible = true; hero.group.position.set(z.x, z.y, z.z); hero.group.rotation.y = yw + Math.PI - .35; hero.update(dt, { vx: 0, vz: 0, yaw: hero.group.rotation.y, pitch: 0, crouch: false, ground: true, weapon: 'ak' });
  const wide = innerWidth > 820; cam.position.set(z.x + Math.sin(yw + Math.PI) * -3.1, z.y + 1.35, z.z + Math.cos(yw + Math.PI) * -3.1); cam.rotation.set(-.04, yw + (wide ? .38 : 0), 0); if (cam.fov !== 55) { cam.fov = 55; cam.updateProjectionMatrix(); }
}

/* ---------- menu ---------- */
let aloneOk = false;
// One lobby for everyone: whoever is running the match decides the mode, an empty lobby uses your pick
const lobbyMode = () => { const p = Net.peers().find(p => !p.sameTab && p.presence.m && RULES[p.presence.m.mode]); return p ? p.presence.m.mode : set.mode; };
const WHY = { blocked: 'This browser does not support online play. Try Chrome or Edge.', full: 'The lobby is full (12 players). Try again in a minute.', failed: 'Could not reach other players. Your network may block it: try another Wi-Fi or a phone hotspot, then refresh.' };
// Everyone picks a name nobody else has
const nameWrong = n => { const k = n.toLowerCase(); return !n ? 'Pick a username to play.' : n.length < 2 ? 'That is too short. Use at least 2 characters.' : !/^[\p{L}\p{N} _.\-]+$/u.test(n) || !/[\p{L}\p{N}]/u.test(n) ? 'Use letters, numbers, spaces, dots and dashes only.' : Bots.names.some(b => b.toLowerCase() === k) || k === 'player' ? 'That name belongs to a bot. Pick another one.' : Board.taken(n) ? `Someone already has "${n}". Pick another one.` : ''; };
const typed = () => $('name').value.replace(/\s+/g, ' ').trim().slice(0, 14);
function nameNote(loud) { const n = typed(), w = nameWrong(n), show = w && (loud || n); $('namemsg').textContent = show ? w : n ? 'This name is yours.' : 'Everyone needs their own name.'; $('namemsg').className = show ? 'bad' : ''; $('name').setAttribute('aria-invalid', !!show); return w; }
async function start() {
  if (nameNote(true)) { $('name').focus(); $('name').select(); return; }
  const b = $('play'); if (b.disabled) return; b.disabled = true; b.textContent = 'Joining'; Sfx.init(); Sfx.volume(set.vol); Sfx.warm(); Sfx.play('ui', null); document.activeElement && document.activeElement.blur(); set.name = typed(); save(); Board.name(set.name); lock();
  const on = await Net.join(CAP);
  if (!on) txt('status', WHY[Net.why] || WHY.failed);
  if (!on && !aloneOk) { aloneOk = true; b.disabled = false; b.textContent = 'Play alone'; $('status').className = 'bad'; $('status').scrollIntoView({ block: 'nearest' }); if (document.pointerLockElement) document.exitPointerLock(); free = locked = false; return; }
  aloneOk = false; $('status').className = '';
  for (const e of [...ents.values()]) drop(e); seen.clear(); evS = []; evH = []; host = false; hostGone = 0; joinT = Date.now(); taken.clear(); Object.assign(match, { id: 0, pk: [], bl: set.bots in SKILL ? set.bots : 'normal', mode: lobbyMode(), sc: [0, 0], ph: 'play', own: -1, z: 0, left: 0 }); lastZ = -1; T = 0; startT = 0;
  const c = [0, 0], cols = new Set(); for (const p of Net.peers()) if (!p.sameTab && p.presence.a) { c[p.presence.a[12] ? 1 : 0]++; cols.add(p.presence.c); }
  let col = 0; while (cols.has(col) && col < 7) col++;
  me = mk('me', { mine: true, main: MAIN.includes(set.gun) ? set.gun : 'ak', name: set.name, color: col, team: c[0] > c[1] ? 1 : 0 }); if (hero) hero.group.visible = false;
  storeOn = false; $('store').hidden = true; labels();
  playing = true; spawn(me); camY = me.y; document.body.className = 'in'; b.disabled = false; b.textContent = 'Play'; pause(!locked); say(RULES[match.mode].name, match.mode === 'ffa' ? `First to ${GOAL} kills on real players. Bots only give points.` : 'Your team is blue, enemies are red. Hold the ring.', 3.5);
}
Art.onPop = (p, hex) => { const f = P.floorAt(p.x, p.y, p.z); fx.pop(p, hex, f < -5 ? p.y - 1 : f); Sfx.play('pop', p); };
async function quit() { closeChat(); $('chatlog').textContent = ''; talk.clear(); playing = false; if (tut) endTut(); fallen = null; if (ghost) ghost.group.visible = false; storeOn = false; scoped = false; $('store').hidden = $('scope').hidden = $('charge').hidden = true; nades.length = 0; G.smokes.length = 0; nadeTick(1); match.pk = []; pickM.forEach(g => g.visible = false); for (const e of [...ents.values()]) drop(e); me = null; document.body.className = ''; for (const i of ['pause', 'dead', 'end', 'board', 'say', 'yard']) $(i).hidden = true; if (document.pointerLockElement) document.exitPointerLock(); free = locked = false; feed.textContent = ''; await Net.leave(); }
/* ---------- tutorial: see js/tutor.js for the course and its lessons ---------- */
let course = null, soloDt = 0; const courses = new Map(); let coachAt = 0, wasGun = null;
const chips = (el, text) => el.replaceChildren(...text.split(/(\{\w+\})/).filter(Boolean).map(s => { const m = s.match(/^\{(\w+)\}$/); if (!m) return document.createTextNode(s); const k = document.createElement('kbd'); k.textContent = keyName(set.binds[m[1]]); return k; }));
function solo(C) {
  Sfx.init(); Sfx.volume(set.vol); Sfx.warm(); document.activeElement && document.activeElement.blur(); if (!nameWrong(typed())) { set.name = typed(); save(); Board.name(set.name); } lock();
  for (const e of [...ents.values()]) drop(e); seen.clear(); evS = []; evH = []; host = false; taken.clear(); Object.assign(match, { id: 1, pk: [], bl: 'off', mode: 'ffa', sc: [0, 0], ph: 'play', own: -1, z: 0, left: 999 }); lastZ = lastOwn = -1; T = 0; startT = 0;
  if (!courses.has(C)) { courses.set(C, world3.course(C)); size(); } course = courses.get(C); MAP = G.MAP = C.MAP; course.show(true); if (hero) hero.group.visible = false;
}
function startTut() {
  if (playing || $('play').disabled) return; solo(G.Tutor);
  tut = G.Tutor.make({
    me: () => me, mk, drop, ents, W, sound: (n, v) => Sfx.play(n, null, v), tip: s => { txt('coacht', s); $('coacht').hidden = !s; }, count: s => txt('coachc', s), picks: l => { match.pk = l; },
    heard: (e, r) => noises.some(q => T - q.t < .1 && q.id === me.id && Math.hypot(q.x - e.x, q.z - e.z) < r),
    move(x, z) { Object.assign(me, { x, y: 0, z, vx: 0, vy: 0, vz: 0, dashT: 0, dashN: DASHES, leap: false, ground: true }); look.yaw = 0; look.pitch = 0; camY = 0; },
    rival(id, x, z) { return mk(id, { bot: true, mine: true, rival: true, team: 1, name: id === 'x0' ? 'Pebble' : 'Gumball', color: 1, x, y: 0, z, yaw: Math.PI, alive: true, life: 1, mag: { ak: W.ak.mag, pistol: W.pistol.mag }, brain: Bots.newBrain(SKILL.easy) }); },
    show(k, n, name, text) { txt('coachn', `Step ${k + 1} of ${n}`); txt('coachh', name); chips($('coachp'), text); $('coachb').style.width = k / n * 100 + '%'; },
    finish(t, falls) { set.tut = 1; save(); newHere(); $('coachb').style.width = '100%'; txt('tutt', `You finished in ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')} with ${falls} ${falls === 1 ? 'fall' : 'falls'}. You know every move now.`); chips($('tutk'), 'In a match, {store} opens the store and {scores} shows the scores.'); $('tutend').hidden = false; for (const k in keys) keys[k] = false; Sfx.play('win', null); if (document.pointerLockElement) document.exitPointerLock(); locked = false; $('pause').hidden = true; $('tutplay').focus(); },
  });
  wasGun = set.gun; me = mk('me', { mine: true, main: 'ak', name: set.name || 'You', color: 0, team: 0 }); storeOn = false; $('store').hidden = true; labels();
  Bots.nav(); playing = true; document.body.className = 'in tut'; spawn(me); me.safeT = 0; me.far = 0; camY = 0; tut.start(); txt('coacht', ''); $('coacht').hidden = true; pause(!locked);
}
/* ---------- practice range: see js/range.js for the yard and the bots ---------- */
function startRange() {
  if (playing || $('play').disabled) return; solo(G.Range); wasGun = null;
  tut = G.Range.make({ me: () => me, mk, drop, ents, set, save, spawn, time: () => T, dt: () => soloDt, noises: () => noises, sound: (n, v) => Sfx.play(n, null, v), say: (a, b, s = 2) => say(a, b, s), count: s => txt('coachc', s), show(name, text) { txt('coachn', 'Practice range'); txt('coachh', name); chips($('coachp'), text); } });
  me = mk('me', { mine: true, main: MAIN.includes(set.gun) ? set.gun : 'ak', name: set.name || 'You', color: 0, team: 0 }); storeOn = false; $('store').hidden = true; labels();
  Bots.nav(); playing = true; document.body.className = 'in tut range'; spawn(me); me.safeT = 0; camY = 0; $('coacht').hidden = true; tut.start(); if (set.rMode !== 'one') tut.go(); pause(!locked);
}
// the bot menu. The range stands still while it is open
function yard(on) {
  if (!playing || !tut || !tut.range) return; $('yard').hidden = !on; for (const k in keys) keys[k] = false; for (const k in edge) delete edge[k];
  if (on) { pause(false); yardShow(); if (document.pointerLockElement) document.exitPointerLock(); locked = false; } else { if (document.activeElement) document.activeElement.blur(); lock(); }
}
function yardShow() { document.querySelectorAll('#yard [data-mode]').forEach(b => { const on = b.dataset.mode === set.rMode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); const one = set.rMode === 'one'; $('rcount').hidden = one; $('rbackl').hidden = one; $('rspeedl').hidden = set.rMode === 'still' || set.rMode === 'run'; txt('rspeedt', one ? 'How long each bot stays up' : 'Bot speed'); [...$('rSpeed').options].forEach((o, i) => o.textContent = (one ? ['3 seconds', '1.8 seconds', '1 second'] : ['Slow', 'Normal', 'Fast'])[i]); txt('rnum', tut.bots.size); txt('rgo', one ? 'Start' : 'Back to the range'); for (const k of ['rSpeed', 'rShoot', 'rHp', 'rBack']) $(k).value = set[k]; }
for (const [k, [name, about]] of Object.entries(G.Range.MODES)) { const b = document.createElement('button'), n = document.createElement('b'), p = document.createElement('span'); b.type = 'button'; b.dataset.mode = k; n.textContent = name; p.textContent = about; b.append(n, p); b.onclick = () => { if (set.rMode === k) return; set.rMode = k; if (!set.rN) set.rN = 6; save(); if (k === 'one') tut.clear(); else tut.go(); yardShow(); }; $('rmodes').append(b); }
for (const k of ['rSpeed', 'rShoot', 'rHp', 'rBack']) $(k).addEventListener('change', e => { set[k] = e.target.value; save(); if (k === 'rHp' && set.rMode !== 'one') tut.go(); });
for (const [id, d] of [['rless', -1], ['rmore', 1], ['rfive', 5], ['rnone', -99]]) $(id).onclick = () => { tut.count(tut.bots.size + d); save(); yardShow(); };
$('rwipe').onclick = () => { tut.wipe(); txt('coachc', '0 beaten'); }; $('rgo').onclick = () => { yard(false); if (set.rMode === 'one') tut.go(); }; $('rangeb').onclick = startRange; $('yardb').onclick = () => yard(true);
function tutTick(dt) { tut.tick(dt); if (!tut || !$('tutend').hidden) return; match.own = tut.ring ? tut.own : -1; tut.gateTick(dt, (id, k) => course.gate(id, k)); course.follow(me.z); }
function endTut() { tut.stop(); tut = null; course.show(false); MAP = G.MAP = PARK; match.id = 0; match.own = -1; $('tutend').hidden = true; if (wasGun) { set.gun = wasGun; save(); } }
/* ---------- tips: on the menu, when you are out, and on the pause screen ---------- */
const TIPS = ['Stop moving before you shoot. Running makes you miss.', 'The club takes one hit from behind and two from the front.', 'Hold the club to run 60% faster than with a gun. Press {knife}.', 'Hold {nade} to load a grenade. The longer you hold, the further it flies.', 'Go flat with {crouch}, then press {jump} for a super jump. It takes you up one floor.', 'Stand on a flat teammate, go flat too, then jump. You both fly almost twice as high.', 'You carry two dashes. Save one to get away.', 'Dash works in the air. Jump first to cross big gaps.', 'The sniper shoots through crates and thin walls.', 'The shotgun drops anyone in one shot, but only right up close.', 'Hold to keep the AK firing. The longer you hold, the more it climbs, so tap at range.', 'Three AK headshots beat a full-health player: one clean burst.', 'Going flat behind low cover hides you completely.', 'A grenade leaves smoke for 5 seconds. Use it to cross open ground.', 'Green balls on the ground are spare grenades.', 'Do 20 damage before someone else gets the kill and you earn an assist: 2 points.', 'Winning a match earns 50 points.', 'Press {chat} to chat with everyone in the match.', 'Hold {jump} to keep hopping. You stay fast and get harder to hit.', 'Hold {walk} to walk quietly. Running can be heard.', 'Stay out of trouble for 8 seconds and you start healing.', 'Three kills in a row puts a title over your head. Everyone can see it.', 'Five kills in a row gives you a 100 point bonus shield. It does not grow back.', 'Ten kills in a row doubles your damage for 10 seconds.', 'A gold bar over a head means a bonus shield. x2 means double damage.', 'Press {store} to switch between the AK, sniper and shotgun.', 'Press {reload} behind cover. Do not wait for an empty gun.', 'The roofs are solid. Fight from on top or hide underneath.'];
let tipN = Math.floor(rnd() * TIPS.length); const tip = id => { tipN = (tipN + 7) % TIPS.length; chips($(id), 'Tip: ' + TIPS[tipN]); };
tip('mtip'); setInterval(() => { if (!playing && !document.hidden) tip('mtip'); }, 8000);
const PARK = G.MAP, newHere = () => { $('tutnew').hidden = !!set.tut; };
$('tutb').onclick = startTut; $('tutplay').onclick = async () => { await quit(); start(); }; $('tutagain').onclick = async () => { await quit(); startTut(); }; $('tutmenu').onclick = quit; newHere();
const bind = (id, k, f) => { const e = $(id); e.value = set[k]; const o = e.parentElement.querySelector('output'), show = () => { if (o) o.textContent = set[k]; }; show(); e.addEventListener('input', () => { set[k] = e.type === 'range' || e.type === 'number' ? num(+e.value, set[k]) : e.value; show(); save(); f && f(); }); };
bind('sens', 'sens'); bind('fov', 'fov'); bind('vol', 'vol', () => Sfx.volume(set.vol)); for (const id of ['bots', 'botsp']) $(id).addEventListener('change', e => { setBots(e.target.value); showBots(); e.target.blur(); }); function showBots() { const v = playing ? match.bl : set.bots; for (const id of ['bots', 'botsp']) if (document.activeElement !== $(id)) $(id).value = v; } showBots(); setInterval(showBots, 500);
// sounds: pick how guns sound on your side, and try every sound in the game
{ Sfx.gun = set.bang; const hear = () => { Sfx.init(); Sfx.volume(set.vol); }, shots = $('bangs'), mark = () => [...shots.children].forEach((b, i) => { b.classList.toggle('on', i === Sfx.gun); b.setAttribute('aria-pressed', i === Sfx.gun); });
  Sfx.guns.forEach((g, i) => { const b = document.createElement('button'), n = document.createElement('b'), p = document.createElement('span'); b.type = 'button'; n.textContent = (i + 1) + ' ' + g.name; p.textContent = g.about; b.append(n, p); b.onclick = () => { hear(); Sfx.gun = set.bang = i; save(); mark(); Sfx.warm(); [0, 200, 400].forEach(t => setTimeout(() => Sfx.play('ak', null), t)); }; shots.append(b); }); mark();
  const TRY = { ak: 'AK', sniper: 'Sniper', shotgun: 'Shotgun', reloadShotgun: 'Shotgun reload', pistol: 'Laser', knife: 'Club swing', knifeHit: 'Club hit', boom: 'Grenade', bounce: 'Grenade bounce', tick: 'Grenade tick', smoke: 'Grenade smoke', throw: 'Throw', step: 'Footstep', jump: 'Jump', land: 'Land', dash: 'Dash', reload: 'Reload', reloadPistol: 'Laser reload', reloadEnd: 'Reload done', empty: 'Empty', equip: 'Switch gun', hit: 'Body hit', headshot: 'Headshot', kill: 'Kill', hurt: 'You get hit', fah: 'You die', death: 'Someone dies', respawn: 'Respawn', zoneMine: 'Ring captured', count: 'Ring moves', win: 'Win', lose: 'Lose' };
  for (const k in TRY) { const b = document.createElement('button'); b.type = 'button'; b.textContent = TRY[k]; b.onclick = () => { hear(); Sfx.play(k, null); }; $('tries').append(b); } }
bind('chatset', 'chat', () => { if (set.chat === 'off') $('chatlog').textContent = ''; }); bind('gfx', 'gfx', () => { resK = 1; size(); });
const XK = ['xType', 'xColor', 'xSize', 'xTall', 'xThick', 'xGap', 'xRot', 'xAlpha', 'xOutW', 'xOutC', 'xMove', 'xDot', 'xDotSize', 'xOuter', 'xOuterL', 'xOuterG', 'xHit', 'xHitC', 'xHitS', 'xAds', 'xAdsC'];
const XBASE = Object.fromEntries(XK.map(k => [k, $(k).tagName === 'SELECT' ? $(k).options[0].value : $(k).getAttribute('value')]));
for (const k of XK) bind(k, k, recross);
// every value goes through its own control, so a bad code can never set anything out of range
function putCross(o) { for (const k of XK) if (o[k] !== undefined) { const e = $(k), was = e.value; e.value = o[k]; if (e.value === '') e.value = was; e.dispatchEvent(new Event('input')); } }
const LOOKS = { Classic: {}, Dot: { xType: 'none', xDot: 'on', xDotSize: 4 }, 'Tiny cross': { xSize: 3, xGap: 2, xThick: 2, xMove: 'off', xColor: '#ffffff' }, 'Big cross': { xSize: 14, xGap: 6, xThick: 3 }, Circle: { xType: 'circle', xSize: 9, xDot: 'on', xDotSize: 2, xColor: '#4de1ff' }, 'X mark': { xType: 'cross', xRot: 45, xSize: 6, xGap: 4, xColor: '#ff6bd6' }, 'Double lines': { xSize: 6, xGap: 3, xOuter: 'on', xOuterL: 3, xOuterG: 5 }, 'Three prong': { xType: 'prong', xSize: 9, xGap: 4, xColor: '#ffe14d' } };
for (const n in LOOKS) { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => putCross({ ...XBASE, ...LOOKS[n] }); $('looks').append(b); }
$('xrand').onclick = () => { const r = (a, b) => a + (rnd() * (b - a + 1) | 0), one = l => l[rnd() * l.length | 0]; putCross({ ...XBASE, xType: one(['cross', 'cross', 'tee', 'prong', 'circle', 'square', 'chevron', 'brackets']), xColor: '#' + new THREE.Color().setHSL(rnd(), 1, .6).getHexString(), xSize: r(3, 12), xThick: r(1, 4), xGap: r(1, 8), xRot: one([0, 0, 0, 45]), xDot: one(['on', 'off']), xDotSize: r(2, 5), xOuter: one(['on', 'off', 'off']), xOutW: r(0, 2) }); };
$('xcopy').onclick = async () => { const s = 'RH1;' + XK.map(k => set[k]).join(';'); $('xcode').value = s; $('xcode').select(); let ok = false; try { await navigator.clipboard.writeText(s); ok = true; } catch {} txt('xsaid', ok ? 'Copied. Send it to a friend.' : 'Select the code and copy it.'); };
$('xuse').onclick = () => { const p = $('xcode').value.trim().split(';'); if (p[0] !== 'RH1' || p.length !== XK.length + 1) { txt('xsaid', 'That is not a crosshair code.'); return; } putCross(Object.fromEntries(XK.map((k, i) => [k, p[i + 1]]))); txt('xsaid', 'Crosshair loaded.'); };
document.querySelectorAll('#swatch button').forEach(b => { b.style.background = b.dataset.c; b.onclick = () => { set.xColor = $('xColor').value = b.dataset.c; save(); recross(); }; });
// key remapping: click a row, press anything. A key already in use swaps places.
let wait = null, dashKey = 'E', nadeKey = 'G';
function drawBinds() {
  $('binds').replaceChildren(...Object.keys(ACTS).map(a => { const d = document.createElement('div'), l = document.createElement('span'), b = document.createElement('button'); l.textContent = ACTS[a][0]; b.type = 'button'; b.id = 'bind-' + a; b.textContent = wait === a ? 'Press a key' : keyName(set.binds[a]); b.className = wait === a ? 'wait' : ''; b.setAttribute('aria-label', ACTS[a][0] + ': ' + keyName(set.binds[a])); b.onclick = () => { if (performance.now() - boundAt < 250) return; wait = a; drawBinds(); }; d.append(l, b); return d; }));
  const n = a => keyName(set.binds[a]); dashKey = n('dash').slice(0, 5); nadeKey = n('nade').slice(0, 5); $('dasht').style.fontSize = dashKey.length > 2 ? '16px' : ''; labels();
  $('keys').replaceChildren(...[[['fwd', 'left', 'back', 'right'].map(n).join(' '), 'Move'], [n('fire') + ', ' + n('ads'), 'Shoot, aim'], [n('dash'), 'Dash'], [n('nade'), 'Grenade, leaves smoke. Hold to throw far'], [n('store'), 'Store: pick your gun'], [n('chat'), 'Chat'], [WN.map(n).join(' ') + ', ' + n('last'), 'Weapons'], [n('jump') + ', ' + n('crouch'), 'Jump, go flat'], [n('crouch') + ' then ' + n('jump'), 'Super jump, as often as you like'], [n('walk'), 'Walk quietly'], [n('reload'), 'Reload'], [n('scores'), 'Scores']].flatMap(([k, v]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = k; d.textContent = v; return [t, d]; }));
}
let boundAt = -999; function assign(c) { const a = wait, old = set.binds[a]; for (const o of actsOf(c)) if (o !== a) set.binds[o] = old; set.binds[a] = c; wait = null; boundAt = performance.now(); save(); drawBinds(); const b = $('bind-' + a); b && b.focus({ preventScroll: true }); }
addEventListener('keydown', e => { if (!wait) { if (e.code === 'Escape' && !$('settings').hidden) openS(false); return; } e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'Escape') { wait = null; drawBinds(); } else assign(e.code); }, true);
addEventListener('keyup', e => { if (performance.now() - boundAt < 400) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
addEventListener('mousedown', e => { if (!wait) return; e.preventDefault(); e.stopImmediatePropagation(); assign('Mouse' + e.button); }, true);
addEventListener('contextmenu', e => { if (!$('settings').hidden) e.preventDefault(); });
addEventListener('wheel', e => { if (!wait) return; e.preventDefault(); e.stopImmediatePropagation(); assign(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); }, { capture: true, passive: false });
$('resetb').onclick = () => { for (const a in ACTS) set.binds[a] = ACTS[a][1]; wait = null; save(); drawBinds(); };
drawBinds(); recross();
$('name').value = set.name; $('name').addEventListener('input', () => nameNote()); $('name').addEventListener('change', () => { if (nameNote()) return; set.name = typed(); save(); Board.name(set.name); });
/* ---------- all-time leaderboard and account: the numbers live in js/board.js ---------- */
function drawTop() {
  const l = Board.top(), my = l.indexOf(Board.me), row = (r, i) => { const tr = document.createElement('tr'); if (r === Board.me) tr.className = 'me'; for (const v of [i + 1, r.n, r.p.toLocaleString('en-US')]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } return tr; };
  const put = (id, n) => { $(id).replaceChildren(...l.slice(0, n).map(row), ...(my >= n ? [row(l[my], my)] : [])); }; put('toprows', 10); put('allrows', 100); $('topnone').hidden = $('allnone').hidden = l.length > 0;
  const m = Board.me; txt('ackills', m.p.toLocaleString('en-US')); txt('acbots', (m.k - m.p).toLocaleString('en-US')); txt('acdeaths', m.d.toLocaleString('en-US')); txt('acbest', m.b); txt('acrank', my < 0 ? 'Not ranked yet' : `#${my + 1} of ${l.length}`); txt('acname', set.name || 'no name yet');
}
const wearSkin = () => vm.skin(Skins.look()); Skins.on(wearSkin); if (Skins.look()) wearSkin(); Skins.ui({ draw: c => Art.picture(renderer, 'ak', 420, 130, c), sound: n => { Sfx.init(); Sfx.play(n, null, .6); }, user: () => { const n = typed(); if (nameWrong(n)) return ''; if (n !== set.name) { set.name = n; save(); Board.name(n); } return n; } });
Board.on(() => { drawTop(); if (!playing && document.activeElement !== $('name')) nameNote(); }); drawTop(); nameNote(); Board.ready.then(() => { if (!nameWrong(set.name)) Board.name(set.name); drawTop(); nameNote(); });
document.querySelectorAll('.topopen').forEach(b => b.onclick = () => { drawTop(); txt('acsaid', ''); $('accode').value = ''; $('ranks').hidden = false; $('ranksx').focus(); }); $('ranksx').onclick = () => { $('ranks').hidden = true; };
$('accopy').onclick = async () => { const c = Board.code(); if (!c) return txt('acsaid', 'This browser cannot make an account code.'); let ok = false; try { await navigator.clipboard.writeText(c); ok = true; } catch {} if (!ok) { $('accode').value = c; $('accode').select(); } txt('acsaid', ok ? 'Copied. Paste it on your other computer. Keep it private: anyone with it can play as you.' : 'Select the code and copy it. Keep it private.'); };
$('acuse').onclick = async () => { const ok = await Board.load($('accode').value); if (ok) { set.name = Board.me.n; $('name').value = set.name; save(); nameNote(); $('accode').value = ''; } txt('acsaid', ok ? 'Done. This browser now uses that account.' : 'That code does not work. Copy the whole thing and try again.'); };
document.querySelectorAll('[name=mode]').forEach(r => { r.checked = r.value === set.mode; r.addEventListener('change', () => { set.mode = r.value; save(); }); });
$('form').addEventListener('submit', e => { e.preventDefault(); start(); }); $('resume').onclick = lock; $('shop').onclick = () => store(true); $('storex').onclick = () => store(false); document.querySelectorAll('#store [data-gun]').forEach(b => b.onclick = () => buy(b.dataset.gun)); $('quit').onclick = quit;
const sheet = $('settings'), openS = (on) => { sheet.hidden = !on; wait = null; drawBinds(); if (on) { $('sens').focus({ preventScroll: true }); recross(); } else if (document.activeElement) document.activeElement.blur(); }; document.querySelectorAll('.opens').forEach(b => b.onclick = () => openS(true)); $('closes').onclick = () => openS(false);
// Live count in the menu, so people can check they are connected before anyone presses Play
let linkDone = false; Net.ready.then(() => { linkDone = true; });
function linkStatus() {
  if (playing || $('play').disabled || aloneOk) return; const n = Net.info(), el = $('status');
  if (n.live) { el.className = ''; txt(el, `Connected. ${n.here} ${n.here === 1 ? 'person has' : 'people have'} the game open, ${n.playing} in the match.`); }
  else if (linkDone && (!n.settled || Net.err)) { el.className = 'bad'; txt(el, WHY.blocked); } else { el.className = ''; txt(el, 'Connecting to online play'); }
}
setInterval(linkStatus, 1000);
Bots.nav(); size(); menuCam(0); { // draw everything once now, so nothing has to load mid-fight
  const hid = []; scene.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true; } }); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); hid.forEach(o => o.visible = false); }
$('load').remove(); requestAnimationFrame(frame);
for (const w of WN) Art.picture(renderer, w); // draw every gun once now, so nobody joining causes a hitch
G.dbg = { say2: t => pushH(['m', t]), zap: (v, n) => strike(me, v, n, 'body', 'ak', { x: v.x, y: v.y + 1, z: v.z }), hit: v => strike(me, v, 999, 'body', 'ak', { x: v.x, y: v.y + 1, z: v.z }), hurt: (e, n) => damage(e, n, 'x', 'body', 'ak'), hurtMe: () => damage(me, 999, me.id, 'body', 'nade'), ents, match, tick, step, start, set, look, keys, edge, cam, renderer, scene, get me() { return me; }, get host() { return host; }, lockOn() { locked = true; pause(false); }, input };
}
