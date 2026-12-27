'use strict';
/* Schermate HTML: titolo, pausa, conferma, caricamento, mappa dei mondi e dialoghi. */
const UI = (() => {
  const G = Game, $ = i => document.getElementById(i);
  const SCREENS = ['title', 'pause', 'book', 'map', 'ask', 'wait'];

  /** Mostra una schermata, o il gioco con show(null). */
  function show(id) {
    for (const s of SCREENS) $(s).hidden = s !== id;
    const playing = !id;
    $('corner').hidden = !playing;
    $('touch').hidden = !(playing && G.touch);
    if (id) $('dlg').hidden = true;
  }
  /** Torna alle regole, da qualunque schermata. */
  function resume() { G.state = 'play'; show(null); Input.sync(); }

  /* ---- dialoghi ---- */
  let lines = [], after = null, typed = 0, text = '';
  function say(id, cb) {
    const talk = LEVEL.talk[id];
    if (!talk || !talk.length) { if (cb) cb(); return; }
    lines = talk.slice(); after = cb; typed = 0; text = '';
    G.state = 'talk'; G.p.vx = 0;
    Input.clear();
    $('touch').hidden = true;
    nextLine();
  }
  function nextLine() {
    if (typed < text.length) { typed = text.length; $('dTxt').textContent = text; return; }
    const l = lines.shift();
    if (!l) {
      const f = after;
      closeTalk();
      resume();
      if (f) f();
      return;
    }
    text = l[1]; typed = 0;
    $('dWho').textContent = l[0]; $('dTxt').textContent = '';
    $('dlg').hidden = false;
    $('dNext').focus({ preventScroll: true });
  }
  function closeTalk() { $('dlg').hidden = true; lines = []; after = null; text = ''; typed = 0; }
  /** Fa comparire il testo una lettera alla volta. */
  function typeOn(dt) {
    if (typed >= text.length) return;
    const was = typed | 0;
    typed += dt * 48;
    const now = typed | 0;
    if (now === was) return;
    $('dTxt').textContent = text.slice(0, now);
    if (now % 3 === 0) Snd.fx('talk', !!LEVEL.boss && $('dWho').textContent === LEVEL.boss.name);
  }

  /* ---- pausa, titolo, conferma ---- */
  function pause(on) {
    if (on && G.state === 'play') {
      G.state = 'pause';
      Input.clear();
      show('pause');
      Snd.pause(true);
      Save.flush();
      $('bRes').focus();
    } else if (!on && G.state === 'pause') {
      Snd.pause(false);
      resume();
    }
  }
  function title() {
    Rules.leave();
    G.state = 'title';
    $('bCont').hidden = !Save.hasProgress();
    show('title');
  }
  let onYes = null;
  function ask(q, yes, fn) {
    onYes = fn;
    $('askT').textContent = q; $('bYes').textContent = yes;
    G.state = 'ask';
    show('ask');
    $('bNo').focus();
  }
  function escape() {
    if (G.state === 'book') Book.close();
    else if (G.state === 'ask') title();
    else pause(G.state === 'play');
  }
  function mute() { $('bMute').textContent = 'Audio: ' + (Snd.mute() ? 'spento' : 'acceso'); }

  function newGame() {
    const go = () => { Save.reset(); Rules.play(Levels.first().id); };
    if (!Save.hasProgress()) { go(); return; }
    ask('Hai già una partita iniziata. Ricominciando perdi livelli, note e versi trovati.', 'Ricomincia', go);
  }
  function goOn() {
    const l = Save.toResume();
    if (l) Rules.play(l.id);
    else map();
  }

  /* ---- mappa ---- */
  function map(worldId) {
    Rules.leave();
    G.state = 'map';
    show('map');
    const box = $('worlds');
    if (!box.children.length) Levels.worlds.forEach(w => box.append(card(w)));
    for (const w of Levels.worlds) fillLevels(box.querySelector(`[data-world="${w.id}"] .levels`), w);
    const at = box.querySelector(`[data-world="${worldId}"]`);
    box.scrollTo({ left: at ? at.offsetLeft : 0 });
  }
  const el = (tag, text, cls) => {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  function card(w) {
    const c = el('article', '', 'world'), pic = el('canvas');
    c.dataset.world = w.id;
    c.style.setProperty('--b', w.color); c.style.setProperty('--c', w.ink);
    pic.dataset.s = w.style; pic.setAttribute('aria-hidden', 'true');
    c.append(pic, el('h3', w.name), el('p', w.place), el('p', w.about), el('div', '', 'levels'));
    return c;
  }
  function fillLevels(box, w) {
    const L = Levels.of(w.id);
    if (!L.length) { box.replaceChildren(el('p', 'In arrivo', 'soon')); return; }
    box.replaceChildren(...L.map((d, i) => {
      const b = el('button', `${i + 1}. ${d.name}`), open = Save.isOpen(d.id);
      b.dataset.level = d.id;
      b.disabled = !open;
      b.append(el('small', !open ? 'Bloccato' : Save.isDone(d.id) ? 'Finito, rigioca' : 'Gioca'));
      b.onclick = () => Rules.play(d.id);
      return b;
    }));
  }

  /* ---- caricamento di un livello ---- */
  function loading(name) { G.state = 'load'; $('waitT').textContent = name; progress(0); show('wait'); }
  function progress(v) { $('waitBar').style.width = v * 100 + '%'; }

  $('dNext').onclick = nextLine;
  $('bPlay').onclick = newGame;
  $('bCont').onclick = goOn;
  $('bMap').onclick = () => map();
  $('bRes').onclick = () => pause(false);
  $('bPause').onclick = () => pause(true);
  $('bMute').onclick = mute;
  $('bQuit').onclick = title;
  $('bBack').onclick = title;
  $('bNo').onclick = title;
  $('bYes').onclick = () => { const f = onYes; onYes = null; if (f) f(); };
  Input.bindTouch($('touch'));
  addEventListener('visibilitychange', () => { if (document.hidden) { pause(true); Save.flush(); } });
  addEventListener('pagehide', () => Save.flush());

  return { $, show, resume, say, nextLine, closeTalk, typeOn, pause, title, escape, mute, map, loading, progress };
})();
