'use strict';
/* Lo stato della partita, condiviso da regole, comandi, schermate e disegno. Chi lo cambia: rules.js e boss.js. */
const Game = {
  /** title, map, ask, load, play, talk, pause, book, song, win */
  state: 'title',
  /** Progressi del livello corrente (vista di save.js). */
  S: null,
  T: 0, mt: 0, // orologio del disegno; orologio delle piattaforme mobili (corre solo con la musica)
  F: false, // musica accesa
  wipe: null, // l'onda che scambia i due mondi
  freeze: 0, // regole ferme per qualche secondo (prima accensione del walkman)
  winT: 0,
  groove: 0, combo: 0, comboT: 0,
  hint: '',
  cam: { x: 0, y: 0 }, zoom: 1, shake: 0,
  view: { W: 1280, H: 720, sc: 1, dpr: 1 }, // misure dello schermo in pixel virtuali
  touch: matchMedia('(pointer:coarse)').matches,
  calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  foes: [], waves: [], shocks: [], minis: [], parts: [], pops: [],
  boss: null, song: null,
  timers: [],
  p: {
    x: 60, y: 600, vx: 0, vy: 0, dir: 1, w: 34, h: 76, hp: 4, ground: true, on: null, coy: 0, buf: 0, inv: 0,
    slap: 0, cd: 0, ph: 0, hurt: 0, sx: 1, sy: 1, safe: { x: 60, y: 600 }, glide: false, jumped: false,
  },

  /** Esegue fn dopo `sec` secondi di gioco vero: fermo in pausa e nei dialoghi. Se la scena finisce prima, onCancel. */
  later(sec, fn, onCancel) { this.timers.push({ t: sec, fn, onCancel }); },
  runTimers(dt) {
    for (const q of this.timers) q.t -= dt;
    const due = this.timers.filter(q => q.t <= 0);
    if (!due.length) return;
    this.timers = this.timers.filter(q => q.t > 0);
    due.forEach(q => q.fn());
  },
  cancelTimers() {
    const L = this.timers;
    this.timers = [];
    L.forEach(q => q.onCancel && q.onCancel());
  },
};

/* ---- tempo musicale ---- */
const beat = () => Snd.beat();
const pulse = () => Game.calm ? .3 : Math.max(0, 1 - (beat() % 1) * 2.4);
const onBeat = () => { const b = beat() % 1; return b < .24 || b > .78; };

/* ---- effetti ---- */
const HOT = ['#ffc21f', '#e5197d', '#0fb5a6', '#ff7a1a'];
const pop = (s, x, y, c = '#fff1cf') => Game.pops.push({ s, x, y, c, t: 1.1 });
function burst(x, y, n, colors, v = 320) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU;
    Game.parts.push({
      x, y, vx: cos(a) * v * Math.random(), vy: sin(a) * v * Math.random() - 120,
      t: .5 + Math.random() * .4, r: 5 + Math.random() * 7, c: colors[i % colors.length], st: i % 3 === 0,
    });
  }
}
function dust(n) {
  const { p, parts, F } = Game;
  for (let i = 0; i < n; i++) {
    parts.push({
      x: p.x + (Math.random() - .5) * 30, y: p.y, vx: (Math.random() - .5) * 200, vy: -Math.random() * 90,
      t: .35, r: 6 + Math.random() * 5, c: F ? '#fff1cf' : '#b9bcc6',
    });
  }
}
