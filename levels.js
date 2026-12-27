'use strict';
/* Registro di mondi e livelli. I dati stanno in worlds.js e in levels/*.js; qui c'è solo chi li tiene in ordine. */

/** Il livello caricato in questo momento: una copia fresca, che le regole possono modificare. */
let LEVEL = null;

const Levels = (() => {
  const worlds = [], defs = {};

  const DEFAULTS = {
    order: 0, bpm: 108, trackOff: 'sad', styleOff: 'street', floor: 600, deathY: 1150,
    pages: [], cps: [], zia: [], props: [], hints: [], given: [], talk: {},
    book: null, walk: null, gate: null, goal: null, arena: null, boss: null, door: null, finale: null,
    remindWalkman: Infinity,
  };

  function addWorld(w) { worlds.push({ verses: [], bookVerse: 0, style: w.id, ...w }); }

  function add(def) {
    if (defs[def.id]) throw new Error('Livello doppio: ' + def.id);
    if (!def.start || !def.bounds || !def.build) throw new Error('Livello incompleto: ' + def.id);
    if (!def.goal && !def.boss) throw new Error('Livello senza traguardo né boss: ' + def.id);
    if (def.boss && !def.arena) throw new Error('Boss senza arena: ' + def.id);
    if (def.finale === 'song' && !def.door) throw new Error('Canzone finale senza porta: ' + def.id);
    defs[def.id] = def;
  }

  const get = id => defs[id] || null;
  const world = id => worlds.find(w => w.id === id) || null;
  /** I livelli di un mondo, dal primo all'ultimo. */
  const of = worldId => Object.values(defs).filter(d => d.world === worldId)
    .sort((a, b) => (a.order || 0) - (b.order || 0));
  const first = () => { for (const w of worlds) { const l = of(w.id); if (l.length) return l[0]; } return null; };
  const next = id => { const l = of(defs[id].world); return l[l.findIndex(d => d.id === id) + 1] || null; };

  /** Attrezzi passati a build() per posare le cose. */
  function builder(out) {
    return {
      ground(x, y, w, h = 1500) { out.solid.push({ x, y, w, h }); },
      plat(k, x, y, w, o = {}) { out.plat.push({ k, x, y, w, x0: x, y0: y, ...o }); },
      notes(x, y, n = 1, dx = 46, arc = 0) {
        for (let i = 0; i < n; i++) {
          out.notes.push({ x: x + i * dx, y: y - sin(n > 1 ? i / (n - 1) * Math.PI : 0) * arc });
        }
      },
      tappo(x, y, r) { out.foes.push({ k: 'tappo', x, y, x0: x, r }); },
      labbra(x, y, r) { out.foes.push({ k: 'labbra', x, y, x0: x, y0: y, r }); },
      spikes(x, y, w) { out.spk.push({ x, y, w }); },
      /** Lista di [x, tipo]: ogni oggetto si appoggia da solo sul terreno più alto in quel punto. */
      decor(list) { for (const [x, k] of list) out.decor.push({ x, k }); },
    };
  }

  function create(id) {
    const def = defs[id], out = { solid: [], plat: [], notes: [], foes: [], spk: [], decor: [] };
    if (!def) throw new Error('Livello sconosciuto: ' + id);
    def.build(builder(out));
    const L = { ...DEFAULTS, ...def, ...out };
    L.decor = out.decor.map((d, i) => {
      let y = L.floor;
      for (const b of L.solid) if (d.x >= b.x && d.x <= b.x + b.w && b.y < y) y = b.y;
      return { ...d, y, i };
    });
    L.showcase = L.showcase || L.start;
    return L;
  }

  return { worlds, addWorld, world, add, get, of, first, next, create };
})();
