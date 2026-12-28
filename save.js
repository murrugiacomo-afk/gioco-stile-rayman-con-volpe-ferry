'use strict';
/* Salvataggi. Tutta la partita sta in una chiave sola: {v, quando, mondo, own, mondi: {funk: {...}, ...}}.
   A ogni scrittura la versione precedente resta nella copia, da cui si riparte se l'ultima è rovinata.
   Senza localStorage (navigazione privata, spazio finito) la partita vive in memoria e il gioco non se ne accorge. */
const Save = window.Save = (() => {
  const V = 3, K = 'ferry-partita-3', COPIA = K + '-copia', VECCHIE = 'ferry-partite-vecchie', IDS = WORLDS.map(w => w[0]);
  let ok = true, buono = null, G;
  const leggi = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const metti = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  const via = k => { try { localStorage.removeItem(k); } catch (e) { } };
  const json = t => { try { const q = JSON.parse(t); return q && typeof q === 'object' && !Array.isArray(q) ? q : null; } catch (e) { return null; } };

  /* ---------- controllo dei valori: da qui esce solo roba con cui il gioco sa partire ---------- */
  const int = (v, a, b, d) => Number.isInteger(v = Number(v ?? NaN)) ? clamp(v, a, b) : d, si = v => +(v === 1 || v === true);
  const lista = v => Array.isArray(v) ? [...new Set(v)] : [], indici = (v, n) => lista(v).filter(i => Number.isInteger(i) && i >= 0 && i < n);
  const testi = v => lista(v).filter(s => typeof s === 'string' && s.trim() && s.length <= 300);
  function pulisci(id, q) {
    if (!q || typeof q !== 'object' || Array.isArray(q)) return null;
    const LL = LEVELS[id], tot = LL.length, n = int(q.n, 1, tot, 1), L = LL[n - 1], s = { n, max: Math.max(n, int(q.max, 1, tot, 1)), end: si(q.end), got: {} };
    if (q.got && typeof q.got === 'object') for (const l of LL) if (q.got[l.n] !== undefined) s.got[l.n] = int(q.got[l.n], 0, l.notes.length, 0);
    s.cp = int(q.cp, -1, L.cps.length - 1, -1); s.won = +!!(L.boss && si(q.won)); s.fin = +!!(s.won && s.end && si(q.fin));
    s.walk = +(!L.walk || s.cp >= 0 || si(q.walk)); s.book = +(!L.book || !!s.walk || si(q.book)); // senza walkman non si passa: si perde solo dove lo si può ritrovare
    s.verses = indici(q.verses, L.verses.length); if ((id !== 'funk' || n > 1 || s.book) && !s.verses.includes(0)) s.verses.unshift(0);
    if (s.won) for (const v of [5, 1, 2, 3, 4]) if (!s.verses.includes(v) && (v === 5 || s.verses.length < 4)) s.verses.push(v);
    s.notes = indici(q.notes, L.notes.length); s.seen = lista(q.seen).filter(z => L.zia.some(o => o.id === z));
    s.slots = [0, 1, 2, 3].map(i => Array.isArray(q.slots) && typeof q.slots[i] === 'string' ? q.slots[i] : null);
    return s;
  }
  const vuota = own => ({ v: V, quando: 0, mondo: 'funk', own: own || [], mondi: {} });
  function apri(t, riserva) { // un mondo rovinato si riprende dalla copia, gli altri non ne risentono
    const q = json(t); if (!q || !q.mondi || typeof q.mondi !== 'object' || Array.isArray(q.mondi)) return null;
    const r = vuota(testi(q.own)); r.quando = int(q.quando, 0, 9e15, 0);
    for (const id of IDS) if (q.mondi[id] !== undefined) { const s = pulisci(id, q.mondi[id]) || riserva && riserva.mondi[id]; if (s) r.mondi[id] = s; }
    r.mondo = r.mondi[q.mondo] && IDS.includes(q.mondo) ? q.mondo : IDS.filter(id => r.mondi[id]).pop() || 'funk'; return r;
  }
  /* formati vecchi, una chiave per mondo: -2 (i livelli di oggi) e -1 (ogni mondo era un livello solo: restano i versi e il finale) */
  function migra() {
    const r = vuota(), own = [];
    for (const id of IDS) {
      const due = json(leggi(`ferry-${id}-2`)), uno = due ? null : json(leggi(`ferry-${id}-1`)), s = due ? pulisci(id, due) : uno && pulisci(id, { end: si(uno.end), max: uno.end ? 7 : 1 });
      if (s) { r.mondi[id] = s; own.push(...testi((due || uno).own)); }
    }
    const m = leggi('ferry-mondo'); r.own = [...new Set(own)]; r.mondo = IDS.includes(m) && r.mondi[m] ? m : IDS.filter(id => r.mondi[id]).pop() || 'funk'; return r;
  }
  function carica() {
    const a = leggi(K), b = leggi(COPIA), copia = apri(b), q = apri(a, copia); buono = q ? a : copia ? b : null; G = q || copia || migra();
  }
  function scrivi() {
    G.quando = Date.now(); const t = JSON.stringify(G); if (buono && buono !== t) metti(COPIA, buono);
    ok = metti(K, t); if (!ok && leggi(COPIA) !== null) { via(COPIA); ok = metti(K, t); } // spazio finito: meglio l'ultima partita che la copia
    if (ok) buono = t; return ok;
  }
  carica(); addEventListener('storage', e => { if (e.key === K || e.key === null) carica(); }); // un'altra scheda ha salvato

  const inizio = id => pulisci(id, {}), finito = s => !!(s && s.won && s.end && !s.fin);
  /* dove porta "continua": l'ultimo punto; se quel mondo ha già la sua canzone, il prossimo che ancora non ce l'ha */
  function dove() {
    if (!has()) return null; const s = G.mondi[G.mondo]; if (!finito(s)) return { id: G.mondo, s };
    const i = IDS.indexOf(G.mondo), id = [...IDS.slice(i + 1), ...IDS.slice(0, i)].find(w => !(G.mondi[w] || {}).end); return id ? { id, s: G.mondi[id] || inizio(id) } : { id: G.mondo, s, tutto: true };
  }
  const has = () => IDS.some(id => G.mondi[id]);
  function info() {
    const d = dove(); if (!d) return null; if (d.tutto) return { id: d.id, mondo: 'Tutti i mondi finiti', livello: 0, nomeLivello: '', checkpoint: 0, checkpointTot: 0, quando: G.quando }; const L = LEVELS[d.id][d.s.n - 1];
    return { id: d.id, mondo: WORLDS.find(w => w[0] === d.id)[1], livello: d.s.n, nomeLivello: L.name, checkpoint: d.s.cp + 1, checkpointTot: L.cps.length, quando: G.quando };
  }
  const copia = q => JSON.parse(JSON.stringify(q));
  return {
    has, info, dove, finito, get ok() { return ok; },
    leggi: id => G.mondi[id] ? { ...copia(G.mondi[id]), own: G.own.slice() } : null, get own() { return G.own.slice(); },
    /* la partita in corso in un mondo; torna true se è finita davvero su disco */
    salva(id, S) { const { own, ...s } = S; G.mondi[id] = copia(s); G.own = [...new Set([...G.own, ...own])]; G.mondo = id; return scrivi(); },
    /* si ricomincia: la partita di prima va fra le vecchie (le ultime tre), i versi scritti da chi gioca restano */
    nuova() {
      if (has()) { let v = []; try { v = JSON.parse(leggi(VECCHIE)) || []; } catch (e) { } v = [copia(G), ...(Array.isArray(v) ? v : [])].slice(0, 3); while (v.length && !metti(VECCHIE, JSON.stringify(v))) v.pop(); }
      G = vuota(G.own); return scrivi();
    },
    /* rimette in gioco la partita vecchia più recente, scambiandola con quella di ora */
    recupera() {
      let v; try { v = JSON.parse(leggi(VECCHIE)); } catch (e) { } if (!Array.isArray(v) || !v.length) return false; const q = apri(JSON.stringify(v[0])); if (!q) return false;
      const ora = has() ? [copia(G)] : []; q.own = [...new Set([...q.own, ...G.own])]; G = q; const r = scrivi(); if (r) metti(VECCHIE, JSON.stringify([...ora, ...v.slice(1)])); return r;
    },
  };
})();
