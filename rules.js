'use strict';
/* Le regole: entrare e uscire da un livello, muovere Ferry, oggetti, nemici, danni, traguardo. */
const Rules = (() => {
  const G = Game, p = G.p, key = Input.key;
  /* Numeri del movimento, in pixel virtuali e secondi. Cambiarli cambia tutti i livelli: vedi TEAM.md. */
  const RUN = 390, JUMP = 870, GRAVITY = 2300, GLIDE = 125, FALL = 1100, BOUNCE = 1130, BOUNCE_BEAT = 1300;

  /* ---------- entrare e uscire ---------- */

  /** Avvia un livello: riprende dal salvataggio, o riparte da capo se era già finito. */
  function play(id) {
    Snd.init(); // subito, finché siamo dentro il clic del giocatore
    if (LEVEL && LEVEL.id === id) { begin(); return Promise.resolve(); }
    leave();
    UI.loading(Levels.get(id).name);
    return Main.load(id, UI.progress).then(begin).catch(e => { console.error(e); UI.title(); });
  }

  function begin() {
    G.cancelTimers();
    const old = Save.levelOf(LEVEL.id);
    if (old && old.done && old.cp < 0) Save.replay(LEVEL.id);
    const S = G.S = Save.view(LEVEL);
    Save.current = LEVEL.id;
    grant(S);
    spawn();
    place();
    G.F = !!S.walk; G.freeze = 0; G.wipe = null;
    G.groove = S.walk ? 30 : 0;
    Snd.S.mode = S.walk ? LEVEL.track : LEVEL.trackOff;
    Snd.S.level = G.groove / 25 | 0;
    Snd.mix();
    Snd.muffle(false);
    UI.resume();
    if (S.won) {
      p.x = p.safe.x = LEVEL.boss.back;
      G.cam.x = p.x - G.view.W / 2;
      if (LEVEL.finale === 'song') Book.open(true);
      else if (!LEVEL.goal) complete();
    } else if (S.cp < 0) talkOnce('intro');
    Save.store();
  }

  /** I livelli dopo il primo danno per scontati taccuino e walkman. */
  function grant(S) {
    if (LEVEL.given.includes('book') && !S.book) { S.book = 1; addVerse(Levels.world(LEVEL.world).bookVerse); }
    if (LEVEL.given.includes('walk')) S.walk = 1;
  }

  function spawn() {
    G.cancelTimers();
    G.foes = LEVEL.foes.map(f => ({ ...f, dir: -1, t: rnd(f.x) * 9, dead: 0 }));
    G.waves = []; G.shocks = []; G.minis = []; G.parts = []; G.pops = [];
    G.boss = null; G.song = null;
    Snd.S.boss = false; Snd.S.song = null;
  }

  function place() {
    const c = LEVEL.cps[G.S.cp] || LEVEL.start;
    Object.assign(p, {
      x: c.x, y: c.y, vx: 0, vy: 0, hp: 4, inv: 1, on: null, hurt: 0, dir: 1, safe: { x: c.x, y: c.y },
    });
    G.cam.x = p.x - G.view.W * .4;
    G.cam.y = Main.camY();
  }

  /** Lascia il gioco per il titolo o la mappa: niente deve più succedere alle spalle del giocatore. */
  function leave() {
    G.cancelTimers();
    Save.flush();
    Input.clear();
    UI.closeTalk();
    G.freeze = 0; G.F = false; G.wipe = null; G.boss = null; G.song = null; G.hint = '';
    Snd.pause(false);
    Object.assign(Snd.S, { boss: false, song: null, mode: 'none' });
  }

  /** Livello finito: segna, saluta e passa al prossimo, o alla mappa se era l'ultimo del mondo. */
  function complete() {
    G.S.done = 1; G.S.cp = -1;
    Save.store();
    const id = LEVEL.id, world = LEVEL.world, next = Levels.next(id);
    UI.say('end', () => next ? play(next.id) : UI.map(world));
  }
  function reachGoal() {
    G.state = 'win'; G.winT = 1.8;
    p.vx = 0; p.inv = 0;
    if (G.S.walk && !G.F) toggle(true);
    Snd.fx('cp');
    burst(p.x, p.y - 70, 40, HOT, 560);
    pop('Livello finito!', p.x, p.y - 150, '#ffc21f');
  }

  /* ---------- azioni ---------- */

  function addVerse(v) { if (!G.S.verses.includes(v)) G.S.verses.push(v); }
  function talkOnce(id, cb) {
    if (G.S.seen.includes(id)) { if (cb) cb(); return; }
    G.S.seen.push(id);
    UI.say(id, cb);
  }

  function addGroove(n) {
    const was = Math.min(3, G.groove / 25 | 0);
    G.groove = clamp(G.groove + n, 0, 100);
    const now = Math.min(3, G.groove / 25 | 0);
    if (now === was) return;
    Snd.S.level = now;
    Snd.mix();
    if (now > was) pop(['', 'Entra la chitarra', 'Entrano i fiati', 'Groove totale'][now], p.x, p.y - 170, '#ffc21f');
  }

  /** Il walkman: scambia mondo acceso e mondo spento. */
  function toggle(force) {
    if (!G.S.walk && !force) return;
    if (G.wipe && G.wipe.t < .18 && !force) return;
    G.F = !G.F;
    G.wipe = { t: 0, x: p.x, y: p.y - 45, to: G.F };
    Snd.muffle(!G.F);
    Snd.fx(G.F ? 'on' : 'off');
    if (!G.F) return;
    burst(p.x, p.y - 60, 14, HOT);
    Boss.onMusic();
  }

  function slap() {
    if (!G.S.walk || p.cd > 0 || p.hurt > 0) return;
    if (!G.F) { pop('Senza musica niente slap', p.x, p.y - 140); p.cd = .5; return; }
    const big = onBeat();
    p.slap = .16; p.cd = .27;
    Snd.fx('slap', big);
    G.waves.push({ x: p.x + p.dir * 30, y: p.y - 50, dir: p.dir, t: 0, big, hit: [] });
    if (big) { addGroove(5); pop('A tempo!', p.x + p.dir * 40, p.y - 130, '#ffc21f'); }
  }

  function hurt(dir, pit) {
    if (p.inv > 0 && !pit) return;
    p.hp--; p.inv = 1.6; p.hurt = .45;
    G.shake = 12;
    Snd.fx('hurt');
    addGroove(-20);
    burst(p.x, p.y - 50, 8, ['#fff1cf', '#ff7a1a']);
    if (p.hp <= 0) { die(); return; }
    if (pit) { p.x = p.safe.x; p.y = p.safe.y; p.vx = p.vy = 0; p.on = null; }
    else { p.vx = dir * 330; p.vy = -430; p.jumped = false; }
  }
  function die() {
    place();
    spawn();
    if (G.S.walk && !G.F) toggle(true);
    Snd.mix();
    G.wipe = { t: 0, x: p.x, y: p.y - 45, to: G.F, blk: 1 };
    pop('Pile cambiate. Si riparte!', p.x, p.y - 150);
  }
  function killFoe(f) {
    f.dead = 1; f.vy = -520; f.vx = p.dir * 260;
    Snd.fx('pop');
    addGroove(8);
    burst(f.x, f.y - 35, 10, HOT);
  }

  /** La canzone finale: Ferry sale davanti alla porta e canta i versi scelti. */
  function sing() {
    const { S } = G;
    UI.show(null);
    UI.$('corner').hidden = UI.$('touch').hidden = true;
    G.state = 'song';
    if (!G.F) toggle(true);
    Snd.muffle(false);
    const { x, y } = LEVEL.door;
    Object.assign(p, { x, y, vx: 0, vy: 0, dir: 1, ground: true, glide: false, hurt: 0, inv: 0 });
    const b0 = Math.ceil((beat() + 2) / 4) * 4, song = { b0, v: S.slots.slice(), sc: Book.scheme(S.slots), i: -1 };
    G.song = song;
    Snd.warm(song.v);
    Snd.S.song = b0;
    Snd.mix();
    song.v.forEach((l, i) => Snd.sing(l, i, b0 + i * 8));
  }
  function endSong() {
    Snd.S.song = null; G.song = null;
    G.groove = 100;
    Snd.S.level = 3;
    Snd.mix();
    complete();
  }

  /* ---------- simulazione ---------- */

  /** Una piattaforma regge? n, mov, speaker sempre; s a musica spenta; f a musica accesa; beat a turno. */
  function active(q) {
    if (q.k === 'n' || q.k === 'mov' || q.k === 'speaker') return true;
    if (q.k === 's') return !G.F;
    return G.F && (q.k !== 'beat' || (Math.floor(beat() / 2) & 1) === q.i);
  }
  /** Ferry tocca il riquadro largo 2w, alto h, con la base in (x, y)? */
  const box = (x, y, w, h) => Math.abs(p.x - x) < w + p.w / 2 && p.y > y - h && p.y - p.h < y;

  function step(dt) {
    if (G.F) G.mt += dt;
    for (const k of ['coy', 'buf', 'inv', 'slap', 'cd', 'hurt']) p[k] = Math.max(0, p[k] - dt);
    G.comboT -= dt;
    if (G.comboT < 0) G.combo = 0;
    if (G.groove > 12) addGroove(-dt * 1.3);
    G.runTimers(dt);
    movePlatforms(dt);
    moveFerry(dt);
    collect();
    moveWaves(dt);
    moveFoes(dt);
    Boss.meet();
    if (G.boss) Boss.step(dt);
    const goal = LEVEL.goal;
    if (goal && G.state === 'play' && p.ground && p.x > goal.x - 50 && Math.abs(p.y - goal.y) < 130) {
      if (!LEVEL.boss || G.S.won) reachGoal();
    }
  }

  function movePlatforms(dt) {
    for (const q of LEVEL.plat) {
      if (q.k === 'mov') {
        const a = sin(G.mt * 1.25 + q.x0), nx = q.x0 + (q.ax || 0) * a, ny = q.y0 + (q.ay || 0) * a;
        if (p.on === q) { p.x += nx - q.x; p.y += ny - q.y; }
        q.x = nx; q.y = ny; q.mt = G.mt * 3;
      } else if (q.sq) q.sq = Math.max(0, q.sq - dt * 4);
    }
  }

  function moveFerry(dt) {
    const hw = p.w / 2, over = b => p.x + hw > b.x && p.x - hw < b.x + b.w;
    // corsa
    const ix = p.hurt > 0 ? 0 : (key.right ? 1 : 0) - (key.left ? 1 : 0), acc = p.ground ? 2700 : 1900;
    if (ix) {
      p.dir = ix;
      p.vx = clamp(p.vx + ix * acc * dt * (p.vx * ix < 0 ? 1.7 : 1), -RUN, RUN);
    } else p.vx -= Math.sign(p.vx) * Math.min(Math.abs(p.vx), (p.ground ? 2300 : 900) * dt);
    // salto e planata
    if (p.ground) p.coy = .1;
    if (p.buf > 0 && p.coy > 0) {
      p.vy = -JUMP; p.buf = p.coy = 0; p.ground = false; p.on = null; p.jumped = true; p.sx = .8; p.sy = 1.22;
      Snd.fx('jump');
      dust(5);
    }
    p.glide = !p.ground && !!key.jump && p.vy > 40 && p.hurt <= 0;
    p.vy = Math.min(p.vy + GRAVITY * dt, p.glide ? GLIDE : FALL);
    // orizzontale
    p.x += p.vx * dt;
    for (const b of LEVEL.solid) {
      if (!over(b) || p.y <= b.y + 6 || p.y - p.h >= b.y + b.h) continue;
      p.x = p.x < b.x + b.w / 2 ? b.x - hw : b.x + b.w + hw;
      p.vx = 0;
    }
    p.x = Math.max(p.x, LEVEL.bounds.a);
    if (G.boss && !G.boss.dead) p.x = clamp(p.x, LEVEL.arena.a + 20, LEVEL.arena.b - 20);
    p.x = Math.min(p.x, LEVEL.bounds.b);
    // verticale
    const py = p.y, was = p.ground, ride = p.on;
    p.y += p.vy * dt; p.ground = false; p.on = null;
    if (p.vy >= 0) {
      for (const b of LEVEL.solid) {
        if (!over(b) || py > b.y + 7 || p.y < b.y) continue;
        land(b.y);
        if (isSafe(b)) p.safe = { x: p.x, y: b.y };
      }
      if (!p.ground) landOnPlatform(py, ride);
    } else {
      for (const b of LEVEL.solid) {
        const under = b.y + b.h;
        if (over(b) && p.y - p.h < under && py - p.h >= under) { p.y = under + p.h; p.vy = 0; }
      }
    }
    if (p.ground && !was && py < p.y) { p.sx = 1.2; p.sy = .82; dust(4); }
    p.sx += (1 - p.sx) * dt * 12;
    p.sy += (1 - p.sy) * dt * 12;
    p.ph += p.vx * p.dir * dt * .036;
    if (p.y > LEVEL.deathY) hurt(0, true);
    if (!G.S.walk && LEVEL.gate && p.x > LEVEL.gate.x) { p.x = LEVEL.gate.x; p.vx = 0; }
  }
  function land(y) { p.y = y; p.vy = 0; p.ground = true; }
  /** Da un punto sicuro si riparte dopo una caduta: lontano dai bordi e dalle spine, mai durante il boss. */
  function isSafe(b) {
    return p.x - 50 > b.x && p.x + 50 < b.x + b.w && !G.boss
      && !LEVEL.spk.some(s => Math.abs(s.x + s.w / 2 - p.x) < s.w / 2 + 91);
  }
  function landOnPlatform(py, ride) {
    for (const q of LEVEL.plat) {
      if (!active(q) || p.x + 12 <= q.x || p.x - 12 >= q.x + q.w) continue;
      if (py > q.y + (ride === q ? 14 : 7) || p.y < q.y) continue;
      if (q.k === 'speaker' && G.F) {
        const b = onBeat();
        p.vy = b ? -BOUNCE_BEAT : -BOUNCE;
        q.sq = 1; p.y = q.y - 1; p.jumped = false; p.sx = .75; p.sy = 1.3;
        Snd.fx('bounce', b);
        if (b) { addGroove(6); pop('A tempo!', p.x, q.y - 120, '#ffc21f'); }
        dust(8);
      } else { land(q.y); p.on = q; }
      return;
    }
  }

  function collect() {
    const { S } = G, { book, walk } = LEVEL;
    if (book && !S.book && box(book.x, book.y, 26, 70)) {
      S.book = 1;
      addVerse(book.v);
      Snd.fx('page');
      UI.say('book');
      Save.store();
    }
    if (walk && S.book && !S.walk && box(walk.x, walk.y + 40, 34, 90)) {
      S.walk = 1;
      UI.say('walk', firstMusic);
      Save.store();
    }
    LEVEL.notes.forEach((n, i) => {
      if (S.notes.includes(i) || !box(n.x, n.y + 16, 18, 32)) return;
      S.notes.push(i);
      Save.touch();
      Snd.fx('note', G.combo++);
      G.comboT = 1.2;
      addGroove(1.5);
      burst(n.x, n.y, 4, ['#ffc21f', '#fff1cf'], 200);
    });
    for (const q of LEVEL.pages) {
      if (S.verses.includes(q.v) || !box(q.x, q.y + 26, 22, 52)) continue;
      addVerse(q.v);
      Snd.fx('page');
      burst(q.x, q.y, 16, HOT);
      pop('Nuovo verso nel taccuino', q.x, q.y - 60, '#ffc21f');
      Save.store();
    }
    LEVEL.cps.forEach((c, i) => {
      if (!S.walk || S.cp >= i || Math.abs(p.x - c.x) >= 45 || Math.abs(p.y - c.y) >= 90) return;
      S.cp = i; p.hp = 4;
      Snd.fx('cp');
      burst(c.x, c.y - 70, 14, HOT);
      if (!c.hidden) pop('Pile cariche', c.x, c.y - 150);
      Save.store();
    });
    for (const z of LEVEL.zia) {
      if (S.seen.includes(z.id) || !S.walk || !p.ground) continue;
      if (Math.abs(p.x - z.x) >= 95 || Math.abs(p.y - z.y) >= 60) continue;
      p.dir = Math.sign(z.x - p.x) || 1;
      talkOnce(z.id);
      Save.store();
    }
    for (const s of LEVEL.spk) if (p.y > s.y - 26 && p.x > s.x - 4 && p.x < s.x + s.w + 4) hurt(-p.dir || 1);
  }
  /** Il walkman parte per la prima volta: l'onda è lenta e le regole aspettano che passi. */
  function firstMusic() {
    Snd.S.mode = LEVEL.track;
    G.groove = 30;
    Snd.S.level = 1;
    Snd.mix();
    toggle(true);
    G.wipe.slow = 1;
    G.freeze = 2.2;
  }

  function moveWaves(dt) {
    for (const w of G.waves) {
      w.t += dt;
      w.x += w.dir * (w.big ? 820 : 700) * dt;
      const r = w.big ? 46 : 30;
      for (const f of G.foes) {
        const fy = f.y - (f.k === 'tappo' ? 36 : 0);
        if (f.dead || Math.abs(f.x - w.x) >= 26 + r || Math.abs(fy - w.y) >= 36 + r) continue;
        killFoe(f);
        if (!w.big) w.t = 9;
      }
      Boss.onWave(w, r);
    }
    G.waves = G.waves.filter(w => w.t < (w.big ? .62 : .5));
  }

  function moveFoes(dt) {
    for (const f of G.foes) {
      f.t += dt;
      if (f.dead) { f.vy += 1900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.dead += dt * 9; continue; }
      if (Math.abs(f.x - p.x) > 1400) continue;
      const tappo = f.k === 'tappo';
      if (tappo) {
        f.x += f.dir * (G.F ? 75 : 45) * dt;
        if (Math.abs(f.x - f.x0) > f.r) f.dir = f.x > f.x0 ? -1 : 1;
      } else {
        f.x = f.x0 + sin(f.t * 1.1) * f.r;
        f.y = f.y0 + sin(f.t * 2.1) * 42;
        f.dir = p.x > f.x ? 1 : -1;
      }
      const fy = tappo ? f.y : f.y + 24, fh = tappo ? 62 : 44;
      if (!box(f.x, fy, 20, fh)) continue;
      if (p.vy > 60 && p.y < fy - fh * .35) {
        killFoe(f);
        p.vy = key.jump ? -880 : -620;
        p.jumped = false; p.sx = 1.2; p.sy = .8;
      } else hurt(p.x < f.x ? -1 : 1);
    }
    G.foes = G.foes.filter(f => f.dead < 14);
  }

  return {
    play, begin, leave, complete, endSong, sing, step, toggle, slap, hurt, addGroove, addVerse, talkOnce, box,
  };
})();
