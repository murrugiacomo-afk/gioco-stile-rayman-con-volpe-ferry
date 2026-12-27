'use strict';
/* Comandi: tastiera e tasti a schermo. `key` è ciò che le regole vedono, `held` ciò che è premuto davvero. */
const Input = (() => {
  const G = Game, key = {}, held = new Set();
  const MAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyX: 'slap', KeyJ: 'slap',
    KeyC: 'walk', KeyK: 'walk', ShiftLeft: 'walk', ShiftRight: 'walk',
  };
  const TALK_KEYS = ['Space', 'Enter', 'KeyX', 'KeyJ'];

  function press(k) {
    key[k] = 1;
    if (G.state !== 'play') return;
    if (k === 'jump') G.p.buf = .13;
    if (k === 'slap') Rules.slap();
    if (k === 'walk') Rules.toggle();
  }
  function release(k) {
    key[k] = 0;
    if (k === 'jump' && G.p.jumped && G.p.vy < -280) G.p.vy *= .45;
  }
  /** Dimentica i tasti: quando si apre una schermata sopra il gioco. */
  function clear() { for (const k in key) key[k] = 0; }
  /** Tornando a giocare valgono i tasti che il giocatore sta ancora tenendo giù. */
  function sync() {
    clear();
    for (const code of held) key[MAP[code]] = 1;
  }

  function onKeyDown(e) {
    if (e.target.tagName === 'INPUT') return;
    const once = !e.repeat, k = MAP[e.code];
    if (k) held.add(e.code);
    if (e.code === 'Escape' || e.code === 'KeyP') { if (once) UI.escape(); return; }
    if (e.code === 'KeyM' && once) { UI.mute(); return; }
    if (e.code === 'KeyN' && once) { Book.toggle(); return; }
    if (G.state === 'talk' && TALK_KEYS.includes(e.code)) {
      // anche le ripetizioni vanno fermate, o il pulsante "Avanti" le prende per clic
      e.preventDefault();
      if (once) UI.nextLine();
      return;
    }
    if (!k || G.state !== 'play' || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    if (!once) return;
    if (document.activeElement !== document.body) document.activeElement.blur();
    press(k);
  }
  function onKeyUp(e) {
    const k = MAP[e.code];
    held.delete(e.code);
    if (k) release(k);
  }
  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  addEventListener('blur', () => { held.clear(); clear(); });

  addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || G.touch) return;
    G.touch = true;
    if (G.state === 'play') UI.$('touch').hidden = false;
  }, true);

  function bindTouch(box) {
    for (const b of box.querySelectorAll('button')) {
      const k = b.dataset.k;
      b.addEventListener('pointerdown', e => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        press(k);
      });
      // lostpointercapture: il tasto è sparito sotto il dito (pausa, dialogo)
      for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        b.addEventListener(n, () => { if (key[k]) release(k); });
      }
      b.addEventListener('contextmenu', e => e.preventDefault());
    }
  }

  return { key, press, release, clear, sync, bindTouch };
})();
