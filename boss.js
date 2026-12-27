'use strict';
/* Il Gran Tappo: salta, lancia tappi, fa "shhh" e spegne la musica. I numeri del livello stanno in LEVEL.boss. */
const Boss = (() => {
  const G = Game, p = G.p;

  /** Entra in scena quando Ferry supera LEVEL.boss.trigger. */
  function meet() {
    const B = LEVEL.boss;
    if (!B || G.boss || G.S.won || !G.S.walk || p.x <= B.trigger || !p.ground) return;
    const y = LEVEL.arena.y;
    G.boss = { x: B.x, y, vx: 0, vy: 0, hp: B.hp, st: 'intro', t: 0, dir: -1, n: 0, fl: 0, sq: 0 };
    Snd.S.boss = true;
    Snd.mix();
    const b = G.boss;
    Rules.talkOnce('boss', () => { b.st = 'idle'; b.t = 1; });
    Save.store();
  }

  /** La musica riparte: il boss torna vulnerabile. */
  function onMusic() {
    const b = G.boss;
    if (!b || !b.sh) return;
    b.sh = false;
    pop('Musica!', b.x, b.y - 330, '#ffc21f');
    if (b.st === 'shh') { b.st = 'idle'; b.t = .8; }
  }

  function onWave(w, r) {
    for (const m of G.minis) {
      if (m.dead || Math.hypot(m.x - w.x, m.y - w.y) >= 30 + r) continue;
      m.dead = 1;
      Snd.fx('pop');
      burst(m.x, m.y, 8, HOT);
    }
    const b = G.boss;
    if (!b || b.dead || w.hit.length || Math.abs(b.x - w.x) >= 95 + r * .5 || w.y <= b.y - 270) return;
    w.hit.push(1);
    w.t = 9;
    hit(w.big ? 2 : 1);
  }

  function hit(n) {
    const b = G.boss;
    if (b.sh) { pop('Gommoso', b.x, b.y - 300); return; }
    b.hp -= n; b.fl = .1;
    Snd.fx('pop');
    Rules.addGroove(4);
    burst(b.x - p.dir * 70, b.y - 120, 8, HOT);
    if (b.hp <= 0) defeat(b);
  }

  function defeat(b) {
    b.dead = .01; b.vy = -900; b.vx = 190;
    G.minis = []; G.shocks = [];
    Snd.fx('boom');
    Snd.fx('page');
    G.shake = 20;
    burst(b.x, b.y - 150, 40, HOT, 620);
    Rules.addGroove(40);
    // chi esce mentre il boss vola via non perde la vittoria: salta solo il dialogo
    G.later(2.3, () => {
      won();
      G.boss = null;
      Snd.S.boss = false;
      Snd.mix();
      UI.say('won', () => LEVEL.finale === 'song' ? Book.open(true) : LEVEL.goal ? 0 : Rules.complete());
    }, won);
  }
  function won() {
    G.S.won = 1;
    if (LEVEL.boss.verse != null) Rules.addVerse(LEVEL.boss.verse);
    Save.store();
  }

  function step(dt) {
    const b = G.boss, a = LEVEL.arena;
    b.t -= dt;
    b.fl = Math.max(0, b.fl - dt);
    b.sq = Math.max(0, b.sq - dt * 3.5);
    if (b.dead) { b.vy += 700 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot = (b.rot || 0) + dt * 7; return; }
    if (b.st === 'intro') return;
    const rage = b.hp < LEVEL.boss.hp / 2;
    if (b.st === 'idle') choose(b);
    else if (b.st === 'hop') {
      b.vy += 2300 * dt; b.y += b.vy * dt;
      b.x = clamp(b.x + b.vx * dt, a.a + 190, a.b - 190);
      if (b.y >= a.y) {
        b.y = a.y; b.sq = 1; b.st = 'idle'; b.t = rage ? .8 : 1.35;
        G.shake = 14;
        Snd.fx('boom');
        for (const d of [-1, 1]) G.shocks.push({ x: b.x + d * 90, d, t: 0 });
      }
    } else if (b.st === 'throw') {
      if (b.t <= 0) {
        for (let i = 0; i < (rage ? 4 : 3); i++) {
          G.minis.push({ x: b.x + b.dir * 60, y: b.y - 170, vx: b.dir * (170 + i * 145), vy: -640 + i * 60, dead: 0 });
        }
        Snd.fx('bounce');
        b.st = 'idle'; b.t = rage ? 1 : 1.5;
      }
    } else if (b.st === 'shh' && b.t <= 0) {
      b.sh = true;
      if (G.F) {
        G.F = false;
        G.wipe = { t: 0, x: b.x, y: b.y - 130, to: false };
        Snd.muffle(true);
        Snd.fx('off');
      }
      b.st = 'idle'; b.t = 1.6;
    }
    touch(b);
    moveShocks(dt);
    moveMinis(dt);
  }

  /** La prossima mossa: ogni cinque lo "shhh", ogni tre il lancio, se no un salto verso Ferry. */
  function choose(b) {
    b.dir = p.x < b.x ? -1 : 1;
    if (b.t > 0) return;
    b.n++;
    if (b.n % 5 === 0 && G.F) {
      b.st = 'shh'; b.t = 1;
      Snd.fx('shh');
      pop('Shhhhh', b.x, b.y - 340);
    } else if (b.n % 3 === 2) { b.st = 'throw'; b.t = .5; }
    else { b.st = 'hop'; b.vy = -1060; b.vx = clamp((p.x - b.x) / .95, -430, 430); }
  }

  function touch(b) {
    if (!Rules.box(b.x, b.y - 8, 68, 205)) return;
    if (p.vy > 100 && p.y < b.y - 150) { p.vy = -820; p.jumped = false; hit(2); }
    else if (p.inv <= 0) {
      Rules.hurt(p.x < b.x ? -1 : 1);
      if (b.st === 'idle') b.t = Math.max(b.t, 1.2);
    }
  }
  function moveShocks(dt) {
    for (const s of G.shocks) {
      s.t += dt; s.x += s.d * 430 * dt;
      if (Math.abs(p.x - s.x) < 34 && p.y > LEVEL.arena.y - 34) Rules.hurt(s.d);
    }
    G.shocks = G.shocks.filter(s => s.t < 1.9);
  }
  function moveMinis(dt) {
    const floor = LEVEL.arena.y - 10;
    for (const m of G.minis) {
      m.vy += 1500 * dt; m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.y > floor) { m.y = floor; m.vy = -430; m.b = (m.b || 0) + 1; if (m.b > 3) m.dead = 1; }
      if (!m.dead && Math.abs(p.x - m.x) < 32 && m.y > p.y - 85 && m.y < p.y + 12) {
        m.dead = 1;
        Rules.hurt(Math.sign(m.vx));
      }
    }
    G.minis = G.minis.filter(m => !m.dead);
  }

  return { meet, onMusic, onWave, step };
})();
