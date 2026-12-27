'use strict';
{
const $ = i => document.getElementById(i), cv = $('cv'), ov = $('ov'), g = ov.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W, H, sc, dpr;
function size() { dpr = Math.min(devicePixelRatio || 1, 2); const w = innerWidth, h = innerHeight; ov.width = w * dpr; ov.height = h * dpr; Gfx.resize(w, h, Math.min(devicePixelRatio || 1, 1.75)); sc = Math.min(h / 720, w / 760); W = w / sc; H = h / sc; }
addEventListener('resize', size); size();

/* ---------- stato ---------- */
const KEY = 'ferry-funk-1';
let save = null; try { save = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
const fresh = () => ({ cp: -1, book: 0, walk: 0, won: 0, end: 0, verses: [], own: [], notes: [], seen: [], slots: [null, null, null, null] });
let S = Object.assign(fresh(), save || {});
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };

let state = 'title', T = 0, F = false, wipe = null, cam = { x: 0, y: 0 }, shake = 0, groove = 0, hint = '', touch = false, mt = 0, freeze = 0;
let foes = [], waves = [], shocks = [], minis = [], parts = [], pops = [], boss = null, song = null, combo = 0, comboT = 0, toggles = 0;
const p = { x: 60, y: 600, vx: 0, vy: 0, dir: 1, w: 34, h: 76, hp: 4, ground: true, on: null, coy: 0, buf: 0, inv: 0, slap: 0, cd: 0, ph: 0, hurt: 0, sx: 1, sy: 1, safe: { x: 60, y: 600 }, glide: false, held: false, jumped: false, lock: 0 };
const key = {}, beat = () => Snd.beat(), pulse = () => calm ? .3 : Math.max(0, 1 - (beat() % 1) * 2.4);
const onBeat = () => { const b = beat() % 1; return b < .24 || b > .78; };

function spawnWorld() {
  foes = LEVEL.foes.map(f => ({ ...f, dir: -1, t: rnd(f.x) * 9, dead: 0 })); waves = []; shocks = []; minis = []; parts = []; pops = []; boss = null; song = null; Snd.S.boss = false; Snd.S.song = null;
}
function place() {
  const c = S.cp >= 0 ? LEVEL.cps[S.cp] : { x: 60, y: 600 };
  Object.assign(p, { x: c.x, y: c.y, vx: 0, vy: 0, hp: 4, inv: 1, on: null, hurt: 0, lock: 0, dir: 1, safe: { x: c.x, y: c.y } }); cam.x = p.x - W * .4; cam.y = camY();
}
const camY = () => { const lim = 600 + H * (H > 900 ? .34 : .2) - H; return Math.min(lim, p.y - H * .66); };
function start(cont) {
  Snd.init(); if (!cont) { const own = S.own; S = fresh(); S.own = own; }
  spawnWorld(); place(); F = !!S.walk; groove = S.walk ? 30 : 0; Snd.S.mode = S.walk ? 'funk' : 'sad'; Snd.muffle(false); wipe = null; show(null); state = 'play';
  if (S.won) { p.x = 9800; p.safe.x = 9800; cam.x = p.x - W / 2; S.end ? 0 : openBook(true); } else if (!cont) say('intro');
  store();
}

/* ---------- interfaccia ---------- */
const SCR = ['title', 'pause', 'book', 'map'];
function show(id) { for (const s of SCR) $(s).hidden = s !== id; const pl = !id; $('corner').hidden = !pl; $('touch').hidden = !(pl && touch); if (id) $('dlg').hidden = true; }
let lines = [], after = null, typed = 0;
function say(id, cb) { if (TALK[id].length === 0) return; lines = TALK[id].slice(); after = cb; state = 'talk'; p.vx = 0; for (const k in key) key[k] = 0; $('touch').hidden = true; nextLine(); }
function nextLine() {
  if (typed < curTxt.length) { typed = curTxt.length; $('dTxt').textContent = curTxt; return; }
  const l = lines.shift(); if (!l) { $('dlg').hidden = true; curTxt = ''; typed = 0; state = 'play'; $('touch').hidden = !touch; const f = after; after = null; f && f(); return; }
  curTxt = l[1]; typed = 0; $('dWho').textContent = l[0]; $('dTxt').textContent = ''; $('dlg').hidden = false; $('dNext').focus({ preventScroll: true });
}
let curTxt = '';
$('dNext').onclick = nextLine;
$('bPlay').onclick = () => start(false);
$('bCont').onclick = () => start(true);
$('bRes').onclick = () => pause(false);
$('bPause').onclick = () => pause(true);
$('bMute').onclick = mute;
$('bQuit').onclick = title; $('bBack').onclick = title;
$('bNote').onclick = () => state === 'play' && openBook(!!S.won);
$('bMap').onclick = map;
function mute() { $('bMute').textContent = 'Audio: ' + (Snd.mute() ? 'spento' : 'acceso'); }
function pause(on) { if (on && state === 'play') { state = 'pause'; show('pause'); Snd.pause(true); $('bRes').focus(); } else if (!on && state === 'pause') { state = 'play'; show(null); Snd.pause(false); } }
function title() { Snd.pause(false); Snd.S.boss = false; Snd.S.song = null; Snd.S.mode = 'none'; state = 'title'; F = false; wipe = null; $('bCont').hidden = !(S.cp >= 0 || S.walk); show('title'); }
addEventListener('visibilitychange', () => { if (document.hidden) pause(true); });

/* taccuino */
let compose = false;
const allV = () => [...S.verses.map(i => VERSES[i]), ...S.own];
function openBook(c) {
  if (!S.book) { pop('Prima serve un taccuino', p.x, p.y - 150); return; }
  compose = c; state = 'book'; for (const k in key) key[k] = 0; show('book');
  $('bkT').textContent = c ? 'Finisci la canzone' : 'Taccuino'; $('bkP').textContent = c ? 'Tocca i versi per metterli in fila. Quattro bastano. Se fanno rima, la porta balla.' : `${S.verses.length} versi su ${VERSES.length}. Gli altri sono sparsi per Groovopoli.`;
  $('slots').hidden = $('rhyme').hidden = $('bSing').hidden = !c; $('bkL').textContent = c ? 'I tuoi versi' : 'Versi trovati'; book();
}
const tail = v => (v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z]+/g) || ['']).pop();
const rhymes = (a, b) => { const x = tail(a), y = tail(b); return x !== y && x.length > 2 && y.length > 2 && x.slice(-3) === y.slice(-3); };
function scheme(v) {
  const r = (i, j) => rhymes(v[i], v[j]);
  if (r(0, 1) && r(2, 3)) return ['Rima baciata: AABB. La porta è già commossa.', 3]; if (r(0, 2) && r(1, 3)) return ['Rima alternata: ABAB. Roba da professionisti.', 3]; if (r(0, 3) && r(1, 2)) return ['Rima incrociata: ABBA. Come quelli svedesi.', 3];
  for (let i = 0; i < 4; i++) for (let j = 0; j < i; j++) if (r(i, j)) return ['Mezza rima: due versi si abbracciano, gli altri guardano.', 2];
  return ['Versi liberi. Coraggioso.', 1];
}
function book() {
  const V = allV(); S.slots = S.slots.map(s => V.includes(s) ? s : null);
  const mk = (t, fn, on) => { const b = document.createElement('button'); b.textContent = t; b.onclick = fn; if (on) b.className = 'on'; return b; };
  $('slots').replaceChildren(...S.slots.map((s, i) => { const li = document.createElement('li'); li.append(mk(s || `Verso ${i + 1}`, () => { S.slots[i] = null; book(); }, s)); return li; }));
  $('pool').replaceChildren(...V.map(v => { const b = mk(v, () => { const i = S.slots.indexOf(null); if (compose && i >= 0) { S.slots[i] = v; book(); } }); b.disabled = compose && S.slots.includes(v); return b; }));
  if (!V.length) { const q = document.createElement('p'); q.textContent = 'Ancora niente.'; $('pool').append(q); }
  const full = S.slots.every(Boolean); $('rhyme').textContent = full ? scheme(S.slots)[0] : ''; $('bSing').disabled = !full; store();
}
$('own').onsubmit = e => { e.preventDefault(); const v = $('ownV').value.trim(); if (v && !allV().includes(v)) { S.own.push(v); $('ownV').value = ''; const i = S.slots.indexOf(null); if (compose && i >= 0) S.slots[i] = v; book(); } };
$('bClose').onclick = () => { state = 'play'; show(null); };
$('bSing').onclick = sing;
function sing() {
  show(null); $('corner').hidden = $('touch').hidden = true; state = 'song'; if (!F) toggle(true); Snd.muffle(false);
  Object.assign(p, { x: 9960, y: 600, vx: 0, vy: 0, dir: 1, ground: true, glide: false, hurt: 0, inv: 0 });
  song = { b0: Math.ceil((beat() + 2) / 4) * 4, v: S.slots.slice(), sc: scheme(S.slots), i: -1 }; Snd.warm(song.v); Snd.S.song = song.b0; Snd.mix(); song.v.forEach((l, i) => Snd.sing(l, i, song.b0 + i * 8));
}
function map() {
  state = 'map'; show('map');
  if (!$('worlds').children.length) for (const [id, n, place, d, b, c] of WORLDS) {
    const w = document.createElement('article'); w.className = 'world'; w.style.setProperty('--b', b); w.style.setProperty('--c', c);
    w.innerHTML = `<canvas data-s="${id}" aria-hidden="true"></canvas><h3>${n}</h3><p>${place}</p><p>${d}</p>` + (id === 'funk' ? '<button>Gioca la demo</button>' : '<p class="soon">In arrivo</p>'); $('worlds').append(w);
    if (id === 'funk') w.querySelector('button').onclick = () => start(S.cp >= 0 && !S.end);
  }
}

/* ---------- comandi ---------- */
const MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyX: 'slap', KeyJ: 'slap', KeyC: 'walk', KeyK: 'walk', ShiftLeft: 'walk', ShiftRight: 'walk' };
function press(k) {
  key[k] = 1; if (state !== 'play') return;
  if (k === 'jump') p.buf = .13; if (k === 'slap') slap(); if (k === 'walk') toggle();
}
function release(k) { key[k] = 0; if (k === 'jump' && p.jumped && p.vy < -280) p.vy *= .45; }
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'book') $('bClose').click(); else pause(state === 'play'); return; }
  if (e.code === 'KeyM' && !e.repeat) return mute();
  if (e.code === 'KeyN' && !e.repeat) { if (state === 'play') openBook(!!S.won); else if (state === 'book') $('bClose').click(); return; }
  if (state === 'talk' && !e.repeat && ['Space', 'Enter', 'KeyX', 'KeyJ'].includes(e.code)) { e.preventDefault(); return nextLine(); }
  const k = MAP[e.code]; if (!k || state !== 'play' || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (!e.repeat) { if (document.activeElement !== document.body) document.activeElement.blur(); press(k); }
});
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) release(k); });
addEventListener('blur', () => { for (const k in key) key[k] = 0; });
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !touch) { touch = true; if (state === 'play') $('touch').hidden = false; } }, true);
if (matchMedia('(pointer:coarse)').matches) touch = true;
for (const b of $('touch').querySelectorAll('button')) {
  const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); press(k); });
  for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => release(k)); b.addEventListener('contextmenu', e => e.preventDefault());
}

/* ---------- azioni ---------- */
const pop = (s, x, y, c = '#fff1cf') => pops.push({ s, x, y, c, t: 1.1 });
const burst = (x, y, n, cs, v = 320) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; parts.push({ x, y, vx: cos(a) * v * Math.random(), vy: sin(a) * v * Math.random() - 120, t: .5 + Math.random() * .4, r: 5 + Math.random() * 7, c: cs[i % cs.length], st: i % 3 === 0 }); } };
const HOT = ['#ffc21f', '#e5197d', '#0fb5a6', '#ff7a1a'];
function addG(n) { const o = Math.min(3, groove / 25 | 0); groove = clamp(groove + n, 0, 100); const l = Math.min(3, groove / 25 | 0); if (l !== o) { Snd.S.level = l; Snd.mix(); if (l > o) pop(['', 'Entra la chitarra', 'Entrano i fiati', 'Groove totale'][l], p.x, p.y - 170, '#ffc21f'); } }
function toggle(force) {
  if (!S.walk && !force) return; if (wipe && wipe.t < .18 && !force) return;
  F = !F; wipe = { t: 0, x: p.x, y: p.y - 45, to: F }; Snd.muffle(!F); Snd.fx(F ? 'on' : 'off'); toggles++;
  if (F) { burst(p.x, p.y - 60, 14, HOT); if (boss && boss.sh) { boss.sh = false; pop('Musica!', boss.x, boss.y - 330, '#ffc21f'); if (boss.st === 'shh') { boss.st = 'idle'; boss.t = .8; } } }
}
function slap() {
  if (!S.walk || p.cd > 0 || p.hurt > 0) return; if (!F) { pop('Senza musica niente slap', p.x, p.y - 140); p.cd = .5; return; }
  const b = onBeat(); p.slap = .16; p.cd = .27; Snd.fx('slap', b); waves.push({ x: p.x + p.dir * 30, y: p.y - 50, dir: p.dir, t: 0, big: b, hit: [] });
  if (b) { addG(5); pop('A tempo!', p.x + p.dir * 40, p.y - 130, '#ffc21f'); }
}
function hurt(dir, pit) {
  if (p.inv > 0 && !pit) return; p.hp--; p.inv = 1.6; p.hurt = .45; shake = 12; Snd.fx('hurt'); addG(-20); burst(p.x, p.y - 50, 8, ['#fff1cf', '#ff7a1a']);
  if (p.hp <= 0) return die(); if (pit) { p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; p.on = null; } else { p.vx = dir * 330; p.vy = -430; p.jumped = false; }
}
function die() { place(); spawnWorld(); if (S.walk && !F) toggle(true); Snd.mix(); wipe = { t: 0, x: p.x, y: p.y - 45, to: F, blk: 1 }; pop('Pile cambiate. Si riparte!', p.x, p.y - 150); }
function killFoe(f) { f.dead = 1; f.vy = -520; f.vx = p.dir * 260; Snd.fx('pop'); addG(8); burst(f.x, f.y - 35, 10, HOT); }

/* ---------- simulazione ---------- */
const active = q => q.k === 'n' || q.k === 'mov' || q.k === 'speaker' || (q.k === 's' ? !F : F && (q.k !== 'beat' || (Math.floor(beat() / 2) & 1) === q.i));
const box = (x, y, w, h) => Math.abs(p.x - x) < w + p.w / 2 && p.y > y - h && p.y - p.h < y;
function step(dt) {
  if (F) mt += dt; for (const k of ['coy', 'buf', 'inv', 'slap', 'cd', 'hurt', 'comboT']) if (k !== 'comboT') p[k] = Math.max(0, p[k] - dt);
  comboT -= dt; if (comboT < 0) combo = 0;
  groove > 12 && addG(-dt * 1.3);
  // piattaforme mobili: le muove la musica
  for (const q of LEVEL.plat) if (q.k === 'mov') { const a = sin(mt * 1.25 + q.x0) , nx = q.x0 + (q.ax || 0) * a, ny = q.y0 + (q.ay || 0) * a; if (p.on === q) { p.x += nx - q.x; p.y += ny - q.y; } q.x = nx; q.y = ny; q.mt = mt * 3; } else if (q.sq) q.sq = Math.max(0, q.sq - dt * 4);
  // corsa
  const ix = p.hurt > 0 ? 0 : (key.right ? 1 : 0) - (key.left ? 1 : 0), acc = p.ground ? 2700 : 1900;
  if (ix) { p.dir = ix; p.vx += ix * acc * dt * (p.vx * ix < 0 ? 1.7 : 1); p.vx = clamp(p.vx, -390, 390); } else p.vx -= Math.sign(p.vx) * Math.min(Math.abs(p.vx), (p.ground ? 2300 : 900) * dt);
  if (p.ground) p.coy = .1;
  if (p.buf > 0 && p.coy > 0) { p.vy = -870; p.buf = p.coy = 0; p.ground = false; p.on = null; p.jumped = true; p.sx = .8; p.sy = 1.22; Snd.fx('jump'); dust(5); }
  p.glide = !p.ground && key.jump && p.vy > 40 && p.hurt <= 0;
  p.vy = Math.min(p.vy + 2300 * dt, p.glide ? 125 : 1100);
  // orizzontale
  p.x += p.vx * dt; const hw = p.w / 2;
  for (const b of LEVEL.solid) if (p.x + hw > b.x && p.x - hw < b.x + b.w && p.y > b.y + 6 && p.y - p.h < b.y + b.h) { if (p.x < b.x + b.w / 2) p.x = b.x - hw; else p.x = b.x + b.w + hw; p.vx = 0; }
  p.x = Math.max(p.x, -260); if (boss && !boss.dead) p.x = clamp(p.x, LEVEL.arena.a + 20, LEVEL.arena.b - 20); p.x = Math.min(p.x, 10620);
  // verticale
  const py = p.y, was = p.ground; p.y += p.vy * dt; p.ground = false; const ride = p.on; p.on = null;
  if (p.vy >= 0) {
    for (const b of LEVEL.solid) if (p.x + hw > b.x && p.x - hw < b.x + b.w && py <= b.y + 7 && p.y >= b.y) { land(b.y); if (p.x - 50 > b.x && p.x + 50 < b.x + b.w && !boss && !LEVEL.spk.some(s => Math.abs(s.x + s.w / 2 - p.x) < 130)) p.safe = { x: p.x, y: b.y }; }
    if (!p.ground) for (const q of LEVEL.plat) if (active(q) && p.x + 12 > q.x && p.x - 12 < q.x + q.w && py <= q.y + (ride === q ? 14 : 7) && p.y >= q.y) {
      if (q.k === 'speaker' && F) { const b = onBeat(); p.vy = b ? -1300 : -1130; q.sq = 1; p.y = q.y - 1; p.jumped = false; p.sx = .75; p.sy = 1.3; Snd.fx('bounce', b); if (b) { addG(6); pop('A tempo!', p.x, q.y - 120, '#ffc21f'); } dust(8); }
      else { land(q.y); p.on = q; } break;
    }
  } else for (const b of LEVEL.solid) if (p.x + hw > b.x && p.x - hw < b.x + b.w && p.y - p.h < b.y + b.h && py - p.h >= b.y + b.h) { p.y = b.y + b.h + p.h; p.vy = 0; }
  if (p.ground && !was && py < p.y) { p.sx = 1.2; p.sy = .82; dust(4); }
  p.sx += (1 - p.sx) * dt * 12; p.sy += (1 - p.sy) * dt * 12; p.ph += p.vx * p.dir * dt * .036;
  if (p.y > 1150) hurt(0, true);

  // oggetti
  if (!S.book && box(LEVEL.book.x, LEVEL.book.y, 26, 70)) { S.book = 1; S.verses.push(0); Snd.fx('page'); say('book'); store(); }
  if (S.book && !S.walk && box(LEVEL.walk.x, LEVEL.walk.y + 40, 34, 90)) { S.walk = 1; state = 'talk'; say('walk', () => { Snd.S.mode = 'funk'; groove = 30; Snd.S.level = 1; Snd.mix(); toggle(true); wipe.slow = 1; freeze = 2.2; }); store(); }
  if (!S.walk && p.x > 1420) { p.x = 1420; p.vx = 0; hint = S.book ? 'Qualcosa brilla su quelle casse' : 'Meglio non partire senza il taccuino'; }
  LEVEL.notes.forEach((n, i) => { if (!S.notes.includes(i) && box(n.x, n.y + 16, 18, 32)) { S.notes.push(i); Snd.fx('note', combo++); comboT = 1.2; addG(1.5); burst(n.x, n.y, 4, ['#ffc21f', '#fff1cf'], 200); } });
  for (const q of LEVEL.pages) if (!S.verses.includes(q.v) && box(q.x, q.y + 26, 22, 52)) { S.verses.push(q.v); Snd.fx('page'); burst(q.x, q.y, 16, HOT); pop('Nuovo verso nel taccuino', q.x, q.y - 60, '#ffc21f'); store(); }
  LEVEL.cps.forEach((c, i) => { if (S.walk && S.cp < i && Math.abs(p.x - c.x) < 45 && Math.abs(p.y - c.y) < 90) { S.cp = i; p.hp = 4; Snd.fx('cp'); burst(c.x, c.y - 70, 14, HOT); if (i) pop('Pile cariche', c.x, c.y - 150); store(); } });
  for (const z of LEVEL.zia) if (!S.seen.includes(z.id) && S.walk && Math.abs(p.x - z.x) < 95 && Math.abs(p.y - z.y) < 60 && p.ground) { S.seen.push(z.id); p.dir = Math.sign(z.x - p.x) || 1; say(z.id); store(); }
  for (const s of LEVEL.spk) if (p.y > s.y - 26 && p.x > s.x - 4 && p.x < s.x + s.w + 4) hurt(-p.dir || 1);

  // onde di slap
  for (const w of waves) {
    w.t += dt; w.x += w.dir * (w.big ? 820 : 700) * dt; const r = w.big ? 46 : 30;
    for (const f of foes) if (!f.dead && Math.abs(f.x - w.x) < 26 + r && Math.abs(f.y - (f.k === 'tappo' ? 36 : 0) - w.y) < 36 + r) { killFoe(f); if (!w.big) w.t = 9; }
    for (const m of minis) if (!m.dead && Math.hypot(m.x - w.x, m.y - w.y) < 30 + r) { m.dead = 1; Snd.fx('pop'); burst(m.x, m.y, 8, HOT); }
    if (boss && !boss.dead && !w.hit.length && Math.abs(boss.x - w.x) < 95 + r * .5 && w.y > boss.y - 270) { w.hit.push(1); w.t = 9; hitBoss(w.big ? 2 : 1); }
  }
  waves = waves.filter(w => w.t < (w.big ? .62 : .5));
  // nemici
  for (const f of foes) {
    f.t += dt; if (f.dead) { f.vy += 1900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.dead += dt * 9; continue; }
    if (Math.abs(f.x - p.x) > 1400) continue;
    if (f.k === 'tappo') { f.x += f.dir * (F ? 75 : 45) * dt; if (Math.abs(f.x - f.x0) > f.r) f.dir = f.x > f.x0 ? -1 : 1; } else { f.x = f.x0 + sin(f.t * 1.1) * f.r; f.y = f.y0 + sin(f.t * 2.1) * 42; f.dir = p.x > f.x ? 1 : -1; }
    const fy = f.k === 'tappo' ? f.y : f.y + 24, fh = f.k === 'tappo' ? 62 : 44;
    if (box(f.x, fy, 20, fh)) { if (p.vy > 60 && p.y < fy - fh * .35) { killFoe(f); p.vy = key.jump ? -880 : -620; p.jumped = false; p.sx = 1.2; p.sy = .8; } else hurt(p.x < f.x ? -1 : 1); }
  }
  foes = foes.filter(f => f.dead < 14);
  if (!boss && !S.won && S.walk && p.x > 9720 && p.ground) { boss = { x: 10280, y: 600, vx: 0, vy: 0, hp: 20, st: 'intro', t: 0, dir: -1, n: 0, fl: 0, sq: 0 }; Snd.S.boss = true; Snd.mix(); say('boss', () => { boss.st = 'idle'; boss.t = 1; }); }
  if (boss) bossStep(dt);
}
const dust = n => { for (let i = 0; i < n; i++) parts.push({ x: p.x + (Math.random() - .5) * 30, y: p.y, vx: (Math.random() - .5) * 200, vy: -Math.random() * 90, t: .35, r: 6 + Math.random() * 5, c: F ? '#fff1cf' : '#b9bcc6' }); };
function land(y) { p.y = y; p.vy = 0; p.ground = true; }
function hitBoss(n) {
  if (boss.sh) { pop('Gommoso', boss.x, boss.y - 300); return; } boss.hp -= n; boss.fl = .1; Snd.fx('pop'); addG(4); burst(boss.x - p.dir * 70, boss.y - 120, 8, HOT);
  if (boss.hp <= 0) { boss.dead = .01; boss.vy = -900; boss.vx = 190; minis = []; shocks = []; Snd.fx('boom'); Snd.fx('page'); shake = 20; burst(boss.x, boss.y - 150, 40, HOT, 620); addG(40); setTimeout(() => { if (!boss) return; boss = null; Snd.S.boss = false; Snd.mix(); S.won = 1; if (!S.verses.includes(5)) S.verses.push(5); store(); say('won', () => openBook(true)); }, 2300); }
}
function bossStep(dt) {
  const b = boss; b.t -= dt; b.fl = Math.max(0, b.fl - dt); b.sq = Math.max(0, b.sq - dt * 3.5);
  if (b.dead) { b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot = (b.rot || 0) + dt * 7; return; }
  if (b.st === 'intro') return;
  const rage = b.hp < 10;
  if (b.st === 'idle') {
    b.dir = p.x < b.x ? -1 : 1;
    if (b.t <= 0) { b.n++; const shh = b.n % 5 === 0 && F; if (shh) { b.st = 'shh'; b.t = 1; Snd.fx('shh'); pop('Shhhhh', b.x, b.y - 340); } else if (b.n % 3 === 2) { b.st = 'throw'; b.t = .5; } else { b.st = 'hop'; b.vy = -1060; b.vx = clamp((p.x - b.x) / .95, -430, 430); } }
  } else if (b.st === 'hop') {
    b.vy += 2300 * dt; b.y += b.vy * dt; b.x = clamp(b.x + b.vx * dt, LEVEL.arena.a + 190, LEVEL.arena.b - 190);
    if (b.y >= 600) { b.y = 600; b.sq = 1; shake = 14; Snd.fx('boom'); for (const d of [-1, 1]) shocks.push({ x: b.x + d * 90, d, t: 0 }); b.st = 'idle'; b.t = rage ? .8 : 1.35; }
  } else if (b.st === 'throw') {
    if (b.t <= 0) { for (let i = 0; i < (rage ? 4 : 3); i++) minis.push({ x: b.x + b.dir * 60, y: b.y - 170, vx: b.dir * (170 + i * 145), vy: -640 + i * 60, dead: 0 }); Snd.fx('bounce'); b.st = 'idle'; b.t = rage ? 1 : 1.5; }
  } else if (b.st === 'shh' && b.t <= 0) { b.sh = true; if (F) { F = false; wipe = { t: 0, x: b.x, y: b.y - 130, to: false }; Snd.muffle(true); Snd.fx('off'); } b.st = 'idle'; b.t = 1.6; }
  if (box(b.x, b.y - 8, 68, 205)) { if (p.vy > 100 && p.y < b.y - 150) { p.vy = -820; p.jumped = false; hitBoss(2); } else if (p.inv <= 0) { hurt(p.x < b.x ? -1 : 1); if (b.st === 'idle') b.t = Math.max(b.t, 1.2); } }
  for (const s of shocks) { s.t += dt; s.x += s.d * 430 * dt; if (Math.abs(p.x - s.x) < 34 && p.y > 566) hurt(s.d); } shocks = shocks.filter(s => s.t < 1.9);
  for (const m of minis) { m.vy += 1500 * dt; m.x += m.vx * dt; m.y += m.vy * dt; if (m.y > 590) { m.y = 590; m.vy = -430; m.b = (m.b || 0) + 1; if (m.b > 3) m.dead = 1; } if (!m.dead && Math.abs(p.x - m.x) < 32 && m.y > p.y - 85 && m.y < p.y + 12) { m.dead = 1; hurt(Math.sign(m.vx)); } } minis = minis.filter(m => !m.dead);
}

/* ---------- interfaccia disegnata sopra la scena 3D ---------- */
const FS = (c, glow) => { g.shadowColor = glow || 'transparent'; g.shadowBlur = glow ? 14 * dpr : 0; g.fillStyle = c; g.fill(); g.shadowBlur = 0; };
const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); }, ci = (x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(.1, r), 0, TAU); };
const type = (s, x, y, px, c, al = 'center', f = 'Shrikhand') => { g.font = `${px}px ${f},"Cooper Black",serif`; g.textAlign = al; g.textBaseline = 'middle'; g.shadowColor = '#14021fee'; g.shadowBlur = px * .45 * dpr; g.fillStyle = c; g.fillText(s, x, y); g.fillText(s, x, y); g.shadowBlur = 0; };
function battery(x, y, on, k) { g.save(); g.translate(x, y); g.scale(k, k); rr(-4, -18, 8, 5, 1.5); FS(on ? '#ffe2b0' : '#5b4a66'); rr(-10, -14, 20, 31, 4); const G = g.createLinearGradient(-10, 0, 10, 0); on ? [['0', '#8a2c06'], ['.35', '#ffa23c'], ['.55', '#ff7a14'], ['1', '#7a2204']].forEach(q => G.addColorStop(+q[0], q[1])) : (G.addColorStop(0, '#241630'), G.addColorStop(1, '#3a2a48')); FS(G, on && '#ff7a14aa'); if (on) { g.beginPath(); g.moveTo(3, -9); g.lineTo(-5, 3); g.lineTo(0, 3); g.lineTo(-3, 13); g.lineTo(6, 0); g.lineTo(1, 0); g.closePath(); FS('#fff3d8'); } g.restore(); }
function hud() {
  const pul = pulse(); g.save(); rr(12, 10, S.walk ? 250 : 190, S.walk ? 128 : 50, 18); FS('#1a062a8c');
  const rec = (x, y) => { ci(x, y, 12); FS('#0f0715'); ci(x, y, 5.5); FS('#ffb01c', '#ffb01c'); ci(x, y, 1.5); FS('#0f0715'); }, pg = (x, y) => { rr(x - 9, y - 12, 18, 24, 2); FS('#fff0cc', '#ffd89088'); g.fillStyle = '#3f9cc0'; for (const q of [-6, -1, 4]) g.fillRect(x - 5, y + q, 10, 1.6); }, Y = S.walk ? 116 : 35;
  if (S.walk) {
    for (let i = 0; i < 4; i++) battery(34 + i * 30, 36, i < p.hp, p.hp === 1 && i === 0 ? 1 + sin(T * 9) * .12 : 1);
    rr(24, 68, 186, 14, 7); FS('#0f0418cc'); if (groove > 4) { rr(24, 68, 186 * groove / 100, 14, 7); const G = g.createLinearGradient(24, 0, 210, 0); G.addColorStop(0, '#ff2f8e'); G.addColorStop(1, '#ffc23c'); FS(F ? G : '#6a7ba0', F && '#ff2f8e'); } g.fillStyle = '#fff3d888'; for (const q of [.25, .5, .75]) g.fillRect(24 + 186 * q, 70, 1.5, 10);
    ci(234, 75, 9 + (F ? pul * 5 : 0)); FS(F ? onBeat() ? '#ffe27a' : '#ff5a1c' : '#53648a', F && '#ffb01c');
  }
  rec(36, Y); type(S.walk ? `${S.notes.length}/${LEVEL.notes.length}` : `${S.notes.length}`, 56, Y + 1, 19, '#fff0cc', 'left', 'Fredoka'); if (S.book) { pg(152, Y); type(`${S.verses.length}/6`, 170, Y + 1, 19, '#fff0cc', 'left', 'Fredoka'); } g.restore();
  if (boss && !boss.dead && boss.st !== 'intro') { const w = Math.min(420, W - 60), x = (W - w) / 2, y = W < 960 ? 178 : 60; rr(x, y, w, 14, 7); FS('#0f0418cc'); rr(x, y, Math.max(8, w * boss.hp / 20), 14, 7); FS(boss.sh ? '#8fb4ff' : '#ff8a1c', boss.sh ? '#8fb4ff' : '#ff5a1c'); type('Il Gran Tappo', W / 2, y - 20, 26, '#fff0cc'); }
  if (hint) { g.font = '600 20px Fredoka,sans-serif'; const w = g.measureText(hint).width + 44, y = touch ? H * (H > 900 ? .2 : .3) : H - 44; rr((W - w) / 2, y - 21, w, 42, 21); FS('#1a062acc'); g.fillStyle = '#fff0cc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(hint, W / 2, y + 1); }
}
const HINTS = [[-300, 330, 'Frecce per muoverti', 'Usa le frecce qui sotto'], [330, 640, 'Spazio per saltare', 'Salta sulla cassa'], [1980, 2200, 'X per lo slap di basso: colpisci quando il cerchio pulsa', 'Slap quando il cerchio pulsa'], [2380, 2520, 'Tieni premuto Spazio in aria per planare', 'Tieni premuto Salta per planare'], [2740, 2900, 'Rimbalza sulla cassa a tempo per salire di più', 'Rimbalza a tempo per salire di più'], [3300, 3460, 'Tieni premuto Spazio per planare', 'Tieni premuto Salta per planare'], [4300, 4600, 'C per spegnere il walkman', 'Walkman per spegnere la musica'], [6200, 6360, 'Le piattaforme con gli occhi cambiano ogni due battiti', 'Le piattaforme con gli occhi vanno a tempo']];
function hints() { hint = ''; if (state !== 'play' || boss) return; if (S.won) { hint = touch ? 'Apri il taccuino per finire la canzone' : 'N per aprire il taccuino e finire la canzone'; return; } for (const h of HINTS) if (p.x > h[0] && p.x < h[1]) { if (h[0] === 4300 && (!F || p.y < 420)) { if (p.y > 420) hint = 'Ora la cassa è vera. Sali!'; continue; } hint = touch ? h[3] : h[2]; } if (!S.walk && p.x > 1380) hint = S.book ? 'Qualcosa brilla su quelle casse' : 'Meglio non partire senza il taccuino'; if (!F && S.walk && !hint && p.x < 4300) hint = touch ? 'Walkman per riaccendere la musica' : 'C per riaccendere la musica'; }


let zoom = 1;
const SONGLOOK = ['funk', 'dub', 'punk', 'jazz', 'funk'];
function scene(dt) {
  const beatN = beat(), z = zoom, w = W / z, h = H / z, sh = calm ? 0 : shake * .7, idle = p.ground && Math.abs(p.vx) < 20;
  let wp = null; if (wipe) { const k = Math.min(1, wipe.t / (wipe.slow ? 2.1 : .55)); wp = { x: wipe.x, y: wipe.y, to: wipe.to, blk: wipe.blk, k: wipe.slow ? k ** 2.4 + .06 * k : k * k * (3 - 2 * k) }; }
  Gfx.render({ T, F, wipe: wp, style: song && song.i >= 0 ? STYLES[SONGLOOK[Math.min(4, song.i)]] : null, x: cam.x + (p.x - cam.x) * (1 - 1 / z) + (Math.random() - .5) * sh, y: cam.y + (p.y - 60 - cam.y) * (1 - 1 / z) + (Math.random() - .5) * sh, W: w, H: h, p, S, pul: pulse(), beat: beatN, waves, foes, minis, shocks, parts, boss, song, ferry: !(p.inv > 0 && p.hurt <= 0 && sin(T * 34) > .3),
    fo: { t: T, dt, ph: p.ph, run: p.ground ? clamp(Math.abs(p.vx) / 300, 0, 1) : 0, ground: p.ground, vy: p.vy, dir: p.dir, glide: p.glide, slap: p.slap, hurt: p.hurt > 0, afro: groove / 25, walk: S.walk, dance: song || (idle && F && S.walk && state !== 'talk'), sing: !!song, beat: beatN, sx: p.sx, sy: p.sy } });
  for (const q of pops) { g.globalAlpha = Math.min(1, q.t * 3); g.font = '27px Shrikhand,serif'; const l = g.measureText(q.s).width / 2 + 10; type(q.s, clamp(q.x - cam.x, l, Math.max(l, W - l)), q.y - cam.y - (1.1 - q.t) * 46, 27, q.c); } g.globalAlpha = 1;
}
function songDraw() {
  const b = beat() - song.b0, i = Math.floor(b / 8);
  if (i !== song.i) { song.i = i; if (i >= 0 && i < 5) { burst(p.x, p.y - 70, 40, HOT, 560); shake = 6; } }
  if (i < 0) { type(`${Math.max(1, Math.ceil(-b))}`, W / 2, H * .2, 90, '#ffc21f'); return; }
  if (i < 4) {
    const v = song.v[i], q = clamp((b - i * 8) / 6, 0, 1), px = 46; g.font = `${px}px Shrikhand,serif`; const words = v.split(' '), max = Math.min(W - 60, 820), ls = [[]]; for (const w of words) { const l = ls[ls.length - 1]; if (l.length && g.measureText([...l, w].join(' ')).width > max) ls.push([w]); else l.push(w); }
    let n = 0; const tot = v.length; ls.forEach((l, j) => { const s = l.join(' '), y = Math.max(70, H * .13) + j * 58; type(s, W / 2, y, px, '#fff1cf'); const w = g.measureText(s).width, d = clamp((q * tot - n) / s.length, 0, 1); n += s.length + 1; g.save(); g.beginPath(); g.rect(W / 2 - w / 2, y - 40, w * d, 80); g.clip(); g.shadowColor = '#ff5a1c'; g.shadowBlur = 16 * dpr; g.fillStyle = '#ffc21f'; g.fillText(s, W / 2, y); g.restore(); });
  } else type(['', 'Versi liberi!', 'Che groove!', 'Che rima!'][song.sc[1]], W / 2, H * .16, 64, '#ffc21f');
  if (b > 38) { Snd.S.song = null; song = null; S.end = 1; store(); groove = 100; Snd.S.level = 3; Snd.mix(); say('end', () => { map(); $('worlds').scrollTo({ left: 0 }); }); }
}
const TS = { notes: LEVEL.notes.map((_, i) => i), verses: [0, 1, 2, 3, 4], book: 1, walk: 1, cp: 0 };
function titleDraw(dt) {
  const c = calm ? .5 : (T % 14) / 14, on = T > .5 && (calm || c < .74), narrow = innerWidth < innerHeight, h = narrow ? 520 : 330, w = h * innerWidth / innerHeight, x = 1735, k = calm ? 1 : on ? clamp(c * 14 / 1.7, 0, 1) : clamp((c - .74) * 14 / 1.3, 0, 1), bt = T * 1.8;
  const P2 = { x, y: 600, dir: -1 }; Gfx.render({ T, pose: 1, F: on, wipe: k < 1 ? { x, y: 545, to: on, k: k * k } : null, x: x - w * (narrow ? .55 : .69) + sin(T * .2) * 8, y: 600 - h * (narrow ? .6 : .74), W: w, H: h, p: P2, S: TS, pul: Math.max(0, 1 - bt % 1 * 2.4), beat: bt, waves: [], foes: [], minis: [], shocks: [], parts: [], fo: { t: T, dt, ph: 0, run: 0, ground: true, vy: 0, dir: -1, snap: true, afro: 2, walk: on, dance: on, sing: false, beat: bt, face: .42 } });
}
let mi = 0;
function mapDraw() {
  const L = [...$('worlds').querySelectorAll('canvas')]; for (let n = 0; n < L.length; n++) { const c = L[mi++ % L.length], r = c.getBoundingClientRect(); if (r.right < 0 || r.left > innerWidth || !r.width) continue; const w = r.width * Math.min(dpr, 1.5) | 0, h = r.height * Math.min(dpr, 1.5) | 0; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } Gfx.portrait(c.dataset.s, c, calm ? 1 : T); break; }
}

/* ---------- ciclo ---------- */
let last = 0, accu = 0;
function frame(now) {
  if (!window.NOLOOP) requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (state === 'pause' && T > 0) return;
  T += dt; Snd.adv(dt); shake *= Math.exp(-dt * 8); if (wipe && (wipe.t += dt) > (wipe.slow ? 2.1 : .55)) wipe = null;
  if (state === 'map') return mapDraw();
  if (!window.NOLOOP) Gfx.pace(dt); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ov.width, ov.height); g.setTransform(sc * dpr, 0, 0, sc * dpr, 0, 0);
  if (state === 'title') return titleDraw(dt);
  if (state === 'play') { if (freeze > 0) { freeze -= dt; if (freeze <= 0) say('after'); } else { accu += dt; while (accu > 1 / 120 && state === 'play') { step(1 / 120); accu -= 1 / 120; } if (state !== 'play') accu = 0; } }
  if (state === 'talk' && typed < curTxt.length) { const o = typed | 0; typed += dt * 48; if ((typed | 0) > o) { $('dTxt').textContent = curTxt.slice(0, typed | 0); if ((typed | 0) % 3 === 0) Snd.fx('talk', $('dWho').textContent === 'Il Gran Tappo'); } }
  for (const q of parts) { q.t -= dt; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; } parts = parts.filter(q => q.t > 0); for (const q of pops) q.t -= dt; pops = pops.filter(q => q.t > 0);
  // telecamera
  let tx = p.x - W * .42 + p.dir * W * .07; if (boss || S.won || song) tx = clamp(p.x - W / 2, LEVEL.arena.a - 40, Math.max(LEVEL.arena.a - 40, LEVEL.arena.b + 40 - W)); if (song) tx = p.x - W / 2; tx = Math.max(-300, tx);
  cam.x += (tx - cam.x) * (1 - Math.exp(-dt * 5)); cam.y += (camY() - cam.y) * (1 - Math.exp(-dt * 6));
  zoom += ((state === 'talk' || freeze > 0 ? 1.32 : song ? 1.12 : W > 900 ? 1.12 : 1) - zoom) * (1 - Math.exp(-dt * 4)); hints(); scene(dt); if (song) songDraw(); else if (state !== 'book') hud();
}
window.ferry = { tick(ms) { frame(last + ms); }, p, key, press, release, get S() { return S; }, get state() { return state; }, get F() { return F; }, get boss() { return boss; }, get shocks() { return shocks; }, get foes() { return foes; }, start, warp(x, y) { p.x = x; p.y = y; p.vx = p.vy = 0; cam.x = x - W * .4; }, sim(n) { for (let i = 0; i < n && state === 'play'; i++) step(1 / 120); } };
title(); g.canvas.style.pointerEvents = 'none';
(async () => {
  const bar = $('bar'), say = v => new Promise(r => { bar.style.width = v * 100 + '%'; setTimeout(r, 0); }); $('load').hidden = false; $('bPlay').disabled = $('bCont').disabled = $('bMap').disabled = true;
  try { if (!window.NOGFX) await Gfx.init(cv, v => say(v * .75)); else Gfx.render = Gfx.pace = Gfx.portrait = () => { }; } catch (e) { console.error(e); $('loadT').textContent = 'Serve un browser con la grafica 3D (WebGL 2) attiva.'; return; }
  $('loadT').textContent = 'Accordo gli strumenti'; const K = DSP.keys(); for (let i = 0; i < K.length; i++) { DSP.get(K[i]); if (i % 8 === 0) await say(.75 + .25 * i / K.length); }
  $('load').hidden = true; $('bPlay').disabled = $('bCont').disabled = $('bMap').disabled = false; last = performance.now(); requestAnimationFrame(frame);
})();
}
