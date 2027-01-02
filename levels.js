'use strict';
/* Tutti i livelli. Il funk è diviso in sette (LEVELS.funk è una lista); gli altri mondi hanno una regola sua (vedi rules() in game.js). */
const LEVELS = (() => {
  function world(id, o, build) {
    const solid = [], plat = [], notes = [], foes = [], decor = [], spk = [], pages = [], cps = [], walls = [], pads = [], zia = [], vents = [], bells = [], dischi = [];
    build({
      G: (x, y, w, h = 1500) => solid.push({ x, y, w, h }), P: (k, x, y, w, q = {}) => plat.push({ k, x, y, w, x0: x, y0: y, ...q }),
      N: (x, y, n = 1, dx = 46, arc = 0) => { for (let i = 0; i < n; i++) notes.push({ x: x + i * dx, y: y - sin(n > 1 ? i / (n - 1) * Math.PI : 0) * arc }); },
      T: (x, y, r) => foes.push({ k: 'tappo', x, y, x0: x, r }), L: (x, y, r) => foes.push({ k: 'labbra', x, y, x0: x, y0: y, r }),
      V: (x, y) => pages.push({ x, y, v: o.n ? o.n - 1 : pages.length + 1 }), C: (x, y) => cps.push({ x, y }), M: (k, x, y, w, h) => walls.push({ k, x, y, w, h, br: 0 }), R: (x, y, i) => pads.push({ x, y, i }), S: (x, y) => spk.push({ x, y, w: 78 }), W: (x, y, w, h) => vents.push({ x, y, w, h }), B: (g, x1, y1, x2, y2, gx, gy, gh) => { bells.push({ x: x1, y: y1, g }, { x: x2, y: y2, g }); walls.push({ k: 'gate', x: gx, y: gy, w: 34, h: gh, br: 0, g }); }, D: (x, y, r) => dischi.push({ x, y, r }) - 1, Z: (x, y) => zia.push({ x, y, id: 'zia' + (zia.length + 1) }), noZ: () => { zia.length = 0; },
    });
    const used = [...cps, ...zia, ...pads, ...walls, ...spk, ...bells, ...vents]; let n = 0;
    for (const b of solid) for (let x = b.x + 90; x < b.x + b.w - 60; x += 210 + rnd(x) * 130) if (!used.some(u => Math.abs(u.x - x) < 90) && !(o.door && Math.abs(x - o.door.x) < 215) && !(o.exit && Math.abs(x - o.exit.x) < 170)) decor.push({ x, y: b.y, k: (n * 5 + (rnd(x + 3) * 2 | 0)) % (o.dk || 6), i: n++ });
    const last = solid[solid.length - 1];
    return { id, solid, plat, notes, foes, decor, spk, pages, cps, zia, walls, pads, vents, bells, dischi, x0: -1300, x1: last.x + last.w + 500, titleX: 150, run: 390, g: 2300, jump: 870, glide: 125, pb: 1, ...o };
  }
  /* Compositore: un livello è una fila di pezzi appoggiati uno dopo l'altro. c = bordo destro dell'ultimo appoggio.
     g terreno, up cassa e gradone, gl planata, ch catena di piattaforme, mov piattaforma mobile, vent soffio, lift palchetto, gong coppia con cancello, fine uscita. */
  function row(A, o, spec) {
    const c = { x: o.w0 || 800, y: 600 }, D = o.g ? 200 : 125, H = o.hints; A.G(-900, 600, c.x + 900); A.C(60, 600); A.Z(300, 600);
    const say = h => h && H.push([c.x - 330, c.x + 60, h, h.replace(/Spazio/g, 'Salta').replace(/\bX\b/g, 'Slap')]);
    const q = {
      g(w, y, f = {}) {
        const x = c.x + (f.gap ?? D), sp = (f.s || []).map((t, i, L) => L.length > 1 ? t : Math.max(t, y - c.y > 60 ? 340 : 250)); if (sp.length) w = Math.max(w, sp[sp.length - 1] + 320); say(f.h); A.G(x, y, w); if (f.c !== 0) A.C(x + 80, y); for (const t of f.t || []) A.T(x + t, y, Math.min(80, Math.max(20, t - 130), w - t - 40, t - 40)); for (const t of sp) A.S(x + t, y); // spuntoni mai dove si atterra, e dopo c'è lo spazio per fermarsi
        for (const t of f.m || []) A.M(o.wall, x + t, y - (o.wall === 'glass' ? 250 : 230), o.wall === 'glass' ? 30 : 34, o.wall === 'glass' ? 250 : 230); for (const t of f.pad || []) A.R(x + t[0], y, t[1]);
        if (f.n) A.N(x + (f.nx || 150), y - 60, f.n); if (f.hi) { A.P('speaker', x + f.hi, y - 60, 120); A.P('n', x + f.hi + 170, y - 300, 210); A.N(x + f.hi + 190, y - 350, 4, 50); if (f.v) A.V(x + f.hi + 300, y - 410); } else if (f.v) A.V(x + w - 100, y - 170);
        if (f.l) A.L(x + w / 2, y - 210, 90); c.x = x + w; c.y = y; return q;
      },
      up(w, r = 265, f = {}) { say(f.h); A.P('speaker', c.x - 170, c.y - 60, 120); A.N(c.x - 110, c.y - 180); A.N(c.x - 110, c.y - 260); return q.g(w, c.y - r, { ...f, h: 0, gap: 60 }); },
      gl(d, y, w, f = {}) { say(f.h); const n = Math.round((d - 80) / 55); A.N(c.x + 60, Math.min(c.y, y) - 60, n, (d - 120) / (n - 1), f.arc ?? 30); if (f.fly !== 0) A.L(c.x + d * .55, Math.min(c.y, y) - 200, 80); return q.g(w, y, { ...f, h: 0, gap: d }); },
      ch(k, n, dy, f = {}) {
        say(f.h); const sp = f.sp || (o.g ? 265 : 195), M = { beat: 2, var: 3, loop: 4 }[k]; let x = c.x + (f.gap ?? (o.g ? 130 : 85)), y = c.y + dy;
        for (let i = 0; i < n; i++) { A.P(k, x, y, f.w || 135, M ? { i: ((f.i || 0) + i) % M } : {}); A.N(x + 45, y - 65, 2, 45); if (f.v === i) A.V(x + 67, y - 160); c.x = x + (f.w || 135); c.y = y; x += sp; y += dy; } return q;
      },
      mov(f = {}) { say(f.h); const x = c.x + 90 + (f.ax || 0); A.P('mov', x, c.y + (f.dy || 0), 140, { ax: f.ax || 0, ay: f.ay || 0 }); A.N(x + 25, c.y + (f.dy || 0) - 70 - (f.ay || 0), 3); c.x = x + 140 + (f.ax || 0); c.y += f.dy || 0; return q; },
      vent(y, f = {}) { say(f.h); const x = c.x + 70, b = Math.min(690, c.y + 260); A.W(x, b, 175, b - y + 70); for (let k = y + 40; k < c.y - 30; k += 85) A.N(x + 87, k); if (f.v) A.V(x + 87, y - 90); c.x = x + 175; c.y = y; return q; },
      lift(r, f = {}) { say(f.h); A.P('lift', c.x + 20, c.y, 160, { ay: r }); A.N(c.x + 100, c.y - r + 40); A.N(c.x + 100, c.y - r / 2); c.x += 180; c.y -= r; return q; },
      gong(n, f = {}) { // due gong alla stessa altezza, poi il cancello
        const x = c.x + (f.gap ?? D), y = f.y || 560; if (f.h) H.push([x + 150, x + 780, f.h, f.h, n]); A.G(x, y, 1060); A.C(x + 70, y); A.T(x + 190, y, 50); A.B(n, x + 330, y - 170, x + 620, y - 170, x + 810, y - 430, 430); A.N(x + 400, y - 60, 4, 50); c.x = x + 1060; c.y = y; return q; },
      gong2(n, f = {}) { // il primo in alto, il secondo sotto
        const x = c.x + (f.gap ?? D), y = f.y || 600; if (f.h) H.push([x + 60, x + 520, f.h, f.h, n]); A.G(x, y, 760); A.C(x + 70, y); A.P('n', x + 290, y - 160, 150); A.B(n, x + 365, y - 330, x + 190, y - 170, x + 490, y - 440, 440); c.x = x + 760; c.y = y; return q; },
      disco(f = {}) { // giradischi gigante: quattro pedane, ogni slap un quarto di giro. f.su = pedane in diagonale, si esce più in alto
        say(f.h); const r = f.r || 150, w = f.w || 124, s = f.su ? Math.SQRT1_2 : 1, cx = c.x + (f.gap ?? 55) + w / 2 + r * s, cy = f.su ? c.y + 15 - r * s : c.y - 10 + (f.dy || 0), a0 = f.su ? Math.PI / 4 : 0, id = A.D(cx, cy, r);
        for (let i = 0; i < 4; i++) { const a = a0 + i * Math.PI / 2; A.P('giro', cx + cos(a) * r - w / 2, cy + sin(a) * r, w, { cx, cy, r, a, d: id }); }
        for (const t of [-.62, 0, .62]) A.N(cx + sin(t) * (r + 74), cy - cos(t) * (r + 74)); if (f.v === 1) A.V(cx, cy - r - 190); if (f.v === -1) A.V(cx, cy + r - 78); if (f.l) A.L(cx, cy - r - 175, 70);
        c.x = cx + r * s + w / 2; c.y = f.su ? cy - r * s : cy; return q; },
      fine(f = {}) { q.g(2300, 600, { t: [420, 560], n: 5, nx: 260, ...f }); A.E(c.x - 2300 + 860); },
    };
    spec(q);
  }
  /* Un mondo diviso: sei livelli e il boss, che si combatte nel silenzio. */
  const set = (id, B, L, piazza, bossB) => [...L.map(([name, intro, spec, o = {}], i) => {
    const q = { ...B, ...o, n: i + 1, name, zone: B.zone[i], arena: null, door: null, boss: null, titleX: 330, hints: [], bpm: [.95, .97, 1, 1.02, .98, 1.05][i], talk: { ...B.talk, ...(i ? { zia1: null } : {}), ...o.talk } };
    if (intro) q.talk.intro = intro.map(t => ['Ferry', t]); const w = world(id, q, A => { row({ ...A, E: x => { q.exit = { x, y: 600 }; q.end = x + 150; } }, q, spec); if (!q.talk.zia1) A.noZ(); }); w.exit = q.exit; w.end = q.end; return w;
  }), world(id, { ...B, ...arena(820), n: 7, quiet: 1, name: piazza[0], zone: 'silenzio', titleX: 330, hints: [[200, 800, 'Qui la musica non arriva. L\'unico suono sei tu: X', 'Qui la musica non arriva. L\'unico suono sei tu: Slap']], talk: { ...B.talk, intro: piazza[1].map(t => ['Ferry', t]) } }, A => { A.G(-900, 600, 4300); A.C(60, 600); bossB && bossB(A); })];
  const arena = x => ({ arena: { a: x, b: x + 980, y: 600 }, door: { x: x + 490, y: 600 } });

  const dub0 = { g: 1300, jump: 700, glide: 85, run: 350, hot: ['#ffd23c', '#22c46a', '#e2402c', '#fff1cf'],
    boss: { name: 'Re Rimbombo', hp: 26, v: 900, g: 1300, vx: 330, sv: 330, n: 3, idle: 1.5, echo: .8, seq: 'HTHS', shh: 'Bassi miei!' },
    verses: ['Qui la luna fa da cassa e il mare da rullante', 'ogni passo che facevo torna un po\' più distante', 'Ho chiamato mamma, ha risposto il mare', 'e papà dal fondo che provava a cantare', 'Piano piano, che la fretta affoga', 'chi galleggia arriva, anche con la voga'],
    zone: ['spiaggia', 'boe', 'gong', 'correnti', 'mercato', 'mare'],
    talk: {
      intro: [['Ferry', 'Tutto rallenta... e perché i miei capelli pesano così tanto?'], ['Ferry', 'Baia Bassa. Il mare fa bum. Mamma, papà... papà, papà... chi è che mi rifà il verso?']],
      zia1: [['Zia Vinile', 'Sono arrivata prima io, il tempo qui è molle. Ascolta: ogni salto lascia un\'eco.'], ['Zia Vinile', 'Due battiti dopo, l\'eco salta dove hai saltato tu e resta sospesa. Salici sopra, e il muro diventa un gradino.']],
      zia2: [['Zia Vinile', 'Re Rimbombo si è tenuto tutti i bassi della baia. Per questo la gente cammina storta.'], ['Zia Vinile', 'Ogni colpo che dà a terra torna due volte. Salta la prima onda, e poi salta di nuovo.']],
      boss: [['Re Rimbombo', 'Chi cammina sul MIO rimbombo... bombo... bombo?'], ['Ferry', 'Una volpe... olpe... olpe. Ridai i bassi alla baia!']],
      won: [['Re Rimbombo', 'Mi sento... leggero... ero... ero...'], ['Ferry', 'Un\'altra pagina, un\'altra porta. Taccuino, piano piano: qui si canta seduti sul ritmo.']],
      end: [['Una voce dal nastro', 'Ferry, siamo passati di qui. Papà ha provato a tuffarsi nel basso. Non chiedere.'], ['Ferry', 'State bene?'], ['Una voce dal nastro', 'Ene... ene... Bene! Il nastro corre, volpino. Seguilo.']] } };
  const dub = set('dub', dub0, [
    ['La spiaggia', 0, q => q.g(460, 310, { gap: 0, h: 'Salta sul posto e aspetta: l\'eco ripete il salto e resta lì come un gradino', n: 4, t: [300] }).g(520, 560, { t: [330], n: 4 }).g(420, 270, { gap: 0, n: 3 }).gl(520, 440, 480, { h: 'Tieni premuto Spazio: qui si plana lontanissimo', t: [300] }).g(560, 600, { hi: 180, s: [450] }).g(400, 310, { gap: 0, t: [260] }).gl(560, 480, 420).fine()],
    ['Le boe', ['L\'acqua fa bum anche da sotto. E il pontile è finito.'], q => q.ch('boa', 3, -45, { h: 'Le boe affondano piano: non dormirci sopra' }).g(420, 440, { t: [280] }).gl(560, 400, 380).ch('boa', 4, 15, { v: 2 }).g(420, 440, { t: [260], l: 1 }).g(400, 150, { gap: 0, n: 4 }).gl(640, 420, 360).ch('boa', 2, -40).mov({ ax: 80, dy: 10 }).ch('boa', 2, 10).fine()],
    ['I gong', ['Due gong. Uno per me e uno... per me?'], q => q.g(380, 560, { n: 3 }).gong(1, { gap: 0, h: 'I due gong vanno suonati insieme: uno tu, l\'altro la tua eco' }).g(360, 270, { gap: 0, n: 3 }).gl(540, 440, 400, { t: [260] }).ch('boa', 2, -20, { v: 1 }).gong(2, { y: 580 }).g(420, 290, { gap: 0, t: [270] }).gl(560, 480, 380).fine()],
    ['Le correnti', ['Le casse sono finite sott\'acqua. E suonano lo stesso.'], q => q.vent(300, { h: 'Plana nelle correnti di basso: ti portano su' }).g(420, 320, { gap: 90, t: [280] }).vent(120).g(360, 160, { gap: 90, n: 3 }).gl(620, 460, 420, { s: [250] }).vent(280, { v: 1 }).vent(150).g(380, 190, { gap: 90, t: [250] }).gl(600, 500, 380).ch('boa', 2, -20).vent(260).g(360, 290, { gap: 90 }).fine()],
    ['Il mercato delle casse', ['Bancarelle! Vendono solo bassi. A chili.'], q => q.g(560, 600, { hi: 200, t: [470] }).gong2(1, { gap: 0, h: 'Prima il gong in alto. Poi giù, sotto l\'altro, prima che risponda l\'eco' }).g(360, 310, { gap: 0, n: 3 }).gl(520, 520, 460, { t: [300] }).up(420, 260, { t: [280] }).ch('boa', 2, 30, { v: 1 }).g(560, 600, { s: [420], hi: 140 }).gong2(2, { gap: 0 }).g(400, 310, { gap: 0, t: [260] }).fine()],
    ['Mare aperto', ['Niente più riva. Solo il basso e le stelle.'], q => q.ch('boa', 3, -40).vent(220).g(380, 260, { gap: 90, t: [260] }).gl(640, 480, 420).gong(1, { gap: 0, y: 480 }).g(340, 190, { gap: 0 }).gl(600, 440, 360, { v: 0 }).ch('boa', 2, 0).vent(200, { v: 1 }).vent(90).g(360, 140, { gap: 90, t: [250] }).gl(660, 420, 380).ch('boa', 3, 20).fine()],
  ], ['Il fondo muto', ['...', 'Neanche la mia eco risponde.', 'Allora la faccio io, la prima nota.']], A => { A.P('boa', 940, 460, 130); A.P('boa', 1550, 460, 130); });

  const punk0 = { run: 430, pb: 2, hot: ['#f7ef3a', '#ff2f7a', '#fff6e0', '#22d8c8'],
    boss: { name: 'Il Censore', hp: 28, v: 1000, g: 2700, vx: 560, sv: 540, n: 4, idle: 1.05, seq: 'HhThhHS', shh: 'CENSURATO' },
    verses: ['Ho strappato il cielo e dietro c\'era un muro', 'gli ho dato una spallata, adesso è meno duro', 'Tre accordi, due toppe e una spilla nel naso', 'non so dove vado ma non ci vado a caso', 'Mamma, papà, vi cerco e faccio casino', 'chi mi vuole zitto si compri un cuscino'],
    zone: ['vicoli', 'cartiera', 'concerto', 'cantiere', 'metro', 'corteo'], wall: 'paper',
    talk: {
      intro: [['Ferry', 'AHIA! Ho una spilla nell\'orecchio! Ho una CRESTA!'], ['Ferry', 'E perché è tutto di carta? E perché vanno tutti COSÌ VELOCE?']],
      zia1: [['Zia Vinile', 'OH! TI SENTO MALE! QUI SI PARLA COSÌ!'], ['Zia Vinile', 'A STRAPPO CITY È TUTTO CARTA! I MURI SI STRAPPANO CON LO SLAP! I PAVIMENTI SI STRAPPANO DA SOLI! NON FERMARTI MAI!']],
      zia2: [['Zia Vinile', 'Shh. Quello è il Censore. Cancella con il pennarello tutto quello che fa rumore.'], ['Zia Vinile', 'È VELOCE! SALTELLA DUE VOLTE, POI TI CASCA ADDOSSO! VAI!']],
      boss: [['Il Censore', 'Questa volpe è troppo ████. E la sua cresta è decisamente ████.'], ['Ferry', 'E tu sei un gran ████! ...Ehi, funziona anche con me!']],
      won: [['Il Censore', 'Nooo! Sono... senza... inchiostro!'], ['Ferry', 'La porta ha un adesivo: "Vietato cantare piano". Taccuino, URLIAMO.']],
      end: [['Una voce dal nastro', 'FERRY! PAPÀ HA FATTO IL POGO DA SOLO E SI È SPETTINATO!'], ['Ferry', 'MAMMA, PERCHÉ URLI?'], ['Una voce dal nastro', 'NON LO SO! È BELLISSIMO! CONTINUA A CERCARCI!']] } };
  const punk = set('punk', punk0, [
    ['Vicoli di carta', 0, q => q.g(700, 600, { gap: 0, m: [60, 420], h: 'X: strappa il muro', t: [280], c: 0, n: 3 }).g(520, 500, { t: [330], n: 4 }).g(600, 600, { m: [380], hi: 90 }).gl(480, 560, 420, { t: [280] }).g(460, 460, { m: [250] }).g(620, 600, { s: [260], t: [480] }).g(420, 480, { m: [200] }).gl(500, 560, 460).fine({ m: [240] })],
    ['Il pavimento scappa', ['Perché il pavimento fa CRRR?'], q => q.ch('rip', 4, -30, { h: 'La carta regge un attimo solo: corri!' }).g(420, 460, { t: [280] }).ch('rip', 3, 10, { v: 1 }).g(460, 520, { m: [260] }).ch('rip', 5, -20).g(420, 400, { s: [230] }).gl(500, 520, 400).ch('rip', 4, -35).g(380, 360, { t: [250] }).fine()],
    ['Il concerto', ['Un palco! E nessuno che suona. Che SPRECO!'], q => q.g(560, 600, { hi: 200, t: [470], h: 'Rimbalza sulla cassa a tempo per salire di più' }).up(420, 250, { t: [270] }).gl(500, 540, 460, { m: [260] }).up(420, 260, { m: [220] }).ch('rip', 3, 20, { v: 1 }).g(560, 600, { hi: 140, s: [430] }).up(420, 260, { t: [270] }).gl(520, 560, 420).fine()],
    ['Il cantiere', ['Hanno costruito un muro. Di giornale. BRAVI.'], q => q.ch('rip', 3, -115, { sp: 170, h: 'Sali, sali, SALI!' }).g(460, 250, { m: [240] }).gl(520, 560, 420, { t: [280] }).ch('rip', 3, -110, { sp: 170, v: 2 }).g(420, 230, { t: [270] }).gl(560, 600, 620, { m: [230, 430] }).ch('rip', 2, -110, { sp: 170 }).g(420, 380, { s: [230] }).ch('rip', 3, -20).g(400, 380, { m: [200] }).fine()],
    ['La metro storta', ['Il treno passa a tempo. Io passo quando capita.'], q => q.ch('beat', 3, -25, { h: 'Le piattaforme cambiano ogni due battiti' }).g(420, 500, { t: [280] }).ch('beat', 2, -30).ch('rip', 2, -20, { v: 1 }).g(460, 420, { m: [250] }).mov({ ax: 70 }).ch('beat', 2, 10).g(520, 600, { s: [240], t: [420] }).ch('beat', 4, -25).g(400, 480, { m: [210] }).gl(480, 560, 380).fine()],
    ['Strappo totale', ['TUTTO INSIEME! TUTTO FORTE! ...un attimo, la scarpa.'], q => q.g(480, 560, { m: [140, 330] }).ch('rip', 3, -110, { sp: 170 }).g(400, 230, { t: [260] }).gl(520, 520, 420, { m: [240] }).up(400, 260).ch('beat', 3, 10).ch('rip', 3, 10, { v: 1 }).g(560, 600, { s: [240], m: [430] }).up(420, 260, { t: [270] }).mov({ ax: 80 }).ch('rip', 4, 15).fine({ m: [240] })],
  ], ['L\'ufficio del Censore', ['...', 'EHI! ...ehi. Non mi sento nemmeno urlare.', 'Va bene. Allora PICCHIO.']]);

  const jazz0 = { hot: ['#ffb84a', '#4a7cff', '#e8487a', '#fff1cf'],
    boss: { name: 'Il Metronomo', hp: 26, v: 980, vx: 400, sv: 400, n: 3, idle: 1.2, seq: 'HTHhTS', shh: 'Silenzio in sala' },
    verses: ['La notte ha messo il cappello di traverso', 'e io ci cammino sopra, mezzo perso', 'Ho sbagliato una nota, l\'ho sbagliata due volte', 'adesso è uno stile, a mani disinvolte', 'Mamma fischiava così, un po\' in ritardo', 'papà la seguiva con un solo sguardo'],
    zone: ['viale', 'club', 'tetti', 'scale', 'stazione', 'jam'],
    talk: {
      intro: [['Ferry', 'Un cappello. Una giacca seria. Oddio, sembro uno zio.'], ['Ferry', 'La strada va dove vuole. Beh, anch\'io.']],
      zia1: [['Zia Vinile', 'Buonasera, tesoro. A Notte Storta non si sbaglia mai: si improvvisa.'], ['Zia Vinile', 'Ogni volta che suoni, l\'accordo cambia e le strade si spostano. Ce ne sono tre: le tratteggiate aspettano il loro turno.'], ['Zia Vinile', 'Il trucco è suonare mentre sei in aria. Se cadi, di\' che era voluto.']],
      zia2: [['Zia Vinile', 'Il Metronomo. Uno preciso. Una volta ha arrestato un assolo.'], ['Zia Vinile', 'Va sempre a tempo, quindi sai sempre dove sarà. Tu, invece, no.']],
      boss: [['Il Metronomo', 'Tac. Tac. Sei in ritardo di un sedicesimo. Tac.'], ['Ferry', 'Si chiama swing. E tu non ce l\'hai.']],
      won: [['Il Metronomo', 'Tac... ta-tac... oh. Oh! Che cos\'è questa cosa?'], ['Ferry', 'Quella è un\'anticipazione. Prego. Ora scusami, ho una porta e un club intero che aspetta.']],
      end: [['Una voce dal nastro', 'Ferry, tesoro, hai preso la quinta diminuita di tuo nonno.'], ['Ferry', 'È una cosa bella?'], ['Una voce dal nastro', 'È una cosa di famiglia. Siamo più vicini di quanto pensi.']] } };
  const jazz = set('jazz', jazz0, [
    ['Il viale storto', 0, q => q.ch('var', 3, -40, { h: 'Ogni slap cambia accordo, e la strada cambia forma. Anche a mezz\'aria: X' }).g(440, 440, { t: [290] }).ch('var', 3, -25).g(460, 400, { n: 4 }).gl(500, 540, 460, { t: [300] }).ch('var', 4, -30).g(440, 420, { s: [250] }).ch('var', 3, 10).fine()],
    ['Il club', ['Fumo, velluto, tavolini. E una cassa che mi guarda.'], q => q.g(560, 600, { hi: 200, t: [470] }).up(420, 260, { t: [270] }).ch('var', 4, 10, { v: 2 }).g(460, 420, { s: [260] }).gl(520, 580, 460).up(400, 260).ch('var', 3, 20, { i: 1 }).g(420, 420, { t: [270] }).fine()],
    ['L\'assolo sui tetti', ['Da quassù le strade sembrano uno spartito. Scritto male.'], q => q.up(420, 260).gl(540, 460, 400, { t: [260], h: 'Salta, plana, e prima di atterrare suona: X' }).ch('var', 3, -45, { i: 2 }).gl(520, 440, 420).ch('var', 2, -40, { v: 1 }).gl(500, 480, 420, { s: [240] }).ch('var', 4, -40).g(420, 300, { t: [270] }).gl(580, 540, 400).fine()],
    ['Le scale', ['Do, re, mi... no, le scale VERE. Uffa.'], q => q.ch('var', 3, -125, { sp: 165, h: 'Salta, suona, atterra. Salta, suona, atterra' }).g(420, 200, { t: [270] }).gl(560, 560, 440).ch('var', 3, -120, { sp: 165, i: 1, v: 2 }).g(400, 180, { n: 3 }).gl(560, 600, 460, { t: [300] }).ch('var', 4, -110, { sp: 170, i: 2 }).g(420, 140, { t: [270] }).gl(600, 520, 400).fine()],
    ['Controtempo', ['Il treno delle undici arriva sempre alle undici e un ottavo.'], q => q.ch('beat', 2, -30, { h: 'Queste vanno a tempo da sole. Le altre le cambi tu' }).ch('var', 2, -20).g(440, 460, { t: [280] }).mov({ ay: 70 }).ch('var', 3, -20, { v: 1 }).g(420, 380, { s: [240] }).ch('beat', 3, 10).g(460, 460, { t: [300] }).ch('var', 2, -40, { i: 1 }).ch('beat', 2, 10).g(400, 440).gl(500, 560, 380).fine()],
    ['Jam session', ['Suonano tutti insieme e nessuno guarda gli altri. Magnifico.'], q => q.ch('var', 3, -115, { sp: 165 }).g(400, 230, { t: [260] }).ch('beat', 2, 0).ch('var', 3, 15, { i: 2 }).g(420, 340, { s: [240] }).gl(540, 560, 460).up(400, 260, { t: [260] }).ch('var', 2, 0, { v: 1 }).mov({ ax: 70 }).ch('var', 3, 10, { i: 1 }).g(400, 420, { t: [260] }).ch('beat', 3, -20).fine()],
  ], ['Il conservatorio muto', ['...', 'Nemmeno un colpo di tosse in platea.', 'Va bene. Attacco io: un, due...']], A => { A.P('var', 890, 450, 130, { i: 0 }); A.P('var', 1245, 440, 130, { i: 1 }); A.P('var', 1600, 450, 130, { i: 2 }); });

  const techno0 = { hot: ['#c8ff2e', '#19e0ff', '#ff3fd0', '#e9f6f6'],
    boss: { name: 'Signor Quantize', hp: 28, v: 1060, vx: 450, sv: 450, n: 4, idle: 1.1, seq: 'HHTHTS', shh: 'MUTE' },
    verses: ['Uno due tre quattro, la fabbrica respira', 'uno due tre quattro, la testa mi gira', 'Ho un circuito nel petto che fa bum sul cemento', 'registro il mio passo e lo lascio nel vento', 'Se il mondo è un giro, prima o poi vi raggiungo', 'spengo la luce e il loop si fa lungo'],
    zone: ['ingresso', 'nastri', 'forno', 'torri', 'server', 'rave'],
    talk: {
      intro: [['Ferry', 'Bip. Perché ho detto bip? Ho una visiera. Ho una visiera BELLISSIMA.'], ['Ferry', 'Qui dentro si ripete tutto. Si ripete tutto. Ecco.']],
      zia1: [['Zia Vinile', 'Bip. Fabbrica 4/4. Il mondo è un loop di quattro battute, e ha quattro tracce vuote.'], ['Zia Vinile', 'Ogni pulsante ne registra una. Da quel momento la traccia suona a ogni giro, e le sue piattaforme si accendono con lei. Guarda, conta, salta.']],
      zia2: [['Zia Vinile', 'Signor Quantize raddrizza tutto quello che trova. Anche le code.'], ['Zia Vinile', 'Quando dice "mute" ti spegne. Tu riaccenditi. Sempre.']],
      boss: [['Signor Quantize', 'ERRORE. CODA NON ALLINEATA ALLA GRIGLIA.'], ['Ferry', 'La mia coda va in sette ottavi, bello.']],
      won: [['Signor Quantize', 'ERR... ORE... MI... PIACE...'], ['Ferry', 'Sta ballando! Storto! Va bene, porta: quattro versi, quattro battute, si va.']],
      end: [['Una voce dal nastro', 'Ferry, siamo in loop da un po\'. Ferry, siamo in loop da un po\'.'], ['Ferry', 'Vi tiro fuori io. Vi tiro fuori io.'], ['Una voce dal nastro', 'Bravo volpino. Papà ha imparato a fare il robot. Purtroppo.']] } };
  const techno = set('techno', techno0, [
    ['L\'ingresso', 0, q => q.g(420, 600, { gap: 0, pad: [[90, 0], [290, 1]], c: 0, h: 'Sali sul pulsante: registra una traccia nel loop' }).ch('loop', 2, -70, { w: 150, sp: 200, h: 'Ogni traccia accende le sue piattaforme per due battute su quattro' }).g(440, 450, { t: [290] }).ch('loop', 2, -40, { w: 150, sp: 200 }).g(420, 400, { n: 4 }).gl(500, 540, 460, { t: [300] }).ch('loop', 2, -60, { w: 150, sp: 200 }).g(420, 420, { s: [240] }).fine()],
    ['I nastri', ['Un nastro trasportatore. Finalmente qualcuno cammina per me.'], q => q.g(400, 540, { pad: [[260, 0]] }).mov({ ax: 90 }).g(420, 520, { pad: [[260, 1]], t: [150] }).ch('loop', 2, -50, { w: 150, sp: 200, v: 1 }).mov({ ay: 70 }).g(460, 420, { t: [300], pad: [[180, 2]] }).ch('loop', 3, -20, { w: 150, sp: 200 }).g(420, 380, { s: [240] }).mov({ ax: 80 }).mov({ ay: 60 }).fine()],
    ['Il forno', ['Fa caldo. La mia visiera si appanna. Bip.'], q => q.g(560, 600, { hi: 200, pad: [[90, 0]], t: [480] }).up(420, 260, { pad: [[270, 1]] }).ch('loop', 2, 0, { w: 150, sp: 200, v: 1 }).g(620, 520, { s: [230, 440] }).up(420, 260, { t: [270], pad: [[140, 2]] }).gl(520, 540, 440).ch('loop', 3, -60, { w: 150, sp: 200 }).g(420, 380, { s: [230] }).fine()],
    ['Le torri', ['Quattro tracce, quattro piani. Senza ascensore, ovviamente.'], q => q.g(620, 600, { gap: 0, c: 0, pad: [[80, 0], [220, 1], [360, 2], [500, 3]] }).ch('loop', 3, -115, { w: 150, sp: 180, h: 'Sali insieme al loop' }).g(420, 220, { t: [270] }).gl(560, 580, 440).ch('loop', 4, -100, { w: 150, sp: 180, v: 3 }).g(420, 180, { t: [270] }).gl(600, 560, 420).ch('loop', 2, -110, { w: 150, sp: 180, i: 1 }).g(400, 360).fine()],
    ['La sala macchine', ['Tutte queste lucine. E nessuna che vada fuori tempo. Che ansia.'], q => q.g(420, 560, { pad: [[270, 0]] }).ch('beat', 3, -20, { h: 'Queste cambiano ogni due battiti' }).g(440, 480, { t: [300], pad: [[180, 1]] }).ch('loop', 2, -30, { w: 150, sp: 200 }).ch('beat', 2, 0, { v: 1 }).g(420, 400, { s: [240] }).mov({ ax: 70 }).ch('beat', 2, 10).g(440, 440, { t: [290], pad: [[160, 2]] }).ch('loop', 3, -20, { w: 150, sp: 200 }).fine()],
    ['Il rave', ['Quattro del mattino in un posto dove è sempre quattro quarti.'], q => q.g(560, 600, { gap: 0, c: 0, pad: [[90, 0], [250, 1]] }).ch('loop', 2, -110, { w: 150, sp: 180 }).g(460, 340, { t: [310], pad: [[170, 2]] }).ch('beat', 3, 0).g(460, 420, { s: [230], pad: [[170, 3]] }).gl(520, 580, 460, { t: [300] }).up(400, 260).ch('loop', 4, 15, { w: 150, sp: 200, v: 2 }).g(420, 400, { t: [270] }).mov({ ax: 80 }).ch('beat', 2, -10).fine()],
  ], ['La stanza anecoica', ['...', 'Bip? ...Niente. Nemmeno bip.', 'Quattro quarti a mano, allora.']]);

  const opera0 = { hot: ['#ffd27a', '#e0344e', '#fff1cf', '#bfe8ff'],
    boss: { name: 'Il Critico', hp: 26, v: 1100, vx: 400, sv: 420, n: 4, idle: 1.3, glass: 1, seq: 'HTSHHT', shh: 'Inaudibile!' },
    verses: ['Si apre il sipario e inciampo nel velluto', 'ma il pubblico applaude, l\'avrà già saputo', 'O luna di cartone, o nuvola di scena', 'io canto per chi manca, con l\'anima piena', 'Terrò questa nota finché non vi ritrovo', 'e se la voce cade, la rialzo di nuovo'],
    zone: ['foyer', 'palchi', 'quinte', 'loggione', 'soffitta', 'prima'], wall: 'glass',
    talk: {
      intro: [['Ferry', 'Una parrucca. Bianca. Con i BOCCOLI.'], ['Ferry', 'Ooooh! ...Ma che voce ho? OOOOOOH! Scusate. Non mi fermo più.']],
      zia1: [['Zia Vinile', 'Bravo! Bravissimo! Zia ha pianto, e non hai ancora iniziato.'], ['Zia Vinile', 'Tieni premuto lo slap e tieni l\'acuto: i vetri si rompono, i palchetti salgono, i nemici si commuovono e indietreggiano.'], ['Zia Vinile', 'Il fiato però finisce. Respira, tesoro.']],
      zia2: [['Zia Vinile', 'Il Critico. Non gli è mai piaciuto niente. Nemmeno il silenzio, ed è lui che l\'ha ordinato.'], ['Zia Vinile', 'Quando si chiude nella teca di vetro, i colpi non servono. Serve l\'acuto.']],
      boss: [['Il Critico', 'Una volpe in parrucca. Zero stelle. E non ho ancora visto niente.'], ['Ferry', 'Allora si metta comodo. Ah, lei È una poltrona.']],
      won: [['Il Critico', 'È stato... è stato... snif... BELLISSIMO!'], ['Ferry', 'L\'ultima porta. Teatro pieno. Taccuino, questa la cantiamo per loro.']],
      end: [['Una voce dal nastro', 'Bis! Bis! Quello in prima fila che piange è papà.'], ['Ferry', 'Vi vedo! Vi vedo dietro il sipario!'], ['Una voce dal nastro', 'Ci manca ancora qualche pezzo di nastro, amore. Trovali tutti, e usciamo.']] } };
  const opera = set('opera', opera0, [
    ['Il foyer', 0, q => q.g(620, 600, { gap: 0, c: 0, m: [120, 420], h: 'Tieni premuto X: l\'acuto rompe il vetro', n: 3 }).g(460, 500, { t: [300] }).g(460, 420, { m: [250] }).gl(500, 560, 440, { t: [290] }).g(620, 600, { m: [240, 460] }).g(440, 480, { s: [260] }).g(420, 400, { m: [220] }).fine()],
    ['I palchi', ['Che poltroncine. Che velluto. Che... SALGONO?'], q => q.lift(270, { h: 'Sul palchetto, tieni l\'acuto: ti solleva' }).g(440, 330, { gap: 20, t: [290] }).gl(520, 560, 420).lift(300).g(420, 260, { gap: 20, n: 4 }).mov({ ax: 70, dy: 20 }).g(460, 420, { m: [260] }).lift(260, { v: 1 }).g(400, 160, { gap: 20, t: [260], v: 1 }).gl(620, 560, 420).fine()],
    ['Dietro le quinte', ['Corde, carrucole, una luna di cartone. È qui che nasce la magia. E la polvere.'], q => q.mov({ ax: 80 }).mov({ ay: 80 }).g(440, 480, { m: [250] }).mov({ ax: 70, dy: -30 }).g(420, 420, { t: [270], hi: 60, v: 1 }).mov({ ay: 90 }).mov({ ax: 80 }).g(460, 460, { s: [260] }).gl(500, 560, 420, { m: [230] }).lift(240).g(400, 320, { gap: 20, t: [260] }).fine()],
    ['Il loggione', ['Più si sale, meno si paga, meglio si sente. Lo diceva papà.'], q => q.lift(260).g(400, 340, { gap: 20, m: [220] }).lift(200).g(400, 140, { gap: 20, t: [260] }).gl(620, 580, 460, { s: [260] }).lift(230).lift(200).g(420, 150, { gap: 20, n: 4 }).gl(620, 560, 440, { m: [240] }).lift(280).g(400, 280, { gap: 20, t: [260], hi: 60, v: 1 }).fine()],
    ['La soffitta dei costumi', ['Cento parrucche. La mia resta la più ridicola.'], q => q.ch('beat', 3, -25).g(440, 500, { m: [250] }).ch('beat', 2, -20).mov({ ax: 70 }).g(420, 440, { t: [280] }).lift(240).g(400, 200, { gap: 20 }).ch('beat', 3, 20, { v: 1 }).g(460, 300, { m: [250] }).gl(540, 540, 420, { s: [240] }).ch('beat', 4, -25).g(400, 420, { t: [260] }).fine()],
    ['La prima', ['Teatro pieno. Ginocchia molli. Boccoli perfetti.'], q => q.g(560, 600, { m: [160], hi: 260 }).lift(280).g(400, 320, { gap: 20, t: [260] }).ch('beat', 2, 0).mov({ ax: 70 }).g(460, 340, { m: [250] }).gl(540, 580, 440).lift(260).g(400, 320, { gap: 20, s: [230] }).up(400, 200, { t: [260], v: 1 }).gl(620, 540, 420, { m: [230] }).ch('beat', 3, -20).fine({ m: [240] })],
  ], ['Il palco vuoto', ['...', 'La mia voce non esce. Il pubblico non respira.', 'Allora un colpo. Poi un altro. E il sipario si alza.']], A => { A.P('lift', 960, 600, 140, { ay: 170 }); A.P('lift', 1500, 600, 140, { ay: 170 }); });

  /* Mondo 1, Groovopoli: sei livelli e, al settimo, il boss nel silenzio. Ogni livello insegna una cosa sola, l'ultimo le mescola. */
  const FK = (n, zone, name, o, build) => world('funk', { n, zone, name, dk: 4, arena: null, door: null, boss: null, titleX: 330, hot: ['#ffc21f', '#e5197d', '#0fb5a6', '#ff7a1a'], verses: VERSES, talk: { ...TALK, ...o.talk }, ...o, talk: { ...TALK, ...o.talk } }, build);
  const ex = (x, y = 600) => ({ exit: { x, y }, end: x + 150 });
  const funk = [
    FK(1, 'vicolo', 'Il vicolo', { ...ex(5120), titleX: 1735, book: { x: 700, y: 545 }, walk: { x: 1195, y: 405 }, bpm: 102, form: 'ABCD',
      hints: [[-300, 330, 'Frecce per muoverti', 'Usa le frecce qui sotto'], [330, 640, 'Spazio per saltare', 'Salta sulla cassa'], [1980, 2200, 'X per lo slap di basso: colpisci quando il cerchio pulsa', 'Slap quando il cerchio pulsa']] },
      ({ G, P, N, T, V, C, Z }) => {
        G(-900, 600, 3000); G(560, 545, 90, 55); G(980, 520, 150, 80); G(1130, 470, 130, 130); C(1640, 600); Z(1890, 600);
        N(1700, 540, 5); G(2100, 540, 400); T(2300, 540, 130); N(2510, 470, 4, 40, 70); G(2660, 600, 620); T(2960, 600, 150); N(2760, 540, 4); C(2740, 600);
        G(3440, 500, 260); N(3300, 480, 3, 46, 50); G(3830, 400, 300); N(3860, 350, 4); T(4010, 400, 80); P('n', 3560, 270, 170); N(3590, 225, 3); G(4270, 600, 2300); C(4350, 600); T(4640, 600, 130); N(4480, 540, 8);
      }),
    FK(2, 'giardino', 'Il giardino dei vinili', { ...ex(6260), bpm: 106, form: 'BCAC',
      hints: [[1150, 1300, 'Rimbalza sulla cassa a tempo per salire di più', 'Rimbalza a tempo per salire di più'], [1480, 1760, 'Tieni premuto Spazio in aria per planare', 'Tieni premuto Salta per planare']],
      talk: { intro: [['Ferry', 'Un giardino che cresce sui dischi. Annaffiano con le casse, evidentemente.']], zia1: [['Zia Vinile', 'Le casse rimbalzano, ricciolone. Atterraci sul battito e voli il doppio.'], ['Zia Vinile', 'Se il vuoto è largo, tieni premuto il salto: la coda fa da ombrello.']] } },
      ({ G, P, N, T, L, V, C, Z }) => {
        G(-900, 600, 1900); C(60, 600); Z(280, 600); T(680, 600, 120); N(480, 540, 4); N(1010, 500, 3, 44, 50); G(1150, 600, 520); P('speaker', 1230, 540, 120); P('n', 1420, 320, 230); N(1440, 270, 4); T(1530, 600, 80);
        N(1720, 440, 8, 52, 60); L(1890, 270, 90); G(2150, 600, 640); C(2230, 600); T(2420, 600, 80); P('speaker', 2590, 540, 120); G(2790, 330, 400); T(3010, 330, 90); N(2630, 420); N(2630, 350);
        N(3240, 330, 8, 50, 20); L(3420, 200, 80); G(3680, 480, 360); C(3760, 480); P('speaker', 4150, 500, 120); P('speaker', 4450, 460, 120); P('speaker', 4750, 420, 120); V(4510, 130); N(4300, 300, 2); N(4600, 260, 2); L(4660, 250, 60);
        G(5000, 360, 520); C(5080, 360); T(5300, 360, 110); G(5660, 600, 2200); T(5900, 600, 100); N(5540, 400, 5, 46, 30);
      }),
    FK(3, 'tetti', 'I tetti', { ...ex(6250), bpm: 110, form: 'ABAC',
      hints: [[480, 790, 'C per spegnere il walkman', 'Walkman per spegnere la musica', 0, 420], [1080, 1340, 'Accendi e spegni a mezz\'aria: C', 'Accendi e spegni a mezz\'aria'], [3780, 3960, 'Musica, silenzio, musica: sali', 'Musica, silenzio, musica: sali']],
      talk: { intro: [['Ferry', 'I tetti! Papà veniva qui a stonare. Diceva che la luna non si lamenta.']], zia1: TALK.zia2 } },
      ({ G, P, N, T, L, V, C, S, Z }) => {
        G(-900, 600, 1700); C(60, 600); Z(330, 600); P('s', 640, 495, 120); G(800, 400, 300); N(880, 350, 3); C(860, 400);
        P('f', 1185, 400, 130); P('s', 1395, 400, 130); P('f', 1605, 365, 130); P('s', 1815, 400, 130); N(1250, 345); N(1460, 345); N(1670, 310); N(1880, 345);
        G(2020, 440, 500); C(2100, 440); T(2320, 440, 90); P('s', 2210, 325, 120); P('s', 2350, 205, 130); V(2415, 145); G(2660, 380, 300); T(2830, 380, 80); N(2990, 330, 7, 50, 20); L(3150, 180, 80);
        G(3380, 500, 440); C(3460, 500); T(3620, 500, 90); P('f', 3860, 390, 130); P('s', 4030, 270, 130); P('f', 4200, 180, 130); N(3925, 340); N(4095, 220); N(4265, 130);
        G(4410, 150, 380); C(4490, 150); T(4650, 150, 80); N(4850, 160, 9, 50, -60); L(5030, 380, 70); G(5300, 600, 2200); S(5560, 600); T(5800, 600, 90); C(5380, 600);
      }),
    FK(4, 'cisterna', 'La cisterna', { ...ex(6420), bpm: 98, form: 'DBDC',
      hints: [[620, 800, 'I tamburi affondano piano: non dormirci sopra', 'I tamburi affondano piano'], [1860, 2000, 'Le piattaforme luminose cambiano ogni due battiti', 'Le piattaforme luminose vanno a tempo']],
      talk: { intro: [['Ferry', 'Ehi! ...ehi ...ehi. Bello, qui rispondono tutti. Peccato che siano tutti me.']], zia1: [['Zia Vinile', 'Sotto la città il ritmo gocciola. Le pietre che brillano vanno e vengono: due battiti ciascuna.'], ['Zia Vinile', 'Ascolta, conta, salta. In quest\'ordine, tesoro.']] } },
      ({ G, P, N, T, L, V, C, S, Z }) => {
        G(-900, 600, 1700); C(60, 600); Z(320, 600); T(600, 600, 90); P('boa', 890, 600, 130); P('boa', 1110, 590, 130); P('boa', 1330, 580, 130); N(955, 520); N(1175, 510); N(1395, 500); G(1550, 600, 430); C(1630, 600); T(1800, 600, 80);
        P('beat', 2070, 500, 130, { i: 0 }); P('beat', 2260, 440, 130, { i: 1 }); P('beat', 2450, 380, 130, { i: 0 }); P('beat', 2640, 330, 130, { i: 1 }); N(2135, 440); N(2325, 380); N(2515, 320); N(2705, 270); L(2420, 170, 90);
        G(2850, 300, 360); C(2930, 300); T(3080, 300, 70); P('mov', 3380, 330, 140, { ax: 90 }); P('mov', 3660, 380, 130, { ay: 80 }); N(3400, 260, 3); G(3870, 560, 420); C(3950, 560); T(4130, 560, 80);
        P('n', 4360, 530, 130); P('beat', 4570, 450, 130, { i: 0 }); P('beat', 4760, 400, 130, { i: 1 }); P('boa', 4960, 420, 130); V(4825, 255); N(4425, 460); N(4635, 390); N(5025, 350);
        G(5170, 420, 320); C(5250, 420); T(5380, 420, 60); L(5600, 330, 60); G(5640, 600, 2300); T(5950, 600, 120); N(5500, 450, 4, 44, 40); C(5730, 600);
      }),
    FK(5, 'ottoni', 'L\'officina degli ottoni', { ...ex(6400), bpm: 114, form: 'ADCA',
      hints: [[600, 900, 'Plana sul vapore: ti porta su', 'Plana sul vapore: ti porta su']],
      talk: { intro: [['Ferry', 'Trombe grosse come case. E soffiano. FORTE.']], zia1: [['Zia Vinile', 'Qui si accordano gli ottoni di mezza città. Buttati sul soffio e apri la coda: ti porta su lui.']] } },
      ({ G, P, N, T, L, V, C, S, W, Z }) => {
        G(-900, 600, 1700); C(60, 600); Z(420, 600); W(870, 650, 190, 430); N(965, 520); N(965, 430); N(965, 340); G(1140, 330, 400); C(1220, 330); T(1390, 330, 90); N(1590, 380, 3, 44, 40);
        G(1740, 600, 500); C(1810, 600); T(1950, 600, 70); T(2110, 600, 60); W(2300, 660, 190, 520); P('n', 2540, 250, 150); N(2395, 480); N(2395, 370); N(2570, 205, 3); L(2620, 130, 60); W(2760, 600, 190, 480); N(2855, 300); G(3010, 210, 360); C(3090, 210); T(3230, 210, 70);
        N(3410, 260, 7, 50, 10); G(3720, 600, 560); C(3800, 600); S(3990, 600); P('mov', 4350, 480, 140, { ay: 100 }); W(4590, 650, 190, 560); V(4685, 95); N(4685, 420); N(4685, 300); N(4685, 200); G(4850, 190, 330); C(4920, 190); T(5070, 190, 60);
        N(5230, 260, 6, 50, 10); G(5500, 600, 2300); P('speaker', 5700, 540, 120); P('n', 5860, 300, 160); N(5880, 250, 3); T(6000, 600, 110); C(5580, 600);
      }),
    FK(6, 'cattedrale', 'La cattedrale disco', { ...ex(7520), bpm: 118, form: 'CBCD',
      hints: [[5000, 5180, 'Spegni solo per la seconda!', 'Spegni solo per la seconda!']],
      talk: { intro: [['Ferry', 'Una chiesa con la sfera a specchi. Qui pregano da ballare.']], zia1: [['Zia Vinile', 'Tutto quello che hai imparato, volpino, tutto insieme. E in ghingheri.']], zia2: TALK.zia3 } },
      ({ G, P, N, T, L, V, C, S, W, Z }) => {
        G(-900, 600, 1500); C(60, 600); Z(260, 600); P('speaker', 450, 540, 120); G(700, 330, 300); C(780, 330); T(890, 330, 60); P('beat', 1090, 330, 130, { i: 0 }); P('beat', 1290, 280, 130, { i: 1 }); N(1155, 270); N(1355, 220); L(1280, 120, 80);
        G(1500, 260, 300); C(1580, 260); P('f', 1890, 260, 130); P('s', 2100, 260, 130); P('f', 2310, 230, 130); N(1955, 200); N(2165, 200); N(2375, 170); G(2540, 300, 370); C(2610, 300); T(2760, 300, 80);
        W(2990, 560, 190, 460); N(3085, 330); N(3085, 230); G(3260, 120, 270); C(3330, 120); N(3570, 160, 9, 52, 10); L(3780, 400, 80); G(4060, 600, 480); C(4140, 600); T(4270, 600, 60); S(4400, 600);
        P('mov', 4640, 500, 130, { ax: 60 }); P('beat', 4860, 430, 130, { i: 0 }); P('s', 5050, 410, 130); P('beat', 5240, 360, 130, { i: 1 }); N(4925, 370); N(5115, 350); N(5305, 300); G(5450, 330, 350); C(5530, 330); T(5670, 330, 60);
        P('speaker', 5890, 500, 120); N(5950, 380); N(5950, 300); G(6110, 280, 320); C(6190, 280); V(6340, 120); P('n', 6290, 185, 110); G(6570, 600, 2300); C(6650, 600); T(6900, 600, 100); T(7120, 600, 70); Z(7300, 600);
      }),
    FK(7, 'silenzio', 'La piazza muta', { ...arena(820), quiet: 1, form: 'ABCD', bpm: 108,
      boss: { name: 'Il Gran Tappo', hp: 24, v: 1060, vx: 430, sv: 430, n: 3, idle: 1.35, seq: 'HTHHS', shh: 'Shhhhh' },
      hints: [[200, 800, 'Qui la musica non arriva. L\'unico suono sei tu: X', 'Qui la musica non arriva. L\'unico suono sei tu: Slap']],
      talk: { intro: [['Ferry', '...'], ['Ferry', 'Il walkman gira, ma non esce niente. Nemmeno i miei passi.'], ['Ferry', 'Se qui non c\'è musica, la faccio io. Un colpo alla volta.']],
        boss: [['Il Gran Tappo', 'Senti che bel niente. L\'ho fatto io.'], ['Ferry', 'Rivoglio la musica. E i miei genitori!']] } },
      ({ G, C }) => { G(-900, 600, 4300); C(60, 600); }),
  ];
  const rap0 = { hot: ['#ffc23c', '#e0452e', '#4a8cff', '#fff1cf'],
    boss: { name: 'Il Copione', hp: 28, v: 1040, vx: 430, sv: 440, n: 4, idle: 1.1, seq: 'HThHTS', shh: 'Già sentita!' },
    verses: ['Ho le tasche bucate ma la rima mi tiene', 'ogni barra che incastro scioglie un po\' le catene', 'Il palazzo mi ascolta con duecento balconi', 'io gli lascio in ascensore le mie due canzoni', 'Se mi perdo nel traffico vado dietro alla cassa', 'mamma e papà sono la voce che passa'],
    zone: ['cortile', 'balconi', 'sala', 'antenne', 'binari', 'festa'],
    talk: {
      intro: [['Ferry', 'Yo. ...Yo? Da quando dico yo?'], ['Ferry', 'I palazzi mi guardano. E borbottano. In rima.']],
      zia1: [['Zia Vinile', 'Benvenuto ai Palazzi Parlanti. Qui chi non ha una rima fa le scale a piedi.'], ['Zia Vinile', 'Vedi quei dischi grandi come un cortile? Salta su una pedana e dai uno slap: è uno scratch, e il disco fa un quarto di giro dalla parte in cui guardi.'], ['Zia Vinile', 'A destra passi sopra. A sinistra passi sotto. E sotto, a volte, c\'è il lato B.']],
      zia2: [['Zia Vinile', 'Il Copione fotocopia le rime degli altri e ci mette la sua firma. Da solo non sa dire nemmeno ciao.']],
      boss: [['Il Copione', 'Ho le tasche bucate ma la rima mi... tiene! Bella, vero? L\'ho scritta io. Adesso.'], ['Ferry', 'Quella è MIA! È nel mio taccuino! C\'è pure la macchia di marmellata!']],
      won: [['Il Copione', 'Carta... inceppata... Va bene. Una l\'ho scritta davvero. Fa rima "cuore" con "toner".'], ['Ferry', 'È bruttissima. È tua. Tienila stretta. Ora tocca alla mia.']],
      end: [['Una voce dal nastro', 'Ferry! Papà ha provato a fare freestyle. È ancora alla prima parola.'], ['Ferry', 'Che parola?'], ['Una voce dal nastro', '"Allora." Ma ci mette tanto sentimento. Ti aspettiamo, volpino.']] } };
  const rap = set('rap', rap0, [
    ['Il cortile', 0, q => q.g(420, 600, { gap: 0, c: 0, n: 3 }).disco({ h: 'Sali sulla pedana, poi X: uno scratch, un quarto di giro' }).g(460, 560, { gap: 70, t: [300] }).disco({ v: -1, h: 'Guardando a sinistra il disco gira al contrario, e passa sotto' }).g(440, 540, { gap: 70, n: 4 }).gl(480, 560, 460, { t: [300] }).disco().g(440, 500, { gap: 70, s: [250] }).disco().fine()],
    ['I balconi', ['Mutande, basilico, antenne. E una signora che batte il tempo col mestolo.'], q => q.disco({ su: 1, h: 'Qui lo scratch ti porta su' }).g(420, 380, { gap: 60, t: [270] }).gl(520, 540, 440).disco({ su: 1 }).disco({ su: 1, v: 1 }).g(420, 130, { gap: 60, t: [270] }).gl(640, 520, 460, { s: [250] }).disco().g(440, 480, { gap: 70, t: [290] }).disco({ su: 1 }).g(400, 260, { gap: 60 }).gl(560, 540, 400).fine()],
    ['La sala giochi', ['Gettoni finiti nell\'ottantanove. La musica no.'], q => q.g(560, 600, { hi: 200, t: [470] }).disco().disco({ gap: 60 }).g(440, 540, { gap: 70, t: [290] }).up(420, 260).disco({ l: 1 }).g(420, 260, { gap: 70, t: [270] }).gl(560, 560, 560, { hi: 180 }).disco({ v: -1 }).disco({ su: 1 }).g(420, 330, { gap: 60, s: [240] }).gl(540, 560, 420).fine()],
    ['Le antenne', ['Da quassù si prendono tutte le radio. Tutte insieme.'], q => q.disco({ su: 1 }).disco({ su: 1 }).g(420, 190, { gap: 60, t: [270] }).ch('beat', 3, 15, { h: 'Queste vanno a tempo da sole' }).g(420, 250, { t: [270] }).gl(620, 560, 440).disco({ su: 1 }).mov({ ax: 70 }).disco({ su: 1, v: 1 }).g(420, 160, { gap: 60, t: [270] }).gl(640, 540, 460, { s: [250] }).disco().fine()],
    ['I binari', ['Il treno è pieno di scritte. Una dice "Ferry torna". Un\'altra volpe? Un altro Ferry?'], q => q.mov({ ax: 80 }).g(440, 560, { t: [290] }).ch('beat', 2, -20).disco().ch('beat', 2, -20, { i: 1, gap: 70 }).g(440, 480, { s: [250] }).disco({ su: 1 }).mov({ ay: 60 }).g(420, 280, { t: [270] }).gl(560, 540, 440).disco({ l: 1 }).disco({ gap: 60, v: -1 }).g(440, 500, { gap: 70, t: [290] }).ch('beat', 3, -15).fine()],
    ['Block party', ['Hanno chiuso la strada. Hanno acceso TUTTO.'], q => q.g(560, 600, { hi: 200, t: [470] }).disco({ su: 1 }).disco().g(420, 380, { gap: 70, t: [270] }).ch('beat', 2, 0).disco({ gap: 70, l: 1 }).g(420, 380, { gap: 70, s: [240] }).up(400, 250, { t: [260] }).gl(640, 560, 440).disco({ su: 1 }).disco({ su: 1, v: 1 }).mov({ ax: 80 }).g(420, 160, { t: [270] }).gl(640, 540, 440).disco().disco({ gap: 60 }).fine()],
  ], ['Lo studio vuoto', ['...', 'Nessuna base. Nessun palazzo che borbotta.', 'E allora a cappella. Uno, due, prova.']], A => { const id = A.D(1310, 300, 150); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; A.P('giro', 1310 + cos(a) * 150 - 60, 300 + sin(a) * 150, 120, { cx: 1310, cy: 300, r: 150, a, d: id }); } });

  return { funk, dub, punk, jazz, techno, opera, rap };
})();
/* Quando tutti e sette i mondi hanno la loro canzone. */
const FINALE = [['Ferry', 'Funk, dub, punk, jazz, techno, opera, rap... il nastro è di nuovo intero!'], ['Mamma', 'Ferry! Fatti vedere. Sei cresciuto. E la parrucca? E la cresta? E le scarpe ancora slacciate!'], ['Papà', 'Volpino... abbiamo sentito tutto. Ogni verso. Eravamo il nastro su cui cantavi.'], ['Ferry', 'Quindi non vi ho cercato. Vi ho... registrato?'], ['Mamma', 'Andiamo a casa. La cucina deve ricominciare a cantare.'], ['Ferry', 'Un attimo. Mi allaccio le scarpe. No. Andiamo e basta.']];
