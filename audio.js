'use strict';
/* Il fonico: mette in fila la partitura di dsp.js, la mixa con riverbero, eco e wah, e detta il tempo al gioco.
   I due volumi delle impostazioni (Opz.musica, Opz.effetti) stanno in fondo alle due strade e a 1 non cambiano nulla:
   - musica: tutto quello che passa dal banco (batteria, basso, tastiere, fiati, solista, fruscio, canto di Ferry), con stanza ed eco;
   - effetti: tutto quello che nasce in fx(): salti, slap, dischi, colpi, accordi dello slap jazz, acuto, parlato, e i colpi di
     batteria del boss nel silenzio (tamburo), perché li suona chi gioca. La loro coda di riverbero esce dalla stanza della musica;
   - filmato: voci, rumori e carillon sono un nastro solo, che entra da Snd.vol e segue il più alto dei due volumi.
   Muto (M) sta sul generale, dopo tutto. */
const Snd = (() => {
  let BD = 60 / DSP.BPM, SD = BD / 4; const S = { mode: 'none', level: 0, boss: false, song: null }, bus = {}, bufs = {};
  const V = k => (window.Opz ? Opz[k] : 1) ** 2; // l'orecchio sente in potenza: a metà corsa suona la metà
  let capo, volM, ctx, out, tone, music, sfx, duck, wah, noiseB, revG, delLP, delFB, delOut, U = null, qui = 'funk', off = false, live = [], t0 = 0, step = 0, muted = false, fake = 0, giri = 0; const hz = m => 440 * 2 ** ((m - 69) / 12);
  const G = (v, ...to) => { const g = ctx.createGain(); g.gain.value = v; to.forEach(t => g.connect(t)); return g; };
  function init() {
    if (ctx) { ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      capo = G(muted ? 0 : .9, ctx.destination); Snd.vol = G(Math.max(V('musica'), V('effetti')), capo);
      out = ctx.createDynamicsCompressor(); out.threshold.value = -13; out.ratio.value = 3.2; out.attack.value = .012; out.release.value = .16; out.connect(capo); volM = G(V('musica'), out);
      tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 19000; tone.connect(volM);
      const sat = ctx.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 1.5) / Math.tanh(1.5); } sat.curve = cv; sat.connect(tone); music = G(.62, sat);
      // stanza: riverbero generato
      const ir = ctx.createBuffer(2, ctx.sampleRate * 1.7 | 0, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const t = i / ctx.sampleRate; l += ((Math.random() * 2 - 1) - l) * (.75 - .33 * t); d[i] = l * Math.exp(-t * 4.2) * (t < .012 ? 0 : 1); } }
      const rev = ctx.createConvolver(); rev.buffer = ir; revG = G(.55, music); rev.connect(revG);
      const del = Snd.del = ctx.createDelay(2), fb = delFB = ctx.createGain(), lp = delLP = ctx.createBiquadFilter(); del.delayTime.value = SD * 3; fb.gain.value = .58; lp.type = 'lowpass'; lp.frequency.value = 1900; del.connect(lp).connect(fb).connect(del); delOut = G(.8, music); lp.connect(delOut);
      duck = G(1, music);                                           // la cassa fa respirare il resto
      const B = (n, v, pan, r, dest = duck) => { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (p.pan) p.pan.value = pan; p.connect(dest); if (r) p.connect(G(r, rev)); bus[n] = G(v, p); bus[n].v = v; bus[n].pan = p.pan; bus[n].pn = pan; if (n !== 'echo' && n !== 'vox' && n !== 'amb') { bus[n].send = G(0, del); p.connect(bus[n].send); } };
      B('drum', .95, 0, .1, music); B('bass', .6, 0, 0); B('keys', 1.35, -.28, .35); B('horn', .0001, .3, .34); B('lead', .0001, -.06, .3); B('pad', 1.5, .1, .5); B('amb', .8, 0, 0, music); B('echo', 1.2, .15, .3); bus.echo.connect(del); B('vox', 1, 0, .3); bus.vox.send = G(.16, del); bus.vox.connect(bus.vox.send);
      B('gtr', .0001, -.4, .14); const gm = G(1); wah = ctx.createBiquadFilter(); wah.type = 'peaking'; wah.Q.value = 2.2; wah.gain.value = 13; wah.frequency.value = 1200; gm.connect(wah).connect(bus.gtr); bus.gtrIn = gm;
      sfx = G(.55 * V('effetti'), out); sfx.connect(G(.18, rev));
      noiseB = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); noiseB.getChannelData(0).set(DSP.noise(ctx.sampleRate / DSP.SR + .01).subarray(0, ctx.sampleRate));
      t0 = ctx.currentTime + .1 - fake * BD; step = Math.ceil(fake * 4); banco(); ctx.resume(); setInterval(tick, 25);
    } catch (e) { console.warn(e); ctx = null; }
  }
  const smp = k => { if (bufs[k]) return bufs[k]; const d = DSP.get(k), b = ctx.createBuffer(1, d.length, d.sr || DSP.SR); b.getChannelData(0).set(d); DSP.bank[k] = b.getChannelData(0); DSP.bank[k].sr = d.sr; return bufs[k] = b; }; // un'unica copia in memoria
  function hit(k, v, b, t) { const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = smp(k); g.gain.value = v; n.connect(g).connect(b); const T = Math.max(t, ctx.currentTime); n.start(T); if (b !== sfx) { live.push({ n, g, t: T }); n.onended = () => { live = live.filter(z => z.n !== n); }; } }
  // Il brano comincia quando comincia il mondo (o il boss), sempre in fase con le battute del gioco; dopo il finale cantato resta sul tema.
  let base = 0, era = '';
  function brano(i) {
    if (S.mode !== 'sad' && S.mode !== qui) { era = ''; return []; } if (!U) return DSP.score(i, S);
    const ora = S.mode + (S.boss ? '!' : '') + (S.song != null ? '#' : ''); if (ora !== era) { const f = i & -16; base = era === S.mode + '#' ? f - (DSP.tunes[qui].festa + 1) * 16 : f; era = ora; }
    return DSP.score(S.song != null ? i : i - base, S);
  }
  function play(i, t) {
    for (const [k, v, b, dt] of brano(i)) { const T = t + dt; hit(k, v, b === 'gtr' ? bus.gtrIn : bus[b], T); if (U && U.duck) { if (k === U.duck[0] && v > .6) { const D = Math.max(T, ctx.currentTime); duck.gain.setValueAtTime(U.duck[1], D); duck.gain.linearRampToValueAtTime(1, D + U.duck[2]); } } else if (k === 'kick' && v > .6) { duck.gain.setValueAtTime(.66, Math.max(T, ctx.currentTime)); duck.gain.linearRampToValueAtTime(1, Math.max(T, ctx.currentTime) + .16); } }
    if (!U) wah.frequency.setTargetAtTime([650, 1500, 2300, 1100][(i * 3 + (i >> 4)) % 4], t, .03);
  }
  function tick() { if (!ctx || ctx.state !== 'running') return; const now = ctx.currentTime; if (t0 + step * SD < now - .2) step = Math.ceil((now - t0) / SD); while (t0 + step * SD < now + .16) { play(step, t0 + step * SD); step++; } }
  const ramp = (p, v, d = .25) => { p.cancelScheduledValues(ctx.currentTime); p.setTargetAtTime(v, ctx.currentTime, d / 3); };
  // il banco del mondo: volumi, posizione, echi e stanza scritti in music.js (il funk usa i valori di casa)
  const vol = n => U && U[n] !== undefined ? U[n] : { gtr: 1.35, horn: 1.6, lead: 1.6 }[n] || bus[n].v, mg = () => (off ? .4 : .62) * (U ? U.g : 1);
  function banco() {
    const e = U ? U.eco : [3, .58, 1900]; wah.gain.value = U ? 0 : 13; music.gain.value = mg(); revG.gain.value = .55 * (U && U.rev || 1); Snd.del.delayTime.value = SD * e[0]; delLP.frequency.value = e[2]; delFB.gain.value = e[1];
    for (const n in bus) if (n !== 'gtrIn') { const b = bus[n]; if (!['gtr', 'horn', 'lead'].includes(n)) b.gain.value = vol(n); if (b.pan) b.pan.value = U && U.pan && U.pan[n] !== undefined ? U.pan[n] : b.pn; if (b.send) b.send.gain.value = U && U.send && U.send[n] !== undefined ? U.send[n] : n === 'vox' ? .16 : 0; } Snd.mix();
  }
  function volumi() { if (!ctx) return; const s = (p, v) => p.setTargetAtTime(v, ctx.currentTime, .02); s(volM.gain, V('musica')); s(sfx.gain, .55 * V('effetti')); s(Snd.vol.gain, Math.max(V('musica'), V('effetti'))); }
  /* Assaggio per i cursori: in pausa il gioco è sospeso, quindi suona in un contesto tutto suo e non sposta il tempo. */
  let pv = null; const ass = {};
  function prova(k) {
    if (muted) return; try { pv = pv || new (window.AudioContext || window.webkitAudioContext)(); pv.resume(); (ass.v || []).forEach(n => { try { n.stop(); } catch (e) { } }); ass.v = [];
      for (const [id, v, t] of k === 'musica' ? [['ep:64', .5, 0], ['ep:67', .5, 0], ['ep:71', .5, 0], ['ep:74', .5, .18], ['ep:76', .5, .36]] : [['snare', .6, 0], ['kick', .7, .14]]) { const d = ass[id] = ass[id] || (() => { const q = DSP.get(id), b = pv.createBuffer(1, q.length, q.sr || DSP.SR); b.getChannelData(0).set(q); return b; })(), n = pv.createBufferSource(), g = pv.createGain(); n.buffer = d; g.gain.value = v * .8 * V(k); n.connect(g).connect(pv.destination); n.start(pv.currentTime + .02 + t); ass.v.push(n); }
    } catch (e) { console.warn(e); }
  }
  if (window.Opz) Opz.quando(volumi);
  function osc(type, f, t, d, peak, o = {}) { const n = ctx.createOscillator(), g = ctx.createGain(); n.type = type; n.frequency.setValueAtTime(f, t); if (o.to) n.frequency.exponentialRampToValueAtTime(o.to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + (o.a || .005)); g.gain.exponentialRampToValueAtTime(.0001, t + d); let e = n; if (o.f) { e = ctx.createBiquadFilter(); e.type = o.ft || 'lowpass'; e.Q.value = o.q || 1; e.frequency.setValueAtTime(o.f, t); if (o.f2) e.frequency.exponentialRampToValueAtTime(o.f2, t + d); n.connect(e); } e.connect(g).connect(sfx); n.start(t); n.stop(t + d + .05); }
  function hiss(t, d, peak, f, ft, f2) { const n = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = noiseB; n.loop = true; q.type = ft; q.frequency.setValueAtTime(f, t); if (f2) q.frequency.exponentialRampToValueAtTime(f2, t + d); q.Q.value = 1; g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); n.connect(q).connect(g).connect(sfx); n.start(t, Math.random() * .8); n.stop(t + d + .02); }
  return {
    get BD() { return BD; }, get ctx() { return ctx; }, S, init,
    /* Cambia mondo: nuovo tempo, banco del mondo, e il brano riparte dalla prima battuta. Le note già in coda del brano vecchio si spengono. */
    tempo(id, bpm, form) {
      S.form = form;
      const T = DSP.tunes && DSP.tunes[id], nuovo = id !== qui; qui = id; U = T ? T.mix : null; BD = 60 / (T ? T.bpm * (bpm || 1) : bpm || DSP.BPM); SD = BD / 4; fake = 0; step = 0; base = 0; era = ''; if (nuovo) for (const k in bufs) delete bufs[k];
      if (!ctx) return; const c = ctx.currentTime, C = c + .06; t0 = c + .16;
      for (const z of live) { if (z.t < c + .01) { z.g.gain.cancelScheduledValues(c); z.g.gain.setValueAtTime(z.g.gain.value, c); z.g.gain.linearRampToValueAtTime(0, C); z.n.stop(C + .01); } else { z.g.gain.cancelScheduledValues(c); z.g.gain.value = 0; z.n.stop(z.t + .001); } }
      duck.gain.cancelScheduledValues(c); duck.gain.setValueAtTime(1, c); banco();
      const e = (U || { eco: [3, .58] }).eco, d = SD * e[0]; delOut.gain.cancelScheduledValues(c); delFB.gain.cancelScheduledValues(c); delOut.gain.setValueAtTime(0, c); delFB.gain.setValueAtTime(0, c); delOut.gain.setValueAtTime(.8, t0 + d * .9); delFB.gain.setValueAtTime(e[1], t0 + d * .9); // l'eco vecchia non entra nel mondo nuovo
    },
    beat() { return ctx && ctx.state === 'running' ? (ctx.currentTime - t0 - (ctx.outputLatency || 0)) / BD : fake; },
    adv(dt) { if (!ctx || ctx.state !== 'running') fake += dt / BD; else fake = (ctx.currentTime - t0) / BD; },
    // il groove apre gli strati: chitarra, fiati, solista
    mix() { if (!ctx) return; const l = S.level, all = S.boss || S.song != null; ramp(bus.gtr.gain, all || l >= 1 ? vol('gtr') : .0001); ramp(bus.horn.gain, all || l >= 2 ? vol('horn') : .0001); ramp(bus.lead.gain, all || l >= 3 ? vol('lead') : .0001); },
    muffle(on) { off = !!on; if (ctx) { ramp(tone.frequency, on ? 240 : 19000, .2); ramp(music.gain, mg(), .2); } },
    warm(v) { v.forEach((l, i) => DSP.sing(l, i, S.mode).forEach(n => DSP.get(n.k))); },
    sing(line, v, b0) { if (ctx) for (const n of DSP.sing(line, v, S.mode)) hit(n.k, .95, bus.vox, t0 + (b0 + n.t) * BD); },
    pause(p) { if (ctx) p ? ctx.suspend() : ctx.resume(); },
    mute() { muted = !muted; if (ctx) capo.gain.value = muted ? 0 : .9; dispatchEvent(new Event('ferry-muto')); return muted; }, get muto() { return muted; }, prova,
    fx(n, a0) { const a = a0 || 0;
      if (!ctx || ctx.state !== 'running' || S.quiet && n !== 'tamburo') return; const t = ctx.currentTime, W = DSP.tunes && DSP.tunes[qui], P = W ? W.fx : [76, 79, 81, 83, 86, 88, 91, 93, 95, 98, 100], FX = W && W.sfx || {}, ar = (L, v, d) => L.forEach((k, i) => hit(k, v, sfx, t + i * d));
      ({
        jump() { osc('sine', 210, t, .17, .45, { to: 560 }); hiss(t, .09, .13, 1400, 'bandpass', 3000); },
        slap() { if (FX.slap) { const [L, B] = FX.slap; hit(L[Math.random() * L.length | 0], .85, sfx, t); hiss(t, .12, .24, 1000, 'bandpass', 3800); if (a) ar(B, .7, .03); return; } hit(a ? 'bp:40' : 'bt:40', 1, sfx, t); hiss(t, .16, .35, 900, 'bandpass', 3800); if (a) { hit('bp:52', .7, sfx, t); osc('sine', hz(76), t, .3, .16, { to: hz(88) }); } },
        // il boss nel silenzio: ogni attacco è un colpo di batteria, e il giro lo fa chi gioca
        tamburo() { if (a >= 100) { hit('kick', 1, sfx, t); hit('crash', a >= 200 ? .9 : .3, sfx, t); return; } const [k, v] = ({ // ogni mondo ha i suoi pezzi di batteria
          dub: [['hat:c', 1.5], ['tb:h', 1], ['ghost', 1.4], ['tb:l', 1], ['kick', 1.1], ['hat:o', 1.2], ['tb:h', 1], ['snare', 1]], punk: [['kick', 1.1], ['snare', 1], ['kick', 1.1], ['kick', 1.1], ['snare', 1], ['hat:o', 1.3], ['snare', 1], ['crash', .7]],
          jazz: [['hat:r', 1.4], ['br:s', 1.3], ['hat:r', 1.3], ['ghost', 1.4], ['hat:r', 1.4], ['br:s', 1.3], ['kick', 1], ['hat:o', 1.1]], techno: [['kick', 1.1], ['hat:o', 1.2], ['clap', 1], ['hat:c', 1.5], ['kick', 1.1], ['zap:0', .8], ['clap', 1], ['hat:o', 1.2]],
          rap: [['bb:k', 1.1], ['hat:c', 1.5], ['bb:s', 1], ['scr:2', .8], ['bb:k', 1.1], ['bb:k', 1], ['bb:s', 1], ['scr:3', .8]],
          opera: [['tm:43', 1], ['snare', .9], ['tm:43', 1], ['ghost', 1.4], ['tm:43', 1], ['snare', .9], ['kick', 1.1], ['crash', .6]] }[qui] || [['hat:c', 1.5], ['hat:c', 1.3], ['snare', 1], ['hat:o', 1.2], ['kick', 1.1], ['hat:c', 1.4], ['snare', 1], ['conga:l', 1.1]])[a % 8]; hit(k, v, sfx, t); },
        note() { const m = P[a % P.length]; osc('sine', hz(m), t, .32, .26); osc('sine', hz(m) * 2.76, t, .13, .1); osc('sine', hz(m + 7), t + .05, .3, .12); },
        page() { if (FX.page) return ar(FX.page, .55, .07); [64, 67, 71, 74, 78, 83].forEach((m, i) => hit('ep:' + m, .5, sfx, t + i * .06)); },
        hurt() { osc('sawtooth', 300, t, .32, .4, { to: 60, f: 1500, f2: 200 }); hiss(t, .14, .5, 700, 'bandpass'); },
        bounce() { osc('sine', 80, t, .4, .95, { to: a ? 330 : 220 }); hit('kick', .6, sfx, t); },
        pop() { osc('sine', 280, t, .1, .8, { to: 1000 }); hiss(t, .06, .6, 1700, 'bandpass'); },
        on() { hit('gx:0', 1, sfx, t); osc('sawtooth', 70, t + .03, .55, .3, { to: 640, f: 300, f2: 6000, q: 4 }); hiss(t + .05, .5, .22, 400, 'bandpass', 7000); hit('crash', .5, sfx, t + .1); },
        off() { hit('gx:1', 1, sfx, t); osc('sawtooth', 420, t + .02, .45, .3, { to: 34, f: 2600, f2: 120, q: 3 }); },
        cp() { if (FX.page) { ar(FX.page.slice(0, 4), .5, .08); hit(FX.cp, .6, sfx, t + .32); return; } ['64', '67', '71', '76'].forEach((m, i) => hit('ep:' + (+m + 12), .5, sfx, t + i * .07)); hit('hn:67,71,76/.3/s', .5, sfx, t + .28); },
        acuto() { hit('so:a/86/1.8/7', .7, sfx, t); osc('sine', hz(98), t + .1, .9, .1, { a: .2 }); },
        glass() { hiss(t, .07, 1.3, 3600, 'highpass'); for (let i = 0; i < 12; i++) osc('sine', 1900 + Math.random() * 5200, t + Math.random() ** 2 * .35, .12 + Math.random() * .3, .2); hiss(t + .02, .5, .7, 6200, 'highpass'); },
        rip() { for (let i = 0; i < 7; i++) hiss(t + i * .026 + Math.random() * .012, .07, 1.3 + Math.random() * .7, 1000 + i * 380, 'bandpass', 2600 + i * 500); hiss(t, .3, .7, 2600, 'highpass'); },
        gong() { [[1, .5, 1.9], [2.02, .3, 1.5], [2.74, .22, 1.1], [3.76, .16, .8], [5.1, .1, .5]].forEach(([k, v, d]) => osc('sine', hz(a ? 59 : 52) * k, t, d, v, { a: .004 })); hiss(t, .05, .5, 1800, 'bandpass'); },
        rec() { osc('square', 440, t, .08, .28, { f: 2400 }); osc('square', 880, t + .09, .16, .28, { f: 3000 }); hit('tk:1', .8, sfx, t); },
        chord() { giri = a0 === undefined ? giri + 1 : a; const V = FX.chord && FX.chord[giri % 3]; if (V) ar(V, .5, .018); hiss(t, .2, .1, 600, 'bandpass', 2400); }, // a = variante 0..2
        echo() { const m = P[2 + (Math.random() * 4 | 0)]; [0, 1, 2].forEach(i => { const q = t + i * SD * 1.5; osc('triangle', hz(m - 12), q, .18, .5 / (i + 1), { to: hz(m - 17), f: 1500 - i * 420 }); hiss(q, .07, .16 / (i + 1), 1500 - i * 350, 'bandpass'); }); }, // la copia-eco di Ferry nel dub
        boom() { osc('sine', 100, t, .6, 1, { to: 26 }); hiss(t, .4, .8, 500, 'lowpass', 60); },
        shh() { hiss(t, .8, .7, 5200, 'highpass'); },
        talk() { const v = 'aeiou'[Math.random() * 5 | 0]; hit(`vox:${v}/${a ? 38 : 57 + (Math.random() * 3 | 0) * 2}/0.08/`, .22, sfx, t); },
      })[n]();
    },
  };
})();
