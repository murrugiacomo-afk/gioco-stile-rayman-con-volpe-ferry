'use strict';
/* Tutti i livelli. Il funk è diviso in sette (LEVELS.funk è una lista); gli altri mondi hanno una regola sua (vedi rules() in game.js). */
const LEVELS = (() => {
  function world(id, o, build) {
    const solid = [], plat = [], notes = [], foes = [], decor = [], spk = [], pages = [], cps = [], walls = [], pads = [], zia = [], vents = [], bells = [];
    build({
      G: (x, y, w, h = 1500) => solid.push({ x, y, w, h }), P: (k, x, y, w, q = {}) => plat.push({ k, x, y, w, x0: x, y0: y, ...q }),
      N: (x, y, n = 1, dx = 46, arc = 0) => { for (let i = 0; i < n; i++) notes.push({ x: x + i * dx, y: y - sin(n > 1 ? i / (n - 1) * Math.PI : 0) * arc }); },
      T: (x, y, r) => foes.push({ k: 'tappo', x, y, x0: x, r }), L: (x, y, r) => foes.push({ k: 'labbra', x, y, x0: x, y0: y, r }),
      V: (x, y) => pages.push({ x, y, v: pages.length + 1 }), C: (x, y) => cps.push({ x, y }), M: (k, x, y, w, h) => walls.push({ k, x, y, w, h, br: 0 }), R: (x, y, i) => pads.push({ x, y, i }), S: (x, y) => spk.push({ x, y, w: 78 }), W: (x, y, w, h) => vents.push({ x, y, w, h }), B: (g, x1, y1, x2, y2, gx, gy, gh) => { bells.push({ x: x1, y: y1, g }, { x: x2, y: y2, g }); walls.push({ k: 'gate', x: gx, y: gy, w: 34, h: gh, br: 0, g }); }, Z: (x, y) => zia.push({ x, y, id: 'zia' + (zia.length + 1) }),
    });
    const used = [...cps, ...zia, ...pads, ...walls, ...spk, ...bells, ...vents]; let n = 0;
    for (const b of solid) for (let x = b.x + 90; x < b.x + b.w - 60; x += 210 + rnd(x) * 130) if (!used.some(u => Math.abs(u.x - x) < 90) && !(o.door && Math.abs(x - o.door.x) < 215) && !(o.exit && Math.abs(x - o.exit.x) < 170)) decor.push({ x, y: b.y, k: (n * 5 + (rnd(x + 3) * 2 | 0)) % (o.dk || 6), i: n++ });
    const last = solid[solid.length - 1];
    return { id, solid, plat, notes, foes, decor, spk, pages, cps, zia, walls, pads, vents, bells, x0: -1300, x1: last.x + last.w + 500, titleX: 150, run: 390, g: 2300, jump: 870, glide: 125, pb: 1, ...o };
  }
  const arena = x => ({ arena: { a: x, b: x + 980, y: 600 }, door: { x: x + 490, y: 600 } });

  const dub = world('dub', { ...arena(9350), g: 1300, jump: 700, glide: 85, run: 350, hot: ['#ffd23c', '#22c46a', '#e2402c', '#fff1cf'],
    boss: { name: 'Re Rimbombo', hp: 26, v: 900, g: 1300, vx: 330, sv: 330, n: 3, idle: 1.5, echo: .8, seq: 'HTHS', shh: 'Bassi miei!' },
    verses: ['Qui la luna fa da cassa e il mare da rullante', 'ogni passo che facevo torna un po\' più distante', 'Ho chiamato mamma, ha risposto il mare', 'e papà dal fondo che provava a cantare', 'Piano piano, che la fretta affoga', 'chi galleggia arriva, anche con la voga'],
    hints: [[3330, 3930, 'I due gong vanno suonati insieme: uno tu, l\'altro la tua eco', 'Due gong insieme: uno tu, l\'altro la tua eco', 1], [4380, 4640, 'Plana nelle correnti di basso: ti portano su', 'Plana nelle correnti: ti portano su'], [6900, 7260, 'Prima il gong in alto. Poi giù, sotto l\'altro, prima che risponda l\'eco', 'Prima il gong in alto, poi quello in basso', 2], [620, 800, 'Salta sul posto e aspetta: l\'eco ripete il salto e resta lì come un gradino', 'Salta e aspetta: l\'eco fa da gradino'], [1080, 1200, 'Le boe affondano piano: non dormirci sopra', 'Le boe affondano piano'], [2440, 2580, 'Tieni premuto Spazio: qui si plana lontanissimo', 'Tieni premuto Salta: qui si plana lontano']],
    talk: {
      intro: [['Ferry', 'Tutto rallenta... e perché i miei capelli pesano così tanto?'], ['Ferry', 'Baia Bassa. Il mare fa bum. Mamma, papà... papà, papà... chi è che mi rifà il verso?']],
      zia1: [['Zia Vinile', 'Sono arrivata prima io, il tempo qui è molle. Ascolta: ogni salto lascia un\'eco.'], ['Zia Vinile', 'Due battiti dopo, l\'eco salta dove hai saltato tu e resta sospesa. Salici sopra, e il muro diventa un gradino.']],
      zia2: [['Zia Vinile', 'Re Rimbombo si è tenuto tutti i bassi della baia. Per questo la gente cammina storta.'], ['Zia Vinile', 'Ogni colpo che dà a terra torna due volte. Salta la prima onda, e poi salta di nuovo.']],
      boss: [['Re Rimbombo', 'Chi cammina sul MIO rimbombo... bombo... bombo?'], ['Ferry', 'Una volpe... olpe... olpe. Ridai i bassi alla baia!']],
      won: [['Re Rimbombo', 'Mi sento... leggero... ero... ero...'], ['Ferry', 'Un\'altra pagina, un\'altra porta. Taccuino, piano piano: qui si canta seduti sul ritmo.']],
      end: [['Una voce dal nastro', 'Ferry, siamo passati di qui. Papà ha provato a tuffarsi nel basso. Non chiedere.'], ['Ferry', 'State bene?'], ['Una voce dal nastro', 'Ene... ene... Bene! Il nastro corre, volpino. Seguilo.']] } },
    ({ G, P, N, T, L, V, C, S, Z, W, B }) => {
      // 1. La spiaggia: l'eco come gradino
      G(-900, 600, 1700); C(60, 600); Z(400, 600); N(560, 540, 3); G(800, 310, 360); N(880, 260, 4); C(1060, 310);
      // 2. Le boe
      P('boa', 1290, 400, 140); P('boa', 1560, 430, 140); P('boa', 1830, 420, 140); N(1330, 330, 2); N(1600, 350, 2); N(1870, 340, 2);
      G(2080, 440, 500); T(2380, 440, 90); V(2240, 130); C(2160, 440); L(2870, 330, 90); N(2660, 330, 9, 50, 60);
      // 3. I due gong: uno lo suona Ferry, l'altro la sua eco
      G(3150, 560, 1100); T(3330, 560, 50); C(3220, 560); B(1, 3480, 390, 3770, 390, 3960, 130, 430); N(3550, 500, 4, 50); G(4250, 270, 260); N(4300, 215, 4); C(4310, 270);
      // 4. Le correnti di basso
      W(4660, 680, 160, 600); N(4740, 420, 1); N(4740, 340, 1); N(4740, 260, 1); N(4740, 180, 1); L(4920, 190, 60); W(5060, 680, 160, 660); N(5140, 300, 1); N(5140, 220, 1); N(5140, 140, 1); V(5140, 20); N(5290, 130, 5, 58, -60);
      G(5640, 380, 380); T(5860, 380, 80); C(5720, 380);
      // 5. Il mercato delle casse
      G(6020, 600, 1500); P('speaker', 6180, 540, 120); P('n', 6360, 240, 230); V(6475, 185); N(6380, 190, 2); S(6640, 600); T(6500, 600, 80); C(6780, 600);
      P('n', 7090, 440, 150); B(2, 7165, 270, 6990, 430, 7290, 160, 440); G(7520, 300, 200); N(7570, 250, 3); C(7580, 300);
      // 6. Mare aperto
      P('boa', 7850, 330, 140); W(8080, 680, 150, 600); N(8155, 330, 1); N(8155, 250, 1); V(8155, 95); L(8320, 210, 70); P('boa', 8420, 360, 140); P('boa', 8680, 400, 140); N(8450, 290, 2); N(8710, 330, 2);
      G(8950, 600, 2100); C(9030, 600); Z(9130, 600); C(9250, 600); P('boa', 9470, 460, 130); P('boa', 10080, 460, 130);
    });

  const punk = world('punk', { ...arena(7050), run: 430, pb: 2, hot: ['#f7ef3a', '#ff2f7a', '#fff6e0', '#22d8c8'],
    boss: { name: 'Il Censore', hp: 28, v: 1000, g: 2700, vx: 560, sv: 540, n: 4, idle: 1.05, seq: 'HhThhHS', shh: 'CENSURATO' },
    verses: ['Ho strappato il cielo e dietro c\'era un muro', 'gli ho dato una spallata, adesso è meno duro', 'Tre accordi, due toppe e una spilla nel naso', 'non so dove vado ma non ci vado a caso', 'Mamma, papà, vi cerco e faccio casino', 'chi mi vuole zitto si compri un cuscino'],
    hints: [[380, 560, 'X: strappa il muro', 'Slap: strappa il muro'], [740, 860, 'La carta regge un attimo solo: corri!', 'La carta regge un attimo: corri!']],
    talk: {
      intro: [['Ferry', 'AHIA! Ho una spilla nell\'orecchio! Ho una CRESTA!'], ['Ferry', 'E perché è tutto di carta? E perché vanno tutti COSÌ VELOCE?']],
      zia1: [['Zia Vinile', 'OH! TI SENTO MALE! QUI SI PARLA COSÌ!'], ['Zia Vinile', 'A STRAPPO CITY È TUTTO CARTA! I MURI SI STRAPPANO CON LO SLAP! I PAVIMENTI SI STRAPPANO DA SOLI! NON FERMARTI MAI!']],
      zia2: [['Zia Vinile', 'Shh. Quello è il Censore. Cancella con il pennarello tutto quello che fa rumore.'], ['Zia Vinile', 'È VELOCE! SALTELLA DUE VOLTE, POI TI CASCA ADDOSSO! VAI!']],
      boss: [['Il Censore', 'Questa volpe è troppo ████. E la sua cresta è decisamente ████.'], ['Ferry', 'E tu sei un gran ████! ...Ehi, funziona anche con me!']],
      won: [['Il Censore', 'Nooo! Sono... senza... inchiostro!'], ['Ferry', 'La porta ha un adesivo: "Vietato cantare piano". Taccuino, URLIAMO.']],
      end: [['Una voce dal nastro', 'FERRY! PAPÀ HA FATTO IL POGO DA SOLO E SI È SPETTINATO!'], ['Ferry', 'MAMMA, PERCHÉ URLI?'], ['Una voce dal nastro', 'NON LO SO! È BELLISSIMO! CONTINUA A CERCARCI!']] } },
    ({ G, P, N, T, L, V, C, M, S, Z }) => {
      G(-900, 600, 1750); C(60, 600); Z(300, 600); M('paper', 560, 370, 34, 230); N(620, 540, 3); M('paper', 760, 370, 34, 230);
      P('rip', 900, 560, 130); P('rip', 1090, 520, 130); P('rip', 1280, 480, 130); P('rip', 1470, 450, 130); for (let i = 0; i < 4; i++) N(965 + i * 190, 490 - i * 40);
      G(1660, 440, 420); T(1790, 440, 70); M('paper', 1900, 210, 34, 230); C(2010, 440);
      G(2080, 600, 700); P('speaker', 2150, 545, 110); P('n', 2320, 260, 240); V(2440, 205); N(2340, 210, 2); M('paper', 2420, 370, 34, 230); T(2540, 600, 60); M('paper', 2640, 370, 34, 230);
      N(2830, 480, 9, 58, 80); L(3090, 330, 90); G(3320, 600, 380); C(3420, 600);
      P('rip', 3740, 465, 130); P('rip', 3910, 345, 130); P('rip', 4080, 225, 120); N(3805, 405); N(3975, 285); V(4120, 90);
      G(4230, 330, 500); S(4460, 330); T(4620, 330, 50); C(4320, 330);
      P('beat', 4790, 330, 130, { i: 0 }); P('beat', 4980, 320, 130, { i: 1 }); P('beat', 5170, 300, 130, { i: 0 }); P('mov', 5380, 340, 130, { ax: 60 }); N(4855, 270); N(5045, 260); N(5235, 240);
      G(5600, 420, 360); M('paper', 5760, 190, 34, 230); C(5870, 420); P('n', 6060, 300, 160); V(6140, 230);
      G(5960, 600, 2500); S(6330, 600); T(6230, 600, 60); T(6500, 600, 60); M('paper', 6620, 370, 34, 230); C(6720, 600); Z(6810, 600); C(6930, 600); N(6440, 520, 3);
    });

  const jazz = world('jazz', { ...arena(7100), hot: ['#ffb84a', '#4a7cff', '#e8487a', '#fff1cf'],
    boss: { name: 'Il Metronomo', hp: 26, v: 980, vx: 400, sv: 400, n: 3, idle: 1.2, seq: 'HTHhTS', shh: 'Silenzio in sala' },
    verses: ['La notte ha messo il cappello di traverso', 'e io ci cammino sopra, mezzo perso', 'Ho sbagliato una nota, l\'ho sbagliata due volte', 'adesso è uno stile, a mani disinvolte', 'Mamma fischiava così, un po\' in ritardo', 'papà la seguiva con un solo sguardo'],
    hints: [[470, 700, 'Ogni slap cambia accordo, e la strada cambia forma. Anche a mezz\'aria!', 'Ogni slap cambia la strada, anche a mezz\'aria!'], [3600, 3780, 'Salta, suona, atterra. Salta, suona, atterra', 'Salta, suona, atterra']],
    talk: {
      intro: [['Ferry', 'Un cappello. Una giacca seria. Oddio, sembro uno zio.'], ['Ferry', 'La strada va dove vuole. Beh, anch\'io.']],
      zia1: [['Zia Vinile', 'Buonasera, tesoro. A Notte Storta non si sbaglia mai: si improvvisa.'], ['Zia Vinile', 'Ogni volta che suoni, l\'accordo cambia e le strade si spostano. Ce ne sono tre: le tratteggiate aspettano il loro turno.'], ['Zia Vinile', 'Il trucco è suonare mentre sei in aria. Se cadi, di\' che era voluto.']],
      zia2: [['Zia Vinile', 'Il Metronomo. Uno preciso. Una volta ha arrestato un assolo.'], ['Zia Vinile', 'Va sempre a tempo, quindi sai sempre dove sarà. Tu, invece, no.']],
      boss: [['Il Metronomo', 'Tac. Tac. Sei in ritardo di un sedicesimo. Tac.'], ['Ferry', 'Si chiama swing. E tu non ce l\'hai.']],
      won: [['Il Metronomo', 'Tac... ta-tac... oh. Oh! Che cos\'è questa cosa?'], ['Ferry', 'Quella è un\'anticipazione. Prego. Ora scusami, ho una porta e un club intero che aspetta.']],
      end: [['Una voce dal nastro', 'Ferry, tesoro, hai preso la quinta diminuita di tuo nonno.'], ['Ferry', 'È una cosa bella?'], ['Una voce dal nastro', 'È una cosa di famiglia. Siamo più vicini di quanto pensi.']] } },
    ({ G, P, N, T, L, V, C, S, Z }) => {
      G(-900, 600, 1600); C(60, 600); Z(250, 600); P('var', 760, 520, 140, { i: 0 }); P('var', 970, 470, 140, { i: 1 }); P('var', 1180, 430, 140, { i: 2 }); P('var', 1370, 410, 130, { i: 0 }); N(830, 460); N(1040, 410); N(1250, 370); N(1435, 350);
      G(1560, 400, 400); T(1780, 400, 70); C(1640, 400); P('var', 1660, 260, 120, { i: 1 }); P('var', 1820, 130, 130, { i: 2 }); V(1885, 65);
      P('mov', 2080, 400, 130, { ay: 80 }); P('var', 2290, 370, 130, { i: 0 }); N(2130, 290, 2); G(2500, 310, 380); T(2720, 310, 70); C(2590, 310);
      G(2880, 600, 900); P('speaker', 3000, 540, 120); P('n', 3170, 290, 230); V(3290, 235); N(3190, 240, 2); T(3300, 600, 100); S(3480, 600); L(3640, 400, 60); C(3660, 600);
      P('var', 3840, 480, 130, { i: 0 }); P('var', 4000, 350, 130, { i: 1 }); P('var', 4160, 230, 130, { i: 2 }); N(3905, 420); N(4065, 290); N(4225, 170);
      G(4320, 220, 300); V(4470, 80); C(4560, 220); L(4760, 170, 60); P('var', 4860, 330, 130, { i: 1 }); N(4700, 220, 8, 60, 40); G(5200, 420, 420); T(5420, 420, 100); C(5280, 420);
      P('beat', 5680, 400, 130, { i: 0 }); P('beat', 5870, 370, 130, { i: 1 }); P('var', 6050, 340, 130, { i: 2 }); P('var', 6230, 330, 130, { i: 0 }); V(6295, 190); N(5745, 340); N(5935, 310); N(6115, 280);
      G(6420, 600, 2400); C(6500, 600); T(6640, 600, 60); Z(6830, 600); C(6970, 600); P('var', 7240, 450, 130, { i: 0 }); P('var', 7540, 440, 130, { i: 1 }); P('var', 7840, 450, 130, { i: 2 });
    });

  const techno = world('techno', { ...arena(7270), hot: ['#c8ff2e', '#19e0ff', '#ff3fd0', '#e9f6f6'],
    boss: { name: 'Signor Quantize', hp: 28, v: 1060, vx: 450, sv: 450, n: 4, idle: 1.1, seq: 'HHTHTS', shh: 'MUTE' },
    verses: ['Uno due tre quattro, la fabbrica respira', 'uno due tre quattro, la testa mi gira', 'Ho un circuito nel petto che fa bum sul cemento', 'registro il mio passo e lo lascio nel vento', 'Se il mondo è un giro, prima o poi vi raggiungo', 'spengo la luce e il loop si fa lungo'],
    hints: [[300, 480, 'Sali sul pulsante: registra una traccia nel loop', 'Sali sul pulsante: registra una traccia'], [560, 760, 'Ogni traccia accende le sue piattaforme per due battute su quattro', 'Le piattaforme si accendono due battute su quattro']],
    talk: {
      intro: [['Ferry', 'Bip. Perché ho detto bip? Ho una visiera. Ho una visiera BELLISSIMA.'], ['Ferry', 'Qui dentro si ripete tutto. Si ripete tutto. Ecco.']],
      zia1: [['Zia Vinile', 'Bip. Fabbrica 4/4. Il mondo è un loop di quattro battute, e ha quattro tracce vuote.'], ['Zia Vinile', 'Ogni pulsante ne registra una. Da quel momento la traccia suona a ogni giro, e le sue piattaforme si accendono con lei. Guarda, conta, salta.']],
      zia2: [['Zia Vinile', 'Signor Quantize raddrizza tutto quello che trova. Anche le code.'], ['Zia Vinile', 'Quando dice "mute" ti spegne. Tu riaccenditi. Sempre.']],
      boss: [['Signor Quantize', 'ERRORE. CODA NON ALLINEATA ALLA GRIGLIA.'], ['Ferry', 'La mia coda va in sette ottavi, bello.']],
      won: [['Signor Quantize', 'ERR... ORE... MI... PIACE...'], ['Ferry', 'Sta ballando! Storto! Va bene, porta: quattro versi, quattro battute, si va.']],
      end: [['Una voce dal nastro', 'Ferry, siamo in loop da un po\'. Ferry, siamo in loop da un po\'.'], ['Ferry', 'Vi tiro fuori io. Vi tiro fuori io.'], ['Una voce dal nastro', 'Bravo volpino. Papà ha imparato a fare il robot. Purtroppo.']] } },
    ({ G, P, N, T, L, V, C, R, S, Z }) => {
      G(-900, 600, 1650); C(60, 600); Z(210, 600); R(430, 600, 0); R(620, 600, 1); P('loop', 820, 510, 150, { i: 0 }); P('loop', 1020, 430, 150, { i: 1 }); N(870, 450, 2); N(1070, 370, 2);
      G(1220, 390, 420); R(1330, 390, 2); T(1450, 390, 50); R(1570, 390, 3); C(1610, 390);
      P('loop', 1700, 380, 150, { i: 2 }); P('loop', 1900, 340, 150, { i: 3 }); P('loop', 2100, 300, 150, { i: 0 }); P('loop', 2300, 290, 150, { i: 1 }); N(1775, 320); N(1975, 280); N(2175, 240); V(2375, 150);
      G(2500, 300, 360); T(2740, 300, 70); C(2590, 300); P('mov', 2990, 380, 140, { ax: 80 }); N(3000, 310, 3);
      G(3240, 600, 800); P('speaker', 3370, 540, 120); P('n', 3550, 285, 220); V(3660, 230); N(3570, 235, 2); T(3640, 600, 80); S(3800, 600); C(3950, 600);
      P('loop', 4100, 480, 140, { i: 0 }); P('loop', 4280, 350, 140, { i: 1 }); P('loop', 4460, 230, 140, { i: 2 }); P('loop', 4650, 230, 140, { i: 3 }); N(4170, 420); N(4350, 290); N(4530, 170); V(4720, 90);
      G(4840, 270, 400); T(5080, 270, 80); C(4920, 270); L(5520, 260, 100); N(5300, 260, 9, 58, 40); G(5850, 500, 350); C(5930, 500);
      P('beat', 6250, 430, 130, { i: 0 }); P('n', 6440, 385, 140); P('loop', 6630, 350, 140, { i: 0 }); V(6700, 210); N(6315, 370); N(6505, 320);
      G(6830, 600, 2150); C(6920, 600); Z(7010, 600); C(7140, 600); P('loop', 7420, 450, 140, { i: 0 }); P('loop', 7980, 450, 140, { i: 2 });
    });

  const opera = world('opera', { ...arena(7030), hot: ['#ffd27a', '#e0344e', '#fff1cf', '#bfe8ff'],
    boss: { name: 'Il Critico', hp: 26, v: 1100, vx: 400, sv: 420, n: 4, idle: 1.3, glass: 1, seq: 'HTSHHT', shh: 'Inaudibile!' },
    verses: ['Si apre il sipario e inciampo nel velluto', 'ma il pubblico applaude, l\'avrà già saputo', 'O luna di cartone, o nuvola di scena', 'io canto per chi manca, con l\'anima piena', 'Terrò questa nota finché non vi ritrovo', 'e se la voce cade, la rialzo di nuovo'],
    hints: [[300, 560, 'Tieni premuto X: l\'acuto rompe il vetro', 'Tieni premuto Slap: l\'acuto rompe il vetro'], [760, 1010, 'Sul palchetto, tieni l\'acuto: ti solleva', 'Sul palchetto, tieni l\'acuto: ti solleva'], [2960, 3220, 'Tieni l\'acuto per salire', 'Tieni l\'acuto per salire']],
    talk: {
      intro: [['Ferry', 'Una parrucca. Bianca. Con i BOCCOLI.'], ['Ferry', 'Ooooh! ...Ma che voce ho? OOOOOOH! Scusate. Non mi fermo più.']],
      zia1: [['Zia Vinile', 'Bravo! Bravissimo! Zia ha pianto, e non hai ancora iniziato.'], ['Zia Vinile', 'Tieni premuto lo slap e tieni l\'acuto: i vetri si rompono, i palchetti salgono, i nemici si commuovono e indietreggiano.'], ['Zia Vinile', 'Il fiato però finisce. Respira, tesoro.']],
      zia2: [['Zia Vinile', 'Il Critico. Non gli è mai piaciuto niente. Nemmeno il silenzio, ed è lui che l\'ha ordinato.'], ['Zia Vinile', 'Quando si chiude nella teca di vetro, i colpi non servono. Serve l\'acuto.']],
      boss: [['Il Critico', 'Una volpe in parrucca. Zero stelle. E non ho ancora visto niente.'], ['Ferry', 'Allora si metta comodo. Ah, lei È una poltrona.']],
      won: [['Il Critico', 'È stato... è stato... snif... BELLISSIMO!'], ['Ferry', 'L\'ultima porta. Teatro pieno. Taccuino, questa la cantiamo per loro.']],
      end: [['Una voce dal nastro', 'Bis! Bis! Quello in prima fila che piange è papà.'], ['Ferry', 'Vi vedo! Vi vedo dietro il sipario!'], ['Una voce dal nastro', 'Ci manca ancora qualche pezzo di nastro, amore. Trovali tutti, e usciamo.']] } },
    ({ G, P, N, T, L, V, C, M, S, Z }) => {
      G(-900, 600, 1700); C(60, 600); Z(230, 600); M('glass', 580, 340, 30, 260); N(650, 540, 3); P('lift', 830, 600, 160, { ay: 270 });
      G(1010, 330, 420); T(1240, 330, 70); C(1100, 330); V(1340, 190); P('mov', 1530, 340, 140, { ax: 70 }); P('mov', 1810, 350, 140, { ay: 70 }); N(1560, 280, 2); N(1850, 250, 2);
      G(2040, 420, 500); M('glass', 2260, 170, 30, 250); T(2410, 420, 60); C(2140, 420); N(2330, 360, 3);
      G(2540, 600, 500); C(2600, 600); P('speaker', 2690, 540, 120); P('n', 2830, 280, 180); V(2920, 225); T(2920, 600, 60); P('lift', 3055, 600, 160, { ay: 330 });
      G(3230, 270, 380); T(3420, 270, 70); C(3300, 270); N(3680, 230, 9, 56, 40); L(3920, 200, 90); G(4200, 480, 400); M('glass', 4400, 230, 30, 250); C(4290, 480); N(4470, 420, 2);
      P('lift', 4650, 480, 150, { ay: 180 }); P('lift', 4860, 330, 150, { ay: 130 }); G(5060, 200, 310); V(5230, 60); C(5310, 200); N(4700, 240, 2);
      P('beat', 5430, 240, 130, { i: 0 }); P('beat', 5620, 300, 130, { i: 1 }); P('mov', 5830, 360, 130, { ax: 60 }); V(5890, 215); N(5495, 180); N(5685, 240);
      G(6050, 600, 2500); C(6150, 600); M('glass', 6320, 350, 30, 250); T(6480, 600, 70); T(6640, 600, 50); Z(6770, 600); C(6900, 600); N(6380, 540, 3); P('lift', 7200, 600, 140, { ay: 170 }); P('lift', 7700, 600, 140, { ay: 170 });
    });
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
        N(3410, 260, 7, 50, 10); G(3820, 600, 460); C(3900, 600); S(4060, 600); P('mov', 4350, 480, 140, { ay: 100 }); W(4590, 650, 190, 560); V(4685, 95); N(4685, 420); N(4685, 300); N(4685, 200); G(4850, 190, 330); C(4920, 190); T(5070, 190, 60);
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
  return { funk, dub, punk, jazz, techno, opera };
})();
/* Quando tutti e sei i mondi hanno la loro canzone. */
const FINALE = [['Ferry', 'Funk, dub, punk, jazz, techno, opera... il nastro è di nuovo intero!'], ['Mamma', 'Ferry! Fatti vedere. Sei cresciuto. E la parrucca? E la cresta? E le scarpe ancora slacciate!'], ['Papà', 'Volpino... abbiamo sentito tutto. Ogni verso. Eravamo il nastro su cui cantavi.'], ['Ferry', 'Quindi non vi ho cercato. Vi ho... registrato?'], ['Mamma', 'Andiamo a casa. La cucina deve ricominciare a cantare.'], ['Ferry', 'Un attimo. Mi allaccio le scarpe. No. Andiamo e basta.']];
