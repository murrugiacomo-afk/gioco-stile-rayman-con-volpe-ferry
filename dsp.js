'use strict';
/* Gli strumenti: ogni nota è calcolata qui come un campione. E la partitura: DSP.score(). Nessun file audio. */
const DSP = (() => {
  const SR = 44100, TP = Math.PI * 2, bank = {}, hz = m => 440 * 2 ** ((m - 69) / 12);
  let seed = 7; const rn = () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;
  const buf = s => new Float32Array(s * SR | 0), tanh = Math.tanh, exp = Math.exp;
  // filtro a stato variabile: lp / bp / hp con taglio modulabile
  function svf(x, fc, q, out = 'lp') { let a = 0, b = 0; const y = new Float32Array(x.length), k = 1 / q; for (let i = 0; i < x.length; i++) { const f = Math.min(typeof fc === 'function' ? fc(i / SR) : fc, 15000), g = Math.tan(Math.PI * f / SR), a1 = 1 / (1 + g * (g + k)), v3 = x[i] - b, v1 = a1 * a + g * a1 * v3, v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; y[i] = out === 'lp' ? v2 : out === 'bp' ? v1 * k : x[i] - k * v1 - v2; } return y; }
  function norm(x, p = .9) { let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); m = p / (m || 1); const n = Math.min(220, x.length); for (let i = 0; i < x.length; i++) x[i] *= m; for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n; return x; }
  const fill = (s, f) => { const x = buf(s); for (let i = 0; i < x.length; i++) x[i] = f(i / SR, i); return x; };
  const noise = s => fill(s, () => rn());
  const add = (x, y, g = 1, at = 0) => { const o = at * SR | 0; for (let i = 0; i < y.length && i + o < x.length; i++) x[i + o] += y[i] * g; return x; };
  // corda pizzicata: armoniche con decadimenti diversi e un filo di inarmonicità
  function string(f, s, o) {
    const x = buf(s), N = Math.min(o.n || 26, 14000 / f | 0);
    for (let n = 1; n <= N; n++) {
      const w = TP * f * n * Math.sqrt(1 + (o.inh || 1e-4) * n * n) / SR, d = (o.d || 2) + (o.dn || 1.1) * n, A = Math.sin(n * Math.PI * (o.pos || .18)) * Math.sin(n * Math.PI * (o.pick || .3)) / n ** (o.tilt || .9), c = 2 * Math.cos(w), r = exp(-d / SR);
      let y1 = Math.sin(-w + n), y2 = Math.sin(-2 * w + n), e = A; for (let i = 0; i < x.length; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; x[i] += y * e; e *= r; }
    }
    const at = (o.at || .0015) * SR; for (let i = 0; i < at; i++) x[i] *= i / at; return x;
  }
  function saw(f, s, o = {}) { let ph = (rn() + 1) / 2; return fill(s, t => { const F = f * (typeof o.p === 'function' ? o.p(t) : 1), d = F / SR; ph += d; if (ph >= 1) ph -= 1; let v = 2 * ph - 1; if (ph < d) { const u = ph / d; v -= u + u - u * u - 1; } else if (ph > 1 - d) { const u = (ph - 1) / d; v -= u * u + u + u + 1; } return v; }); }
  const envl = (x, a, d, s, r) => { const L = x.length / SR; for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] *= Math.min(1, t / a) * (s + (1 - s) * exp(-t / d)) * Math.min(1, (L - t) / r); } return x; };

  const VOW = { a: [820, 1250, 2700], e: [480, 1900, 2600], i: [300, 2250, 3000], o: [470, 880, 2500], u: [330, 750, 2400] };
  const make = {
    kick() { let ph = 0; const x = fill(.36, t => { ph += TP * (47 + 120 * exp(-t * 42) + 380 * exp(-t * 260)) / SR; return tanh(Math.sin(ph) * 1.9 * exp(-t * 9)); }); add(x, svf(noise(.012), 3200, .8, 'bp'), .6); return norm(x); },
    snare() { const n = noise(.26); for (let i = 0; i < n.length; i++) n[i] *= exp(-i / SR * 17); const x = svf(n, 1500, .7, 'hp'); add(x, fill(.2, t => (Math.sin(TP * 192 * t + 2.5 * exp(-t * 60)) + .55 * Math.sin(TP * 331 * t)) * exp(-t * 24)), .75); for (let i = 0; i < x.length; i++) x[i] = tanh(x[i] * 1.8); return norm(x); },
    ghost() { const n = noise(.09); for (let i = 0; i < n.length; i++) n[i] *= exp(-i / SR * 50); const x = svf(n, 2100, .9, 'bp'); add(x, fill(.08, t => Math.sin(TP * 205 * t) * exp(-t * 50)), .5); return norm(x, .5); },
    hat(o) { const L = o === 'o' ? .34 : o === 'r' ? .9 : .07, k = o === 'o' ? 11 : o === 'r' ? 4.5 : 62, F = [2030, 3010, 3690, 4180, 5420, 6170]; const x = fill(L, t => { let v = 0; for (const f of F) v += Math.sign(Math.sin(TP * f * (o === 'r' ? .82 : 1) * t)); return (v * .13 + rn() * .75) * exp(-t * k) + (o === 'r' ? Math.sin(TP * 3100 * t) * .2 * exp(-t * 18) : 0); }); return norm(svf(x, o === 'r' ? 5200 : 7400, .9, 'hp'), .7); },
    crash() { const x = noise(1.9); for (let i = 0; i < x.length; i++) x[i] *= exp(-i / SR * 2.6); return norm(svf(x, 4300, .7, 'hp'), .7); },
    tamb() { const x = fill(.13, t => rn() * (exp(-t * 34) + .6 * exp(-Math.abs(t - .025) * 130)) * (1 + Math.sin(TP * 8300 * t))); return norm(svf(x, 6800, 1.6, 'bp'), .6); },
    clap() { const x = fill(.22, t => rn() * ([0, .011, .023].some(q => t > q && t < q + .006) ? 1 : t > .031 ? exp(-(t - .031) * 24) : .1)); return norm(svf(x, 1500, 1.3, 'bp')); },
    conga(k) { const f = { h: 330, l: 212, s: 350 }[k], x = fill(k === 'l' ? .32 : .2, t => Math.sin(TP * f * t + 1.6 * (1 - exp(-t * 90))) * exp(-t * (k === 's' ? 40 : 15))); const n = svf(noise(.05), k === 's' ? 2400 : 1100, 1.4, 'bp'); for (let i = 0; i < n.length; i++) n[i] *= exp(-i / SR * 90); return norm(add(x, n, k === 's' ? 2.2 : .8), .8); },
    // basso: pollice, strappo, dita, contrabbasso
    bt(m) { const f = hz(m), x = string(f, .62, { d: 3, dn: 1.5, pos: .5, pick: .13, tilt: .75, n: 34 }); const c = svf(noise(.02), 2700, 1.2, 'bp'); add(x, c, .9); add(x, fill(.5, t => Math.sin(TP * f * t) * exp(-t * 5)), .8); for (let i = 0; i < x.length; i++) x[i] = tanh(x[i] * 1.25); return norm(x); },
    bp(m) { const f = hz(m), x = string(f, .34, { d: 6, dn: 1.2, pos: .27, pick: .09, tilt: .42, n: 38, inh: 2.4e-4 }); add(x, svf(noise(.014), 3900, 1, 'bp'), 2); for (let i = 0; i < x.length; i++) x[i] = tanh(x[i] * 1.3); return norm(x, .85); },
    bf(m) { const f = hz(m), x = string(f, .7, { d: 3.4, dn: 2.6, pos: .3, pick: .24, tilt: 1.25, n: 14, at: .006 }); add(x, fill(.7, t => Math.sin(TP * f * t) * exp(-t * 4.5)), .7); return norm(x, .85); },
    bg() { const x = string(82, .07, { d: 45, dn: 5, pos: .2, tilt: .5 }); return norm(svf(add(x, noise(.012), .4), 1500, 1, 'bp'), .55); },
    // chitarra: accordo stoppato e pennata muta
    gt(a) { const [ms, l] = a.split('/'), L = +l, x = buf(L + .05); ms.split(',').forEach((m, i) => add(x, string(hz(+m), L, { d: 5, dn: .85, pos: .13, pick: .21, tilt: .5, n: 24 }), 1, i * .0055)); envl(x, .001, L * .6, .25, .03); for (let i = 0; i < x.length; i++) x[i] = tanh(x[i] * .8); return norm(svf(x, 280, .7, 'hp'), .75); },
    gx(d) { const x = noise(.045); add(x, string(410, .045, { d: 60, tilt: .3 }), 1); return norm(svf(x, +d ? 2300 : 1300, 1.7, 'bp'), .5); },
    pw(m) { const x = buf(.5); for (const q of [0, 7, 12]) for (const dt of [.997, 1.004]) add(x, saw(hz(+m + q) * dt, .5), .5); for (let i = 0; i < x.length; i++) x[i] = tanh(x[i] * 7); return norm(envl(svf(svf(x, 120, .7, 'hp'), 3400, .8), .003, .4, .4, .05), .6); },
    clv(m) { const x = string(hz(m), .3, { d: 7, dn: .5, pos: .09, pick: .42, tilt: .28, n: 34 }); add(x, noise(.004), .7); return norm(svf(x, t => 5200 * exp(-t * 6) + 900, 1.6), .7); },
    ep(m) { const f = hz(m); return norm(fill(1.7, t => (Math.sin(TP * f * t + (1.5 * exp(-t * 2.8) + .25) * Math.sin(TP * f * t)) + .22 * exp(-t * 17) * Math.sin(TP * f * 7.02 * t)) * exp(-t * (1.5 + f / 700)) * Math.min(1, t / .003)), .65); },
    // fiati: tre strumenti leggermente scordati, attacco che scivola nella nota
    hn(a) { const [ms, l, k] = a.split('/'), L = +l, x = buf(L); for (const m of ms.split(',')) for (const [d, g] of [[.996, .9], [1.003, 1], [.5, .35]]) { const v = 4.8 + rn() * .5, late = rn() * .006 + .006; add(x, saw(hz(+m) * d, L, { p: t => (1 - .035 * exp(-t * 55)) * (1 + (t > .18 ? .0045 : 0) * Math.sin(TP * v * t)) * (k === 'f' && t > L * .4 ? 2 ** (-(t - L * .4) / L * 1.6) : 1) }), g, late); } add(x, noise(.05), .3); let y = svf(x, t => 650 + 3900 * Math.min(1, t / .045) * (.55 + .45 * exp(-t * 7)) + (k === 'c' ? 2200 * t / L : 0), 1.05); y = envl(y, .016, .22, k === 'c' ? 1 : .62, Math.min(.09, L * .4)); if (k === 'c') for (let i = 0; i < y.length; i++) y[i] *= .3 + .7 * i / y.length; for (let i = 0; i < y.length; i++) y[i] = tanh(y[i] * .55); return norm(svf(y, 210, .7, 'hp'), .7); },
    st(a) { const [ms, l] = a.split('/'), L = +l, x = buf(L); for (const m of ms.split(',')) for (const d of [.993, 1, 1.006]) add(x, saw(hz(+m) * d, L, { p: t => 1 + .003 * Math.sin(TP * 5.3 * t + d * 900) }), .5); return norm(envl(svf(svf(x, 300, .7, 'hp'), 3300, .7), .12, 9, 1, .25), .5); },
    ld(a) { const [m, l] = a.split('/'), L = +l, f = hz(+m), x = saw(f, L, { p: t => (1 - .06 * exp(-t * 38)) * (1 + .006 * Math.min(1, t * 4) * Math.sin(TP * 5.6 * t)) }); add(x, saw(f * 1.006, L), .7); add(x, saw(f / 2, L), .5); return norm(envl(svf(x, t => 700 + 3000 * exp(-t * 6), 3.2), .008, .4, .7, .05), .6); },
    skank(a) { const x = buf(.16); a.split(',').forEach((m, i) => add(x, string(hz(+m), .16, { d: 14, dn: 1.2, pos: .2, pick: .3, tilt: .7 }), 1, i * .002)); return norm(svf(x, 500, .7, 'hp'), .6); },
    crackle() { const x = buf(3); for (let i = 0; i < 70; i++) { const a = (rn() + 1) / 2 * (x.length - 40) | 0, g = Math.abs(rn()) ** 3; for (let j = 0; j < 14; j++) x[a + j] += rn() * g * exp(-j / 4); } add(x, svf(noise(3), 900, .6), .03); return norm(x, .3); },
    rain() { const x = svf(noise(4), 2600, .5, 'bp'); for (let i = 0; i < 260; i++) { const a = (rn() + 1) / 2 * (x.length - 900) | 0, f = 1500 + Math.abs(rn()) * 4000, g = Math.abs(rn()) * .8; for (let j = 0; j < 700; j++) x[a + j] += Math.sin(TP * f * j / SR) * exp(-j / 90) * g; } return norm(x, .3); },
    // la voce di Ferry: una sillaba, con le formanti della vocale
    vox(a) { const [v, m, l, c] = a.split('/'), L = +l, f = hz(+m), src = saw(f, L, { p: t => (1 - .05 * exp(-t * 30)) * (1 + .009 * Math.min(1, t * 3) * Math.sin(TP * 5.4 * t)) }); add(src, saw(f * 1.004, L), .6); add(src, noise(L), .05); const F = VOW[v] || VOW.a, x = buf(L); F.forEach((q, i) => add(x, svf(src, t => q * (1 - .25 * exp(-t * 28)), [7, 9, 9][i], 'bp'), [1, .8, .4][i])); add(x, svf(src, 260, 1), .25); envl(x, c ? .035 : .015, .5, .8, .06); if (c && 'sztcfgpk'.includes(c)) { const n = noise('szf'.includes(c) ? .08 : .025); envl(n, .004, .02, .3, .01); add(x, svf(n, 'sz'.includes(c) ? 6400 : 2900, 1.2, 'bp'), .9); } return norm(x, .8); },
  };
  const get = k => { if (bank[k] && bank[k].length) return bank[k]; const i = k.indexOf(':'), n = i < 0 ? k : k.slice(0, i), a = i < 0 ? undefined : k.slice(i + 1); return bank[k] = make[n](n[0] === 'b' && n !== 'br' || n === 'clv' || n === 'ep' ? +a : a); };

  /* ---------- PARTITURA ---------- 108 bpm, Mi dorico. Forma: A (riff) 8, B (salita) 8, C (ritornello) 8, D (stacco) 8 */
  const BPM = 108, SD = 60 / BPM / 4;
  const CH = { // fondamentale del basso, chitarra, archi e fiati
    Em: [28, '62,67,71,74', '55,62,66,71', '67,71,76'], A: [33, '61,67,71,74', '55,61,66,69', '67,73,76'], C: [36, '64,67,71,74', '55,60,64,71', '67,72,76'],
    B: [35, '63,69,74,78', '54,57,63,69', '66,69,75'], D: [38, '62,66,69,76', '54,57,62,69', '66,69,74'], G: [31, '62,66,71,74', '55,59,62,66', '67,71,74'], F: [29, '63,69,72,75', '57,60,63,69', '65,69,72'] };
  const FORM = { A: ['Em', 'Em', 'A', 'A', 'Em', 'Em', 'C', 'B'], B: ['C', 'D', 'Em', 'G', 'C', 'D', 'A', 'B'], C: ['Em G', 'A C', 'Em G', 'A B', 'Em G', 'A C', 'G D', 'C B'], D: ['Em', 'Em', 'Em', 'A', 'Em', 'Em', 'C', 'B'] };
  // basso: R fondamentale, O ottava strappata, numeri = gradi, x nota muta
  const BT = { A: ['R . x O . 7 O x . R x 3 4 . 5 7', 'R . R O x . 7 O . x 5 . 4 3 x R', 'R . x O . 7 O x . R . 5 x 7 O .', 'R x R . O . 7 5 x 4 . 5 7 x O 7'], B: ['R . . R . x 5 . O . x 7 . 5 . x', 'R . . R . x 3 . 5 . x 5 7 . O .'], C: ['R . O x R . O 7 r . o x r . o 5', 'R x O . R . 7 O r x o . r r 7 o'], D: ['R . . . x . O . . . x . 7 . 5 .', 'R . . . x . O 7 . . x 3 4 . x .'] };
  const DEG = { R: 0, 3: 3, 4: 5, 5: 7, 7: 10, O: 12, r: 0, o: 12 };
  const DR = { A: ['K..k..K.  ..K..K..', 'x.xxx.xxx.xxx.xo'], K1: 'K..k..K...K..k..', K2: 'K..k..K...K.k..K', KC: 'K..k..K.K.K..k.k', S: '....S..g.g..S..g', SF: '....S..g.gS.S.SS', H1: 'x.xxx.xxx.xxx.xo', HC: 'x.o.x.o.x.o.x.o.' };
  const GT = ['..x.s.x..s.xs.x.', 's.x..sx.s.x.x..s'], CLV = { A: [0, 64, 0, 67, 0, 0, 69, 0, 71, 0, 0, 69, 67, 0, 64, 62], D: [64, 0, 64, 67, 0, 69, 0, 70, 71, 0, 74, 71, 0, 69, 67, 0] };
  // melodia del ritornello [battuta 0-7]: [passo, nota, durata in passi]
  const MEL = [[[0, 76, 3], [4, 79, 2], [6, 78, 1], [7, 76, 3], [11, 74, 2], [14, 71, 2]], [[0, 73, 4], [6, 76, 2], [8, 79, 5], [14, 76, 2]], [[0, 76, 3], [4, 79, 2], [6, 81, 1], [7, 83, 5], [13, 81, 1], [14, 79, 2]], [[0, 81, 3], [4, 79, 2], [6, 76, 2], [8, 78, 3], [12, 75, 4]], [[0, 76, 3], [4, 79, 2], [6, 78, 1], [7, 76, 3], [11, 74, 2], [14, 71, 2]], [[0, 73, 4], [6, 76, 2], [8, 79, 5], [14, 83, 2]], [[0, 86, 4], [5, 83, 3], [8, 81, 3], [12, 78, 4]], [[0, 79, 4], [5, 76, 2], [8, 75, 2], [10, 78, 2], [12, 83, 4]]];
  const BBOSS = ['R R x R O x R R x R 6 5 R x 4 3', 'R R x R O x R R x R 3 # 4 5 7 O'], DB = { ...DEG, 6: 11, '#': 4 };

  function score(i, S) {
    const ev = [], s = i % 16, bar = i >> 4, E = (k, v, bus, dt = 0) => ev.push([k, v, bus, dt]), hum = () => (rn()) * .003, sw = s % 2 ? SD * .17 : 0;
    const ch = (sec, b, st) => { const p = FORM[sec][b % 8].split(' '); return CH[p[1] && st >= 8 ? p[1] : p[0]]; };
    const bass = (t, R, tab = DEG, lo = 'bt') => { const c = t.split(' ')[s]; if (c === '.') return; if (c === 'x') return E('bg', .5, 'bass', sw); const n = R + tab[c] + (tab[c] === undefined ? 0 : 0), hi = 'O7o'.includes(c) && s % 4; E((hi ? 'bp:' : lo + ':') + n, hi ? .62 : .8, 'bass', sw + hum()); };
    const kit = (K, Sn, Ht, hv = 1) => { if (K[s] === 'K') E('kick', .95, 'drum', sw); if (K[s] === 'k') E('kick', .55, 'drum', sw); if (Sn[s] === 'S') { E('snare', .8, 'drum', sw + .004); } if (Sn[s] === 'g') E('ghost', .4 + rn() * .1, 'drum', sw + hum()); if (Ht[s] === 'x') E('hat:c', (s % 4 ? .26 : .42) * hv, 'drum', sw + hum()); if (Ht[s] === 'o') E('hat:o', .34 * hv, 'drum', sw); };
    if (S.mode === 'sad') {
      const N = [[52, 59, 62, 66], [48, 55, 59, 64], [45, 52, 60, 67], [47, 54, 57, 63]][bar % 4], up = [71, 67, 72, 66];
      if (s % 4 === 0) E('ep:' + (N[s / 4] + 12), .5, 'keys', hum() * 4); if (s === 0) E('bf:' + (N[0] - 12), .5, 'keys'); if (s === 6 && bar % 2 === 0) E('ep:' + (up[bar % 4] + 12), .3, 'keys'); if (s === 11 && bar % 4 === 3) E('ep:83', .22, 'keys');
      if (i % 20 === 0) E('crackle', .5, 'amb'); if (i % 24 === 0) E('rain', .55, 'amb'); return ev;
    }
    const TU = api.tunes && api.tunes[S.mode];
    if (TU) { // gli altri mondi (music.js): nel finale il passo 0 è la prima nota cantata
      if (S.song != null && i < S.song * 4) { const k = i - S.song * 4; TU.conta(k, (k % 16 + 16) % 16, E); return ev; }
      TU.score(S.song != null ? i - S.song * 4 : i, S, E); const L = S.boss || S.song != null ? 3 : S.level || 0; return L > 2 ? ev : ev.filter(e => !(e[2] === 'gtr' && L < 1 || e[2] === 'horn' && L < 2 || e[2] === 'lead' && L < 3)); // gli strati chiusi non si suonano
    }
    if (S.mode !== 'funk') return ev;
    if (S.boss) {
      const R = [28, 28, 31, 29][bar % 4], C = [CH.Em, CH.Em, CH.G, CH.F][bar % 4];
      kit(bar % 2 ? 'K.kK..K.K.kK..kk' : 'K.kK..K.K.kK..K.', bar % 4 === 3 ? '....S..g.gS.SSSS' : DR.S, 'xxxxxxxxxxxxxxxo', .9); if (s % 4 === 2) E('tamb', .4, 'drum', sw); if (i % 64 === 0) E('crash', .5, 'drum');
      bass(BBOSS[bar % 2], R, DB); if (s === 0 || s === 3 || s === 6) E('pw:' + (R + 12), .42, 'gtr'); if (s === 10 || s === 12) E('pw:' + (R + 18 - (s === 12 ? 1 : 0)), .4, 'gtr'); if (s % 2 && s % 4 === 3) E('gx:1', .3, 'gtr', sw);
      if (bar % 4 === 3 && s === 0) E(`hn:${C[3]}/1.9/c`, .55, 'horn'); if (bar % 4 < 2 && (s === 0 || s === 3)) E(`hn:${C[3]}/.13/s`, .5, 'horn', sw); if (bar % 4 === 1 && s === 8) E('hn:70,76,79/.7/f', .5, 'horn'); if (s === 0 && bar % 2 === 0) E(`st:${C[2]}/4.4`, .22, 'pad');
      const c = [64, 0, 64, 65, 0, 64, 0, 70, 69, 0, 67, 0, 65, 64, 0, 62][s]; if (c) E('clv:' + (c + (bar % 4 === 2 ? 3 : 0)), .36, 'lead', sw); return ev;
    }
    if (S.song != null) { // il gran finale: ogni verso cambia genere, due battute ciascuno
      const k = i - S.song * 4; if (k < 0) { if (s % 4 === 0) E('hat:c', .5, 'drum'); if (s === 12) E('snare', .5, 'drum'); return ev; }
      const v = k >> 5, b = (k >> 4) % 2, q = k % 16;
      if (v === 1) { const C = b ? CH.A : CH.Em; if (q === 8) { E('kick', .95, 'drum'); E('ghost', .7, 'drum'); } if (q % 4 === 2) E('hat:c', .4, 'drum', SD * .2); if (q === 14) E('hat:o', .3, 'drum'); if (q % 8 === 4) E('skank:' + C[1], .62, 'echo'); if (q === 12) E('skank:' + C[1], .4, 'echo'); const n = [0, , , 0, , , 7, , , , 10, , 12, , 7, ,][q]; if (n !== undefined) E('bf:' + (C[0] + n), .95, 'bass'); if (q === 0) E('ghost', .6, 'echo'); return ev; }
      if (v === 2) { const R = b ? (q < 8 ? 36 : 35) : (q < 8 ? 28 : 31); if (q % 4 === 0) E('kick', .9, 'drum'); if (q % 4 === 2) E('snare', .75, 'drum'); if (q % 2 === 0) { E('hat:o', .3, 'drum'); E('pw:' + (R + 12), .5, 'gtr'); E('bt:' + R, .75, 'bass'); } if (k === 64) E('crash', .7, 'drum'); return ev; }
      if (v === 3) { const w = b ? [36, 40, 35, 39] : [28, 31, 33, 34], C = b ? (q < 8 ? CH.C : CH.B) : CH.Em; if (q % 4 === 0) { E('bf:' + w[q / 4], .95, 'bass'); E('hat:r', .5, 'drum'); } if (q % 8 === 7) E('hat:r', .32, 'drum', -SD * .33); if (q % 8 === 4) E('hat:c', .45, 'drum'); if (q === 7 || q === 0) for (const m of C[1].split(',')) E('ep:' + m, .34, 'keys', q ? -SD * .33 : 0); if (q === 13) E('ghost', .5, 'drum'); return ev; }
      if (v > 4) return ev; S = { ...S, level: 3 }; i = 256 + k; if (k % 32 === 0) E('crash', .55, 'drum');
    }
    const sec = S.song != null ? 'C' : (S.form || 'ABCD')[(bar >> 3) % 4], b = bar % 8, C = ch(sec, b, s), last = b === 7, L = S.level;
    // batteria e percussioni
    if (b === 0 && s === 0 && sec !== 'D') E('crash', .4, 'drum');
    if (sec === 'D') { if (s % 4 === 0 && b > 3) E('kick', .7, 'drum'); if (s % 8 === 4) E('clap', .5, 'drum'); if (b > 5) kit(DR.K1, last ? DR.SF : DR.S, DR.H1); }
    else kit(sec === 'C' ? DR.KC : b % 2 ? DR.K2 : DR.K1, last ? DR.SF : DR.S, sec === 'C' ? DR.HC : DR.H1);
    const cg = 'h.lsh.sl..hsl.hl'[s]; if (cg !== '.' && (sec === 'D' || L >= 1)) E('conga:' + cg, sec === 'D' ? .5 : .24, 'drum', sw + hum()); if (sec === 'C' && s % 4 === 2) E('tamb', .34, 'drum', sw); if (sec === 'C' && s % 8 === 4) E('clap', .3, 'drum');
    // basso
    const T = BT[sec]; let R = C[0]; bass(T[b % T.length], R);
    // tastiere
    if (sec === 'B' || sec === 'C' ? s === 0 || (sec === 'C' && s === 8) : s === 0 && b % 2 === 0) for (const m of C[2].split(',')) E('ep:' + (+m + 12), .2, 'keys'); if (sec === 'A' && s === 10 && b % 2) for (const m of C[2].split(',')) E('ep:' + (+m + 12), .15, 'keys', sw);
    if (sec === 'D' && CLV.D[s]) E('clv:' + CLV.D[s], .4, 'keys', sw + hum()); if (sec === 'A' && L >= 2 && CLV.A[s] && b > 3) E('clv:' + CLV.A[s], .24, 'keys', sw);
    // chitarra con il wah
    const g = GT[b % 2][s]; if (sec !== 'D' || b > 3) { if (g === 'x') E(`gt:${C[1]}/${sec === 'B' ? .3 : .13}`, .5, 'gtr', sw + hum()); if (g === 's') E('gx:' + (s & 1), .34, 'gtr', sw); }
    // archi e fiati
    if (sec === 'B' && s === 0) E(`st:${C[2]}/2.25`, .34, 'pad'); if (sec === 'C' && s % 8 === 0) E(`st:${C[2]}/1.15`, .24, 'pad');
    const H = (n, l, k = 's', v = .5) => E(`hn:${n}/${l}/${k}`, v, 'horn', sw);
    if (sec === 'A') { if (b % 4 === 1) { if (s === 10 || s === 11) H('67,71,76', .1); if (s === 14) H('69,73,78', .24, 'f'); } if (b % 4 === 3) { if (s === 0 || s === 3 || s === 6) H(C[3], s === 6 ? .3 : .11); if (last && s === 8) H('66,71,75', 1.05, 'c'); } }
    if (sec === 'B') { if (last && s === 0) H('66,69,75', 2.1, 'c'); else if (s === 0 && b % 2) H(C[3], .5, 'f', .36); }
    if (sec === 'C') { if (s === 0 || s === 8) H(C[3], .12); if (s === 3 || s === 11) H(C[3], .12, 's', .4); if (s === 6 && b % 2) H(C[3], .22, 'f'); }
    if (sec === 'C' && !S.song) for (const [a, m, l] of MEL[b]) if (a === s) E(`ld:${m}/${(l * SD * .95).toFixed(2)}`, .46, 'lead', sw);
    if (sec === 'A' && b % 4 === 2 && s % 2 === 0 && L >= 3) { const m = [0, 0, 76, 79, 81, 79, 76, 0][s / 2]; if (m) E(`ld:${m}/.2`, .32, 'lead', sw); }
    return ev;
  }
  /* Dal testo alla melodia: una nota per sillaba, sull'armonia del momento */
  function sing(line, v, id) {
    const TU = api.tunes && api.tunes[id], bpm = TU ? TU.bpm : BPM, vb = TU ? TU.vb : 8;
    const SC = (TU ? TU.sc : [[64, 67, 69, 71, 69, 67, 71, 74, 71, 69, 67, 66, 67, 64], [64, 64, 67, 69, 67, 64, 62, 61, 64, 67, 64, 62, 61, 57], [71, 71, 74, 74, 71, 69, 67, 67, 69, 71, 67, 66, 66, 71], [67, 71, 74, 73, 71, 67, 66, 64, 67, 71, 74, 75, 78, 76]])[v % 4];
    const syl = [...line.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').matchAll(/([^aeiou]*)([aeiou])[iu]?(?![\u0300-\u036f])/g)].slice(0, 20), N = Math.max(1, syl.length), sp = vb * .75 / Math.max(N, 8);
    if (TU) { // negli altri mondi: sillabe sulla griglia del genere e voce col carattere del posto
      const gr = id === 'jazz' ? sp >= 1 / 3 ? 3 : 6 : 4, T = syl.map((_, i) => Math.round(i * sp * gr) / gr);
      return syl.map((m, i) => { const l = i === N - 1 ? .85 : Math.max(.12, Math.min(.6, (T[i + 1] - T[i]) * 60 / bpm * .95)), c = (m[1].match(/[bcdfgklmnpqrstvz]/) || [''])[0]; return { t: T[i], k: `vx:${TU.voce}/${m[2]}/${SC[i === N - 1 ? 13 : Math.floor(i * 13 / N)]}/${l.toFixed(2)}/${c}` }; });
    }
    return syl.map((m, i) => { const l = i === N - 1 ? .85 : Math.max(.13, sp * 60 / bpm * .93), c = (m[1].match(/[bcdfgklmnpqrstvz]/) || [''])[0]; return { t: i * sp, k: `vox:${m[2]}/${SC[i === N - 1 ? 13 : Math.floor(i * 13 / N)]}/${l.toFixed(2)}/${c}` }; });
  }
  // i campioni degli effetti: pronti prima, così il gioco non inciampa
  const FXK = ['kick', 'crash', 'gx:0', 'gx:1', 'bt:40', 'bp:40', 'bp:52'], TALK = [...'aeiou'].flatMap(v => [38, 57, 59, 61].map(m => `vox:${v}/${m}/0.08/`));
  function keys(id) {
    if (id && id !== 'funk') {
      const K = new Set(), T = api.tunes[id], st = T.len * 16, go = (S, a, b) => { for (let i = a; i < b; i++) for (const e of score(i, { mode: id, ...S })) K.add(e[0]); };
      for (let l = 0; l < 4; l++) go({ level: l }, 0, st); go({ boss: true, level: 3 }, 0, 256); go({ song: 8, level: 3 }, 0, 32 + T.vb * 16 + 128); for (const k of [...FXK, ...(T.fxk || []), ...TALK]) K.add(k); return [...K];
    }
    const K = new Set(['crackle', 'rain']); for (let i = 0; i < 512; i++) for (const e of score(i, { mode: 'funk', level: 3 })) K.add(e[0]); for (let i = 0; i < 64; i++) { for (const e of score(i, { mode: 'funk', boss: true })) K.add(e[0]); for (const e of score(i, { mode: 'sad' })) K.add(e[0]); } for (let i = 0; i < 160; i++) for (const e of score(i, { mode: 'funk', song: 0 })) K.add(e[0]); for (const k of [...FXK, 'hn:67,71,76/.3/s', ...[64, 67, 71, 74, 76, 78, 79, 83, 88].map(m => 'ep:' + m), ...TALK]) K.add(k); return [...K];
  }
  const api = { SR, BPM, bank, get, score, sing, keys, svf, noise, make, tools: { buf, norm, fill, add, string, saw, envl, hz, rn }, drop() { for (const k in bank) delete bank[k]; } }; return api;
})();
if (typeof module !== 'undefined') module.exports = DSP;
