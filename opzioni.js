'use strict';
/* Le impostazioni: vivono per conto loro, salvataggi e nuova partita non le toccano mai. */
window.Opz = (() => {
  const K = 'ferry-opzioni', lento = matchMedia('(prefers-reduced-motion: reduce)'), ascolta = [], mie = {}, base = { musica: 1, effetti: 1, grafica: 'auto', calm: lento.matches };
  const buono = { musica: v => v >= 0 && v <= 1, effetti: v => v >= 0 && v <= 1, grafica: v => ['auto', 'alta', 'media', 'bassa'].includes(v), calm: v => typeof v === 'boolean' };
  try { const q = JSON.parse(localStorage.getItem(K)) || {}; for (const k in buono) if (buono[k](q[k])) mie[k] = q[k]; } catch (e) { }
  const O = Object.assign({}, base, mie), segna = () => document.documentElement.classList.toggle('calm', O.calm);
  O.set = (k, v) => { if (!buono[k] || !buono[k](v)) return; O[k] = mie[k] = v; try { localStorage.setItem(K, JSON.stringify(mie)); } catch (e) { } segna(); ascolta.forEach(f => f(k, v)); };
  O.quando = f => ascolta.push(f);
  lento.addEventListener('change', () => { if (!('calm' in mie)) { O.calm = lento.matches; segna(); ascolta.forEach(f => f('calm', O.calm)); } }); // finché non si sceglie, vale il sistema
  segna(); return O;
})();
