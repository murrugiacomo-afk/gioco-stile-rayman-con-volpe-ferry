'use strict';
/* Le schermate intorno al gioco: titolo, conferma, impostazioni, comandi da tastiera nei menu, avviso di salvataggio. */
window.Menu = (() => {
  const $ = i => document.getElementById(i), svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${d}"/></svg>`;
  const PLAY = 'M6 3.5v17L20.5 12z', DACCAPO = 'M3.5 4h3.2v16H3.5zM20.5 4v16L8 12z', LEVE = 'M5 3h2v6h2v4H7v8H5v-8H3V9h2zM11 3h2v9h2v4h-2v5h-2v-5H9v-4h2zM17 3h2v3h2v4h-2v11h-2V10h-2V6h2z', NASTRO = 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-3l-1.500-3h-9L6 19H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 8.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM16 8.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z';
  const info = () => window.Save && Save.has() ? Save.info() || {} : null, dove = q => q.tutto ? 'Hai finito tutti i mondi' : q.mondo ? `${q.mondo}${q.livello ? `, livello ${q.livello}` : ''}${q.nomeLivello ? `: ${q.nomeLivello}` : ''}` : '';
  let pronto = false, ko = false, daDove = null, timer = 0;

  /* ---- titolo ---- */
  function misura() { const e = $('where'); e.style.fontSize = ''; if (!e.clientWidth) return; let n = parseFloat(getComputedStyle(e).fontSize); while (e.scrollWidth > e.clientWidth && n > 12) e.style.fontSize = (n -= .5) + 'px'; } // i nomi lunghi si stringono, non si tagliano
  addEventListener('resize', misura); if (document.fonts) document.fonts.addEventListener('loadingdone', misura);
  const primo = () => $('bCont').hidden ? $('bPlay') : $('bCont');
  function conferma(on, fuoco = true) { $('nuova').hidden = !on; $('tasti').hidden = on; if (fuoco) $(on ? 'nvNo' : 'bPlay').focus({ preventScroll: true }); }
  function titolo() {
    const q = info(), c = !!q; $('bCont').hidden = !c; $('where').textContent = c ? dove(q) || 'Da dove eri rimasto' : '';
    $('bCont').firstChild.innerHTML = svg(PLAY); $('bPlay').firstChild.innerHTML = svg(c ? DACCAPO : PLAY); $('bOpz').firstChild.innerHTML = svg(LEVE);
    $('bCont').classList.toggle('primo', c); $('bPlay').classList.toggle('primo', !c);
    conferma(false, false); misura(); $('opz').hidden = true; $('salvato').className = ''; blocca();
  }
  function blocca() { const no = !pronto && !ko; for (const b of ['bCont', 'bPlay', 'bOpz']) $(b).disabled = no; $('title').classList.toggle('attesa', !pronto); $('load').className = pronto ? '' : ko ? 'on ko' : 'on'; }
  function carica(testo, k) {
    if (k === null || k === undefined) { pronto = true; ko = false; grafica(); } else { pronto = ko = false; $('bar').style.transform = $('vB').style.transform = `scaleX(${Math.min(1, Math.max(0, k))})`; if (testo) $('loadT').textContent = testo; }
    blocca();
  }
  function errore(t) { pronto = false; ko = true; $('loadT').textContent = t; blocca(); }
  $('bCont').onclick = () => ferry.continua();
  $('bPlay').onclick = () => {
    if (!info()) return ferry.nuova();
    $('nvP').textContent = 'I progressi attuali verranno cancellati, in tutti i mondi. Restano solo i versi scritti da te.'; conferma(true);
  };
  $('nvNo').onclick = () => conferma(false);
  $('nvSi').onclick = () => { conferma(false, false); ferry.nuova(); };

  /* ---- impostazioni ---- */
  /* Automatica: decide Gfx.pace, che parte dal massimo e scende da solo se il gioco rallenta. Con una scelta a mano la pace tace e il livello resta fermo.
     tier(q, lvl): q = finezza dell'immagine; lvl 0 tutto, 2 ombre morbide semplici, 3 senza antialias né ombre di contatto. */
  let pace = null, mano = false; const LIV = { alta: [1, 0], media: [.85, 2], bassa: [.55, 3] };
  function grafica() {
    if (typeof Gfx === 'undefined' || window.NOGFX) return;
    if (!pace) { pace = Gfx.pace; Gfx.pace = dt => { if (Opz.grafica === 'auto') pace(dt); }; }
    const L = LIV[Opz.grafica]; if (L) { mano = true; Gfx.tier(...L); } else if (mano) { mano = false; Gfx.tier(1, matchMedia('(pointer: coarse)').matches ? 1 : 0); }
  }
  const muto = () => { $('bMute').textContent = Snd.muto ? 'Audio: spento' : 'Audio: acceso'; };
  function cursore(id, k) {
    const e = $(id), o = e.nextElementSibling, dis = () => { const v = Math.round(Opz[k] * 10); e.value = v; o.textContent = v; e.style.setProperty('--v', v * 10 + '%'); };
    e.oninput = () => { Opz.set(k, e.value / 10); dis(); }; e.onchange = () => Snd.prova(k); dis();
  }
  cursore('oMus', 'musica'); cursore('oEff', 'effetti'); muto(); addEventListener('ferry-muto', muto);
  for (const r of document.getElementsByName('gfx')) { r.checked = r.value === Opz.grafica; r.onchange = () => { Opz.set('grafica', r.value); if (pronto) grafica(); }; }
  $('oCalm').checked = Opz.calm; $('oCalm').onchange = e => Opz.set('calm', e.target.checked); Opz.quando((k, v) => { if (k === 'calm') $('oCalm').checked = v; });
  $('bMute').onclick = () => Snd.mute();
  $('bFilm').onclick = () => { chiudi(); ferry.filmato(); };
  function apri(e) { daDove = e.currentTarget; $('bFilm').hidden = daDove.id !== 'bOpz'; $('opz').hidden = false; $('opz').scrollTop = 0; for (const s of ['title', 'pause']) $(s).inert = true; $('opX').focus({ preventScroll: true }); } // dalla pausa il filmato farebbe perdere il punto
  function chiudi() { $('opz').hidden = true; for (const s of ['title', 'pause']) $(s).inert = false; if (daDove) daDove.focus({ preventScroll: true }); }
  $('bOpz').onclick = $('bOpz2').onclick = apri; $('opX').onclick = chiudi;

  /* ---- pausa ---- */
  $('bMap').onclick = () => ferry.mondi();
  new MutationObserver(() => { if ($('pause').hidden) return; $('salvato').className = ''; const q = info(); $('paP').replaceChildren(); if (q && !q.tutto && q.id === ferry.ID) for (const t of [`${dove(q)}. `, q.checkpoint ? `Salvato al checkpoint ${q.checkpoint} di ${q.checkpointTot}.` : 'Riparti dall\'inizio del livello.']) $('paP').append(Object.assign(document.createElement('span'), { textContent: t })); }).observe($('pause'), { attributeFilter: ['hidden'] });

  /* ---- tastiera nei menu ----
     Si ascolta in cattura, prima di game.js: quello che serve al menu si ferma qui, il resto (Esc e P in pausa) passa. */
  const pannello = () => ['opz', 'title', 'pause', 'done', 'map'].map($).find(s => !s.hidden);
  const lista = s => [...s.querySelectorAll('button,input')].filter(e => !e.disabled && e.getClientRects().length && (e.type !== 'radio' || e.checked));
  addEventListener('keydown', e => {
    const t = e.target, bot = t.tagName === 'BUTTON'; if (e.repeat && e.code === 'Enter' && bot) e.preventDefault(); // Invio tenuto premuto non attraversa le schermate
    const s = pannello(); if (!s || e.ctrlKey || e.metaKey || e.altKey || !$('film').hidden) return; const c = e.code, ferma = () => { e.preventDefault(); e.stopPropagation(); };
    if (c === 'Escape' || c === 'KeyP' && s.id === 'opz') { if (s.id === 'pause') return; ferma(); if (e.repeat) return; if (s.id === 'opz') chiudi(); else if (s.id === 'map') $('bBack').click(); else if (!$('nuova').hidden) conferma(false); return; }
    if (c === 'KeyM') { ferma(); if (!e.repeat) Snd.mute(); return; }
    const L = lista(s), i = L.indexOf(t), inv = c === 'Enter' || c === 'NumpadEnter' || c === 'Space';
    if (inv && !(bot && s.contains(t))) { if (t.type === 'checkbox' || i < 0) { ferma(); if (!e.repeat) (i < 0 ? s.id === 'title' ? $('nuova').hidden ? primo() : $('nvNo') : L[0] : t)?.click(); } return; }
    const su = c === 'ArrowUp', giu = c === 'ArrowDown', sx = c === 'ArrowLeft', dx = c === 'ArrowRight'; if (!(su || giu || sx || dx)) return;
    if (i >= 0 && (sx || dx)) { if (t.type === 'range' || t.type === 'radio') { e.stopPropagation(); return; } if (t.type === 'checkbox') { ferma(); if (!e.repeat && t.checked !== dx) t.click(); return; } }
    ferma(); if (!L.length || e.repeat && s.id === 'done') return;
    const n = i < 0 ? s.id === 'title' ? L.indexOf($('nuova').hidden ? primo() : $('nvNo')) : 0 : (i + (giu || dx ? 1 : -1) + L.length) % L.length; L[n].focus(); L[n].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, true);

  /* ---- tocco: cambia l'elenco dei comandi ---- */
  const tocco = () => document.documentElement.classList.add('tocco'); if (matchMedia('(pointer:coarse)').matches) tocco(); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') tocco(); }, true);

  function salvato() { const a = $('salvato'); if (!$('title').hidden) return; a.innerHTML = svg(NASTRO) + 'Salvato'; a.className = 'on'; clearTimeout(timer); timer = setTimeout(() => { a.className = ''; timer = setTimeout(() => { a.textContent = ''; }, 400); }, 1600); }

  if (ferry.ready) carica('', null); else carica('Preparo il nastro', 0); titolo();
  return { titolo, carica, errore, salvato };
})();
