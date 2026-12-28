'use strict';
/* Il filmato d'apertura: il nastro lasciato da mamma e papà. Disegnato su tela, a tempo con le voci (voci.js). */
const Film = (() => {
  const TXT = [
    ['Mamma', 'È acceso? Sì. Ferry, amore. Se senti questo nastro, noi siamo già partiti.'],
    ['Papà', 'Volevamo svegliarti. Ma dormivi con le scarpe addosso.'],
    ['Mamma', 'Il Silenzio sta entrando in città. Si prende le canzoni, una alla volta.'],
    ['Papà', 'Noi portiamo via la musica, prima che la spenga.'],
    ['Papà', 'Non avere paura, volpino. Quando non senti più niente... canta tu.'],
    ['Mamma', 'E allacciati le scarpe.'],
    ['Mamma', 'Ti vogliamo bene, Ferry. Ti vogliamo...'],
  ], DUR = window.VOCI ? VOCI.dur : TXT.map(l => 1 + l[1].length * .065), GAP = [1.6, .8, 1, .8, 1.1, .9, .7];
  const AT = []; { let t = 0; DUR.forEach((d, i) => { t += GAP[i]; AT.push(t); t += d; }); }
  const end = i => AT[i] + DUR[i], CUT = end(6), CH = [0, AT[1] - .45, AT[3] - .45, AT[5] - .5, CUT, CUT + 1.5, CUT + 7.4]; // cambi di scena
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, R = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  let box, cv, c, sub, who, W, H, t, t0, ac, g, src = [], done, run = false, still = false, raf;

  /* ---- pennello ---- */
  const INK = '#150a26', path = (P, close = 1) => { c.beginPath(); P.forEach((p, i) => !i ? c.moveTo(p[0], p[1]) : p.length === 2 ? c.lineTo(p[0], p[1]) : p.length === 4 ? c.quadraticCurveTo(...p) : c.bezierCurveTo(...p)); if (close) c.closePath(); };
  const fill = (P, f, lw = 3) => { path(P); c.fillStyle = f; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); } };
  const grad = (x0, y0, x1, y1, ...s) => { const q = c.createLinearGradient(x0, y0, x1, y1); s.forEach((k, i) => q.addColorStop(i / (s.length - 1), k)); return q; };
  const glow = (x, y, r, col, a = 1) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'transparent'); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
  const at = (x, y, s, r, f) => { c.save(); c.translate(x, y); c.rotate(r || 0); c.scale(s, Math.abs(s)); f(); c.restore(); };

  /* una volpe della famiglia; guarda a destra, piedi in 0,0, alta circa 280 */
  function fox(o) {
    const w = o.walk || 0, br = still ? 0 : Math.sin(t * 2 + (o.k || 0)) * 1.5, fur = o.fur || '#c9562a', leg = (dx, a) => at(dx, -92, 1, a, () => { fill([[-15, -8], [16, -8], [18, 40], [14, 78], [-17, 78], [-19, 36]], o.jeans); fill([[-18, 92], [-18, 76], [12, 73], [30, 80, 34, 92]], o.shoe); });
    at(-16, -98 + br, 1, .1 + (still ? 0 : Math.sin(t * 1.6 + (o.k || 0)) * .08), () => { fill([[4, 6], [-60, 30, -96, -14], [-112, -52, -84, -84], [-78, -36, -44, -28], [-14, -22, 8, -20]], fur); fill([[-96, -14], [-112, -52, -84, -84], [-80, -50, -64, -36], [-76, -32], [-74, -16], [-86, -20]], '#f3e3c6'); });
    leg(-9, Math.sin(w) * .5);
    at(-4, -168 + br, 1, .35 - Math.sin(w) * .5, () => { fill([[-10, -4], [12, -4], [15, 62], [-9, 64]], o.coat2); fill([[-8, 60], [14, 59], [15, 76, 2, 82], [-9, 78, -8, 60]], '#d98a3a', 2.5); });
    leg(9, -Math.sin(w) * .5);
    fill([[-30, -176 + br], [-34, -120, -31, -86], [31, -86], [36, -130, 24, -180 + br], [0, -192 + br]], o.coat);
    c.globalAlpha *= .35; fill([[-30, -174 + br], [-34, -120, -31, -86], [-10, -86], [-18, -130, -12, -182 + br]], INK, 0); c.globalAlpha /= .35;
    if (o.scarf) { fill([[-26, -186 + br], [0, -168 + br, 30, -184 + br], [30, -168 + br], [2, -152 + br, -28, -168 + br]], o.scarf); fill([[-20, -170 + br], [-40, -140, -34 + Math.sin(t * 3) * 5, -112], [-20, -112], [-18, -140, -6, -164 + br]], o.scarf); }
    if (o.hood) fill([[-30, -184 + br], [-6, -200, 26, -186 + br], [30, -168 + br], [0, -156 + br, -30, -166 + br]], o.hood);
    at(0, -190 + br, 1, (o.tilt || 0) + (o.talk ? Math.sin(t * 7) * .03 : 0), () => {
      if (o.cuffie) { c.lineWidth = 7; c.strokeStyle = '#2a1a30'; c.beginPath(); c.arc(-2, 12, 25, .3, 2.8); c.stroke(); }
      fill([[-14, -34], [-30, -104], [6, -48]], '#8e3a20'); fill([[-34, -8], [-40, -36, -18, -52], [6, -62, 28, -44], [40, -30, 50, -22], [88, -10], [90, 0, 78, 6], [40, 18, 18, 18], [2, 34], [-8, 16], [-28, 22], [-26, 6]], fur);
      fill([[34, -16], [60, -14, 88, -10], [90, 0, 78, 6], [40, 18, 18, 18], [2, 34], [-8, 16], [-28, 22], [-18, 4, 6, 2]], '#f3e3c6', 2);
      if (o.talk) { const m = 3 + Math.abs(Math.sin(t * 13) + Math.sin(t * 8.3)) * 4; fill([[40, 10], [58, 9, 74, 5], [66, 8 + m, 52, 9 + m]], '#4a1020', 2); } else { c.lineWidth = 3; c.strokeStyle = INK; path([[44, 11], [60, 12, 73, 5]], 0); c.stroke(); }
      fill([[2, -38], [-4, -112], [30, -44]], fur); fill([[8, -46], [3, -92], [23, -48]], '#e9c9a4', 0); fill([[1, -90], [-4, -112], [9, -84]], INK, 0);
      fill([[84, -13], [98, -14, 95, -3], [87, 0, 82, -6]], INK, 0);
      const bl = still ? 0 : (t * .7 + (o.k || 0)) % 3.1 < .09; if (o.shut || bl) { c.lineWidth = 3.5; c.strokeStyle = INK; path([[22, -20], [31, -14, 40, -19]], 0); c.stroke(); } else { fill([[20, -22], [26, -36, 40, -30], [44, -18, 38, -15], [26, -13, 20, -22]], '#fff', 2.5); c.fillStyle = INK; c.beginPath(); c.arc(35, -21 + (o.eye || 0), 4, 0, 7); c.fill(); fill([[18, -24], [26, -40, 43, -29], [30, -29, 18, -24]], '#8e3a20', 2); }
      c.lineWidth = 5; c.lineCap = 'round'; c.strokeStyle = INK; path([[18, -42 - (o.brow || 0)], [30, -46, 44, -36 + (o.brow || 0) * .6]], 0); c.stroke();
      if (o.ciuffo) fill(o.ciuffo, o.hair || '#d8602c'); if (o.baffi) fill([[56, 3], [70, -3, 86, 1], [80, 10, 66, 8], [54, 15, 46, 10], [52, 8, 56, 3]], '#c98a52', 2);
    });
    at(12, -168 + br, 1, o.arm != null ? o.arm : -.15 + Math.sin(w) * .5, () => { fill([[-12, -4], [12, -6], [15, 58], [-10, 62]], o.coat); fill([[-9, 58], [14, 56], [17, 74, 4, 82], [-9, 78, -9, 58]], '#d98a3a', 2.5); });
  }
  /* il Silenzio: uno spettro con la corona */
  function silenzio(x, y, s, a) {
    if (a <= 0) return; c.save(); c.globalAlpha *= a; const w = k => still ? 0 : Math.sin(t * 1.3 + k) * 8; at(x, y + w(0), s, -.05, () => {
      const F = grad(0, -190, 0, 330, '#b06af0', '#6a2cc0', '#3a147a00'); glow(0, -20, 330, '#8a3cf0', .5);
      fill([[-96, -70], [-112, 30, -70, 84], [-150 + w(1), 130, -170 + w(2), 330], [170 + w(3), 330], [150 + w(1), 150, 72, 84], [116, 20, 92, -76], [0, -150, -96, -70]], F, 0);
      fill([[120, 60], [170, -20, 158 + w(4), -70], [176, -112, 192, -70], [204, -128, 222, -76], [240, -112, 246, -56], [262, -66, 258, -30], [236, 60, 150, 130]], F, 0);
      fill([[-88, -92], [-112, -196], [-58, -146], [-24, -226], [16, -150], [66, -212], [86, -100], [0, -132, -88, -92]], '#c88aff', 0); c.fillStyle = '#ffe07a'; for (const [X, Y] of [[-112, -196], [-24, -226], [66, -212]]) { c.beginPath(); c.arc(X, Y, 9, 0, 7); c.fill(); }
      for (const k of [-1, 1]) { fill([[k * 14, -16], [k * 40, -62, k * 74, -58], [k * 82, -16, k * 48, -6], [k * 26, -4, k * 14, -16]], '#fff', 0); c.fillStyle = '#1a0630'; c.beginPath(); c.arc(k * 40 + 9, -26, 8, 0, 7); c.fill(); fill([[k * 6, -30], [k * 44, -78, k * 92, -84], [k * 60, -62, k * 10, -14]], '#2a0c50', 0); }
      fill([[-66, 22], [0, 46, 72, 12], [58, 82, 4, 84], [-52, 80, -66, 22]], '#fff', 0); c.strokeStyle = '#2a0c50'; c.lineWidth = 4; c.lineJoin = 'round'; path([[-66, 22], [0, 46, 72, 12], [58, 82, 4, 84], [-52, 80, -66, 22]]); c.stroke(); for (let i = -2; i < 4; i++) { path([[i * 20 - 8, 34], [i * 20 - 6, 80]], 0); c.save(); path([[-66, 22], [0, 46, 72, 12], [58, 82, 4, 84], [-52, 80, -66, 22]]); c.clip(); path([[i * 20 - 8, 20], [i * 20 - 5, 90]], 0); c.stroke(); c.restore(); }
    }); c.restore();
  }
  const MAMMA = { k: 1, coat: '#1f5a4a', coat2: '#153e36', jeans: '#4f6480', shoe: '#e8d9c0', scarf: '#d9982f', ciuffo: [[-20, -42], [-10, -72, 24, -64], [54, -46], [36, -48], [40, -34], [22, -46], [10, -40], [-4, -44], [-26, -18], [-44, 14], [-34, -20]], brow: 1 };
  const PAPA = { k: 2.2, coat: '#6a4026', coat2: '#4a2c1c', jeans: '#3f4a63', shoe: '#5c3324', cuffie: 1, baffi: 1, ciuffo: [[-12, -48], [-2, -68, 16, -62], [30, -50], [16, -50], [4, -42]], fur: '#bd4c26' };
  const FIGLIO = { k: .4, coat: '#8e1630', coat2: '#6a1026', hood: '#a01c38', jeans: '#4f6480', shoe: '#c22a34', ciuffo: [[-16, -46], [-8, -76], [6, -64], [22, -80], [28, -62], [52, -58], [38, -46], [46, -36], [24, -44], [8, -40]] };

  /* ---- sfondi ---- */
  const cielo = (a, b, d) => { c.fillStyle = grad(0, 0, 0, 900, a, b, d); c.fillRect(-200, -100, 2000, 1100); };
  function pioggia(n, a, x0 = -100, x1 = 1700, y1 = 900) { if (still) return; c.lineWidth = 2; c.strokeStyle = `rgba(190,205,255,${a})`; c.beginPath(); for (let i = 0; i < n; i++) { const s = 900 + R(i) * 500, y = (R(i + 7) * 1000 + t * s) % (y1 + 60) - 40, x = x0 + R(i + 3) * (x1 - x0) - y * .12; c.moveTo(x, y); c.lineTo(x - 4, y + 26); } c.stroke(); }
  function rovine(y, k, col, m, seed) { c.fillStyle = col; for (let i = 0; i < 9; i++) { const x = i * 230 - 160 + R(i + seed) * 90 - m, w = (90 + R(i + seed + 5) * 90) * k, h = (150 + R(i + seed + 9) * 260) * k; c.beginPath(); c.moveTo(x, y); let u = x; const n = 5; for (let j = 0; j <= n; j++) { const q = y - h + (j % 2 ? 0 : 22 * k) + Math.abs(j - n / 2) * 8 * k; c.lineTo(u, q); u += w / n; c.lineTo(u, q); } c.lineTo(x + w * 1.1, y); c.fill(); if (R(i + seed + 2) > .45) { c.save(); c.fillStyle = '#ffc36a'; c.globalAlpha = .55; c.fillRect(x + w * .4, y - h * .62, 12 * k, 22 * k); c.restore(); } } }
  function cassetta(x, y, s, r, spin, note) { at(x, y, s, r, () => {
    const rr = (X, Y, w, h, q) => { c.beginPath(); c.roundRect(X, Y, w, h, q); }; rr(-250, -155, 500, 310, 22); c.fillStyle = grad(0, -155, 0, 155, '#e07a3a', '#a63f2a'); c.fill(); c.lineWidth = 6; c.strokeStyle = INK; c.stroke();
    rr(-215, -125, 430, 185, 12); c.fillStyle = '#f3e3c6'; c.fill(); c.stroke(); c.fillStyle = '#8e1630'; c.fillRect(-212, -34, 424, 12); c.fillStyle = '#d9982f'; c.fillRect(-212, -22, 424, 10);
    rr(-130, -26, 260, 74, 37); c.fillStyle = '#2a1438'; c.fill(); c.stroke();
    for (const k of [-1, 1]) { const q = k < 0 ? 46 - spin * .6 : 22 + spin * .6; c.fillStyle = '#4b2a22'; c.beginPath(); c.arc(k * 78, 11, Math.min(35, q), 0, 7); c.fill(); at(k * 78, 11, 1, -spin * 1.9, () => { c.fillStyle = '#f3e3c6'; c.beginPath(); c.arc(0, 0, 17, 0, 7); c.fill(); c.lineWidth = 3; c.stroke(); c.fillStyle = INK; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); c.fillRect(-2.5, -15, 5, 8); c.restore(); } }); }
    fill([[-150, 155], [-128, 88], [128, 88], [150, 155]], '#8a3224', 5); c.fillStyle = INK; for (const X of [-92, 92, -40, 40]) { c.beginPath(); c.arc(X, 126, 8, 0, 7); c.fill(); }
    c.fillStyle = '#3a1c4a'; c.font = '46px Shrikhand,serif'; c.textAlign = 'center'; c.save(); c.rotate(-.03); c.fillText(note, 0, -62); c.restore(); }); }
  function registratore(x, y, s, red) { at(x, y, s, 0, () => { fill([[-74, 0], [-74, -62], [74, -62], [74, 0]], '#a8452c', 4); fill([[-46, -52], [28, -52], [28, -18], [-46, -18]], '#2a1438', 3); c.fillStyle = '#f3e3c6'; for (const k of [-26, 8]) { at(k, -35, 1, red ? -t * 2 : 0, () => { c.beginPath(); c.arc(0, 0, 9, 0, 7); c.fill(); c.fillStyle = INK; c.fillRect(-2, -8, 4, 8); c.fillStyle = '#f3e3c6'; }); } c.fillStyle = red ? '#ff4a3c' : '#4a1a24'; c.beginPath(); c.arc(52, -42, 6, 0, 7); c.fill(); if (red) glow(x * 0 + 52, -42, 40, '#ff4a3c', .8); }); }

  const SCENE = [
    () => { // il nastro, da vicino
      cielo('#1a0d33', '#33164a', '#5a2348'); const k = 1 + t * .012; glow(1180, 120, 760, '#ff9a4a', .5); fill([[-100, 760], [1700, 700], [1700, 1000], [-100, 1000]], '#2b1330', 0);
      c.save(); c.globalAlpha = .4; c.filter = 'blur(18px)'; c.fillStyle = '#0a0416'; c.beginPath(); c.ellipse(810, 760, 520, 60, -.04, 0, 7); c.fill(); c.restore(); cassetta(800, 450, 1.55 * k, -.07 + (still ? 0 : Math.sin(t * .5) * .008), t, 'Per Ferry'); glow(800 + 420, 250, 260, '#ffd9a0', .35);
    },
    () => { // la cucina, di notte
      const m = (t - CH[1]) * 6; cielo('#1d1038', '#2a1742', '#331a3c'); c.save(); c.translate(-m, 0);
      c.save(); path([[560, 90], [1240, 90], [1240, 600], [560, 600]]); c.clip(); cielo('#2c4a9c', '#7c62c4', '#e08ab8'); rovine(640, .8, '#3a3480', 0, 3); rovine(680, 1.1, '#251c56', 0, 21); const sil = ss(AT[2], end(2) + .6, t); c.save(); c.globalAlpha = sil * .92; c.fillStyle = grad(560, 0, 1240, 0, '#05030c', '#05030cee', '#05030c00'); c.fillRect(560, 90, 760 * sil, 520); c.restore(); silenzio(690, 300, .6, sil * .7); pioggia(60, .35, 520, 1320, 620); c.restore();
      c.lineWidth = 22; c.strokeStyle = '#1a0c28'; c.strokeRect(560, 90, 680, 510); c.lineWidth = 12; c.beginPath(); c.moveTo(900, 90); c.lineTo(900, 600); c.moveTo(560, 330); c.lineTo(1240, 330); c.stroke();
      glow(420, 260, 520, '#ff9a4a', .75); c.fillStyle = '#1a0c28'; c.fillRect(416, -40, 6, 210); fill([[350, 232], [386, 166], [452, 166], [488, 232]], '#d9982f', 4);
      for (let i = 0; i < 4; i++) { c.fillStyle = '#1a0c28'; c.beginPath(); c.arc(96 + i * 66, 240, 24 + i % 2 * 7, 0, 7); c.fill(); c.fillRect(92 + i * 66, 170, 7, 60); }
      at(620, 792, 1.42, 0, () => fox({ ...MAMMA, talk: t > AT[2] && t < end(2), arm: -.9, eye: 2 })); at(985, 800, -1.55, 0, () => fox({ ...PAPA, talk: t > AT[1] && t < end(1), arm: -.75, eye: 1, tilt: t > AT[2] ? -.05 : .05 }));
      fill([[250, 700], [1330, 700], [1370, 752], [210, 752]], '#6a3524', 5); fill([[300, 752], [340, 752], [336, 1000], [304, 1000]], '#46221c', 4); fill([[1240, 752], [1280, 752], [1276, 1000], [1244, 1000]], '#46221c', 4); registratore(800, 702, 1.15, 1); c.restore();
    },
    () => { // via, sotto la pioggia; i lampioni si spengono
      const u = t - CH[2], T = CH[3] - CH[2], m = u * 34; cielo('#24408f', '#6f5cc0', '#d888bc'); glow(1250, 190, 360, '#fff0dc', .55); c.fillStyle = '#efe6f4'; c.beginPath(); c.arc(1250, 190, 74, 0, 7); c.fill(); rovine(760, 1.1, '#5a55ac', m * .3, 5); rovine(800, 1.4, '#3a3480', m * .6, 33);
      c.fillStyle = grad(0, 740, 0, 900, '#2a1d58', '#140a2a'); c.fillRect(-100, 748, 1800, 300);
      for (let i = 0; i < 7; i++) { const x = 170 + i * 330 - m, on = 1 - ss(i * T * .15 - .2, i * T * .15 + .1, u); c.fillStyle = INK; c.fillRect(x - 6, 400, 12, 360); fill([[x - 26, 400], [x - 18, 350], [x + 18, 350], [x + 26, 400]], on > .5 ? '#ffd27a' : '#2c2448', 4); if (on > 0) { glow(x, 380, 260, '#ffb04a', on * .9); glow(x, 770, 200, '#ff9a4a', on * .35); } }
      const X = 660 + u * 26; for (const [o, x, s, k] of [[PAPA, X + 128, 1.06, 0], [MAMMA, X, .96, .9]]) at(x, 800, s, 0, () => fox({ ...o, walk: still ? .6 : u * 6.2 + k, talk: o === PAPA && (t > AT[3] && t < end(3) || t > AT[4] && t < end(4)), arm: o === MAMMA ? -.75 : undefined, tilt: o === PAPA && t > AT[4] ? -.06 : 0 }));
      fill([[X + 150, 600], [X + 218, 596], [X + 222, 668], [X + 154, 672]], '#a8452c', 4); glow(X + 186, 634, 110, '#ffb04a', .7); const n = still ? 0 : u; for (let i = 0; i < 4; i++) { const q = (n * .45 + i / 4) % 1; c.save(); c.globalAlpha = Math.sin(q * Math.PI); c.fillStyle = '#ffe07a'; c.font = '44px serif'; c.fillText('♪♫'[i % 2], X + 190 - q * 40 + Math.sin(q * 7 + i) * 18, 590 - q * 150); c.restore(); }
      const S = -260 + ss(0, T, u) * 720, q = c.createLinearGradient(S - 200, 0, S + 330, 0); q.addColorStop(0, '#04020a'); q.addColorStop(.55, '#04020ae0'); q.addColorStop(1, '#04020a00'); c.fillStyle = q; c.fillRect(-200, -100, S + 560, 1100); c.save(); c.globalAlpha = ss(T * .45, T * .9, u); c.restore(); silenzio(S - 20, 385, 1.1, ss(T * .4, T * .85, u) * .92); c.save(); c.restore(); pioggia(150, .38);
    },
    () => { // si voltano un'ultima volta
      const u = t - CH[3], k = 1 + u * .02; cielo('#2a3f94', '#8a64c0', '#e88cb4'); glow(1080, 300, 800, '#ffb8a0', .55); rovine(860, 1.7, '#4a4498', u * 8, 12); c.save(); c.translate(800, 450); c.scale(k, k); c.translate(-800, -450);
      const cut = t > CUT - .12 && !still ? Math.sin(t * 90) * 14 : 0; at(1165 + cut, 1130, -2.5, 0, () => fox({ ...PAPA, shut: t > AT[6], tilt: .06, arm: -.2 })); at(465 - cut, 1090, 2.35, 0, () => fox({ ...MAMMA, talk: t > AT[5] && t < end(5) || t > AT[6], tilt: -.04, brow: 5, arm: -.3 })); c.restore(); pioggia(90, .3);
      const d = ss(AT[6], CUT, t); c.fillStyle = `rgba(4,2,10,${d * .45})`; c.fillRect(-200, -100, 2000, 1100); for (const s of [-1, 1]) { const x = s < 0 ? -200 : 1800; c.fillStyle = grad(x, 0, x - s * (200 + d * 720), 0, '#04020a', '#04020a00'); c.fillRect(-200, -100, 2000, 1100); }
    },
    () => { c.fillStyle = '#04020a'; c.fillRect(-200, -100, 2000, 1100); },
    () => { // tre giorni dopo: Ferry, da solo, col registratore fermo
      const u = t - CH[5]; cielo('#141033', '#1d1440', '#2a173e'); c.save(); path([[900, 70], [1260, 70], [1260, 470], [900, 470]]); c.clip(); cielo('#2a3a78', '#4a4488', '#6a5490'); rovine(520, .7, '#1e1a4a', -700, 3); pioggia(40, .4, 860, 1330, 480); c.restore(); c.lineWidth = 18; c.strokeStyle = '#0e0820'; c.strokeRect(900, 70, 360, 400); c.beginPath(); c.moveTo(1080, 70); c.lineTo(1080, 470); c.stroke();
      c.save(); c.globalAlpha = .16; c.fillStyle = '#a8b4ff'; path([[900, 470], [1260, 470], [980, 900], [380, 900]]); c.fill(); c.restore(); c.fillStyle = '#0f0822'; c.fillRect(-200, 800, 2000, 200);
      const up = ss(3.4, 4.3, u); at(600, 822, 1.7, 0, () => fox({ ...FIGLIO, tilt: .2 - up * .24, eye: 3 - up * 4, brow: up * 3, arm: -.35 - ss(2, 2.6, u) * .5 * (1 - up) })); fill([[770, 700], [1060, 700], [1076, 730], [754, 730]], '#4a2620', 4); fill([[800, 730], [826, 730], [822, 830], [804, 830]], '#331a18', 3); fill([[1006, 730], [1032, 730], [1028, 830], [1010, 830]], '#331a18', 3); registratore(910, 702, 1.1, 0);
      c.save(); c.globalAlpha = ss(.3, 1, u) * (1 - ss(2.6, 3.3, u)); c.fillStyle = '#f3e3c6'; c.font = '54px Shrikhand,serif'; c.textAlign = 'left'; c.fillText('Tre giorni dopo', 150, 250); c.restore();
    },
  ];

  function draw() {
    let i = 0; while (i < 5 && t >= CH[i + 1]) i++; const k = Math.max(W / 1600, H / 900), fx = i === 2 ? .52 : i === 5 ? .47 : i === 1 ? .5 : .5; c.setTransform(k, 0, 0, k, (W - 1600 * k) * fx, (H - 900 * k) / 2 - H * .045); c.globalAlpha = 1; SCENE[i]();
    c.setTransform(1, 0, 0, 1, 0, 0); const a = i === 4 ? 0 : Math.max(i ? 0 : 1 - ss(.3, 1.3, t), 1 - ss(0, .45, t - CH[i]), i === 3 ? 0 : ss(CH[i + 1] - .4, CH[i + 1], t)); c.fillStyle = `rgba(4,2,10,${a})`; c.fillRect(0, 0, W, H);
    const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.hypot(W, H) * .56); v.addColorStop(0, '#04020a00'); v.addColorStop(1, '#04020ab0'); c.fillStyle = v; c.fillRect(0, 0, W, H); const b = H * (W > H ? .06 : .05), B = H * (W > H ? .15 : .2); c.fillStyle = '#04020a'; c.fillRect(0, 0, W, b); c.fillRect(0, H - B, W, B);
    const l = TXT.findIndex((_, j) => t >= AT[j] - .05 && t < end(j) + .45); if (l !== +sub.dataset.l) { sub.dataset.l = l; who.textContent = l < 0 ? '' : TXT[l][0]; sub.lastChild.textContent = l < 0 ? '' : TXT[l][1]; sub.style.opacity = l < 0 ? 0 : 1; }
  }

  /* ---- suono: nastro, pioggia, carillon ---- */
  async function audio() {
    ac = Snd.ctx; if (!ac) return; const T0 = t0 = ac.currentTime + .15, m = g = ac.createGain(); m.connect(Snd.vol); const keep = n => (src.push(n), n);
    const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = (f, q, type, env) => { const n = keep(ac.createBufferSource()), b = ac.createBiquadFilter(), v = ac.createGain(); n.buffer = nb; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.value = 0; env.forEach(([a, x], i) => i ? v.gain.linearRampToValueAtTime(x, T0 + a) : v.gain.setValueAtTime(x, T0 + a)); n.connect(b).connect(v).connect(m); n.start(T0); n.stop(T0 + CH[6]); };
    noise(5200, .5, 'bandpass', [[0, 0], [.55, 0], [.6, .035], [CUT, .035], [CUT + .03, 0]]); noise(1500, .3, 'lowpass', [[0, 0], [CH[1], 0], [CH[1] + 1, .05], [CH[2] + .5, .11], [CUT, .11], [CUT + .03, 0], [CH[5], 0], [CH[5] + 1, .05], [CH[6] - .3, .05], [CH[6], 0]]);
    const tone = (f, a, l, v, type = 'sine', to) => { const o = keep(ac.createOscillator()), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, T0 + a); if (to) o.frequency.exponentialRampToValueAtTime(to, T0 + a + l); e.gain.setValueAtTime(0, T0 + a); e.gain.linearRampToValueAtTime(v, T0 + a + .008); e.gain.exponentialRampToValueAtTime(.0001, T0 + a + l); o.connect(e).connect(m); o.start(T0 + a); o.stop(T0 + a + l + .05); };
    const clic = a => { tone(170, a, .07, .5, 'square', 60); tone(2300, a, .02, .12, 'square'); }; clic(.5); clic(CUT + 1.62); clic(CH[5] + 2.3); tone(420, CUT - .1, .35, .1, 'sawtooth', 40);
    const N = [69, 72, 76, 74, 72, 67, 69, 0, 65, 69, 72, 71, 67, 64, 69, 0], st = .62; for (let a = 1.4, i = 0; a < CUT - .4; a += st, i++) { const n = N[i % 16]; if (n) { const f = 440 * 2 ** ((n - 69) / 12) * (1 + Math.sin(i) * .002); tone(f * 2, a, 1.5, .045); tone(f * 6.01, a, .3, .008); } if (i % 8 === 0) for (const q of [[45, 52, 60], [41, 48, 57]][i / 8 & 1]) tone(440 * 2 ** ((q - 69) / 12), a, 4.6, .035, 'triangle'); } // melodia nostra, da carillon
    if (window.VOCI) VOCI.mp3.forEach(async (b, i) => { try { const buf = await ac.decodeAudioData(Uint8Array.from(atob(b), x => x.charCodeAt(0)).buffer); if (!run || g !== m) return; const n = keep(ac.createBufferSource()), v = ac.createGain(); v.gain.value = 1.15; n.buffer = buf; n.connect(v).connect(m); const w = T0 + AT[i], late = ac.currentTime - w; late > 0 ? n.start(0, late) : n.start(w); } catch (e) { console.warn(e); } });
  }

  const size = () => { const q = Math.min(2, devicePixelRatio || 1, 1920 / innerWidth); W = cv.width = innerWidth * q | 0; H = cv.height = innerHeight * q | 0; };
  const now = () => ac && ac.state === 'running' ? ac.currentTime - t0 : t;
  let lastMs = 0; function loop(ms) { if (!run) return; const dt = Math.min(.1, (ms - lastMs) / 1000 || 0); lastMs = ms; if (!document.hidden) { t = Math.max(0, ac && ac.state === 'running' ? now() : t + dt); if (t >= CH[6]) return stop(); draw(); } raf = requestAnimationFrame(loop); }
  function key(e) { if (e.repeat) return; if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); stop(); } else e.stopPropagation(); }
  const vis = () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); };
  function stop() { if (!run) return; run = false; cancelAnimationFrame(raf); removeEventListener('keydown', key, true); removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis); if (g) { g.gain.setTargetAtTime(0, ac.currentTime, .03); const s = src; setTimeout(() => s.forEach(n => { try { n.stop(); } catch (e) { } }), 200); } src = []; g = null; box.hidden = true; const f = done; done = null; f && f(); }
  function play(cb, calm) {
    if (run) return; box = document.getElementById('film'); cv = box.firstElementChild; sub = document.getElementById('filmT'); who = sub.firstElementChild; c = cv.getContext('2d'); sub.dataset.l = -1; sub.lastChild.textContent = who.textContent = ''; done = cb; still = !!calm; run = true; t = 0; lastMs = performance.now(); ac = null; size(); box.hidden = false; document.getElementById('filmX').onclick = stop; document.getElementById('filmX').focus({ preventScroll: true });
    addEventListener('keydown', key, true); addEventListener('resize', size); document.addEventListener('visibilitychange', vis); audio(); if (!window.NOLOOP) raf = requestAnimationFrame(loop);
  }
  return { play, stop, get on() { return run; }, get len() { return CH[6]; }, CH, AT, seek(x) { t = x; draw(); } };
})();
