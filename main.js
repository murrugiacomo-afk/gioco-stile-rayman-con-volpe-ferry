'use strict';
/* Avvio, ciclo principale, telecamera, caricamento dei livelli. Si carica per ultimo. */
const Main = (() => {
  const G = Game, p = G.p, view = G.view, $ = UI.$, cv = $('cv'), ov = $('ov');
  const STEP = 1 / 120;
  /** I generi che attraversa la canzone finale, un verso ciascuno (come nella partitura "funk"). */
  const SONG_LOOK = ['funk', 'dub', 'punk', 'jazz', 'funk'];
  let last = 0, accu = 0, redraw = false, saveT = 0, turn = 0;

  /* ---------- schermo e telecamera ---------- */
  function size() {
    const w = innerWidth, h = innerHeight, d = devicePixelRatio || 1;
    view.dpr = Math.min(d, 2);
    ov.width = w * view.dpr; ov.height = h * view.dpr;
    Gfx.resize(w, h, Math.min(d, 1.75));
    view.sc = Math.min(h / 720, w / 760);
    view.W = w / view.sc; view.H = h / view.sc;
    redraw = true; // cambiare misura svuota i canvas: in pausa va ridisegnato apposta
  }
  function camY() {
    const { H } = view, lowest = LEVEL.floor + H * (H > 900 ? .34 : .2) - H;
    return Math.min(lowest, p.y - H * .66);
  }
  function moveCamera(dt) {
    const { W } = view, { cam } = G, a = LEVEL.arena, fight = G.boss && !G.boss.dead;
    let x = p.x - W * .42 + p.dir * W * .07;
    if (a && (G.boss || G.S.won)) {
      // l'arena resta inquadrata, ma dopo la vittoria Ferry può uscirne
      x = clamp(p.x - W / 2, a.a - 40, Math.max(a.a - 40, a.b + 40 - W));
      if (!fight) x = clamp(x, p.x - W * .7, p.x - W * .3);
    }
    if (G.song) x = p.x - W / 2;
    x = Math.max(LEVEL.bounds.a - 40, x);
    cam.x += (x - cam.x) * (1 - Math.exp(-dt * 5));
    cam.y += (camY() - cam.y) * (1 - Math.exp(-dt * 6));
    const zoom = G.state === 'talk' || G.freeze > 0 ? 1.32 : G.song || view.W > 900 ? 1.12 : 1;
    G.zoom += (zoom - G.zoom) * (1 - Math.exp(-dt * 4));
  }

  /* ---------- disegno ---------- */
  function wipeNow() {
    const w = G.wipe;
    if (!w) return null;
    const k = Math.min(1, w.t / (w.slow ? 2.1 : .55));
    return { x: w.x, y: w.y, to: w.to, blk: w.blk, k: w.slow ? k ** 2.4 + .06 * k : k * k * (3 - 2 * k) };
  }
  function scene(dt) {
    const { S, F, cam, song, T } = G, z = G.zoom, b = beat(), sh = G.calm ? 0 : G.shake * .7;
    const idle = p.ground && Math.abs(p.vx) < 20;
    Gfx.render({
      T, F, S, p, song, wipe: wipeNow(),
      style: song && song.i >= 0 ? STYLES[SONG_LOOK[Math.min(4, song.i)]] : null,
      x: cam.x + (p.x - cam.x) * (1 - 1 / z) + (Math.random() - .5) * sh,
      y: cam.y + (p.y - 60 - cam.y) * (1 - 1 / z) + (Math.random() - .5) * sh,
      W: view.W / z, H: view.H / z, pul: pulse(), beat: b,
      waves: G.waves, foes: G.foes, minis: G.minis, shocks: G.shocks, parts: G.parts, boss: G.boss,
      ferry: !(p.inv > 0 && p.hurt <= 0 && sin(T * 34) > .3),
      fo: {
        t: T, dt, beat: b, ph: p.ph, run: p.ground ? clamp(Math.abs(p.vx) / 300, 0, 1) : 0, ground: p.ground,
        vy: p.vy, dir: p.dir, glide: p.glide, slap: p.slap, hurt: p.hurt > 0, afro: G.groove / 25, walk: S.walk,
        dance: song || (idle && F && S.walk && G.state !== 'talk'), sing: !!song, sx: p.sx, sy: p.sy,
      },
    });
    Hud.pops();
  }
  /** Il titolo: Ferry nel punto-vetrina del livello caricato, tra i due mondi. */
  function titleDraw(dt) {
    const { T, calm } = G, c = calm ? .5 : (T % 14) / 14, on = T > .5 && (calm || c < .74);
    const narrow = innerWidth < innerHeight, h = narrow ? 520 : 330, w = h * innerWidth / innerHeight;
    const k = calm ? 1 : on ? clamp(c * 14 / 1.7, 0, 1) : clamp((c - .74) * 14 / 1.3, 0, 1), bt = T * 1.8;
    const { x, y } = LEVEL.showcase;
    Gfx.render({
      T, pose: 1, F: on, wipe: k < 1 ? { x, y: y - 55, to: on, k: k * k } : null,
      x: x - w * (narrow ? .55 : .69) + sin(T * .2) * 8, y: y - h * (narrow ? .6 : .74), W: w, H: h,
      p: { x, y, dir: -1 }, S: Gfx.emptied(), pul: Math.max(0, 1 - bt % 1 * 2.4), beat: bt,
      waves: [], foes: [], minis: [], shocks: [], parts: [],
      fo: {
        t: T, dt, ph: 0, run: 0, ground: true, vy: 0, dir: -1, snap: true, afro: 2, walk: on, dance: on, sing: false,
        beat: bt, face: .42,
      },
    });
  }
  /** La mappa: un ritratto per fotogramma, a turno tra quelli visibili. */
  function mapDraw() {
    const L = [...$('worlds').querySelectorAll('canvas')];
    for (let n = 0; n < L.length; n++) {
      const c = L[turn++ % L.length], r = c.getBoundingClientRect();
      if (r.right < 0 || r.left > innerWidth || !r.width) continue;
      const d = Math.min(view.dpr, 1.5), w = r.width * d | 0, h = r.height * d | 0;
      if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      Gfx.portrait(c.dataset.s, c, G.calm ? 1 : G.T);
      break;
    }
  }

  /* ---------- ciclo ---------- */
  function simulate(dt) {
    if (G.freeze > 0) {
      G.freeze -= dt;
      if (G.freeze <= 0) UI.say('after');
      return;
    }
    accu += dt;
    while (accu > STEP && G.state === 'play') { Rules.step(STEP); accu -= STEP; }
    if (G.state !== 'play') accu = 0;
    saveT += dt;
    if (saveT > 1) { saveT = 0; Save.flush(); }
  }
  function moveEffects(dt) {
    for (const q of G.parts) { q.t -= dt; q.vy += 700 * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
    G.parts = G.parts.filter(q => q.t > 0);
    for (const q of G.pops) q.t -= dt;
    G.pops = G.pops.filter(q => q.t > 0);
  }
  function paint(dt) {
    G.hint = Hud.pickHint();
    scene(dt);
    if (G.song) Hud.song();
    else if (G.state !== 'book') Hud.draw();
  }
  function frame(now) {
    if (!window.NOLOOP) requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || 0);
    last = now;
    if (G.state === 'load') return;
    if (G.state === 'pause') {
      if (redraw) { redraw = false; Hud.clear(); paint(0); }
      return;
    }
    redraw = false;
    G.T += dt;
    Snd.adv(dt);
    G.shake *= Math.exp(-dt * 8);
    if (G.wipe && (G.wipe.t += dt) > (G.wipe.slow ? 2.1 : .55)) G.wipe = null;
    if (G.state === 'map') { mapDraw(); return; }
    if (!window.NOLOOP) Gfx.pace(dt);
    Hud.clear();
    if (G.state === 'title' || G.state === 'ask') { titleDraw(dt); return; }
    if (G.state === 'play') simulate(dt);
    if (G.state === 'win' && (G.winT -= dt) <= 0) Rules.complete();
    if (G.state === 'talk') UI.typeOn(dt);
    // un dialogo o un traguardo può aver già cambiato schermata
    if (G.state === 'load' || G.state === 'map') return;
    moveEffects(dt);
    moveCamera(dt);
    paint(dt);
  }

  /* ---------- livelli e avvio ---------- */
  const breathe = () => new Promise(r => setTimeout(r, 0));
  /** Smonta il livello di prima e prepara scena e suoni di quello nuovo. */
  async function load(id, report) {
    const say = v => { report(v); return breathe(); };
    LEVEL = Levels.create(id);
    Snd.tempo(LEVEL.bpm);
    accu = 0;
    await Gfx.load(v => say(v * .8));
    const K = DSP.keys(LEVEL.track, LEVEL.trackOff);
    for (let i = 0; i < K.length; i++) {
      DSP.get(K[i]);
      if (i % 8 === 0) await say(.8 + .2 * i / K.length);
    }
    last = performance.now();
  }

  async function boot() {
    const bar = $('bar'), locked = ['bPlay', 'bCont', 'bMap'].map($);
    $('load').hidden = false;
    locked.forEach(b => { b.disabled = true; });
    if (window.NOGFX) { // prove senza grafica
      Object.assign(Gfx, { load: async () => { }, render() { }, pace() { }, portrait() { }, emptied: () => ({}) });
    }
    const at = (a, b) => v => { bar.style.width = (a + (b - a) * v) * 100 + '%'; return breathe(); };
    try {
      if (!window.NOGFX) await Gfx.init(cv, at(0, .3));
      size();
      const first = Levels.get(Save.current) || Levels.first();
      await load(first.id, at(.3, 1));
    } catch (e) {
      console.error(e);
      $('loadT').textContent = 'Serve un browser con la grafica 3D (WebGL 2) attiva.';
      return;
    }
    $('load').hidden = true;
    locked.forEach(b => { b.disabled = false; });
    last = performance.now();
    requestAnimationFrame(frame);
  }

  addEventListener('resize', size);
  size();
  UI.title();
  boot();

  /** Appiglio per i test: vedi TEAM.md. */
  window.ferry = {
    p, key: Input.key, press: Input.press, release: Input.release, game: G,
    tick(ms) { frame(last + ms); },
    sim(n) { for (let i = 0; i < n && G.state === 'play'; i++) Rules.step(STEP); },
    warp(x, y) { p.x = x; p.y = y; p.vx = p.vy = 0; G.cam.x = x - view.W * .4; },
    /** start(false): partita nuova, senza conferma. start(true): come "Continua". start('id'): quel livello. */
    start(how) {
      if (how === false) Save.reset();
      const id = typeof how === 'string' ? how : how ? (Save.toResume() || LEVEL).id : Levels.first().id;
      return Rules.play(id);
    },
    get S() { return G.S; }, get state() { return G.state; }, get F() { return G.F; },
    get boss() { return G.boss; }, get foes() { return G.foes; }, get shocks() { return G.shocks; },
  };

  return { load, camY };
})();
