'use strict';
{
const $ = i => document.getElementById(i), cv = $('cv'), ov = $('ov'), g = ov.getContext('2d');
const poco = matchMedia('(prefers-reduced-motion: reduce)'), calm = () => typeof Opz !== 'undefined' ? !!Opz.calm : poco.matches; // si legge ogni volta: l'opzione vale subito
const menu = (f, ...a) => { if (typeof Menu !== 'undefined' && Menu && Menu[f]) Menu[f](...a); };
let W, H, sc, dpr;
function size() { dpr = Math.min(devicePixelRatio || 1, 2); const w = innerWidth, h = innerHeight; ov.width = w * dpr; ov.height = h * dpr; Gfx.resize(w, h, Math.min(devicePixelRatio || 1, 1.75)); sc = Math.min(h / 720, w / 760); W = w / sc; H = h / sc; }
addEventListener('resize', size); size();

/* ---------- stato ---------- */
const load = Save.leggi; // i salvataggi stanno in save.js
let ID = (Save.dove() || { id: 'funk' }).id;
const LV = id => Array.isArray(LEVELS[id]); // un mondo diviso in livelli
const use = (id, n) => { ID = id; LEVEL = LV(id) ? LEVELS[id][(n || 1) - 1] : LEVELS[id]; VERSES = LEVEL.verses; HOT = LEVEL.hot; };
let HOT; use(ID, (Save.dove() || { s: {} }).s.n);
const fresh = () => ({ cp: -1, n: LEVEL.n || 0, max: 1, got: {}, book: +!LEVEL.book, walk: +!LEVEL.walk, won: 0, end: 0, fin: 0, verses: ID === 'funk' ? [] : [0], own: [], notes: [], seen: [], slots: [null, null, null, null] });
let S = Object.assign(fresh(), load(ID) || { own: Save.own }, LEVEL.n ? { n: LEVEL.n } : {});
/* si salva solo a partita in corso (vivo) e mai la posizione: di dove sta Ferry resta l'ultimo checkpoint */
let vivo = false;
const vinto = s => { const v = [...s.verses]; for (const i of [5, 1, 2, 3, 4]) if (!v.includes(i) && (i === 5 || v.length < 4)) v.push(i); return { ...s, won: 1, verses: v, got: LEVEL.n ? { ...s.got, [LEVEL.n]: 0 } : s.got }; };
const store = () => vivo && Save.salva(ID, boss && boss.dead ? vinto(S) : S); // il boss che sta cadendo è già battuto

let state = 'title', T = 0, F = false, wipe = null, cam = { x: 0, y: 0 }, shake = 0, groove = 0, hint = '', touch = false, mt = 0, freeze = 0, quiet = null, card = 0;
let foes = [], waves = [], shocks = [], minis = [], parts = [], pops = [], boss = null, song = null, combo = 0, comboT = 0, toggles = 0;
const p = { x: 60, y: 600, vx: 0, vy: 0, dir: 1, w: 34, h: 76, hp: 4, ground: true, on: null, coy: 0, buf: 0, inv: 0, slap: 0, cd: 0, ph: 0, hurt: 0, sx: 1, sy: 1, safe: { x: 60, y: 600 }, glide: false, held: false, jumped: false, lock: 0 };
const key = {}, beat = () => Snd.beat(), pulse = () => quiet ? quiet.k : calm() ? .3 : Math.max(0, 1 - (beat() / LEVEL.pb % 1) * 2.4);
const onBeat = () => { if (quiet) return quiet.k > .6; const b = beat() / LEVEL.pb % 1; return b < .24 || b > .78; };
// regole speciali di ogni mondo: echi, carta, accordi, loop, acuto
const mech = { ghosts: [], v: 0, on: [0, 0, 0, 0], rec: [0, 0, 0, 0], bar: 0, hold: 0, giro: 0, ga: 0 };
let echo = null, breath = 0;

function spawnWorld() {
  mech.ghosts = []; mech.v = mech.hold = mech.giro = mech.ga = 0; echo = null; breath = 0; mech.rec = [0, 1, 2, 3].map(i => +(LEVEL.pads || []).some(q => q.i === i && S.cp >= 0 && q.x < LEVEL.cps[S.cp].x)); for (const w of LEVEL.walls || []) w.br = 0; for (const q of LEVEL.bells || []) { q.t = 9; q.ok = 0; } for (const q of LEVEL.plat) { q.rip = 0; q.rt = 0; if (q.k === 'boa' || q.k === 'lift') q.y = q.y0; }
  foes = LEVEL.foes.map(f => ({ ...f, dir: -1, t: rnd(f.x) * 9, dead: 0 })); waves = []; shocks = []; minis = []; parts = []; pops = []; boss = null; song = null; Snd.S.boss = false; Snd.S.song = null;
}
function place(dopo) { // dopo = si riprende una partita: prima del primo checkpoint contano il walkman e il taccuino trovati
  const q = dopo && S.cp < 0 && (LEVEL.walk && S.walk ? LEVEL.walk : LEVEL.book && S.book ? LEVEL.book : null), so = q && LEVEL.solid.filter(b => q.x > b.x + 20 && q.x < b.x + b.w - 20 && b.y > q.y).sort((a, b) => a.y - b.y)[0];
  const c = S.cp >= 0 ? LEVEL.cps[S.cp] : so ? { x: q.x, y: so.y } : { x: 60, y: 600 };
  Object.assign(p, { x: c.x, y: c.y, vx: 0, vy: 0, hp: 4, inv: 1, on: null, hurt: 0, lock: 0, dir: 1, safe: { x: c.x, y: c.y } }); cam.x = p.x - W * .4; cam.y = camY();
}
const camY = () => { const dita = touch && H <= 900, lim = 600 + H * (H > 900 ? .34 : dita ? .33 : .2) - H; return Math.min(lim, p.y - H * (dita ? .6 : .66)); }; // col tocco in orizzontale il terreno sta sopra i pulsanti
function start(cont) {
  Snd.init(); if (!cont) { const k = S; S = fresh(); S.own = k.own; if (LEVEL.n) { S.max = Math.max(k.max || 1, LEVEL.n); S.got = k.got || {}; S.end = k.end; S.verses = k.verses; if (LEVEL.n > 1 && !S.verses.includes(0)) S.verses.unshift(0); } }
  vivo = true; spawnWorld(); place(cont); F = !!S.walk; groove = S.walk ? 30 : 0; quiet = LEVEL.quiet && !S.won ? { k: 0, x: 0, y: 0, n: 0, last: 0, gap: 0 } : null; Snd.S.quiet = !!quiet; card = LEVEL.n ? 3.4 : 0; Snd.S.mode = quiet ? 'mute' : S.walk ? ID : 'sad'; Snd.S.level = S.walk ? 1 : 0; Snd.muffle(false); wipe = null; show(null); state = 'play';
  if (S.won) { p.x = LEVEL.door.x - 160; p.safe.x = p.x; cam.x = p.x - W / 2; S.end ? S.fin && canzoneFinita() : openBook(true); } else if (!cont) say('intro');
  store();
}

/* ---------- interfaccia ---------- */
const SCR = ['title', 'pause', 'book', 'map', 'done'];
function show(id) { for (const s of SCR) $(s).hidden = s !== id; const pl = !id; $('corner').hidden = !pl; $('touch').hidden = !(pl && touch); if (id) $('dlg').hidden = true; }
let lines = [], after = null, typed = 0;
function say(id, cb) { const K = LEVEL.talk || TALK; if (id === 'end' && ORDER.every(w => w === ID || (load(w) || {}).end)) id = 'tutti'; fam = id === 'tutti' ? { e: 0, k: 0 } : null; if (fam) p.dir = 1; lines = (id === 'tutti' ? [...K.end, ...FINALE] : K[id]).slice(); after = cb; state = 'talk'; p.vx = 0; for (const k in key) key[k] = 0; $('touch').hidden = true; nextLine(); }
function nextLine() {
  if (typed < curTxt.length) { typed = curTxt.length; $('dTxt').textContent = curTxt; return; }
  const l = lines.shift(); if (fam && l) { const i = FINALE.indexOf(l); if (i > 0) fam.on = 1; if (i > 3) fam.abb = 1; fam.parla = l[0]; } if (!l) { fam = null; $('dlg').hidden = true; curTxt = ''; typed = 0; state = 'play'; $('touch').hidden = !touch; const f = after; after = null; f && f(); return; }
  curTxt = l[1]; typed = 0; $('dWho').textContent = l[0]; $('dTxt').textContent = ''; $('dlg').hidden = false; $('dNext').focus({ preventScroll: true });
}
let curTxt = '', fam = null; // finale: i genitori (e: arrivo, k: abbraccio)
$('dNext').onclick = nextLine;
const film = cb => { Snd.init(); Snd.S.mode = 'none'; state = 'film'; show('film'); Film.play(cb, calm()); };
/* le tre voci del titolo: le chiama menu.js */
function nuova() { if (busy) return; store(); vivo = false; Save.nuova(); S = Object.assign(fresh(), { own: Save.own }); const via = () => enter('funk', false, 1); window.NOFILM ? via() : film(via); }
function continua() { if (busy) return; const d = Save.dove(); if (d) d.tutto ? map() : enter(d.id, true); }
const ORDER = WORLDS.map(w => w[0]), INFO = id => WORLDS.find(w => w[0] === id);
$('bRes').onclick = () => pause(false);
$('bPause').onclick = () => pause(true);
$('bQuit').onclick = title; $('bBack').onclick = title;
$('bNote').onclick = () => state === 'play' && openBook(!!S.won);
function pause(on) { if (on && state === 'play') { state = 'pause'; show('pause'); Snd.pause(true); $('bRes').focus(); } else if (!on && state === 'pause') { state = 'play'; show(null); Snd.pause(false); } }
function title() { store(); vivo = false; Snd.pause(false); Snd.S.boss = false; Snd.S.song = null; Snd.S.quiet = false; quiet = null; Snd.S.mode = 'none'; state = 'title'; F = false; wipe = null; show('title'); menu('titolo'); }
addEventListener('visibilitychange', () => { if (document.hidden) { store(); pause(true); if (state !== 'film') Snd.pause(true); } else sveglia(); });
/* dopo una chiamata o il blocco schermo il telefono lascia l'audio addormentato: lo si sveglia al ritorno o al primo tocco */
function sveglia() { const a = Snd.ctx; if (a && a.state !== 'running' && a.state !== 'closed' && state !== 'pause' && !document.hidden) a.resume().catch(() => { }); }
for (const e of ['pointerdown', 'touchend', 'keydown', 'pageshow']) addEventListener(e, sveglia, true);
/* se il telefono si riprende la memoria grafica, lo schermo resterebbe nero: si salva e si riparte dal menu */
$('cv').addEventListener('webglcontextlost', e => { e.preventDefault(); store(); pause(true); Snd.pause(true); const d = document.createElement('p'); d.id = 'perso'; d.setAttribute('role', 'status'); d.textContent = 'Un attimo, riaccendo le luci. La partita è salva.'; document.body.append(d); const via = () => { if (document.hidden) document.addEventListener('visibilitychange', via, { once: true }); else location.reload(); }; setTimeout(via, 1200); });
addEventListener('pagehide', store);

/* taccuino */
let compose = false;
const allV = () => [...S.verses.map(i => VERSES[i]), ...S.own];
function openBook(c) {
  if (!S.book) { pop('Prima serve un taccuino', p.x, p.y - 150); return; }
  compose = c; state = 'book'; for (const k in key) key[k] = 0; show('book');
  $('bkT').textContent = c ? 'Finisci la canzone' : 'Taccuino'; $('bkP').textContent = c ? 'Tocca i versi per metterli in fila. Quattro bastano. Se fanno rima, la porta balla.' : `${S.verses.length} versi su ${VERSES.length}. Gli altri sono sparsi per ${INFO(ID)[2]}.`;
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
  Object.assign(p, { x: LEVEL.door.x, y: 600, vx: 0, vy: 0, dir: 1, ground: true, glide: false, hurt: 0, inv: 0 });
  song = { b0: Math.ceil((beat() + 2) / 4) * 4, v: S.slots.slice(), sc: scheme(S.slots), i: -1 }; Snd.warm(song.v); Snd.S.song = song.b0; Snd.mix(); song.v.forEach((l, i) => Snd.sing(l, i, song.b0 + i * VB()));
}
const VB = () => ID === 'funk' ? 8 : DSP.tunes[ID].vb;
function map() {
  store(); vivo = false; if (state === 'pause') { Snd.pause(false); Snd.S.mode = 'none'; Snd.S.boss = false; } state = 'map'; show('map');
  if (!$('worlds').children.length) for (const [id, n, place, d, b, c] of WORLDS) {
    const w = document.createElement('article'); w.className = 'world'; w.style.setProperty('--b', b); w.style.setProperty('--c', c);
    w.innerHTML = `<canvas data-s="${id}" aria-hidden="true"></canvas><h3>${n}</h3><p>${place}</p><p>${d}</p>${LV(id) ? '<ol class="lv"></ol>' : ''}<div class="row"><button></button><button class="sec">Da capo</button></div>`; $('worlds').append(w);
    const [a, z] = w.querySelectorAll('.row button'); a.onclick = () => enter(id, true); z.onclick = () => enter(id, false);
  }
  [...$('worlds').children].forEach((w, i) => { const q = load(ORDER[i]) || {}, [a, z] = w.querySelectorAll('.row button'), lv = LV(ORDER[i]), on = lv ? (q.max > 1 || q.cp >= 0) && !(q.won && q.end) : q.cp >= 0 && !q.end; a.textContent = on ? 'Continua' : q.end ? 'Rigioca' : 'Gioca'; z.hidden = !on || lv; if (lv) { const o = w.querySelector('.lv'); o.replaceChildren(...LEVELS[ORDER[i]].map(L => { const li = document.createElement('li'), b = document.createElement('button'), g = (q.got || {})[L.n]; b.textContent = L.boss ? 'Boss' : L.n; b.title = L.name; b.setAttribute('aria-label', `Livello ${L.n}: ${L.name}${g !== undefined ? ', finito' : ''}`); if (g !== undefined) b.className = 'ok'; b.onclick = () => enter(ORDER[i], false, L.n); li.append(b); return li; })); } w.classList.toggle('done', !!q.end); });
}
/* cambio di mondo: si smonta tutto e si rimonta con un altro genere */
let busy = false;
/* sipario fra un livello e l'altro: un disco gira mentre il mondo si monta, poi si apre un cerchio su Ferry */
function velo(su, subito) { const v = $('velo'); clearTimeout(velo.t); if (su) { const w = INFO(ID); v.style.setProperty('--c', HOT[0]); v.style.setProperty('--d', HOT[1]); $('vM').textContent = w[1]; $('vL').textContent = LEVEL.n ? (LEVEL.boss ? 'Boss: ' : LEVEL.n + '. ') + LEVEL.name : ''; $('vB').style.transform = 'scaleX(0)'; v.className = ''; v.hidden = false; return; } if (v.hidden) return; if (subito) { v.hidden = true; return; } v.className = 'apri'; velo.t = setTimeout(() => { v.hidden = true; }, calm() ? 350 : 950); }
async function enter(id, cont, n) {
  if (busy) return; store(); const q = load(id) || {}, lv = LV(id), fine = Save.finito(q); if (lv) n = n || (fine ? 1 : q.n) || 1;
  cont = cont && !fine && (!lv || q.n === n) && (q.cp >= 0 || !!(lv ? LEVELS[id][n - 1] : LEVELS[id]).book && !!(q.book || (q.notes || []).length)); // nel vicolo si riparte anche col solo taccuino
  const riprendi = () => { S = Object.assign(fresh(), q, lv ? { n } : {}); S.own = Save.own; };
  if (id !== ID || !ready || lv && LEVEL.n !== n) { vivo = false; busy = true; Snd.init(); Snd.S.quiet = false; Snd.S.mode = 'none'; quiet = null; use(id, n); riprendi(); velo(true); title(); try { await build(); } finally { busy = false; if (!ready) velo(false, true); } if (!ready) return; velo(false); } else riprendi();
  start(cont);
}
/* fine di un livello */
function levelEnd() {
  const n = LEVEL.n, L = LEVELS[ID], tot = LEVEL.notes.length, got = S.notes.length, v = LEVEL.pages[0]; state = 'done'; p.vx = 0; for (const k in key) key[k] = 0;
  S.max = Math.max(S.max || 1, n + 1); S.got[n] = Math.max(S.got[n] || 0, got); const s = S; S = { ...s, n: n + 1, cp: -1, notes: [], seen: [] }; const ok = store(); vivo = false; S = s; ok && menu('salvato');
  Snd.fx('cp'); burst(p.x, p.y - 70, 40, HOT, 560); show('done'); $('dnT').textContent = LEVEL.name; $('dnP').textContent = `Livello ${n} finito. Dischi: ${got} su ${tot}.` + (v ? S.verses.includes(v.v) ? ' Verso trovato.' : ' C\'era un verso nascosto, lassù.' : ''); $('dnN').textContent = L[n].boss ? 'Al boss: ' + L[n].name : `Livello ${n + 1}: ${L[n].name}`; $('dnN').focus({ preventScroll: true });
}
$('dnN').onclick = () => enter(ID, false, LEVEL.n + 1);
$('dnR').onclick = () => start(false);
$('dnM').onclick = map;

/* ---------- comandi ---------- */
const MAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyX: 'slap', KeyJ: 'slap', KeyC: 'walk', KeyK: 'walk', ShiftLeft: 'walk', ShiftRight: 'walk' };
function press(k) {
  key[k] = 1; if (state !== 'play') return;
  if (k === 'jump') p.buf = .13; if (k === 'slap') slap(); if (k === 'walk') toggle();
}
function release(k) { key[k] = 0; if (k === 'jump' && p.jumped && p.vy < -280 && !p.lift) p.vy *= .45; }
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Escape' || e.code === 'KeyP') { if (state === 'book') $('bClose').click(); else pause(state === 'play'); return; }
  if (e.code === 'KeyM' && !e.repeat) return void Snd.mute();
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
function addG(n) { const o = Math.min(3, groove / 25 | 0); groove = clamp(groove + n, 0, 100); const l = Math.min(3, groove / 25 | 0); if (l !== o) { Snd.S.level = l; Snd.mix(); if (l > o && !quiet) pop((ID === 'funk' ? ['', 'Entra la chitarra', 'Entrano i fiati', 'Groove totale'] : DSP.tunes[ID].lay)[l], p.x, p.y - 170, '#ffc21f'); } }
function toggle(force) {
  if (quiet) { if (!force) pop('Qui il walkman è muto', p.x, p.y - 140); return; }
  if (!S.walk && !force) return; if (wipe && wipe.t < .18 && !force) return;
  F = !F; wipe = { t: 0, x: p.x, y: p.y - 45, to: F }; Snd.muffle(!F); Snd.fx(F ? 'on' : 'off'); toggles++;
  if (F) { burst(p.x, p.y - 60, 14, HOT); if (boss && boss.sh) { boss.sh = false; pop('Musica!', boss.x, boss.y - 330, '#ffc21f'); if (boss.st === 'shh') { boss.st = 'idle'; boss.t = .8; } } }
}
function slap() {
  if (!S.walk || p.cd > 0 || p.hurt > 0) return; if (!F) { pop('Senza musica niente slap', p.x, p.y - 140); p.cd = .5; return; }
  if (ID === 'jazz') { mech.v = (mech.v + 1) % 3; Snd.fx('chord', mech.v); }
  if (ID === 'rap') mech.giro += p.dir; // scratch: i dischi fanno un quarto di giro dalla parte in cui guarda
  let b;
  if (quiet) { // nel silenzio il tempo lo tieni tu: colpi a distanza regolare valgono doppio
    const d = mt - quiet.last; b = quiet.n > 1 && d > .36 && d < 1.1 && Math.abs(d - quiet.gap) < .1; quiet.gap = d; quiet.last = mt; Object.assign(quiet, { k: 1, x: p.x + p.dir * 40, y: p.y - 60 }); Snd.fx('tamburo', quiet.n++ % 8);
  } else { b = onBeat(); Snd.fx('slap', b); }
  p.slap = .16; p.cd = .27; waves.push({ x: p.x + p.dir * 30, y: p.y - 50, dir: p.dir, t: 0, big: b, hit: [] });
  if (b) { addG(5); pop('A tempo!', p.x + p.dir * 40, p.y - 130, '#ffc21f'); }
}
function hurt(dir, pit) {
  if (p.inv > 0 && !pit) return; p.hp--; p.inv = 1.6; p.hurt = .45; shake = 12; Snd.fx('hurt'); addG(-20); burst(p.x, p.y - 50, 8, ['#fff1cf', '#ff7a1a']);
  if (p.hp <= 0) return die(); if (pit) { p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; p.on = null; } else { p.vx = dir * 330; p.vy = -430; p.jumped = false; }
}
function die() { place(); spawnWorld(); if (S.walk && !F) toggle(true); Snd.mix(); wipe = { t: 0, x: p.x, y: p.y - 45, to: F, blk: 1 }; pop('Pile cambiate. Si riparte!', p.x, p.y - 150); }
function killFoe(f) { f.dead = 1; f.vy = -520; f.vx = p.dir * 260; Snd.fx('pop'); addG(8); burst(f.x, f.y - 35, 10, HOT); }

/* ---------- vita di Ferry: solo recitazione, la fisica non la legge mai ---------- */
const act = { idle: 0, land: 0, turn: 0, skid: 0, trip: 0, edge: 0, joy: 0, scare: 0, tired: 0, run: 0, look: null, d: 1, x0: 0, n: 0 };
function living(dt, was, vy0) {
  const a = act, go = (key.right ? 1 : 0) - (key.left ? 1 : 0), v = Math.abs(p.vx);
  for (const k of ['land', 'turn', 'skid', 'trip', 'joy', 'scare']) a[k] = Math.max(0, a[k] - dt);
  a.idle = p.ground && v < 20 && !go && p.slap <= 0 && p.hurt <= 0 ? a.idle + dt : 0;
  if (p.dir !== a.d) { a.d = p.dir; a.turn = .22; }
  if (p.ground && v > 200 && (!go || go * p.vx < 0)) a.skid = .18;
  if (p.ground && !was) { a.land = .32; a.hit = clamp(vy0 / 1000, 0, 1); if (vy0 > 850 && v > 200) a.trip = .5; } // atterra forte correndo: inciampa
  a.run = p.ground && v > 250 ? a.run + dt : p.ground ? 0 : a.run; if (a.run > 5) { a.run = 0; a.trip = .5; } // corre da troppo: si pesta i lacci
  const under = x => [...solids(), ...LEVEL.plat.filter(active), ...mech.ghosts.filter(z => z.st)].some(b => x > b.x && x < b.x + b.w && Math.abs(b.y - p.y) < 12);
  a.edge = p.ground && v < 20 ? (under(p.x) ? 0 : under(p.x - 16) ? 1 : under(p.x + 16) ? -1 : 0) : 0; // lato del vuoto
  const n = S.notes.length + S.verses.length * 100; if (n > a.n && a.n) a.joy = n - a.n >= 100 ? 1.4 : .35; a.n = n;
  let best = 420, t = null; const see = (x, y, w) => { const d = Math.hypot(x - p.x, y - p.y + 50) * w; if (d < best) { best = d; t = { x: x - p.x, y: y - p.y + 50 }; } };
  if (boss && !boss.dead) t = { x: boss.x - p.x, y: boss.y - 130 - p.y + 50 }; else { for (const f of foes) if (!f.dead) see(f.x, f.y - 50, .7); LEVEL.notes.forEach((q, i) => { if (!S.notes.includes(i)) see(q.x, q.y, 1.6); }); for (const q of LEVEL.pages) if (!S.verses.includes(q.v)) see(q.x, q.y, .6); }
  a.look = t; if (foes.some(f => !f.dead && Math.abs(f.x - p.x) < 130 && Math.abs(f.y - p.y) < 90)) a.scare = .3;
  a.tired = p.hp <= 1 ? 1 : 0;
}

/* ---------- simulazione ---------- */
const ES = 1.45; // stazza dei nemici
const active = q => q.k === 'n' || q.k === 'mov' || q.k === 'speaker' || q.k === 'boa' || q.k === 'lift' || (q.k === 'rip' ? q.rip < .5 : q.k === 's' ? !F : F && (q.k === 'beat' ? (Math.floor(beat() / 2 / LEVEL.pb) & 1) === q.i : q.k === 'var' ? mech.v === q.i : q.k === 'loop' ? mech.on[q.i] : true));
const solids = () => LEVEL.walls ? [...LEVEL.solid, ...LEVEL.walls.filter(w => !w.br)] : LEVEL.solid;
const box = (x, y, w, h) => Math.abs(p.x - x) < w + p.w / 2 && p.y > y - h && p.y - p.h < y;
function step(dt) {
  if (F) mt += dt; if (quiet) quiet.k = Math.max(0, quiet.k - dt / .7); for (const k of ['coy', 'buf', 'inv', 'slap', 'cd', 'hurt', 'comboT']) if (k !== 'comboT') p[k] = Math.max(0, p[k] - dt);
  comboT -= dt; if (comboT < 0) combo = 0;
  groove > 12 && addG(-dt * 1.3);
  rules(dt); const SO = solids(), VX = LEVEL.run * (mech.hold > 0 ? .45 : 1);
  // piattaforme mobili: le muove la musica
  for (const q of LEVEL.plat) if (q.k === 'mov') { const a = sin(mt * 1.25 + q.x0) , nx = q.x0 + (q.ax || 0) * a, ny = q.y0 + (q.ay || 0) * a; if (p.on === q) { p.x += nx - q.x; p.y += ny - q.y; } q.x = nx; q.y = ny; q.mt = mt * 3; } else if (q.sq) q.sq = Math.max(0, q.sq - dt * 4);
  // corsa
  const ix = p.hurt > 0 ? 0 : (key.right ? 1 : 0) - (key.left ? 1 : 0), acc = p.ground ? 2700 : 1900;
  if (ix) { p.dir = ix; p.vx += ix * acc * dt * (p.vx * ix < 0 ? 1.7 : 1); p.vx = clamp(p.vx, -VX, VX); } else p.vx -= Math.sign(p.vx) * Math.min(Math.abs(p.vx), (p.ground ? 2300 : 900) * dt);
  if (p.ground) p.coy = .1;
  if (p.buf > 0 && p.coy > 0) { if (ID === 'dub' && F && !(p.on && p.on.gh)) echo = { b: beat(), y: p.y, path: [] }; p.vy = -LEVEL.jump; p.buf = p.coy = 0; p.ground = false; p.on = null; p.jumped = true; p.sx = .8; p.sy = 1.22; Snd.fx('jump'); dust(5); }
  p.lift = Math.max(0, (p.lift || 0) - dt); p.glide = !p.ground && key.jump && (p.vy > 40 || p.lift > 0) && p.hurt <= 0;
  p.vy = Math.min(p.vy + LEVEL.g * dt, p.glide ? LEVEL.glide : 1100);
  // orizzontale
  p.x += p.vx * dt; const hw = p.w / 2;
  const lip = y => p.vy > -140 && p.vy < 620 && p.y > y && p.y < y + 28 && !SO.some(b => p.x + hw > b.x && p.x - hw < b.x + b.w && y - p.h < b.y + b.h && y > b.y + 6); // piedi appena sotto il bordo, e sopra c'è posto
  for (const b of SO) if (p.x + hw > b.x && p.x - hw < b.x + b.w && lip(b.y)) { p.y = b.y; p.vy = Math.max(0, p.vy); p.sy = .86; }
  for (const b of SO) if (p.x + hw > b.x && p.x - hw < b.x + b.w && p.y > b.y + 6 && p.y - p.h < b.y + b.h) { if (p.x < b.x + b.w / 2) p.x = b.x - hw; else p.x = b.x + b.w + hw; p.vx = 0; }
  p.x = Math.max(p.x, -260); if (boss && !boss.dead) p.x = clamp(p.x, LEVEL.arena.a + 20, LEVEL.arena.b - 20); p.x = Math.min(p.x, LEVEL.end || LEVEL.arena.b + 170);
  // verticale
  const vy0 = p.vy, py = p.y, was = p.ground; p.y += p.vy * dt; p.ground = false; const ride = p.on; p.on = null;
  if (p.vy >= 0) {
    for (const b of SO) if (p.x + hw > b.x && p.x - hw < b.x + b.w && py <= b.y + 7 && p.y >= b.y) { land(b.y); if (p.x - 50 > b.x && p.x + 50 < b.x + b.w && !boss && !LEVEL.spk.some(s => Math.abs(s.x + s.w / 2 - p.x) < 130)) p.safe = { x: p.x, y: b.y }; }
    if (!p.ground) for (const q of [...LEVEL.plat, ...mech.ghosts.filter(z => z.st)]) if ((q.gh || active(q)) && p.x + 12 > q.x && p.x - 12 < q.x + q.w && (py <= q.y + (ride === q ? 14 : 7) && p.y >= q.y || !p.lift && lip(q.y))) {
      if (q.k === 'speaker' && F) { const b = onBeat(); p.vy = (b ? -1300 : -1130) * Math.sqrt(LEVEL.g / 2300); q.sq = 1; p.y = q.y - 1; p.jumped = false; p.sx = .75; p.sy = 1.3; Snd.fx('bounce', b); if (b) { addG(6); pop('A tempo!', p.x, q.y - 120, '#ffc21f'); } dust(8); }
      else { land(q.y); p.on = q; } break;
    }
  } else for (const b of SO) if (p.x + hw > b.x && p.x - hw < b.x + b.w && p.y - p.h < b.y + b.h && py - p.h >= b.y + b.h) { p.y = b.y + b.h + p.h; p.vy = 0; }
  p.front = [...LEVEL.plat, ...mech.ghosts.filter(z => z.st)].some(q => (q.gh || active(q)) && p.x + 26 > q.x && p.x - 26 < q.x + q.w && p.y > q.y + 6 && p.y - p.h - 24 < q.y + 34) ? 1 : 0; // sta passando davanti a una piattaforma
  if (p.ground && !was && py < p.y) { p.sx = 1.2; p.sy = .82; dust(4); }
  living(dt, was, vy0);
  p.sx += (1 - p.sx) * dt * 12; p.sy += (1 - p.sy) * dt * 12; p.ph += p.vx * p.dir * dt * .036;
  if (p.y > 1150) hurt(0, true);

  // oggetti
  if (LEVEL.book && !S.book && box(LEVEL.book.x, LEVEL.book.y, 26, 70)) { S.book = 1; if (!S.verses.includes(0)) S.verses.push(0); Snd.fx('page'); say('book'); store(); }
  if (LEVEL.walk && S.book && !S.walk && box(LEVEL.walk.x, LEVEL.walk.y + 40, 34, 90)) { S.walk = 1; state = 'talk'; say('walk', () => { Snd.S.mode = ID; groove = 30; Snd.S.level = 1; Snd.mix(); toggle(true); wipe.slow = 1; freeze = 2.2; }); store(); }
  if (LEVEL.exit && S.walk && p.ground && Math.abs(p.x - LEVEL.exit.x) < 26 && Math.abs(p.y - LEVEL.exit.y) < 40) return levelEnd();
  if (!S.walk && p.x > 1420) { p.x = 1420; p.vx = 0; hint = S.book ? 'Qualcosa brilla su quelle casse' : 'Meglio non partire senza il taccuino'; }
  LEVEL.notes.forEach((n, i) => { if (!S.notes.includes(i) && box(n.x, n.y + 16, 18, 32)) { S.notes.push(i); Snd.fx('note', combo++); comboT = 1.2; addG(1.5); burst(n.x, n.y, 4, ['#ffc21f', '#fff1cf'], 200); } });
  for (const q of LEVEL.pages) if (!S.verses.includes(q.v) && box(q.x, q.y + 26, 22, 52)) { S.verses.push(q.v); Snd.fx('page'); burst(q.x, q.y, 16, HOT); pop('Nuovo verso nel taccuino', q.x, q.y - 60, '#ffc21f'); store(); }
  LEVEL.cps.forEach((c, i) => { if (S.walk && S.cp < i && Math.abs(p.x - c.x) < 45 && Math.abs(p.y - c.y) < 90) { S.cp = i; p.hp = 4; Snd.fx('cp'); burst(c.x, c.y - 70, 14, HOT); if (i) pop('Pile cariche', c.x, c.y - 150); store() && (i || LEVEL.walk) && menu('salvato'); } });
  for (const z of LEVEL.zia) if (!S.seen.includes(z.id) && S.walk && Math.abs(p.x - z.x) < 95 && Math.abs(p.y - z.y) < 60 && p.ground) { p.dir = Math.sign(z.x - p.x) || 1; say(z.id, () => { S.seen.push(z.id); store(); }); }
  for (const s of LEVEL.spk) if (p.y > s.y - 26 && p.x > s.x - 4 && p.x < s.x + s.w + 4) hurt(-p.dir || 1);

  // onde di slap
  for (const w of waves) {
    w.t += dt; w.x += w.dir * (w.big ? 820 : 700) * dt; const r = w.big ? 46 : 30;
    for (const f of foes) if (!f.dead && Math.abs(f.x - w.x) < 26 * ES + r && Math.abs(f.y - (f.k === 'tappo' ? 36 * ES : 0) - w.y) < 36 * ES + r) { killFoe(f); if (!w.big) w.t = 9; }
    for (const m of minis) if (!m.dead && Math.hypot(m.x - w.x, m.y - w.y) < 30 + r) { m.dead = 1; Snd.fx('pop'); burst(m.x, m.y, 8, HOT); }
    if (boss && !boss.dead && !w.hit.length && Math.abs(boss.x - w.x) < 95 + r * .5 && w.y > boss.y - 270) { w.hit.push(1); w.t = 9; hitBoss(w.big ? 2 : 1); }
  }
  for (const v of LEVEL.walls || []) if (v.k === 'paper' && !v.br) for (const w of waves) if (w.x > v.x - 40 && w.x < v.x + v.w + 40 && w.y > v.y && w.y < v.y + v.h) breakWall(v);
  waves = waves.filter(w => w.t < (w.big ? .62 : .5));
  // nemici
  for (const f of foes) {
    f.t += dt; if (f.dead) { f.vy += 1900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.dead += dt * 9; continue; }
    if (Math.abs(f.x - p.x) > 1400) continue;
    if (f.k === 'tappo') { f.x += f.dir * (F ? 75 : 45) * dt; if (Math.abs(f.x - f.x0) > f.r) f.dir = f.x > f.x0 ? -1 : 1; } else { f.x = f.x0 + sin(f.t * 1.1) * f.r; f.y = f.y0 + sin(f.t * 2.1) * 42; f.dir = p.x > f.x ? 1 : -1; }
    const fy = f.k === 'tappo' ? f.y : f.y + 24 * ES, fh = (f.k === 'tappo' ? 60 : 42) * ES;
    if (box(f.x, fy, 26, fh)) { if (p.vy > 60 && p.y < fy - fh * .35) { killFoe(f); p.vy = key.jump ? -880 : -620; p.jumped = false; p.sx = 1.2; p.sy = .8; } else hurt(p.x < f.x ? -1 : 1); }
  }
  foes = foes.filter(f => f.dead < 14);
  if (LEVEL.arena && !boss && !S.won && S.walk && p.x > LEVEL.arena.a + 250 && p.ground) { boss = { id: ID, x: LEVEL.arena.b - 170, y: 600, vx: 0, vy: 0, hp: LEVEL.boss.hp, st: 'intro', t: 0, dir: -1, n: 0, fl: 0, sq: 0 }; Snd.S.boss = true; Snd.mix(); say('boss', () => { boss.st = 'idle'; boss.t = 1; }); }
  if (boss) bossStep(dt);
}
function breakWall(w) { w.br = .001; Snd.fx(w.k === 'glass' ? 'glass' : w.k === 'gate' ? 'boom' : 'rip'); shake = 8; addG(6); burst(w.x + w.w / 2, w.y + w.h / 2, 22, w.k === 'glass' ? ['#ffffff', '#bfe8ff', '#ffd890'] : ['#fff6e0', '#f7ef3a', '#ff2f7a'], 480); }
function rules(dt) {
  const b = beat();
  for (const w of LEVEL.walls || []) if (w.br) w.br += dt;
  for (const q of LEVEL.plat) {
    if (q.k === 'boa') { const o = q.y; q.y = p.on === q ? Math.min(q.y0 + 190, q.y + 62 * dt) : Math.max(q.y0, q.y - 90 * dt); if (p.on === q) p.y += q.y - o; }
    else if (q.k === 'rip') { if (p.on === q && !q.rt) { q.rt = .001; Snd.fx('rip'); } if (q.rt) { q.rt += dt; q.rip = q.rt < .55 ? q.rt / .55 * .49 : q.rt < 3 ? 1 : 0; if (q.rt >= 3) q.rt = 0; } }
    else if (q.k === 'lift') { const up = mech.hold > .12 && Math.abs(q.x + q.w / 2 - p.x) < 420, o = q.y; q.y = up ? Math.max(q.y0 - q.ay, q.y - 190 * dt) : p.on === q && q.y < q.y0 ? Math.min(q.y0, q.y + 34 * dt) : Math.min(q.y0, q.y + 110 * dt); if (p.on === q) p.y += q.y - o; }
  }
  if (ID === 'rap') {
    if (F) { const m = mech.giro * Math.PI / 2 - mech.ga, v = 5.2 * dt; mech.ga += clamp(m, -v, v); }
    for (const q of LEVEL.plat) if (q.k === 'giro') { const a = q.a + mech.ga, nx = q.cx + cos(a) * q.r - q.w / 2, ny = q.cy + sin(a) * q.r; if (p.on === q) { p.x += nx - q.x; p.y += ny - q.y; } q.x = nx; q.y = ny; }
  }
  if (ID === 'dub') {
    if (echo) { echo.path.push([p.x, p.y, p.dir, p.vy]); if (p.vy >= 0 || !F) { if (echo.y - p.y > 90) { if (mech.ghosts.length > 2) mech.ghosts.shift(); mech.ghosts.push({ gh: 1, b: echo.b + 2, path: echo.path, n: 0, st: 0, a: 0, x: 0, y: 1e5, w: 104, gx: 0, gy: 0, dir: 1, ph: 0, vy: 0, ground: false }); } echo = null; } }
    for (const q of mech.ghosts) {
      if (b < q.b) continue; if (!q.n && !q.st) Snd.fx('echo');
      if (!q.st) { const c = q.path[Math.min(q.n++, q.path.length - 1)]; q.gx = c[0]; q.gy = c[1]; q.dir = c[2]; q.vy = c[3]; q.a = .75; for (const f of foes) if (!f.dead && Math.hypot(f.x - q.gx, f.y - 40 - q.gy) < 70) killFoe(f); if (q.n >= q.path.length) { q.st = 1; q.e = b + 6; q.x = q.gx - 52; q.y = q.gy + 26; q.vy = 0; } }
      else q.a = .75 * clamp((q.e - b) / 1.5, 0, 1);
    }
    mech.ghosts = mech.ghosts.filter(q => (!q.st || b < q.e) && F);
  }
  // correnti di basso: chi plana sale, più forte sul battito
  if (F) for (const v of LEVEL.vents || []) if (key.jump && !p.ground && p.hurt <= 0 && p.x > v.x && p.x < v.x + v.w && p.y < v.y + 10 && p.y > v.y - v.h) { p.vy = Math.max(p.vy - (LEVEL.g + 1300 + pulse() * 900) * dt, Math.min(p.vy, -300)); p.lift = .1; }
  // gong a coppie: devono suonare insieme, uno lo suoni tu e l'altro la tua eco
  for (const q of LEVEL.bells || []) {
    q.t += dt; if (q.ok || !F) continue; const near = (x, y) => Math.abs(x - q.x) < 48 && Math.abs(y - 40 - q.y) < 60;
    if (q.t > .5 && (near(p.x, p.y) || mech.ghosts.some(z => !z.st && z.n && near(z.gx, z.gy)))) { const o = LEVEL.bells.find(z => z !== q && z.g === q.g); q.t = 0; Snd.fx('gong', q.x < o.x ? 0 : 1); burst(q.x, q.y, 10, HOT, 240);
      if (o.t < .75) { q.ok = o.ok = 1; pop('Insieme!', (q.x + o.x) / 2, Math.min(q.y, o.y) - 80, HOT[0]); addG(10); for (const w of LEVEL.walls) if (w.g === q.g && !w.br) breakWall(w); } }
  }
  if (ID === 'techno') {
    mech.bar = Math.floor(b / 4) % 4; mech.on = [0, 1, 2, 3].map(i => +(mech.rec[i] && (mech.bar === i || mech.bar === (i + 1) % 4)));
    for (const q of LEVEL.pads) if (!mech.rec[q.i] && F && p.ground && Math.abs(p.x - q.x) < 40 && Math.abs(p.y - q.y) < 12) { mech.rec[q.i] = 1; Snd.fx('rec'); pop(`Traccia ${q.i + 1} registrata`, q.x, q.y - 130, HOT[0]); burst(q.x, q.y, 14, HOT); addG(8); }
  }
  if (ID === 'opera') {
    if (key.slap && F && p.hurt <= 0 && breath < 3) { if (!mech.hold) mech.snd = 0; mech.hold = Math.min(1, mech.hold + dt / .5); breath += dt; if (mech.hold > .3 && !mech.snd) { mech.snd = 1; Snd.fx('acuto'); } } else { mech.hold = Math.max(0, mech.hold - dt * 5); if (!key.slap) breath = Math.max(0, breath - dt * 6); }
    if (mech.hold >= .8) { for (const w of LEVEL.walls) if (!w.br && Math.abs(w.x + w.w / 2 - p.x) < 300 && p.y > w.y - 80 && p.y < w.y + w.h + 80) breakWall(w);
      for (const f of foes) if (!f.dead && Math.abs(f.x - p.x) < 280 && Math.abs(f.y - p.y) < 160) { f.x += Math.sign(f.x - p.x) * 190 * dt; if (Math.abs(f.x - f.x0) > f.r + 60) killFoe(f); }
      if (boss && boss.sh && Math.abs(boss.x - p.x) < 480) { boss.sh = false; Snd.fx('glass'); if (quiet) { quiet.k = 1; Snd.fx('tamburo', 100); } burst(boss.x, boss.y - 150, 30, ['#ffffff', '#bfe8ff'], 560); pop('In frantumi!', boss.x, boss.y - 330, HOT[0]); boss.t = 1.6; } }
  }
}
const dust = n => { for (let i = 0; i < n; i++) parts.push({ x: p.x + (Math.random() - .5) * 30, y: p.y, vx: (Math.random() - .5) * 200, vy: -Math.random() * 90, t: .35, r: 6 + Math.random() * 5, c: F ? '#fff1cf' : '#b9bcc6' }); };
function land(y) { p.y = y; p.vy = 0; p.ground = true; }
function hitBoss(n) {
  if (boss.sh) { pop('Gommoso', boss.x, boss.y - 300); return; } boss.hp -= n; boss.fl = .1; Snd.fx('pop'); if (quiet) { Object.assign(quiet, { k: 1, x: boss.x, y: boss.y - 130 }); Snd.fx('tamburo', boss.hp <= 0 ? 200 : 100); } addG(4); burst(boss.x - p.dir * 70, boss.y - 120, 8, HOT);
  if (boss.hp <= 0) { boss.dead = .01; boss.poi = []; const dopo = (t, f) => boss.poi.push([t, f]); boss.vy = -900; boss.vx = 190; minis = []; shocks = []; Snd.fx('boom'); Snd.fx('page'); shake = 20; burst(boss.x, boss.y - 150, 40, HOT, 620); addG(40); if (quiet) dopo(.9, () => { quiet = null; Snd.S.quiet = false; Snd.S.boss = false; Snd.S.mode = ID; Snd.S.level = 3; Snd.mix(); Snd.fx('on'); wipe = { t: 0, x: boss.x, y: boss.y - 60, to: true, slow: 1 }; shake = 10; }); dopo(2.3, () => { boss = null; Snd.S.boss = false; Snd.mix(); S = vinto(S); store(); say('won', () => openBook(true)); }); store() && menu('salvato'); }
}
function bossStep(dt) {
  const b = boss; b.t -= dt; b.fl = Math.max(0, b.fl - dt); b.sq = Math.max(0, b.sq - dt * 3.5);
  if (b.dead) { b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot = (b.rot || 0) + dt * 7; b.giu = (b.giu || 0) + dt; while (b.poi.length && b.giu >= b.poi[0][0]) b.poi.shift()[1](); return; } // a tempo di gioco: in pausa o al titolo non scatta niente
  if (b.st === 'intro') return; if (b.shT > 0 && (b.shT -= dt) <= 0) b.sh = false;
  const B = LEVEL.boss, rage = b.hp < B.hp / 2, bg = B.g || 2300;
  if (b.st === 'idle') {
    b.dir = p.x < b.x ? -1 : 1;
    if (b.t <= 0) { const a = B.seq[b.n++ % B.seq.length]; if (a === 'S' && F) { b.st = 'shh'; b.t = 1; Snd.fx('shh'); pop(B.shh || 'Shhhhh', b.x, b.y - 340); } else if (a === 'T') { b.st = 'throw'; b.t = .5; } else { b.st = 'hop'; b.vy = -(a === 'h' ? .62 : 1) * B.v; const air = -2 * b.vy / bg; b.vx = clamp((p.x - b.x) / air, -B.vx, B.vx); } }
  } else if (b.st === 'hop') {
    b.vy += bg * dt; b.y += b.vy * dt; b.x = clamp(b.x + b.vx * dt, LEVEL.arena.a + 190, LEVEL.arena.b - 190);
    if (b.y >= 600) { b.y = 600; b.sq = 1; shake = 14; Snd.fx('boom'); for (const d of [-1, 1]) { shocks.push({ x: b.x + d * 90, d, t: 0 }); if (B.echo) shocks.push({ x: b.x + d * 90, d, t: -B.echo }); } b.st = 'idle'; b.t = B.idle * (B.seq[b.n % B.seq.length] === 'h' ? .25 : rage ? .6 : 1); }
  } else if (b.st === 'throw') {
    if (b.t <= 0) { for (let i = 0; i < B.n + +rage; i++) minis.push({ x: b.x + b.dir * 60, y: b.y - 170, vx: b.dir * (170 + i * 435 / B.n), vy: -640 + i * 60, dead: 0 }); Snd.fx('bounce'); b.st = 'idle'; b.t = rage ? 1 : 1.5; }
  } else if (b.st === 'shh' && b.t <= 0) { b.sh = true; if (quiet && !B.glass) b.shT = 2.4; else if (F && !B.glass) { F = false; wipe = { t: 0, x: b.x, y: b.y - 130, to: false }; Snd.muffle(true); Snd.fx('off'); } b.st = 'idle'; b.t = 1.6; }
  if (box(b.x, b.y - 8, 68, 205)) { if (p.vy > 100 && p.y < b.y - 150) { p.vy = -820; p.jumped = false; hitBoss(2); } else if (p.inv <= 0) { hurt(p.x < b.x ? -1 : 1); if (b.st === 'idle') b.t = Math.max(b.t, 1.2); } }
  for (const s of shocks) { s.t += dt; if (s.t < 0) continue; s.x += s.d * B.sv * dt; if (Math.abs(p.x - s.x) < 34 && p.y > 566) hurt(s.d); } shocks = shocks.filter(s => s.t < 1.9 * 430 / B.sv);
  for (const m of minis) { m.vy += 1500 * dt; m.x += m.vx * dt; m.y += m.vy * dt; if (m.y > 590) { m.y = 590; m.vy = -430; m.b = (m.b || 0) + 1; if (m.b > 3) m.dead = 1; } if (!m.dead && Math.abs(p.x - m.x) < 32 && m.y > p.y - 85 && m.y < p.y + 12) { m.dead = 1; hurt(Math.sign(m.vx)); } } minis = minis.filter(m => !m.dead);
}

/* ---------- interfaccia disegnata sopra la scena 3D ---------- */
const FS = (c, glow) => { g.shadowColor = glow || 'transparent'; g.shadowBlur = glow ? 14 * dpr : 0; g.fillStyle = c; g.fill(); g.shadowBlur = 0; };
const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); }, ci = (x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(.1, r), 0, TAU); };
const type = (s, x, y, px, c, al = 'center', f = 'Shrikhand') => { g.font = `${px}px ${f},"Cooper Black",serif`; g.textAlign = al; g.textBaseline = 'middle'; g.shadowColor = '#14021fee'; g.shadowBlur = px * .45 * dpr; g.fillStyle = c; g.fillText(s, x, y); g.fillText(s, x, y); g.shadowBlur = 0; };
function battery(x, y, on, k) { g.save(); g.translate(x, y); g.scale(k, k); rr(-4, -18, 8, 5, 1.5); FS(on ? '#ffe2b0' : '#5b4a66'); rr(-10, -14, 20, 31, 4); const G = g.createLinearGradient(-10, 0, 10, 0); on ? [['0', '#8a2c06'], ['.35', '#ffa23c'], ['.55', '#ff7a14'], ['1', '#7a2204']].forEach(q => G.addColorStop(+q[0], q[1])) : (G.addColorStop(0, '#241630'), G.addColorStop(1, '#3a2a48')); FS(G, on && '#ff7a14aa'); if (on) { g.beginPath(); g.moveTo(3, -9); g.lineTo(-5, 3); g.lineTo(0, 3); g.lineTo(-3, 13); g.lineTo(6, 0); g.lineTo(1, 0); g.closePath(); FS('#fff3d8'); } g.restore(); }
const visi = new Image(); visi.src = 'film/ritratti.webp'; let ferito = 0, felice = 0, notePrima = 0, batP = 4, hudT = 0; // ritratti: 8 look x normale, colpito, felice
const pennello = (x, y, w, h, c) => { g.beginPath(); g.moveTo(x + 6, y + 5); g.bezierCurveTo(x + w * .3, y - 5, x + w * .7, y + 6, x + w, y + 1); g.lineTo(x + w - 9, y + h * .3); g.lineTo(x + w + 5, y + h * .42); g.lineTo(x + w - 14, y + h * .68); g.lineTo(x + w - 5, y + h * .8); g.bezierCurveTo(x + w * .66, y + h + 5, x + w * .3, y + h - 4, x + 2, y + h); g.closePath(); FS(c); };
function hud() {
  const pul = F ? pulse() : 0, css = innerWidth / W, k = Math.max(1, Math.min(1.5, .82 / css)), dt = clamp(T - hudT, 0, .1), n = S.notes.length; hudT = T;
  if (n > notePrima) felice = .7; notePrima = n; if (p.hurt > 0) ferito = .6; if (p.hp < batP) batP -= dt * 3; else batP = p.hp; ferito -= dt; felice -= dt;
  g.save(); g.scale(k, k);
  pennello(52, 14, S.walk ? 226 : 116, S.walk ? 50 : 46, '#1b0630b8'); if (S.walk) pennello(60, 68, 176, 32, '#1b06309c');
  // ritratto: cornice di vinile, la testa esce dal bordo
  const col = F ? '#ffb52e' : '#8fa0cc', R = 40 + pul * 1.6; ci(56, 56, R + 5); FS('#14021f', F && S.walk ? '#ff2f8e' : ''); ci(56, 56, R + 1); g.strokeStyle = col; g.lineWidth = 3; g.stroke(); ci(56, 56, R - 3); { const G = g.createRadialGradient(48, 42, 4, 56, 56, 42); G.addColorStop(0, F ? '#c04bff' : '#6d78a8'); G.addColorStop(1, F ? '#3d1180' : '#252b4a'); FS(G); }
  if (visi.complete && visi.width) { const q = Math.max(0, ['street', 'funk', 'dub', 'punk', 'jazz', 'techno', 'opera', 'rap'].indexOf(S.walk && F ? ID : 'street')), r = ferito > 0 ? 1 : felice > 0 ? 2 : 0, u = visi.width / 8, sh = ferito > 0 && !calm() ? Math.sin(T * 60) * 2 : 0; g.save(); g.beginPath(); g.rect(17, -10, 78, 66); g.arc(56, 56, R - 2, 0, Math.PI); g.clip(); g.drawImage(visi, q * u, r * u, u, u, 4 + sh, -3 - pul, 104, 104); g.restore(); }
  const nota = (x, y) => { rr(x + 1, y - 12, 4, 20, 1); FS('#ffc93c', '#ffb01c'); rr(x + 1, y - 12, 11, 5, 2); FS('#ffc93c'); ci(x - 2, y + 8, 5.5); FS('#ffc93c', '#ffb01c'); }, pg = (x, y) => { g.save(); g.translate(x, y); g.rotate(.12); rr(-9, -12, 18, 24, 2); FS('#fff0cc', '#ffd89088'); g.fillStyle = '#3f9cc0'; for (const q of [-6, -1, 4]) g.fillRect(-5, q, 10, 1.6); g.restore(); };
  if (S.walk) {
    for (let i = 0; i < 4; i++) { const lost = i >= p.hp && i < batP; battery(118 + i * 29, 30, i < p.hp || lost && Math.sin(T * 40) > 0, p.hp === 1 && i === 0 ? 1 + sin(T * 9) * .12 : lost ? 1.25 : 1); }
    // groove: una striscia di nastro che si riempie, tacche dove scattano i bonus
    rr(108, 54, 150, 8, 4); FS('#0f0418'); if (groove > 4) { rr(108, 54, 150 * groove / 100, 8, 4); const G = g.createLinearGradient(108, 0, 258, 0); G.addColorStop(0, '#ff2f8e'); G.addColorStop(1, '#ffc23c'); FS(F ? G : '#6a7ba0', F && groove >= 50 && '#ff2f8e'); } g.fillStyle = '#fff3d8aa'; for (const q of [.25, .5, .75]) g.fillRect(107 + 150 * q, 52, 2, 12);
    ci(258, 58, 7 + pul * 5); FS(F ? onBeat() ? '#ffe27a' : '#ff5a1c' : '#53648a', F && '#ffb01c');
  }
  const Y = S.walk ? 86 : 37, X = S.walk ? 0 : 6, big = 1 + Math.max(0, felice) * .35; if (!S.walk || LEVEL.notes.length) { nota(118 + X, Y); g.save(); g.translate(135 + X, Y + 1); g.scale(big, big); type(S.walk ? `${n}/${LEVEL.notes.length}` : `${n}`, 0, 0, 19, '#fff0cc', 'left', 'Fredoka'); g.restore(); } if (S.book) { const Z = !S.walk ? 0 : LEVEL.notes.length ? 30 : -52; pg(172 + Z, Y); type(`${S.verses.length}/6`, 187 + Z, Y + 1, 19, '#fff0cc', 'left', 'Fredoka'); } g.restore();
  if (boss && !boss.dead && boss.st !== 'intro') { const w = Math.min(420, W - 60), x = (W - w) / 2, y = W < 960 ? 178 : 60; rr(x, y, w, 14, 7); FS('#0f0418cc'); rr(x, y, Math.max(8, w * boss.hp / LEVEL.boss.hp), 14, 7); FS(boss.sh ? '#8fb4ff' : '#ff8a1c', boss.sh ? '#8fb4ff' : '#ff5a1c'); type(LEVEL.boss.name, W / 2, y - 20, 26, '#fff0cc'); }
  if (hint) { g.font = '600 20px Fredoka,sans-serif'; const w = g.measureText(hint).width + 44, y = touch ? H * (H > 900 ? .2 : .3) : H - 44; rr((W - w) / 2, y - 21, w, 42, 21); FS('#1a062acc'); g.fillStyle = '#fff0cc'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(hint, W / 2, y + 1); }
}
function hints() { hint = ''; if (state !== 'play' || boss) return; if (S.won) { hint = touch ? 'Apri il taccuino per finire la canzone' : 'N per aprire il taccuino e finire la canzone'; return; } for (const h of LEVEL.hints || []) if (p.x > h[0] && p.x < h[1]) { if (h[4] && LEVEL.bells.some(q => q.g === h[4] && q.ok)) continue; if (h[5] && (!F || p.y < h[5])) { if (p.y > h[5]) hint = 'Ora la cassa è vera. Sali!'; continue; } hint = touch ? h[3] : h[2]; } if (!S.walk && p.x > 1380) hint = S.book ? 'Qualcosa brilla su quelle casse' : 'Meglio non partire senza il taccuino'; if (!F && S.walk && !hint && (LEVEL.n !== 3 || p.x < 480)) hint = touch ? 'Walkman per riaccendere la musica' : 'C per riaccendere la musica'; }


let zoom = 1, sogno = 0; // sogno: col groove al massimo i bordi del mondo ondeggiano e prendono colori
const SONGLOOK = ['funk', 'dub', 'punk', 'jazz', 'funk'];
function scene(dt) {
  const beatN = beat(), z = zoom, w = W / z, h = H / z, sh = calm() ? 0 : shake * .7, idle = p.ground && Math.abs(p.vx) < 20;
  let wp = null; if (wipe) { const k = Math.min(1, wipe.t / (wipe.slow ? 2.1 : .55)); wp = { x: wipe.x, y: wipe.y, to: wipe.to, blk: wipe.blk, k: wipe.slow ? k ** 2.4 + .06 * k : k * k * (3 - 2 * k) }; }
  if (fam) { if (fam.on) { if (!fam.e) burst(p.x, p.y - 80, 40, HOT, 560); fam.e = Math.min(1, fam.e + dt / .45); } if (fam.abb) fam.k = Math.min(1, fam.k + dt / .8); if (fam.on) { const d = $('dlg').getBoundingClientRect(); if (d.top > 0) fam.f = lerp(fam.f || .7, clamp((d.top - 44) / innerHeight, .3, .8), 1 - Math.exp(-dt * 5)); fam.m = Math.min(1, (fam.m || 0) + dt / .7); } }
  const fm = fam && fam.m ? fam.m * fam.m * (3 - 2 * fam.m) : 0;
  { const v = calm() || quiet || fam || !F ? 0 : song ? 1 : groove >= 75 ? .85 : groove >= 50 ? .25 : 0; sogno += (v - sogno) * (1 - Math.exp(-dt / (v > sogno ? 1.6 : .7))); }
  Gfx.render({ T, F, sogno, fam, wipe: wp, world: ID, mech, quiet, foeScale: ES, style: ID === 'funk' && song && song.i >= 0 ? STYLES[SONGLOOK[Math.min(4, song.i)]] : null, x: lerp(cam.x + (p.x - cam.x) * (1 - 1 / z), p.x - w / 2, fm) + (Math.random() - .5) * sh, y: lerp(cam.y + (p.y - 60 - cam.y) * (1 - 1 / z), p.y + 8 - h * (fam && fam.f || .7), fm) + (Math.random() - .5) * sh, W: w, H: h, p, S, pul: pulse(), beat: beatN, waves, foes, minis, shocks, parts, boss, song, ferry: !(p.inv > 0 && p.hurt <= 0 && sin(T * 34) > .3),
    fo: { act, lead: state === 'done' || S.won ? 1 : 0, talk: state === 'talk', front: p.front, t: T, dt, ph: p.ph, run: p.ground ? clamp(Math.abs(p.vx) / 300, 0, 1) : 0, ground: p.ground, vy: p.vy, dir: p.dir, glide: p.glide, slap: p.slap, hurt: p.hurt > 0, afro: groove / 25, walk: S.walk, dance: song || (idle && F && !quiet && S.walk && state !== 'talk' && act.idle % 16 < 9), sing: !!song, beat: beatN, sx: p.sx, sy: p.sy } });
  for (const q of pops) { g.globalAlpha = Math.min(1, q.t * 3); g.font = '27px Shrikhand,serif'; const l = g.measureText(q.s).width / 2 + 10; type(q.s, clamp(q.x - cam.x, l, Math.max(l, W - l)), q.y - cam.y - (1.1 - q.t) * 46, 27, q.c); } g.globalAlpha = 1;
}
function songDraw() {
  const b = beat() - song.b0, V = VB(), i = Math.floor(b / V);
  if (i !== song.i) { song.i = i; if (i >= 0 && i < 5) { burst(p.x, p.y - 70, 40, HOT, 560); shake = 6; } }
  if (i < 0) { type(`${Math.max(1, Math.ceil(-b))}`, W / 2, H * .2, 90, '#ffc21f'); return; }
  if (i < 4) {
    const v = song.v[i], q = clamp((b - i * V) / (V * .75), 0, 1), px = 46; g.font = `${px}px Shrikhand,serif`; const words = v.split(' '), max = Math.min(W - 60, 820), ls = [[]]; for (const w of words) { const l = ls[ls.length - 1]; if (l.length && g.measureText([...l, w].join(' ')).width > max) ls.push([w]); else l.push(w); }
    let n = 0; const tot = v.length; ls.forEach((l, j) => { const s = l.join(' '), y = Math.max(70, H * .13) + j * 58; type(s, W / 2, y, px, '#fff1cf'); const w = g.measureText(s).width, d = clamp((q * tot - n) / s.length, 0, 1); n += s.length + 1; g.save(); g.beginPath(); g.rect(W / 2 - w / 2, y - 40, w * d, 80); g.clip(); g.shadowColor = '#ff5a1c'; g.shadowBlur = 16 * dpr; g.fillStyle = '#ffc21f'; g.fillText(s, W / 2, y); g.restore(); });
  } else type(['', 'Versi liberi!', 'Che groove!', 'Che rima!'][song.sc[1]], W / 2, H * .16, 64, '#ffc21f');
  if (b > V * 4 + 6) { Snd.S.song = null; song = null; S.end = S.fin = 1; store() && menu('salvato'); groove = 100; Snd.S.level = 3; Snd.mix(); canzoneFinita(); }
}
function canzoneFinita() { say('end', () => { S.fin = 0; store(); map(); const n = $('worlds').children[(ORDER.indexOf(ID) + 1) % 6]; $('worlds').scrollTo({ left: n.offsetLeft - 20 }); }); } // finché la voce non ha finito, chi chiude la risente
const TS = () => ({ notes: LEVEL.notes.map((_, i) => i), verses: [0, 1, 2, 3, 4], book: 1, walk: 1, cp: 0 });
function titleDraw(dt) {
  const fermo = calm(), c = fermo ? .5 : (T % 14) / 14, on = T > .5 && (fermo || c < .74), narrow = innerWidth < innerHeight, h = narrow ? 520 : 330, w = h * innerWidth / innerHeight, x = LEVEL.titleX, k = fermo ? 1 : on ? clamp(c * 14 / 1.7, 0, 1) : clamp((c - .74) * 14 / 1.3, 0, 1), bt = T * 1.8;
  const P2 = { x, y: 600, dir: -1 }; Gfx.render({ T, pose: 1, F: on, wipe: k < 1 ? { x, y: 545, to: on, k: k * k } : null, x: x - w * (narrow ? .55 : .69) + sin(T * .2) * 8, y: 600 - h * (narrow ? .6 : .74), W: w, H: h, p: P2, S: TS(), world: ID, mech, pul: Math.max(0, 1 - bt % 1 * 2.4), beat: bt, waves: [], foes: [], minis: [], shocks: [], parts: [], fo: { t: T, dt, ph: 0, run: 0, ground: true, vy: 0, dir: -1, snap: true, afro: 2, walk: on, dance: on, sing: false, beat: bt, face: .42 } });
}
let mi = 0;
function mapDraw() {
  const L = [...$('worlds').querySelectorAll('canvas')]; for (let n = 0; n < L.length; n++) { const c = L[mi++ % L.length], r = c.getBoundingClientRect(); if (r.right < 0 || r.left > innerWidth || !r.width) continue; const w = r.width * Math.min(dpr, 1.5) | 0, h = r.height * Math.min(dpr, 1.5) | 0; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } Gfx.portrait(c.dataset.s, c, calm() ? 1 : T); break; }
}

/* ---------- ciclo ---------- */
let last = 0, accu = 0;
function frame(now) {
  if (!window.NOLOOP) requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (state === 'pause' && T > 0 || !ready || state === 'film') return;
  T += dt; Snd.adv(dt); shake *= Math.exp(-dt * 8); if (wipe && (wipe.t += dt) > (wipe.slow ? 2.1 : .55)) wipe = null;
  if (state === 'map') return mapDraw();
  if (!window.NOLOOP) Gfx.pace(dt); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ov.width, ov.height); g.setTransform(sc * dpr, 0, 0, sc * dpr, 0, 0);
  if (state === 'title') return titleDraw(dt);
  if (state === 'play') { if (freeze > 0) { freeze -= dt; if (freeze <= 0) say('after'); } else { accu += dt; while (accu > 1 / 120 && state === 'play') { step(1 / 120); accu -= 1 / 120; } if (state !== 'play') accu = 0; } }
  if (state === 'talk' && typed < curTxt.length) { const o = typed | 0; typed += dt * 48; if ((typed | 0) > o) { $('dTxt').textContent = curTxt.slice(0, typed | 0); if ((typed | 0) % 3 === 0) Snd.fx('talk', $('dWho').textContent === (LEVEL.boss || {}).name); } }
  for (const q of parts) { q.t -= dt; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; } parts = parts.filter(q => q.t > 0); for (const q of pops) q.t -= dt; pops = pops.filter(q => q.t > 0);
  // telecamera
  let tx = p.x - W * .42 + p.dir * W * .07; if (boss || S.won || song) tx = clamp(p.x - W / 2, LEVEL.arena.a - 40, Math.max(LEVEL.arena.a - 40, LEVEL.arena.b + 40 - W)); if (song) tx = p.x - W / 2; tx = Math.max(-300, tx);
  cam.x += (tx - cam.x) * (1 - Math.exp(-dt * 5)); cam.y += (camY() - cam.y) * (1 - Math.exp(-dt * 6));
  zoom += ((fam && fam.on ? Math.min(2.1, W / 330) : state === 'talk' || freeze > 0 ? 1.32 : song ? 1.12 : W > 900 ? 1.12 : 1) - zoom) * (1 - Math.exp(-dt * 4)); hints(); scene(dt); if (song) songDraw(); else if (state !== 'book' && state !== 'done') { hud(); if (card > 0) { card -= dt * (LEVEL.boss ? 2 : 1); /* col boss il titolo sparisce prima: copriva l'avviso d'attacco */ g.globalAlpha = clamp(Math.min(card * 1.6, (3.4 - card) * 3), 0, 1); type(LEVEL.boss ? 'Boss' : `Livello ${LEVEL.n}`, W / 2, H * .2, 24, '#ffc21f'); type(LEVEL.name, W / 2, H * .2 + 44, 52, '#fff1cf'); g.globalAlpha = 1; } }
}
window.ferry = { act, tick(ms) { frame(last + ms); }, p, key, press, release, get S() { return S; }, get state() { return state; }, get F() { return F; }, get boss() { return boss; }, get quiet() { return quiet; }, get shocks() { return shocks; }, get foes() { return foes; }, start, enter, nuova, continua, titolo: title, mondi: map, filmato: cb => film(cb || title), mech, get ID() { return ID; }, get ready() { return ready; }, warp(x, y) { p.x = x; p.y = y; p.vx = p.vy = 0; cam.x = x - W * .4; }, sim(n) { for (let i = 0; i < n && state === 'play'; i++) { step(1 / 120); if (wipe) wipe.t += 1 / 120; } } };
g.canvas.style.pointerEvents = 'none';
let ready = false, gfxOn = false, tuned = '';
async function build() {
  let testo = `Costruisco ${LEVEL.name || INFO(ID)[2]}`; const sayP = v => new Promise(r => { menu('carica', testo, v); setTimeout(r, 0); }); ready = false; menu('carica', testo, 0);
  try {
    if (window.NOGFX) Gfx.render = Gfx.pace = Gfx.portrait = () => { };
    else { if (!gfxOn) { await Gfx.init(cv, v => sayP(v * .2)); gfxOn = true; } await Gfx.load(ID, v => sayP(.2 + v * .5)); size(); }
  } catch (e) { console.error(e); menu('errore', gfxOn ? 'Questo mondo non si è aperto. Ricarica la pagina.' : 'Serve un browser con la grafica 3D (WebGL 2) attiva.'); return; }
  testo = 'Accordo gli strumenti'; if (tuned !== ID) DSP.drop(); tuned = ID; Snd.tempo(ID, LEVEL.bpm, LEVEL.form); const K = DSP.keys(ID); let t = performance.now(); for (let i = 0; i < K.length; i++) { DSP.get(K[i]); if (performance.now() - t > 40) { await sayP(.7 + .3 * i / K.length); t = performance.now(); } }
  ready = true; last = performance.now(); menu('carica', testo, null);
}
const parti = () => { title(); busy = true; build().finally(() => { busy = false; requestAnimationFrame(frame); }); };
document.readyState === 'loading' ? addEventListener('DOMContentLoaded', parti) : parti(); // menu.js si carica dopo questo file
}
