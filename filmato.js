'use strict';
/* Il filmato d'apertura: il nastro lasciato da mamma e papà. Disegnato su tela, a tempo con le voci (voci.js). */
const Film = (() => {
  const TXT = [
    ['Mamma', 'È acceso? Sì. Ferry, amore. Se senti questo nastro, noi siamo già partiti.'],
    ['Papà', 'Volevamo svegliarti. Ma dormivi con le scarpe addosso.'],
    ['Mamma', 'Il Silenzio sta entrando in città. Si prende le canzoni, una alla volta.'],
    ['Papà', 'Noi portiamo via la musica, prima che la spenga.'],
    ['Papà', 'Non avere paura, volpino. Quando non senti più niente... canta tu.'],
    ['Mamma', 'E allacciati le scarpe.'],
    ['Mamma', 'Ti vogliamo bene, Ferry. Ti vogliamo...'],
  ], DUR = window.VOCI ? VOCI.dur : TXT.map(l => 1 + l[1].length * .065), GAP = [1.6, .8, 1, .8, 1.1, .9, .7];
  const AT = []; { let t = 0; DUR.forEach((d, i) => { t += GAP[i]; AT.push(t); t += d; }); }
  const end = i => AT[i] + DUR[i], CUT = end(6), CH = [0, AT[1] - .45, AT[3] - .45, AT[5] - .5, CUT, CUT + 1.5, CUT + 7.4]; // cambi di scena
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, R = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  let giro = 0, box, cv, c, sub, who, W, H, t, t0, ac, g, src = [], done, run = false, still = false, raf;

  /* ---- pennello ---- */
  const INK = '#150a26', path = (P, close = 1) => { c.beginPath(); P.forEach((p, i) => !i ? c.moveTo(p[0], p[1]) : p.length === 2 ? c.lineTo(p[0], p[1]) : p.length === 4 ? c.quadraticCurveTo(...p) : c.bezierCurveTo(...p)); if (close) c.closePath(); };
  const fill = (P, f, lw = 3) => { path(P); c.fillStyle = f; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.stroke(); } };
  const grad = (x0, y0, x1, y1, ...s) => { const q = c.createLinearGradient(x0, y0, x1, y1); s.forEach((k, i) => q.addColorStop(i / (s.length - 1), k)); return q; };
  const glow = (x, y, r, col, a = 1) => { const q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'transparent'); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
  const at = (x, y, s, r, f) => { c.save(); c.translate(x, y); c.rotate(r || 0); c.scale(s, Math.abs(s)); f(); c.restore(); };

  /* la famiglia: fotogrammi dei modelli veri (foto.js). Piedi in x,y; u = pixel per unita' del modello */
  const PIC = {}, pic = src => { let i = PIC[src]; if (!i) { i = PIC[src] = new Image(); i.src = src; } return i; };
  const volpe = (nome, x, y, u, o = {}) => at(x, y, u, still ? 0 : Math.sin(t * .9 + (o.k || 0)) * (o.w === undefined ? .006 : o.w), () => {
    const F = FOTO[nome], z = still ? 0 : (t * .7 + (o.k || 0)) % 3.1 < .09, m = o.talk ? Math.abs(Math.sin(t * 13) + Math.sin(t * 8.3)) : 0, P = F[5] || {}, put = q => { const i = pic(q[0]); if (i.complete && i.naturalWidth) c.drawImage(i, q[1], q[2], q[3], q[4]); };
    if (!o.w) c.scale(1, 1 + (still ? 0 : Math.sin(t * 2 + (o.k || 0)) * .004)); put(F); if (P.b && m > (P.a ? 1.1 : .8)) put(P.b); else if (P.a && m > .4) put(P.a); if (P.z && (z || o.shut)) put(P.z); });
  /* le scene: dipinte coi materiali 3D del gioco (film/*.webp), con una sovrabbondanza di 100 px per lato */
  const SET = {}, NOMI = ['cassetta', 'rocchetto', 'cucina', 'tavolo', 'tetti', 'silenzio', 'strada', 'lampione1', 'lampione0', 'sfocato', 'notte', 'tavolon'], img = n => SET[n] || (SET[n] = pic('film/' + n + '.webp')), ok = i => i.complete && i.naturalWidth;
  const put = (n, x, y, w, h) => { const i = img(n); if (ok(i)) c.drawImage(i, x, y, w, h || w * i.naturalHeight / i.naturalWidth); }, tavola = n => put(n, -100, -56.5, 1800, 1013);
  const silenzio = (x, y, s, a) => { if (a <= 0) return; const w = k => still ? 0 : Math.sin(t * 1.3 + k); c.save(); c.globalAlpha *= a; glow(x, y, 430 * s, '#8a3cf0', .55); at(x, y + w(0) * 8, s, w(1) * .025, () => { put('silenzio', -400, -330, 800); c.globalAlpha *= .8; put('silenzio', -400, -330, 800); }); c.restore(); };
  function pioggia(n, a, x0 = -100, x1 = 1700, y1 = 900) { if (still) return; c.lineWidth = 2; c.strokeStyle = `rgba(190,205,255,${a})`; c.beginPath(); for (let i = 0; i < n; i++) { const s = 900 + R(i) * 500, y = (R(i + 7) * 1000 + t * s) % (y1 + 60) - 40, x = x0 + R(i + 3) * (x1 - x0) - y * .12; c.moveTo(x, y); c.lineTo(x - 4, y + 26); } c.stroke(); }
  /* polvere nella luce */
  const polvere = (n, x, y, w, h, col, a) => { if (still) return; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = col; for (let i = 0; i < n; i++) { const q = (R(i) + t * .018 * (.5 + R(i + 4))) % 1; c.globalAlpha = a * Math.sin(q * Math.PI) * (.4 + .6 * Math.sin(t * 1.3 + i) ** 2); c.beginPath(); c.arc(x + R(i + 9) * w + Math.sin(t * .4 + i) * 16, y + h * (1 - q), 1.4 + R(i + 2) * 2.4, 0, 7); c.fill(); } c.restore(); };
  const buio = (a, x0 = -200, w = 2000) => { c.fillStyle = `rgba(4,2,10,${a})`; c.fillRect(x0, -100, w, 1100); };
  const giri = (x, y, s, v) => { for (const k of [-1, 1]) at(x + k * 20.5 * s, y, s * .42, still ? 0 : -v, () => put('rocchetto', -30, -30, 60, 60)); };
  const FIN = [536, 118, 598, 436]; // la finestra della cucina
  const vetro = f => { c.save(); c.beginPath(); c.rect(...FIN); c.clip(); f(); c.restore(); };

  const SCENE = [
    () => { // il nastro, da vicino: la mano di mamma ci ha scritto sopra
      const k = 1.02 + (still ? 0 : t * .011); c.save(); c.translate(800, 440); c.scale(k, k); c.translate(-800, -440); tavola('cassetta');
      at(790, 440, 1.524, -.075, () => { c.save(); c.beginPath(); c.roundRect ? c.roundRect(-131, -27, 262, 78, 38) : c.rect(-131, -27, 262, 78); c.clip(); for (const q of [-1, 1]) { c.fillStyle = '#5a3020'; c.beginPath(); c.arc(q * 78, 12, q < 0 ? 47 - t * .5 : 30 + t * .5, 0, 7); c.fill(); c.strokeStyle = '#7a4630'; c.lineWidth = 1; for (let r = 24; r < 44; r += 5) if (r < (q < 0 ? 46 : 30)) { c.beginPath(); c.arc(q * 78, 12, r, 0, 7); c.stroke(); } } c.restore(); for (const q of [-1, 1]) at(q * 78, 12, .78, still ? 0 : -t * 1.9, () => put('rocchetto', -30, -30, 60, 60)); });
      c.restore(); glow(1330, 60, 760, '#ffb060', .3); polvere(34, 500, 40, 1100, 800, '#ffe0a8', .8); const l = still ? 0 : ss(2.2, 4.4, t) * (1 - ss(4.4, 5.6, t)); glow(420 + t * 130, 300, 300, '#fff0d0', l * .22);
    },
    () => { // la cucina, di notte; fuori arriva il Silenzio
      const u = t - CH[1], T = CH[2] - CH[1], sil = ss(AT[2], end(2) + .6, t), k = 1 + (still ? .03 : .07 * ss(0, T, u)); c.save(); c.translate(800, 480); c.scale(k, k); c.translate(-800, -480);
      vetro(() => { put('tetti', 470 - u * 3, 60, 760); buio(sil * .5); silenzio(742, 300, .62, sil); pioggia(60, .35, 520, 1240, 600); glow(1000, 200, 300, '#8aa0ff', .18 * (1 - sil)); }); tavola('cucina');
      const b2 = t > AT[2] - .3; volpe(b2 ? 'm1' : 'm0', 600, 905, 4.1, { k: 1, talk: t > AT[2] && t < end(2) }); volpe(b2 ? 'p1' : 'p0', 1010, 915, 4.1, { k: 2.2, talk: t > AT[1] && t < end(1) });
      tavola('tavolo'); giri(800, 638, 1.05, t * 2); { const r = .55 + .45 * (still ? 1 : Math.sin(t * 4) ** 2); glow(764, 596, 46, '#ff4a3c', r); }
      if (!still) { c.save(); c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = (t * .28 + i / 3) % 1; c.strokeStyle = `rgba(255,235,215,${Math.sin(q * Math.PI) * .2})`; c.lineWidth = 7 + q * 9; path([[470 + Math.sin(t + i) * 5, 640 - q * 70], [482 + Math.sin(t * 1.4 + i) * 14, 618 - q * 80, 466 + Math.sin(t + i * 2) * 16, 596 - q * 90]], 0); c.stroke(); } c.restore(); }
      const f = 1 - sil * .5 * (still ? .5 : .55 + .45 * Math.sin(t * 23) * Math.sin(t * 7.3)); glow(345, 265, 620, '#ffa850', .42 * f); polvere(26, 120, 200, 800, 480, '#ffd890', .8); c.restore(); buio(.22 * (1 - f) * 2);
    },
    () => { // via, sotto la pioggia; i lampioni si spengono uno a uno
      const u = t - CH[2], T = CH[3] - CH[2], m = still ? 90 : u * 30; put('strada', -70 - m, -56, 2070); const Y = 716;
      for (let i = 0; i < 6; i++) { const x = 150 + i * 330 - m, on = 1 - ss(i * T * .17 - .2, i * T * .17 + .1, u), fl = on > 0 && on < 1 && !still ? .5 + .5 * Math.sin(t * 60) : 1; put('lampione' + (on > .5 ? 1 : 0), x - 53, Y - 384, 106); if (on > 0) { glow(x, Y - 332, 300, '#ffb04a', on * .85 * fl); c.save(); c.translate(x, Y + 12); c.scale(1, .22); glow(0, 0, 300, '#ffa850', on * .6 * fl); c.restore(); } }
      const X = 640 + (still ? 60 : u * 24), passo = k => (Math.floor((still ? .6 : u * 6.2 + k) / 6.2832 * 8) % 8 + 8) % 8; c.save(); for (const x of [X - 30, X + 150]) { c.fillStyle = 'rgba(4,2,14,.5)'; c.beginPath(); c.ellipse(x, Y + 10, 92, 13, 0, 0, 7); c.fill(); } c.restore();
      volpe('pw' + passo(0), X + 150, Y + 8, 2.45, { w: 0, talk: t > AT[3] && t < end(3) || t > AT[4] && t < end(4) }); volpe('mw' + passo(.9), X - 30, Y + 8, 2.45, { w: 0 });
      { const y = Y - 58 + (still ? 0 : Math.sin(u * 12.4) * 3), x = X + 200; c.save(); c.beginPath(); c.rect(x - 70, y - 90, 140, 92); c.clip(); const i = img('tavolo'), q = ok(i) ? i.naturalWidth / 1800 : 1; if (ok(i)) c.drawImage(i, 794 * q, 630 * q, 212 * q, 124 * q, x - 62, y - 72, 124, 73); c.restore(); glow(x, y - 30, 130, '#ffb04a', .5); }
      const n = still ? 0 : u; for (let i = 0; i < 4; i++) { const q = (n * .45 + i / 4) % 1; c.save(); c.globalAlpha = Math.sin(q * Math.PI); c.fillStyle = '#ffe07a'; c.shadowColor = '#ffb04a'; c.shadowBlur = 14; c.font = '46px serif'; c.fillText('♪♫'[i % 2], X + 200 - q * 40 + Math.sin(q * 7 + i) * 18, Y - 150 - q * 170); c.restore(); }
      const S = -260 + ss(0, T, u) * 720, q = c.createLinearGradient(S - 200, 0, S + 330, 0); q.addColorStop(0, '#04020a'); q.addColorStop(.5, '#04020ad0'); q.addColorStop(1, '#04020a00'); c.fillStyle = q; c.fillRect(-200, -100, S + 560, 1100); silenzio(S - 40, 370, 1.05, ss(T * .36, T * .8, u)); pioggia(150, .38);
    },
    () => { // si voltano un'ultima volta
      const u = t - CH[3], k = 1 + (still ? 0 : u * .022); put('sfocato', -180 - (still ? 0 : u * 9), -150, 2000); glow(1120, 260, 900, '#ff9a70', .42); glow(300, 700, 700, '#6a50e0', .3); c.save(); c.translate(800, 450); c.scale(k, k); c.translate(-800, -450);
      const cut = t > CUT - .12 && !still ? Math.sin(t * 90) * 14 : 0; volpe('p2', 1090 + cut, 1240, 7.4, { k: 2.2, shut: t > AT[6] }); volpe('m2', 520 - cut, 1240, 7.4, { k: 1, talk: t > AT[5] && t < end(5) || t > AT[6] }); c.restore(); pioggia(90, .3);
      const d = ss(AT[6], CUT, t); buio(d * .45); for (const s of [-1, 1]) { const x = s < 0 ? -200 : 1800; c.fillStyle = grad(x, 0, x - s * (200 + d * 720), 0, '#04020a', '#04020a00'); c.fillRect(-200, -100, 2000, 1100); }
    },
    () => { c.fillStyle = '#04020a'; c.fillRect(-200, -100, 2000, 1100); },
    () => { // tre giorni dopo: la stessa cucina, spenta. Ferry da solo col registratore fermo
      const u = t - CH[5], k = 1 + (still ? .02 : .05 * ss(0, 6, u)); c.save(); c.translate(820, 420); c.scale(k, k); c.translate(-820, -420); c.translate(0, -96); vetro(() => { put('tetti', 470, 60, 760); buio(.25); pioggia(50, .4, 500, 1250, 600); }); tavola('notte');
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .2; c.fillStyle = grad(900, 400, 560, 1000, '#9ab0ff', '#9ab0ff00'); path([[590, 545], [1080, 545], [900, 1000], [280, 1000]]); c.fill(); c.restore();
      const up = ss(3.4, 4.3, u), f = up > .5 ? 'f2' : u > 2 && u < 3 ? 'f1' : 'f0'; c.fillStyle = 'rgba(2,1,12,.5)'; c.beginPath(); c.ellipse(720, 898, 170, 17, 0, 0, 7); c.fill(); volpe(f, 700, 900, 4.9, { k: .4 }); tavola('tavolon'); giri(1035, 634, .92, 0); polvere(30, 420, 300, 700, 600, '#b8c8ff', .7); c.restore();
      c.save(); c.globalAlpha = ss(.3, 1, u) * (1 - ss(2.6, 3.3, u)); c.fillStyle = '#f3e3c6'; c.shadowColor = '#04020a'; c.shadowBlur = 18; c.font = '58px Shrikhand,serif'; c.textAlign = 'left'; c.fillText('Tre giorni dopo', W > H ? 130 : 440, W > H ? 250 : 190); c.restore();
    },
  ];

  function draw() {
    let i = 0; while (i < 5 && t >= CH[i + 1]) i++; const alto = W < H, k = alto ? W / (i === 3 ? 1190 : 1010) : Math.max(W / 1600, H / 900), fx = (alto ? [.49, .5, .3, .78, .5, .5] : [.49, .5, .56, .5, .5, .5])[i]; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#04020a'; c.fillRect(0, 0, W, H); const Yc = alto ? H * .41 : H * .455, hb = alto ? Math.min(H * .29, 395 * k) : H; c.save(); c.beginPath(); c.rect(0, Yc - hb, W, hb * 2); c.clip(); c.setTransform(k, 0, 0, k, (W - 1600 * k) * fx, Yc - 450 * k); c.globalAlpha = 1; SCENE[i](); c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0); const a = i === 4 ? 0 : Math.max(i ? 0 : 1 - ss(.3, 1.3, t), 1 - ss(0, .45, t - CH[i]), i === 3 ? 0 : ss(CH[i + 1] - .4, CH[i + 1], t)); c.fillStyle = `rgba(4,2,10,${a})`; c.fillRect(0, 0, W, H);
    const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.hypot(W, H) * .56); v.addColorStop(0, '#04020a00'); v.addColorStop(1, '#04020ab0'); c.fillStyle = v; c.fillRect(0, 0, W, H); if (W > H) { c.fillStyle = '#04020a'; c.fillRect(0, 0, W, H * .06); c.fillRect(0, H * .85, W, H * .15); }
    const l = TXT.findIndex((_, j) => t >= AT[j] - .05 && t < end(j) + .45); if (l !== +sub.dataset.l) { sub.dataset.l = l; who.textContent = l < 0 ? '' : TXT[l][0]; sub.lastChild.textContent = l < 0 ? '' : TXT[l][1]; sub.style.opacity = l < 0 ? 0 : 1; }
  }

  /* ---- suono: nastro, pioggia, carillon ---- */
  async function audio() {
    ac = Snd.ctx; if (!ac) return; const T0 = t0 = ac.currentTime + .15, m = g = ac.createGain(); m.connect(Snd.vol); const keep = n => (src.push(n), n);
    const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const noise = (f, q, type, env) => { const n = keep(ac.createBufferSource()), b = ac.createBiquadFilter(), v = ac.createGain(); n.buffer = nb; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.value = 0; env.forEach(([a, x], i) => i ? v.gain.linearRampToValueAtTime(x, T0 + a) : v.gain.setValueAtTime(x, T0 + a)); n.connect(b).connect(v).connect(m); n.start(T0); n.stop(T0 + CH[6]); };
    noise(5200, .5, 'bandpass', [[0, 0], [.55, 0], [.6, .035], [CUT, .035], [CUT + .03, 0]]); noise(1500, .3, 'lowpass', [[0, 0], [CH[1], 0], [CH[1] + 1, .05], [CH[2] + .5, .11], [CUT, .11], [CUT + .03, 0], [CH[5], 0], [CH[5] + 1, .05], [CH[6] - .3, .05], [CH[6], 0]]);
    const tone = (f, a, l, v, type = 'sine', to) => { const o = keep(ac.createOscillator()), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, T0 + a); if (to) o.frequency.exponentialRampToValueAtTime(to, T0 + a + l); e.gain.setValueAtTime(0, T0 + a); e.gain.linearRampToValueAtTime(v, T0 + a + .008); e.gain.exponentialRampToValueAtTime(.0001, T0 + a + l); o.connect(e).connect(m); o.start(T0 + a); o.stop(T0 + a + l + .05); };
    const clic = a => { tone(170, a, .07, .5, 'square', 60); tone(2300, a, .02, .12, 'square'); }; clic(.5); clic(CUT + 1.62); clic(CH[5] + 2.3); tone(420, CUT - .1, .35, .1, 'sawtooth', 40);
    const N = [69, 72, 76, 74, 72, 67, 69, 0, 65, 69, 72, 71, 67, 64, 69, 0], st = .62; for (let a = 1.4, i = 0; a < CUT - .4; a += st, i++) { const n = N[i % 16]; if (n) { const f = 440 * 2 ** ((n - 69) / 12) * (1 + Math.sin(i) * .002); tone(f * 2, a, 1.5, .045); tone(f * 6.01, a, .3, .008); } if (i % 8 === 0) for (const q of [[45, 52, 60], [41, 48, 57]][i / 8 & 1]) tone(440 * 2 ** ((q - 69) / 12), a, 4.6, .035, 'triangle'); } // melodia nostra, da carillon
    if (window.VOCI) VOCI.mp3.forEach(async (b, i) => { try { const buf = await ac.decodeAudioData(Uint8Array.from(atob(b), x => x.charCodeAt(0)).buffer); if (!run || g !== m) return; const n = keep(ac.createBufferSource()), v = ac.createGain(); v.gain.value = 1.15; n.buffer = buf; n.connect(v).connect(m); const w = T0 + AT[i], late = ac.currentTime - w; late > 0 ? n.start(0, late) : n.start(w); } catch (e) { console.warn(e); } });
  }

  const size = () => { const q = Math.min(2, devicePixelRatio || 1, 1920 / innerWidth); W = cv.width = innerWidth * q | 0; H = cv.height = innerHeight * q | 0; };
  const now = () => ac && ac.state === 'running' ? ac.currentTime - t0 : t;
  let lastMs = 0; function loop(ms) { if (!run) return; const dt = Math.min(.1, (ms - lastMs) / 1000 || 0); lastMs = ms; if (!document.hidden) { t = Math.max(0, ac && ac.state === 'running' ? now() : t + dt); if (t >= CH[6]) return stop(); draw(); } raf = requestAnimationFrame(loop); }
  function key(e) { if (e.repeat) return; if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); stop(); } else e.stopPropagation(); }
  const vis = () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); };
  function stop() { if (!run) return; run = false; cancelAnimationFrame(raf); removeEventListener('keydown', key, true); removeEventListener('resize', size); document.removeEventListener('visibilitychange', vis); if (g) { g.gain.setTargetAtTime(0, ac.currentTime, .03); const s = src; setTimeout(() => s.forEach(n => { try { n.stop(); } catch (e) { } }), 200); } src = []; g = null; box.hidden = true; const f = done; done = null; f && f(); }
  function play(cb, calm) {
    if (run) return; box = document.getElementById('film'); cv = box.firstElementChild; sub = document.getElementById('filmT'); who = sub.firstElementChild; c = cv.getContext('2d'); sub.dataset.l = -1; sub.lastChild.textContent = who.textContent = ''; done = cb; still = !!calm; run = true; t = 0; for (const k in FOTO) { pic(FOTO[k][0]); for (const q in FOTO[k][5] || {}) pic(FOTO[k][5][q][0]); } lastMs = performance.now(); ac = null; size(); box.hidden = false; document.getElementById('filmX').onclick = stop; document.getElementById('filmX').focus({ preventScroll: true });
    addEventListener('keydown', key, true); addEventListener('resize', size); document.addEventListener('visibilitychange', vis); const mio = ++giro, via = () => { if (!run || mio !== giro) return; audio(); lastMs = performance.now(); if (!window.NOLOOP) raf = requestAnimationFrame(loop); }; draw(); Promise.race([Promise.all(NOMI.map(n => { const i = img(n); return ok(i) ? 0 : new Promise(f => { i.addEventListener('load', f); i.addEventListener('error', f); }); })), new Promise(f => setTimeout(f, 5000))]).then(via);
  }
  return { play, stop, carica() { NOMI.forEach(img); }, get on() { return run; }, get len() { return CH[6]; }, CH, AT, seek(x) { t = x; draw(); } };
})();
addEventListener('load', () => setTimeout(Film.carica, 1200)); // le immagini arrivano mentre si guarda il menu
