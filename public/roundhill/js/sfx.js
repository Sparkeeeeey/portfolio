// Every sound is our own, computed from scratch: layers of filtered noise, struck-object tones and low thumps,
// with an outdoor echo. Each has several takes. They are prepared once on the menu, then only played back.
window.G = window.G || {};
{
const SR = 44100, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
let seed = 7; const R = () => { seed = seed * 1664525 + 1013904223 | 0; return (seed >>> 0) / 4294967296; }, rr = (a, b) => a + R() * (b - a), white = () => R() * 2 - 1;

/* ---------- building blocks: each adds one layer to a take ---------- */
class Take {
  constructor(len) { this.n = Math.ceil(len * SR); this.d = new Float32Array(this.n); this.p = rr(.96, 1.04); }
  // noise through a sweeping filter. kind: 'lp' | 'bp' | 'hp'; dec = time to fall to a third
  hiss(at, dec, kind, f0, f1, res, amp, att = .0008) {
    let lo = 0, bp = 0; const s = at * SR | 0, L = Math.min(this.n - s, (att + dec * 6) * SR | 0), q = 1 / res;
    for (let i = 0; i < L; i++) {
      const t = i / SR, k = Math.min(1, t / (dec * 2.5)), f = clamp(f0 * Math.pow(f1 / f0, k) * this.p, 20, 9000), g = 2 * Math.sin(Math.PI * f / (SR * 2)); let hp = 0;
      const x = white(); for (let j = 0; j < 2; j++) { lo += g * bp; hp = x - lo - q * bp; bp += g * hp; }
      this.d[s + i] += (kind === 'lp' ? lo : kind === 'bp' ? bp * q : hp) * amp * (t < att ? t / att : Math.exp(-(t - att) / dec));
    } return this;
  }
  // falling low tone: the push you feel
  thump(at, dec, f0, f1, amp, drop = .03, att = .001) {
    let ph = 0; const s = at * SR | 0, L = Math.min(this.n - s, dec * 6 * SR | 0);
    for (let i = 0; i < L; i++) { const t = i / SR; ph += (f1 + (f0 - f1) * Math.exp(-t / drop)) * this.p / SR; this.d[s + i] += Math.sin(ph * TAU) * amp * Math.min(1, t / att) * Math.exp(-t / dec); } return this;
  }
  // struck object: list of [ratio, loudness, decay multiplier]
  hit(at, f, dec, amp, parts) {
    const s = at * SR | 0; for (const [m, a, k] of parts) { const w = f * m * this.p * rr(.985, 1.015) / SR * TAU, L = Math.min(this.n - s, dec * k * 6 * SR | 0), h = rr(0, .4); for (let i = 0; i < L; i++) this.d[s + i] += Math.sin(w * i + h) * a * amp * Math.min(1, i / 20) * Math.exp(-i / SR / (dec * k)); } return this;
  }
  // tuned ring: exact pitch, two voices a hair apart so it shimmers. parts: [harmonic, loudness, decay multiplier]
  sing(at, f, dec, amp, parts) {
    const s = at * SR | 0; for (const [m, a, k] of parts) for (const de of [.9985, 1.0015]) { const w = f * m * de / SR * TAU, L = Math.min(this.n - s, dec * k * 6 * SR | 0); for (let i = 0; i < L; i++) this.d[s + i] += Math.sin(w * i) * a * amp * .5 * Math.min(1, i / 150) * Math.exp(-i / SR / (dec * k)); } return this;
  }
  // a sung-out vowel: buzzing cords shaped by mouth resonances. forms: [frequency, narrowness, loudness, frequency to glide to]
  vowel(at, dur, f0, f1, forms, amp, att, breath, fade = 1.5) {
    const s = at * SR | 0, L = Math.min(this.n - s, dur * SR | 0), st = forms.map(() => [0, 0]); let ph = 0, lp = 0;
    for (let i = 0; i < L; i++) {
      const t = i / SR, u = t / dur, f = (f0 + (f1 - f0) * Math.pow(u, .7)) * this.p * (1 + .012 * Math.sin(TAU * 5.2 * t) * u); ph = (ph + f / SR) % 1;
      const g = ph < .6 ? Math.sin(Math.PI * ph / .6) ** 2 : 0, src = g - lp; lp = g; const x = src * 14 + white() * breath * (.4 + u); let y = 0;
      forms.forEach(([F, q, a, G], k) => { const z = st[k], m = G ? u * u * (3 - 2 * u) : 0, c = 2 * Math.sin(Math.PI * (G ? F + (G - F) * m : F) / (SR * 2)); for (let j = 0; j < 2; j++) { z[0] += c * z[1]; z[1] += c * (x - z[0] - z[1] / q); } y += z[1] / q * a; });
      this.d[s + i] += y * amp * Math.min(1, t / att) * Math.pow(1 - u, fade);
    } return this;
  }
  // one short pressure spike, the front edge of a shot
  crack(at, ms, amp) { const s = at * SR | 0, L = ms / 1000 * SR | 0; for (let i = 0; i < L && s + i < this.n; i++) this.d[s + i] += Math.sin(i / L * TAU) * (1 - i / L) * amp; return this; }
  drive(k) { const m = Math.tanh(k); for (let i = 0; i < this.n; i++) this.d[i] = Math.tanh(this.d[i] * k) / m; return this; }
  // outdoor echo: a few darker repeats off walls and trees, different on each side
  yard(amount, far = 1) {
    const out = [new Float32Array(this.n), new Float32Array(this.n)];
    out.forEach((o, c) => { o.set(this.d); for (const [ms, g, dark] of [[23, .3, .35], [61, .26, .2], [118, .2, .12], [197, .13, .08], [310, .08, .05]]) { const dl = (ms * far * (c ? 1.13 : 1) + rr(-3, 3)) / 1000 * SR | 0; let y = 0; for (let i = dl; i < this.n; i++) { y += (this.d[i - dl] - y) * dark; o[i] += y * g * amount * 2.2; } } });
    this.lr = out; return this;
  }
}
const METAL = [[1, 1, 1], [1.83, .7, .7], [2.76, .5, .5], [4.12, .35, .35]], WOOD = [[1, 1, 1], [2.42, .45, .5], [4.3, .2, .3]], MALLET = [[1, 1, 1], [3.93, .18, .25]], GLASSY = [[1, 1, 1], [2.71, .4, .6], [5.1, .18, .35]];
const clack = (t, at, f, amp) => t.hiss(at, .005, 'bp', f * 1.5, f, 2.2, amp * 1.4).hit(at, f, .011, amp * .5, METAL);

/* ---------- five heavy gun characters. z = size: k pitch, d length, a weight. The same five shape the AK, the sidearm and the sniper ---------- */
// overtones that ring on top of Piledriver, always on the same note
const CHORD = [[1, 1, 1], [1.5, .5, .8], [2, .6, .75], [3, .32, .55], [4, .2, .4], [6, .1, .3]];
const SIZE = { ak: { k: 1, d: 1, a: 1, note: 587.33, ring: .15 }, pistol: { k: 1.4, d: .62, a: .8, note: 880, ring: .11 }, sniper: { k: .76, d: 1.7, a: 1.25, note: 293.66, ring: .5 } };
const GUNS = [
  ['Cannon', 'deep and round, long boom', (t, z) => { t.crack(0, 1.6 / z.k, 2).hiss(0, .016 * z.d, 'hp', 1900, 1300, .8, 1.3).thump(0, .1 * z.d, 330 * z.k, 88 * z.k, 2.6 * z.a, .03 * z.d).thump(0, .06 * z.d, 520 * z.k, 170 * z.k, 1.6, .02).hiss(0, .075 * z.d, 'lp', 1500 * z.k, 260 * z.k, .9, 6).drive(3.2).yard(1.5, 1.2); }],
  ['Sledge', 'hard metal slam, short', (t, z) => { t.crack(0, .9 / z.k, 2.4).hiss(0, .02 * z.d, 'bp', 1900 * z.k, 800 * z.k, .9, 5).thump(0, .055 * z.d, 420 * z.k, 125 * z.k, 2.6 * z.a, .016).hit(0, 233 * z.k, .05 * z.d, 1.1, METAL).hit(.002, 610 * z.k, .028 * z.d, .6, METAL).drive(3.6).hit(.052 * z.d, 415 * z.k, .03, .28, METAL).yard(.6, .8); }],
  ['Thunder', 'sharp crack, rolling rumble', (t, z) => { t.crack(0, .7 / z.k, 3).hiss(0, .012 * z.d, 'hp', 2700, 1700, .8, 2.4).hiss(0, .05 * z.d, 'bp', 1000 * z.k, 300 * z.k, .8, 6).thump(0, .08 * z.d, 290 * z.k, 95 * z.k, 2.2 * z.a, .022).drive(3); for (let i = 0; i < 7; i++) t.hiss((.05 + i * .052 * rr(.8, 1.2)) * z.d, .05 * z.d, 'lp', 760 * z.k, 230 * z.k, .9, .95 * Math.pow(.72, i), .012); t.yard(1.7, 1.45); }],
  ['Breacher', 'wide, rough blast', (t, z) => { t.crack(0, 1.3 / z.k, 2).hiss(0, .055 * z.d, 'bp', 1500 * z.k, 420 * z.k, .7, 7).hiss(0, .09 * z.d, 'lp', 900 * z.k, 210 * z.k, .8, 7).hiss(0, .03 * z.d, 'hp', 1500, 900, .8, 1.5).thump(0, .07 * z.d, 250 * z.k, 100 * z.k, 1.9 * z.a, .02).drive(4.6).yard(1.1); }],
  ['Piledriver', 'punch, second thud, ringing note', (t, z) => { t.crack(0, 1.1 / z.k, 2.2).hiss(0, .028 * z.d, 'bp', 1500 * z.k, 500 * z.k, .9, 5.5).thump(0, .04 * z.d, 440 * z.k, 140 * z.k, 2.6 * z.a, .014); t.thump(.046 * z.d, .085 * z.d, 260 * z.k, 82 * z.k, 2.5 * z.a, .024).hiss(.046 * z.d, .035 * z.d, 'lp', 1100 * z.k, 300 * z.k, .9, 4.5).drive(3.4); const f = z.note; t.sing(.006, f, z.ring, .85, CHORD).sing(.05 * z.d, f * 2, z.ring * .8, .2, CHORD).yard(1.1, 1.1); }],
];
let gun = 0; const shot = kind => (t, g) => GUNS[g][2](t, SIZE[kind]);

/* name: [length, takes, level, hearing range, recipe] */
const S = {
  // guns: same family, three clear voices
  ak: [1.2, 4, 1.15, 45, shot('ak')],
  sniper: [2.6, 3, 1.3, 75, shot('sniper'), t => { clack(t, .33, 1250, .3); t.hiss(.35, .03, 'bp', 1600, 900, 1.6, .16, .015); clack(t, .5, 1700, .34); }],
  // the laser: a humming, sizzling note, one per burn. They overlap into one long buzz while the trigger is held
  pistol: [.36, 3, .8, 40, t => { const w = rr(5, 8); let n = 0; for (let i = 0; i < t.n; i++) { const s = i / SR, env = Math.min(1, s / .02) * Math.max(0, 1 - Math.max(0, s - .1) / .22), saw = f => 2 * ((s * f) % 1) - 1, f = 220 * (1 + .012 * Math.sin(TAU * 31 * s)); n += .5 * (white() - n); t.d[i] += env * (saw(f) * .5 + saw(f * 1.503) * .35 + saw(f * .5) * .5 + Math.sin(TAU * f * 6 * s + w * Math.sin(TAU * 110 * s)) * .35 + n * .22); } t.drive(1.6); }],
  // shotgun: one wide, heavy blast with a long tail; breaks open, two shells drop in, snaps shut
  shotgun: [1.8, 4, 1.35, 55, t => { t.crack(0, 2.2, 2.4).hiss(0, .022, 'hp', 1700, 1000, .8, 1.8).hiss(0, .075, 'bp', 1050, 300, .7, 8).hiss(0, .12, 'lp', 1300, 210, .8, 8).thump(0, .11, 310, 80, 2.8, .03).thump(.03, .1, 190, 72, 1.8, .03).drive(4.2); for (let i = 0; i < 10; i++) t.hiss(.05 + R() * .16, .005, 'bp', rr(1600, 3600), 1300, 1.5, rr(.08, .22)); t.yard(1.5, 1.3); }],
  reloadShotgun: [1.9, 3, .45, 22, t => { clack(t, .08, 820, 1); t.thump(.08, .025, 220, 120, .6, .012).hiss(.12, .06, 'bp', 700, 420, 1.2, .5, .02); for (const a of [.24, .3]) t.hit(a, rr(2300, 2700), .03, .3, METAL); for (const a of [.72, 1.12]) { t.hiss(a - .05, .035, 'bp', 900, 1500, 1.4, .4, .02); t.hit(a, 520, .022, .8, WOOD).thump(a, .016, 240, 150, .5, .01); clack(t, a + .02, 1500, .35); } }],
  reloadShotgunEnd: [.5, 3, .5, 24, t => { clack(t, 0, 760, 1.2); t.thump(0, .035, 210, 95, 1, .014).hit(.004, 1180, .035, .5, METAL).yard(.2); }],
  // club: a breathy "huss" on every swing: soft h, open u, then the hiss
  knife: [.42, 4, .55, 24, t => { t.hiss(0, .03, 'bp', 1500, 1100, .8, 1, .035).hiss(.03, .055, 'bp', 620, 540, 3, 6, .03).hiss(.03, .055, 'bp', 1150, 1050, 3, 3.2, .03).hiss(.12, .045, 'bp', 5000, 5800, 1.6, .75, .04).hiss(.13, .04, 'hp', 5200, 5200, .8, .08, .04); }],
  knifeHit: [.4, 4, .8, 30, t => { t.thump(0, .03, 260, 120, 1, .012).hit(0, 335, .035, 1.4, WOOD).hiss(0, .014, 'bp', 1500, 700, .9, 4).drive(1.8).yard(.25); }],
  // grenade
  throw: [.4, 3, .3, 20, t => { clack(t, 0, 2700, .35); t.hiss(.03, .06, 'bp', 500, 1300, 1.3, 1, .06); }],
  bounce: [.25, 4, .5, 28, t => { t.hit(0, 640, .03, .8, METAL).thump(0, .018, 260, 140, .7, .01).hiss(0, .008, 'bp', 2200, 1200, 1.2, .7); }],
  tick: [.12, 3, .6, 30, t => { t.hit(0, 2100, .009, 1, METAL).hiss(0, .003, 'hp', 3600, 2800, .8, .8).thump(0, .008, 420, 260, .35, .006); }],
  smoke: [2.4, 2, .6, 36, t => { t.thump(0, .05, 240, 100, 1, .02).hiss(0, .05, 'bp', 1300, 700, .9, 2.5, .003).hiss(.03, .55, 'bp', 3400, 1500, .7, 1.5, .05).hiss(.05, .5, 'lp', 1500, 500, .8, 1.6, .08).yard(.4); }],
  boom: [2.2, 3, 1.35, 80, t => { t.crack(0, 2.4, 2).hiss(0, .03, 'hp', 1300, 800, .8, 1.6).hiss(0, .17, 'lp', 1700, 220, .8, 9).thump(0, .2, 210, 62, 2.2, .06).drive(3.6); t.hiss(.06, .42, 'lp', 800, 190, .8, 1.5, .03); for (let i = 0; i < 16; i++) t.hiss(.22 + R() * .8, .006, 'bp', rr(1400, 3800), 1200, 1.6, rr(.05, .2)); t.yard(1.3, 1.5); }],
  // handling
  reload: [1.1, 3, .4, 22, t => { clack(t, .1, 1350, .8); t.hiss(.14, .045, 'bp', 1100, 700, 1.3, .35, .03).hiss(.52, .04, 'bp', 700, 1200, 1.3, .3, .03); clack(t, .72, 950, 1); t.thump(.72, .02, 210, 120, .5, .01); }],
  reloadPistol: [1.1, 3, .4, 22, (...a) => S.reload[4](...a)],
  reloadPistolEnd: [.4, 3, .42, 22, (...a) => S.reloadEnd[4](...a)],
  reloadEnd: [.4, 3, .42, 22, t => { t.hiss(0, .025, 'bp', 1500, 2300, 1.5, .4, .02); clack(t, .05, 1900, .7); clack(t, .125, 1250, 1); t.thump(.125, .018, 230, 130, .5, .01); }],
  empty: [.12, 2, .3, 14, t => { clack(t, 0, 2300, 1); clack(t, .03, 1600, .4); }],
  equip: [.45, 3, .32, 18, t => { t.hiss(0, .05, 'bp', 700, 1500, 1.1, .5, .06); clack(t, .16, 1450, .9); }],
  // moving: earthy and low, but with enough grit to place an enemy by ear
  step: [.22, 7, .5, 32, t => { const h = rr(.8, 1.1); t.thump(0, .016, 210 * h, 105, .8, .012).hiss(.002, .02, 'bp', 950 * h, 420, .9, 3.4, .003); for (let i = 0; i < 4; i++) t.hiss(.006 + R() * .05, .004, 'bp', rr(1500, 3200), 1400, 1.5, rr(.12, .34)); }],
  jump: [.25, 3, .28, 22, t => { t.hiss(0, .04, 'bp', 480, 900, 1.1, 3, .02).thump(0, .02, 190, 120, .3, .01); }],
  land: [.35, 4, .6, 32, t => { t.thump(0, .04, 200, 85, 1.2, .02).hiss(0, .035, 'lp', 1300, 380, .8, 4.5, .002); for (let i = 0; i < 6; i++) t.hiss(.008 + R() * .09, .005, 'bp', rr(1300, 3000), 1200, 1.5, rr(.1, .3)); }],
  dash: [.6, 3, .55, 32, t => { t.hiss(0, .1, 'bp', 1900, 420, .9, 4, .012).hiss(0, .05, 'hp', 3600, 2500, .8, .22, .01).thump(0, .05, 190, 90, .6, .03).yard(.3); }],
  // feedback: short and dry, headshots clearly higher
  hit: [.1, 3, .5, 30, t => { t.hit(0, 1050, .012, .7, WOOD).hiss(0, .004, 'bp', 2600, 1900, 1.4, 1); }],
  headshot: [.45, 3, .62, 30, t => { t.hiss(0, .004, 'hp', 3200, 2600, .8, .8).hit(0, 1480, .075, .7, GLASSY).hit(.002, 2220, .05, .3, GLASSY).thump(0, .025, 240, 120, .5, .01); }],
  // a kill: a cheeky little laugh and a drawn-out "boy"
  kill: [1.35, 3, .85, 30, t => { const EH = [[540, 6, 1.2], [1750, 9, .6], [2500, 10, .3]]; t.thump(0, .05, 230, 95, .5, .025);
    for (const [a, f] of [[.03, 215], [.2, 190]]) t.hiss(a, .016, 'bp', 1500, 1200, .9, .3, .018).vowel(a + .025, .13, f, f * .82, EH, 5, .012, .5, .8);
    t.thump(.4, .014, 210, 110, .7, .01).vowel(.41, .62, 128, 168, [[480, 6, 1.4, 340], [860, 7, 1, 1950], [2400, 9, .3, 2600]], 5, .018, .2, .9).yard(.3); }],
  hurt: [.36, 6, .5, 30, t => { for (let i = 0; i < 15; i++) { const a = Math.pow(R(), 1.6) * .22; t.hiss(a, rr(.0012, .004), 'bp', rr(1400, 4600), 1300, rr(1.2, 2.5), rr(.35, 1) * (1 - a * 2.8)); } t.thump(0, .018, 260, 150, .09, .012); }],
  // you go down: f, then a long falling ah
  fah: [3, 3, .85, 30, t => { t.hiss(0, .04, 'bp', 5200, 4200, .9, .16, .05).hiss(.02, .04, 'hp', 3200, 2600, .8, .04, .05).vowel(.11, 2.5, 182, 84, [[760, 7, 1.3], [1180, 8, 1], [2500, 9, .4], [3400, 9, .16]], 5, .05, .4, 1.2).yard(.55, 1.2); }],
  // under the shot of a special skin: a long, low thud
  deep: [.75, 3, 1, 60, t => { t.thump(0, .2, 118, 36, 2.6, .07).thump(0, .07, 210, 62, 1.6, .03).hiss(0, .12, 'lp', 620, 130, .8, 3.4).drive(2.2).yard(.7, 1.2); }],
  // under every sniper shot: a hard supersonic snap, a chest-heavy slam, then the report rolling away
  heavy: [2.2, 3, 1.3, 85, t => { t.crack(0, .55, 3.6).crack(.004, 1.8, 2.6).hiss(0, .02, 'hp', 3000, 1500, .8, 2.6).hiss(0, .07, 'bp', 1250, 320, .8, 8).thump(0, .13, 300, 74, 3.2, .035).thump(.022, .1, 180, 66, 2, .03).drive(4.4); for (let i = 0; i < 6; i++) t.hiss(.09 + i * .085 * rr(.85, 1.15), .07, 'lp', 700, 200, .9, .5 * Math.pow(.68, i), .015); t.yard(1.3, 1.5); }],
  // working the bolt: up, back, forward, down
  bolt: [.6, 3, .75, 22, t => { clack(t, 0, 1900, .8); t.hiss(.07, .03, 'bp', 900, 1700, 1.4, .55, .02); clack(t, .13, 1050, 1.2); t.hit(.16, rr(3000, 3400), .035, .14, METAL).hiss(.24, .03, 'bp', 1700, 900, 1.4, .55, .02); clack(t, .3, 950, 1.2); clack(t, .4, 1500, 1); t.thump(.4, .02, 230, 120, .7, .01); }],
  // a balloon going: a snap with no tail
  pop: [.3, 4, 1, 46, t => { t.crack(0, .45, 3.2).hiss(0, .011, 'hp', 2600, 1500, .8, 3).hiss(0, .03, 'bp', rr(900, 1250), 420, .8, 5).thump(0, .035, rr(460, 560), 150, 2, .012).drive(2.6).hiss(.012, .05, 'bp', 700, 300, .8, 1.2); }],
  death: [.8, 3, .65, 34, t => { t.thump(0, .07, 260, 90, 1.2, .03).hiss(0, .06, 'lp', 1500, 300, .8, 5, .003).drive(1.6).thump(.2, .035, 190, 100, .6, .015).hiss(.2, .025, 'lp', 1000, 400, .8, 1.8).yard(.4); }],
  respawn: [.9, 1, .32, 20, t => { t.hiss(0, .12, 'bp', 350, 1100, 1, .4, .16).hit(.1, 330, .2, .5, MALLET).hit(.2, 494, .28, .6, MALLET); }],
  // match
  zoneTick: [.12, 1, .4, 30, t => { t.hit(0, 740, .025, 1, MALLET); }],
  zoneMine: [.7, 1, .45, 30, t => { t.hit(0, 440, .12, .7, MALLET).hit(.11, 659, .2, .8, MALLET); }],
  count: [.4, 1, .45, 30, t => { t.hit(0, 523, .07, .9, MALLET).hit(.12, 523, .09, .7, MALLET); }],
  win: [2.2, 1, .6, 30, t => { [[0, 392], [.13, 494], [.26, 587], [.42, 784]].forEach(([a, f]) => t.hit(a, f, .34, .55, MALLET)); [196, 294].forEach(f => t.hit(.42, f, .6, .5, MALLET)); t.yard(.6); }],
  lose: [2, 1, .55, 30, t => { [[0, 392], [.2, 330], [.42, 247]].forEach(([a, f]) => t.hit(a, f, .32, .6, MALLET)); t.hit(.42, 123, .5, .6, MALLET).yard(.6); }],
  ui: [.08, 1, .28, 30, t => { t.hit(0, 900, .012, 1, WOOD); }],
};

// Bring every take to the same strength before its own level is applied, and close it without a click
function finish(t) {
  const ch = t.lr || [t.d]; for (const c of ch) { let a = 0, b = 0; const k = 1 - Math.exp(-TAU * 95 / SR); for (let i = 0; i < c.length; i++) { a += (c[i] - a) * k; b += (a - b) * k; c[i] -= b * .75; } } // trim bass most speakers cannot play
  let pk = 1e-6, best = 1e-9; const W = SR * .05 | 0;
  for (const c of ch) { let e = 0; for (let i = 0; i < c.length; i++) { const v = c[i]; pk = Math.max(pk, Math.abs(v)); e += v * v; if (i >= W) e -= c[i - W] * c[i - W]; if (e > best) best = e; } }
  const g = Math.min(.95 / pk, .3 / Math.sqrt(best / W)), F = Math.min(t.n, SR * .03 | 0);
  for (const c of ch) for (let i = 0; i < c.length; i++) c[i] *= g * (i > c.length - F ? (c.length - i) / F : 1); return ch;
}
const bank = {}, last = {}, keyOf = (name, g) => SIZE[name] ? name + (g === undefined ? gun : g) : name;
function render(name, g = gun) {
  const key = keyOf(name, g); if (bank[key]) return bank[key]; const [len, takes, , , make, after] = S[name];
  return bank[key] = Array.from({ length: takes }, () => { const t = new Take(len); make(t, g); if (after) { const b = new Take(len); after(b); (t.lr || [t.d]).forEach(c => { for (let i = 0; i < c.length; i++) c[i] += b.d[i]; }); } return finish(t); });
}

/* ---------- recorded sounds: a file listed here plays in place of the computed one. Several files = one picked at random ---------- */
const FILES = { sniper: ['sniper.wav'], kill: ['kill.wav'], fah: ['fah.wav'], knife: ['huss-1.wav', 'huss-2.wav'], reloadPistol: ['reload-pistol.wav'], reloadPistolEnd: ['reload-pistol-end.wav'] }, raw = {}, rec = {};
const VER = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src.split('?')[1] || '' : '';
function decode(name) { if (ctx && raw[name] && !rec[name]) { rec[name] = []; raw[name].forEach(b => ctx.decodeAudioData(b.slice(0)).then(d => rec[name].push(d), () => {})); } }
if (typeof fetch !== 'undefined' && typeof document !== 'undefined') for (const k in FILES) Promise.all(FILES[k].map(f => fetch('sounds/' + f + '?' + VER).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }))).then(l => { raw[k] = l; decode(k); }, () => {}); // missing file: the computed sound stays

/* ---------- playback ---------- */
let ctx = null, master, out, vol = .8, live = 0; const bufs = {}, ear = { x: 0, y: 0, z: 0, yaw: 0 };
function init(custom) {
  if (ctx && !custom) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!custom && !AC) return;
  try { ctx = custom || new AC({ latencyHint: 'interactive' }); } catch { ctx = null; return; }
  live = 0; for (const k in bufs) delete bufs[k]; for (const k in rec) delete rec[k];
  master = ctx.createGain(); master.gain.value = vol; const c = ctx.createDynamicsCompressor(); c.threshold.value = -10; c.knee.value = 8; c.ratio.value = 4; c.attack.value = .003; c.release.value = .14;
  out = ctx.createGain(); out.connect(c); c.connect(master); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08; master.connect(lim); lim.connect(ctx.destination); if (!custom && ctx.state === 'suspended') ctx.resume(); for (const k in FILES) decode(k);
}
// Spamming: each quick shot in a row is a touch higher, up to about two semitones. A short pause resets it.
const run = {}, CLIMB = .011, TOP = 11;
function climb(name, who) { const r = run[name + who] || (run[name + who] = { n: 0, t: -9 }), t = ctx.currentTime; r.n = t - r.t < .55 ? Math.min(TOP, r.n + 1) : 0; r.t = t; return 1 + r.n * CLIMB; }
function take(name) {
  if (rec[name] && rec[name].length) return rec[name][Math.random() * rec[name].length | 0];
  const key = keyOf(name), l = bufs[key] || (bufs[key] = render(name).map(ch => { const b = ctx.createBuffer(ch.length, ch[0].length, SR); ch.forEach((d, i) => b.getChannelData(i).set(d)); return b; }));
  let i = Math.random() * l.length | 0; if (l.length > 1 && i === last[name]) i = (i + 1) % l.length; last[name] = i; return l[i];
}
// Played over everything: straight to the volume knob, past the leveller, while the rest of the game dips for a moment
const LOUD = { kill: 1, sniper: 1.4, heavy: 2.4 }, DIP = { kill: .75, sniper: .3, heavy: .3 };
function play(name, pos, gain = 1, rate = 1) { // rate below 1 plays it slower and deeper
  const s = S[name]; if (!ctx || !s || !(gain > 0)) return; if (name === 'sniper') play('heavy', pos, gain, rate); const range = s[3]; let g = gain * s[2], pan = 0, cut = 0;
  if (pos) {
    const dx = pos.x - ear.x, dy = (pos.y || 0) - ear.y, dz = pos.z - ear.z, d = Math.hypot(dx, dy, dz); if (d > range) return;
    g *= Math.pow(1 - d / range, 1.6); pan = (dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / (d || 1) * .85 * Math.min(1, d / 2); cut = Math.min(19000, 20000 / (1 + d * d * .01));
  }
  if (g < .004 || live > 32) return;
  try {
    const n = ctx.createBufferSource(), v = ctx.createGain(); n.buffer = take(name); n.playbackRate.value = SIZE[name] ? climb(name, pos ? pos.id || 'x' : '') : S[name][1] > 1 ? .975 + Math.random() * .05 : 1; n.playbackRate.value *= rate; v.gain.value = g; n.connect(v); let end = v;
    if (cut) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .5; f.frequency.value = cut; end.connect(f); end = f; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; end.connect(p); end = p; } }
    if (LOUD[name] && !pos) { v.gain.value = LOUD[name] * gain; end.connect(master); const q = out.gain, t = ctx.currentTime; q.cancelScheduledValues(t); q.setTargetAtTime(.35, t, .01); q.setTargetAtTime(1, t + DIP[name], .12); } else end.connect(out); live++; n.onended = () => { live = Math.max(0, live - 1); end.disconnect(); }; n.start();
  } catch { /* audio must never stop the game */ }
}
// Prepare one sound at a time while the menu is up
const queue = Object.keys(S); if (typeof document !== 'undefined') (function next() { const n = queue.shift(); if (!n) return; render(n); setTimeout(next, 15); })();

G.Sfx = {
  // which of the five gun characters this player hears
  guns: GUNS.map(([name, about]) => ({ name, about })), get gun() { return gun; }, set gun(g) { gun = clamp(g | 0, 0, GUNS.length - 1); }, warm() { ['ak', 'pistol', 'sniper', 'shotgun'].forEach(n => ctx ? take(n) : render(n)); },
  files: FILES, loaded: () => Object.keys(rec).filter(k => rec[k].length),
  init, play, render, names: Object.keys(S), specs: S,
  volume(v) { vol = clamp(+v || 0, 0, 1); if (ctx) master.gain.setTargetAtTime(vol, ctx.currentTime, .02); },
  listener(x, y, z, yaw) { ear.x = x; ear.y = y; ear.z = z; ear.yaw = yaw; },
};
}
