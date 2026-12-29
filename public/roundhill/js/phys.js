// Everyone has 150 (100 health + 50 shield). AK: 3 headshots or 6 body shots up close, 3 or 8 further out (range = [metres, damage multiplier], blended between). Sniper: 1 headshot or 2 body shots. Shotgun: 1 shot within about 4.5 m, 2 within about 7 m. Club: 2 hits, or 1 from behind.
// Shared rules: collision, ray casts, weapon numbers. No rendering in here.
window.G = window.G || {};
{
const R = 0.34, STEP = 0.5, LEDGE = 0.45, GRAV = 18;
const H = c => c ? 0.4 : 1.8, EYE = c => c ? 0.36 : 1.32;
// Body shapes, drawn and hit the same: body radius, its lower and upper ends, how rounded they are; head height, radius, half-thickness. Crouching = flat as a pancake.
const STAND = { r: 0.36, lo: 0.36, hi: 0.82, ry: 0.28, hy: 1.27, hr: 0.18, hh: 0.18, mid: 0.7 }, FLAT = { r: 0.62, lo: 0.08, hi: 0.22, ry: 0.08, hy: 0.3, hr: 0.28, hh: 0.09, mid: 0.15 }, SHAPE = c => c ? FLAT : STAND;
const boxes = () => G.MAP.boxes;
// Height of a box's top where a body of half-width r stands. b.ramp names the high end: 'x+', 'x-', 'z+', 'z-'.
const topOf = (b, x, z, r = R) => {
  const k = b.ramp; if (!k) return b.y1;
  const f = k === 'x+' ? (x + r - b.x0) / (b.x1 - b.x0) : k === 'x-' ? (b.x1 - x + r) / (b.x1 - b.x0) : k === 'z+' ? (z + r - b.z0) / (b.z1 - b.z0) : (b.z1 - z + r) / (b.z1 - b.z0);
  return b.y0 + (b.y1 - b.y0) * (f < 0 ? 0 : f > 1 ? 1 : f);
};
const hitBox = (x, y, z, h) => {
  for (const b of boxes()) if (!b.ghost && x + R > b.x0 && x - R < b.x1 && z + R > b.z0 && z - R < b.z1 && y + h > b.y0 + 1e-4 && (b.tall || y < topOf(b, x, z) - 1e-4)) return b; // tall = the edge of the map and tree trunks, solid at any height. Everything else can be jumped over
  return null;
};
// Highest surface under a body, at or below y
const floorAt = (x, y, z) => {
  let f = -50;
  for (const b of boxes()) if (!b.ghost && x + R > b.x0 && x - R < b.x1 && z + R > b.z0 && z - R < b.z1 && b.y1 > f) { const t = topOf(b, x, z); if (t <= y + 1e-3 && t > f) f = t; }
  return f;
};
function axis(b, k, d) {
  const h = H(b.crouch), old = b[k]; b[k] += d;
  let o = hitBox(b.x, b.y, b.z, h); if (!o) return;
  const top = topOf(o, b.x, b.z), up = top - b.y;
  if (b.ground && up <= STEP && up > 0 && !hitBox(b.x, top, b.z, h)) { b.y = top; return; }
  // in the air, a ledge just out of reach is pulled up onto
  if (!b.ground && up <= LEDGE && up > 0 && b.vy < 4 && !hitBox(b.x, top, b.z, h)) { b.y = top; b.vy = 0; return; }
  b[k] = old; b['v' + k] = 0;
}
// b: {x,y,z,vx,vy,vz,crouch,ground}; y is the feet. Returns landing speed (0 if none).
function move(b, dt) {
  const n = Math.max(1, Math.ceil(Math.hypot(b.vx, b.vz, b.vy) * dt / 0.25)), s = dt / n; let land = 0;
  for (let i = 0; i < n; i++) {
    axis(b, 'x', b.vx * s); axis(b, 'z', b.vz * s);
    const was = b.ground; b.vy -= GRAV * s;
    const f = floorAt(b.x, b.y, b.z), ny = b.y + b.vy * s;
    if (b.vy <= 0 && (ny <= f || (was && b.y - f <= STEP))) { if (!was) land = -b.vy; b.y = f; b.vy = 0; b.ground = true; }
    else {
      b.ground = false;
      if (b.vy > 0 && hitBox(b.x, ny, b.z, H(b.crouch))) b.vy = 0; else b.y = ny;
    }
  }
  return land;
}
// Flat bodies are wider than standing ones: slide them away from walls so no edge ever sticks through to the other side
function tuck(b, dt) {
  const r = FLAT.r + .03; let px = 0, pz = 0;
  for (const o of boxes()) {
    if (o.ghost || o.ramp || b.y + .39 <= o.y0 || o.y1 - b.y < .06) continue; const nx = Math.max(o.x0, Math.min(o.x1, b.x)), nz = Math.max(o.z0, Math.min(o.z1, b.z)), dx = b.x - nx, dz = b.z - nz, d = Math.hypot(dx, dz);
    if (d >= r || d < 1e-6) continue; const k = (r - d) / d; if (Math.abs(dx * k) > Math.abs(px)) px = dx * k; if (Math.abs(dz * k) > Math.abs(pz)) pz = dz * k;
  }
  const l = Math.hypot(px, pz); if (l < 1e-4) return; const k = Math.min(1, 9 * dt / l), h = H(true);
  if (!hitBox(b.x + px * k, b.y, b.z, h)) b.x += px * k; if (!hitBox(b.x, b.y, b.z + pz * k, h)) b.z += pz * k;
}
// Nearest wall along a ray. d must be unit length. skip: a box to ignore.
function ray(o, d, max, skip) {
  let best = null, bt = max, be = 0, bx = 0, bs = 0, bn = null; const L = G.MAP.boxes, ix = 1 / (d.x || 1e-12), iy = 1 / (d.y || 1e-12), iz = 1 / (d.z || 1e-12);
  for (let i = 0; i < L.length; i++) {
    const b = L[i]; if (b === skip || b.noshot) continue;
    const x0 = ((ix > 0 ? b.x0 : b.x1) - o.x) * ix, x1 = ((ix > 0 ? b.x1 : b.x0) - o.x) * ix; if (x1 < 0 || x0 > bt) continue;
    const y0 = ((iy > 0 ? b.y0 : b.y1) - o.y) * iy, y1 = ((iy > 0 ? b.y1 : b.y0) - o.y) * iy; if (y1 < 0 || y0 > bt || y0 > x1 || x0 > y1) continue;
    const z0 = ((iz > 0 ? b.z0 : b.z1) - o.z) * iz, z1 = ((iz > 0 ? b.z1 : b.z0) - o.z) * iz, t0 = Math.max(x0, y0, z0), t1 = Math.min(x1, y1, z1);
    if (b.ramp) { // cut the box by its slope
      const a = Math.max(t0, 0); if (a > t1 || a >= bt) continue; const ga = o.y + d.y * a - topOf(b, o.x + d.x * a, o.z + d.z * a, 0), gb = o.y + d.y * t1 - topOf(b, o.x + d.x * t1, o.z + d.z * t1, 0);
      if (ga > 0) { if (gb >= 0) continue; const t = a + (t1 - a) * ga / (ga - gb); if (t <= 0 || t >= bt) continue; bt = t; best = b; be = t1; const h = b.y1 - b.y0, w = b.ramp[0] === 'x' ? b.x1 - b.x0 : b.z1 - b.z0, l = Math.hypot(h, w), s = (b.ramp[1] === '+' ? -h : h) / l; bn = { x: b.ramp[0] === 'x' ? s : 0, y: w / l, z: b.ramp[0] === 'z' ? s : 0 }; continue; }
    }
    if (t0 > 0 && t0 < bt && t0 <= t1) { bt = t0; best = b; be = t1; bn = null; bx = t0 === x0 ? 0 : t0 === y0 ? 1 : 2; bs = bx === 0 ? (ix > 0 ? -1 : 1) : bx === 1 ? (iy > 0 ? -1 : 1) : (iz > 0 ? -1 : 1); }
  }
  return best && { t: bt, box: best, exit: be, n: bn || { x: bx === 0 ? bs : 0, y: bx === 1 ? bs : 0, z: bx === 2 ? bs : 0 } };
}
const los = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = Math.hypot(dx, dy, dz) || 1; return !ray(a, { x: dx / l, y: dy / l, z: dz / l }, l); };
const cyl = (o, d, e, r, y0, y1) => {
  const ox = o.x - e.x, oz = o.z - e.z, a = d.x * d.x + d.z * d.z, b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - r * r;
  if (a < 1e-9) return null; const q = b * b - a * c; if (q < 0) return null;
  const t = (-b - Math.sqrt(q)) / a, y = o.y + d.y * t - e.y; return t > 0 && y >= y0 && y <= y1 ? t : null;
};
// Rounded end of the body: a ball squashed to height ry
const dome = (o, d, x, y, z, r, ry) => { const k = r / ry, ox = o.x - x, oy = (o.y - y) * k, oz = o.z - z, dy = d.y * k, a = d.x * d.x + dy * dy + d.z * d.z, b = ox * d.x + oy * dy + oz * d.z, q = b * b - a * (ox * ox + oy * oy + oz * oz - r * r); if (q < 0) return null; const t = (-b - Math.sqrt(q)) / a; return t > 0 ? t : null; };
// Ray against one character: {t, part:'head'|'body'} or null. Straight middle, round ends, small ball head: the same shapes that are drawn.
function rayBody(o, d, e) {
  const s = SHAPE(e.crouch), hits = [[dome(o, d, e.x, e.y + s.hy, e.z, s.hr, s.hh), 'head'], [cyl(o, d, e, s.r, s.lo, s.hi), 'body'], [dome(o, d, e.x, e.y + s.hi, e.z, s.r, s.ry), 'body'], [dome(o, d, e.x, e.y + s.lo, e.z, s.r, s.ry), 'body']];
  let r = null; for (const [t, part] of hits) if (t != null && (!r || t < r.t)) r = { t, part }; return r;
}
const deg = Math.PI / 180;
G.dirOf = (yaw, pitch) => ({ x: -Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw) * Math.cos(pitch) });
G.falloff = (w, d) => { const r = w.range; if (!Array.isArray(r)) return 1; if (d <= r[0][0]) return r[0][1]; for (let i = 1; i < r.length; i++) if (d <= r[i][0]) return r[i - 1][1] + (r[i][1] - r[i - 1][1]) * (d - r[i - 1][0]) / (r[i][0] - r[i - 1][0]); return r[r.length - 1][1]; };
// Smoke clouds in the air right now: nobody sees through them, people or bots
G.smokes = [];
const smoky = (a, b) => { for (const s of G.smokes) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, l = dx * dx + dy * dy + dz * dz || 1, k = Math.max(0, Math.min(1, ((s.x - a.x) * dx + (s.y - a.y) * dy + (s.z - a.z) * dz) / l)); if (Math.hypot(a.x + dx * k - s.x, a.y + dy * k - s.y, a.z + dz * k - s.z) < s.r) return true; } return false; };
const sees = (a, b) => !smoky(a, b) && los(a, b);
G.P = { sees, topOf, R, STEP, GRAV, H, EYE, SHAPE, hitBox, floorAt, move, tuck, ray, los, rayBody };
G.W = {
  ak: { name: 'AK', auto: true, gap: 0.125, mag: 15, reserve: 60, reload: 2.4, equip: 0.9, run: 4.6, head: 50, body: 20, legs: 14, range: [[10, 1.4], [18, 1], [32, 0.92]], spread: 0.22 * deg, bloom: 0.17 * deg, maxBloom: 1.5 * deg, moveSpread: 5 * deg, kick: 0.62 * deg, adsZoom: 1.3, reset: 0.38 },
  // a steady beam while the trigger is held: every 0.125 s it burns whoever it touches. mag is the battery, about two seconds. No headshots: a head hit counts as a body hit
  pistol: { name: 'Laser', auto: true, beam: true, gap: 0.125, mag: 15, reserve: 45, reload: 1.7, equip: 0.6, run: 4.95, head: 25, body: 25, legs: 24, range: [[16, 1], [30, 0.6]], spread: 0.05 * deg, bloom: 0, maxBloom: 0, moveSpread: 0.5 * deg, kick: 0, adsZoom: 1.2, reset: 0.45 },
  // bolt action: close to exact from the hip, exact through the scope. pierce = thickest wall in metres a shot passes, at full damage
  sniper: { name: 'Sniper', auto: false, scope: true, bolt: true, gap: 0.85, mag: 5, reserve: 15, reload: 2.8, equip: 0.9, run: 4.7, head: 160, body: 60, legs: 50, pierce: 1.6, spread: 0.35 * deg, bloom: 0, maxBloom: 0, moveSpread: 1.8 * deg, kick: 2 * deg, adsZoom: 3.4, adsRun: 0.65, adsTime: 0.08, reset: 0.5 },
  // double barrel: every pellet flies on its own inside the spread cone, and does next to nothing past a few metres
  shotgun: { name: 'Shotgun', auto: false, pellets: 9, gap: 0.32, mag: 2, reserve: 20, reload: 1, equip: 0.8, run: 4.8, head: 24, body: 20, legs: 15, range: [[3.4, 1], [5.4, 0.66], [9, 0.32], [14, 0.08]], spread: 3.2 * deg, bloom: 0, maxBloom: 0, moveSpread: 0.6 * deg, kick: 2.6 * deg, adsZoom: 1.12, reset: 0.5 },
  // thrown, not held: one at a time, back after cd seconds. Not enough to finish a full-health player alone
  nade: { name: 'Grenade', cd: 10, fuse: 1.6, near: 7, far: 25, charge: 1.1, radius: 5, dmg: 125 },
  // the cloud every grenade leaves behind
  smoke: { radius: 2.7, last: 5 },
  knife: { name: 'Club', melee: true, gap: 0.6, altGap: 1.05, run: 7.4, hop: 9, equip: 0.35, dmg: 75, alt: 110, range: 2.3 },
};
}
