// Characters, first-person weapons and effects. All geometry is built here and merged per moving part.
window.G = window.G || {};
{
const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const span = (t, a, b) => ease((t - a) / (b - a));
// The renderer writes sRGB, so every colour is converted to linear once, here.
const lin = c => c && c.glow ? new T.Color(c.hex).convertSRGBToLinear().multiplyScalar(c.glow) : new T.Color(c).convertSRGBToLinear();
const C = { club: 0x7b4a24, grip: 0x3f2614, steel: 0x3d4146, dark: 0x25282b, edge: 0x6d7276, wood: 0x7a4c2a, woodD: 0x5a361d, poly: 0x1d1f21, slide: 0x3a3d41, frame: 0x26292c, pale: 0xcfd0c8, black: 0x101113, blade: 0xa9aeb2, spine: 0x7e8488 };

// Vertex-coloured material with a soft fill fixed to the view, so nothing goes murky when it faces away from the sun.
const mat = (fill, extra) => {
  const m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, extra));
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb * ${fill.toFixed(2)};`); };
  m.customProgramCacheKey = () => 'fill' + fill; return m;
};
const bodyMat = mat(0.12), gunMat = mat(0.2);
const viewMat = mat(0.35, { transparent: true });   // transparent only so it sorts after the world, see makeViewmodel

// ---- geometry builder: collects coloured pieces into one BufferGeometry ----
class Build {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(geo, color, m) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m);
    const c = lin(color), P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (let i = 0; i < P.length; i += 3) this.c.push(c.r, c.g, c.b);
    g.dispose(); geo.dispose(); return this;
  }
  at(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    return this.add(geo, color, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), V(sx, sy, sz)));
  }
  box(w, h, d, color, x, y, z, rx, ry, rz) { return this.at(new T.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz); }
  ball(r, color, x, y, z, sx, sy, sz, seg = 14) { return this.at(new T.SphereGeometry(r, seg, Math.round(seg * 0.7)), color, x, y, z, 0, 0, 0, sx, sy, sz); }
  // rod between two points
  rod(a, b, r0, r1, color, caps = false, seg = 10) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), l = d.length(), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize());
    this.add(new T.CylinderGeometry(r1, r0, l, seg), color, new T.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, V(1, 1, 1)));
    if (caps) { this.ball(r0, color, ...a); this.ball(r1, color, ...b); }
    return this;
  }
  // side profile given as [z,y] points, extruded along x with a bevel
  side(pts, w, color, bev = 0.003, x = 0) {
    const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.0005, w - bev * 2), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 1 });
    g.rotateY(-PI / 2); g.translate(x + w / 2 - bev, 0, 0); return this.add(g, color);
  }
  tube(pts, r, color, seg = 12) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, 8), color); }
  join(b, m) {
    const v = V(0, 0, 0), nm = new T.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < b.p.length; i += 3) {
      v.set(b.p[i], b.p[i + 1], b.p[i + 2]).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.set(b.n[i], b.n[i + 1], b.n[i + 2]).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
    }
    for (const c of b.c) this.c.push(c); return this;
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere(); return g;
  }
}
const cache = {}, memo = (k, f) => cache[k] || (cache[k] = f());

// ---- weapons: barrel along -Z, origin at the top of the pistol grip ----
const TIP = { shotgun: [0, 0.052, -0.6], sniper: [0, 0.047, -0.86], ak: [0, 0.047, -0.69], pistol: [0, 0.052, -0.17], knife: [0, 0, -0.42] };
const SIGHT = { shotgun: 0.098, sniper: 0.125, ak: 0.122, pistol: 0.088 };
// ---- retro space-adventure guns, clunky and much repaired: black hull, warning red ----
const lamp = (hex, glow) => ({ hex, glow });
const LOOK = { body: 0x24272c, panel: 0x3a3f47, stripe: 0xc8281e, metal: 0x6a7078, dark: 0x121316, trim: 0x9aa0a6, grip: 0x1a1a1c, lamp: lamp(0xff3a24, 1.6) };
// helpers, all along the barrel: tube from z a to b, evenly spaced fins, paint chips
const tubeZ = (m, x, y, a, b, r0, r1, col, seg = 12) => m.rod([x, y, a], [x, y, b], r0, r1, col, false, seg);
const fins = (m, x, y, z, n, step, r, w, col) => { for (let i = 0; i < n; i++) tubeZ(m, x, y, z - i * step, z - i * step - w, r, r, col); };
const chips = (m, x, y0, y1, z0, z1, n, col, k) => { for (let i = 0; i < n; i++) { const q = t => { const v = Math.sin((i * 7 + k) * t) * 43758.5; return v - Math.floor(v); }; for (const s of [-1, 1]) m.box(0.001, 0.002 + q(3.1) * 0.005, 0.004 + q(5.3) * 0.016, col, s * x, lerp(y0, y1, (q(1.7) + (s > 0 ? .37 : 0)) % 1), lerp(z0, z1, (q(9.2) + (s > 0 ? .51 : 0)) % 1)); } };
const retro = {
  ak(c) { // repeater: ribbed cooling jacket, tube on the side, slab power cell
    const m = new Build(), mag = new Build(), bolt = new Build(), s = SIGHT.ak;
    m.box(0.046, 0.066, 0.36, c.body, 0, 0.04, -0.1); m.box(0.051, 0.04, 0.2, c.panel, 0, 0.044, -0.09); m.box(0.052, 0.009, 0.2, c.stripe, 0, 0.05, -0.09); chips(m, 0.0262, 0.028, 0.062, -0.18, 0, 9, c.metal, 3);
    m.box(0.036, 0.014, 0.3, c.dark, 0, 0.08, -0.1); for (let i = 0; i < 5; i++) m.box(0.04, 0.006, 0.014, c.metal, 0, 0.087, 0.0 - i * 0.05);
    tubeZ(m, 0, 0.047, -0.27, -0.3, 0.036, 0.03, c.trim); tubeZ(m, 0, 0.047, -0.3, -0.6, 0.018, 0.018, c.dark); fins(m, 0, 0.047, -0.315, 9, 0.027, 0.03, 0.013, c.metal); tubeZ(m, 0, 0.047, -0.58, -0.635, 0.021, 0.021, c.body); tubeZ(m, 0, 0.047, -0.635, -0.685, 0.021, 0.031, c.trim); tubeZ(m, 0, 0.047, -0.684, -0.687, 0.019, 0.019, c.lamp);
    tubeZ(m, -0.036, 0.05, -0.02, -0.17, 0.0085, 0.0085, c.lamp, 8); for (const z of [-0.01, -0.09, -0.17]) tubeZ(m, -0.036, 0.05, z, z - 0.014, 0.0125, 0.0125, c.trim, 8);
    m.tube([[-0.036, 0.05, -0.185], [-0.05, 0.03, -0.23], [-0.03, 0.02, -0.29], [-0.012, 0.03, -0.33]], 0.0045, c.stripe, 12);
    tubeZ(m, 0, 0.05, 0.08, 0.3, 0.011, 0.011, c.metal, 8); tubeZ(m, 0, 0.012, 0.08, 0.3, 0.009, 0.009, c.metal, 8); m.box(0.036, 0.1, 0.03, c.dark, 0, 0.02, 0.31); m.box(0.032, 0.05, 0.07, c.panel, 0, 0.034, 0.2);
    m.box(0.034, 0.1, 0.045, c.grip, 0, -0.04, 0.04, -0.25); for (let i = 0; i < 4; i++) m.box(0.037, 0.005, 0.047, c.dark, 0, -0.018 - i * 0.017, 0.035 + i * 0.0045, -0.25);
    m.box(0.008, s - 0.075, 0.012, c.metal, 0, (s + 0.075) / 2, -0.61); m.box(0.012, 0.012, 0.006, c.dark, 0.022, 0.052, 0.082); tubeZ(m, 0.028, 0.044, -0.02, -0.024, 0.013, 0.013, c.dark, 10);
    mag.box(0.034, 0.15, 0.066, c.dark, 0, -0.062, -0.155, 0.2); mag.box(0.037, 0.022, 0.07, c.trim, 0, -0.128, -0.169, 0.2); mag.box(0.038, 0.06, 0.018, c.lamp, 0, -0.058, -0.154, 0.2); mag.box(0.037, 0.012, 0.07, c.stripe, 0, -0.01, -0.144, 0.2);
    bolt.box(0.03, 0.012, 0.018, c.trim, 0.035, 0.064, -0.06); bolt.ball(0.009, c.stripe, 0.052, 0.064, -0.06, 1, 1, 1, 8); return { main: m, mag, bolt };
  },
  sniper(c) { // long rail with glowing coils and a big old spyglass
    const m = new Build(), mag = new Build(), bolt = new Build(), s = SIGHT.sniper;
    m.box(0.046, 0.058, 0.4, c.body, 0, 0.033, -0.11); m.box(0.051, 0.03, 0.24, c.panel, 0, 0.036, -0.1); m.box(0.052, 0.007, 0.24, c.stripe, 0, 0.024, -0.1); chips(m, 0.0262, 0.022, 0.05, -0.2, 0.01, 8, c.metal, 5);
    tubeZ(m, 0, 0.047, -0.3, -0.34, 0.034, 0.024, c.trim); tubeZ(m, 0, 0.047, -0.34, -0.8, 0.011, 0.011, c.metal); for (const z of [-0.4, -0.52, -0.64]) { tubeZ(m, 0, 0.047, z, z - 0.012, 0.024, 0.024, c.dark); tubeZ(m, 0, 0.047, z - 0.012, z - 0.034, 0.02, 0.02, c.lamp); tubeZ(m, 0, 0.047, z - 0.034, z - 0.046, 0.024, 0.024, c.dark); }
    for (const x of [-0.018, 0.018]) tubeZ(m, x, 0.03, -0.3, -0.7, 0.004, 0.004, c.trim, 6); tubeZ(m, 0, 0.047, -0.79, -0.86, 0.017, 0.024, c.body); fins(m, 0, 0.047, -0.8, 3, 0.02, 0.026, 0.007, c.trim);
    tubeZ(m, 0, s, 0.03, -0.17, 0.021, 0.021, c.dark); tubeZ(m, 0, s, -0.17, -0.23, 0.021, 0.032, c.body); tubeZ(m, 0, s, -0.229, -0.232, 0.027, 0.027, c.lamp); tubeZ(m, 0, s, 0.05, 0.02, 0.027, 0.024, c.trim); fins(m, 0, s, -0.04, 2, 0.08, 0.026, 0.016, c.trim); m.box(0.014, 0.03, 0.016, c.metal, 0, 0.082, -0.05); m.box(0.014, 0.03, 0.016, c.metal, 0, 0.082, -0.13); tubeZ(m, 0.03, s, -0.075, -0.1, 0.008, 0.008, c.stripe, 8);
    m.box(0.04, 0.05, 0.2, c.panel, 0, 0.022, 0.18, 0.1); m.box(0.043, 0.014, 0.2, c.stripe, 0, 0.0, 0.18, 0.1); m.box(0.04, 0.105, 0.03, c.dark, 0, 0.0, 0.31); tubeZ(m, 0, 0.06, 0.1, 0.27, 0.012, 0.012, c.grip, 10);
    m.box(0.034, 0.1, 0.045, c.grip, 0, -0.04, 0.04, -0.25); for (let i = 0; i < 4; i++) m.box(0.037, 0.005, 0.047, c.dark, 0, -0.018 - i * 0.017, 0.035 + i * 0.0045, -0.25);
    mag.rod([-0.026, -0.022, -0.13], [0.026, -0.022, -0.13], 0.038, 0.038, c.dark, false, 14); mag.rod([-0.029, -0.022, -0.13], [0.029, -0.022, -0.13], 0.022, 0.022, c.lamp, false, 12); mag.rod([-0.031, -0.022, -0.13], [0.031, -0.022, -0.13], 0.008, 0.008, c.trim, false, 8);
    tubeZ(bolt, 0, 0.047, 0.085, -0.06, 0.0125, 0.0125, c.metal, 10); tubeZ(bolt, 0, 0.047, 0.1, 0.085, 0.016, 0.016, c.dark, 10); bolt.rod([0.008, 0.047, -0.01], [0.064, 0.034, 0.004], 0.0065, 0.0055, c.trim, false, 8); bolt.ball(0.0145, c.stripe, 0.068, 0.033, 0.005, 1, 1, 1, 10);
    const shell = new Build(); tubeZ(shell, 0, 0.04, -0.04, -0.085, 0.0085, 0.0085, c.trim, 8); tubeZ(shell, 0, 0.04, -0.085, -0.1, 0.0085, 0.005, c.trim, 8); return { main: m, mag, bolt, shell };
  },
  shotgun(c) { // two fat pipes with flared mouths, bolted together
    const m = new Build(), mag = new Build(), mag2 = new Build(), bolt = new Build(), brl = new Build(), s = SIGHT.shotgun;
    m.box(0.056, 0.07, 0.15, c.body, 0, 0.035, -0.03); m.box(0.061, 0.038, 0.1, c.panel, 0, 0.038, -0.025); m.box(0.062, 0.008, 0.1, c.stripe, 0, 0.038, -0.025); chips(m, 0.0312, 0.022, 0.056, -0.07, 0.02, 6, c.metal, 8); for (const z of [-0.085, 0.035]) for (const y of [0.012, 0.058]) for (const x of [-0.029, 0.029]) m.ball(0.0045, c.trim, x, y, z, 1, 1, 1, 6);
    for (const x of [-0.019, 0.019]) { tubeZ(brl, x, 0.052, -0.11, -0.55, 0.0165, 0.0165, c.dark); fins(brl, x, 0.052, -0.36, 5, 0.03, 0.0205, 0.013, c.metal); tubeZ(brl, x, 0.052, -0.54, -0.6, 0.0175, 0.026, c.trim); tubeZ(brl, x, 0.052, -0.599, -0.602, 0.017, 0.017, 0x0c0c0d); }
    brl.box(0.05, 0.032, 0.19, c.panel, 0, 0.02, -0.235); for (let i = 0; i < 5; i++) brl.box(0.053, 0.034, 0.008, c.dark, 0, 0.02, -0.17 - i * 0.033); tubeZ(brl, 0, 0.026, -0.33, -0.5, 0.008, 0.008, c.lamp, 8); brl.box(0.07, 0.012, 0.016, c.stripe, 0, 0.052, -0.52);
    brl.box(0.008, s - 0.07, 0.01, c.trim, 0, (s + 0.07) / 2, -0.56);
    m.box(0.038, 0.06, 0.2, c.grip, 0, 0.008, 0.15, 0.16); m.box(0.042, 0.018, 0.2, c.stripe, 0, 0.012, 0.15, 0.16); m.box(0.044, 0.1, 0.03, c.dark, 0, -0.012, 0.265, 0.16); m.box(0.032, 0.09, 0.042, c.grip, 0, -0.035, 0.05, -0.3);
    for (const [b, x] of [[mag, -0.019], [mag2, 0.019]]) { tubeZ(b, x, 0.052, -0.11, -0.16, 0.012, 0.012, c.lamp, 10); tubeZ(b, x, 0.052, -0.098, -0.112, 0.014, 0.014, c.trim, 10); }
    bolt.box(0.016, 0.014, 0.045, c.stripe, 0, 0.077, 0.02); return { main: m, mag, mag2, bolt, brl };
  },
  pistol(c) { // stubby sidearm: exposed coil, gauge on the side
    const m = new Build(), mag = new Build(), bolt = new Build(), s = SIGHT.pistol;
    m.box(0.034, 0.115, 0.048, c.grip, 0, -0.032, 0.028, -0.2); for (let i = 0; i < 5; i++) m.box(0.037, 0.005, 0.05, c.dark, 0, -0.012 - i * 0.015, 0.024 + i * 0.003, -0.2); m.box(0.03, 0.022, 0.1, c.body, 0, 0.014, -0.05); tubeZ(m, 0, 0.013, -0.09, -0.15, 0.009, 0.009, c.trim, 8); m.box(0.006, 0.026, 0.006, c.metal, 0, -0.008, -0.03, 0.3);
    mag.box(0.036, 0.016, 0.052, c.trim, 0, -0.093, 0.041, -0.2); mag.box(0.038, 0.007, 0.03, c.lamp, 0, -0.093, 0.041, -0.2);
    bolt.box(0.04, 0.046, 0.1, c.body, 0, 0.047, 0.0); bolt.box(0.044, 0.026, 0.07, c.panel, 0, 0.05, 0.004); bolt.box(0.045, 0.006, 0.07, c.stripe, 0, 0.041, 0.004); chips(bolt, 0.0226, 0.042, 0.06, -0.025, 0.035, 4, c.metal, 11); tubeZ(bolt, 0, 0.05, -0.05, -0.15, 0.013, 0.013, c.lamp); fins(bolt, 0, 0.05, -0.05, 5, 0.02, 0.0225, 0.009, c.metal); tubeZ(bolt, 0, 0.05, -0.145, -0.17, 0.018, 0.025, c.trim); tubeZ(bolt, 0, 0.05, -0.1695, -0.171, 0.016, 0.016, c.lamp);
    bolt.rod([-0.02, 0.05, 0.02], [-0.027, 0.05, 0.02], 0.012, 0.012, c.trim, false, 12); bolt.rod([-0.026, 0.05, 0.02], [-0.0285, 0.05, 0.02], 0.009, 0.009, c.lamp, false, 12); bolt.box(0.006, s - 0.066, 0.01, c.trim, 0, (s + 0.066) / 2, -0.135); return { main: m, mag, bolt };
  },
  knife(c) { // the club, wrapped and wired: brown stick with metal bands and small lamps
    const m = new Build(); m.rod([0, 0, 0.09], [0, 0, -0.4], 0.017, 0.027, c.club || C.club, true, 12); m.rod([0, 0, 0.08], [0, 0, -0.035], 0.0205, 0.0215, c.grip, false, 12); for (let i = 0; i < 5; i++) tubeZ(m, 0, 0, 0.07 - i * 0.022, 0.062 - i * 0.022, 0.0225, 0.0225, c.dark);
    tubeZ(m, 0, 0, 0.1, 0.08, 0.024, 0.024, c.trim); tubeZ(m, 0, 0, -0.04, -0.06, 0.026, 0.026, c.panel); tubeZ(m, 0, 0, -0.06, -0.066, 0.0265, 0.0265, c.stripe);
    for (const z of [-0.2, -0.28, -0.36]) { tubeZ(m, 0, 0, z, z - 0.028, 0.03, 0.03, c.metal); tubeZ(m, 0, 0, z - 0.009, z - 0.019, 0.0315, 0.0315, c.lamp); for (let i = 0; i < 6; i++) { const a = i * PI / 3; m.ball(0.0045, c.trim, Math.cos(a) * 0.031, Math.sin(a) * 0.031, z - 0.004, 1, 1, 1, 6); } }
    m.tube([[0.026, 0, -0.07], [0.034, 0.008, -0.13], [0.03, 0.004, -0.2]], 0.0035, c.stripe, 8); return { main: m };
  },
};
// Special shape: the handle carries on into a guard that sweeps under the hand, round the front and back to the stock, with studs along it and a flared muzzle
const GUARD = { ak: [[[-0.098, 0.066], [-0.122, 0.012], [-0.108, -0.055], [-0.05, -0.098], [0.012, -0.09]], [[-0.098, 0.066], [-0.118, 0.13], [-0.085, 0.215], [-0.025, 0.3]], 0.031], sniper: [[[-0.098, 0.066], [-0.122, 0.012], [-0.108, -0.055], [-0.05, -0.098], [0.012, -0.09]], [[-0.098, 0.066], [-0.118, 0.13], [-0.095, 0.215], [-0.045, 0.3]], 0.034],
  shotgun: [[[-0.086, 0.07], [-0.112, 0.015], [-0.1, -0.05], [-0.05, -0.088], [0.004, -0.08]], [[-0.086, 0.07], [-0.11, 0.13], [-0.095, 0.2], [-0.055, 0.262]], 0], pistol: [[[-0.09, 0.044], [-0.112, -0.005], [-0.092, -0.062], [-0.04, -0.088], [0.012, -0.075]], [[-0.09, 0.044], [-0.086, 0.078], [-0.045, 0.094], [0.018, 0.078]], 0.027], knife: [[[0, 0.098], [-0.058, 0.094], [-0.084, 0.035], [-0.07, -0.035], [-0.012, -0.072]], null, 0] };
function guard(w, m, c) {
  const [front, back, bell] = GUARD[w], r = w === 'knife' || w === 'pistol' ? 0.0062 : 0.0075;
  for (const path of [front, back]) if (path) { for (const x of [-0.011, 0, 0.011]) m.tube(path.map(([y, z]) => [x, y, z]), r, x ? c.trim : c.stripe, 20); path.slice(1, -1).forEach(([y, z]) => { for (const s of [-1, 1]) m.ball(0.0062, c.lamp, s * 0.019, y, z, 1, 1, 1, 8); }); const [y, z] = path[path.length - 1]; m.ball(0.0145, c.trim, 0, y, z, 1.1, 1, 1, 10); }
  if (bell) { const [, y, z] = TIP[w]; m.rod([0, y, z + 0.075], [0, y, z + 0.004], bell * 0.72, bell * 1.35, c.trim, false, 14); m.rod([0, y, z + 0.012], [0, y, z + 0.002], bell * 1.42, bell * 1.42, c.lamp, false, 14); }
}
// Second special shape: a matte black gun with a boxy front and a solid stock, painted with silver slashes and one thin bright line. Paint is a thin slab right through the gun, so it shows on both sides
const slash = (m, w, z, y0, y1, t, lean, col) => m.side([[z, y0], [z + t, y0], [z + t + lean, y1], [z + lean, y1]], w, col, 0);
function onyx(w, p, c) {
  const m = p.main, silver = c.two, teal = c.light;
  if (w === 'ak') {
    m.box(0.056, 0.066, 0.26, c.body, 0, 0.045, -0.43); m.box(0.03, 0.008, 0.26, c.dark, 0, 0.082, -0.43); for (let i = 0; i < 9; i++) m.box(0.032, 0.007, 0.012, c.metal, 0, 0.088, -0.315 - i * 0.0285);
    for (const y of [0.06, 0.03]) for (const z of [-0.53, -0.47]) m.box(0.0572, 0.011, 0.045, c.dark, 0, y, z);
    slash(m, 0.0586, -0.445, 0.0115, 0.0785, 0.05, 0.062, silver); slash(m, 0.0586, -0.383, 0.0115, 0.0785, 0.009, 0.062, teal);
    slash(m, 0.0536, -0.125, 0.007, 0.056, 0.011, 0.056, teal); slash(m, 0.0536, -0.074, 0.05, 0.0585, 0.142, 0.007, teal);
    m.side([[0.09, 0.066], [0.09, 0.024], [0.2, 0.006], [0.3, -0.03], [0.3, 0.068]], 0.034, c.body, 0.002);
    slash(m, 0.0364, 0.17, 0.013, 0.0665, 0.007, 0.05, teal); slash(m, 0.0364, 0.194, 0.009, 0.0675, 0.045, 0.054, silver);
    p.mag.side([[-0.199, -0.118], [-0.199, -0.095], [-0.122, -0.055], [-0.122, -0.078]], 0.0392, silver, 0); p.mag.side([[-0.196, -0.085], [-0.196, -0.079], [-0.119, -0.039], [-0.119, -0.045]], 0.0392, teal, 0);
  } else if (w === 'sniper') {
    m.box(0.052, 0.05, 0.26, c.body, 0, 0.045, -0.44); for (const z of [-0.54, -0.485]) m.box(0.0532, 0.012, 0.042, c.dark, 0, 0.045, z);
    slash(m, 0.0546, -0.455, 0.0195, 0.0705, 0.05, 0.048, silver); slash(m, 0.0546, -0.392, 0.0195, 0.0705, 0.008, 0.048, teal);
    slash(m, 0.0536, -0.18, 0.006, 0.05, 0.01, 0.05, teal); slash(m, 0.0536, -0.135, 0.045, 0.053, 0.19, 0.007, teal);
    slash(m, 0.0446, 0.145, -0.002, 0.045, 0.007, 0.04, teal); slash(m, 0.0446, 0.168, -0.006, 0.042, 0.042, 0.042, silver);
  } else if (w === 'shotgun') {
    slash(p.brl, 0.0546, -0.275, 0.004, 0.0365, 0.045, 0.034, silver); slash(p.brl, 0.0546, -0.218, 0.004, 0.0365, 0.008, 0.034, teal);
    slash(m, 0.0636, -0.09, 0.004, 0.05, 0.01, 0.045, teal); slash(m, 0.0636, -0.049, 0.045, 0.0535, 0.088, 0.006, teal);
    slash(m, 0.0436, 0.128, -0.016, 0.036, 0.007, 0.04, teal); slash(m, 0.0436, 0.15, -0.021, 0.03, 0.04, 0.042, silver);
  } else if (w === 'pistol') {
    slash(p.bolt, 0.0462, -0.048, 0.025, 0.0695, 0.026, 0.034, silver); slash(p.bolt, 0.0462, -0.012, 0.025, 0.0695, 0.006, 0.034, teal);
    m.side([[0.009, -0.058], [0.009, -0.042], [0.053, -0.02], [0.053, -0.036]], 0.0384, silver, 0);
  } else {
    m.tube([...Array(13)].map((_, i) => { const a = i * 0.62, z = -0.08 - i * 0.026, r = 0.0205 + (0.09 - z) / 0.49 * 0.01; return [Math.cos(a) * r, Math.sin(a) * r, z]; }), 0.0042, teal, 40);
    for (const z of [-0.1, -0.24, -0.32]) { const r = 0.0185 + (0.09 - z) / 0.49 * 0.0105; tubeZ(m, 0, 0, z, z - 0.026, r * 1.06, r * 1.08, silver); }
  }
}
// A skin is the same gun in other colours (see js/skins.js). code '' is the default look
function partsOf(w, code) {
  const k = code && G.Skins && G.Skins.unpack(code); if (!k) return retro[w](LOOK);
  const [body, panel, stripe, metal, dark, trim, grip, light] = k.c, glows = lamp(light, 0.8 + k.glow / 15 * 1.4), p = retro[w]({ body, panel, stripe, metal, dark, trim, grip, lamp: k.shape === 2 ? metal : glows, club: body });
  if (k.shape === 2) onyx(w, p, { body, metal, dark, two: k.two, light: glows }); if (k.shape === 1) guard(w, p.main, { trim, stripe, metal, lamp: lamp(light, 0.8 + k.glow / 15 * 1.4) });
  if (k.pat) { const two = new T.Color(k.two).convertSRGBToLinear(), z0 = TIP[w][2], z1 = 0.2; for (const q in p) { const { p: P, c: C } = p[q]; for (let i = 0; i < C.length; i += 3) {
    const v = (i / 3 / 36 | 0) * 12.9898, m = k.pat === 1 ? clamp((z1 - P[i + 2]) / (z1 - z0), 0, 1) * 0.85 : (Math.abs(Math.sin(v) * 43758.5) % 1 < 0.38 ? 0.9 : 0); C[i] = lerp(C[i], two.r, m); C[i + 1] = lerp(C[i + 1], two.g, m); C[i + 2] = lerp(C[i + 2], two.b, m); } } }
  return p;
}
const vmGeo = (w, code = '') => memo('vm' + w + code, () => { const p = partsOf(w, code), o = {}; for (const k in p) o[k] = p[k].geo(); return o; });

// ---- character: a cylinder with a small ball for a head, weapon floating at its right side ----
const BY = 0.59, BR = 0.36, BH = 1.02, HY = 1.27, HR = 0.18, PIV = 1.0;   // body and head centres + radii (hit shapes: P.rayBody), weapon pivot
const hold = { shotgun: [0.42, 0.0, -0.36], sniper: [0.42, 0.0, -0.36], ak: [0.42, 0.0, -0.42], pistol: [0.42, 0.02, -0.42], knife: [0.44, 0.0, -0.4] }, GS = 1.12;
const gunGeo = (w, code = '') => memo('gun' + w + code, () => {
  const b = new Build(), p = partsOf(w, code), m = new T.Matrix4().compose(V(...hold[w]), new T.Quaternion().setFromEuler(new T.Euler(w === 'knife' ? 0.45 : 0, 0, 0)), V(GS, GS, GS));
  for (const q in p) b.join(p[q], m); return b.geo();
});
const ballGeo = hex => memo('b' + hex, () => {
  const tint = new T.Color(hex).lerp(new T.Color(0xffffff), 0.45);
  return { body: new Build().add(new T.LatheGeometry([...Array(17)].map((_, k) => { const a = (k - (k > 8 ? 9 : 8)) / 8 * PI / 2 + (k > 8 ? PI / 16 : 0), up = k > 8; return new T.Vector2(Math.max(0, Math.cos(a) * BR), Math.sin(a) * .28 + (up ? 1 : -1) * (BH / 2 - .28)); }), 24), hex).geo(), head: new Build().ball(HR, tint, 0, 0, 0, 1, 1, 1, 20).geo() };
});

function makeCharacter(color) {
  const g = ballGeo(new T.Color(color).getHex()), group = new T.Group(), root = new T.Group();
  const mk = (geo, m, y, par = root) => { const o = new T.Mesh(geo, m); o.position.y = y; o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  group.add(root);
  const body = mk(g.body, bodyMat, BY), head = mk(g.head, bodyMat, HY), arms = new T.Group(); arms.position.y = PIV; root.add(arms);
  const guns = {}; for (const w of ['ak', 'pistol', 'knife', 'sniper', 'shotgun']) { guns[w] = mk(gunGeo(w), gunMat, 0, arms); guns[w].visible = w === 'ak'; }
  let sk = '', cur = 'ak', cr = 0, kick = 0, mel = 0, rel = 0, dash = 0, dead = -1, t = Math.random() * 9, drop = 0, was = true;
  const lean = V(0, 0, 0), tmp = V(0, 0, 0), fly = V(0, 0, 0), blow = { x: 0, z: 0 }; let popped = false;
  // Jelly: springs for how squashed the body is (sq) and how far the head sways (wx, wz), kicked by landing, stopping, turning and getting hit
  const J = { sq: 0, sv: 0, wx: 0, wz: 0, ux: 0, uz: 0, vx: 0, vz: 0 }, FILL = 0.14;
  const jelly = dt => { const n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n; for (let i = 0; i < n; i++) { J.sv += (-190 * J.sq - 7 * J.sv) * h; J.sq = clamp(J.sq + J.sv * h, -0.3, 0.3); J.ux += (-150 * J.wx - 6 * J.ux) * h; J.wx = clamp(J.wx + J.ux * h, -0.16, 0.16); J.uz += (-150 * J.wz - 6 * J.uz) * h; J.wz = clamp(J.wz + J.uz * h, -0.16, 0.16); } };
  function reset() {
    dead = -1; popped = false; for (const k in J) J[k] = 0; body.visible = head.visible = true; cr = kick = mel = rel = dash = drop = 0; was = true; lean.set(0, 0, 0); root.position.set(0, 0, 0); root.rotation.set(0, 0, 0);
    [[body, BY], [head, HY], [arms, PIV]].forEach(([o, y]) => { root.add(o); o.position.set(0, y, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); });
  }
  return {
    group, reset, skin(code) { if (code === sk) return; sk = code; guns[cur].geometry = gunGeo(cur, sk); },
    fire(k = 1) { kick = k; J.uz += 0.5 * k; }, jiggle(k) { J.sv -= 3.2 * k; J.ux += (Math.random() - 0.5) * 4 * k; J.uz += (Math.random() - 0.5) * 4 * k; }, melee() { mel = 1; },
    die(d) {
      if (dead >= 0) return; dead = 0; popped = false;
      const y = group.rotation.y, dx = d ? d.x : 0, dz = d ? d.z : 1, l = Math.hypot(dx, dz) || 1, c = Math.cos(y), s = Math.sin(y), lx = (dx * c - dz * s) / l, lz = (dx * s + dz * c) / l;
      blow.x = lx; blow.z = lz; blow.b = body.scale.clone(); blow.h = head.scale.clone(); blow.y = head.position.y;
    },
    update(dt, s) {
      t += dt; kick = damp(kick, 0, 16, dt); mel = Math.max(0, mel - dt * 3.2);
      if (dead >= 0) {
        // filled with air like a balloon, then pop: scraps fly and only the weapon is left to fall
        dead += dt;
        if (!popped) {
          const q = Math.min(1, dead / FILL), k = 1 + 0.6 * q * q, w = 1 + Math.sin(dead * 90) * 0.04; body.scale.set(blow.b.x * k * w, blow.b.y * (1 + 0.28 * q) / w, blow.b.z * k * w); head.scale.copy(blow.h).multiplyScalar(k); head.position.y = blow.y + 0.22 * q;
          if (dead < FILL) return; popped = true; body.visible = head.visible = false; group.updateWorldMatrix(true, true); group.attach(arms); fly.set(blow.x * 1.2 + (Math.random() - 0.5), 2.6, blow.z * 1.2 + (Math.random() - 0.5));
          if (G.Art.onPop && group.visible) G.Art.onPop({ x: group.position.x, y: group.position.y + (cr > 0.5 ? 0.25 : 0.75), z: group.position.z }, color);
        }
        { const p = arms.position; fly.y -= 16 * dt; p.addScaledVector(fly, dt); if (p.y < 0.06) { p.y = 0.06; fly.y = fly.y < -1 ? fly.y * -0.28 : 0; const k = Math.exp(-2.5 * dt); fly.x *= k; fly.z *= k; } }
        arms.rotation.z = damp(arms.rotation.z, 1.3, 7, dt); return;
      }
      if (!s) return;
      const w = guns[s.weapon] ? s.weapon : 'ak'; if (w !== cur) { guns[cur].visible = false; guns[cur = w].visible = true; guns[w].geometry = gunGeo(w, sk); rel = Math.max(rel, 0.8); }
      const yaw = group.rotation.y, c = Math.cos(yaw), n = Math.sin(yaw), vx = (s.vx || 0) * c - (s.vz || 0) * n, vz = (s.vx || 0) * n + (s.vz || 0) * c, gr = s.ground !== false, pitch = s.pitch || 0;
      cr = damp(cr, s.crouch ? 1 : 0, 20, dt); rel = damp(rel, s.reload ? 1 : 0, 10, dt); dash = damp(dash, s.dash ? 1 : 0, 18, dt); if (gr && !was) { drop = 1; J.sv -= 3.4; } if (!gr && was) J.sv += 2.6; was = gr;
      J.ux -= clamp(vx - J.vx, -4, 4) * 0.34; J.uz -= clamp(vz - J.vz, -4, 4) * 0.34; J.vx = vx; J.vz = vz; if (gr) J.sv += Math.sin(t * 15) * Math.min(7, Math.hypot(vx, vz)) * 2.6 * dt; jelly(dt); drop = damp(drop, 0, 11, dt);
      const k = 1 + dash * 0.8; lean.x = damp(lean.x, clamp(vz * 0.02 * k, -0.2, 0.2), 10, dt); lean.z = damp(lean.z, clamp(-vx * 0.02 * k, -0.2, 0.2), 10, dt); root.rotation.set(lean.x, 0, lean.z);
      const br = Math.sin(t * 1.8) * 0.006 * (1 - cr), wd = lerp(1, 0.62 / BR, cr), q = lerp(1, 0.28 / HR, cr), sag = drop * (1 - cr); // flat: P.SHAPE in phys.js
      body.scale.set(wd * (1 - J.sq * 0.6), lerp(1, 0.3 / BH, cr) * (1 + J.sq), wd * (1 - J.sq * 0.6)); body.position.y = lerp(BY, 0.15, cr) - sag * 0.03 + J.sq * lerp(BH / 2, 0.15, cr); body.rotation.set(J.wz * 0.7, 0, -J.wx * 0.7); head.scale.set(q * (1 + J.sq * 0.5), lerp(1, 0.5, cr) * (1 - J.sq * 0.7), q * (1 + J.sq * 0.5)); head.position.set(J.wx, lerp(HY, 0.3, cr) + br - sag * 0.08 + J.sq * lerp(BH, 0.3, cr) * 0.9, J.wz);
      const mv = mel ? Math.sin(mel * PI) : 0;
      arms.rotation.set(pitch * 0.95 - lean.x + kick * 0.06 - rel * (0.6 + Math.sin(t * 9) * 0.12) - mv * 0.35, mel ? Math.sin(mel * PI) * 0.7 : 0, rel * 0.55 - lean.z); arms.position.set(0.2 * cr, lerp(PIV, 0.3, cr) + br * 1.5 - sag * 0.06, kick * 0.06 - mv * 0.3);
    },
    muzzle(o) { const p = TIP[cur], h = hold[cur]; guns[cur].updateWorldMatrix(true, false); tmp.set(h[0] + p[0] * GS, h[1] + p[1] * GS, h[2] + p[2] * GS).applyMatrix4(guns[cur].matrixWorld); o.x = tmp.x; o.y = tmp.y; o.z = tmp.z; return o; },
    dispose() { if (group.parent) group.parent.remove(group); },   // geometry and material are shared
  };
}

// ---- soft round sprite for flashes, dust and smoke ----
const softTex = () => memo('soft', () => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
});
// Instanced sprites that always face the camera: x scale is the size, z scale carries the opacity.
const spriteMat = extra => {
  const m = new T.MeshBasicMaterial(Object.assign({ map: softTex(), transparent: true, depthWrite: false }, extra));
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying float vA;\n' + s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0); mvPosition.xy += position.xy * length(instanceMatrix[0].xyz); vA = length(instanceMatrix[2].xyz); gl_Position = projectionMatrix * mvPosition;');
    s.fragmentShader = 'varying float vA;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.a *= vA;');
  };
  m.customProgramCacheKey = () => 'sprite'; return m;
};

// ---- first person ----
const HIP = { shotgun: { p: [0.195, -0.2, -0.44], r: [0.02, 0.07, 0.03] }, sniper: { p: [0.2, -0.21, -0.46], r: [0.02, 0.07, 0.03] }, ak: { p: [0.195, -0.205, -0.48], r: [0.02, 0.07, 0.03] }, pistol: { p: [0.135, -0.13, -0.38], r: [0.03, 0.09, 0.02] }, knife: { p: [0.2, -0.17, -0.38], r: [0.75, 0.5, -1.15] } };
const ADS = { shotgun: -0.34, sniper: -0.34, ak: -0.31, pistol: -0.44 };
function makeViewmodel(camera) {
  const group = new T.Group(); camera.add(group);
  const O = {}, starMat = new T.MeshBasicMaterial({ map: softTex(), color: 0xffdfae, transparent: true, fog: false, depthWrite: false, blending: T.AdditiveBlending });
  // The gun is drawn after everything else with a fresh depth buffer, so it never pokes into walls.
  const wipe = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), new T.MeshBasicMaterial({ transparent: true, colorWrite: false, depthWrite: false, depthTest: false }));
  wipe.frustumCulled = false; wipe.renderOrder = 9000; wipe.onBeforeRender = r => { r.state.buffers.depth.setMask(true); r.clearDepth(); }; group.add(wipe);
  for (const w of ['ak', 'pistol', 'knife', 'sniper', 'shotgun']) {
    const o = O[w] = { g: new T.Group() }, geo = vmGeo(w); group.add(o.g); o.g.visible = false;
    for (const k in geo) { const m = o[k] = new T.Mesh(geo[k], viewMat); m.frustumCulled = false; m.renderOrder = 9001; o.g.add(m); }
    o.tip = new T.Object3D(); o.tip.position.set(...TIP[w]); o.g.add(o.tip);
    if (w !== 'knife') { o.star = new T.Mesh(new T.PlaneGeometry(2, 2), starMat); o.star.position.set(TIP[w][0], TIP[w][1], TIP[w][2] - 0.02); o.star.renderOrder = 9002; o.star.frustumCulled = false; o.star.visible = false; o.g.add(o.star); }
  }
  let cur = null, eq = 1, eqT = 0.5, rt = -1, rd = 1, kz = 0, kr = 0, side = 0, flash = 0, slide = 0, sl = -1, alt = false, da = 0, ph = 0, sx = 0, sy = 0, air = 0, dip = 0, wasG = true, run = 0, cyc = 9;
  const HY0 = 0.02, HZ0 = -0.11; // where the shotgun folds
  const tmp = V(0, 0, 0);
  return {
    group,
    skin(code) { for (const w in O) { const geo = vmGeo(w, code); for (const k in geo) O[w][k].geometry = geo[k]; } },
    set(w) { if (!O[w]) return; rt = -1; if (w === cur) return; if (cur) O[cur].g.visible = false; cur = w; O[w].g.visible = true; eq = 0; eqT = Math.max(0.2, (G.W && G.W[w] ? G.W[w].equip : 0.6) * 0.75); sl = -1; cyc = 9; kz = kr = side = flash = slide = 0; if (O[w].star) O[w].star.visible = false; },
    fire(a) {
      if (!cur) return; rt = -1; if (cur === 'knife') { sl = 0; alt = !!a; return; }
      if (cur === 'pistol') { kz = kr = 0.1 + Math.random() * 0.08; cyc = 0; return; } // the laser only trembles
      kz = Math.min(1.4, kz + 1); kr = Math.min(1.4, kr + 1); side = (Math.random() - 0.5) * 2; slide = 1; flash = 0.045; cyc = 0;
      const s = O[cur].star; s.rotation.z = Math.random() * 6; s.scale.setScalar((cur === 'shotgun' ? 0.17 : cur === 'ak' ? 0.1 : 0.075) * (0.8 + Math.random() * 0.45));
    },
    reload(sec) { if (cur && cur !== 'knife') { cyc = 9; rt = 0; rd = sec || 2; } },
    dash() { da = 1; },
    update(dt, s) {
      if (!cur) return; s = s || {};
      const o = O[cur], h = HIP[cur], ads = cur === 'knife' ? 0 : ease(s.ads || 0), steady = 1 - ads * 0.88, ground = s.ground !== false;
      eq = Math.min(1, eq + dt / eqT); kz = damp(kz, 0, 15, dt); kr = damp(kr, 0, 11, dt); slide = Math.max(0, slide - dt * 14); da = Math.max(0, da - dt * 3.4);
      if (ground && !wasG) dip = 1; wasG = ground; dip = damp(dip, 0, 9, dt); air = damp(air, ground ? 0 : 1, 9, dt);
      run = damp(run, ground ? clamp((s.speed || 0) / 5.4, 0, 1.2) : 0, 10, dt); ph += dt * (2 + run * 8.2);
      sx = damp(sx, clamp((s.swayX || 0) * .02, -.35, .35), 26, dt); sy = damp(sy, clamp((s.swayY || 0) * .02, -.35, .35), 26, dt);
      const up = 1 - Math.pow(1 - eq, 3), aim = cur === 'knife' ? h.p : [0, -SIGHT[cur], ADS[cur]], dd = Math.sin(da * PI);
      const bx = Math.sin(ph) * 0.011 * run, by = -Math.abs(Math.cos(ph)) * 0.013 * run + Math.sin(ph * 0.5) * 0.0018 * (1 - run);
      let px = lerp(h.p[0], aim[0], ads), py = lerp(h.p[1], aim[1], ads), pz = lerp(h.p[2], aim[2], ads), rx = h.r[0] * (1 - ads), ry = h.r[1] * (1 - ads), rz = h.r[2] * (1 - ads);
      px += (bx - sx * 0.022) * steady; py += (by + sy * 0.018 + air * 0.022 - dip * 0.03) * steady - dd * 0.05; pz += dd * 0.06;
      rx += (sy * 0.05 + air * 0.05 - dip * 0.07) * steady; ry += sx * 0.07 * steady; rz += (-sx * 0.09 + bx * 2.5) * steady + dd * 0.28;
      // recoil
      const big = cur === 'ak' ? 1 : cur === 'shotgun' ? 1.8 : 1.25; pz += kz * 0.035 * big * lerp(1, 0.6, ads); rx += kr * 0.055 * big * lerp(1, 0.12, ads); ry += side * kr * 0.012 * steady; rz += side * kr * 0.02 * steady;
      // draw
      py -= (1 - up) * 0.3; rx -= (1 - up) * 0.9; rz += (1 - up) * 0.4;
      if (o.star) { o.star.visible = flash > 0; o.bolt.position.z = slide * (cur === 'ak' ? 0.075 : 0.034); } flash -= dt;
      // reload: every gun has its own. q runs from 0 to 1 over the reload time
      const parts0 = () => { for (const k of ['mag', 'mag2', 'brl']) if (o[k]) { o[k].position.set(0, 0, 0); o[k].rotation.set(0, 0, 0); o[k].visible = true; } };
      if (rt >= 0) {
        rt += dt / rd; const q = Math.min(1, rt), inn = span(q, 0, 0.1), k = inn * (1 - span(q, 0.9, 1)), bump = (a, w) => Math.sin(clamp((q - a) / w, 0, 1) * PI);
        parts0();
        if (cur === 'shotgun') { // breaks open, spent shells jump out, two new ones go in, snaps shut
          const open = span(q, 0.03, 0.12) * (1 - span(q, 0.88, 0.97)), th = -open * 0.75, c = Math.cos(th), n = Math.sin(th), fold = m => { m.rotation.x = th; m.position.set(0, HY0 - (HY0 * c - HZ0 * n), HZ0 - (HY0 * n + HZ0 * c)); };
          fold(o.brl); px -= k * 0.1; py += k * 0.07; pz -= k * 0.02; rx += k * 0.34 + bump(0.94, 0.06) * 0.12; rz -= k * 0.3; ry += k * 0.22; py -= bump(0.36, 0.07) * 0.012 + bump(0.57, 0.07) * 0.012;
          [[o.mag, 0.36, -1], [o.mag2, 0.57, 1]].forEach(([m, at, d]) => {
            fold(m); if (q < 0.12) return;
            if (q < 0.3) { const u = (q - 0.12) / 0.18; m.position.x += d * u * 0.1; m.position.y += u * 0.34 - u * u * 0.42; m.position.z += u * 0.26; m.rotation.x += u * 7; return; }
            const u = 1 - span(q, at - 0.13, at); m.visible = u < 0.995; m.position.x += u * 0.12; m.position.y -= u * 0.05; m.position.z += u * 0.2;
          });
        } else {
          const pistol = cur === 'pistol', out = clamp((q - 0.14) / 0.2, 0, 1), up = 1 - span(q, 0.4, 0.6), rack = pistol ? span(q, 0, 0.05) * (1 - span(q, 0.76, 0.8)) : span(q, 0.7, 0.78) * (1 - span(q, 0.82, 0.86));
          px -= k * (pistol ? 0.03 : 0.1); py += k * (pistol ? 0.06 : 0.11); pz -= k * 0.02; rx += k * 0.36; rz -= k * (pistol ? 0.45 : 0.55); ry += k * 0.24;
          py += bump(0.57, 0.1) * 0.022; rx += bump(0.57, 0.1) * 0.07; rz += bump(0.1, 0.1) * 0.1; if (!pistol) { px += bump(0.69, 0.17) * 0.02; pz += bump(0.69, 0.17) * 0.035; rx -= bump(0.69, 0.17) * 0.06; } else pz += bump(0.76, 0.08) * 0.02;
          if (q < 0.4) { o.mag.position.set(-out * 0.03, -out * 0.12 - out * out * 0.5, out * 0.05); o.mag.rotation.set(out * 0.9, 0, out * 0.5); o.mag.visible = out < 1; } // the old one drops away
          else { o.mag.position.set(-up * 0.08, -up * 0.36, up * 0.1); o.mag.rotation.set(up * 0.5, 0, -up * 0.3); }
          o.bolt.position.z = rack * (pistol ? 0.05 : cur === 'sniper' ? 0.1 : 0.085);
        }
        if (rt >= 1) rt = -1;
      }
      if (rt < 0 && o.mag) parts0();
      if (cur === 'sniper') { // works the bolt after every shot: tip the gun, handle up, back, a shell flies, forward, handle down
        const pose = (up, back) => { const a = up * 1.15, c = Math.cos(a), n = Math.sin(a), y = 0.047; o.bolt.rotation.z = a; o.bolt.position.set(n * y, y - c * y, back * 0.1); };
        const go = rt < 0 && cyc < 0.8, sh = o.shell; if (go) cyc += dt; else if (rt < 0) pose(0, 0); else o.bolt.rotation.z = 0;
        sh.visible = go && cyc > 0.31;
        if (go) {
          const k = span(cyc, 0.08, 0.2) * (1 - span(cyc, 0.62, 0.78)), lift = span(cyc, 0.19, 0.27) * (1 - span(cyc, 0.55, 0.62)), back = span(cyc, 0.26, 0.34) * (1 - span(cyc, 0.43, 0.52)), u = Math.max(0, cyc - 0.31);
          pose(lift, back); rz += k * 0.62; ry += k * 0.3; rx += k * 0.12 + back * 0.07; px -= k * 0.075; py += k * 0.05 - lift * 0.008; pz += k * 0.05 + back * 0.03;
          sh.position.set(u * 0.55, 0.03 + u * 1.5 - u * u * 5.2, 0.03 + u * 0.35); sh.rotation.set(u * 4, u * 7, 0);
        }
      }
      // knife swings
      if (sl >= 0) {
        sl += dt / (alt ? 0.62 : 0.36); const q = Math.min(1, sl), w = span(q, 0, 0.2) * (1 - span(q, 0.2, 0.42)), c = span(q, 0.18, 0.5) * (1 - span(q, 0.6, 1));
        if (alt) { pz += w * 0.1 - c * 0.13; px -= c * 0.13 - w * 0.03; py += c * 0.05; rx += w * 0.2 - c * 0.5; ry -= c * 0.25; rz += c * 0.4; }
        else { px += w * 0.06 - c * 0.34; py += w * 0.07 - c * 0.02; pz -= c * 0.1; ry += -w * 0.35 + c * 0.75; rx -= c * 0.45; rz += c * 0.95 - w * 0.2; }
        if (sl >= 1) sl = -1;
      }
      o.g.position.set(px, py, pz); o.g.rotation.set(rx, ry, rz);
    },
    muzzle(p) { (cur ? O[cur].tip : camera).getWorldPosition(tmp); p.x = tmp.x; p.y = tmp.y; p.z = tmp.z; return p; },
  };
}

// ---- effects: five instanced pools, five draw calls at most ----
function makeFx(scene) {
  const d = new T.Object3D(), Z = V(0, 0, 1), a = V(0, 0, 0), r = (k = 1) => (Math.random() - 0.5) * 2 * k, all = [], tints = {}, tone = h => tints[h] || (tints[h] = lin(h));
  const pool = (geo, m, n, f) => { const q = new T.InstancedMesh(geo, m, n); q.frustumCulled = false; q.visible = false; q.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < n; i++) q.setColorAt(i, tone(0xffffff)); q.count = 0; scene.add(q); const p = { q, n, f, live: [] }; all.push(p); return p; };
  const quad = () => new T.PlaneGeometry(2, 2);
  const puff = pool(quad(), spriteMat(), 220, (o, dt) => {
    if (o.t < o.delay) { d.scale.setScalar(0.0001); return; }
    const k = Math.exp(-3.2 * dt), q = (o.t - o.delay) / o.life; o.vx *= k; o.vy = o.vy * k + 0.25 * dt; o.vz *= k; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
    const w = o.size * (0.5 + Math.sqrt(q)); d.scale.set(w, w, Math.max(0.0001, o.a * Math.min(1, q * 8) * (1 - q)));
  });
  const chip = pool(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ emissive: 0x140f0a }), 160, (o, dt) => {
    o.vy -= 13 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; const q = o.t / o.life;
    d.rotation.set(o.rx * o.t * 3, o.ry * o.t * 3, 0); d.scale.set(o.size, o.size * 0.5, o.size * 1.3).multiplyScalar(Math.max(0.001, 1 - q * q));
  });
  const glow = pool(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false, fog: false }), 140, o => {
    const q = o.t / o.life, head = Math.min(o.len, o.seg + o.len * 1.25 * q), tail = Math.max(0, head - o.seg * (1 - q * 0.4)), m = (head + tail) / 2, w = o.w * (1 - q * 0.7);
    o.px = o.x + o.dx * m; o.py = o.y + o.dy * m; o.pz = o.z + o.dz * m; d.quaternion.copy(o.q); d.scale.set(w, w, Math.max(0.01, head - tail));
  });
  const star = pool(quad(), spriteMat({ fog: false, blending: T.AdditiveBlending }), 24, o => d.scale.set(o.size, o.size, Math.max(0.0001, 1 - o.t / o.life)));
  const hole = pool(new T.CircleGeometry(1, 9), new T.MeshBasicMaterial({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 100, o => { d.quaternion.copy(o.q); d.scale.setScalar(o.size * clamp((o.life - o.t) * 2, 0.001, 1)); });
  // balloon rubber: light rags that burst out, slow down in the air and flutter to the ground
  const rag = pool(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ emissive: 0x201010 }), 120, (o, dt) => {
    const k = Math.exp(-3.4 * dt); o.vx *= k; o.vz *= k; o.vy = Math.max(-2.2, o.vy * k - 9 * dt); o.x += (o.vx + Math.sin(o.t * 9 + o.rx) * 0.35) * dt; o.y = Math.max(o.floor + 0.02, o.y + o.vy * dt); o.z += o.vz * dt; const q = o.t / o.life, air = o.y > o.floor + 0.03 ? o.t : 0;
    if (air) o.a = air; d.rotation.set(o.rx * o.a * 1.5, o.ry * o.a * 1.5, o.rx * o.a); d.scale.set(o.size, o.size * 0.1, o.size * o.long).multiplyScalar(Math.max(0.001, 1 - Math.pow(q, 5)));
  });
  const put = (p, o) => { if (p.live.length >= p.n) p.live.shift(); o.t = 0; p.live.push(o); };
  const cloud = (p, vx, vy, vz, size, life, a = 0.4, tint = 0xc9c5be, delay = 0) => put(puff, { x: p.x, y: p.y, z: p.z, vx, vy, vz, size, life, a, tint, delay });
  const spark = (p, vx, vy, vz, size, life, tint) => put(chip, { x: p.x, y: p.y, z: p.z, vx, vy, vz, size, life, tint, rx: r(6), ry: r(6) });
  const boom = (p, size, life) => put(star, { x: p.x, y: p.y, z: p.z, size, life, tint: 0xffdfae });
  const line = (p, q, w, life, tint, seg) => { a.set(q.x - p.x, q.y - p.y, q.z - p.z); const len = a.length(); if (len < 0.05) return; a.divideScalar(len); put(glow, { x: p.x, y: p.y, z: p.z, dx: a.x, dy: a.y, dz: a.z, len, seg: Math.min(len, seg), q: new T.Quaternion().setFromUnitVectors(Z, a), w, life, tint }); };
  let low = false;
  // laser beams: a coloured glow, a white core and a hot spot where it lands
  const add = (geo, o) => { const m = new T.InstancedMesh(geo, new T.MeshBasicMaterial(Object.assign({ transparent: true, depthWrite: false, fog: false }, o)), 12); m.frustumCulled = false; m.visible = false; m.setColorAt(0, new T.Color(1, 1, 1)); scene.add(m); return m; };
  const tube = new T.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(PI / 2), glowM = add(new T.CylinderGeometry(1, 0.35, 1, 12, 1, true).rotateX(PI / 2), { opacity: 0.45, blending: T.AdditiveBlending }), midM = add(tube, { opacity: 0.9 }), coreM = add(tube, { opacity: 1 }), tipM = add(new T.IcosahedronGeometry(1, 1), { opacity: 0.85 }), B4 = new T.Matrix4(), BQ = new T.Quaternion(), BS = V(1, 1, 1), BP = V(0, 0, 0), WH = new T.Color(1, 1, 1);
  return {
    beams(list, t) {
      const n = Math.min(12, list.length); for (const m of [glowM, midM, coreM, tipM]) { m.visible = n > 0; m.count = n; } if (!n) return; const f = 1 + 0.16 * Math.sin(t * 70) + 0.08 * Math.sin(t * 113);
      for (let i = 0; i < n; i++) {
        const [p, q, tint] = list[i]; a.set(q.x - p.x, q.y - p.y, q.z - p.z); const l = Math.max(0.05, a.length()); a.divideScalar(l); BQ.setFromUnitVectors(Z, a); BP.set((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
        for (const [m, w] of [[glowM, 0.042 * f], [midM, 0.022 * f], [coreM, 0.009]]) { m.setMatrixAt(i, B4.compose(BP, BQ, BS.set(w, w, l))); m.setColorAt(i, m === coreM ? WH : tone(tint)); }
        tipM.setMatrixAt(i, B4.compose(BP.set(q.x, q.y, q.z), BQ, BS.setScalar(0.06 * f))); tipM.setColorAt(i, tone(tint));
      }
      for (const m of [glowM, midM, coreM, tipM]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    },
    quality(v) { low = v; }, // Low keeps tracers, muzzle flashes and hit sparks only
    // A bright streak that flies to where the bullet went: coloured outside, white core. heavy = the sniper's lasting line, thin = one shotgun pellet
    tracer(p, q, tint = 0xffc94d, kind = '') {
      const l = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), life = clamp(l / 110, 0.07, 0.24);
      if (kind === 'heavy') { line(p, q, 0.05, 0.55, tint, l); line(p, q, 0.018, 0.4, 0xffffff, l); return; }
      const w = kind === 'thin' ? 0.017 : 0.032; line(p, q, w, life, tint, kind === 'thin' ? 3 : 7); line(p, q, w * 0.4, life, 0xffffff, kind === 'thin' ? 2 : 5);
    },
    impact(p, n) {
      if (low) return;
      n = n || { x: 0, y: 1, z: 0 }; a.set(n.x, n.y, n.z); if (a.lengthSq() < 0.1) a.set(0, 1, 0); a.normalize(); const nx = a.x, ny = a.y, nz = a.z, q = new T.Quaternion().setFromUnitVectors(Z, a);
      put(hole, { x: p.x + nx * 0.006, y: p.y + ny * 0.006, z: p.z + nz * 0.006, q, size: 0.024 + Math.random() * 0.008, life: 9, tint: 0x2e2c2a });
      for (let i = 0; i < 4; i++) spark(p, nx * 1.8 + r(1.2), ny * 1.8 + r(1) + 0.6, nz * 1.8 + r(1.2), 0.01 + Math.random() * 0.012, 0.4, 0x8f8a82);
      for (let i = 0; i < 3; i++) cloud(p, nx * (0.6 + i * 0.6) + r(0.2), ny * (0.6 + i * 0.6) + 0.1, nz * (0.6 + i * 0.6) + r(0.2), 0.1 + i * 0.03, 0.5, 0.35, 0xbdb5a8);
    },
    steam(p, big) {
      const n = low ? (big ? 3 : 0) : big ? 12 : 4, s = big ? 1 : 0.5;
      for (let i = 0; i < n; i++) cloud({ x: p.x + r(0.2), y: p.y + r(0.3), z: p.z + r(0.2) }, r(1.2) * s, r(0.7) * s + 0.2, r(1.2) * s, 0.3 * s + Math.random() * 0.12, 0.55 + Math.random() * 0.4, 0.3);
    },
    flash(p) { boom(p, 0.2, 0.05); },
    pop(p, tint, floor) { const n = low ? 14 : 24; boom(p, 0.75, 0.07); for (let i = 0; i < n; i++) { const u = Math.random() * 6.283, w = r(), h = Math.sqrt(1 - w * w), s = 5 + Math.random() * 6; put(rag, { x: p.x + Math.cos(u) * h * 0.35, y: p.y + w * 0.5, z: p.z + Math.sin(u) * h * 0.35, vx: Math.cos(u) * h * s, vy: w * s + 2.4, vz: Math.sin(u) * h * s, size: 0.07 + Math.random() * 0.1, long: 0.8 + Math.random() * 1.2, life: 1.3 + Math.random() * 0.9, tint, rx: r(7), ry: r(7), a: 0, floor }); } },
    // p is mid-body
    // retro guns fire short fat bolts
    bolt(p, q, tint) { const l = Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z), life = clamp(l / 95, 0.08, 0.3); line(p, q, 0.06, life, tint, 1.7); line(p, q, 0.028, life, 0xffffff, 1.5); },
    dash(p, dir) {
      const x = dir ? dir.x : 0, z = dir ? dir.z : -1;
      for (let i = 0; i < 4; i++) { const s = { x: p.x + r(0.35), y: p.y + r(0.5), z: p.z + r(0.35) }; line(s, { x: s.x + x * 3.5, y: s.y, z: s.z + z * 3.5 }, 0.009, 0.18, 0xe6e8e8, 1.4); }
      if (!low) for (let i = 0; i < 4; i++) cloud({ x: p.x + r(0.2), y: p.y - 0.7, z: p.z + r(0.2) }, -x + r(0.3), 0.15, -z + r(0.3), 0.2, 0.45, 0.22, 0xbdb5a8);
    },
    hit(p, head) {
      const n = head ? 6 : 3; for (let i = 0; i < n; i++) spark(p, r(1.8), 0.4 + Math.random() * 1.4, r(1.8), 0.01 + Math.random() * 0.01, 0.35, 0xdcdad4);
      if (!low) cloud(p, 0, 0.2, 0, head ? 0.2 : 0.13, 0.3, 0.45, 0xdcdad4);
    },
    update(dt) {
      for (const p of all) {
        let k = 0; for (const o of p.live) { o.t += dt; if (o.t < o.life + (o.delay || 0)) p.live[k++] = o; } p.live.length = k;
        p.q.visible = k > 0; p.q.count = k; if (!k) continue;
        for (let i = 0; i < k; i++) { const o = p.live[i]; d.rotation.set(0, 0, 0); p.f(o, dt); if (p === glow) d.position.set(o.px, o.py, o.pz); else d.position.set(o.x, o.y, o.z); d.updateMatrix(); p.q.setMatrixAt(i, d.matrix); p.q.setColorAt(i, tone(o.tint)); }
        p.q.instanceMatrix.needsUpdate = true; p.q.instanceColor.needsUpdate = true;
      }
    },
  };
}
// Side view of a gun, drawn once onto a small canvas for the store
const shots = {};
function picture(renderer, w, W2 = 420, H2 = 130, code = '') {
  const key = w + code; if (shots[key]) return shots[key]; const n = Object.keys(shots); if (n.length > 90) for (const k of n.slice(20, 50)) delete shots[k]; const sc = new T.Scene(), g = new T.Mesh(code ? Object.values(partsOf(w, code)).reduce((b, p) => b.join(p, new T.Matrix4()), new Build()).geo() : gunGeo(w), memo('picmat', () => mat(0.45))); sc.add(g, new T.HemisphereLight(0xffffff, 0x777066, 1)); const sun = new T.DirectionalLight(0xffffff, 1.1); sun.position.set(-3, 4, -1); sc.add(sun);
  g.geometry.computeBoundingBox(); const b = g.geometry.boundingBox, mid = b.getCenter(V(0, 0, 0)), L = Math.max(b.max.z - b.min.z, (b.max.y - b.min.y) * W2 / H2, 0.42) * 1.06, cam = new T.OrthographicCamera(-L / 2, L / 2, L * H2 / W2 / 2, -L * H2 / W2 / 2, 0.1, 10); cam.position.set(mid.x - 3, mid.y + 0.7, mid.z - 0.5); cam.lookAt(mid);
  const rt = new T.WebGLRenderTarget(W2, H2); rt.texture.encoding = T.sRGBEncoding; const old = renderer.getRenderTarget(), col = new T.Color(), al = renderer.getClearAlpha(); renderer.getClearColor(col); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(sc, cam);
  const px = new Uint8Array(W2 * H2 * 4); renderer.readRenderTargetPixels(rt, 0, 0, W2, H2, px); renderer.setRenderTarget(old); renderer.setClearColor(col, al); rt.dispose();
  const c = document.createElement('canvas'); c.width = W2; c.height = H2; const x = c.getContext('2d'), im = x.createImageData(W2, H2); for (let y = 0; y < H2; y++) im.data.set(px.subarray((H2 - 1 - y) * W2 * 4, (H2 - y) * W2 * 4), y * W2 * 4); x.putImageData(im, 0, 0); if (code) g.geometry.dispose(); return shots[key] = c;
}
G.Art = { makeCharacter, makeViewmodel, makeFx, picture };
}
