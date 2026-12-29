// Glade: walled parkland with stone, concrete, hedges and trees. Layout, collision and scenery.
window.G = window.G || {};
{
/* ------------------------------------------------------------------ layout */
const B = [], trees = [];
const box = (x0, z0, x1, z1, y0, y1, mat, o) => { const b = Object.assign({ x0, y0, z0, x1, y1, z1, mat }, o); B.push(b); return b; };
const EX = 21, EZ = 17; // the playing area reaches this far from the middle
box(-EX - 1, -EZ - 1, EX + 1, EZ + 1, -1, 0, 'ground');

// Boundary wall
box(-EX - 1, -EZ - 1, EX + 1, -EZ, 0, 4, 'stone', { tall: 1 }); box(-EX - 1, EZ, EX + 1, EZ + 1, 0, 4, 'stone', { tall: 1 });
box(-EX - 1, -EZ, -EX, EZ, 0, 4, 'stone', { tall: 1 }); box(EX, -EZ, EX + 1, EZ, 0, 4, 'stone', { tall: 1 });

// Two raised gardens; the two houses in the other corners are built further down, once their helpers exist
box(-17, -11, -8.4, -6, 0, 3.4, 'stone', { bed: 1 });
box(8.4, 6.5, 17, 11.5, 0, 3.4, 'stone', { bed: 1 });
const hedge = (x0, z0, x1, z1, h) => box(x0, z0, x1, z1, 0, h, 'hedge', h < 2 ? { pen: true } : 0);

// Pavilion: flat roof on slabs, open front and back
for (const [z0, z1, list] of [[-11.4, -11.05, [[-6, -4.8, 3.2], [-2.8, .4, 3.2], [.4, 2.6, 1], [2.6, 4, 3.2]]], [-5.95, -5.6, [[-6, -4.6, 3.2], [-4.6, -2.2, 1], [-2.2, 1, 3.2], [3, 4, 3.2]]]])
  for (const [a, b, h] of list) box(a, z0, b, z1, 0, h, 'concrete', { plain: 1 });
box(-6, -11.05, -5.65, -5.95, 0, 3.2, 'concrete', { plain: 1 }); box(3.65, -11.05, 4, -5.95, 0, 3.2, 'concrete', { plain: 1 });
box(-6.5, -11.9, 4.5, -5.1, 3.2, 3.55, 'wood', { plain: 1, roof: 1 });
box(-1.8, -9.9, .7, -9.1, 0, 1, 'timber', { pen: true });

// Raised ground. Solid all the way down: nothing to walk under, only ramps up and down.
const rise = (x0, z0, x1, z1, h, top) => box(x0, z0, x1, z1, 0, h, 'stone', { rise: 1, top });
const ramp = (x0, z0, x1, z1, h, dir, top) => box(x0, z0, x1, z1, 0, h, 'stone', { ramp: dir, top });
// North-west pass and south-east pass: the lane climbs over a hump
ramp(-17, -13.9, -14, -11, 1.2, 'x+'); rise(-14, -13.9, -10.9, -11, 1.2); ramp(-10.9, -13.9, -8.4, -11, 1.2, 'x-');
ramp(8.4, 11.5, 10.9, 14.4, 1.2, 'x+'); rise(10.9, 11.5, 13.6, 14.4, 1.2); ramp(13.6, 11.5, 16.4, 14.4, 1.2, 'x-');
// Large ramps along the map's west and east edges, one up to the roof of each corner building, with a landing at the top. The lane runs past outside
for (const q of [1, -1]) {
  const up = (z0, z1, h, d) => { const x0 = Math.min(17 * q, 19.3 * q), x1 = Math.max(17 * q, 19.3 * q); box(x0, Math.min(z0, z1), x1, Math.max(z0, z1), 0, h, 'stone', d ? { ramp: d } : { rise: 1 }); };
  up(-1 * q, -8 * q, 3.8, q > 0 ? 'z-' : 'z+'); up(-8 * q, q > 0 ? -11 : 11.5, 3.8);
  up(16.6 * q, 10 * q, 3.4, q > 0 ? 'z-' : 'z+'); up(10 * q, q > 0 ? 6.5 : -6, 3.4);
}
// Two banks look over the middle, two ramps each
rise(-12.4, 3.4, -9.6, 6.5, 1.1, 'turf'); ramp(-9.6, 3.9, -7.4, 6.5, 1.1, 'x-'); ramp(-12.4, 1.1, -10, 3.4, 1.1, 'z+');
rise(9.6, -6, 12.4, -2.9, 1.1, 'turf'); ramp(7.4, -6, 9.6, -3.9, 1.1, 'x+'); ramp(10, -2.9, 12.4, -.6, 1.1, 'z-');
// South Rise: 1.2 m up, a ramp front and back, low parapets
box(-5, 7, 6, 11, 0, 1.2, 'stone', { rise: 1 });
ramp(-3.2, 4.6, -.6, 7, 1.2, 'z+'); ramp(1.8, 11, 4.4, 13.4, 1.2, 'z-');
for (const c of [[-5, 7, -3.2, 7.3], [-.6, 7, 6, 7.3], [-5, 10.7, 1.8, 11], [4.4, 10.7, 6, 11]]) box(...c, 1.2, 2.05, 'concrete', { plain: 1 });
box(.4, 8.6, 2.2, 9.5, 1.2, 2.2, 'stone', { bed: 1 });

// Cover
const crate = (x, z, s, y = 0) => box(x - s / 2, z - s / 2, x + s / 2, z + s / 2, y, y + s, 'crate', { pen: true });
const rock = (x, z, w, d, h) => box(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, h, 'rock');
crate(-7.6, 1.6, 1.4); crate(-6.4, 1.95, 1); crate(-7.55, 1.55, .85, 1.4);
crate(5.4, -14.9, 1.5); crate(5.3, -16.175, 1.05); crate(5.45, -14.88, 1.25, 1.5);
rock(16.3, -13.4, 1.5, 1.1, 1.1);
box(4.4, 15.5, 6.8, 16.1, 0, 1, 'stone'); rock(-7.2, 16.6, 1.5, 1.1, 1.05);
rock(-15.2, .6, 1.3, 1, 1.1); hedge(14.4, -2, 15.3, .4, 1.1);

// Upper level: decks and rooms 3.4 to 4.3 m up, reached by super jump. One walkway crosses the middle
const slabAt = (x0, z0, x1, z1, y0, y1, mat = 'wood') => box(x0, z0, x1, z1, y0, y1, mat, { plain: 1 }), post = (x, z, y0, y1, r = .18) => slabAt(x - r, z - r, x + r, z + r, y0, y1);
// a sloped wooden walkway between two heights, so there is never a step at either end
const bridge = (x0, z0, x1, z1, lo, hi, dir) => { slabAt(x0, z0, x1, z1, lo - .22, lo); box(x0, z0, x1, z1, lo, hi, 'wood', { ramp: dir, top: 'wood', side: 'wood' }); };
// skybridge from the pavilion roof across the middle to the roof over South Rise, rails to lie flat behind
bridge(-1.1, -5.1, 1.1, 7, 3.55, 4.25, 'z+'); for (const x of [-1.16, 1]) { slabAt(x, -4.4, x + .16, 6.3, 3.4, 4.55); box(x, -4.4, x + .16, 6.3, 4.55, 5.17, 'wood', { ramp: 'z+', top: 'wood', side: 'wood' }); } // one straight slope, no steps
post(-.9, 1.1, 0, 3.33); post(.9, 1.1, 0, 3.33);
// roof over South Rise
slabAt(-5, 7, 6, 11, 4, 4.25); for (const x of [-4.82, 5.82]) { for (const z of [7.18, 10.82]) post(x, z, 2.05, 4); post(x, 9, 1.2, 4); }
// House dressing: drawn only, never solid. Colours are plain hex, tinted over the light plaster texture
const TRIM = '#f1ece0', BEAM = '#5a4030', GLASS = '#33505f', deco = [];
const dress = (mat, x0, y0, z0, x1, y1, z1, hex) => deco.push([mat, Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1), hex]);
// a bar lying on a wall face. ax: the way the wall runs, c: where the face is, n: which side is outside, u0 to u1 along it
const bar = (ax, c, n, u0, u1, y0, y1, d, hex, mat = 'plain') => ax === 'x' ? dress(mat, u0, y0, c, u1, y1, c + n * d, hex) : dress(mat, c, y0, u0, c + n * d, y1, u1, hex);
const frame = (ax, c, n, u, w, y0, y1, sill = true) => { const a = u - w / 2, b = u + w / 2, k = .1; bar(ax, c, n, a - k, a, y0, y1, .07, TRIM); bar(ax, c, n, b, b + k, y0, y1, .07, TRIM); bar(ax, c, n, a - k, b + k, y1, y1 + .14, .1, TRIM); if (sill) bar(ax, c, n, a - k - .1, b + k + .1, y0 - .13, y0 + .01, .26, TRIM); }; // a proper sill along the bottom
const pane = (ax, c, n, u, w, y0, y1, shut) => { frame(ax, c, n, u, w, y0, y1); bar(ax, c, n, u - w / 2, u + w / 2, y0, y1, .02, GLASS); bar(ax, c, n, u - .025, u + .025, y0, y1, .045, TRIM); bar(ax, c, n, u - w / 2, u + w / 2, (y0 + y1) / 2 - .025, (y0 + y1) / 2 + .025, .045, TRIM);
  if (shut) for (const q of [-1, 1]) { const m = u + q * (w / 2 + .1 + w * .22); bar(ax, c, n, m - w * .2, m + w * .2, y0 - .02, y1 + .02, .055, shut); } };
const door = (ax, c, n, u, hex) => { frame(ax, c, n, u, 1.05, 0, 2.1, false); bar(ax, c, n, u - .525, u + .525, 0, 2.1, .03, hex); for (const [a, b] of [[.25, .95], [1.15, 1.9]]) for (const q of [-.25, .25]) bar(ax, c, n, u + q - .17, u + q + .17, a, b, .05, hex); bar(ax, c, n, u + .36, u + .43, 1, 1.07, .09, '#e2b44a'); bar(ax, c, n, u - .8, u + .8, 0, .09, .45, '#b9b2a2'); bar(ax, c, n, u - .85, u + .85, 2.4, 2.5, .6, BEAM); };
// boards up the corners of a building, a plinth round the foot
const corners = (x0, z0, x1, z1, y0, y1, hex = TRIM) => { for (const x of [x0, x1]) for (const z of [z0, z1]) { const p = x === x0 ? -1 : 1, q = z === z0 ? -1 : 1; dress('plain', x + p * .05, y0, z + q * .05, x - p * .22, y1, z - q * .22, hex); } };
const foot = (x0, z0, x1, z1) => { for (const [n, c] of [[-1, z0], [1, z1]]) bar('x', c, n, x0 - .06, x1 + .06, 0, .3, .06, '#8d877a'); for (const [n, c] of [[-1, x0], [1, x1]]) bar('z', c, n, z0, z1, 0, .3, .06, '#8d877a'); };
// Upstairs: plaster walls with real window openings and a doorway where doors says so. Sides: n (low z), s, w (low x), e
const storey = (x0, z0, x1, z1, y, top, hex, doors, w = 1) => {
  const pl = (a, b, c, d, lo, hi) => box(a, b, c, d, lo, hi, 'plain', { plain: 1, tint: hex }), t = .2, k = .5;
  for (const x of [x0, x1 - k]) for (const z of [z0, z1 - k]) pl(x, z, x + k, z + k, y, top);
  for (const [id, ax, c, n, a, b] of [['n', 'x', z0, -1, x0 + k, x1 - k], ['s', 'x', z1 - t, 1, x0 + k, x1 - k], ['w', 'z', x0, -1, z0 + k, z1 - k], ['e', 'z', x1 - t, 1, z0 + k, z1 - k]]) {
    const go = (p, q, lo, hi) => ax === 'x' ? pl(p, c, q, c + t, lo, hi) : pl(c, p, c + t, q, lo, hi), m = (a + b) / 2, face = n < 0 ? c : c + t; go(a, b, y + 2, top);
    const span = (p, q) => { go(p, q, y, y + .95); bar(ax, face, n, p - .06, q + .06, y + .9, y + 1.03, .24, TRIM); bar(ax, n < 0 ? c + t : c, -n, p, q, y + .92, y + 1.02, .12, TRIM); bar(ax, face, n, p, q, y + 1.95, y + 2.04, .06, TRIM); const u = (p + q) / 2; ax === 'x' ? dress('plain', u - .04, y + .95, c + .04, u + .04, y + 2, c + .16, TRIM) : dress('plain', c + .04, y + .95, u - .04, c + .16, y + 2, u + .04, TRIM); };
    if (doors.includes(id)) { span(a, m - w - .2); span(m + w + .2, b); go(m - w - .2, m - w, y, y + 2); go(m + w, m + w + .2, y, y + 2); frame(ax, face, n, m, w * 2, y, y + 2, false); } else span(a, b);
    bar(ax, face, n, a - k, b + k, y - .02, y + .14, .06, BEAM, 'wood');
  }
  corners(x0, z0, x1, z1, y, top, BEAM);
};
const chimney = (x, z, y0, y1) => { box(x - .4, z - .4, x + .4, z + .4, y0, y1, 'concrete', { plain: 1 }); dress('plain', x - .48, y1 - .16, z - .48, x + .48, y1 + .02, z + .48, '#9a948a'); dress('plain', x - .2, y1, z - .2, x + .2, y1 + .25, z + .2, '#8a4a36'); };
// rooms on top of the two concrete buildings: a ceiling, a doorway on three sides
const loft = (x0, z0, x1, z1, y, open) => {
  slabAt(x0 - .25, z0 - .25, x1 + .25, z1 + .25, y + 2.3, y + 2.5); storey(x0, z0, x1, z1, y, y + 2.3, open < 0 ? '#e9cf98' : '#e8e2d2', open < 0 ? 'nsw' : 'nse', .9);
};
loft(9, -10.6, 15.6, -6.4, 3.8, -1); loft(-15.6, 6.9, -9.4, 11.1, 3.8, 1);
// Pitched slate roofs: two slopes meeting at a ridge that runs along x. Solid, and shallow enough to walk over
const gable = (x0, z0, x1, z1, y, h, hex = '#e8dfc9', tile = 0) => { const m = (z0 + z1) / 2; for (const [z, q] of [[z0, -1], [z1, 1]]) dress('wood', x0 - .03, y - .16, z, x1 + .03, y + .05, z + q * .07, BEAM); dress('slate', x0, y + h - .05, m - .16, x1, y + h + .07, m + .16, tile || '#c9ced4'); for (const [x, q] of [[x0, -1], [x1, 1]]) { dress('plain', x, y + h * .18, m - .3, x + q * .03, y + h * .62, m + .3, GLASS); bar('z', x, q, m - .36, m + .36, y + h * .62, y + h * .62 + .08, .06, TRIM); bar('z', x, q, m - .4, m + .4, y + h * .18 - .08, y + h * .18, .09, TRIM); }
  for (const [a, b, d] of [[z0, m, 'z+'], [m, z1, 'z-']]) box(x0, a, x1, b, y, y + h, 'wood', { ramp: d, top: 'slate', side: 'plain', plain: 1, tint: hex, tile }); };
gable(8.5, -11.1, 16.1, -5.9, 6.3, 1.3, '#e9cf98', '#d08a68'); gable(-16.1, 6.4, -8.9, 11.6, 6.3, 1.3); chimney(14.6, -9.6, 6.5, 8.2); chimney(-14.6, 10.1, 6.5, 8.2);
// ---- the two houses: a ground floor to fight through under each upstairs room ----
// holes per side: [centre, width, sill, top]. sill 0 is a doorway, anything else a window to shoot through
const house = (x0, z0, x1, z1, h, sides, shut) => {
  const t = .3, solid = (a, b, c, d, lo, hi) => box(a, b, c, d, lo, hi, 'concrete', { plain: 1 });
  for (const [id, ax, c, n, a, b] of [['n', 'x', z0, -1, x0, x1], ['s', 'x', z1 - t, 1, x0, x1], ['w', 'z', x0, -1, z0 + t, z1 - t], ['e', 'z', x1 - t, 1, z0 + t, z1 - t]]) {
    const go = (p, q, lo, hi) => q - p > .01 && (ax === 'x' ? solid(p, c, q, c + t, lo, hi) : solid(c, p, c + t, q, lo, hi)), out = n < 0 ? c : c + t, inn = n < 0 ? c + t : c; let p = a;
    for (const [u, w, lo, hi] of (sides[id] || []).slice().sort((k, l) => k[0] - l[0])) {
      const f = u - w / 2, g = u + w / 2; go(p, f, 0, h); bar(ax, out, n, p, f, 0, .3, .06, '#8d877a'); if (lo) { go(f, g, 0, lo); bar(ax, out, n, f, g, 0, .3, .06, '#8d877a'); } go(f, g, hi, h); p = g;
      frame(ax, out, n, u, w, lo, hi, !!lo); frame(ax, inn, -n, u, w, lo, hi, !!lo);
      if (!lo) { bar(ax, out, n, f - .3, g + .3, hi + .32, hi + .42, .7, BEAM); bar(ax, out, n, f - .2, g + .2, 0, .04, .55, '#b9b2a2'); }
      else { for (const q of [-1, 1]) { const m = u + q * (w / 2 + .1 + w * .2); bar(ax, out, n, m - w * .18, m + w * .18, lo - .02, hi + .02, .055, shut); } if (lo < 1.5) planter(ax, out, n, u, w, lo - .46); }
    }
    go(p, b, 0, h); bar(ax, out, n, p, b, 0, .3, .06, '#8d877a');
  }
  box(x0, z0, x1, z1, h, h + .25, 'plain', { plain: 1, tint: '#efe9da' }); dress('wood', x0 + t, 0, z0 + t, x1 - t, .02, z1 - t, '#a08a70'); corners(x0, z0, x1, z1, 0, h + .13); floors.push([x0, z0, x1, z1]);
};
// flowers: a box under a window, or loose in a bed
let bloom = 5; const pickC = a => a[(bloom = bloom * 16807 % 2147483647) % a.length], frac = () => (bloom = bloom * 16807 % 2147483647) / 2147483647, PETAL = ['#e8506a', '#f3c13a', '#f4f0ff', '#d774d8', '#f08a3c'], floors = [];
const flower = (x, y, z, k = 1) => { dress('plain', x - .02, y, z - .02, x + .02, y + .16 * k, z + .02, '#4d7a35'); const q = .055 * k; dress('plain', x - q, y + .14 * k, z - q, x + q, y + .14 * k + q * 1.6, z + q, pickC(PETAL)); };
const planter = (ax, c, n, u, w, y) => { bar(ax, c, n, u - w / 2, u + w / 2, y, y + .24, .46, BEAM); for (let k = 0; k < 5; k++) { const v = u - w / 2 + (k + .5) * w / 5, d = c + n * .36; ax === 'x' ? flower(v, y + .22, d, 1.5) : flower(d, y + .22, v, 1.5); } };
house(6.6, -11, 17, -6, 3.55, { w: [[-8.5, 1.7, 0, 2.3], [-10.2, .8, 1.1, 2.3], [-6.8, .7, 1.1, 2.3]], s: [[8.1, 1.2, 1.1, 2.3], [11, 1.5, 2.05, 3.05], [14.5, 1.8, 0, 2.3]], n: [[8.4, 1.2, 1.1, 2.3], [11.8, 1.8, 0, 2.3], [15, 1.4, 1.1, 2.3]] }, '#3f6b52');
house(-17, 6.5, -7.5, 11.5, 3.55, { e: [[9, 1.7, 0, 2.3], [7.4, .7, 1.1, 2.3], [10.7, .8, 1.1, 2.3]], n: [[-8.5, 1.1, 1.1, 2.3], [-11, 1.5, 2.05, 3.05], [-14.5, 1.8, 0, 2.3]], s: [[-8.9, 1.2, 1.1, 2.3], [-11.9, 1.8, 0, 2.3], [-15.2, 1.4, 1.1, 2.3]] }, '#7a4b2c');
// furniture: a table each, a crate, and a short wall that breaks the room in two
for (const q of [1, -1]) { const f = (x0, z0, x1, z1, ...k) => box(Math.min(q * x0, q * x1), Math.min(q * z0, q * z1), Math.max(q * x0, q * x1), Math.max(q * z0, q * z1), ...k); f(9.6, -10.7, 9.9, -8.9, 0, 3.55, 'plain', { plain: 1, tint: '#e6dcc4' }); f(11.4, -8.4, 13, -7.6, 0, .95, 'timber', { pen: true }); crate(q * 16.1, q * -10.1, 1.2); }

// ---- the square: a well in the middle, two market stalls, barrels and lanterns ----
const barrel = (x, z, y = 0) => box(x - .34, z - .34, x + .34, z + .34, y, y + .95, 'barrel', { pen: true });
box(-1.1, -3.5, 1.1, -1.3, 0, .95, 'stone', { plain: 1 }); dress('plain', -1.2, .9, -3.6, 1.2, 1.02, -1.2, '#b9b2a2'); dress('plain', -.8, 1.01, -3.2, .8, 1.03, -1.6, '#3f8fb0');
const stall = (x, z, a, b) => { slabAt(x - 1.4, z - .45, x + 1.4, z + .45, 0, .95, 'timber'); for (const k of [-1.35, 1.35]) for (const l of [-.75, .75]) post(x + k, z + l, 0, 2.45, .07); slabAt(x - 1.6, z - 1, x + 1.6, z + 1, 2.45, 2.55, 'plain'); for (let i = 0; i < 8; i++) dress('plain', x - 1.62 + i * .405, 2.3, z - 1.03, x - 1.62 + (i + 1) * .405, 2.58, z + 1.03, i % 2 ? a : b); for (let i = 0; i < 6; i++) { const v = x - 1.1 + i * .42; dress('plain', v, .95, z - .2, v + .26, 1.08 + (i % 3) * .05, z + .15, ['#e8a03a', '#7fae45', '#c8503c'][i % 3]); } };
stall(6.6, 2.6, '#f4efe2', '#3f7f6a'); stall(-6.4, -2.6, '#f4efe2', '#c98a2c');
barrel(8.8, 2.4); barrel(9.1, 3.15); barrel(-8.6, -2.4); barrel(-8.9, -3.15); barrel(9.95, -11.45); barrel(-9.8, 12.2); barrel(-14.9, -1.2); barrel(-15.6, -1.4); barrel(14.9, 1.2); barrel(15.6, 1.4); barrel(-4.4, 13.1); barrel(4.3, -13);
const lantern = (x, z) => { post(x, z, 0, 2.5, .07); dress('plain', x - .16, 2.5, z - .16, x + .16, 2.54, z + .16, BEAM); dress('plain', x - .11, 2.54, z - .11, x + .11, 2.82, z + .11, '#ffe9a8'); dress('plain', x - .18, 2.82, z - .18, x + .18, 2.9, z + .18, BEAM); };
for (const [x, z] of [[4.2, -3.9], [-4, 3.6], [13.4, -3.2], [-13.4, 2.2], [-7.9, -12], [7.4, 13.2]]) lantern(x, z);
// sheds where the boulders stood
const shed = (x0, z0, x1, z1, hex, n) => { box(x0, z0, x1, z1, 0, 2.5, 'wood', { plain: 1 }); gable(x0 - .2, z0 - .2, x1 + .2, z1 + .2, 2.5, .8, hex, '#d08a68'); door('x', n > 0 ? z1 : z0, n, (x0 + x1) / 2, '#4a6a78'); };
shed(-13, -17, -10.2, -14.6, '#e8dfc9', 1); shed(9.2, 14.6, 11.8, 17, '#e8dfc9', -1);
// garden beds in bloom, piers along the outer wall
for (const [x0, x1, z0, z1] of [[-16.6, -8.8, -10.6, -6.4], [8.8, 16.6, 6.9, 11.1]]) for (let i = 0; i < 46; i++) flower(x0 + frac() * (x1 - x0), 3.41, z0 + frac() * (z1 - z0), 1.3);
for (let x = -18; x <= 18; x += 6) for (const [z, n] of [[-EZ, 1], [EZ, -1]]) bar('x', z, n, x - .35, x + .35, 0, 3.86, .16, TRIM, 'stone'); for (let z = -12; z <= 12; z += 6) for (const [x, n] of [[-EX, 1], [EX, -1]]) bar('z', x, n, z - .35, z + .35, 0, 3.86, .16, TRIM, 'stone');
// the pavilion and South Rise get theirs on posts, so the decks below stay open on every side
const cover = (x0, z0, x1, z1, y, top, h, px, e = .35) => { for (const x of px) for (const z of [z0 + .3, z1 - .3]) post(x, z, y, top - .2, .15); slabAt(x0 - e, z0 - e, x1 + e, z1 + e, top - .2, top); gable(x0 - e, z0 - e, x1 + e, z1 + e, top, h); };
cover(-6.5, -11.9, 4.5, -5.1, 3.55, 6.75, 1.7, [-6.2, -2.4, 4.2]); cover(-5, 7, 6, 11, 4.25, 7.45, 1.15, [-4.7, 5.7]);
// Railings right round both wooden decks, with a gap for the walkway and one each side to jump across from the next roof
const railing = (x0, z0, x1, z1, y, gate, mid) => {
  const k = .16, rail = (a, b, c, d) => { slabAt(a, b, c, d, y, y + .95); dress('wood', a - .04, y + .95, b - .04, c + .04, y + 1.03, d + .04, BEAM); };
  for (const [z, open] of [[z0, gate < 0], [z1 - k, gate > 0]]) if (open) { rail(x0, z, -1.16, z + k); rail(1.16, z, x1, z + k); } else rail(x0, z, x1, z + k);
  for (const x of [x0, x1 - k]) { rail(x, z0 + k, x + k, mid - .9); rail(x, mid + .9, x + k, z1 - k); }
  for (const [ax, c, n, a, b] of [['x', z0, -1, x0, x1], ['x', z1, 1, x0, x1], ['z', x0, -1, z0, z1], ['z', x1, 1, z0, z1]]) bar(ax, c, n, a - .06, b + .06, y - .3, y + .03, .07, BEAM, 'wood');
};
railing(-6.5, -11.9, 4.5, -5.1, 3.55, 1, -8.5); railing(-5, 7, 6, 11, 4.25, -1, 9);
// two steps up to the roofs for anyone without a super jump ready
box(-13.5, -12.3, -12.2, -11, 1.2, 2.4, 'crate', { pen: true }); box(11.9, 11.5, 13.2, 12.8, 1.2, 2.4, 'crate', { pen: true });

// Trees people can walk under: solid trunk, crown well above reach
const tree = (x, z, s, y = 0) => { trees.push([x, y, z, s]); const r = .2 * s; if (y < 3) box(x - r, z - r, x + r, z + r, y, y + 4.6 * s, 'trunk', { tall: 1 }); };
tree(-16.2, 5.3, 1.05); tree(10.9, 5.2, 1.1); tree(16.2, -5, 1); tree(-10.8, -4.9, 1.05); tree(-15.4, -17.2, 1.1); tree(-15.6, 17, 1.1); tree(20.9, 14.6, 1.05); tree(9.3, -16.8, 1);
tree(-14.6, -8.3, .85, 3.3); tree(-10.6, -8.9, .75, 3.3); tree(11, 9.2, .85, 3.3); tree(14.9, 8.7, .75, 3.3);

const sp = (x, z, fx, fz, y = 0) => ({ x, y, z, yaw: Math.atan2(-(fx - x), -(fz - z)) });
const spawns = [
  sp(-20.5, -16.5, -16, -12.5), sp(20.5, -16.5, 14, -16), sp(-20.5, 16.5, -14, 16), sp(20.3, 16.8, 18.5, 11),
  sp(-20.9, -.4, -14, -2.5), sp(20.9, .4, 14, 2.5), sp(-8.6, -16.8, -7, -12.5), sp(8.6, -12.2, 6, -12.3),
  sp(-8.6, 12.7, -4, 13), sp(14.2, 16.4, 18, 14), sp(1.2, -17, 1, -12.5), sp(2.6, 17, 3, 12.5),
  sp(-20.8, 9.8, -18, 5.5), sp(20.8, -9.8, 18, -5.5),
];
for (const s of spawns) { s.x = Math.max(.7 - EX, Math.min(EX - .7, s.x)); s.z = Math.max(.7 - EZ, Math.min(EZ - .7, s.z)); }
for (const s of spawns) for (const b of B) if ((b.rise || b.ramp) && s.x > b.x0 - .34 && s.x < b.x1 + .34 && s.z > b.z0 - .34 && s.z < b.z1 + .34) s.y = Math.max(s.y, G.P.topOf(b, s.x, s.z));
const zones = [
  { x: 0, y: 0, z: 1.8, r: 4, name: 'Village Square' },
  { x: -1, y: 0, z: -7.6, r: 3.2, name: 'Pavilion' },
  { x: -1.4, y: 1.2, z: 9, r: 3.4, name: 'South Rise' },
];
const callouts = [
  [-6, -11.4, 4, -5.6, 'Pavilion'], [-5, 6.5, 6, 11, 'South Rise'], [6.6, -11, 17, -6, 'Green House'], [-17, 6.5, -7.5, 11.5, 'Brown House'], [-17, -11, -8.4, -6, 'North Garden'], [8.4, 6.5, 17, 11.5, 'South Garden'], [-12.8, -6, 12.8, 6.5, 'Village Square'], [-17, -6, -12.8, 6.5, 'West Gate'], [12.8, -6, 17, 6.5, 'East Gate'],
  [-8.4, -11, -6, -6, 'North-west Alley'], [4, -11, 6.6, -6, 'North-east Alley'], [-7.5, 6.5, -5, 11.5, 'South-west Alley'], [6, 6.5, 8.4, 11.5, 'South-east Alley'],
  [-17, -18, 17, -11, 'North Lane'], [-17, 11, 17, 18, 'South Lane'], [-22, -18, -17, 18, 'West Ramps'], [17, -18, 22, 18, 'East Ramps'],
].map(([x0, z0, x1, z1, name]) => ({ x0, z0, x1, z1, name }));

/* ---------------------------------------------------------------- textures */
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
const lin = hex => { const c = new THREE.Color(hex).convertSRGBToLinear(); return [c.r, c.g, c.b]; };
const color = hex => new THREE.Color(hex).convertSRGBToLinear();
function tex(w, h, draw, wrap = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const tiled = (g, w, h, x, y, r, f) => { for (const i of [-w, 0, w]) for (const j of [-h, 0, h]) if (x + i > -r && x + i < w + r && y + j > -r && y + j < h + r) { g.save(); g.translate(x + i, y + j); f(); g.restore(); } };
const speck = (g, w, h, n, a, s = 2.4) => { for (let i = 0; i < n; i++) { g.fillStyle = rnd() < .5 ? `rgba(30,30,25,${rnd() * a})` : `rgba(255,255,248,${rnd() * a})`; g.fillRect(rnd() * w, rnd() * h, rr(1, s), rr(1, s)); } };
const blot = (g, w, h, n, r0, r1, a, dk = '50,50,42', lt = '255,253,242') => { for (let i = 0; i < n; i++) { const r = rr(r0, r1), c = rnd() < .55 ? dk : lt, al = rnd() * a; tiled(g, w, h, rnd() * w, rnd() * h, r, () => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(${c},${al})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r); }); } };
const leaf = (g, x, y, l, a, c) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -l * .36, l, 0); g.quadraticCurveTo(l * .5, l * .36, 0, 0); g.fill(); g.strokeStyle = 'rgba(225,235,170,.16)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(l, 0); g.stroke(); g.restore(); };
const green = (k, j = 0) => `rgb(${72 * k + j | 0},${96 * k + j | 0},${44 * k | 0})`;
const T = {
  grass: () => tex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#5c7238'; g.fillRect(0, 0, w, h); blot(g, w, h, 50, 40, 160, .16, '45,62,25', '142,150,82');
    for (let i = 0; i < 26000; i++) { const x = rnd() * w, y = rnd() * h, a = rr(-2.5, -.6), l = rr(6, 17), k = rr(.75, 1.32); g.strokeStyle = `rgba(${(92 + rr(-6, 16)) * k | 0},${114 * k | 0},${56 * k | 0},.5)`; g.lineWidth = rr(.8, 1.9); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  }),
  gravel: () => tex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#8f8168'; g.fillRect(0, 0, w, h); blot(g, w, h, 60, 40, 150, .2, '84,70,48', '205,193,165');
    for (let i = 0; i < 9000; i++) { const x = rnd() * w, y = rnd() * h, r = rr(1.2, 5) * (rnd() < .1 ? 1.5 : 1), v = rr(-26, 34), a = rnd() * 3; g.fillStyle = 'rgba(52,42,28,.42)'; g.beginPath(); g.ellipse(x + 1, y + 1.6, r, r * .75, a, 0, 7); g.fill(); g.fillStyle = `rgb(${156 + v | 0},${145 + v | 0},${122 + v | 0})`; g.beginPath(); g.ellipse(x, y, r, r * .72, a, 0, 7); g.fill(); }
    speck(g, w, h, 9000, .2);
  }),
  concrete: () => tex(512, 512, (g, w, h) => { // brick wall, every brick a little different
    g.fillStyle = '#b9ab96'; g.fillRect(0, 0, w, h); speck(g, w, h, 5000, .2); const rows = 12, n = 6, rh = h / rows, bw = w / n;
    for (let y = 0; y < rows; y++) for (let i = 0; i < n; i++) { const k = rr(-20, 16), hot = rnd() < .12 ? -26 : 0, x = i * bw + (y % 2 ? bw / 2 : 0); for (const o of [0, -w]) { const X = x + o + 2.5, Y = y * rh + 2.5, W = bw - 5, H = rh - 5;
      g.fillStyle = `rgb(${168 + k + hot | 0},${98 + k * .8 + hot * .7 | 0},${74 + k * .7 + hot * .5 | 0})`; g.fillRect(X, Y, W, H); g.fillStyle = 'rgba(255,225,200,.2)'; g.fillRect(X, Y, W, 3); g.fillRect(X, Y, 2, H); g.fillStyle = 'rgba(40,16,8,.3)'; g.fillRect(X, Y + H - 3, W, 3); g.fillRect(X + W - 2, Y, 2, H); } }
    blot(g, w, h, 40, 20, 90, .1); speck(g, w, h, 5000, .16);
  }),
  wood: () => tex(512, 512, (g, w, h) => { // boards with grain, nails and staggered ends
    const n = 7, s = h / n; for (let i = 0; i < n; i++) { const v = rr(-16, 14), cut = rnd() * w; g.fillStyle = `rgb(${166 + v | 0},${122 + v * .9 | 0},${78 + v * .7 | 0})`; g.fillRect(0, i * s, w, s);
      for (let k = 0; k < 16; k++) { const y = i * s + rnd() * s, a = rr(.6, 2.6); g.strokeStyle = `rgba(80,48,22,${rr(.08, .3)})`; g.lineWidth = rr(.8, 2); g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * Math.PI * 2 * (1 + k % 2) + k) * a); g.stroke(); }
      g.fillStyle = 'rgba(255,232,196,.22)'; g.fillRect(0, i * s + 4, w, 2); g.fillStyle = 'rgba(38,22,10,.85)'; g.fillRect(0, i * s, w, 4); g.fillRect(cut, i * s, 4, s); g.fillStyle = 'rgba(45,38,32,.8)'; for (const x of [cut - 12, cut + 14]) for (const y of [.3, .7]) { g.beginPath(); g.arc((x + w) % w, (i + y) * s, 3, 0, 7); g.fill(); } }
    speck(g, w, h, 2500, .12);
  }),
  slate: () => tex(512, 512, (g, w, h) => { // overlapping roof slates, each row half a slate across
    const rows = 10, n = 8, rh = h / rows, bw = w / n; g.fillStyle = '#2c3238'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < rows; y++) for (let i = 0; i < n; i++) { const v = rr(-15, 15), moss = rnd() < .1 ? 12 : 0, x = i * bw + (y % 2 ? bw / 2 : 0); for (const o of [0, -w]) { g.fillStyle = `rgb(${92 + v | 0},${104 + v + moss | 0},${116 + v - moss | 0})`; g.fillRect(x + o + 1.5, y * rh, bw - 3, rh - 5); g.fillStyle = 'rgba(225,235,245,.16)'; g.fillRect(x + o + 1.5, y * rh + rh - 9, bw - 3, 3); g.fillStyle = 'rgba(10,14,18,.28)'; g.fillRect(x + o + 1.5, y * rh, bw - 3, 6); } }
    blot(g, w, h, 40, 20, 90, .1); speck(g, w, h, 4000, .12);
  }),
  plain: () => tex(512, 512, (g, w, h) => { g.fillStyle = '#b3b1a8'; g.fillRect(0, 0, w, h); blot(g, w, h, 60, 25, 120, .07); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(55,55,50,${rr(.08, .35)})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, rr(.5, 1.8), 0, 7); g.fill(); } speck(g, w, h, 5000, .14); }),
  stone: () => tex(1024, 1024, (g, w, h) => { // coursed pale limestone
    g.fillStyle = '#7f7a6a'; g.fillRect(0, 0, w, h); const rows = 10, rh = h / rows;
    for (let r = 0; r < rows; r++) { const n = 5 + (r * 3) % 3, o = r * 71, e = []; for (let i = 0; i < n; i++) e.push((i + rr(-.22, .22)) * w / n + o % w);
      for (let i = 0; i < n; i++) { const x0 = e[i] + 3, x1 = (i + 1 < n ? e[i + 1] : e[0] + w) - 3, y0 = r * rh + 3, y1 = (r + 1) * rh - 3, v = rr(-15, 13), k = rr(-4, 5); for (const ox of [-w, 0, w]) {
        const p = (d, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(ox + x0 + d + 5, y0 + d); g.lineTo(ox + x1 - d - 4, y0 + d); g.lineTo(ox + x1 - d, y0 + d + 6); g.lineTo(ox + x1 - d, y1 - d - 5); g.lineTo(ox + x1 - d - 6, y1 - d); g.lineTo(ox + x0 + d + 4, y1 - d); g.lineTo(ox + x0 + d, y1 - d - 6); g.lineTo(ox + x0 + d, y0 + d + 4); g.fill(); };
        p(0, `rgb(${126 + v | 0},${121 + v | 0},${106 + v | 0})`); p(2, `rgb(${198 + v + k | 0},${192 + v + k | 0},${174 + v | 0})`); p(4.5, `rgb(${178 + v + k | 0},${172 + v + k | 0},${155 + v | 0})`); } } }
    blot(g, w, h, 90, 20, 130, .17); speck(g, w, h, 18000, .17, 3);
  }),
  rock: () => tex(512, 512, (g, w, h) => { g.fillStyle = '#898983'; g.fillRect(0, 0, w, h); blot(g, w, h, 150, 10, 90, .24); blot(g, w, h, 26, 10, 45, .3, '96,106,66', '196,196,176'); for (let i = 0; i < 34; i++) { let x = rnd() * w, y = rnd() * h, a = rr(-.6, .6); g.strokeStyle = `rgba(48,48,44,${rr(.12, .4)})`; g.lineWidth = rr(.7, 1.8); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += rr(-.6, .6); x += Math.cos(a) * 16; y += Math.sin(a) * 16; g.lineTo(x, y); } g.stroke(); } speck(g, w, h, 9000, .22, 3); }),
  timber: () => tex(512, 512, (g, w, h) => { const n = 4, s = h / n; for (let i = 0; i < n; i++) { const v = rr(-9, 9); g.fillStyle = `rgb(${152 + v | 0},${126 + v | 0},${92 + v | 0})`; g.fillRect(0, i * s, w, s); for (let k = 0; k < 34; k++) { const y = i * s + rnd() * s, a = rr(1, 4); g.strokeStyle = `rgba(66,46,26,${rr(.06, .28)})`; g.lineWidth = rr(.6, 1.8); g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * Math.PI * 2 * (1 + k % 2) + k) * a); g.stroke(); } g.fillStyle = 'rgba(34,24,14,.85)'; g.fillRect(0, i * s, w, 4); } speck(g, w, h, 2000, .12); }),
  crate: () => tex(512, 512, (g, w) => {
    const plank = (x, y, a, b, v) => { g.fillStyle = 'rgba(36,26,15,.8)'; g.fillRect(x - 3, y - 3, a + 6, b + 6); g.fillStyle = `rgb(${158 + v | 0},${133 + v | 0},${98 + v | 0})`; g.fillRect(x, y, a, b); g.fillStyle = 'rgba(240,226,196,.3)'; g.fillRect(x, y, a, 2); for (let k = 0; k < 20; k++) { g.fillStyle = `rgba(62,42,22,${rr(.05, .22)})`; if (a > b) g.fillRect(x, y + rnd() * b, a, rr(1, 2.2)); else g.fillRect(x + rnd() * a, y, rr(1, 2.2), b); } };
    for (let i = 0; i < 6; i++) plank(0, i * w / 6, w, w / 6, rr(-26, -8)); plank(6, 8, w - 12, 58, 4); plank(6, w - 66, w - 12, 58, 2); plank(8, 70, 58, w - 140, 6); plank(w - 66, 70, 58, w - 140, 0);
    g.fillStyle = '#4c4a46'; for (const x of [36, w - 36]) for (const y of [24, 50, w - 50, w - 24]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } speck(g, w, w, 2500, .14);
  }),
  bark: () => tex(256, 512, (g, w, h) => { g.fillStyle = '#6d5f4e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const x = rnd() * w, y = rnd() * h, l = rr(30, 130), d = rnd() < .6, s = `rgba(${d ? '40,33,25' : '156,142,120'},${rr(.15, .5)})`, lw = rr(1, 4.5), c = rr(-8, 8); tiled(g, w, h, x, y, 140, () => { g.strokeStyle = s; g.lineWidth = lw; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(c, l / 2, 0, l); g.stroke(); }); } }),
  hedge: () => tex(512, 512, (g, w, h) => { g.fillStyle = '#29381c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const x = rnd() * w, y = rnd() * h, l = rr(9, 17), a = rnd() * 7, c = green(.55 + .6 * i / 5200 + rr(-.1, .1)); tiled(g, w, h, x, y, 18, () => leaf(g, 0, 0, l, a, c)); } }),
  leaves: () => tex(512, 512, (g, w) => { // one spray of foliage, cut out by alpha
    const c = w / 2; g.lineCap = 'round';
    for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + rr(-.2, .2), L = rr(150, 215); g.strokeStyle = '#4e4634'; g.lineWidth = 3; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * L, c + Math.sin(a) * L); g.stroke(); }
    for (let i = 0; i < 620; i++) { const t = i / 620, a = rnd() * 6.283, r = Math.sqrt(rnd()) * 212 * (.82 + .18 * Math.sin(a * 5 + 1)); leaf(g, c + Math.cos(a) * r, c + Math.sin(a) * r, rr(24, 40), a + rr(-1.1, 1.1), green(.72 + .55 * t + rr(-.12, .12), rr(-5, 8))); }
  }, false),
  ao: () => tex(64, 4, (g, w, h) => { const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, 'rgba(255,255,255,.6)'); q.addColorStop(.35, 'rgba(255,255,255,.22)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }, false),
  sky: () => tex(2048, 1024, (g, w, h) => {
    const q = g.createLinearGradient(0, 0, 0, h * .54); q.addColorStop(0, '#3f77b4'); q.addColorStop(.5, '#7daad3'); q.addColorStop(.85, '#b9d1e2'); q.addColorStop(1, '#d3dfe5'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    const u = (Math.atan2(SUN.z, -SUN.x) / 6.28318 + 1) % 1, sy = h * .5 * (1 - Math.asin(SUN.y / Math.hypot(SUN.x, SUN.y, SUN.z)) / (Math.PI / 2));
    for (const o of [-w, 0, w]) { const s = g.createRadialGradient(w * u + o, sy, 6, w * u + o, sy, 330); s.addColorStop(0, 'rgba(255,254,246,1)'); s.addColorStop(.05, 'rgba(255,253,242,.85)'); s.addColorStop(.12, 'rgba(255,252,240,.3)'); s.addColorStop(1, 'rgba(255,252,240,0)'); g.fillStyle = s; g.fillRect(0, 0, w, h); }
    for (let i = 0; i < 11; i++) { // soft cumulus: many faint puffs, lit tops over grey bases
      const x = (i + rr(.1, .8)) / 11 * w, y = rr(.27, .43) * h, W = rr(70, 190), H = W * rr(.16, .26);
      for (let k = 0; k < 90; k++) { const t = rr(-1, 1), top = Math.sqrt(1 - t * t), v = rnd(), px = x + t * W, py = y - v * H * top, r = rr(.1, .24) * W * (.4 + .6 * top) * (1 - v * .4), c = v < .28 ? '196,208,220' : '255,255,253'; for (const o of [-w, 0, w]) { const s = g.createRadialGradient(px + o, py, 0, px + o, py, r); s.addColorStop(0, `rgba(${c},.2)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = s; g.fillRect(px + o - r, py - r, 2 * r, 2 * r); } }
    }
  }, false),
};
const SUN = { x: -17, y: 25, z: 14 };

// Where the worn paths run: white = gravel. Shared by the ground shader and the grass tufts.
const PX = EX + 2, PZ = EZ + 2, MW = PX * 32, MH = PZ * 32, MX = x => (x + PX) * 16, MZ = z => (z + PZ) * 16;
function pathMask() {
  const c = document.createElement('canvas'); c.width = MW; c.height = MH; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, MW, MH); g.lineCap = g.lineJoin = 'round'; g.filter = 'blur(7px)'; g.strokeStyle = g.fillStyle = '#fff';
  const line = (w, ...p) => { g.lineWidth = w * 16; g.beginPath(); p.forEach(([x, z], i) => { if (!i) return g.moveTo(MX(x), MZ(z)); const q = p[i - 1]; g.quadraticCurveTo(MX(q[0]), MZ(q[1]), MX((x + q[0]) / 2), MZ((z + q[1]) / 2)); if (i === p.length - 1) g.lineTo(MX(x), MZ(z)); }); g.stroke(); };
  line(1.9, [-19.3, -15], [-15, -12.6], [-10, -12.3], [-3, -12.7], [3, -12.6], [8, -15.6], [13, -16], [19, -15]);
  line(1.9, [-18.8, 15.6], [-13, 16.4], [-8, 14.7], [-3, 12.7], [3, 13], [8, 12.9], [13, 13], [19, 13.2]);
  line(1.7, [-19.3, -15], [-20.2, -8], [-18.6, 0], [-18.3, 8], [-18.8, 15.6]); line(1.7, [19, -15], [18.4, -8], [18.3, 0], [20.2, 7], [19, 13.2]);
  line(2, [-18.6, -1], [-14.4, -1.5], [-12.8, -2.8], [-7, -.9], [0, 1.6], [7, .6], [12.8, 2.8], [14.4, 1.3], [18.3, .6]);
  line(1.4, [-7.2, -12.4], [-7.2, -6], [-5, -1]); line(1.4, [5.3, -12.6], [5.3, -6], [4, 1]); line(1.4, [-6.2, 14], [-6.2, 6], [-4, 1]); line(1.4, [7.2, 13], [7.2, 7], [4.5, 2]);
  line(1.5, [-1.9, 6], [-1.6, 2]); line(1.5, [3.1, 12], [3.1, 13.4]); line(1.4, [2, -5.6], [2.6, -1]); line(1.4, [-3.8, -11.4], [-3.8, -13]);
  g.beginPath(); g.ellipse(MX(0), MZ(.6), 62, 48, 0, 0, 7); g.fill(); g.filter = 'none';
  g.fillRect(MX(-6), MZ(-11.4), MX(4) - MX(-6), MZ(-5.6) - MZ(-11.4)); for (const [x0, z0, x1, z1] of floors) g.fillRect(MX(x0), MZ(z0), MX(x1) - MX(x0), MZ(z1) - MZ(z0));
  return c;
}

/* ----------------------------------------------------------- mesh batching */
const batches = {};
const batch = m => batches[m] || (batches[m] = { p: [], n: [], u: [], c: [] });
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const UV1 = [[0, 0], [1, 0], [1, 1], [0, 1]], WHITE = [1, 1, 1];
function quad(m, P, uv, col, nor) { // counter-clockwise from the front
  const t = batch(m); let n = nor; if (!n) { n = cross(sub(P[1], P[0]), sub(P[2], P[0])); const l = Math.hypot(...n) || 1; n = n.map(v => v / l); }
  for (const i of [0, 1, 2, 0, 2, 3]) { t.p.push(...P[i]); t.n.push(...n); t.u.push(...uv[i]); t.c.push(...(Array.isArray(col[0]) ? col[i] : col)); }
}
const SCALE = { concrete: 2.4, wood: 2, plain: 2.4, stone: 3.4, timber: 1.2, hedge: 1.3 };
function bx(m, x0, y0, z0, x1, y1, z1, col = WHITE, fit) {
  const s = 1 / (SCALE[m] || 1), lo = y0 < .1 && y1 > .5 ? col.map(v => v * .8) : col, side = [lo, lo, col, col];
  const f = (P, u0, v0, u1, v1, c) => quad(m, P, fit ? UV1 : [[u0 * s, v0 * s], [u1 * s, v0 * s], [u1 * s, v1 * s], [u0 * s, v1 * s]], c);
  f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], x0, y0, x1, y1, side); f([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], -x1, y0, -x0, y1, side);
  f([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], -z1, y0, -z0, y1, side); f([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], z0, y0, z1, y1, side);
  f([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], x0, -z1, x1, -z0, col); f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], x0, z0, x1, z1, col);
}
// ---- rounded boxes. Only edges that stand free are rounded: where two pieces touch they stay flush, so walls built from parts show no grooves ----
const KEY = (a, s, b, t) => a < b ? a * 27 + (s + 1) * 9 + b * 3 + t + 1 : b * 27 + (t + 1) * 9 + a * 3 + s + 1, EDGES = []; for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) for (const s of [-1, 1]) for (const t of [-1, 1]) EDGES.push([a, s, b, t]);
const ALL = new Set(EDGES.map(e => KEY(...e)));
function freeEdges(b, list) {
  const lo = [b.x0, b.y0, b.z0], hi = [b.x1, b.y1, b.z1], e = .03, near = list.filter(o => o !== b && !o.ghost && o.mat !== 'line' && o.mat !== 'ground' && o.x0 < b.x1 + .1 && o.x1 > b.x0 - .1 && o.y0 < b.y1 + .1 && o.y1 > b.y0 - .1 && o.z0 < b.z1 + .1 && o.z1 > b.z0 - .1), out = new Set();
  const full = p => p[1] < 0 && b.y0 >= 0 || near.some(o => p[0] > o.x0 && p[0] < o.x1 && p[2] > o.z0 && p[2] < o.z1 && p[1] > o.y0 && p[1] < G.P.topOf(o, p[0], p[2], 0));
  for (const [a, s, c, t] of EDGES) { const k = 3 - a - c; let free = true; for (let i = 0; i < 6 && free; i++) for (const [m, n] of [[1, -1], [-1, 1], [1, 1]]) { const p = []; p[a] = (s > 0 ? hi : lo)[a] + s * e * m; p[c] = (t > 0 ? hi : lo)[c] + t * e * n; p[k] = lo[k] + (hi[k] - lo[k]) * (.02 + i * .192); if (full(p)) { free = false; break; } } if (free) out.add(KEY(a, s, c, t)); }
  return out;
}
const AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
function rounded(m, x0, y0, z0, x1, y1, z1, col, free, R, fit) {
  const lo = [x0, y0, z0], hi = [x1, y1, z1], r = Math.min(R, .3 * Math.min(x1 - x0, y1 - y0, z1 - z0)), t = batch(m), k = 1 / (SCALE[m] || 1), dark = y0 < .1 && y1 > .5 ? col.map(v => v * .8) : col;
  const at = (a, g) => [0, 1, 2].map(i => (g[i] > 0 ? hi : lo)[i] - (i !== a && free.has(KEY(a, g[a], i, g[i])) ? g[i] * r : 0)), nor = (a, s) => AX[a].map(v => v * s);
  const uv = (a, s, p) => { const q = i => fit ? (p[i] - lo[i]) / (hi[i] - lo[i]) : p[i] * k, f = i => fit ? 1 - q(i) : -q(i); return a === 0 ? [s > 0 ? f(2) : q(2), q(1)] : a === 1 ? [q(0), s > 0 ? f(2) : q(2)] : [s > 0 ? q(0) : f(0), q(1)]; };
  const put = (P, N, U, face) => { const c = cross(sub(P[1], P[0]), sub(P[2], P[0])), o = c[0] * face[0] + c[1] * face[1] + c[2] * face[2] < 0 ? [0, 2, 1] : [0, 1, 2]; for (const i of o) { t.p.push(...P[i]); t.n.push(...N[i]); t.u.push(...U[i]); t.c.push(...(P[i][1] < y0 + r + .01 ? dark : col)); } };
  const flat4 = (P, N, U, face) => { put([P[0], P[1], P[2]], [N[0], N[1], N[2]], [U[0], U[1], U[2]], face); put([P[0], P[2], P[3]], [N[0], N[2], N[3]], [U[0], U[2], U[3]], face); };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { if (a === 1 && s < 0 && y0 < .01) continue; const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const g = []; g[a] = s; g[(a + 1) % 3] = u; g[(a + 2) % 3] = v; return at(a, g); }), n = nor(a, s); flat4(P, [n, n, n, n], P.map(p => uv(a, s, p)), n); }
  for (const [a, s, c, q] of EDGES) { if (!free.has(KEY(a, s, c, q))) continue; const e = 3 - a - c, na = nor(a, s), nc = nor(c, q), g = v => { const o = []; o[a] = s; o[c] = q; o[e] = v; return o; }, P = [at(a, g(-1)), at(a, g(1)), at(c, g(1)), at(c, g(-1))]; flat4(P, [na, na, nc, nc], P.map(p => uv(a, s, p)), na.map((v, i) => v + nc[i])); }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const g = [sx, sy, sz]; if (!free.has(KEY(0, sx, 1, sy)) || !free.has(KEY(1, sy, 2, sz)) || !free.has(KEY(0, sx, 2, sz))) continue; const P = [0, 1, 2].map(a => at(a, g)); put(P, [0, 1, 2].map(a => nor(a, g[a])), P.map(p => uv(0, sx, p)), g); }
}
function shade(b) { // soft contact darkening on the ground
  const y = b.y0 + .014, r = Math.min(.8, .28 + (b.y1 - b.y0) * .2), c = lin(0x1c2114), U = [[0, 0], [1, 0], [1, 1], [0, 1]], { x0, x1, z0, z1 } = b, q = P => quad('ao', P.map(p => [p[0], y, p[1]]), U, c, [0, 1, 0]);
  q([[x0, z1], [x0, z1 + r], [x1, z1 + r], [x1, z1]]); q([[x1, z0], [x1, z0 - r], [x0, z0 - r], [x0, z0]]); q([[x1, z1], [x1 + r, z1], [x1 + r, z0], [x1, z0]]); q([[x0, z0], [x0 - r, z0], [x0 - r, z1], [x0, z1]]);
  [[x1, z1], [x0, z1], [x0, z0], [x1, z0]].forEach(([cx, cz], k) => { for (let i = 0; i < 3; i++) { const p = j => [cx + Math.cos((k + j / 3) * Math.PI / 2) * r, y, cz + Math.sin((k + j / 3) * Math.PI / 2) * r]; quad('ao', [[cx, y, cz], p(i + 1), p(i), p(i)], [[0, .5], [1, .5], [1, .5], [1, .5]], c, [0, 1, 0]); } });
}
// A boulder that fills its box: rounded cube with facets, never outside the collision
function boulder(b) {
  const N = 6, w = b.x1 - b.x0, h = b.y1 - b.y0, d = b.z1 - b.z0, ox = rnd() * 9, t = batch('rock');
  const at = (p) => { const l = Math.pow(p.reduce((s, v) => s + Math.pow(Math.abs(v), 7), 0), 1 / 7), q = p.map(v => v / l), k = .965 + .035 * Math.sin(q[0] * 3.1 + ox) * Math.cos(q[2] * 3.7 + ox * 2) + .02 * Math.sin(q[1] * 6 + q[0] * 4 + ox); return [(b.x0 + b.x1) / 2 + q[0] * k * w / 2, q[1] < -.6 ? b.y0 : b.y0 + (q[1] * k + 1) / 2 * h, (b.z0 + b.z1) / 2 + q[2] * k * d / 2]; };
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const p = (u, v) => { const r = [0, 0, 0]; r[a] = s; r[(a + 1) % 3] = u / N * 2 - 1; r[(a + 2) % 3] = v / N * 2 - 1; return at(r); };
    let P = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)]; if (s < 0) P = P.reverse();
    const c = P.map(q => { const v = (.72 + .28 * Math.min(1, (q[1] - b.y0) / .9)) * (.97 + .06 * Math.sin(q[0] * 5 + q[2] * 3)); return [v, v, v * .98]; });
    for (const T3 of [[0, 1, 2], [0, 2, 3]]) { const A = T3.map(k => P[k]); let n = cross(sub(A[1], A[0]), sub(A[2], A[0])); const l = Math.hypot(...n) || 1; n = n.map(v => v / l); const ax = n.map(Math.abs), m = ax.indexOf(Math.max(...ax)); T3.forEach((k, e) => { const q = A[e]; t.p.push(...q); t.n.push(...n); t.u.push((m === 0 ? q[2] : q[0]) / 1.7, (m === 1 ? q[2] : q[1]) / 1.7); t.c.push(...c[k]); }); }
  }
}
// Leafy skin on clipped hedges: small sprays lying almost flat on each face
function skin(b) {
  const f = (o, u, v, n, U, V) => { const cnt = Math.round(U * V * 5); for (let i = 0; i < cnt; i++) { const s = rr(.2, .3), a = rr(s * .6, U - s * .6), c = rr(s * .6, V - s * .6), t = rnd() * 6.28, d = .012, C = [0, 1, 2].map(k => o[k] + u[k] * a + v[k] * c + n[k] * d), e = (x, y) => [0, 1, 2].map(k => C[k] + (u[k] * (x * Math.cos(t) - y * Math.sin(t)) + v[k] * (x * Math.sin(t) + y * Math.cos(t))) * s + n[k] * .025 * (x + 1)), g = rr(.8, 1.12); quad('spray', [e(-1, -1), e(1, -1), e(1, 1), e(-1, 1)], UV1, [g, g, g], n); } };
  const { x0, x1, y0, y1, z0, z1 } = b, w = x1 - x0, h = y1 - y0, d = z1 - z0;
  f([x0, y0, z1], [1, 0, 0], [0, 1, 0], [0, 0, 1], w, h); f([x1, y0, z0], [-1, 0, 0], [0, 1, 0], [0, 0, -1], w, h); f([x1, y0, z1], [0, 0, -1], [0, 1, 0], [1, 0, 0], d, h); f([x0, y0, z0], [0, 0, 1], [0, 1, 0], [-1, 0, 0], d, h); f([x0, y1, z1], [1, 0, 0], [0, 0, -1], [0, 1, 0], w, d);
}
// Wedge: sloped top, one tall face at the high end, two triangle sides
// tint for the light plaster texture: brings the finished colour out as asked
const hue = hex => lin(hex).map(v => v / .44);
function drawRamp(b) {
  const { x0, x1, z0, z1, y1 } = b, k = b.ramp, h = (x, z) => G.P.topOf(b, x, z, 0), P = (x, z) => [x, h(x, z) + .006, z], m = b.top || 'paving';
  quad(m, [P(x0, z1), P(x1, z1), P(x1, z0), P(x0, z0)], [[x0 / 3, -z1 / 3], [x1 / 3, -z1 / 3], [x1 / 3, -z0 / 3], [x0 / 3, -z0 / 3]], m === 'turf' ? [.6, .66, .6] : b.tile ? lin(b.tile).map(v => v * 2.2) : WHITE);
  const side = (a, c, n) => quad(b.side || 'stone', [[a[0], b.y0, a[1]], [c[0], b.y0, c[1]], [c[0], h(...c), c[1]], [a[0], h(...a), a[1]]], [a, c, c, a].map((q, i) => [(n[0] ? q[1] : q[0]) / 3.4, (i > 1 ? h(...q) : b.y0) / 3.4]), b.tint ? hue(b.tint) : WHITE, n);
  side([x0, z1], [x1, z1], [0, 0, 1]); side([x1, z0], [x0, z0], [0, 0, -1]); side([x1, z1], [x1, z0], [1, 0, 0]); side([x0, z0], [x0, z1], [-1, 0, 0]);
}
function drawBox(b, _, list = [b]) {
  const { x0, y0, z0, x1, y1, z1 } = b; if (b.mat === 'ground' || b.mat === 'line') return; if (b.ramp) return drawRamp(b);
  if (y1 > y0 + .3 && y0 < 1.3 && !b.rise && b.mat !== 'trunk') { const k = b.mat === 'rock' ? .09 : 0, w = (x1 - x0) * k, d = (z1 - z0) * k; shade({ x0: x0 + w, x1: x1 - w, z0: z0 + d, z1: z1 - d, y0, y1 }); }
  if (b.mat === 'rock') return boulder(b);
  if (b.mat === 'trunk') return;
  if (b.mat === 'barrel') { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, N = 10, ring = (r0, r1, a, c, col) => { for (let i = 0; i < N; i++) { const p = k => [Math.cos(k / N * 6.2832), Math.sin(k / N * 6.2832)], [ax, az] = p(i + 1), [bx2, bz] = p(i); quad('wood', [[cx + ax * r0, a, cz + az * r0], [cx + bx2 * r0, a, cz + bz * r0], [cx + bx2 * r1, c, cz + bz * r1], [cx + ax * r1, c, cz + az * r1]], [[a, i / N], [a, (i + 1) / N], [c, (i + 1) / N], [c, i / N]], col); } }, W3 = [.85, .85, .85], K3 = [.2, .2, .22];
    ring(.3, .37, y0, y0 + .2, W3); ring(.385, .385, y0 + .2, y0 + .27, K3); ring(.37, .39, y0 + .2, y0 + .48, W3); ring(.39, .37, y0 + .48, y0 + .74, W3); ring(.385, .385, y0 + .7, y0 + .77, K3); ring(.37, .31, y0 + .74, y1, W3); ring(.31, .001, y1 - .03, y1 - .03, [1.1, 1.1, 1.1]); return; }
  const free = freeEdges(b, list), top = b.rise ? [KEY(0, -1, 1, 1), KEY(0, 1, 1, 1), KEY(1, 1, 2, -1), KEY(1, 1, 2, 1)].map(k => free.has(k)) : null;
  if (b.mat === 'crate') return rounded('crate', x0, y0, z0, x1, y1, z1, pick([[1, 1, 1], [.9, .9, .92], [1, .96, .9]]), free, .07, true);
  if (b.mat === 'timber') { rounded('timber', x0, y0, z0, x1, y1 - .08, z1, [.85, .85, .85], free, .08); return rounded('timber', x0 - .04, y1 - .1, z0 - .04, x1 + .04, y1, z1 + .04, WHITE, ALL, .04); }
  if (b.mat === 'hedge') { rounded('hedge', x0, y0, z0, x1, y1, z1, WHITE, free, .22); return skin(b); }
  const m = b.mat, big = b.rise || b.tall || !b.plain ? .16 : .1; rounded(m, x0, y0, z0, x1, y1, z1, b.tint ? hue(b.tint) : WHITE, free, big);
  if (b.bed) { rounded('plain', x0 - .07, y1 - .2, z0 - .07, x1 + .07, y1 + .004, z1 + .07, [.95, .94, .9], ALL, .07); quad('turf', [[x0 + .2, y1 + .012, z1 - .2], [x1 - .2, y1 + .012, z1 - .2], [x1 - .2, y1 + .012, z0 + .2], [x0 + .2, y1 + .012, z0 + .2]], [[x0 / 3, -z1 / 3], [x1 / 3, -z1 / 3], [x1 / 3, -z0 / 3], [x0 / 3, -z0 / 3]], WHITE); }
  else if (b.rise) { const r = Math.min(big, .3 * Math.min(x1 - x0, y1 - y0, z1 - z0)), a = x0 + (top[0] ? r : 0), c = x1 - (top[1] ? r : 0), d = z0 + (top[2] ? r : 0), e = z1 - (top[3] ? r : 0); quad(b.top || 'paving', [[a, y1 + .004, e], [c, y1 + .004, e], [c, y1 + .004, d], [a, y1 + .004, d]], [[x0 / 3, -z1 / 3], [x1 / 3, -z1 / 3], [x1 / 3, -z0 / 3], [x0 / 3, -z0 / 3]], b.top === 'turf' ? [.68, .74, .68] : WHITE); }
  else if (!b.plain && y1 > 2.6) rounded('plain', x0 - .06, y1 - .16, z0 - .06, x1 + .06, y1 + .004, z1 + .06, [.92, .92, .9], ALL, .06);
}

/* ---------------------------------------------------------------- nature */
const smooth = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
const hill = (x, z) => { const d = Math.max(Math.abs(x) - EX - 3, Math.abs(z) - EZ - 3, 0); return smooth(2, 105, d) * (11 + 7 * Math.sin(x * .031 + 1) * Math.cos(z * .037) + 5 * Math.sin(x * .06 - z * .045)) + smooth(0, 20, d) * .9 * (1 + Math.sin(x * .13) * Math.sin(z * .15)); };
function geoOf(list) { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['p', 'position', 3], ['n', 'normal', 3], ['u', 'uv', 2], ['c', 'color', 3]]) g.setAttribute(a, new THREE.Float32BufferAttribute(list[k], s)); return g; }
// Unit tree, all plain boxes: 4.7 m clear trunk, stepped crown up to ~8.6 m.
function makeTree() {
  const G0 = { p: [], n: [], u: [], c: [] }, F = [[[1, 0, 0], .82], [[-1, 0, 0], .74], [[0, 1, 0], 1.12], [[0, -1, 0], .55], [[0, 0, 1], .88], [[0, 0, -1], .78]];
  const block = (w, h, d, x, y, z, col) => { // rounded like everything else, lit from above by its colours
    const keep = batches.tree; delete batches.tree; rounded('tree', x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2, WHITE, ALL, w > 1 ? .26 : .07); const g = batches.tree; if (keep) batches.tree = keep; else delete batches.tree;
    G0.p.push(...g.p); G0.n.push(...g.n); G0.u.push(...g.u); for (let i = 0; i < g.n.length; i += 3) { let k = 0; for (const [q, v] of F) k += v * Math.max(0, q[0] * g.n[i] + q[1] * g.n[i + 1] + q[2] * g.n[i + 2]); G0.c.push(col[0] * k, col[1] * k, col[2] * k); } };
  block(.38, 5.2, .38, 0, 2.6, 0, [.13, .085, .05]);
  block(3.5, 1.5, 3.5, 0, 5.5, 0, [.1, .19, .055]); block(2.5, 1.3, 2.5, .15, 6.9, -.1, [.12, .225, .065]); block(1.3, 1, 1.3, -.05, 8.05, .05, [.145, .26, .075]);
  return geoOf(G0);
}

function build(scene) {
  for (const k in batches) delete batches[k];
  seed = 11; B.forEach(drawBox); for (const [m, x0, y0, z0, x1, y1, z1, hex] of deco) { const c = m === 'plain' ? hue(hex) : m === 'slate' ? lin(hex).map(v => v * 1.7) : m === 'stone' ? WHITE : lin(hex).map(v => v * 3), s = Math.min(x1 - x0, y1 - y0, z1 - z0); s >= .09 ? rounded(m, x0, y0, z0, x1, y1, z1, c, ALL, .08) : bx(m, x0, y0, z0, x1, y1, z1, c); }
  const t = {}; for (const k in T) if (k !== 'bark' && k !== 'leaves') t[k] = T[k]();
  const lam = (map, o) => new THREE.MeshLambertMaterial(Object.assign({ map, vertexColors: true }, o));
  // Lambert lights the back of a card with the flipped normal; use the front value on both sides so crowns shade as one volume
  const oneSide = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace(/gl_FrontFacing/g, 'true'); }; return m; };
  const mats = {
    concrete: lam(t.concrete), wood: lam(t.wood), slate: lam(t.slate), plain: lam(t.plain), stone: lam(t.stone), rock: lam(t.rock), timber: lam(t.timber), crate: lam(t.crate), hedge: lam(t.hedge), turf: lam(t.grass), paving: lam(t.gravel),
    ao: new THREE.MeshBasicMaterial({ map: t.ao, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };
  const root = new THREE.Group(); root.name = 'map';
  for (const k in batches) { if (!mats[k]) continue; const m = new THREE.Mesh(geoOf(batches[k]), mats[k]); m.name = 'map-' + k; m.castShadow = !['ao', 'turf', 'paving', 'spray'].includes(k); m.receiveShadow = k !== 'ao'; m.renderOrder = k === 'ao' ? 2 : 0; root.add(m); }

  // Ground: grass and gravel blended by the path mask; continues outside as hills
  const mc = pathMask(), mask = new THREE.CanvasTexture(mc), mpx = mc.getContext('2d').getImageData(0, 0, MW, MH).data;
  const onPath = (x, z) => mpx[(Math.floor(MZ(z)) * MW + Math.floor(MX(x))) * 4] / 255;
  const gg = new THREE.PlaneGeometry(300, 300, 56, 56); gg.rotateX(-Math.PI / 2);
  { const p = gg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, hill(p.getX(i), p.getZ(i))); gg.computeVertexNormals(); }
  const gm = new THREE.MeshLambertMaterial({ map: t.grass });
  gm.onBeforeCompile = s => {
    s.uniforms.gravel = { value: t.gravel }; s.uniforms.mask = { value: mask };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vP; uniform sampler2D gravel,mask;').replace('#include <map_fragment>', `
      #ifdef LOW
      float m=0.; if(abs(vP.x)<${PX}.&&abs(vP.y)<${PZ}.) m=texture2D(mask,vec2((vP.x+${PX}.)/${PX * 2}.,1.-(vP.y+${PZ}.)/${PZ * 2}.)).r;
      diffuseColor.rgb=mix(vec3(.115,.2,.055),vec3(.36,.29,.19),smoothstep(.3,.6,m));
      #else
      vec3 ga=sRGBToLinear(texture2D(map,vP/3.1)).rgb, gr=sRGBToLinear(texture2D(gravel,vP/2.7)).rgb;
      float big=texture2D(map,vP/31.).g;
      big*=1.6; vec3 gs=ga*(.45+.8*big); gs=mix(gs,gs*vec3(1.22,1.1,.82),smoothstep(.66,.8,big)*.6);
      gs=mix(vec3(dot(gs,vec3(.3,.6,.1))),gs,.72); gs*=.96; float m=0.; if(abs(vP.x)<${PX}.&&abs(vP.y)<${PZ}.) m=texture2D(mask,vec2((vP.x+${PX}.)/${PX * 2}.,1.-(vP.y+${PZ}.)/${PZ * 2}.)).r;
      float e=smoothstep(.36,.62,m+(gr.g-.27)*.7+(ga.g-.16)*-.9);
      vec3 dry=mix(gs,gr*vec3(.66,.6,.5),.55);
      diffuseColor.rgb*=mix(mix(gs,dry,smoothstep(.12,.42,m)),gr*(.86+.25*big),e);
      #endif
`);
  };
  const ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; root.add(ground);

  // Trees: near ones cast shadows, the outer belt does not
  const D = new THREE.Object3D(), wood = new THREE.MeshLambertMaterial({ vertexColors: true }), shape = makeTree();
  const plant = (list, near) => { const im = new THREE.InstancedMesh(shape, wood, list.length); im.frustumCulled = false; im.castShadow = near; list.forEach(([x, y, z, s, r], i) => { D.position.set(x, y, z); D.rotation.set(0, r, 0); D.scale.setScalar(s); D.updateMatrix(); im.setMatrixAt(i, D.matrix); im.setColorAt(i, new THREE.Color().setRGB(rr(.9, 1.12), rr(.9, 1.1), rr(.8, 1))); }); root.add(im); };
  const belt = []; for (let i = 0; i < 90; i++) { // loose belt outside the walls, thicker further out
    const a = i * 2.39996, q = Math.pow(rnd(), 1.5) * 55, dx = Math.cos(a), dz = Math.sin(a), k = 1 / Math.max(Math.abs(dx) / (EX + 4.5), Math.abs(dz) / (EZ + 4.5)) + q, x = dx * k + rr(-1, 1), z = dz * k + rr(-1, 1);
    belt.push([x, hill(x, z) - .1, z, rr(.95, 1.45), rnd() * 6.3]);
  }
  plant(trees.map(([x, y, z, s]) => [x, y, z, s, 0]), true); plant(belt, false);

  // Mown grass edge: ankle-low tufts, kept off paths and out of solids
  const bg = { p: [], n: [], u: [], c: [] }; for (let i = 0; i < 6; i++) { const a = i * 1.05 + rr(-.3, .3), r = rr(.01, .07), x = Math.cos(a * 3) * r, z = Math.sin(a * 3) * r, w = .011, h = rr(.6, 1) * .11, lx = rr(-.04, .04), lz = rr(-.04, .04); bg.p.push(x - Math.cos(a) * w, 0, z - Math.sin(a) * w, x + Math.cos(a) * w, 0, z + Math.sin(a) * w, x + lx, h, z + lz); bg.n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); bg.u.push(0, 0, 0, 0, 0, 0); bg.c.push(.115, .15, .055, .115, .15, .055, .2, .245, .105); }
  const spots = []; for (let i = 0; i < 26000 && spots.length < 1200; i++) { const x = rr(.1 - EX, EX - .1), z = rr(.1 - EZ, EZ - .1); if (onPath(x, z) > .22 || Math.sin(x * .9 + 2) * Math.cos(z * 1.1) + rnd() < .15) continue; if (B.some(b => b.mat !== 'ground' && b.y0 < .1 && x > b.x0 - .04 && x < b.x1 + .04 && z > b.z0 - .04 && z < b.z1 + .04)) continue; spots.push([x, z]); }
  const tufts = new THREE.InstancedMesh(geoOf(bg), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), spots.length); oneSide(tufts.material); tufts.receiveShadow = true; tufts.frustumCulled = false;
  spots.forEach(([x, z], i) => { D.position.set(x, 0, z); D.rotation.set(0, rnd() * 6.3, 0); const s = rr(.8, 1.35); D.scale.set(s, rr(.6, 1.15), s); D.updateMatrix(); tufts.setMatrixAt(i, D.matrix); }); root.add(tufts);

  // Sky, haze, light
  const sky = new THREE.Mesh(new THREE.SphereGeometry(230, 40, 24), new THREE.MeshBasicMaterial({ map: t.sky, side: THREE.BackSide, fog: false, depthWrite: false })); sky.renderOrder = -10; root.add(sky);
  scene.background = color(0xcddbe3); scene.fog = new THREE.Fog(color(0xc6d6e0), 30, 210);
  const sun = new THREE.DirectionalLight(color(0xfff3e0), 1.5), hemi = new THREE.HemisphereLight(color(0xd3e2f0), color(0x9a987c), .78);
  sun.position.set(SUN.x * 1.6, SUN.y * 1.6, SUN.z * 1.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  const sc = sun.shadow.camera; sc.left = -29; sc.right = 29; sc.top = 24; sc.bottom = -24; sc.near = 5; sc.far = 90; root.add(sun, sun.target, hemi);
  scene.add(root); root.traverse(o => { if (o.isMesh) { o.updateMatrix(); o.matrixAutoUpdate = false; } });
  // Low: every surface keeps its texture (cheap), but the ground is plain and there are no tufts, contact shading, clouds or far trees
  const gone = root.children.filter(o => o.name === 'map-ao' || o === tufts || o === sky), far = root.children.filter(o => o.isInstancedMesh && o !== tufts && o.count === belt.length)[0];
  // Training course: its own pieces with the same surfaces, far below-ground grass around it, shown instead of the park
  let hidden = null;
  function piece(list) { for (const k in batches) delete batches[k]; list.forEach(drawBox); const g = new THREE.Group(); for (const k in batches) if (mats[k] && k !== 'ao') { const m = new THREE.Mesh(geoOf(batches[k]), mats[k]); m.castShadow = m.receiveShadow = true; g.add(m); } return g; }
  function course(C) {
    const g = new THREE.Group(), gate = {}, all = C.MAP.boxes; g.add(piece(all.filter(b => !b.gate)));
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(460, 460).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: new THREE.Color(.115, .2, .055) })); grass.position.set(0, -5, -115); g.add(grass);
    const water = new THREE.MeshLambertMaterial({ color: color(0x3f8fb0), emissive: color(0x123a4a) }); for (const [a, b] of C.pits) { const w = new THREE.Mesh(new THREE.PlaneGeometry(6.4, b - a).rotateX(-Math.PI / 2), water); w.position.set(0, -1.7, -(a + b) / 2); g.add(w); }
    const T2 = []; for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1; T2.push([s * (C.wide ? rr(25, 50) : rr(13, 42)), -5, 8 - i * 5.8 + rr(-2, 2), rr(1.2, 1.9), rnd() * 6.3]); }
    const im = new THREE.InstancedMesh(shape, wood, T2.length); im.frustumCulled = false; T2.forEach(([x, y, z, s, r], i) => { D.position.set(x, y, z); D.rotation.set(0, r, 0); D.scale.setScalar(s); D.updateMatrix(); im.setMatrixAt(i, D.matrix); im.setColorAt(i, new THREE.Color(1, 1, 1)); }); g.add(im);
    for (const id in C.gates) { const b = C.gates[id]; if (b.line) { const m = new THREE.Mesh(new THREE.PlaneGeometry(b.x1 - b.x0, .16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e5482f' })); m.position.set(0, .025, b.z1); m.line = true; gate[id] = m; g.add(m); continue; } const p = piece([b]), lamp = new THREE.Mesh(new THREE.BoxGeometry(b.x1 - b.x0 - .6, .18, b.z1 - b.z0 + .06), new THREE.MeshBasicMaterial({ color: '#e5482f' })); lamp.position.set(0, b.y1 * .6, (b.z0 + b.z1) / 2); p.add(lamp); p.lamp = lamp; p.h = b.y1; gate[id] = p; g.add(p); }
    for (const s of C.signs) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w || 6, (s.w || 6) / 7.5), new THREE.MeshBasicMaterial({ transparent: true, map: tex(1024, 136, (c, w, h) => { c.font = '800 108px "Saira Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 16; c.strokeStyle = '#2a190c'; c.strokeText(s.text, w / 2, h / 2 + 6); c.fillStyle = '#fff3d6'; c.fillText(s.text, w / 2, h / 2 + 6); }, false) })); m.position.set(s.x || 0, s.y + .45, s.z + .115); g.add(m); }
    if (C.target) { const m = new THREE.Mesh(new THREE.RingGeometry(C.target.r - .3, C.target.r, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e5482f' })), d = new THREE.Mesh(new THREE.CircleGeometry(.6, 28).rotateX(-Math.PI / 2), m.material); m.position.set(0, .03, C.target.z); d.position.copy(m.position); g.add(m, d); }
    if (C.thin) { const b = C.thin, m = new THREE.Mesh(new THREE.CircleGeometry(.42, 32), new THREE.MeshBasicMaterial({ transparent: true, map: tex(128, 128, (c, w) => { for (const [r, f] of [[62, '#f4efe2'], [48, '#d8452e'], [32, '#f4efe2'], [16, '#d8452e']]) { c.fillStyle = f; c.beginPath(); c.arc(w / 2, w / 2, r, 0, 7); c.fill(); } }, false) })); m.position.set(0, .72, b.z1 + .012); g.add(m); }
    g.visible = false; scene.add(g);
    return { group: g,
      show(on) { g.visible = on; if (on && !hidden) { hidden = root.children.filter(o => o.isMesh && o !== sky && o.visible); hidden.forEach(o => o.visible = false); for (const id in gate) this.gate(id, 0); } else if (!on && hidden) { hidden.forEach(o => o.visible = true); hidden = null; sun.position.z = SUN.z * 1.6; sun.target.position.z = 0; } },
      gate(id, k) { const p = gate[id]; if (p.line) { p.visible = !k; return; } p.position.y = -k * (p.h + .1); p.visible = k < 1; p.lamp.material.color.set(k ? '#5fe06a' : '#e5482f'); },
      follow(z) { sun.position.z = SUN.z * 1.6 + z; sun.target.position.z = z; } };
  }
  return { group: root, sun, course,
  // shadows are only worked out around the player, moved along in steps so their edges stay still
  update(dt, T, x = 0, z = 0) { if (hidden) return; const X = Math.round(x / 4) * 4, Z = Math.round(z / 4) * 4; if (X === sun.target.position.x && Z === sun.target.position.z) return; sun.position.set(SUN.x * 1.6 + X, SUN.y * 1.6, SUN.z * 1.6 + Z); sun.target.position.set(X, 0, Z); sun.updateMatrix(); sun.target.updateMatrix(); sun.updateMatrixWorld(true); sun.target.updateMatrixWorld(true); }, quality(low) {
    for (const k in t) if (t[k] && t[k].isTexture && t[k].anisotropy !== (low ? 1 : 4)) { t[k].anisotropy = low ? 1 : 4; t[k].needsUpdate = true; }
    if (hidden) { hidden = hidden.filter(o => !gone.includes(o)); if (!low) hidden.push(...gone.filter(o => o !== sky)); sky.visible = !low; } else gone.forEach(o => o.visible = !low); far.count = low ? 38 : belt.length;
    gm.map = t.grass; gm.defines = low ? { LOW: 1 } : {}; gm.needsUpdate = true;
  } };
}

G.MAP = { name: 'Woodyville', bounds: { x0: -EX, x1: EX, z0: -EZ, z1: EZ }, boxes: B, spawns, zones, callouts, build };
}
