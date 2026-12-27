'use strict';
/* Mondo Funk, ultimo livello: dal vicolo piovoso alla piazza del Gran Tappo, con la canzone finale.
   Formato dei campi: vedi TEAM.md. Unità = pixel virtuali, y verso il basso, schermo alto 720. */
Levels.add({
  id: 'funk-finale',
  world: 'funk',
  order: 100,
  name: 'La piazza del Gran Tappo',

  // suono e aspetto
  bpm: 108,
  track: 'funk',
  trackOff: 'sad',
  style: 'funk',
  styleOff: 'street',

  // geografia
  start: { x: 60, y: 600 },
  bounds: { a: -260, b: 10620 },
  showcase: { x: 1735, y: 600 },

  build({ ground, plat, notes, tappo, labbra, spikes, decor }) {
    // 1. Il vicolo: prima della musica
    ground(-900, 600, 3000); ground(560, 545, 90, 55); ground(980, 520, 150, 80); ground(1130, 470, 130, 130);
    // 2. Groovopoli: salto, slap, planata
    ground(2100, 540, 400); ground(2740, 600, 700);
    notes(1700, 540, 5); notes(2510, 470, 5, 48, 110); tappo(2300, 540, 130);
    plat('speaker', 2900, 540, 120); plat('n', 3080, 330, 240); notes(3100, 285, 4, 50); tappo(3240, 600, 140);
    notes(3480, 420, 8, 52, 70); labbra(3680, 250, 90);
    ground(3900, 600, 700);
    // 3. Acceso e spento: il walkman come chiave
    plat('s', 4440, 495, 120); ground(4600, 400, 300); notes(4680, 350, 3);
    plat('f', 4985, 400, 130); plat('s', 5195, 400, 130); plat('f', 5405, 365, 130); plat('s', 5615, 400, 130);
    notes(5050, 345); notes(5260, 345); notes(5680, 345);
    ground(5820, 440, 500); tappo(6120, 440, 90); plat('s', 6010, 325, 120); plat('s', 6150, 205, 130);
    // 4. Piattaforme a tempo
    plat('mov', 6400, 440, 140, { ax: 110 }); notes(6440, 370, 4, 50, 30);
    plat('beat', 6760, 430, 130, { i: 0 }); plat('beat', 6950, 385, 130, { i: 1 });
    plat('beat', 7140, 345, 130, { i: 0 }); plat('beat', 7330, 315, 130, { i: 1 });
    notes(6825, 375); notes(7015, 330); notes(7205, 290); notes(7395, 260); labbra(7110, 170, 80);
    plat('mov', 7500, 400, 130, { ay: 90 });
    ground(7690, 380, 440); tappo(7830, 380, 90); plat('speaker', 7940, 320, 120); plat('n', 8070, 120, 150);
    notes(8000, 240, 1); notes(8000, 180, 1);
    // 5. Discesa
    notes(8250, 170, 8, 42, -80); labbra(8330, 420, 70);
    ground(8500, 600, 2800); tappo(8800, 600, 110); tappo(9050, 600, 110); spikes(8900, 600, 78);
    notes(8860, 480, 4, 46, 40);
    decor([
      [330, 3], [820, 0], [1330, 1], [1500, 2], [1660, 0], [1990, 2], [2150, 1], [2440, 0], [2800, 1], [3380, 2],
      [3960, 0], [4250, 1], [4860, 0], [5860, 2], [6260, 0], [7720, 1], [8090, 0], [8560, 2], [8720, 0], [9180, 1],
      [9500, 2], [9640, 0], [10560, 0], [10680, 2],
    ]);
  },

  pages: [
    { x: 3280, y: 275, v: 1 }, { x: 5470, y: 210, v: 2 },
    { x: 6215, y: 145, v: 3 }, { x: 8150, y: 65, v: 4 },
  ],
  cps: [
    { x: 1640, y: 600, hidden: true }, { x: 4020, y: 600 }, { x: 5900, y: 440 },
    { x: 8600, y: 600 }, { x: 9330, y: 600 },
  ],
  zia: [
    { x: 1890, y: 600, id: 'zia1' }, { x: 4290, y: 600, id: 'zia2' }, { x: 9250, y: 600, id: 'zia3' },
  ],
  props: [{ k: 'casa', x: 120, y: 600 }, { k: 'manifesto', x: 330, y: 600 }],

  // taccuino e walkman si trovano qui; il cancello ferma chi non ha ancora il walkman
  book: { x: 700, y: 545, v: 0 },
  walk: { x: 1195, y: 405 },
  gate: {
    x: 1420, near: 1380,
    book: 'Meglio non partire senza il taccuino',
    walk: 'Qualcosa brilla su quelle casse',
  },

  // boss e finale
  arena: { a: 9470, b: 10450, y: 600 },
  boss: { kind: 'tappo', name: 'Il Gran Tappo', hp: 20, trigger: 9720, x: 10280, verse: 5, back: 9800 },
  door: { x: 9960, y: 600 },
  finale: 'song',

  hints: [
    { a: -300, b: 330, keys: 'Frecce per muoverti', touch: 'Usa le frecce qui sotto' },
    { a: 330, b: 640, keys: 'Spazio per saltare', touch: 'Salta sulla cassa' },
    {
      a: 1980, b: 2200,
      keys: 'X per lo slap di basso: colpisci quando il cerchio pulsa', touch: 'Slap quando il cerchio pulsa',
    },
    {
      a: 2380, b: 2520,
      keys: 'Tieni premuto Spazio in aria per planare', touch: 'Tieni premuto Salta per planare',
    },
    {
      a: 2740, b: 2900,
      keys: 'Rimbalza sulla cassa a tempo per salire di più', touch: 'Rimbalza a tempo per salire di più',
    },
    { a: 3300, b: 3460, keys: 'Tieni premuto Spazio per planare', touch: 'Tieni premuto Salta per planare' },
    {
      a: 4300, b: 4600, below: 420, off: 'Ora la cassa è vera. Sali!',
      keys: 'C per spegnere il walkman', touch: 'Walkman per spegnere la musica',
    },
    {
      a: 6200, b: 6360,
      keys: 'Le piattaforme con gli occhi cambiano ogni due battiti',
      touch: 'Le piattaforme con gli occhi vanno a tempo',
    },
  ],
  remindWalkman: 4300,

  talk: {
    intro: [
      ['Ferry', 'Mamma? Papà? ...Niente. Tre giorni che la cucina non canta più.'],
      ['Ferry', 'Da quando sono spariti, in città non si sente una nota. Vado a cercarli. Appena mi allaccio le '
        + 'scarpe. No, vado e basta.'],
    ],
    book: [
      ['Ferry', 'Il mio taccuino! Dentro c\'è un verso solo: "Ho le scarpe slacciate e la coda nel vento".'],
      ['Ferry', 'Papà diceva che una canzone finita apre qualsiasi porta. Io non ne ho mai finita una.'],
    ],
    walk: [
      ['Ferry', 'Il walkman della mamma! C\'è ancora dentro un nastro. Sull\'etichetta c\'è scritto: "Lato A, '
        + 'Funk".'],
      ['Ferry', 'Magari... premo play?'],
    ],
    after: [
      ['Ferry', 'EHI! La strada! I miei pantaloni! I MIEI CAPELLI!'],
    ],
    zia1: [
      ['Zia Vinile', 'Benvenuto a Groovopoli, ricciolone. Qui il mondo gira perché gira la musica.'],
      ['Zia Vinile', 'Quei tappi arancioni lavorano per il Silenzio. Dagli uno slap di basso: a tempo col battito fa '
        + 'il doppio, e ti si gonfia il groove. E l\'afro.'],
      ['Zia Vinile', 'Se il vuoto è largo, tieni premuto il salto: la coda fa da ombrello.'],
    ],
    zia2: [
      ['Zia Vinile', 'Muro alto, eh? Certe cose esistono solo nella musica. Altre, solo quando la spegni.'],
      ['Zia Vinile', 'Le sagome tratteggiate sono dell\'altro mondo. Usa il walkman, anche a mezz\'aria.'],
    ],
    zia3: [
      ['Zia Vinile', 'Due volpi? Le ho viste, sì. Cantavano. Il Gran Tappo le ha fatte portare via, dentro un nastro.'],
      ['Zia Vinile', 'È là davanti. Quando fa "shhh" ti spegne la musica e diventa di gomma: riaccendila subito.'],
    ],
    boss: [
      ['Il Gran Tappo', 'Chi osa fare rumore nella mia piazza? Una volpe. Con dei pantaloni ridicoli.'],
      ['Ferry', 'Sono a zampa! E rivoglio i miei genitori!'],
    ],
    won: [
      ['Il Gran Tappo', 'Noooo! Mi hai... stappaaatooo!'],
      ['Ferry', 'Ha perso una pagina! E dietro c\'è una porta a forma di giradischi. Serve una canzone finita.'],
      ['Ferry', 'Va bene, taccuino. Tocca a noi.'],
    ],
    end: [
      ['Una voce dal nastro', '...Ferry? Sei tu? Che bella rima, amore.'],
      ['Ferry', 'MAMMA!'],
      ['Una voce dal nastro', 'Siamo dentro la cassetta, ma il nastro si è spezzato in tanti generi. Segui la musica, volpino. '
        + 'Papà ti saluta. Sta stonando.'],
      ['Ferry', 'Vi trovo. Una canzone alla volta.'],
    ],
  },
});
