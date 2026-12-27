'use strict';
/* Ciò che si disegna in 2D sopra la scena: batterie, groove, suggerimenti, barra del boss, scritte, testo della canzone. */
const Hud = (() => {
  const G = Game, p = G.p, g = document.getElementById('ov').getContext('2d');

  /* ---- pennelli ---- */
  function fill(c, glow) {
    g.shadowColor = glow || 'transparent';
    g.shadowBlur = glow ? 14 * G.view.dpr : 0;
    g.fillStyle = c;
    g.fill();
    g.shadowBlur = 0;
  }
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  const ci = (x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(.1, r), 0, TAU); };
  function type(s, x, y, px, c, al = 'center', f = 'Shrikhand') {
    g.font = `${px}px ${f},"Cooper Black",serif`;
    g.textAlign = al; g.textBaseline = 'middle';
    g.shadowColor = '#14021fee'; g.shadowBlur = px * .45 * G.view.dpr;
    g.fillStyle = c;
    g.fillText(s, x, y);
    g.fillText(s, x, y);
    g.shadowBlur = 0;
  }

  function clear() {
    const { sc, dpr } = G.view, c = g.canvas;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.setTransform(sc * dpr, 0, 0, sc * dpr, 0, 0);
  }

  /* ---- icone ---- */
  function battery(x, y, on, k) {
    g.save();
    g.translate(x, y); g.scale(k, k);
    rr(-4, -18, 8, 5, 1.5); fill(on ? '#ffe2b0' : '#5b4a66');
    rr(-10, -14, 20, 31, 4);
    const G1 = g.createLinearGradient(-10, 0, 10, 0);
    const stops = on
      ? [[0, '#8a2c06'], [.35, '#ffa23c'], [.55, '#ff7a14'], [1, '#7a2204']]
      : [[0, '#241630'], [1, '#3a2a48']];
    stops.forEach(q => G1.addColorStop(q[0], q[1]));
    fill(G1, on && '#ff7a14aa');
    if (on) {
      g.beginPath();
      g.moveTo(3, -9); g.lineTo(-5, 3); g.lineTo(0, 3); g.lineTo(-3, 13); g.lineTo(6, 0); g.lineTo(1, 0);
      g.closePath();
      fill('#fff3d8');
    }
    g.restore();
  }
  function record(x, y) {
    ci(x, y, 12); fill('#0f0715');
    ci(x, y, 5.5); fill('#ffb01c', '#ffb01c');
    ci(x, y, 1.5); fill('#0f0715');
  }
  function sheet(x, y) {
    rr(x - 9, y - 12, 18, 24, 2); fill('#fff0cc', '#ffd89088');
    g.fillStyle = '#3f9cc0';
    for (const q of [-6, -1, 4]) g.fillRect(x - 5, y + q, 10, 1.6);
  }

  /* ---- pannelli ---- */
  function draw() {
    const { S, F, groove } = G, Y = S.walk ? 116 : 35;
    g.save();
    rr(12, 10, S.walk ? 250 : 190, S.walk ? 128 : 50, 18); fill('#1a062a8c');
    if (S.walk) {
      for (let i = 0; i < 4; i++) {
        const last = p.hp === 1 && i === 0;
        battery(34 + i * 30, 36, i < p.hp, last ? 1 + sin(G.T * 9) * .12 : 1);
      }
      rr(24, 68, 186, 14, 7); fill('#0f0418cc');
      if (groove > 4) {
        rr(24, 68, 186 * groove / 100, 14, 7);
        const G1 = g.createLinearGradient(24, 0, 210, 0);
        G1.addColorStop(0, '#ff2f8e'); G1.addColorStop(1, '#ffc23c');
        fill(F ? G1 : '#6a7ba0', F && '#ff2f8e');
      }
      g.fillStyle = '#fff3d888';
      for (const q of [.25, .5, .75]) g.fillRect(24 + 186 * q, 70, 1.5, 10);
      ci(234, 75, 9 + (F ? pulse() * 5 : 0));
      fill(F ? onBeat() ? '#ffe27a' : '#ff5a1c' : '#53648a', F && '#ffb01c');
    }
    record(36, Y);
    const notes = S.walk ? `${S.notes.length}/${LEVEL.notes.length}` : `${S.notes.length}`;
    type(notes, 56, Y + 1, 19, '#fff0cc', 'left', 'Fredoka');
    if (S.book) {
      sheet(152, Y);
      type(`${S.verses.length}/${Levels.world(LEVEL.world).verses.length}`, 170, Y + 1, 19, '#fff0cc', 'left', 'Fredoka');
    }
    g.restore();
    if (G.boss && !G.boss.dead && G.boss.st !== 'intro') bossBar(G.boss);
    if (G.hint) hintBar(G.hint);
  }
  function bossBar(b) {
    const { W } = G.view, w = Math.min(420, W - 60), x = (W - w) / 2, y = W < 960 ? 178 : 60;
    rr(x, y, w, 14, 7); fill('#0f0418cc');
    rr(x, y, Math.max(8, w * b.hp / LEVEL.boss.hp), 14, 7);
    fill(b.sh ? '#8fb4ff' : '#ff8a1c', b.sh ? '#8fb4ff' : '#ff5a1c');
    type(LEVEL.boss.name, W / 2, y - 20, 26, '#fff0cc');
  }
  function hintBar(s) {
    const { W, H } = G.view;
    g.font = '600 20px Fredoka,sans-serif';
    const w = g.measureText(s).width + 44, y = G.touch ? H * (H > 900 ? .2 : .3) : H - 44;
    rr((W - w) / 2, y - 21, w, 42, 21); fill('#1a062acc');
    g.fillStyle = '#fff0cc'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s, W / 2, y + 1);
  }

  /* ---- suggerimenti: quale riga mostrare in questo punto del livello ---- */
  function pickHint() {
    const { S, F, touch } = G;
    if (G.state !== 'play' && G.state !== 'pause' || G.boss) return '';
    if (Book.songPending()) {
      return touch ? 'Apri il taccuino per finire la canzone' : 'N per aprire il taccuino e finire la canzone';
    }
    let hint = '';
    for (const h of LEVEL.hints) {
      if (p.x <= h.a || p.x >= h.b) continue;
      if (h.below && p.y < h.below) continue;
      if (h.off && !F) { hint = h.off; continue; }
      hint = touch ? h.touch : h.keys;
    }
    const gate = LEVEL.gate;
    if (gate && !S.walk && p.x > gate.near) hint = S.book ? gate.walk : gate.book;
    if (!F && S.walk && !hint && p.x < LEVEL.remindWalkman) {
      hint = touch ? 'Walkman per riaccendere la musica' : 'C per riaccendere la musica';
    }
    return hint;
  }

  /** Scritte che salgono e svaniscono: "A tempo!", "Pile cariche". */
  function pops() {
    const { W } = G.view, { cam } = G;
    for (const q of G.pops) {
      g.globalAlpha = Math.min(1, q.t * 3);
      g.font = '27px Shrikhand,serif';
      const l = g.measureText(q.s).width / 2 + 10;
      type(q.s, clamp(q.x - cam.x, l, Math.max(l, W - l)), q.y - cam.y - (1.1 - q.t) * 46, 27, q.c);
    }
    g.globalAlpha = 1;
  }

  /* ---- la canzone: conto alla rovescia, versi che si colorano, giudizio ---- */
  function wrap(text, max) {
    const out = [[]];
    for (const w of text.split(' ')) {
      const l = out[out.length - 1];
      if (l.length && g.measureText([...l, w].join(' ')).width > max) out.push([w]);
      else l.push(w);
    }
    return out.map(l => l.join(' '));
  }
  function verse(v, done) {
    const { W, H, dpr } = G.view, px = 46;
    g.font = `${px}px Shrikhand,serif`;
    let n = 0;
    wrap(v, Math.min(W - 60, 820)).forEach((s, j) => {
      const y = Math.max(70, H * .13) + j * 58;
      type(s, W / 2, y, px, '#fff1cf');
      const w = g.measureText(s).width, d = clamp((done * v.length - n) / s.length, 0, 1);
      n += s.length + 1;
      g.save();
      g.beginPath(); g.rect(W / 2 - w / 2, y - 40, w * d, 80); g.clip();
      g.shadowColor = '#ff5a1c'; g.shadowBlur = 16 * dpr; g.fillStyle = '#ffc21f';
      g.fillText(s, W / 2, y);
      g.restore();
    });
  }
  function song() {
    const { W, H } = G.view, q = G.song, b = beat() - q.b0, i = Math.floor(b / 8);
    if (i !== q.i) {
      q.i = i;
      if (i >= 0 && i < 5) { burst(p.x, p.y - 70, 40, HOT, 560); G.shake = 6; }
    }
    if (i < 0) type(`${Math.max(1, Math.ceil(-b))}`, W / 2, H * .2, 90, '#ffc21f');
    else if (i < 4) verse(q.v[i], clamp((b - i * 8) / 6, 0, 1));
    else type(['', 'Versi liberi!', 'Che groove!', 'Che rima!'][q.sc[1]], W / 2, H * .16, 64, '#ffc21f');
    if (b > 38) Rules.endSong();
  }

  return { clear, draw, pickHint, pops, song };
})();
