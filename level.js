'use strict';
/* Mondo 1: Groovopoli. Unità = pixel virtuali, schermo alto 720. Salto: circa 160 in alto, 280 in lungo. */
let VERSES = [
  'Ho le scarpe slacciate e la coda nel vento', 'cado a ritmo di basso, ma cado contento',
  'Mamma, papà, vi cerco in ogni canzone', 'con la fame, la luna e un walkman arancione',
  'Questa strada è una molla e rimbalza nel cuore', 'se mi perdo mi trovo seguendo il rumore'];

let LEVEL = (() => {
  const solid = [], plat = [], notes = [], foes = [], decorL = [], spk = [];
  const G = (x, y, w, h = 1500) => solid.push({ x, y, w, h });
  const P = (k, x, y, w, o = {}) => plat.push({ k, x, y, w, x0: x, y0: y, ...o });
  const N = (x, y, n = 1, dx = 46, arc = 0) => { for (let i = 0; i < n; i++) notes.push({ x: x + i * dx, y: y - sin(n > 1 ? i / (n - 1) * Math.PI : 0) * arc }); };
  const T = (x, y, r) => foes.push({ k: 'tappo', x, y, x0: x, r }), L = (x, y, r) => foes.push({ k: 'labbra', x, y, x0: x, y0: y, r });

  // 1. Il vicolo: prima della musica
  G(-900, 600, 3000); G(560, 545, 90, 55); G(980, 520, 150, 80); G(1130, 470, 130, 130);
  // 2. Groovopoli: salto, slap, planata
  G(2100, 540, 400); G(2740, 600, 700);
  N(1700, 540, 5); N(2510, 470, 5, 48, 110); T(2300, 540, 130);
  P('speaker', 2900, 540, 120); P('n', 3080, 330, 240); N(3100, 285, 4, 50); T(3240, 600, 140);
  N(3480, 420, 8, 52, 70); L(3680, 250, 90);
  G(3900, 600, 700);
  // 3. Acceso e spento: il walkman come chiave
  P('s', 4440, 495, 120); G(4600, 400, 300); N(4680, 350, 3);
  P('f', 4985, 400, 130); P('s', 5195, 400, 130); P('f', 5405, 365, 130); P('s', 5615, 400, 130); N(5050, 345); N(5260, 345); N(5680, 345);
  G(5820, 440, 500); T(6120, 440, 90); P('s', 6010, 325, 120); P('s', 6150, 205, 130);
  // 4. Piattaforme a tempo
  P('mov', 6400, 440, 140, { ax: 110 }); N(6440, 370, 4, 50, 30);
  P('beat', 6760, 430, 130, { i: 0 }); P('beat', 6950, 385, 130, { i: 1 }); P('beat', 7140, 345, 130, { i: 0 }); P('beat', 7330, 315, 130, { i: 1 });
  N(6825, 375); N(7015, 330); N(7205, 290); N(7395, 260); L(7110, 170, 80);
  P('mov', 7500, 400, 130, { ay: 90 });
  G(7690, 380, 440); T(7830, 380, 90); P('speaker', 7940, 320, 120); P('n', 8070, 120, 150); N(8000, 240, 1); N(8000, 180, 1);
  // 5. Discesa
  N(8250, 170, 8, 42, -80); L(8330, 420, 70);
  G(8500, 600, 2800); T(8800, 600, 110); T(9050, 600, 110); spk.push({ x: 8900, y: 600, w: 78 }); N(8860, 480, 4, 46, 40);
  // 6. Arena

  [[330, 3], [820, 0], [1330, 1], [1500, 2], [1660, 0], [1990, 2], [2150, 1], [2440, 0], [2800, 1], [3380, 2], [3960, 0], [4250, 1], [4860, 0], [5860, 2], [6260, 0], [7720, 1], [8090, 0], [8560, 2], [8720, 0], [9180, 1], [9500, 2], [9640, 0], [10560, 0], [10680, 2]]
    .forEach(([x, k], i) => { let y = 600; for (const b of solid) if (x >= b.x && x <= b.x + b.w && b.y < y) y = b.y; decorL.push({ x, y, k, i }); });

  return {
    solid, plat, notes, foes, spk, decor: decorL,
    pages: [{ x: 3280, y: 275, v: 1 }, { x: 5470, y: 210, v: 2 }, { x: 6215, y: 145, v: 3 }, { x: 8150, y: 65, v: 4 }],
    cps: [{ x: 1640, y: 600 }, { x: 4020, y: 600 }, { x: 5900, y: 440 }, { x: 8600, y: 600 }, { x: 9330, y: 600 }],
    book: { x: 700, y: 545 }, walk: { x: 1195, y: 405 }, zia: [{ x: 1890, y: 600, id: 'zia1' }, { x: 4290, y: 600, id: 'zia2' }, { x: 9250, y: 600, id: 'zia3' }],
    arena: { a: 9470, b: 10450, y: 600 }, id: 'funk', door: { x: 9960, y: 600 }, x0: -1300, x1: 12600, titleX: 1735, run: 390, g: 2300, jump: 870, glide: 125, pb: 1, hot: ['#ffc21f', '#e5197d', '#0fb5a6', '#ff7a1a'],
    boss: { name: 'Il Gran Tappo', hp: 20, v: 1060, vx: 430, sv: 430, n: 3, idle: 1.35, seq: 'HTHHS' },
  };
})();

const TALK = {
  intro: [['Ferry', 'Mamma? Papà? ...Niente. Tre giorni che la cucina non canta più.'], ['Ferry', 'Da quando sono spariti, in città non si sente una nota. Vado a cercarli. Appena mi allaccio le scarpe. No, vado e basta.']],
  book: [['Ferry', 'Il mio taccuino! Dentro c\'è un verso solo: "Ho le scarpe slacciate e la coda nel vento".'], ['Ferry', 'Papà diceva che una canzone finita apre qualsiasi porta. Io non ne ho mai finita una.']],
  walk: [['Ferry', 'Il walkman della mamma! C\'è ancora dentro un nastro. Sull\'etichetta c\'è scritto: "Lato A, Funk".'], ['Ferry', 'Magari... premo play?']],
  after: [['Ferry', 'EHI! La strada! I miei pantaloni! I MIEI CAPELLI!']],
  zia1: [['Zia Vinile', 'Benvenuto a Groovopoli, ricciolone. Qui il mondo gira perché gira la musica.'], ['Zia Vinile', 'Quei tappi arancioni lavorano per il Silenzio. Dagli uno slap di basso: a tempo col battito fa il doppio, e ti si gonfia il groove. E l\'afro.'], ['Zia Vinile', 'Se il vuoto è largo, tieni premuto il salto: la coda fa da ombrello.']],
  zia2: [['Zia Vinile', 'Muro alto, eh? Certe cose esistono solo nella musica. Altre, solo quando la spegni.'], ['Zia Vinile', 'Le sagome tratteggiate sono dell\'altro mondo. Usa il walkman, anche a mezz\'aria.']],
  zia3: [['Zia Vinile', 'Due volpi? Le ho viste, sì. Cantavano. Il Gran Tappo le ha fatte portare via, dentro un nastro.'], ['Zia Vinile', 'È là davanti. Quando fa "shhh" ti spegne la musica e diventa di gomma: riaccendila subito.']],
  boss: [['Il Gran Tappo', 'Chi osa fare rumore nella mia piazza? Una volpe. Con dei pantaloni ridicoli.'], ['Ferry', 'Sono a zampa! E rivoglio i miei genitori!']],
  won: [['Il Gran Tappo', 'Noooo! Mi hai... stappaaatooo!'], ['Ferry', 'Ha perso una pagina! E dietro c\'è una porta a forma di giradischi. Serve una canzone finita.'], ['Ferry', 'Va bene, taccuino. Tocca a noi.']],
  end: [['Una voce dal nastro', '...Ferry? Sei tu? Che bella rima, amore.'], ['Ferry', 'MAMMA!'], ['Una voce dal nastro', 'Siamo dentro la cassetta, ma il nastro si è spezzato in tanti generi. Segui la musica, volpino. Papà ti saluta. Sta stonando.'], ['Ferry', 'Vi trovo. Una canzone alla volta.']],
};

const WORLDS = [
  ['funk', 'Funk', 'Groovopoli', 'Tutto rimbalza a tempo. Il walkman accende e spegne la città, il groove gonfia l\'afro.', '#ff7a1a', '#2b0b3f'],
  ['dub', 'Dub', 'Baia Bassa', 'Gravità lenta e echi: ogni salto di Ferry lascia una copia che lo ripete dopo due battiti e resta lì a fare da gradino.', '#0f7a55', '#fff1cf'],
  ['punk', 'Punk', 'Strappo City', 'Un mondo di carta a 180 battiti. Si strappano muri, pavimenti e, per sbaglio, i pantaloni.', '#f7ef3a', '#16060c'],
  ['jazz', 'Jazz', 'Notte Storta', 'Le strade improvvisano: il livello cambia forma ogni volta che Ferry azzarda una nota.', '#2c49a8', '#fff1cf'],
  ['techno', 'Techno', 'Fabbrica 4/4', 'Il mondo è un loop di quattro battute. Quello che registri nel primo giro ti aiuta nel secondo.', '#0a5f6c', '#e9f6f6'],
  ['opera', 'Opera', 'Gran Loggione', 'Teatri infiniti e velluto. Si tiene l\'acuto per rompere i vetri e commuovere i nemici.', '#8c1428', '#fff1cf'],
];
