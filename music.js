'use strict';
/* Le colonne sonore degli altri mondi. Tutto originale: dei maestri di ogni genere c'è lo spirito, non le melodie.
   Prima gli strumenti (campioni calcolati, veloci: tavole d'onda e filtri a blocchi), poi le cinque partiture. */
const TUNES = (() => {
  const SR = DSP.SR, TP = Math.PI * 2, { norm, hz } = DSP.tools, make = DSP.make, sin = Math.sin, exp = Math.exp, A = a => a.split('/'), N = a => a.split(',').map(Number);
  const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647, r1 = rng(4242), R = () => r1() * 2 - 1;

  /* ---------- FERRI DEL MESTIERE ---------- */
  const buf = s => new Float32Array(s * SR | 0);
  const pool = (() => { let p; return () => { if (!p) { p = new Float32Array(SR * 3); for (let i = 0; i < p.length; i++) p[i] = R(); } return p; }; })();
  const nz = s => { const n = s * SR | 0, p = pool(), o = r1() * (p.length - n) | 0; return p.slice(o, o + n); };
  const fill = (s, f) => { const x = buf(s); for (let i = 0; i < x.length; i++) x[i] = f(i / SR); return x; };
  const add = (x, y, g = 1, at = 0) => { const o = at * SR | 0, n = Math.min(y.length, x.length - o); for (let i = 0; i < n; i++) x[i + o] += y[i] * g; return x; };
  const soft = v => v > 3 ? 1 : v < -3 ? -1 : v * (27 + v * v) / (27 + 9 * v * v);
  // distorsione a frequenza doppia: meno sporcizia da ribaltamento
  function dist(x, g) { const y = new Float32Array(x.length); let p = 0, q = 0; for (let i = 0; i < x.length; i++) { const a = soft((p + x[i]) * .5 * g), b = soft(x[i] * g); y[i] = .25 * q + .5 * a + .25 * b; q = b; p = x[i]; } return y; }
  // attacco, decadimento verso s, rilascio
  function env(x, a, d, s, r) { const n = x.length, na = a * SR, nr = r * SR, k = exp(-1 / (d * SR)); let e = 1; for (let i = 0; i < n; i++) { let v = s + (1 - s) * e; e *= k; if (i < na) v *= i / na; if (n - i < nr) v *= (n - i) / nr; x[i] *= v; } return x; }
  const dec = (x, k) => { const q = exp(-k / SR); let e = 1; for (let i = 0; i < x.length; i++) { x[i] *= e; e *= q; } return x; };
  // filtro a stato variabile, coefficienti ogni 32 campioni
  function fl(x, fc, q, out = 'lp') {
    const n = x.length, y = new Float32Array(n), k = 1 / q, fn = typeof fc === 'function'; let a = 0, b = 0, a1, g = 0;
    for (let i = 0; i < n; i += 32) {
      if (fn || !i) { g = Math.tan(Math.PI * Math.min(fn ? fc(i / SR) : fc, 15000) / SR); a1 = 1 / (1 + g * (g + k)); }
      const e = Math.min(n, i + 32); for (let j = i; j < e; j++) { const v1 = a1 * (a + g * (x[j] - b)), v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; y[j] = out === 'lp' ? v2 : out === 'bp' ? v1 * k : x[j] - k * v1 - v2; }
    } return y;
  }
  const peak = (x, f, q, g) => add(x, fl(x, f, q, 'bp'), g);
  // tavole d'onda a banda limitata
  const WV = { saw: n => 1 / n, dolce: n => n ** -1.55, ancia: n => (n % 2 ? 1 : .42) / n ** .85, glot: n => n ** -1.25, quad: n => n % 2 ? 1 / n : 0 }, tabs = {};
  function tab(kind, f) {
    const h = Math.max(1, Math.min(320, 15500 / f)), H = h < 12 ? h | 0 : Math.round(2 ** (Math.round(Math.log2(h) * 3) / 3)), id = kind + H; if (tabs[id]) return tabs[id];
    const T = new Float32Array(2049); for (let n = 1; n <= H; n++) { const a = WV[kind](n) * .6; if (!a) continue; const w = TP * n / 2048, c = 2 * Math.cos(w); let y1 = sin(-w), y2 = sin(-2 * w); for (let i = 0; i < 2049; i++) { const y = c * y1 - y2; y2 = y1; y1 = y; T[i] += y * a; } } return tabs[id] = T;
  }
  // una voce: vib in semitoni, sc = scivolata d'attacco in semitoni, st = quanto dura, cade = discesa finale
  function vc(x, kind, f, o = {}) {
    const T = tab(kind, f), n = x.length, at = (o.at || 0) * SR | 0, g = o.g || 1, vib = o.vib || 0, vr = (o.vr || 5.4) * (1 + .05 * R()), vt = o.vt || .22, sc = o.sc || 0, st = o.st || .03, ph = R() * 3, L = n / SR; let p = (R() + 1) * 1023;
    for (let i = at; i < n; i += 32) {
      const t = (i - at) / SR, v = vib * Math.min(1, Math.max(0, (t - vt * .6) / vt)) * sin(TP * vr * t + ph) + (sc ? sc * exp(-t / st) : 0) - (o.cade ? o.cade * Math.max(0, t / L - .55) : 0), inc = f * 2048 / SR * 2 ** (v / 12), e = Math.min(n, i + 32);
      for (let j = i; j < e; j++) { const q = p | 0, a = T[q]; x[j] += g * (a + (T[q + 1] - a) * (p - q)); p += inc; if (p >= 2048) p -= 2048; }
    } return x;
  }
  const ens = (x, kind, ms, det, o = {}) => { for (const m of ms) for (const d of det) vc(x, kind, hz(m) * 2 ** (d / 1200), o); return x; };
  // modi risonanti [frequenza, ampiezza, smorzamento]
  function modes(s, L) { const x = buf(s); for (const [f, a, d] of L) { if (f > 15000 || !a) continue; const w = TP * f / SR, c = 2 * Math.cos(w), r = exp(-d / SR), n = Math.min(x.length, 9 / d * SR | 0); let y1 = 0, y2 = -sin(w) * a / r, c1 = c * r, c2 = r * r; for (let i = 0; i < n; i++) { const y = c1 * y1 - c2 * y2; y2 = y1; y1 = y; x[i] += y; } } return x; }
  const corda = (f, s, o) => { const L = [], n = Math.min(o.n, 14000 / f | 0); for (let k = 1; k <= n; k++) L.push([f * k * Math.sqrt(1 + (o.inh || 1e-4) * k * k), sin(k * Math.PI * o.pick) * (o.pos ? sin(k * Math.PI * o.pos) : 1) / k ** o.tilt, o.d + o.dn * k]); return modes(s, L); };
  // vocali: cinque formanti, dal grave all'acuto
  const VOW = { a: [760, 1180, 2650, 3300], e: [470, 1850, 2600, 3400], i: [300, 2200, 2950, 3500], o: [450, 830, 2550, 3250], u: [330, 700, 2400, 3200] };
  function bocca(src, v, f0, o = {}) { const F = VOW[v] || VOW.a, y = buf(src.length / SR), k = o.k || 1; F.forEach((q, i) => add(y, fl(src, o.open && i < 2 ? t => q * k * (1 - .28 * exp(-t * 26)) : Math.max(q * k, i ? 0 : f0 * 1.02), [5, 7, 9, 9][i], 'bp'), [1, .75, .38 * (o.sing || 1), .22 * (o.sing || 1)][i])); return add(y, fl(src, Math.max(280, f0 * 1.1), 1), o.body || .22); }

  Object.assign(make, {
    /* DUB */
    dbs(a) { const [m, l] = A(a), f = hz(+m), x = vc(buf(+l), 'dolce', f, { sc: .35, st: .02 }); add(x, fill(+l, t => sin(TP * f * t)), .5); const y = fl(dist(x, 2.6), t => 620 + 700 * exp(-t * 14), .9); return norm(env(y, .006, .5, .72, .045), .9); },
    kd() { let p = 0; const x = fill(.42, t => { p += TP * (46 + 95 * exp(-t * 38)) / SR; return soft(sin(p) * 1.5 * exp(-t * 8)); }); return norm(add(x, fl(nz(.012), 2300, .8, 'bp'), .5)); },
    rim() { return norm(add(modes(.1, [[1710, 1, 60], [930, .7, 70], [2650, .35, 95]]), dec(fl(nz(.02), 3200, 1, 'bp'), 200), .6), .7); },
    tb(k) { const f = { h: 410, m: 305, l: 228 }[k], x = modes(.42, [[f, 1, 9], [f * 1.52, .55, 12], [f * 2.12, .4, 15], [f * 2.7, .25, 20], [f * 3.4, .16, 26]]); return norm(add(x, dec(fl(nz(.05), 3600, .9, 'bp'), 70), .7), .7); },
    sk(ms) { const x = buf(.17); N(ms).forEach((m, i) => add(x, corda(hz(m), .16, { n: 18, d: 15, dn: 1.5, pos: .2, pick: .3, tilt: .6 }), 1, i * .003)); return norm(fl(dist(x, 1.4), 620, .8, 'hp'), .6); },
    og(a) { const [ms, l] = A(a), L = +l, x = buf(L); for (const m of N(ms)) { const f = hz(m), k = Math.min(1, 330 / f); for (const [h, g] of [[1, 1], [2, .7 * k], [3, .3 * k], [4, .22 * k], [6, .1 * k]]) { const w = TP * f * h / SR; let p = R(); for (let i = 0; i < x.length; i++) { p += w; x[i] += g * sin(p); } } } add(x, fl(nz(.008), 2600, 1, 'bp'), .8); for (let i = 0; i < x.length; i++) x[i] *= 1 + .1 * sin(TP * 6.3 * i / SR); return norm(env(dist(x, .35), .004, 1, 1, .025), .55); },
    ml(a) { // melodica: due ance vicine, soffio, tremolo del fiato
      const [m, l] = A(a), L = +l, f = hz(+m), x = buf(L); vc(x, 'ancia', f * .9985, { sc: -.5, st: .03, vib: .1, vr: 5 }); vc(x, 'ancia', f * 1.0025, { sc: -.7, st: .035, g: .75, vib: .1, vr: 5 }); add(x, fl(nz(L), 2600, .7, 'bp'), .11);
      let y = fl(x, t => 1900 + 1300 * Math.min(1, t / .04), .8); y = peak(fl(y, 330, .7, 'hp'), 1050, 1.6, .7); for (let i = 0; i < y.length; i++) { const t = i / SR; y[i] *= 1 + .16 * Math.min(1, t * 2.4) * sin(TP * 5 * t); } return norm(env(y, .022, .4, .82, .07), .6); },
    sir(d) { let p = 0; const x = fill(1.7, t => { p += (+d ? 820 - 300 * t : 560 + 190 * sin(TP * 4.5 * t)) * 2048 / SR; return tab('quad', 700)[p & 2047] * exp(-t * 1.5); }); return norm(fl(x, 1500, 1), .3); },

    /* PUNK */
    gd(a) { // muro di chitarra: due corde doppie, distorsione, cassa da 4 coni
      const [r, l, mu] = A(a), L = +l, m = +mu === 1, x = ens(buf(L), 'saw', [+r, +r + 7, +r + 12], [-5, 6], { g: .3 }); add(x, dec(nz(.012), 260), .8); if (m) dec(x, 11);
      let y = dist(fl(x, 110, .7, 'hp'), 11); y = fl(fl(y, m ? t => 1100 + 2600 * exp(-t * 34) : 6200, .75), 6800, .7); peak(y, 2500, 1.2, .7); y = fl(y, 125, .8, 'hp'); return norm(env(y, .002, m ? .05 : .9, m ? .12 : .74, .025), .62); },
    ol(a) { const [m, l] = A(a), L = +l, f = hz(+m), o = { sc: -.8, st: .025, vib: .22, vr: 5.8, vt: .16 }, x = vc(vc(buf(L), 'saw', f, o), 'saw', f / 2, { ...o, g: .8 }); add(x, dec(nz(.01), 300), .4); let y = dist(x, 5); y = peak(fl(fl(y, 3600, .8), 5000, .7), 1500, 1.4, .6); return norm(env(fl(y, 260, .7, 'hp'), .004, .6, .8, .035), .6); },
    pb(m) { const f = hz(+m), x = corda(f, .34, { n: 34, d: 3, dn: .8, pick: .13, tilt: .42, inh: 3e-5 }); add(x, dec(fl(nz(.02), 2600, 1.1, 'bp'), 150), 1.6); add(x, fill(.34, t => sin(TP * f * t)), .35); peak(x, 900, 1.2, .7); return norm(env(dist(x, .9), .001, .5, .75, .03), .9); },
    gv(a) { const [v, m, l] = A(a), L = +l, f = hz(+m), x = buf(L); for (const [d, t] of [[0, 0], [.16, .012], [-.17, .02], [.07, .03], [-12.08, .008], [-11.95, .024]]) vc(x, 'glot', f * 2 ** (d / 12), { at: t, sc: -1.6, st: .035, cade: L > .25 ? .4 : 1 }); add(x, nz(L), .22); return norm(env(dist(bocca(x, v, f, { body: .1, open: 1 }), 2.2), .014, .3, .8, .07), .7); },
    stk() { return norm(modes(.07, [[2450, 1, 80], [3900, .5, 110], [1300, .4, 90]]), .6); },
    tom(m) { const f = hz(+m); let p = 0; const x = fill(.4, t => { p += TP * f * (1 + .5 * exp(-t * 32)) / SR; return (sin(p) + .3 * sin(p * 1.59) * exp(-t * 14)) * exp(-t * 9); }); return norm(add(x, dec(fl(nz(.03), 2200, .8, 'bp'), 90), .7), .9); },

    /* JAZZ */
    cb(a) { // contrabbasso: dito, legno, un filo di "mwah"
      const [m, l] = A(a), f = hz(+m), L = +l, x = corda(f, L, { n: 26, d: 1.7, dn: 1.1, pick: .27, tilt: .62, inh: 4e-5 }); add(x, fill(L, t => sin(TP * f * t) * exp(-t * 2.6)), .12); peak(x, 190, 1, .5); peak(x, 760, 1.4, 1.5); add(x, dec(fl(nz(.03), 950, 1, 'bp'), 110), .5); let q = 0; for (const v of x) q = Math.max(q, Math.abs(v)); return norm(env(fl(dist(x, 2.2 / q), t => 1100 + 1500 * exp(-t * 9), .7), .007, 1, 1, .06), .9); },
    pn(a) { // piano: due corde per tasto, decadimento doppio, martelletto; l = quando si alza il dito
      const [m, v, l] = A(a), f = hz(+m), hard = +v, L = l ? +l : 1.4, P = [], n = Math.min(hard ? 26 : 16, 13000 / f | 0), inh = 1.1e-4 * f / 260; for (let k = 1; k <= n; k++) { const w = f * k * Math.sqrt((1 + inh * k * k) / (1 + 4 * inh)), g = (.35 + Math.abs(sin(k * Math.PI * .12))) * exp(-k * f / (hard ? 3400 : 1900)), d = 1.1 + f / 520 + .22 * k; P.push([w * .9995, g, d * 2.6], [w * 1.0007, g * .55, d]); }
      const x = modes(L, P); add(x, dec(fl(nz(.03), 700 + f, 1, 'bp'), 130), hard ? .45 : .25); return norm(env(x, .0015, 3, 1, l < 1 ? .09 : .3), .7); },
    tp(a) { // tromba con sordina: niente fondamentale, naso a 1.6 kHz, aria
      const [m, l] = A(a), L = +l, f = hz(+m), x = vc(buf(L), 'saw', f, { sc: -.7, st: .035, vib: .24, vr: 5.2, vt: .3 }); const y = fl(x, 1550, 2.6, 'bp'); add(y, fl(x, 2700, 2.4, 'bp'), .6); add(y, fl(x, Math.max(600, f), 1.1, 'bp'), .3); add(y, fl(nz(L), 3600, .8, 'bp'), .06); return norm(env(fl(y, 6500, .7), .022, .3, .74, Math.min(.09, L * .3)), .6); },
    sax(a) { const [ms, l] = A(a), L = +l, x = ens(buf(L), 'saw', N(ms), [-7, 6], { sc: -.45, st: .04, vib: .16, vr: 4.9, g: .4 }); add(x, nz(L), .05); let y = fl(x, t => 700 + 2300 * Math.min(1, t / .05) * (.6 + .4 * exp(-t * 6)), .9); y = peak(y, 620, 1.5, .6); return norm(env(fl(y, 160, .7, 'hp'), .025, .3, .75, .08), .6); },
    rd(k) { const c = +k, L = c ? 1.1 : .75, P = []; const q = rng(77); for (let i = 0; i < 26; i++) P.push([2900 + q() * 7600, .25 + q() * .5, 5 + q() * 6]); P.push([3420, 1.6, 16], [5130, 1.1, 22]); if (c) P.push([1180, 1.5, 7], [1790, 1.1, 8]); const x = modes(L, P); add(x, dec(fl(nz(L), 6200, .7, 'hp'), 7), 1.4); return norm(env(x, .001, 9, 1, .15), .55); },
    br(k) { const w = k === 'w', L = w ? .42 : .24, x = nz(L); for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] *= w ? sin(Math.PI * t / L) ** 2 * (.7 + .3 * sin(TP * 31 * t)) : exp(-t * 18); } const y = fl(x, w ? 3000 : 2300, .55, 'bp'); if (!w) add(y, modes(.12, [[205, 1, 38], [340, .5, 50]]), .35); return norm(y, w ? .28 : .5); },
    tk(k) { return norm(modes(.09, (+k ? [2100, 3300, 5200] : [1560, 2480, 4100]).map((f, i) => [f, 1 / (i + 1), 75 + i * 30])), .7); },

    /* TECHNO */
    k9() { let p = 0; const x = fill(.36, t => { p += TP * (50 + 210 * exp(-t * 42)) / SR; return soft(sin(p) * 2.3 * exp(-t * 8.5)); }); return norm(add(x, fl(nz(.007), 3900, .8, 'bp'), .55)); },
    ac(a) { // basso acido: filtro a quattro poli che strilla, poi distorsione
      const [m, c, ac, sl] = A(a), f = hz(+m), L = +sl ? .26 : .15, F = 230 * 2 ** (+c * .52), ex = +ac ? 3.6 : 2, x = vc(buf(L), 'saw', f, +sl ? { sc: -sl, st: .04 } : {}); const q = 2.2 + Math.min(4, +c * .6), cut = t => Math.min(6800, F * (1 + ex * exp(-t * (+ac ? 13 : 24)))); const y = dist(fl(fl(x, cut, .8), cut, q), +ac ? 2.4 : 1.6); return norm(env(fl(y, 70, .7, 'hp'), .002, .12, .5, .025), +ac ? .66 : .52); },
    sb(m) { const f = hz(+m), x = fill(.17, t => sin(TP * f * t) + .28 * sin(TP * 2 * f * t) + .12 * sin(TP * 3 * f * t)); return norm(env(dist(x, 1.2), .008, .1, .75, .05), .85); },
    cst(a) { const [ms, c] = A(a), x = ens(buf(.42), 'saw', N(ms), [-9, 8], { g: .3 }); return norm(env(fl(fl(x, t => 420 * 2 ** (+c * .55) * (1 + 3.4 * exp(-t * 11)), 1.7), 190, .7, 'hp'), .002, .11, .16, .1), .6); },
    ar(m) { const f = hz(+m); return norm(add(fill(.32, t => sin(TP * f * t + 1.9 * exp(-t * 22) * sin(TP * f * 2 * t)) * exp(-t * 12)), fill(.12, t => sin(TP * f * 3.98 * t) * exp(-t * 40)), .2), .5); },
    pd(a) { const [ms, l] = A(a), L = +l, x = ens(buf(L), 'saw', N(ms), [-14, -4, 5, 13], { g: .2, vib: .06, vr: .8 }); return norm(env(fl(fl(x, t => 450 + 1700 * sin(Math.PI * Math.min(1, t / L)), .9), 170, .7, 'hp'), .35, 9, 1, .5), .5); },
    hk(a) { const [m, l] = A(a), L = +l, f = hz(+m), x = vc(vc(buf(L), 'quad', f * 1.003, { vib: .12, vr: 5.6 }), 'saw', f * .997, { g: .7, vib: .12, vr: 5.6 }); vc(x, 'saw', f / 2, { g: .35 }); return norm(env(fl(x, t => 900 + 2700 * exp(-t * 7), 1.7), .005, .3, .65, .06), .6); },
    rob(a) { const [v, m, l] = A(a), L = +l, f = hz(+m), x = ens(buf(L), 'saw', [+m, +m + 7, +m + 12], [-4, 4], { g: .4 }); add(x, nz(L), .06); const y = bocca(x, v, f, { body: .05, k: .95 }); for (let i = 0; i < y.length; i++) y[i] *= .82 + .18 * Math.sign(sin(TP * 63 * i / SR)); return norm(env(y, .008, 1, 1, .04), .6); },
    zap(k) { let p = 0; const u = +k; return norm(fill(u ? 1.8 : .25, u ? t => { p += (300 + 1500 * (t / 1.8) ** 2) / SR; return (R() * .8 + .2 * sin(TP * p)) * (t / 1.8) ** 2; } : t => { p += (160 + 2600 * exp(-t * 30)) / SR; return sin(TP * p) * exp(-t * 15); }), .5); },

    /* OPERA */
    pz(m) { const f = hz(+m), x = corda(f, .55, { n: 14, d: 6.5, dn: 1.6, pick: .22, tilt: 1 }); add(x, corda(f * 1.004, .52, { n: 12, d: 7.5, dn: 1.8, pick: .26, tilt: 1.1 }), .8, .008); add(x, dec(fl(nz(.02), 900, 1, 'bp'), 160), .7); return norm(peak(x, 420, 1.3, .4), .7); },
    tg() { return norm(modes(1.3, [[3120, .7, 4], [4730, 1, 4.5], [6890, .8, 5.5], [9240, .6, 7], [11900, .4, 9]]), .4); },
    tm(m) { const f = hz(+m), x = modes(1.1, [[f, 1, 3.6], [f * 1.504, .55, 5], [f * 1.99, .35, 7], [f * 2.44, .22, 9], [f * 2.89, .14, 11]]); return norm(add(x, dec(fl(nz(.05), 520, .8), 60), .9)); },
    sx(a) { // archi, colpo d'arco corto
      const [ms, l] = A(a), L = +l, x = ens(buf(L), 'saw', N(ms), [-9, -2, 8], { g: .3, sc: .2, st: .012 }); add(x, dec(fl(nz(L), 3300, .8, 'bp'), 22), .5); return norm(env(cassa(fl(x, t => 3300 + 4200 * exp(-t * 18), .75)), .012, .08, .5, Math.min(.05, L * .4)), .6); },
    vs(a) { // archi legati: otto leggii che non vibrano insieme
      const [ms, l] = A(a), L = +l, P = N(ms), x = ens(buf(L), 'saw', P, P.length > 2 ? [-9, 7] : [-12, -3, 4, 11], { g: .3, vib: .16, vr: 5.5, vt: .3, sc: -.12, st: .06 }); add(x, fl(nz(L), 6500, .6, 'bp'), .09); return norm(env(cassa(fl(x, t => 3400 + 2600 * Math.min(1, t / .35), .75)), Math.min(.09, L * .3), 9, 1, Math.min(.2, L * .35)), .5); },
    fl(a) { const [m, l] = A(a), L = +l, f = hz(+m), x = vc(buf(L), 'ancia', f, { sc: -.2, st: .02, vib: .13, vr: 5.3, vt: .2 }); add(x, nz(L), .03); const y = fl(x, 3800, .8); peak(y, 1150, 2, .9); return norm(env(fl(y, 280, .7, 'hp'), .02, .4, .82, .05), .55); },
    ot(a) { const [ms, l] = A(a), L = +l, x = ens(buf(L), 'saw', N(ms), [-6, 5], { g: .32, sc: -.3, st: .03, vib: L > .6 ? .08 : 0 }); add(x, dec(nz(.04), 90), .3); let y = fl(x, t => 600 + 3900 * Math.min(1, t / .06) * (.62 + .38 * exp(-t * 5)), .9); y = dist(peak(y, 1250, 1.1, .5), .9); return norm(env(fl(y, 130, .7, 'hp'), .025, .35, .72, Math.min(.12, L * .35)), .65); },
    ch(a) { const [v, ms, l] = A(a), L = +l, x = buf(L); N(ms).forEach((m, i) => { for (const d of [-13, 2, 12]) vc(x, 'glot', hz(m) * 2 ** (d / 1200), { at: .012 * r1(), g: .34, vib: .22, vr: 5.2, vt: .2, sc: -.35, st: .05 }); }); add(x, nz(L), .05); return norm(env(bocca(x, v, 300, { body: .3 }), Math.min(.1, L * .25), 9, 1, Math.min(.25, L * .35)), .6); },
    so(a) { // soprano: portamento dalla nota prima, vibrato che si apre, squillo a 3 kHz
      const [v, m, l, d] = A(a), L = +l, f = hz(+m), o = { vib: .62, vr: 5.7, vt: L > .5 ? .22 : .5, sc: +d ? -d : -.5, st: +d ? .045 : .03 }, x = vc(buf(L), 'glot', f, o); add(x, nz(L), .025); return norm(env(fl(bocca(x, v, f, { body: .42, sing: 1.5 }), 7000, .7), +d ? .02 : .045, 9, 1, .07), .7); },

    /* RAP */
    scr(k) { // puntina avanti e indietro su una voce: il disco accelera, si ferma, torna
      const q = +k, L = [.2, .24, .34, .46][q], f0 = [210, 175, 190, 160][q], giri = [1, 1, 2, 3][q]; let p = 0; const T = tab('glot', 200), x = fill(L, t => { const u = t / L, v = Math.abs(sin(Math.PI * u * giri)), d = .25 + 2.3 * v; p += f0 * d * 2048 / SR; while (p >= 2048) p -= 2048; return (T[p | 0] + .55 * R() * v) * v ** .6; });
      return norm(dist(fl(x, t => 700 + 2600 * Math.abs(sin(Math.PI * t / L * giri)), 1.5, 'bp'), 1.8), .7); },
    bb(k) { // batteria da campionatore: cassa piena e rullante polveroso, poca risoluzione
      const ks = k === 'k', x = ks ? make.kick() : make.snare(), y = buf(ks ? .36 : .26); for (let i = 0; i < y.length; i++) { const j = i - i % 2, v = x[j] || 0; y[i] = Math.round(v * 90) / 90; } if (!ks) add(y, dec(fl(nz(.24), 1900, .9, 'bp'), 15), .5); return norm(fl(dist(y, 1.6), ks ? 3600 : 7200, .7), .95); },
    pc(a) { // accordo di piano tagliato da un vecchio vinile: un filo stonato, chiuso in alto
      const [ms, l] = A(a), L = +l, x = buf(L); for (const m of N(ms)) { const f = hz(m) * .994, P = []; for (let h = 1; h < 15; h++) P.push([f * h * (1 + 1e-4 * h * h), exp(-h * .32) * (.4 + Math.abs(sin(h * .5))), 1.4 + h * .35], [f * h * 1.002, .4 * exp(-h * .4), 1 + h * .3]); add(x, modes(L, P), .5); } add(x, nz(L), .012); return norm(env(fl(dist(x, .5), 2500, .7), .002, 2, 1, Math.min(.06, L * .3)), .6); },

    /* la voce di Ferry nei vari mondi: r rap, d dub, p punk, j jazz, t techno, o opera */
    vx(a) {
      const [st, v, m, l, c] = A(a), L = +l, f = hz(+m), x = buf(L), K = { d: [.2, 5, .06], p: [.05, 6, .05], j: [.22, 5, .1], t: [0, 5, .04], o: [.55, 5.6, .035], r: [.05, 5, .08] }[st], o = { vib: K[0], vr: K[1], vt: st === 'j' ? .3 : .18, sc: { d: -.8, p: -1.8, j: -1, t: 0, o: -.4, r: -1.4 }[st], st: .035, cade: st === 'p' ? .6 : 0 };
      vc(x, 'glot', f, o); vc(x, st === 't' ? 'saw' : 'glot', st === 't' ? f / 2 : f * 1.004, { ...o, g: .55 }); if (st === 't') vc(x, 'saw', f * 1.498, { g: .3 }); if (st === 'p') vc(x, 'glot', f * .993, { ...o, g: .7, at: .012 }); add(x, nz(L), K[2]);
      let y = bocca(x, v, f, { open: st !== 't', body: st === 'o' ? .35 : .25, sing: st === 'o' ? 1.7 : st === 'p' ? 1.4 : 1 }); if (st === 'p') y = dist(y, 2.4); if (st === 't') for (let i = 0; i < y.length; i++) y[i] *= .85 + .15 * Math.sign(sin(TP * 63 * i / SR));
      const nas = c && 'mnlrvbdg'.includes(c); env(y, nas ? .05 : c ? .03 : .018, .5, .82, .055); if (nas) add(y, env(fl(x, 280, 2), .008, .03, 0, .02), .5);
      if (c && 'sztcfgpkqbd'.includes(c)) { const s = 'szf'.includes(c), n = nz(s ? .075 : .022); env(n, s ? .012 : .002, .02, .35, .01); add(y, fl(n, s ? c === 'f' ? 4800 : 6300 : 'kgcq'.includes(c) ? 2100 : 3400, 1.1, 'bp'), 'bdgz'.includes(c) ? .35 : .7); } return norm(y, .8);
    },
  });
  // i suoni lunghi e scuri bastano a metà frequenza di campionamento: metà memoria
  const meta = x => { const n = x.length >> 1, y = new Float32Array(n), h = [.5, .3105, 0, -.0864, 0, .0345, 0, -.0086]; for (let i = 0; i < n; i++) { let v = x[i * 2] * .5; for (let k = 1; k < 8; k += 2) v += h[k] * ((x[i * 2 - k] || 0) + (x[i * 2 + k] || 0)); y[i] = v; } y.sr = SR / 2; return y; };
  for (const [n, se] of Object.entries({ ch: 1, pd: 1, dbs: 1, cb: 1, tm: 1, sb: 1, pz: 1, vs: a => +a.split('/')[1] >= 1 })) { const f = make[n]; make[n] = a => se === 1 || se(a) ? meta(f(a)) : f(a); }
  const cassa = x => { peak(x, 430, 1.4, .2); peak(x, 2400, 1.2, .35); return fl(x, 200, .7, 'hp'); };

  /* ---------- AIUTI DI SCRITTURA ----------
     seq: 'nota/passi nota/passi r/passi' -> per ogni passo [nota, durata, nota precedente]. chd: accordi, uno o due per battuta. */
  const seq = t => { const o = []; let p = 0; for (const w of t.trim().split(/\s+/)) { if (w === '|') continue; const [m, l] = w.split('/'); if (m !== 'r') { o[p] = [+m, +l, p]; } p += +l; } o.len = p; let q = null; for (let i = 0; i < p; i++) if (o[i]) { o[i][2] = q && q[2 + 1] === i ? q[0] : 0; o[i][3] = i + o[i][1]; q = o[i]; } return o; };
  const chd = t => t.split('|').map(b => b.trim().split(/\s+/));
  const pat = t => { const o = []; for (const c of t.replace(/[ |]/g, '')) o.push(c === '.' ? 0 : c === '-' ? 0 : c); return o; };
  const DUR = [.09, .14, .2, .28, .4, .55, .75, 1, 1.35, 1.8, 2.3, 3], dur = s => { let r = DUR[0]; for (const d of DUR) if (d <= s * 1.06) r = d; return r; };
  const at = (L, k) => L[k % L.len], pick = (L, n) => L[n % L.length];
  // la nota dell'accordo che sta bene sotto la melodia (da 3 semitoni in giù)
  const sotto = (m, pcs) => { for (let n = m - 3; n > m - 12; n--) if (pcs.includes(n % 12)) return n; return m - 12; };
  const T = {};

  /* ================= DUB ================= 74 bpm, Mi minore.
     Il basso è la melodia; cassa e bacchetta sul terzo battito; il fonico suona togliendo: sezioni nude piene di echi. */
  T.dub = (() => {
    const K = { Em: ['64,67,71', '52,59,64,67', '59,64,67'], Am: ['64,69,72', '57,60,64,69', '60,64,69'], C: ['64,67,72', '55,60,64,67', '60,64,67'], D: ['66,69,74', '54,57,62,69', '57,62,66'], Bm: ['66,71,74', '54,59,62,66', '59,62,66'], B7: ['63,69,71', '54,57,59,63', '57,59,63'], F: ['65,69,72', '53,57,60,65', '57,60,65'] };
    const PA = chd('Em | Em | Am | Bm'), PB = chd('C | D | Em | Em | C | D | Bm | B7'), PX = chd('Em | F | Em | B7'), PS = chd('Em | Am | Am | Bm | C | D | Em | Bm Em');
    const BA = seq('28/3 r/1 31/2 33/2 r/2 35/3 r/1 33/2 | 28/4 r/4 26/2 28/2 r/2 31/2 | 33/3 r/1 36/2 35/2 r/2 33/3 r/1 31/2 | 35/3 r/3 30/2 35/2 33/2 31/2 30/2'),
      BA2 = seq('r/2 28/2 31/2 33/2 r/2 35/2 40/3 r/1 | 28/4 r/2 38/2 35/2 33/2 31/2 r/2 | r/2 33/2 36/2 38/2 r/2 40/2 33/3 r/1 | 35/4 r/2 38/2 35/2 33/2 30/3 r/1'),
      BB = seq('36/4 r/2 36/2 40/3 r/1 43/4 | 38/4 r/2 38/2 42/3 r/1 45/4 | 40/4 r/2 40/2 38/3 r/1 35/4 | 28/4 r/4 31/2 33/2 35/4 | 36/4 r/2 36/2 40/3 r/1 43/4 | 38/4 r/2 38/2 42/3 r/1 45/4 | 35/4 r/2 35/2 38/3 r/1 42/4 | 35/4 r/2 33/2 r/2 31/2 30/2 27/2'),
      BX = seq('28/2 28/2 r/2 40/2 r/2 38/2 35/4 | 29/2 29/2 r/2 41/2 r/2 36/2 29/4 | 28/2 28/2 r/2 40/2 43/2 40/2 38/2 35/2 | 35/2 35/2 r/2 27/2 r/2 30/2 33/2 35/2');
    const MA = seq('r/4 71/2 74/2 76/5 r/1 74/2 | 71/3 69/3 67/6 r/4 | r/4 72/2 74/2 76/3 74/3 72/2 | 74/3 71/3 66/6 r/4 | r/4 71/2 74/2 76/5 r/1 78/2 | 79/3 78/3 76/6 r/4 | r/4 76/2 74/2 72/3 74/3 72/2 | 71/3 69/2 66/3 71/6 r/2'),
      MA2 = seq('71/6 r/2 74/2 76/2 79/4 | 78/3 76/3 71/6 r/4 | 72/6 r/2 76/2 74/2 72/4 | 74/3 71/3 66/6 r/4 | 83/6 r/2 79/2 78/2 76/4 | 79/3 78/3 76/6 r/4 | 81/3 79/3 76/2 r/2 72/4 74/2 | 71/3 69/2 66/3 71/6 r/2'),
      MB = seq('79/4 r/2 76/2 79/3 r/1 81/4 | 78/4 r/2 74/2 78/3 r/1 81/4 | 79/3 78/3 76/2 r/2 71/6 | r/8 74/2 76/2 78/4 | 79/4 r/2 76/2 84/3 r/1 83/4 | 81/4 r/2 78/2 74/6 r/2 | 74/3 r/1 78/3 r/1 83/6 r/2 | 81/3 78/3 75/8 r/2'),
      MX = seq('r/4 76/2 r/2 77/2 76/2 71/4 | r/4 77/2 r/2 72/6 r/2 | r/4 76/2 r/2 79/2 76/2 71/4 | r/2 75/2 78/2 81/2 78/4 r/4');
    const FORM = 'IABDSCNA', FL = ['h.hhm.m.l.l.', 'hhh.mmm.l.ll', 'h..h..m..m.l', 'hmlhmlhml.l.'];
    return {
      bpm: 74, vb: 8, len: 64, fx: [64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88], lay: ['', 'Entra l\'organo', 'Entra la melodica', 'Massima vibrazione'], sfx: { slap: [['sk:64,67,71', 'sk:66,71,74', 'sk:64,69,72'], ['tb:h', 'tb:l']], page: [64, 67, 71, 74, 76, 79].map(m => `ml:${m}/.2`), cp: 'sax:59,64,67/.55' }, festa: 16, voce: 'd',
      mix: { g: 1.08, drum: 1.02, bass: .58, keys: 1.85, gtr: 1.6, horn: 1.35, lead: 1.9, echo: 1.35, pad: 1.4, vox: .82, pan: { keys: -.5, gtr: .55, horn: -.06, lead: .4 }, send: { horn: .3, lead: .3, vox: .3 }, eco: [3, .66, 1750], duck: ['kd', .8, .12] },
      sc: [[64, 67, 69, 71, 71, 69, 67, 64, 67, 69, 67, 64, 62, 64], [69, 69, 72, 71, 69, 67, 69, 72, 76, 74, 71, 69, 66, 66], [67, 72, 76, 74, 72, 71, 72, 76, 79, 78, 76, 74, 71, 74], [76, 74, 71, 69, 67, 69, 71, 74, 76, 74, 71, 69, 66, 64]],
      conta(k, s, E) { if (s % 4 === 0) E('rim', .7, 'drum'); if (k > -9 && s > 9) E(s % 2 ? 'tb:l' : 'tb:h', .4, 'drum'); },
      score(k, S, E) {
        const song = S.song != null, coda = song && k >= 128, boss = S.boss && !song, s = k & 15, bar = k >> 4, sec = boss ? 'X' : coda ? 'C' : song ? 'V' : FORM[(bar >> 3) % 8], b = bar % 8, L = S.level, kk = k % 128, sw = s % 4 === 2 ? .022 : s % 4 === 3 ? .03 : s % 4 === 1 ? .012 : 0;
        const pr = boss ? PX : song && !coda ? PS : 'BC'.includes(sec) ? PB : PA, cc = pick(pr, bar), C = K[cc[1] && s > 7 ? cc[1] : cc[0]], nudo = sec === 'D' || sec === 'N', step = boss || sec === 'S' || sec === 'C';
        // batteria
        const tace = sec === 'N' && b < 4; if (!tace) {
          if (step ? s % 4 === 0 : s === 8 || s === 0 && b === 0) E('kd', s === 8 ? 1 : step ? .82 : .9, 'drum'); if (sec === 'B' && (s === 0 || s === 11 && b % 2)) E('kd', .75, 'drum', sw);
          if (s === 8) { E('rim', .75, 'drum'); E('snare', step ? .5 : .26, 'drum'); if (b % 4 === 3 || sec === 'D' && b % 2) E('snare', .4, 'echo'); }
          if (s % 2 === 0) E(s === 14 && b % 2 ? 'hat:o' : 'hat:c', [.62, .36, .52, .42][s / 2 % 4], 'drum', sw); else if ((s === 7 || s === 15 || boss) && !nudo) E('hat:c', .24, 'drum', sw);
          if (nudo && 's.h.h.l.s.h.l.l.'[s] !== '.') E('conga:' + 's.h.h.l.s.h.l.l.'[s], .3, 'drum', sw); if (pat('...x..x...x..x..')[s] && b % 2 && !boss) E('rim', .28, 'drum', sw);
        } else if (s === 8) E('rim', .5, 'echo');
        if (b === 7 && s > 3) { const f = pick(FL, (bar >> 3) + (boss ? 1 : 0))[s - 4]; if (f && f !== '.') E('tb:' + f, .3 + s * .018, s > 12 ? 'echo' : 'drum'); } if (s === 0 && b === 0 && !tace) E('crash', .34, 'drum');
        // basso
        const zitto = sec === 'D' && b < 2 || sec === 'D' && b === 5 && s > 7; if (!zitto) { const n = song && !coda ? null : at(boss ? BX : 'BC'.includes(sec) ? BB : sec === 'S' || sec === 'A' && bar > 32 ? BA2 : BA, k); if (n) E(`dbs:${n[0]}/${dur(n[1] * .2)}`, 1, 'bass', s % 4 ? sw : 0); }
        if (song && !coda) { const r = { Em: 28, Am: 33, Bm: 35, C: 36, D: 38 }[cc[1] && s > 7 ? cc[1] : cc[0]], g = { 0: [0, 4], 6: [0, 2], 8: [7, 3], 12: [r > 30 ? -2 : 3, 2], 14: [0, 2] }[s]; if (g) E(`dbs:${r + (cc[1] && s === 8 ? 0 : g[0])}/${dur(g[1] * .2)}`, 1, 'bass', s % 4 ? sw : 0); }
        // levare di chitarra, organo che bolle
        if (s % 8 === 4 && !tace && !(sec === 'D' && b % 4)) { E('sk:' + C[0], .8, 'keys'); if (sec === 'S' && b % 2 || boss) E('sk:' + C[0], .42, 'keys', .11); } if (s === 12 && (nudo ? b % 2 === 0 : b % 4 === 1)) E('sk:' + C[0], .62, 'echo');
        if (!nudo) { if (s % 4 === 2) E(`og:${C[1]}/.09`, .5, 'gtr', sw); if (s % 8 === 3 || s % 8 === 7) E(`og:${C[1]}/.09`, .2, 'gtr', sw); } if (s === 0 && (sec === 'N' || 'BC'.includes(sec)) && b % 2 === 0) E(`og:${C[1]}/3`, sec === 'N' ? .3 : .16, 'pad');
        // melodica e tema; se il groove è basso lo accenna l'organo
        const ml = boss ? MX : 'BC'.includes(sec) ? MB : sec === 'A' ? bar > 32 ? MA2 : MA : sec === 'S' ? MA2 : null, n = (!song || coda) && ml && at(ml, k); if (n) { if (L > 1 || boss || coda) E(`ml:${n[0]}/${dur(n[1] * .2)}`, .62, 'horn', sw); else if (sec !== 'S') E(`og:${n[0] - 12}/${dur(n[1] * .2)}`, .3, 'keys', sw); }
        if (nudo && b % 4 === 1 && s < 10) { const q = { 4: 71, 6: 74, 8: 76 }[s]; if (q) E(`ml:${q}/.4`, .4, 'echo'); } if (sec === 'D' && b === 0 && s === 6 || boss && b === 7 && s === 0) E('sir:' + (bar >> 4 & 1), .42, 'echo');
        // fiati in risposta
        if ((sec === 'A' || sec === 'S') && b % 2 && (s === 12 || s === 14)) E(`sax:${C[2]}/.2`, s === 14 ? .5 : .4, 'lead', sw); if ('BC'.includes(sec) && b % 4 === 3 && (s === 0 || s === 3 || s === 6)) E(`sax:${C[2]}/${s === 6 ? .55 : .2}`, .5, 'lead', sw); if (boss && (s === 0 || s === 6)) E(`sax:${C[2]}/.2`, .55, 'lead', sw); if (song && !coda && b % 2 && s === 12) E(`sax:${C[2]}/.4`, .4, 'lead');
      },
    };
  })();

  /* ================= PUNK ================= 176 bpm, La maggiore.
     Pennate tutte in giù, ritornello da urlare in venti, un accordo storto (Do diesis) che lo rende suo; stacco a metà tempo e finale un tono sopra. */
  T.punk = (() => {
    const PR = { I: [33, 33, 38, 40, 33, 33, 38, 40], V: [33, 33, 38, 33, 33, 33, 35, 40], P: [30, 30, 35, 35, 38, 38, 40, 40], C: [38, 33, 37, 30, 38, 33, 35, 40], B: [30, 30, 38, 38, 30, 30, 40, 40], S: [33, 31, 38, 33, 33, 31, 40, 40], X: [28, 29, 28, 34, 28, 29, 31, 30] }, SG = [33, 38, 33, 40, 38, 33, 35, 40, 30, 38, 33, 40, 38, 40, 33, 33];
    const MI = seq('r/2 69/2 73/2 76/2 78/4 76/4 | r/2 69/2 73/2 76/2 74/2 73/2 71/4 | r/2 74/2 78/2 81/2 78/4 76/4 | 80/4 78/2 76/2 71/8'),
      MC = seq('78/4 78/2 76/2 74/4 r/2 74/2 | 73/6 71/2 69/6 r/2 | 77/4 77/2 73/2 80/4 r/2 78/2 | 78/6 76/2 73/6 r/2 | 78/4 78/2 76/2 74/4 r/2 78/2 | 81/6 80/2 76/6 r/2 | 75/4 75/2 78/2 83/4 r/2 81/2 | 80/6 78/2 76/6 r/2'),
      MS = seq('81/2 r/2 81/2 79/2 76/2 79/2 81/4 | 83/2 81/2 79/2 78/2 74/4 71/4 | 78/2 r/2 78/2 81/2 86/4 83/4 | 81/2 80/2 76/2 73/2 76/8 | 81/2 81/2 85/2 81/2 88/4 85/4 | 86/2 83/2 79/2 83/2 86/8 | 88/2 87/2 88/2 83/2 80/4 83/4 | 80/2 78/2 76/2 78/2 80/8'),
      MX = seq('r/4 76/2 r/2 76/2 77/2 r/4 | r/4 77/2 r/2 77/2 72/2 r/4 | r/4 76/2 r/2 76/2 79/2 r/4 | 82/2 r/2 82/2 r/2 77/2 r/6');
    const MR = seq('r/4 76/2 78/2 80/2 78/2 76/2 80/2');
    const FORM = 'IVPCVPCBSPCF', KV = pat('K...S...K.K.S...'), KV2 = pat('K...S.K.K.K.S...'), KC = pat('K...S...KK..S.K.'), KX = pat('K..KS..KK..KS.K.'), SCP = [9, 11, 1, 2, 4, 6, 8], grado = (n, d, tr) => { do n += d; while (!SCP.includes((n - tr + 120) % 12)); return n; };
    return {
      bpm: 176, vb: 16, len: 96, fx: [69, 71, 73, 76, 78, 81, 83, 85, 88, 90, 93], lay: ['', 'Seconda chitarra', 'Entra il coro', 'Pogo totale'], sfx: { slap: [['gd:45/.28/0', 'gd:50/.28/0', 'gd:52/.28/0'], ['gv:e/64/.14', 'snare']], page: [69, 73, 76, 78, 81, 85].map(m => `ol:${m}/.14`), cp: 'gv:e/64/.28' }, festa: 88, voce: 'p',
      mix: { g: .64, drum: 1.02, bass: .68, keys: 1.75, gtr: 1.6, horn: .95, lead: 1.35, vox: .85, pan: { keys: -.62, gtr: .62, horn: 0, lead: .12 }, send: {}, eco: [2, .3, 2400] },
      sc: [[69, 69, 69, 73, 76, 74, 74, 78, 74, 76, 73, 71, 73, 76], [78, 78, 78, 76, 74, 73, 73, 76, 73, 74, 74, 73, 71, 71], [73, 73, 73, 71, 69, 69, 69, 74, 69, 69, 71, 73, 73, 76], [78, 78, 78, 81, 78, 76, 76, 80, 76, 76, 74, 73, 71, 69]],
      conta(k, s, E) { if (s % 4 === 0) E('stk', .9, 'drum'); if (k > -9 && s % 2 === 0) E('snare', .5, 'drum'); },
      score(k, S, E) {
        const song = S.song != null, coda = song && k >= 256, s = k & 15, bar = k >> 4, L = S.level; let sec = song ? coda ? 'F' : 'V' : S.boss ? 'X' : FORM[(bar >> 3) % 12]; const b = bar % 8, tr = sec === 'F' ? 2 : 0; if (sec === 'F') sec = 'C';
        const r = tr + (song && !coda ? SG[bar % 16] : PR[sec][b]), half = sec === 'B' && b < 6, stop = sec === 'P' && b === 7 || sec === 'B' && b > 5, secondo = (bar >> 3) % 12 > 3, e = s % 2 === 0;
        // stacchi: tutti fermi, poi rullata
        if (stop) { if (s === 0 || sec === 'B' && s === 6) { E(`gd:${r + 12}/.28/0`, .8, 'keys'); E(`gd:${r + 12}/.28/0`, .7, 'gtr'); E('kick', 1, 'drum'); E('pb:' + r, .9, 'bass'); if (!s) E('crash', .5, 'drum'); } if (sec === 'P' || b === 7) { if (s > 7 && (e || s > 11)) E(s < 12 ? 'tom:' + (52 - s / 2) : 'snare', .45 + s * .03, 'drum'); if (s === 8) E('gv:e/64/.28', .8, 'horn'); } else if (s > 7 && s % 4 === 0) E('stk', .9, 'drum'); return; }
        // batteria
        if (half) { if (s === 0 || s === 6 || s === 10 && b % 2) E('kick', 1, 'drum'); if (s === 8) E('snare', .9, 'drum'); if (s % 4 === 0) E(b > 3 ? 'hat:o' : 'hat:c', .4, 'drum'); if (b % 2 && s > 11) E('tom:' + (50 - (s - 12) * 2), .5, 'drum'); }
        else { const P = (sec === 'X' ? KX : sec === 'C' ? KC : b % 2 ? KV2 : KV)[s], fill = b === 7 && s > 7; if (!fill && P === 'K') E('kick', .95, 'drum'); if (!fill && P === 'S') E('snare', .85, 'drum'); if (fill) { const f = pick(['S.SST.T.', 'SSTTttSS', 'S.S.S.SS', 'STtSTtSS'], bar >> 3)[s - 8]; if (f !== '.') E(f === 'S' ? 'snare' : f === 'T' ? 'tom:50' : 'tom:43', .6 + (s - 8) * .04, 'drum'); if (s % 4 === 0) E('kick', .8, 'drum'); } if (e) E('CX'.includes(sec) ? 'hat:o' : 'hat:c', (s % 4 ? .26 : .4) * (sec === 'C' ? .85 : 1), 'drum'); }
        if (s === 0 && (b === 0 || sec === 'C' && b === 4)) E('crash', .5, 'drum');
        // basso a plettro: fondamentale, e in fondo alla frase cammina
        if (e) { const q = s / 2, nx = tr + (song ? SG[(bar + 1) % 16] : pick(PR[sec], b + 1)); let n = r; if (!half && q > 4 && (b % 2 || sec === 'C')) { const v = nx > r ? 1 : -1; n = nx === r ? r + (q === 7 ? 7 : 0) : q === 5 ? r : q === 6 ? Math.abs(nx - r) > 4 ? grado(grado(nx, -v, tr), -v, tr) : grado(r, v, tr) : grado(nx, -v, tr); } if (half && q % 4 === 3) n = r + 7; if (sec === 'X') n = r + [0, 0, 12, 0, 0, 1, 0, 0][q]; while (n < 28) n += 12; E('pb:' + n, s % 4 ? .84 : .95, 'bass'); }
        // chitarra sinistra
        const v = s % 4 ? .6 : .74; if (sec === 'V' || sec === 'P') { if (e) { const ap = sec === 'P' || pat('x.....x...x.....')[s]; E(`gd:${r + 12}/.17/${ap && sec === 'V' || sec === 'P' && s % 8 === 0 ? 0 : 1}`, v, 'keys'); } } else if (half) { if (s === 0) E(`gd:${r + 12}/1.35/0`, .62, 'keys'); } else if (e) E(`gd:${r + 12}/.17/0`, v * (sec === 'C' ? .9 : 1), 'keys');
        // chitarra destra (dal livello 1)
        if (sec === 'C') { if (s % 8 === 0) E(`gd:${r + 12}/.75/0`, .62, 'gtr'); } else if (sec === 'X') { if (s === 0 || s === 3 || s === 6 || s === 12) E(`gd:${r + (s === 6 ? 18 : 12)}/.17/0`, .7, 'gtr'); } else if (half) { if (s === 0 || s === 6) E(`gd:${r + 12}/.17/1`, .7, 'gtr'); } else if (sec === 'V' ? s === 0 || s === 6 || s === 10 : e) E(`gd:${r + 12}/.17/${sec === 'P' ? 1 : 0}`, v, 'gtr');
        // temi
        const nota = (M, bus, vol, d = 0) => { const n = at(M, k); if (n) E(`ol:${n[0] + tr + d}/${dur(n[1] * .085)}`, vol, bus); }; if (!song || coda) { if (sec === 'I') nota(MI, 'keys', .55); if (sec === 'C') { nota(MC, L > 1 || coda ? 'lead' : 'keys', L > 1 || coda ? .6 : .42); const n = at(MC, k); if (n) E(`gv:${b % 2 ? 'e' : 'o'}/${n[0] + tr - 12}/${dur(n[1] * .085)}`, .72, 'horn'); } if (sec === 'S') nota(MS, L > 0 ? 'gtr' : 'keys', .75); if (sec === 'X') nota(MX, 'lead', .6); if (sec === 'V' && secondo && L > 2) nota(MI, 'lead', .32); }
        if (sec === 'V' && b % 4 === 3 && (s === 8 || s === 12 && b === 7)) E('gv:e/64/.14', .75, 'horn'); if (sec === 'X' && b % 4 === 3 && s === 0) E(`gv:o/${r + 24}/1`, .6, 'horn'); if (half && s === 0 && b % 2 === 0) E(`gv:o/${r + 31}/2.3`, .45, 'horn'); if (song && !coda && b % 4 === 3 && s > 3) nota(MR, 'lead', .5, bar % 16 === 15 ? -7 : 0);
      },
    };
  })();

  /* ================= JAZZ ================= 138 bpm con lo swing, Re minore.
     Tema a domande e risposte con tanti silenzi; prima il contrabbasso a due, poi cammina; assoli composti da un improvvisatore con le sue regole; scambi con la batteria. */
  T.jazz = (() => {
    const BDJ = 60 / 138;
    const PC = (r, t) => t.split(' ').map(n => (r + +n) % 12); // nome: [fondamentale, scala, accordo, piano, sezione fiati]
    const K = {
      Dm: [2, PC(2, '0 2 3 5 7 9 10'), PC(2, '0 3 7 10'), [53, 57, 60, 67], '57,62,65'], E0: [4, PC(4, '0 1 3 5 6 8 10'), PC(4, '0 3 6 10'), [55, 58, 62, 64], '58,62,67'], A7: [9, PC(9, '0 1 3 4 6 8 10'), PC(9, '0 4 8 10'), [55, 61, 65], '61,65,67'],
      D7: [2, PC(2, '0 1 3 4 6 8 10'), PC(2, '0 4 8 10'), [54, 60, 63, 70], '60,63,66'], Gm: [7, PC(7, '0 2 3 5 7 9 10'), PC(7, '0 3 7 10'), [53, 58, 62, 67], '58,62,65'], C7: [0, PC(0, '0 2 4 5 7 9 10'), PC(0, '0 4 7 10'), [52, 58, 62, 67], '58,62,64'],
      FM: [5, PC(5, '0 2 4 6 7 9 11'), PC(5, '0 4 7 11'), [52, 57, 59, 67], '57,60,64'], Fm: [5, PC(5, '0 2 3 5 7 9 10'), PC(5, '0 3 7 10'), [51, 56, 60, 65], '56,60,63'], B7: [10, PC(10, '0 2 4 6 7 9 10'), PC(10, '0 4 7 10'), [50, 56, 60, 67], '56,60,62'],
      EM: [3, PC(3, '0 2 4 6 7 9 11'), PC(3, '0 4 7 11'), [50, 55, 58, 65], '55,58,62'], AM: [8, PC(8, '0 2 4 6 7 9 11'), PC(8, '0 4 7 11'), [48, 55, 58, 62], '55,60,63'], E7: [3, PC(3, '0 2 4 6 7 9 10'), PC(3, '0 4 7 10'), [55, 61, 65, 69], '61,65,67'],
    };
    const A1 = 'Dm | E0 A7 | Dm | D7 | Gm | C7 | FM | E0 A7', A2 = 'Dm | E0 A7 | Dm | D7 | Gm | C7 | E0 A7 | Dm', B = 'Fm | B7 | EM | AM | Gm | C7 | E0 | A7', FC = chd([A1, A2, B, A2].join(' | ')), FX = chd('Dm | E7 | Dm | A7'), FS = chd('Dm | E0 A7 | Gm C7 | FM | Fm B7 | EM | E0 A7 | Dm');
    const a = 'r/2 69/2 72/2 74/4 r/2 77/4 | 76/3 r/1 74/2 70/2 73/6 r/2 | r/2 69/2 72/2 74/4 r/2 81/4 | 80/3 r/1 78/2 75/2 72/6 r/2 | r/2 70/2 74/2 77/4 r/2 74/4 | 76/3 r/1 74/2 70/2 69/6 r/2 |', HEAD = seq(`${a} r/2 72/2 76/2 79/4 r/2 71/4 | 70/4 r/2 74/2 73/2 70/2 69/2 r/2 | ${a} 74/2 70/2 67/2 70/2 73/4 76/4 | 74/8 r/8 |
      80/6 r/2 79/2 75/6 | 74/6 r/2 72/2 79/6 | 77/6 r/2 74/2 70/6 | 74/4 r/4 72/2 79/6 | 77/6 r/2 74/2 69/6 | 69/2 70/2 74/2 76/6 r/4 | 79/4 r/2 76/2 74/2 70/6 | 77/2 r/2 75/2 73/2 r/8 | ${a} 74/2 70/2 67/2 70/2 73/4 76/4 | 74/8 r/8`);
    // l'improvvisatore: note dell'accordo sui battiti, scala in levare, cromatismi verso il cambio; il motivo ritmico torna variato
    function solo(sd, bars, lo, hi) {
      const q = rng(sd), out = []; out.len = bars * 16; const CE = ['..xxxxxx', 'xxxxxx..', 'x.xx.xx.', '.xxxx.x.', 'xxxx.x..', '.x.xxxxx', 'x..x..x.', 'xxxxxxx.'], sc = (p, d, S) => { let n = p + d; while (!S.includes((n % 12 + 12) % 12)) n += d; return n; }; let p = (lo + hi) / 2 | 0, d = 1, mot = [];
      for (let n = 0; n < bars; n++) {
        const f = n % 4; if (f === 0) mot = [q() * 8 | 0, q() * 8 | 0, [1, -1, -1, 1][q() * 4 | 0]]; if (f === 3 && n % 8 !== 7 || q() < .05) { if (q() < .6) continue; } const cell = CE[f === 2 ? mot[0] : f === 1 ? mot[1] : f === 0 ? mot[0] : 6]; d = f === 2 ? -mot[2] : mot[2];
        for (let e = 0; e < 8; e++) {
          if (cell[e] !== 'x') continue; const ch = FC[n % 32], c = K[ch[1] && e > 3 ? ch[1] : ch[0]], nx = K[e < 4 ? ch[1] || ch[0] : FC[(n + 1) % 32][0]]; if (p > hi - 2) d = -1; if (p < lo + 2) d = 1; if (q() < .16) d = -d;
          if (e % 2 === 0) { p = sc(p, d, c[2]); if (q() < .25) p = sc(p, d, c[2]); } else if ((e === 3 || e === 7) && cell[(e + 1) % 8] === 'x' && q() < .4) { const g = sc(p, d, nx[2]); p = g - d; } else p = sc(p, d, c[1]);
          while (p > hi) p -= 12; while (p < lo) p += 12; const l = cell[e + 1] === 'x' ? 2 : cell[e + 2] === 'x' ? 3 : e > 6 ? 2 : 4; out[n * 16 + e * 2] = [p, l]; if (l === 4 && !c[2].includes(p % 12)) { p = sc(p, d, c[2]); out[n * 16 + e * 2][0] = p; }
        }
      } return out;
    }
    // il contrabbasso: arriva sempre sulla fondamentale del cambio, avvicinandosi
    function cammina(F, bars, sd) {
      const q = rng(sd), o = []; let cur = 38; const near = (pc, p) => { let b = 0; for (let n = 28; n < 48; n++) if (n % 12 === pc && (!b || Math.abs(n - p) < Math.abs(b - p))) b = n; return b; };
      for (let n = 0; n < bars; n++) { const ch = F[n % F.length], w = ch[1] ? 2 : 4; ch.forEach((c, j) => { const k = K[c], nx = K[ch[j + 1] || F[(n + 1) % F.length][0]], r = near(k[0], cur + (cur > 40 ? -3 : cur < 32 ? 4 : 0)), t = near(nx[0], r), ap = t + (q() < .5 ? 1 : -1); const L = [r]; if (w === 4) { const u = r > 38 ? -1 : 1, st = (p, d, S) => { p += d; while (!S.includes(p % 12)) p += d; return p; }, x = q(); L.push(x < .35 ? st(r, u, k[1]) : st(r, u, k[2])); L.push(st(L[1], u, x < .35 ? k[1] : k[2])); if (L[2] === ap) L[2] = r; } L.push(ap === L[L.length - 1] ? 2 * t - ap : ap); L.forEach((m, z) => { while (m < 28) m += 12; o[n * 4 + j * 2 + z] = m; }); cur = r; }); } o.len = bars * 4; return o;
    }
    let W, WX, S1, S2, S3; const prep = () => { W = cammina(FC, 128, 91); WX = cammina(FX, 8, 5); S1 = solo(1959, 32, 64, 82); S2 = solo(407, 32, 65, 86); S3 = solo(733, 32, 64, 82); };
    const MX = seq('62/2 63/2 r/2 68/2 r/2 67/4 r/2 | 63/2 64/2 r/2 69/2 r/2 67/4 r/2 | 62/2 63/2 r/2 68/2 r/2 72/4 r/2 | 73/2 r/2 72/2 r/2 70/2 r/2 67/4');
    const CP = ['..x.....x...', 'x.....x.....', '......x....x', '..x...x.....', 'x....x......', '....x......x', '..x........x', 'x.........x.'].map(t => [...t]), DL = ['x..xx.x.xx.x', 'xxx...xxx.x.', 'x.xx.xx.xx.x', 'xxxxxxx.x.x.'];
    return {
      bpm: 138, vb: 8, len: 128, fx: [69, 72, 74, 77, 79, 81, 84, 86, 89, 91, 93], lay: ['', 'Entra il piano', 'Entra la tromba', 'Il locale è in piedi'], sfx: { slap: [[69, 74, 77, 72].map(m => `tp:${m}/.2`), ['sax:57,62,65/.14', 'br:s']], page: [62, 65, 69, 72, 76, 81].map(m => `pn:${m}/1/.7`), cp: 'sax:57,62,65/.55', chord: [[53, 57, 60, 67], [53, 58, 62, 69], [55, 61, 65, 70]].map(v => v.map(m => `pn:${m}/1/.7`)) }, festa: 24, voce: 'j',
      mix: { g: 1.62, drum: 1.12, bass: .8, keys: 1.3, gtr: 1.45, horn: 1.1, lead: .95, vox: .62, pan: { keys: -.42, gtr: -.42, horn: .22, lead: .6 }, send: { horn: .05 }, eco: [3, .3, 1900] },
      sc: [[69, 74, 72, 69, 65, 69, 74, 77, 76, 74, 70, 69, 70, 67], [70, 74, 77, 74, 70, 72, 76, 74, 70, 69, 72, 76, 72, 69], [72, 75, 79, 77, 75, 74, 77, 79, 77, 75, 74, 70, 67, 70], [76, 74, 70, 67, 70, 73, 76, 77, 76, 74, 72, 69, 65, 62]],
      conta(k, s, E) { if (s % 8 === 4 || k > -17 && s % 4 === 0) E('tk:0', .5, 'drum'); if (s % 4 === 0) E('rd:0', .3, 'drum'); },
      score(k, S, E) {
        if (!W) prep(); const song = S.song != null, coda = song && k >= 128, boss = S.boss && !song, s = k & 15, L = S.level; let bar = k >> 4; if (coda) { bar += 16; k += 256; } const f = bar % 32, giro = song ? 1 : (bar >> 5) % 4, b = bar % 8, q = s >> 2, sw = s % 4 === 2 ? BDJ / 6 : 0, tw = s % 4 === 1 ? BDJ / 12 : 0;
        const F = boss ? FX : song && !coda ? FS : FC, ch = F[bar % F.length], nc = F[(bar + 1) % F.length], c = K[ch[1] && s > 7 ? ch[1] : ch[0]], tema = !song && !boss && (giro === 0) || coda, batt = giro === 3 && !boss && !song && bar % 8 > 3 && f < 24, due = giro === 0 && f < 8 && !song && !boss;
        // batteria: piatto, spazzole, charleston col piede, chiacchiere di rullante
        if (batt) { const t = s % 4 === 0 ? q * 3 : s % 4 === 1 ? q * 3 + 1 : s % 4 === 2 ? q * 3 + 2 : -1, D = pick(DL, bar * 3 + (bar >> 3)); if (t >= 0 && D[t] === 'x') { const w = (t * 5 + bar * 3) % 7; E(w < 3 ? 'br:s' : w < 5 ? 'snare' : w === 5 ? 'tom:50' : 'tom:45', (w > 2 && w < 5 ? .3 : .6) * (t % 3 ? .7 : 1), 'drum', s % 4 === 1 ? BDJ / 12 : sw); } if (s % 8 === 4) E('hat:c', .4, 'drum'); if (s === 0) E('kick', .45, 'drum'); if (bar % 4 === 3 && s === 14) E('crash', .3, 'drum', sw); }
        else { if (due ? s % 8 === 0 || s === 12 || s === 14 : s % 4 === 0 || s === 6 || s === 14) E('rd:' + (tema && f > 15 && f < 24 || boss ? 1 : 0), (s % 8 === 4 ? .5 : s % 4 ? .28 : .4) * (due ? .7 : 1), 'drum', sw); if (s % 8 === 4) E('hat:c', .4, 'drum'); if (s % 8 === 0) E('br:w', .55, 'drum'); if (s % 8 === 4) E('br:s', .3, 'drum'); if (s % 4 === 0) E('kick', .2, 'drum'); if ((bar * 7 + s) % 13 === 5 && s % 4 === 2 && !due) E('br:s', .5, 'drum', sw); if (giro && (bar * 11 + s * 3) % 17 === 4 && s % 4 === 2) E('kick', .42, 'drum', sw); if (b === 7 && s > 7) { if (s % 2 === 0) E(s > 11 ? 'snare' : 'ghost', .3, 'drum', sw); else if (s === 13) E('ghost', .4, 'drum', tw); } if (f === 0 && s === 0) E('crash', .26, 'drum'); }
        // contrabbasso
        if (s % 4 === 0 && !batt && !(due && q % 2)) { const m = boss ? WX[(bar % 8) * 4 + q] : F === FC ? W[(bar % 128) * 4 + q] : null; if (m) E(`cb:${m}/${due ? .75 : .4}`, q % 2 ? .92 : 1, 'bass', .004); else { const r = [[0, 7, 0, 7], [0, 4, 0, 1]][ch[1] ? 1 : 0][q]; let n = 24 + (r === 1 ? K[nc[0]][0] + 1 : c[0] + (r === 7 ? c[2].includes((c[0] + 7) % 12) ? 7 : 6 : r === 4 ? c[2].includes((c[0] + 4) % 12) ? 4 : 3 : 0)); while (n < 28) n += 12; while (n > 46) n -= 12; E(`cb:${n}/.4`, .95, 'bass'); } } if (s === 6 && b % 4 === 2 && !batt && !due) E('bg', .3, 'bass', sw);
        // piano: accompagna dove il tema respira, a volte in anticipo sul cambio
        if (!batt || s === 0) { const P = pick(CP, bar * 5 + (bar >> 3) * 3), t = s % 4 === 0 ? q * 3 : s % 4 === 2 ? q * 3 + 2 : -1, on = batt ? true : t >= 0 && P[t] === 'x'; if (on && !boss) { const V = (s === 14 ? K[nc[0]] : s === 6 && ch[1] ? K[ch[1]] : c)[3], lu = s === 0 || batt ? 1.4 : (bar + q) % 3 ? .24 : .7, ped = tema && L < 1 ? .5 : 1; for (const m of V) E(`pn:${m}/0/${lu}`, .3 * ped, L ? 'gtr' : 'keys', sw + .002 * (m % 3)); } if (boss && (s === 0 || s === 6 || s === 12)) for (const m of c[3]) E(`pn:${m}/1/.24`, .3, 'gtr', sw); if (s === 0 && b % 4 === 0 && !song) E(`pn:${36 + c[0]}/0/1.4`, .32, 'keys'); }
        // tema e assoli
        if (!song || coda) {
          const forte = L > 1 || boss || coda, M = tema ? HEAD : giro === 1 ? S1 : giro === 2 ? S2 : f > 23 ? HEAD : S3, n = !boss && !batt && M[(k % 512)];
          if (n) { const l = n[1] * BDJ / 4 * (n[1] > 2 ? .95 : 1.15), pl = n[1] > 3 ? .7 : .24; if (giro === 2 && !coda) { E(`pn:${n[0]}/1/${pl}`, .5, 'keys', sw); if (n[1] > 3) E(`pn:${sotto(n[0], c[2])}/1/${pl}`, .34, 'keys', sw); } else if (forte) E(`tp:${n[0]}/${dur(l)}`, .62, 'horn', sw); else E(`pn:${n[0]}/1/${pl}`, .42, 'keys', sw); if (tema && f > 15 && f < 24 && L > 2 && n[1] > 3) E(`sax:${sotto(n[0], c[2])}/${dur(l)}`, .42, 'lead', sw); }
          // riff di sezione quando il locale è in piedi
          if (!boss && (giro === 1 || giro === 2) && f > 7 && (s === 6 || s === 8 && bar % 2 || s === 14 && bar % 4 === 3)) E(`sax:${c[4]}/${s === 8 ? .55 : .14}`, .42, 'lead', sw); if (tema && f % 8 === 7 && (s === 10 || s === 14)) E(`sax:${(s === 14 ? K[nc[0]] : c)[4]}/.2`, .46, 'lead', sw);
        } else if (s === 14 && bar % 2) E(`sax:${K[nc[0]][4]}/.4`, .36, 'lead', sw);
        // boss: il metronomo batte dritto, la band gli va contro in tre
        if (boss) { if (s % 4 === 0) E('tk:' + (s ? 0 : 1), .7, 'drum'); if (k % 6 === 0) E(`sax:${c[4]}/.14`, .5, 'horn'); if (bar % 4 === 3 && s === 8) E(`sax:61,65,67,70/1`, .45, 'horn'); const n = at(MX, k); if (n) E(`tp:${n[0] + 12}/${dur(n[1] * .11)}`, .5, 'lead', sw); }
      },
    };
  })();

  /* ================= TECHNO ================= 126 bpm, La minore.
     Cassa in quattro, acido che si apre a vista, accordi di nona in parallelo, pause che tolgono la cassa e la ridanno. */
  T.techno = (() => {
    const K = { Am: [33, [57, 60, 64, 67, 74]], F: [29, [53, 57, 60, 64, 67]], G: [31, [55, 59, 62, 64, 69]], Em: [28, [52, 55, 59, 62, 67]], Dm: [38, [53, 57, 60, 62, 64]], X1: [33, [57, 60, 63, 67]], X2: [34, [58, 61, 65, 68]], X3: [32, [56, 59, 62, 65]] };
    const P1 = ['Am', 'Am', 'F', 'F', 'G', 'G', 'Em', 'Em'], P2 = ['Dm', 'Dm', 'Am', 'Am', 'F', 'F', 'G', 'G'], PX = ['X1', 'X1', 'X2', 'X1', 'X1', 'X1', 'X3', 'X2'];
    // acido: gradi su pedale di La; ' accento, _ arriva scivolando dalla nota prima
    const ac = t => t.split(' ').map(c => c === '.' ? null : [parseInt(c), c.includes("'") ? 1 : 0, c.includes('_') ? 1 : 0]), AC = [ac("0 . 0 12' . 10 0 . 3' . 0 . 7 . 10_ 12'"), ac("0 . 12' 0 . 0 15' . 12_ . 0 3' . 0 10 7_"), ac("0 0 . 12' 0 . 10' 0 . 7 0 . 3' 5_ . 0"), ac("0 . 0 12' . 10 0 . 3' . 0 15 . 12' 10_ 7")], AX = [ac("0 0 1' 0 12 0 1' 0 0 13' 12_ 0 6' 0 1 0"), ac("0 0 1' 0 12 0 6' 5_ 0 0 1' 0 12' 11 10 6_")];
    const HK = seq('76/3 79/3 76/4 74/2 71/4 | 72/3 71/3 69/6 r/4 | 76/3 79/3 76/4 72/2 69/4 | 72/3 74/3 76/6 r/4 | 74/3 79/3 74/4 71/2 74/4 | 76/3 74/3 71/6 r/4 | 71/3 74/3 79/4 78/2 74/4 | 71/6 r/2 67/2 69/2 71/4'), HK2 = seq('81/3 79/3 76/4 77/2 74/4 | 76/3 74/3 72/6 r/4 | 79/3 76/3 72/4 74/2 71/4 | 72/3 71/3 69/6 r/4 | 76/3 72/3 69/4 72/2 76/4 | 79/3 77/3 76/6 r/4 | 74/3 71/3 74/4 76/2 79/4 | 81/6 r/2 79/2 76/2 74/4');
    const ST = [pat('...x..x...x.....'), pat('...x..x.....x..x'), pat('x..x..x...x..x..')], SEZ = 'iiaabbccddddeefgddddhhhh'; // una lettera ogni 4 battute
    return {
      bpm: 126, vb: 8, len: 96, fx: [69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93], lay: ['', 'Si apre il filtro', 'Entra l\'arpeggio', 'Tutte le macchine accese'], sfx: { slap: [['ac:45/5/1/0', 'ac:57/5/1/0', 'ac:48/5/1/0'], ['clap', 'zap:0']], page: [69, 72, 76, 79, 83, 88].map(m => 'ar:' + m), cp: 'cst:57,60,64,67,74/4' }, festa: 64, voce: 't',
      mix: { g: 1.06, drum: .92, bass: .5, keys: 1.85, gtr: 1.7, horn: 1.3, lead: 1.35, pad: 1.7, echo: 1.2, vox: .82, pan: { keys: .08, gtr: -.55, horn: .65, lead: -.06 }, send: { gtr: .16, lead: .22, horn: .2 }, eco: [3, .5, 3000], duck: ['k9', .5, .24] },
      sc: [[69, 69, 72, 69, 69, 76, 74, 72, 69, 69, 72, 74, 72, 69], [69, 69, 72, 69, 69, 76, 74, 72, 69, 69, 72, 71, 69, 72], [71, 71, 74, 71, 71, 76, 74, 71, 69, 71, 74, 76, 74, 71], [71, 71, 74, 71, 67, 71, 74, 78, 76, 74, 71, 69, 67, 71]],
      conta(k, s, E) { if (s % 4 === 0) E('k9', .9, 'drum'); if (k > -9 && s % 2 === 0) E('clap', .4, 'drum'); },
      score(k, S, E) {
        const song = S.song != null, coda = song && k >= 128, boss = S.boss && !song, s = k & 15, bar = k >> 4, f = bar % 96, L = S.level, z = boss ? 'x' : coda ? 'd' : song ? 'v' : SEZ[f >> 2], b = bar % 8, sw = s % 2 ? .008 : 0;
        const pausa = 'cfg'.includes(z), sale = z === 'g' || z === 'c' && b > 3, pieno = 'dxv'.includes(z), pr = boss ? PX : z === 'h' || z === 'd' && f > 63 ? P2 : P1, C = K[song && !coda ? ['Am', 'F', 'G', 'Em'][(bar >> 1) % 4] : pr[b]], ultima = b === 7 && s > 11;
        // macchina dei ritmi
        if (s % 4 === 0 && !pausa && !(ultima && s === 12 && !song)) E('k9', 1, 'drum'); if (boss && (s === 6 && bar % 2 || s === 14)) E('k9', .7, 'drum'); if (s % 4 === 2 && !pausa) E('hat:o', pieno ? .55 : z === 'i' ? .28 : .44, 'drum'); if (s % 2 && !'i'.includes(z) && !pausa) E('hat:c', s % 4 === 3 ? .38 : .24, 'drum', sw); if (s % 8 === 4 && !'if'.includes(z) && !(z === 'c' && b < 4)) E('clap', pausa ? .3 : .5, pausa ? 'echo' : 'drum'); if (pat('...x..x....x..x.')[s] && 'bdehx'.includes(z)) E('rim', .22, 'drum', sw); if (pieno && s % 4 === 0) E('rd:0', .34, 'drum'); if ('eh'.includes(z)) { const c = '..h..l.h..h.s.l.'[s]; if (c !== '.') E('conga:' + c, .26, 'drum', sw); }
        if (sale) { const q = (b % 4) * 16 + s; if (q < 32 ? s % 4 === 0 : q < 48 ? s % 2 === 0 : q < 60) E('snare', .1 + q * .005, 'drum'); if (q === 48) E('zap:1', .5, 'drum'); } if (s === 0 && bar % 8 === 0 && !pausa) E('crash', pieno ? .4 : .22, 'drum'); if (s === 10 && bar % 4 === 3 && !song) E('zap:0', .22, 'echo');
        // sub in levare: lascia il battito alla cassa
        if (!pausa && (s % 4 === 2 || s % 4 === 3 && pieno)) E('sb:' + C[0], s % 4 === 2 ? .9 : .6, 'bass'); if (pausa && s === 0 && bar % 2 === 0) E(`dbs:${C[0]}/3`, .5, 'bass');
        // acido
        const q = (boss ? AX : AC)[(z === 'e' ? bar + 1 : bar) % (boss ? 2 : 4)][s], cut = Math.min(7, Math.round((boss ? 4 : { i: 0 + f * .25, a: 2, b: 3, c: 1 + b * .5, d: 3.4, e: 4 + (b & 3) * .7, f: 0, g: 1 + (b & 3) * 1.2, h: 2, v: 1 }[z]) + L * .6)); if (q && !(z === 'f' && s % 4) && !(z === 'v' && s % 2)) E(`ac:${45 + q[0]}/${cut}/${q[1]}/${q[2] ? q[0] > 6 ? 2 : -2 : 0}`, z === 'e' || boss ? .62 : pieno || pausa ? .4 : .52, 'keys', sw);
        // accordi: scoccate con eco e tappeti nelle pause
        const V = C[1].join(','), g = pick(ST, boss ? 2 : bar % 2)[s]; if (g && !'if'.includes(z)) { E(`cst:${V}/${boss ? 4 : pausa ? 1 : 2 + (L > 0)}`, .62, 'gtr', sw); if (s === 10 || s === 12) E(`cst:${V}/1`, .2, 'echo'); } if ((pausa || z === 'h' || pieno) && s === 0 && (bar % 2 === 0 || boss)) E(`pd:${V}/${boss ? 1.8 : 3.75}`, pausa ? .5 : .24, 'pad');
        // arpeggio: cinque note su sedici passi, non torna mai uguale
        const n = C[1][[0, 2, 4, 1, 3][k % 80 % 5] % C[1].length] + ((k >> 2) % 3 === 0 ? 24 : 12); if (!'i'.includes(z) && (s % 2 === 0 || L > 2)) E('ar:' + n, s % 4 ? .3 : .42, 'horn', sw);
        // tema
        const h = (z === 'd' || z === 'c' && b > 3) && at(z === 'd' && !coda && f > 63 ? HK2 : HK, k); if (h) { const l = dur(h[1] * .12); if (z === 'c') E(`hk:${h[0] - 12}/${l}`, .3, 'pad'); else { E(`hk:${h[0]}/${l}`, L > 2 || coda ? .55 : .4, L > 2 || coda ? 'lead' : 'pad'); if ((f > 71 || f > 39 && f < 48) && C[1].some(m => m % 12 === h[0] % 12)) E(`hk:${h[0] - 12}/${l}`, .3, 'lead'); } }
        // la fabbrica parla
        if (!song && !boss && bar % 8 === 7 && s % 4 === 0 && 'abdeh'.includes(z)) E(`rob:${'eoao'[q ? 0 : s / 4]}/${[45, 45, 48, 43][s / 4]}/.2`, .45, 'echo'); if (z === 'f' && s % 8 === 0) E(`rob:${'aoeu'[(k >> 3) % 4]}/${C[1][[0, 1, 2, 1][(k >> 3) % 4]]}/.75`, .5, 'pad'); if (boss && s % 8 === 0) E(`rob:${bar % 2 ? 'e' : 'o'}/${C[0] + 12}/.4`, .55, 'lead'); if (boss && bar % 4 === 3 && s % 4 === 2) E('hk:81/.14', .4, 'lead');
      },
    };
  })();

  /* ================= OPERA ================= 104 bpm, Sol minore, finale in maggiore.
     Ouverture scattante, crescendo che aggiunge un gruppo ogni quattro battute, aria larga con l'orchestra che respira sotto, tempesta, coro finale. */
  T.opera = (() => {
    const K = { // basso, archi corti, archi lunghi, coro/ottoni, classi
      g: [31, '62,67,70', '55,62,67,70', '67,70,74'], c: [36, '63,67,72', '55,60,63,67', '67,72,75'], D: [38, '62,66,72', '54,60,62,69', '66,69,74'], E: [39, '63,67,70', '55,58,63,70', '67,70,75'], B: [34, '62,65,70', '53,58,62,70', '65,70,74'], A: [33, '61,67,70', '55,61,64,70', '67,70,73'], a: [32, '63,68,72', '56,60,63,68', '68,72,75'], F: [29, '63,69,72', '57,60,63,65', '65,69,75'], f: [29, '63,68,72', '56,60,63,65', '65,68,72'], G: [31, '62,65,71', '55,59,62,65', '65,71,74'],
      B7: [34, '62,68,70', '56,58,62,65', '65,68,74'], x: [30, '63,66,72', '54,60,63,69', '66,69,72'], M: [31, '62,67,71', '55,59,62,67', '67,71,74'], DM: [30, '62,66,69', '57,62,66,69', '66,69,74'], e: [28, '64,67,71', '55,59,64,67', '67,71,76'], C: [36, '64,67,72', '55,60,64,67', '67,72,76'], am: [33, '64,69,72', '57,60,64,69', '69,72,76'], MD: [35, '62,67,71', '55,59,62,67', '67,71,74'],
    }; for (const k in K) K[k][4] = [...new Set(N(K[k][1] + ',' + K[k][0]).map(n => n % 12))];
    const PA = chd('g | c | D | g | E | c | A | D'), PR = chd('g | D | D | g'), PL = chd('E | B | c | g | a | E | F | B | E | G | c | c | a | f | B7 | E'), PT = chd('g | a | D | g | x | g | a | D'), PF = chd('M | DM | e | C | MD | am | D | M'), PX = chd('g | a | x | D'), PS = chd('g | D | E | B | c | g | D | g');
    const BL = [39, 38, 36, 31, 32, 31, 29, 34, 39, 31, 36, 34, 32, 29, 34, 39]; // il basso dell'aria scende per gradi
    const MA = seq('67/2 r/2 70/1 69/1 70/2 74/4 r/2 74/2 | 75/2 r/2 72/1 71/1 72/2 79/4 r/4 | 78/2 r/2 74/1 73/1 74/2 72/4 r/2 72/2 | 70/2 69/2 67/2 70/2 74/4 r/4 | 75/2 r/2 70/1 69/1 70/2 79/4 r/2 79/2 | 79/2 r/2 75/1 74/1 75/2 84/4 r/4 | 82/2 81/2 79/2 76/2 73/4 r/2 76/2 | 74/2 73/1 74/1 78/2 74/2 81/4 r/4'),
      MR = seq('74/2 74/2 75/1 74/1 73/1 74/1 79/2 74/2 70/2 r/2 | 72/2 72/2 74/1 72/1 71/1 72/1 78/2 72/2 69/2 r/2 | 72/2 72/2 74/1 72/1 71/1 72/1 81/2 78/2 74/2 72/2 | 70/2 72/2 74/2 78/2 79/2 r/6'),
      ML = seq('75/6 74/2 75/4 79/4 | 77/10 r/2 74/4 | 75/6 74/2 72/4 75/4 | 74/10 r/2 70/4 | 72/6 75/2 80/6 79/2 | 79/6 75/2 70/6 r/2 | 72/4 74/2 75/2 81/6 79/2 | 77/12 r/4 | 75/6 74/2 75/4 82/4 | 83/8 r/2 79/2 77/2 74/2 | 84/8 82/2 80/2 79/4 | 75/6 77/2 79/6 r/2 | 80/6 79/2 84/6 82/2 | 80/4 77/2 75/2 72/6 r/2 | 74/4 77/4 82/6 80/2 | 79/10 r/6'),
      MT = seq('79/4 78/2 79/2 82/8 | 80/4 79/2 80/2 84/6 r/2 | 78/2 81/2 84/2 81/2 78/8 | 79/4 74/4 70/6 r/2 | 72/2 75/2 78/2 81/2 84/6 r/2 | 82/4 79/2 74/2 70/6 r/2 | 80/4 84/4 75/6 r/2 | 74/2 78/2 81/2 84/2 86/6 r/2'),
      MF = seq('74/4 79/6 78/2 79/4 | 81/8 r/2 78/2 74/4 | 79/4 83/6 81/2 79/4 | 76/8 r/4 76/4 | 74/4 79/6 81/2 83/4 | 84/6 83/2 81/4 76/4 | 78/4 81/4 84/6 78/2 | 79/12 r/4');
    const MX = seq('r/2 74/1 75/1 74/2 70/2 67/4 r/4 | r/2 75/1 77/1 75/2 72/2 68/4 r/4 | r/2 78/1 79/1 78/2 75/2 72/4 r/4 | r/2 81/1 82/1 81/2 78/2 74/4 r/4');
    const VOC = 'aeaoaaoa', FORM = 'AARRLLTF', CB = pat('x.....x...x.....');
    return {
      bpm: 104, vb: 8, len: 128, fx: [67, 70, 72, 74, 77, 79, 82, 84, 86, 89, 91], lay: ['', 'Entrano gli archi', 'Entrano gli ottoni', 'Tutto il coro in piedi'], sfx: { slap: [[74, 79, 82].map(m => `so:a/${m}/.28/0`), ['ot:67,70,74/.14', 'tm:43']], page: [67, 70, 74, 79, 82, 86].map(m => 'pz:' + m), cp: 'ot:67,70,74/.4' }, festa: 56, voce: 'o',
      mix: { g: 1.36, drum: .82, bass: 1.1, keys: 1.7, gtr: 1.8, horn: 1.15, lead: 1.25, pad: 1.8, vox: .58, pan: { keys: -.4, gtr: .5, horn: .45, lead: -.15 }, rev: 1.35, send: {}, eco: [2, .15, 1500] },
      sc: [[67, 70, 74, 74, 72, 70, 69, 70, 74, 72, 69, 66, 69, 74], [70, 75, 79, 77, 75, 74, 75, 79, 77, 77, 74, 70, 72, 70], [72, 75, 79, 79, 77, 75, 74, 75, 79, 79, 74, 70, 72, 74], [74, 78, 81, 79, 78, 75, 74, 78, 81, 79, 82, 79, 78, 79]],
      conta(k, s, E) { if (s % 4 === 0) E('pz:' + (s % 8 ? 50 : 43), .8, 'bass'); if (k > -9 && s > 7) E('tm:38', .12 + s * .025, 'drum'); },
      score(k, S, E) {
        const song = S.song != null, coda = song && k >= 128, boss = S.boss && !song, s = k & 15, bar = k >> 4, L = S.level, b = bar % 8, z = boss ? 'X' : coda ? 'F' : song ? 'V' : FORM[(bar >> 3) % 8], b16 = bar % 16, giro = (bar >> 6) & 1, tr = z === 'R' ? b16 >> 2 : 0, e = s % 2 === 0;
        const pr = { A: PA, R: PR, L: PL, T: PT, F: PF, X: PX, V: PS }[z], C = K[pick(pr, bar)[0]], alto = z === 'T' || z === 'F' || z === 'X' || z === 'R' && tr === 3, cre = z === 'R' ? .52 + (b16 * 16 + s) / 256 * .48 : z === 'T' || z === 'X' ? .75 + .25 * (b * 16 + s) / 128 : z === 'F' ? 1 : .82, bs = z === 'L' ? BL[b16] : C[0], Q = C[4];
        // bassi e pizzicati
        if (z === 'L' || z === 'V') { if (s === 0) E('pz:' + (bs + (bs < 36 ? 12 : 0)), .8, 'bass'); if (z === 'L' && s === 0) E(`vs:${bs + 12}/2.3`, .42, 'bass'); if (z === 'V' && s === 8) E('pz:' + (bs + (bs < 36 ? 19 : 7)), .7, 'bass'); if (e && s) { const V = N(C[2]), m = V[[0, 1, 2, 3, 2, 3, 2, 1][s / 2]]; E('pz:' + (m + 12), s % 4 ? .24 : .32, 'keys'); } if (s === 0) E(`vs:${C[2]}/2.3`, z === 'L' ? .34 + .1 * sin(b16 / 15 * Math.PI) : .34, 'pad'); }
        else { if (s % 4 === 0) E('pz:' + (bs + (s % 8 ? bs > 33 ? 7 : 19 : 12)), s ? .66 : .84, 'bass'); if (alto && s % 8 === 0) E(`vs:${bs + 12}/1.35`, .6 * cre, 'bass'); if (s % 4 === 2) E(`sx:${C[1]}/.14`, .5 * cre + .1, 'keys'); if (alto || L > 0 && tr > 1) { if (s % 4 !== 2) E(`sx:${C[1]}/.09`, (s % 4 ? .28 : .4) * cre, 'gtr'); } else if (s % 8 === 6 || s % 8 === 7) E(`sx:${C[1]}/.09`, .3 * cre, 'gtr'); }
        // timpani, piatti, tamburo
        const col = (m, v) => E('tm:' + m, v, 'drum'); if (z === 'A') { if (s === 0 && (b === 0 || b === 4) || b === 7 && (s === 8 || s === 12)) col(b === 7 ? 38 : 43, .5); } if (z === 'R' && tr > 1) { if (s === 0 || tr === 3 && s === 8) col(C === K.D ? 38 : 43, .4 + tr * .12); if (tr === 3 && s % 4 === 2) E('ghost', .4 * cre, 'drum'); if (b16 === 15 && s > 7) col(38, .2 + s * .035); } if (z === 'T' || z === 'X') { if (CB[s] || b % 4 === 3 && s > 9) col(C === K.a ? 44 : C === K.g ? 43 : 38, (.5 + (s > 9 ? .02 * s : 0)) * cre); if (s === 0 && b % 4 === 0) E('crash', .4, 'drum'); if (s % 8 === 4) E('ghost', .5, 'drum'); if (z === 'X' && e) E('ghost', s % 4 ? .3 : .45, 'drum'); }
        if (z === 'F') { if (s === 0 || s === 12 && b % 2) col([43, 38, 40, 36, 43, 45, 38, 43][b], .7); if (s === 0 && b % 4 === 0) E('crash', .5, 'drum'); if (s % 8 === 4 || s === 14) E('ghost', .5, 'drum'); if (b === 7 && s > 7) col(43, .2 + s * .03); } if (z === 'L' && b16 === 15 && s > 7) col(38, .06 + s * .02); if (z === 'R' && b16 === 12 && s === 0) E('crash', .5, 'drum'); if ((z === 'R' && tr > 1 || z === 'F') && s % 4 === 0 || z === 'A' && b16 > 7 && s % 8 === 4) E('tg', s ? .22 : .34, 'drum');
        // temi strumentali
        const sf = boss ? null : z === 'A' ? MA : z === 'R' ? MR : z === 'T' ? MT : z === 'F' ? MF : null, n = sf && at(sf, k); if (n) {
          const l = n[1] * .144, d = dur(l * .92), corto = z === 'A' || z === 'R', up = z === 'R' && tr > 1 || z === 'A' && (b16 > 7) ? 12 : 0; if (corto) E(`sx:${n[0]}${up ? ',' + (n[0] - 12) : ''}/${d}`, .85 * (z === 'R' ? cre : .85), 'keys'); else E(`vs:${n[0]},${n[0] - 12}/${d}`, .7 * cre, 'keys'); if (z === 'A' && (b16 > 7) || z === 'R' && tr > 0) E(`fl:${n[0]}/${d}`, .42 * cre, 'keys');
          if (z === 'R' && tr === 3 || z === 'F') E(`ot:${n[0] - 12}/${d}`, .55, 'horn'); if (z === 'F') E(`ch:${b % 2 ? 'o' : 'a'}/${n[0]},${sotto(n[0], Q)}/${d}`, .55, 'lead'); if (z === 'F' && n[1] > 3) E(`so:a/${n[0]}/${d}/0`, .4, 'vox'); if (z === 'T' && n[1] > 3) E(`so:${b % 2 ? 'o' : 'a'}/${n[0]}/${d}/0`, .42, 'vox');
        }
        // aria: soprano; al secondo giro duetto con il corno
        if (z === 'L') { const n = ML[b16 * 16 + s]; if (n) { const d = dur(n[1] * .15), p = n[2] ? Math.max(-7, Math.min(7, n[0] - n[2])) : 0; E(`so:${VOC[(b16 * 3 + (s >> 2)) % 8]}/${n[0]}/${d}/${p}`, .62, 'vox'); if (b16 > 7) E(`vs:${n[0]},${n[0] - 12}/${d}`, .3, 'gtr'); if (giro && n[1] > 2) E(`ot:${sotto(n[0], Q) - 12}/${d}`, .42, 'horn'); } if (!giro && b16 % 4 === 3 && s === 4) E(`ot:${C[3]}/1.35`, .3, 'horn'); if (b16 > 7 && s === 0) E(`ch:o/${C[3]}/2.3`, .34, 'lead'); }
        // ottoni e coro
        if (z === 'A' && b % 4 === 3 && (s === 8 || s === 10 || s === 11 || s === 12)) E(`ot:${C[3]}/${s === 12 ? .4 : .14}`, .5, 'horn'); if (z === 'A' && b16 > 7 && s % 8 === 0 && b % 4 !== 3) E(`ch:a/${C[3]}/.4`, .4, 'lead'); if (z === 'R' && tr > 1 && s % 8 === 0) E(`ot:${C[3]}/.28`, .4 * cre, 'horn'); if (z === 'R' && tr > 1 && s === 0) E(`ch:${b16 % 2 ? 'o' : 'a'}/${C[3]}/2.3`, .45 * cre, 'lead');
        if (z === 'T' || z === 'X') { if (CB[s]) E(`ot:${C[3]}/${s === 10 ? .55 : .2}`, .55 * cre, 'horn'); if (s === 0) E(`ch:${b % 2 ? 'o' : 'a'}/${C[3]}/${z === 'X' ? 1 : 1.8}`, .5, 'lead'); } if (z === 'F' && s === 0) { E(`ot:${C[2]}/1.8`, .4, 'horn'); E(`vs:${C[2]}/2.3`, .34, 'pad'); }
        if (z === 'X') { const n = at(MX, k); if (n) { E(`sx:${n[0]},${n[0] - 12}/${dur(n[1] * .14)}`, .8, 'keys'); if (n[1] > 1) E(`so:a/${n[0] + (n[0] < 73 ? 12 : 0)}/.2/0`, .4, 'vox'); } } if (z === 'V' && b % 2 && s === 12) E(`ot:${C[3]}/.4`, .3, 'horn');
      },
    };
  })();
  /* ================= RAP ================= 92 bpm, Re minore.
     Un pianoforte tagliato dal vinile, batteria zoppicante, basso rotondo; nel ritornello una tromba e il disco che risponde. */
  T.rap = (() => {
    const K = { D: [38, '62,65,69,76', [62, 65, 69]], B: [34, '62,65,70,74', [58, 62, 65]], A: [33, '61,64,67,70', [57, 61, 64]], G: [31, '62,65,70,77', [58, 62, 67]], C: [36, '62,64,67,70', [60, 64, 67]], F: [29, '60,64,65,69', [57, 60, 65]], E: [40, '62,67,70,73', [58, 61, 67]] };
    const PA = [...'DDBADDGA'], PC = [...'GCFBGEAD'], SEZ = 'iaabcabdcc'; // una lettera ogni 4 battute
    const CH = [pat('x..x..x...x.....'), pat('x..x.....x..x.x.')], KK = [pat('x.....x...x.....'), pat('x..x......x..x..')], BS = [pat('x..x..x...x...x.'), pat('x..x....x.x..x..')];
    const TR = seq('74/3 77/3 79/2 77/2 74/4 r/2 | 76/3 74/3 72/6 r/4 | 69/3 72/3 76/2 74/2 72/4 r/2 | 74/3 70/3 65/6 r/4 | 74/3 77/3 82/2 81/2 79/4 r/2 | 79/3 76/3 73/6 r/4 | 76/2 73/2 70/2 69/2 73/4 76/2 r/2 | 74/10 r/6');
    return {
      bpm: 92, vb: 8, len: 40, fx: [62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86], lay: ['', 'Entrano gli archi', 'Entra la tromba', 'Il disco risponde'], sfx: { slap: [['scr:0', 'scr:1', 'scr:2'], ['clap', 'scr:3']], page: [62, 65, 69, 72, 76, 81].map(m => `pn:${m}/0`), cp: 'pc:62,65,69,76/.8' }, festa: 16, voce: 'r',
      mix: { g: 1.1, drum: 1, bass: .72, keys: 1.7, gtr: 1.25, horn: 1.25, lead: 1.3, pad: 1.5, vox: .95, pan: { keys: -.12, gtr: .4, horn: -.25, lead: .2 }, send: { horn: .14, lead: .2 }, eco: [3, .3, 2200], duck: ['bb:k', .7, .2] },
      sc: [[62, 62, 65, 62, 62, 60, 62, 65, 62, 62, 60, 57, 60, 62], [62, 62, 65, 67, 65, 62, 60, 62, 65, 62, 60, 62, 57, 57], [65, 65, 67, 65, 62, 65, 67, 69, 67, 65, 62, 60, 62, 65], [69, 69, 67, 65, 67, 65, 62, 65, 62, 60, 62, 65, 60, 62]],
      conta(k, s, E) { if (s % 4 === 0) E('stk', .6, 'drum'); if (k > -9 && s % 8 === 4) E('bb:s', .6, 'drum'); if (k === -4) E('scr:3', .6, 'drum'); },
      score(k, S, E) {
        const song = S.song != null, coda = song && k >= 128, boss = S.boss && !song, s = k & 15, bar = k >> 4, L = S.level, z = boss ? 'x' : coda ? 'c' : song ? 'v' : SEZ[(bar >> 2) % 10], b = bar % 8, sw = s % 2 ? .028 : 0, lim = z === 'd', rit = z === 'c';
        const C = K[boss ? 'DEDA'[bar % 4] : rit ? PC[b] : PA[b]], ult = b === 7 && s > 11;
        // batteria: la cassa spinge, il rullante arriva un filo tardi
        if (z !== 'i' && !(lim && b < 4)) { if (!ult && KK[bar % 2][s]) E('bb:k', s ? .84 : 1, 'drum', sw); if (s % 8 === 4) E('bb:s', .86, 'drum', .008); if (boss && s === 15) E('bb:s', .5, 'drum', sw); if (s === 7 || s === 9 && bar % 2) E('ghost', .32, 'drum', sw); if (ult) E(s % 2 ? 'ghost' : 'bb:s', .4 + (s - 12) * .1, 'drum', sw); }
        if (!lim && (s % 2 === 0 || s === 11 && bar % 2)) E(s === 14 && bar % 4 === 3 ? 'hat:o' : 'hat:c', z === 'i' ? .22 : s % 4 ? .3 : .42, 'drum', sw); if (s === 0 && b === 0 && z !== 'i') E('crash', rit ? .34 : .18, 'drum');
        // basso
        if (z !== 'i' && BS[bar % 2][s]) { const q = s > 12 ? 7 : s === 6 || s === 8 ? 12 : 0, m = C[0] + (C[0] + q > 48 ? 0 : q); E(`dbs:${m}/${s === 0 ? .55 : .28}`, s ? .74 : .92, 'bass', sw); }
        // piano tagliato
        if (CH[bar % 2][s] && !(lim && s > 6) && !(song && !coda && s > 8)) E(`pc:${C[1]}/${s === 0 ? .55 : .24}`, s ? .5 : .62, 'keys', sw); if (z === 'i' && s === 0 && b % 4 === 0) E('scr:3', .25, 'echo');
        // archi: tappeto e risposta
        if (s === 0 && (rit || z === 'b' || lim || boss)) E(`vs:${C[2].join(',')}/2.3`, lim ? .4 : .28, 'pad'); if (!'i'.includes(z) && !lim && (s === 10 || s === 13) && b % 2) E(`sx:${C[2].map(m => m + 12).join(',')}/.14`, .5, 'gtr', sw);
        // tromba e disco
        const t = (rit || z === 'b' && b > 3) && at(TR, k); if (t && !(z === 'b' && L < 2)) E(`tp:${t[0]}/${dur(t[1] * .15)}`, rit ? .62 : .4, L > 1 || coda ? 'horn' : 'pad', sw); if (rit && b % 2 && (s === 10 || s === 12 || s === 14)) E('scr:' + (s - 10) / 2, .5, 'lead', sw); if (z === 'a' && b % 4 === 3 && s === 12) E('scr:2', .42, 'lead');
        if (boss && s % 8 === 0) E(`ot:${C[2].map(m => m - 12).join(',')}/.28`, .5, 'horn'); if (!song && !boss && rit && s % 8 === 4) E('gv:e/62/.14', .28, 'horn');
      },
    };
  })();
  // campioni degli effetti di ogni mondo, da preparare insieme al brano
  for (const id in T) T[id].fxk = ['tk:1', ...Object.values(T[id].sfx).flat(3), ...(id === 'opera' ? ['so:a/86/1.8/7'] : [])];
  return T;
})();
DSP.tunes = TUNES;
if (typeof module !== 'undefined') module.exports = TUNES;
