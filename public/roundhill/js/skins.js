// Gun skins: the catalogue, boxes bought with points from playing (never money), and special skins unlocked with a code made for one username.
// A look is 28 bytes: 8 part colours, a second colour, then shape, pattern and glow. Written as text that is 38 characters, which is all other players are sent.
window.G = window.G || {};
{
// ---- the switch: false = boxes stay shut and everyone has the default gun, except for special skins. Points are saved up meanwhile ----
const OPEN = !!(window.ROOM_CONF && window.ROOM_CONF.skins) || false;
const KEY = 'woodyville-skins', PRICE = 100, PITY = 10, LOOK_RE = /^[\w-]{38}$/, PATTERNS = 3; // plain, fade, patches
const RARITY = { common: { name: 'Common', odds: 60, back: 20, hex: '#8a949c' }, rare: { name: 'Rare', odds: 27, back: 40, hex: '#2f7fd6' }, epic: { name: 'Epic', odds: 10, back: 80, hex: '#a34fd8' }, legendary: { name: 'Legendary', odds: 3, back: 200, hex: '#e8a300' } };
const h = n => '#' + n.toString(16).padStart(6, '0');
// id, name, rarity, eight colours, second colour, pattern, glow 0 to 15
const CAT = [
  ['oak', 'Oak Grain', 'common', 0x7a5230, 0x9a6b3e, 0x4a2f1a, 0x6a7078, 0x2a1c12, 0xb9a88c, 0x3a2615, 0xffb060, 0, 0, 6], ['ash', 'Ash Grey', 'common', 0x8c9196, 0xa9aeb3, 0x5a6066, 0x6a7078, 0x3a3e42, 0xd0d4d8, 0x2e3134, 0xffffff, 0, 0, 4],
  ['moss', 'Moss Bank', 'common', 0x4d5b34, 0x66774a, 0x2f3a20, 0x6a7078, 0x1f2616, 0xa5ab8f, 0x2b3320, 0xc8f060, 0x6a5a38, 2, 5], ['rust', 'Old Rust', 'common', 0x7c4326, 0x9c5a34, 0x4a5a5c, 0x6e6660, 0x2c1a12, 0xb08a70, 0x2a1c16, 0xffa040, 0x4d3a30, 2, 5],
  ['sand', 'Sandbank', 'common', 0xb79f73, 0xcdb88c, 0x7a6540, 0x7a776e, 0x4a3f2a, 0xe6dcc0, 0x5a4a30, 0xffe0a0, 0, 0, 4], ['slate', 'Slate Roof', 'common', 0x4a5762, 0x5e6d79, 0x2e3942, 0x7a868f, 0x1d242a, 0xa9b6bf, 0x22292f, 0x9fd8ff, 0, 0, 5],
  ['brick', 'Brick Lane', 'common', 0x8f4a38, 0xa85d48, 0xd8cdb8, 0x6a7078, 0x3a1f18, 0xcbbfa8, 0x2a1a16, 0xffd0a0, 0xb8705a, 2, 4], ['river', 'Riverbed', 'common', 0x3f6a70, 0x55868c, 0x2a474c, 0x7f8a8a, 0x1a2c30, 0xb0c4c4, 0x223438, 0x8ff0f0, 0, 0, 5],
  ['sunset', 'Sunset Fade', 'rare', 0xe8623a, 0xf08a4a, 0x5a2a6a, 0x8a6a70, 0x3a1f3a, 0xffd0a0, 0x2a1830, 0xffe060, 0x6a2f8a, 1, 9], ['berry', 'Blueberry', 'rare', 0x2c3f8f, 0x4a63c0, 0x8fb0ff, 0x6a7090, 0x161f48, 0xc4d2ff, 0x1a2350, 0x80c8ff, 0x6a3fa0, 1, 8],
  ['mint', 'Mint Chip', 'rare', 0x9fe0c4, 0xc4f2e0, 0x4a2f22, 0x8fa8a0, 0x4a2f22, 0xf4fff8, 0x3a241a, 0x60ffc0, 0x5a3a2a, 2, 7], ['bee', 'Bumblebee', 'rare', 0xe8b41c, 0xf5cf4a, 0x1a1a1a, 0x5a5a5a, 0x141414, 0xfff0b0, 0x1a1a1a, 0xffe030, 0x1c1c1c, 2, 8],
  ['cherry', 'Cherry Soda', 'rare', 0xa81838, 0xd03a58, 0xffe8ec, 0x8a6a70, 0x3a0a16, 0xffd4dc, 0x2a0810, 0xff80a0, 0, 0, 9], ['moth', 'Night Moth', 'rare', 0x2a2438, 0x40385a, 0xb9a0e8, 0x5a5470, 0x14101e, 0x9a8fc0, 0x1a1626, 0xd0a0ff, 0x6a5a48, 1, 8],
  ['pine', 'Neon Pine', 'epic', 0x0f2a20, 0x17402f, 0x38f090, 0x2f5a48, 0x081510, 0x90ffc8, 0x0a1a14, 0x40ff90, 0x1f6a48, 1, 14], ['lava', 'Lava Crust', 'epic', 0x1f1614, 0x33221e, 0xff6a1a, 0x4a3a36, 0x100a08, 0x8a5a48, 0x160e0c, 0xff7a20, 0xd83a10, 2, 15],
  ['frost', 'Frostbite', 'epic', 0xcfeaf8, 0xe8f7ff, 0x4aa8e0, 0x9ab8c8, 0x3a6a88, 0xffffff, 0x2a4a60, 0x70e0ff, 0x5aa0e8, 1, 14], ['grape', 'Grape Storm', 'epic', 0x4a1a78, 0x6a2fa8, 0xe8ff50, 0x6a5a88, 0x200a38, 0xd0b0ff, 0x240e3c, 0xe0ff40, 0x1a3aa0, 1, 14],
  ['solar', 'Solar Crown', 'legendary', 0xd89a10, 0xffcc3a, 0xfff6d0, 0xb88a28, 0x5a3a08, 0xfff0a8, 0x3a2408, 0xfff080, 0xff7a1a, 1, 15], ['aurora', 'Aurora', 'legendary', 0x18a088, 0x30d8a8, 0xff70d0, 0x5a88b0, 0x102a48, 0xc0fff0, 0x142038, 0x80ffe0, 0x9a40e8, 1, 15], ['orchid', 'Void Orchid', 'legendary', 0x0c0a12, 0x1a1428, 0xff30a8, 0x3a3050, 0x050408, 0xffa8e0, 0x0c0814, 0xff50c0, 0x6a10a0, 2, 15],
].map(([id, name, rarity, ...v]) => ({ id, name, rarity, look: pack({ c: v.slice(0, 8), two: v[8], pat: v[9], glow: v[10] }) }));
// Special skins: never in boxes. lock = SHA-256 of "CODE|username", so neither the code nor who it fits can be read from here
const SPECIAL = [{ id: 'sunset-guard', name: 'Sunset Guard', rarity: 'special', lock: '761dfeb73c9f1a70e2570735893e6ea9dade8f9069dd68dbf76ebd5f6f58a3d4', look: pack({ c: [0xf0683a, 0xf7934a, 0x4a1f66, 0x7a4a78, 0x2c1238, 0xffd27a, 0x5a2470, 0xffe27a], two: 0x7a2a9a, pat: 1, glow: 13, shape: 1 }) },
  { id: 'onyx-line', name: 'Onyx Line', rarity: 'special', lock: 'a30655b262ed04e92fb2355f084ac25648db0893da0ca00522c95da71a46e482', look: pack({ c: [0x1d1e21, 0x282a2e, 0x1d1e21, 0x3c3f44, 0x101113, 0x565a60, 0x151618, 0x2fa3bd], two: 0x94979d, pat: 0, glow: 2, shape: 2 }) }];
const byId = new Map([...CAT, ...SPECIAL].map(s => [s.id, s])), KINDS = { ...RARITY, special: { name: 'Special', hex: '#e0457b' } };
function pack({ c, two, pat, glow, shape = 0 }) { const b = []; for (const n of [...c, two]) b.push(n >> 16 & 255, n >> 8 & 255, n & 255); b.push(shape << 6 | pat << 4 | glow); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unpack(t) {
  if (typeof t !== 'string' || !LOOK_RE.test(t)) return null; let b; try { b = Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0)); } catch { return null; }
  if (b.length !== 28 || b[27] >> 6 > 2 || (b[27] >> 4 & 3) >= PATTERNS) return null; const n = [...Array(9)].map((_, i) => b[i * 3] << 16 | b[i * 3 + 1] << 8 | b[i * 3 + 2]); return { c: n.slice(0, 8), two: n[8], pat: b[27] >> 4 & 3, shape: b[27] >> 6, glow: b[27] & 15 };
}
const S = { c: 0, o: [], e: '', n: 0 }, subs = [], tell = () => subs.forEach(f => f());
const whole = (v, m) => Number.isInteger(v) && v >= 0 && v <= m ? v : 0;
function take(d) { if (!d || typeof d !== 'object') return; S.c = whole(d.c, 1e6); S.n = whole(d.n, PITY); S.o = [...new Set(Array.isArray(d.o) ? d.o.filter(i => byId.has(i)) : [])]; S.e = typeof d.e === 'string' ? d.e : ''; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} tell(); };
try { take(JSON.parse(localStorage.getItem(KEY))); } catch {}
const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
const mine = () => [{ id: '', name: 'Night Freighter', look: '' }, ...(OPEN ? CAT : []).filter(s => S.o.includes(s.id)), ...SPECIAL.filter(s => S.o.includes(s.id))]; // only what can be worn right now
function open() {
  if (!OPEN || S.c < PRICE) return null; S.c -= PRICE; S.n++; let r = rnd() * 100, rarity = 'common'; for (const k in RARITY) { if (r < RARITY[k].odds) { rarity = k; break; } r -= RARITY[k].odds; }
  if (S.n >= PITY && (rarity === 'common' || rarity === 'rare')) rarity = rnd() < .25 ? 'legendary' : 'epic'; if (rarity === 'epic' || rarity === 'legendary') S.n = 0;
  const pool = CAT.filter(s => s.rarity === rarity), skin = pool[rnd() * pool.length | 0], dup = S.o.includes(skin.id); if (dup) S.c += RARITY[rarity].back; else S.o.push(skin.id); save(); return { skin, dup, back: dup ? RARITY[rarity].back : 0 };
}
G.Skins = {
  OPEN, PRICE, PITY, CAT, SPECIAL, RARITY, S, pack, unpack, mine, open, on: f => subs.push(f),
  valid: t => typeof t === 'string' && (OPEN ? CAT.concat(SPECIAL) : SPECIAL).some(s => s.look === t) ? t : '',
  // does this look have its own gun shape and a deeper shot?
  shaped: t => { const k = t && unpack(t); return !!k && k.shape === 1; },
  look() { if (!S.e) return ''; const s = mine().find(s => s.id === S.e); return s ? s.look : ''; },
  wear(id) { S.e = mine().some(s => s.id === id) ? id : ''; save(); },
  async redeem(text, user) {
    const code = String(text).toUpperCase().replace(/[^A-Z0-9]/g, ''), who = String(user).normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''); if (!code || !who || !crypto.subtle) return null;
    const sum = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code + '|' + who))), b => b.toString(16).padStart(2, '0')).join(''), s = SPECIAL.find(s => s.lock === sum); if (!s) return null;
    if (!S.o.includes(s.id)) S.o.push(s.id); S.e = s.id; save(); return s;
  }, earn(n) { S.c = Math.min(1e6, S.c + n); save(); },
  bundle: () => ({ c: S.c, o: S.o, e: S.e, n: S.n }), restore(d) { take(d); save(); },
};

/* ---------- the skins screen. api: { draw(look) gives a canvas of the gun, sound(name), user() the username or '' } ---------- */
G.Skins.ui = api => {
  const $ = id => document.getElementById(id), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const pic = look => { const s = api.draw(look), c = el('canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); c.setAttribute('aria-hidden', 'true'); return c; };
  const card = (s, tag) => { const c = el(tag || 'div', 'skin'), r = s.rarity && KINDS[s.rarity]; c.style.setProperty('--r', r ? r.hex : '#10161a'); c.append(pic(s.look), el('b', '', s.name), el('small', '', r ? r.name : 'Default')); return c; };
  let busy = false;
  function draw() {
    $('skcoins').textContent = $('skcoins2').textContent = S.c.toLocaleString('en-US'); $('sklocked').hidden = OPEN; $('skopen').disabled = busy || !OPEN || S.c < PRICE; $('skopen').textContent = !OPEN ? 'Boxes are not open yet' : S.c < PRICE ? `Open a box: ${PRICE - S.c} more points needed` : `Open a box for ${PRICE} points`;
    $('skpity').textContent = `Epic or better is certain within ${PITY - S.n} ${PITY - S.n === 1 ? 'box' : 'boxes'}.`;
    const own = mine(); $('skmine').replaceChildren(...own.map(s => { const c = card(s, 'button'); c.type = 'button'; const on = (own.some(o => o.id === S.e) ? S.e : '') === s.id; c.setAttribute('aria-pressed', on); c.append(el('em', '', on ? 'Using' : 'Use')); c.onclick = () => G.Skins.wear(s.id); return c; }));
    $('skall').replaceChildren(...CAT.map(s => { const c = card(s); if (!S.o.includes(s.id)) { c.classList.add('no'); c.append(el('em', '', 'Not found yet')); } else c.append(el('em', '', 'Yours')); return c; }));
  }
  $('skopen').onclick = () => {
    const got = busy ? null : open(); if (!got) return; busy = true; draw(); const strip = $('skstrip'), list = [...Array(34)].map((_, i) => { if (i === 29) return got.skin; let r = Math.random() * 100, k = 'common'; for (const q in RARITY) { if (r < RARITY[q].odds) { k = q; break; } r -= RARITY[q].odds; } const p = CAT.filter(s => s.rarity === k); return p[Math.random() * p.length | 0]; });
    strip.replaceChildren(...list.map(s => card(s))); $('skreel').hidden = false; $('skgot').textContent = ''; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, W = strip.children[1].offsetLeft - strip.children[0].offsetLeft, to = strip.children[29].offsetLeft + strip.children[29].offsetWidth * (.3 + Math.random() * .4) - $('skreel').clientWidth / 2, ms = calm ? 50 : 4200;
    strip.style.transition = 'none'; strip.style.transform = 'translateX(0)'; void strip.offsetWidth; strip.style.transition = `transform ${ms}ms cubic-bezier(.1,.75,.12,1)`; strip.style.transform = `translateX(${-to}px)`;
    let last = -1; const t0 = performance.now(), tick = () => { if (performance.now() - t0 > ms) return; const x = -new DOMMatrixReadOnly(getComputedStyle(strip).transform).m41, n = Math.floor((x + $('skreel').clientWidth / 2) / W); if (n !== last) { last = n; api.sound('ui'); } requestAnimationFrame(tick); }; if (!calm) tick();
    setTimeout(() => { busy = false; strip.children[29].classList.add('won'); $('skgot').textContent = got.dup ? `${got.skin.name}. You already have it, so you got ${got.back} points back.` : `You got ${got.skin.name}! ${RARITY[got.skin.rarity].name}.`; api.sound(got.skin.rarity === 'common' ? 'zoneMine' : 'win'); draw(); }, ms + 120);
  };
  $('skadd').onclick = async () => { const user = api.user(); if (!user) return void ($('sksaid').textContent = 'Pick your username on the menu first. Codes are made for one username.'); const s = await G.Skins.redeem($('skcode').value, user); if (s) { $('skcode').value = ''; api.sound('win'); } $('sksaid').textContent = s ? `${s.name} is yours, and it is on your gun now.` : `That code does not work for the username ${user}. Check the code and the username.`; };
  $('skcode').addEventListener('keydown', e => { if (e.key === 'Enter') $('skadd').click(); });
  $('skodds').textContent = 'Chances: ' + Object.values(RARITY).map(r => `${r.name} ${r.odds}%`).join(', ') + '.';
  $('skinsb').onclick = () => { $('skins').hidden = false; $('sksaid').textContent = ''; draw(); $('skinsx').focus(); }; $('skinsx').onclick = () => { $('skins').hidden = true; }; subs.push(() => { $('skcoins2').textContent = S.c.toLocaleString('en-US'); if (!$('skins').hidden && !busy) draw(); }); $('skcoins2').textContent = S.c.toLocaleString('en-US');
};
}
