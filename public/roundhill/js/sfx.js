// Every sound is synthesised on the spot: filtered noise, simple oscillators, a small generated reverb.
window.G = window.G || {};
{
let ctx = null, master, out, verb, noise, vol = 0.8, live = 0;
const ear = { x: 0, y: 0, z: 0, yaw: 0 };
const rnd = (a, b) => a + Math.random() * (b - a);

function init(custom) {
  if (ctx && !custom) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!custom && !AC) return;
  try { ctx = custom || new AC(); } catch (e) { ctx = null; return; }
  live = 0;
  master = ctx.createGain(); master.gain.value = vol;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.12;
  out = ctx.createGain(); out.connect(comp); comp.connect(master); master.connect(ctx.destination);
  const sr = ctx.sampleRate;
  noise = ctx.createBuffer(1, sr * 2, sr);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ir = ctx.createBuffer(2, Math.floor(sr * 0.7), sr);
  for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 3.5); }
  verb = ctx.createConvolver(); verb.buffer = ir;
  const wet = ctx.createGain(); wet.gain.value = 0.5; verb.connect(wet); wet.connect(out);
  if (!custom && ctx.state === 'suspended') ctx.resume();
}

const env = (g, t, dur, peak, att) => {
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + att);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.006), t + Math.max(dur, att + 0.01));
};
// Voice helpers bound to one output node
const voice = (bus, t0, p) => ({
  n(at, dur, type, f0, f1, q, peak, att = 0.001) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = t0 + at;
    s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0 * p, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * p), t + dur);
    env(g, t, dur, peak, att); s.connect(f); f.connect(g); g.connect(bus); s.start(t, rnd(0, 1.5)); s.stop(t + dur + 0.02);
  },
  o(at, dur, type, f0, f1, peak, att = 0.002) {
    const s = ctx.createOscillator(), g = ctx.createGain(), t = t0 + at;
    s.type = type; s.frequency.setValueAtTime(f0 * p, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * p), t + dur);
    env(g, t, dur, peak, att); s.connect(g); g.connect(bus); s.start(t); s.stop(t + dur + 0.02);
  },
  // struck enamel: a few inharmonic partials
  tin(at, dur, f, peak) { [1, 2.32, 3.87, 5.43].forEach((m, i) => this.o(at, dur / (1 + i * 0.6), 'sine', f * m, f * m * 0.985, peak / (1 + i * 0.8), 0.001)); },
  click(at, f, peak) { this.n(at, 0.028, 'bandpass', f, f * 0.7, 3, peak); this.o(at, 0.02, 'square', f * 0.45, f * 0.3, peak * 0.18, 0.001); },
  boing(at, f, peak) { this.o(at, 0.05, 'sine', f, f * 0.55, peak, 0.002); this.o(at + 0.03, 0.12, 'triangle', f * 0.6, f * 1.35, peak * 0.6, 0.01); },
});

// loudness trim, so guns sit on top and bookkeeping sounds stay under them
const LOUD = { sniper: 3.2, boom: 3, throw: 1.6, bounce: 2, ak: 2.6, pistol: 3, knifeHit: 2.6, headshot: 2.4, hit: 3, dash: 2, land: 2.2, step: 2.6, empty: 3, equip: 2, hurt: 2.8, reload: 1.1, kill: 1.3, win: 1.2, lose: 1.3, death: 1.8, count: 2.4, ui: 2, zoneTick: 2 };
// name: [length s, pitch wobble, reverb send, hearing range m, recipe]
// Guns: a sharp crack, a deep thump, a metal ring and a short vent of air.
const S = {
  ak: [0.8, 0.04, 0.5, 40, v => { v.n(0, 0.035, 'highpass', 3000, 1500, 0.6, 1.0); v.n(0, 0.13, 'bandpass', 760, 210, 0.8, 1.7); v.o(0, 0.24, 'sine', 128, 34, 1.5, 0.001); v.o(0, 0.07, 'square', 210, 60, 0.22, 0.001); v.tin(0.018, 0.22, 276, 0.2); v.n(0.05, 0.42, 'bandpass', 3600, 1100, 0.7, 0.26, 0.03); }],
  pistol: [0.6, 0.04, 0.35, 40, v => { v.n(0, 0.03, 'highpass', 4000, 2300, 0.6, 0.9); v.n(0, 0.08, 'bandpass', 1350, 480, 1, 1.4); v.o(0, 0.14, 'sine', 215, 58, 1.1, 0.001); v.tin(0.012, 0.18, 523, 0.17); v.n(0.04, 0.22, 'bandpass', 4800, 2100, 0.8, 0.2, 0.02); }],
  sniper: [1.4, 0.03, 0.7, 60, v => { v.n(0, 0.04, 'highpass', 2600, 1300, 0.6, 1.1); v.n(0, 0.24, 'bandpass', 620, 130, 0.7, 1.8); v.o(0, 0.36, 'sine', 110, 28, 1.6, 0.001); v.n(0.06, 0.8, 'lowpass', 900, 120, 0.4, 0.4, 0.02); v.click(0.34, 1300, 0.4); v.click(0.52, 1700, 0.45); }],
  throw: [0.3, 0.06, 0, 25, v => { v.n(0, 0.2, 'bandpass', 600, 1900, 1.4, 0.4, 0.04); v.click(0, 2100, 0.3); }],
  bounce: [0.2, 0.1, 0.1, 28, v => { v.o(0, 0.07, 'triangle', 320, 140, 0.6); v.click(0, 1500, 0.4); }],
  boom: [1.5, 0.05, 0.6, 60, v => { v.n(0, 0.05, 'highpass', 1800, 900, 0.5, 1.0); v.n(0, 0.5, 'lowpass', 1500, 90, 0.6, 1.7, 0.002); v.o(0, 0.55, 'sine', 95, 26, 1.7, 0.002); v.n(0.08, 1.1, 'lowpass', 420, 70, 0.4, 0.6, 0.05); }],
  knife: [0.25, 0.08, 0, 30, v => { v.n(0, 0.19, 'bandpass', 900, 3400, 2.2, 0.55, 0.05); v.o(0.03, 0.14, 'sine', 2300, 2600, 0.03, 0.03); }],
  knifeHit: [0.35, 0.06, 0.15, 35, v => { v.o(0, 0.11, 'triangle', 210, 95, 1.2); v.n(0, 0.06, 'bandpass', 900, 350, 1.4, 1.2); v.o(0.004, 0.05, 'sine', 640, 420, 0.4); }],
  reload: [1.0, 0.02, 0, 30, v => { v.click(0.12, 1500, 0.5); v.n(0.16, 0.12, 'bandpass', 1300, 700, 1.5, 0.18, 0.03); v.click(0.72, 1000, 0.6); v.o(0.72, 0.06, 'triangle', 230, 110, 0.35); v.click(0.77, 2100, 0.35); }],
  reloadEnd: [0.35, 0.02, 0, 30, v => { v.click(0, 1900, 0.5); v.n(0.02, 0.07, 'bandpass', 1900, 2700, 2, 0.22, 0.02); v.click(0.11, 1300, 0.75); v.tin(0.11, 0.09, 1100, 0.07); }],
  empty: [0.1, 0.03, 0, 20, v => { v.click(0, 2600, 0.45); v.click(0.035, 1700, 0.2); }],
  equip: [0.5, 0.03, 0.1, 25, v => { v.n(0, 0.2, 'bandpass', 900, 3000, 1.1, 0.26, 0.09); v.click(0.17, 1200, 0.55); v.tin(0.175, 0.2, 349, 0.14); }],
  step: [0.2, 0.14, 0.05, 35, v => { v.o(0, 0.05, 'triangle', 130, 60, 0.5); v.n(0, 0.09, 'bandpass', 1300, 500, 0.8, 0.5, 0.004); }],
  jump: [0.2, 0.06, 0, 30, v => { v.n(0, 0.12, 'bandpass', 500, 1100, 1, 0.3, 0.02); }],
  land: [0.3, 0.08, 0.1, 35, v => { v.o(0, 0.13, 'triangle', 150, 48, 0.9); v.n(0, 0.1, 'lowpass', 1100, 300, 0.7, 0.6); v.o(0.06, 0.12, 'sine', 170, 290, 0.2, 0.02); }],
  dash: [0.55, 0.05, 0.25, 35, v => { v.n(0, 0.42, 'bandpass', 2600, 480, 0.9, 1.0, 0.02); v.n(0, 0.25, 'highpass', 5200, 3000, 0.5, 0.25, 0.01); v.o(0, 0.24, 'sawtooth', 130, 430, 0.13, 0.03); v.o(0, 0.16, 'triangle', 150, 60, 0.5); }],
  hit: [0.12, 0.04, 0, 35, v => { v.click(0, 2400, 0.5); v.tin(0, 0.08, 980, 0.22); }],
  headshot: [0.5, 0.02, 0.15, 35, v => { v.click(0, 3600, 0.6); v.tin(0, 0.4, 1720, 0.36); v.tin(0.012, 0.3, 2280, 0.16); }],
  kill: [1.0, 0, 0.35, 35, v => { v.o(0, 0.5, 'sine', 96, 36, 1.2, 0.002); v.tin(0, 0.6, 196, 0.42); v.tin(0.09, 0.5, 392, 0.24); v.n(0.06, 0.7, 'bandpass', 5200, 1300, 0.7, 0.3, 0.05); }],
  hurt: [0.3, 0.08, 0, 35, v => { v.o(0, 0.16, 'triangle', 210, 62, 1.0); v.n(0, 0.08, 'bandpass', 620, 280, 1, 0.9); v.tin(0, 0.16, 310, 0.22); }],
  death: [0.7, 0.05, 0.25, 38, v => { v.o(0, 0.22, 'sine', 150, 42, 1.1, 0.002); v.n(0, 0.3, 'bandpass', 1500, 380, 0.8, 0.6, 0.004); v.o(0.24, 0.1, 'triangle', 120, 60, 0.4); }],
  respawn: [0.8, 0, 0.2, 35, v => { v.n(0, 0.5, 'bandpass', 400, 2600, 1.4, 0.3, 0.25); [392, 494, 659].forEach((f, i) => v.o(0.08 + i * 0.09, 0.34, 'triangle', f, f, 0.22, 0.01)); }],
  zoneTick: [0.12, 0, 0, 35, v => { v.o(0, 0.09, 'sine', 880, 870, 0.28); v.click(0, 1500, 0.12); }],
  zoneMine: [0.6, 0, 0.15, 35, v => { v.tin(0, 0.24, 587, 0.24); v.tin(0.11, 0.45, 880, 0.26); }],
  win: [2, 0, 0.3, 40, v => { [523, 659, 784, 1047].forEach((f, i) => { v.o(i * 0.13, 0.5, 'triangle', f, f, 0.32, 0.008); v.tin(i * 0.13, 0.5, f, 0.1); }); [523, 784, 1319].forEach(f => v.o(0.54, 1.2, 'triangle', f, f, 0.2, 0.02)); v.n(0.54, 1.0, 'highpass', 4000, 6500, 0.5, 0.1, 0.1); }],
  lose: [1.8, 0, 0.3, 40, v => { [440, 392, 330].forEach((f, i) => v.o(i * 0.22, 0.45, 'triangle', f, f * 0.98, 0.32, 0.01)); v.o(0.66, 1.0, 'triangle', 262, 180, 0.34, 0.02); v.n(0.66, 0.9, 'bandpass', 1800, 300, 0.8, 0.2, 0.05); }],
  count: [0.2, 0, 0, 35, v => { v.o(0, 0.14, 'triangle', 620, 610, 0.4); v.tin(0, 0.12, 1240, 0.08); }],
  ui: [0.08, 0.02, 0, 35, v => { v.o(0, 0.05, 'triangle', 1250, 900, 0.22); v.click(0, 2800, 0.1); }],
};

function play(name, pos, gain = 1) {
  const s = S[name]; if (!ctx || !s || !(gain > 0)) return;
  const [len, wob, send, range, make] = s;
  let g = gain, pan = 0, cut = 20000;
  if (pos) {
    const dx = pos.x - ear.x, dy = (pos.y || 0) - ear.y, dz = pos.z - ear.z, d = Math.hypot(dx, dy, dz);
    if (d > range) return;
    g *= Math.pow(1 - d / range, 1.5);
    const side = (dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / (d || 1);
    pan = side * 0.85 * Math.min(1, d / 2); cut = 20000 / (1 + d * d * 0.012);
  }
  if (g < 0.004 || live > 36) return;
  try {
    const bus = ctx.createGain(); bus.gain.value = g * (LOUD[name] || 1.5);
    let end = bus;
    if (pos) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(cut, ctx.sampleRate * 0.45); end.connect(f); end = f;
      if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; end.connect(p); end = p; }
    }
    end.connect(out);
    if (send) { const w = ctx.createGain(); w.gain.value = send; end.connect(w); w.connect(verb); }
    live++;
    make(voice(bus, ctx.currentTime + 0.001, 1 + rnd(-wob, wob)));
    setTimeout(() => { live = Math.max(0, live - 1); end.disconnect(); bus.disconnect(); }, (len + 0.3) * 1000);
  } catch (e) { /* audio must never stop the game */ }
}

G.Sfx = {
  init, play, names: Object.keys(S),
  volume(v) { vol = Math.max(0, Math.min(1, +v || 0)); if (ctx) master.gain.setTargetAtTime(vol, ctx.currentTime, 0.02); },
  listener(x, y, z, yaw) { ear.x = x; ear.y = y; ear.z = z; ear.yaw = yaw; },
};
}
