'use strict';
/* Salvataggi: progressi per mondo e per livello, più quello che vale ovunque (i versi scritti dal giocatore).
   {
     v: 2, current: 'id livello', own: ['versi del giocatore'],
     worlds: { funk: { book, walk, verses: [indici], slots: [4 versi] } },
     levels: { 'funk-finale': { cp, won, done, notes: [indici], seen: [dialoghi già sentiti] } },
   } */
const Save = (() => {
  const KEY = 'ferry-save-2', OLD_KEY = 'ferry-funk-1', OLD_LEVEL = 'funk-finale';
  const freshWorld = () => ({ book: 0, walk: 0, verses: [], slots: [null, null, null, null] });
  const freshLevel = () => ({ cp: -1, won: 0, done: 0, notes: [], seen: [] });
  const fresh = () => ({ v: 2, current: null, own: [], worlds: {}, levels: {} });

  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);
  const list = (a, type) => Array.isArray(a) ? [...new Set(a.filter(v => typeof v === type))] : [];
  const whole = v => Number.isInteger(v) && v >= 0;

  function cleanWorld(o) {
    const w = freshWorld();
    if (!isObj(o)) return w;
    w.book = o.book ? 1 : 0; w.walk = o.walk ? 1 : 0; w.verses = list(o.verses, 'number').filter(whole);
    if (Array.isArray(o.slots)) w.slots = w.slots.map((_, i) => typeof o.slots[i] === 'string' ? o.slots[i] : null);
    return w;
  }
  function cleanLevel(o) {
    const l = freshLevel();
    if (!isObj(o)) return l;
    if (whole(o.cp)) l.cp = o.cp;
    l.won = o.won ? 1 : 0; l.done = o.done ? 1 : 0;
    l.notes = list(o.notes, 'number').filter(whole); l.seen = list(o.seen, 'string');
    return l;
  }
  function clean(o) {
    const d = fresh();
    d.own = list(o.own, 'string'); d.current = typeof o.current === 'string' ? o.current : null;
    for (const k in isObj(o.worlds) ? o.worlds : {}) d.worlds[k] = cleanWorld(o.worlds[k]);
    for (const k in isObj(o.levels) ? o.levels : {}) d.levels[k] = cleanLevel(o.levels[k]);
    return d;
  }

  /** La demo aveva un solo livello e una sola chiave: diventa il finale del mondo Funk. La vecchia chiave resta. */
  function migrate(o) {
    const d = fresh();
    d.own = list(o.own, 'string');
    if (!(o.cp >= 0 || o.book || o.walk || (o.notes || []).length)) return d;
    d.current = OLD_LEVEL;
    d.worlds.funk = cleanWorld(o);
    const l = d.levels[OLD_LEVEL] = cleanLevel({ ...o, done: o.end });
    l.seen.push('intro');
    if (l.done) l.cp = -1; // finito: si può solo rigiocare da capo
    return d;
  }

  let data = null, dirty = false;
  { const now = read(KEY), old = read(OLD_KEY); data = isObj(now) ? clean(now) : isObj(old) ? migrate(old) : fresh(); }

  function store() { dirty = false; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { } }
  const touch = () => { dirty = true; };
  const flush = () => { if (dirty) store(); };

  /** Vista unica usata dalle regole e dal disegno: legge e scrive nel mondo e nel livello giusti. */
  function view(level) {
    const w = data.worlds[level.world] = data.worlds[level.world] || freshWorld();
    const l = data.levels[level.id] = data.levels[level.id] || freshLevel(), v = {};
    const link = (o, keys) => keys.forEach(k => Object.defineProperty(v, k, {
      enumerable: true, get: () => o[k], set: x => { o[k] = x; },
    }));
    link(w, ['book', 'walk', 'verses', 'slots']); link(l, ['cp', 'won', 'done', 'notes', 'seen']); link(data, ['own']);
    return v;
  }

  const levelOf = id => data.levels[id] || null;
  const isDone = id => !!(data.levels[id] && data.levels[id].done);
  const started = l => !!l && (l.cp >= 0 || !!l.won || !!l.done || l.notes.length > 0);

  return {
    KEY, OLD_KEY, store, touch, flush, view, levelOf, isDone,
    get own() { return data.own; },
    get current() { return data.current; },
    set current(id) { data.current = id; },
    /** C'è qualcosa che dispiacerebbe perdere? */
    hasProgress: () => Object.values(data.worlds).some(w => w.book || w.walk || w.verses.length)
      || Object.values(data.levels).some(started),
    /** Si apre il primo livello, quello dopo un livello finito, e quello dove si è già stati. */
    isOpen(id) {
      const L = Levels.of(Levels.get(id).world), i = L.findIndex(d => d.id === id);
      return i === 0 || isDone(L[i - 1].id) || started(data.levels[id]);
    },
    /** Il livello da riprendere con "Continua", o null se non resta niente da finire. */
    toResume() {
      const cur = data.current && Levels.get(data.current);
      if (cur && (!isDone(cur.id) || data.levels[cur.id].cp >= 0)) return cur; // cp >= 0: lo sta rigiocando
      return cur ? Levels.of(cur.world).find(d => !isDone(d.id) && this.isOpen(d.id)) || null : null;
    },
    /** Nuova partita: resta solo quello che il giocatore ha scritto di suo. */
    reset() { data = { ...fresh(), own: data.own }; store(); },
    /** Rigiocare un livello finito: si riparte dall'inizio con i dialoghi; note raccolte e completamento restano. */
    replay(id) { const l = data.levels[id]; if (l) { l.cp = -1; l.won = 0; l.seen = []; } },
  };
})();
