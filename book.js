'use strict';
/* Il taccuino: versi trovati, versi del giocatore, rime e canzone da comporre. */
const Book = (() => {
  const G = Game, $ = UI.$;
  let compose = false;
  const verses = () => Levels.world(LEVEL.world).verses;
  const all = () => [...G.S.verses.map(i => verses()[i]).filter(Boolean), ...G.S.own];
  /** C'è una canzone da finire: boss sconfitto in un livello che si chiude cantando. */
  const songPending = () => LEVEL.finale === 'song' && !!G.S.won;

  function open(withSong) {
    const { S, p } = G;
    if (!S.book) { pop('Prima serve un taccuino', p.x, p.y - 150); return; }
    compose = withSong;
    G.state = 'book';
    Input.clear();
    UI.show('book');
    $('bkT').textContent = compose ? 'Finisci la canzone' : 'Taccuino';
    $('bkP').textContent = compose
      ? 'Tocca i versi per metterli in fila. Quattro bastano. Se fanno rima, la porta balla.'
      : `${S.verses.length} versi su ${verses().length}. Gli altri sono sparsi per ${Levels.world(LEVEL.world).place}.`;
    $('slots').hidden = $('rhyme').hidden = $('bSing').hidden = !compose;
    $('bkL').textContent = compose ? 'I tuoi versi' : 'Versi trovati';
    render();
  }
  function close() { UI.resume(); }
  function toggle() {
    if (G.state === 'play') open(songPending());
    else if (G.state === 'book') close();
  }

  /* ---- rime ---- */
  const lastWord = v => (v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z]+/g) || ['']).pop();
  function rhymes(a, b) {
    const x = lastWord(a), y = lastWord(b);
    return x !== y && x.length > 2 && y.length > 2 && x.slice(-3) === y.slice(-3);
  }
  /** [commento, voto da 1 a 3] */
  function scheme(v) {
    const r = (i, j) => rhymes(v[i], v[j]);
    if (r(0, 1) && r(2, 3)) return ['Rima baciata: AABB. La porta è già commossa.', 3];
    if (r(0, 2) && r(1, 3)) return ['Rima alternata: ABAB. Roba da professionisti.', 3];
    if (r(0, 3) && r(1, 2)) return ['Rima incrociata: ABBA. Come quelli svedesi.', 3];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < i; j++) if (r(i, j)) return ['Mezza rima: due versi si abbracciano, gli altri guardano.', 2];
    }
    return ['Versi liberi. Coraggioso.', 1];
  }

  function button(text, fn, on) {
    const b = document.createElement('button');
    b.textContent = text; b.onclick = fn;
    if (on) b.className = 'on';
    return b;
  }
  function render() {
    const { S } = G, V = all();
    S.slots = S.slots.map(s => V.includes(s) ? s : null);
    $('slots').replaceChildren(...S.slots.map((s, i) => {
      const li = document.createElement('li');
      li.append(button(s || `Verso ${i + 1}`, () => { S.slots[i] = null; render(); }, s));
      return li;
    }));
    $('pool').replaceChildren(...V.map(v => {
      const b = button(v, () => {
        const i = S.slots.indexOf(null);
        if (compose && i >= 0) { S.slots[i] = v; render(); }
      });
      b.disabled = compose && S.slots.includes(v);
      return b;
    }));
    if (!V.length) {
      const q = document.createElement('p');
      q.textContent = 'Ancora niente.';
      $('pool').append(q);
    }
    const full = S.slots.every(Boolean);
    $('rhyme').textContent = full ? scheme(S.slots)[0] : '';
    $('bSing').disabled = !full;
    Save.store();
  }

  $('own').onsubmit = e => {
    e.preventDefault();
    const { S } = G, v = $('ownV').value.trim();
    if (!v || all().includes(v)) return;
    S.own.push(v);
    $('ownV').value = '';
    const i = S.slots.indexOf(null);
    if (compose && i >= 0) S.slots[i] = v;
    render();
  };
  $('bNote').onclick = () => { if (G.state === 'play') open(songPending()); };
  $('bClose').onclick = close;
  $('bSing').onclick = () => Rules.sing();

  return { open, close, toggle, scheme, songPending };
})();
