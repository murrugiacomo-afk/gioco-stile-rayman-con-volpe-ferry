'use strict';
/* Il fonico: mette in fila la partitura di dsp.js, la mixa con riverbero, eco e wah, e detta il tempo al gioco. */
const Snd = (() => {
  let BD = 60 / DSP.BPM, SD = BD / 4, del;
  const S = { mode: 'none', level: 0, boss: false, song: null }, bus = {}, bufs = {};
  let ctx, out, tone, music, sfx, duck, wah, noiseB, t0 = 0, step = 0, muted = false, fake = 0; const hz = m => 440 * 2 ** ((m - 69) / 12);
  const G = (v, ...to) => { const g = ctx.createGain(); g.gain.value = v; to.forEach(t => g.connect(t)); return g; };
  function init() {
    if (ctx) { ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      Snd.vol = G(muted ? 0 : .9, ctx.destination);
      out = ctx.createDynamicsCompressor(); out.threshold.value = -13; out.ratio.value = 3.2; out.attack.value = .012; out.release.value = .16; out.connect(Snd.vol);
      tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 19000; tone.connect(out);
      const sat = ctx.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(x * 1.5) / Math.tanh(1.5); } sat.curve = cv; sat.connect(tone); music = G(.62, sat);
      // stanza: riverbero generato
      const ir = ctx.createBuffer(2, ctx.sampleRate * 1.7 | 0, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < d.length; i++) { const t = i / ctx.sampleRate; l += ((Math.random() * 2 - 1) - l) * (.75 - .33 * t); d[i] = l * Math.exp(-t * 4.2) * (t < .012 ? 0 : 1); } }
      const rev = ctx.createConvolver(); rev.buffer = ir; rev.connect(G(.55, music));
      del = ctx.createDelay(2); const fb = ctx.createGain(), lp = ctx.createBiquadFilter(); del.delayTime.value = SD * 3; fb.gain.value = .58; lp.type = 'lowpass'; lp.frequency.value = 1900; del.connect(lp).connect(fb).connect(del); lp.connect(G(.8, music));
      duck = G(1, music);                                           // la cassa fa respirare il resto
      const B = (n, v, pan, r, dest = duck) => { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (p.pan) p.pan.value = pan; p.connect(dest); if (r) p.connect(G(r, rev)); bus[n] = G(v, p); bus[n].v = v; };
      B('drum', .95, 0, .1, music); B('bass', .6, 0, 0); B('keys', 1.35, -.28, .35); B('horn', .0001, .3, .34); B('lead', .0001, -.06, .3); B('pad', 1.5, .1, .5); B('amb', .8, 0, 0, music); B('echo', 1.2, .15, .3); bus.echo.connect(del); B('vox', 1, 0, .3); bus.vox.connect(G(.16, del));
      B('gtr', .0001, -.4, .14); const gm = G(1); wah = ctx.createBiquadFilter(); wah.type = 'peaking'; wah.Q.value = 2.2; wah.gain.value = 13; wah.frequency.value = 1200; gm.connect(wah).connect(bus.gtr); bus.gtrIn = gm;
      sfx = G(.55, out); sfx.connect(G(.18, rev));
      noiseB = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); noiseB.getChannelData(0).set(DSP.noise(ctx.sampleRate / DSP.SR + .01).subarray(0, ctx.sampleRate));
      t0 = ctx.currentTime + .1 - fake * BD; step = Math.ceil(fake * 4); ctx.resume(); setInterval(tick, 25);
    } catch (e) { console.warn(e); ctx = null; }
  }
  /** Cambia velocità senza perdere il conto dei battiti. */
  function tempo(bpm) {
    if (bpm === DSP.BPM) return;
    const now = ctx ? (ctx.currentTime - t0) / BD : 0;
    DSP.tempo(bpm); BD = 60 / bpm; SD = BD / 4;
    if (ctx) { t0 = ctx.currentTime - now * BD; step = Math.ceil(now * 4); del.delayTime.value = SD * 3; }
  }
  const smp = k => { if (bufs[k]) return bufs[k]; const d = DSP.get(k), b = ctx.createBuffer(1, d.length, DSP.SR); b.getChannelData(0).set(d); return bufs[k] = b; };
  function hit(k, v, b, t) { const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = smp(k); g.gain.value = v; n.connect(g).connect(b); n.start(Math.max(t, ctx.currentTime)); }
  function play(i, t) {
    for (const [k, v, b, dt] of DSP.score(i, S)) { const T = t + dt; hit(k, v, b === 'gtr' ? bus.gtrIn : bus[b], T); if (k === 'kick' && v > .6) { duck.gain.setValueAtTime(.66, Math.max(T, ctx.currentTime)); duck.gain.linearRampToValueAtTime(1, Math.max(T, ctx.currentTime) + .16); } }
    wah.frequency.setTargetAtTime([650, 1500, 2300, 1100][(i * 3 + (i >> 4)) % 4], t, .03);
  }
  function tick() { if (!ctx || ctx.state !== 'running') return; const now = ctx.currentTime; if (t0 + step * SD < now - .2) step = Math.ceil((now - t0) / SD); while (t0 + step * SD < now + .16) { play(step, t0 + step * SD); step++; } }
  const ramp = (p, v, d = .25) => { p.cancelScheduledValues(ctx.currentTime); p.setTargetAtTime(v, ctx.currentTime, d / 3); };
  function osc(type, f, t, d, peak, o = {}) { const n = ctx.createOscillator(), g = ctx.createGain(); n.type = type; n.frequency.setValueAtTime(f, t); if (o.to) n.frequency.exponentialRampToValueAtTime(o.to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + (o.a || .005)); g.gain.exponentialRampToValueAtTime(.0001, t + d); let e = n; if (o.f) { e = ctx.createBiquadFilter(); e.type = o.ft || 'lowpass'; e.Q.value = o.q || 1; e.frequency.setValueAtTime(o.f, t); if (o.f2) e.frequency.exponentialRampToValueAtTime(o.f2, t + d); n.connect(e); } e.connect(g).connect(sfx); n.start(t); n.stop(t + d + .05); }
  function hiss(t, d, peak, f, ft, f2) { const n = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = noiseB; n.loop = true; q.type = ft; q.frequency.setValueAtTime(f, t); if (f2) q.frequency.exponentialRampToValueAtTime(f2, t + d); q.Q.value = 1; g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); n.connect(q).connect(g).connect(sfx); n.start(t, Math.random() * .8); n.stop(t + d + .02); }
  return {
    get BD() { return BD; }, S, init, tempo,
    beat() { return ctx && ctx.state === 'running' ? (ctx.currentTime - t0 - (ctx.outputLatency || 0)) / BD : fake; },
    adv(dt) { if (!ctx || ctx.state !== 'running') fake += dt / BD; else fake = (ctx.currentTime - t0) / BD; },
    // il groove apre gli strati: chitarra, fiati, solista
    mix() { if (!ctx) return; const l = S.level, all = S.boss || S.song != null; ramp(bus.gtr.gain, all || l >= 1 ? 1.35 : .0001); ramp(bus.horn.gain, all || l >= 2 ? 1.6 : .0001); ramp(bus.lead.gain, all || l >= 3 ? 1.6 : .0001); },
    muffle(on) { if (ctx) { ramp(tone.frequency, on ? 240 : 19000, .2); ramp(music.gain, on ? .4 : .62, .2); } },
    warm(v) { v.forEach((l, i) => DSP.sing(l, i).forEach(n => DSP.get(n.k))); },
    sing(line, v, b0) { if (ctx) for (const n of DSP.sing(line, v)) hit(n.k, .95, bus.vox, t0 + (b0 + n.t) * BD); },
    pause(p) { if (ctx) p ? ctx.suspend() : ctx.resume(); },
    mute() { muted = !muted; if (ctx) Snd.vol.gain.value = muted ? 0 : .9; return muted; },
    fx(n, a = 0) {
      if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime, P = [76, 79, 81, 83, 86, 88, 91, 93, 95, 98, 100];
      ({
        jump() { osc('sine', 210, t, .17, .45, { to: 560 }); hiss(t, .09, .13, 1400, 'bandpass', 3000); },
        slap() { hit(a ? 'bp:40' : 'bt:40', 1, sfx, t); hiss(t, .16, .35, 900, 'bandpass', 3800); if (a) { hit('bp:52', .7, sfx, t); osc('sine', hz(76), t, .3, .16, { to: hz(88) }); } },
        note() { const m = P[a % P.length]; osc('sine', hz(m), t, .32, .26); osc('sine', hz(m) * 2.76, t, .13, .1); osc('sine', hz(m + 7), t + .05, .3, .12); },
        page() { [64, 67, 71, 74, 78, 83].forEach((m, i) => hit('ep:' + m, .5, sfx, t + i * .06)); },
        hurt() { osc('sawtooth', 300, t, .32, .4, { to: 60, f: 1500, f2: 200 }); hiss(t, .14, .5, 700, 'bandpass'); },
        bounce() { osc('sine', 80, t, .4, .95, { to: a ? 330 : 220 }); hit('kick', .6, sfx, t); },
        pop() { osc('sine', 280, t, .1, .8, { to: 1000 }); hiss(t, .06, .6, 1700, 'bandpass'); },
        on() { hit('gx:0', 1, sfx, t); osc('sawtooth', 70, t + .03, .55, .3, { to: 640, f: 300, f2: 6000, q: 4 }); hiss(t + .05, .5, .22, 400, 'bandpass', 7000); hit('crash', .5, sfx, t + .1); },
        off() { hit('gx:1', 1, sfx, t); osc('sawtooth', 420, t + .02, .45, .3, { to: 34, f: 2600, f2: 120, q: 3 }); },
        cp() { ['64', '67', '71', '76'].forEach((m, i) => hit('ep:' + (+m + 12), .5, sfx, t + i * .07)); hit('hn:67,71,76/.3/s', .5, sfx, t + .28); },
        boom() { osc('sine', 100, t, .6, 1, { to: 26 }); hiss(t, .4, .8, 500, 'lowpass', 60); },
        shh() { hiss(t, .8, .7, 5200, 'highpass'); },
        talk() { const v = 'aeiou'[Math.random() * 5 | 0]; hit(`vox:${v}/${a ? 38 : 57 + (Math.random() * 3 | 0) * 2}/0.08/`, .22, sfx, t); },
      })[n]();
    },
  };
})();
