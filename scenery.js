'use strict';
/* Lo scenario: costruisce i pezzi di un livello (terreno, torri, piattaforme, oggetti) partendo da LEVEL.
   Qui si crea soltanto; chi carica, disegna e smonta è world.js. Le geometrie sono del livello e vengono
   liberate con lui; i materiali sono condivisi e restano. */
const Scenery = (() => {
  /* Bagliori nella nebbia: F = musica accesa, S = spenta. Si azzerano a ogni livello. */
  const glows = { F: [], S: [] };
  const glo = (F, x, y, z, c, k = 6, r = 34) => glows[F ? 'F' : 'S'].push({ x, y, z, c: C3(c), k0: k, r });
  /* ---- shader di contorno ---- */
  const SM = (u, v, f, o = {}) =>
      new THREE.ShaderMaterial({
        uniforms: { ...u, ...DEP },
        vertexShader: v,
        fragmentShader: SOFT + f,
        transparent: true,
        depthWrite: false,
        ...o,
      }),
    PV = 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const kept = {};
  /** Materiali e texture creati una volta sola e riusati da tutti i livelli. */
  const keep = (k, make) => kept[k] || (kept[k] = make());

  /* ---- costruzioni ---- */
  function speaker(P, x, y, z, r, o = {}) {
    const g = new THREE.LatheGeometry(
      [
        [0, -r * 0.42],
        [r * 0.26, -r * 0.34],
        [r * 0.3, -r * 0.42],
        [r * 0.82, -r * 0.06],
        [r * 0.92, 0.06 * r],
        [r, 0],
      ].map(a => new THREE.Vector2(...a)),
      28,
    ).rotateX(Math.PI / 2);
    P.add('plain', g, { x, y, z: z + r * 0.12, ry: o.ry, c: '#2a1430' })
      .add('gold', new THREE.TorusGeometry(r, r * 0.1, 8, 32), { x, y, z: z + r * 0.1, ry: o.ry, l: 0.9 })
      .add('glow', new THREE.TorusGeometry(r * 0.62, r * 0.035 + 0.6, 6, 32), {
        x,
        y,
        z: z + r * 0.02,
        ry: o.ry,
        c: o.c || '#ff3fa4',
        l: 1.9,
      })
      .add('gold', sph(r * 0.24, 14, 10), { x, y, z: z - r * 0.2, ry: o.ry, s: [1, 1, 0.6] });
  }
  const bx = (w, h, d, k = 210) => {
    const g = new THREE.BoxGeometry(w, h, d),
      n = g.attributes.normal,
      u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) {
      const X = Math.abs(n.getX(i)) > 0.5,
        Y = Math.abs(n.getY(i)) > 0.5;
      u.setXY(i, (u.getX(i) * (X ? d : w)) / k, (u.getY(i) * (Y ? d : h)) / k);
    }
    return g;
  };
  function arch(w, h) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, h * 0.62);
    s.quadraticCurveTo(w / 2, h * 0.85, 0, h);
    s.quadraticCurveTo(-w / 2, h * 0.85, -w / 2, h * 0.62);
    s.closePath();
    return s;
  }
  function win(B, F, S, x, y, z, w, h, s) {
    const g = new THREE.ShapeGeometry(arch(w, h), 8),
      u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / w + 0.5, u.getY(i) / h);
    F.add('glass', g, { x, y, z, l: 1.25 + rnd(s) * 0.7 });
    S.add('pane', g, { x, y, z, l: rnd(s + 1) > 0.4 ? 1.5 : 0.12 });
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      for (const k of [-1, 1])
        B.add('stone', block(17, h / n + 3, 26, s + i, 5, 1.5), {
          x: x + k * (w / 2 + 6) * (t > 0.62 ? 1 - (t - 0.62) * 1.9 : 1),
          y: y + h * t,
          z,
          rz: t > 0.62 ? k * 0.75 : 0,
          l: 0.9,
        });
    }
    B.add('stone', block(w + 44, 16, 40, s, 5, 2), { x, y: y - 6, z });
  }
  function tower(B, F, S, x, z, w, h, y0, s) {
    // torre storta, con piano sporgente, tetto aguzzo, vetrate
    const M4 = new THREE.Matrix4().makeRotationZ((rnd(s) - 0.5) * 0.09).setPosition(x, y0, z),
      d = w * 0.8,
      on = P => ({
        add(k, g, o = {}) {
          P.add(k, g, { ...o, M: M4 });
          return this;
        },
      }),
      b = on(B),
      f = on(F),
      t = on(S),
      L = 0.75 + rnd(s + 2) * 0.35;
    b.add('brick', bx(w, h, d), { y: h / 2, l: L }).add('brick', bx(w * 1.1, 1100, d * 1.1), { y: -550, l: L * 0.7 });
    const nr = Math.max(2, (h / 260) | 0);
    for (let i = 1; i <= nr; i++) {
      const Y = (h * i) / nr,
        n = Math.ceil(w / 60);
      for (let j = 0; j < n; j++)
        b.add('stone', block(w / n + 5, 26, d + 28, s + j + i * 7, 7, 3), {
          x: -w / 2 + ((j + 0.5) * w) / n,
          y: Y - 10,
          l: 0.95,
        });
    }
    for (const k of [-1, 1])
      for (let Y = 0; Y < h - 40; Y += 62)
        b.add('stone', block(34 + rnd(s + Y) * 14, 56, 40, s + Y + k, 8, 4), {
          x: (k * w) / 2,
          y: Y + 30,
          z: d / 2 - 8,
          l: 0.8,
        });
    for (let i = 0; i < h / 34; i++) {
      const W = 26 + rnd(s + i * 3) * 34;
      b.add('stone', block(W, 18 + rnd(s + i) * 16, 22, s + i * 1.7, 6, 3), {
        x: (rnd(s + i * 7.1) - 0.5) * (w - W),
        y: rnd(s + i * 5.3) * h,
        z: d / 2 - 5,
        rz: (rnd(s + i) - 0.5) * 0.12,
        l: 0.7 + rnd(s + i * 2) * 0.5,
      });
    }
    if (rnd(s + 9) > 0.4) {
      const k = rnd(s + 10) > 0.5 ? 1 : -1;
      for (let i = 0; i < 4; i++)
        b.add('stone', block(46 - i * 7, h * 0.15, 54 - i * 7, s + i * 9, 9, 4), {
          x: k * (w / 2 + 20 - i * 6),
          y: h * (0.075 + i * 0.15),
          z: d * 0.22,
          l: 0.85,
        });
    }
    if (rnd(s + 11) > 0.5) {
      const Y = h * 0.62,
        n = 6;
      b.add('stone', block(w * 0.7, 16, 54, s, 6, 2), { y: Y, z: d / 2 + 20 }).add('metal', bx(w * 0.7, 4, 4), {
        y: Y + 40,
        z: d / 2 + 42,
        c: '#241a3a',
      });
      for (let i = 0; i <= n; i++)
        b.add(
          'metal',
          tube(
            [
              [-w * 0.34 + (i * w * 0.68) / n, Y + 6, d / 2 + 42],
              [-w * 0.34 + (i * w * 0.68) / n + 4, Y + 22, d / 2 + 45],
              [-w * 0.34 + (i * w * 0.68) / n, Y + 40, d / 2 + 42],
            ],
            1.8,
            6,
            5,
          ),
          { c: '#241a3a' },
        );
      for (const q of [-1, 1])
        b.add('stone', block(18, 40, 40, s + q, 8, 3), { x: q * w * 0.26, y: Y - 22, z: d / 2 + 12 });
    }
    let top = h;
    if (rnd(s + 5) > 0.35) {
      const W2 = w * 1.24,
        h2 = w * 0.85;
      b.add('brick', bx(W2, h2, d * 1.25), { y: h + h2 / 2 + 14, l: L * 1.05 });
      for (let j = -2; j <= 2; j++)
        b.add('stone', block(22, 44, 50, s + j, 7, 3), { x: (j * W2) / 5, y: h - 8, z: d * 0.6 });
      win(b, f, t, 0, h + h2 * 0.26, d * 0.63 + 2, w * 0.36, h2 * 0.62, s + 8);
      top = h + h2 + 14;
      w = W2;
    }
    const rh = w * (1.1 + rnd(s + 6) * 0.7),
      cone = new THREE.ConeGeometry(w * 0.82, rh, 4, 5).rotateY(Math.PI / 4),
      p = cone.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = (p.getY(i) + rh / 2) / rh;
      p.setX(i, p.getX(i) * (1 - 0.35 * sin(k * Math.PI)) + k * k * w * (rnd(s + 7) - 0.5) * 0.7);
      p.setZ(i, p.getZ(i) * (1 - 0.35 * sin(k * Math.PI)));
    }
    cone.computeVertexNormals();
    b.add('roof', cone, { y: top + rh / 2, uv: [4, 3], l: 0.8 });
    b.add('metal', cyl(2, 5, 60, 8), { x: w * (rnd(s + 7) - 0.5) * 0.7, y: top + rh + 22, l: 0.6 });
    f.add('glow', sph(w * 0.035 + 3, 12, 8), {
      x: w * (rnd(s + 7) - 0.5) * 0.7,
      y: top + rh + 54,
      c: ['#ff3fa4', '#19e0cf', '#ffb01c'][(s % 3) | 0],
      l: 2.4,
    });
    for (let Y = h * 0.28, i = 0; Y < h * 0.86; Y += h * 0.3, i++)
      if (rnd(s + i * 3) > 0.35)
        win(b, f, t, (rnd(s + i) - 0.5) * w * 0.3, Y, d / 2 + 3, w * 0.24, w * 0.42, s + i * 5);
      else {
        speaker(f, (rnd(s + i) - 0.5) * w * 0.3, Y + w * 0.1, d / 2 + 3, w * 0.26, {
          c: i % 2 ? '#19e0cf' : '#ff3fa4',
        });
      }
    t.add('brick', bx(26, 70, 26), { x: -w * 0.3, y: top + 30, l: 0.6 });
  }
  function vinylTree(P, x, y, z, k, s) {
    const w = (rnd(s) - 0.5) * 60 * k;
    for (let i = 0; i < 3; i++)
      P.add(
        'wood',
        tube(
          [
            [x + (i - 1) * 14 * k, y - 10, z + (i % 2) * 10 * k],
            [x + w + (i - 1) * 7 * k, y + 60 * k, z],
            [x - w * 0.4 + (i - 1) * 22 * k, y + 125 * k, z + 4],
            [x + (i - 1) * 58 * k, y + (165 + (i === 1 ? 45 : 0)) * k, z + 6 * k],
          ],
          (8 - i) * k,
          20,
          7,
        ),
        { c: '#8a4a5e', uv: [1, 4] },
      );
    [
      [-58, 165, 38],
      [0, 212, 55],
      [58, 168, 41],
    ].forEach(([a, b, r], i) =>
      vinylDisc(
        P,
        x + a * k,
        y + b * k,
        z + 14 * k,
        r * k,
        { ry: (rnd(s + i) - 0.5) * 0.8, rx: -0.12, rz: s + i },
        i % 2 ? 'label' : 'label2',
      ),
    );
  }
  const horn =
    once('horn', () => 0) ||
    (() => {
      const p = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        p.push(new THREE.Vector2(4 + 44 * t ** 3.2 + (t > 0.97 ? 2 : 0), t * 62));
      }
      return new THREE.LatheGeometry(p, 32);
    })();
  function hornFlower(P, x, y, z, k, s, c) {
    const a = (rnd(s) - 0.5) * 0.9,
      X = x + sin(a) * 40 * k,
      Y = y + 128 * k;
    P.add(
      'metal',
      tube(
        [
          [x, y - 8, z],
          [x + 16 * k * (a > 0 ? 1 : -1), y + 50 * k, z],
          [x, y + 96 * k, z],
          [X, Y, z + 6],
        ],
        4.5 * k,
        20,
        8,
      ),
      { c: '#c98a4a' },
    )
      .add('gold', horn, { x: X, y: Y, z: z + 6, rx: 0.95, rz: -a, s: k * 1.05 })
      .add('glow', sph(9, 14, 10), { x: X - sin(a) * 0, y: Y + 26 * k, z: z + 36 * k, s: k, c, l: 1.6 });
    for (const q of [-1, 1])
      P.add('plain', sph(1, 12, 8), {
        x: x + q * 17 * k,
        y: y + 30 * k,
        z,
        rz: q * -0.8,
        s: [6 * k, 23 * k, 3 * k],
        c: '#0f8f84',
      });
  }
  function shroom(P, x, y, z, k, s, c) {
    const cap = new THREE.LatheGeometry(
      new THREE.SplineCurve(
        [
          [0, 44],
          [22, 42],
          [44, 31],
          [58, 12],
          [60, 2],
          [54, -3],
          [30, 4],
          [9, 8],
        ].map(a => new THREE.Vector2(...a)),
      ).getPoints(30),
      56,
    );
    P.add(
      'plain',
      tube(
        [
          [x, y - 6, z],
          [x + 6 * k, y + 24 * k, z],
          [x, y + 56 * k, z],
        ],
        11 * k,
        10,
        12,
      ),
      { c: '#f2d3b8' },
    )
      .add('gloss', cap, { x, y: y + 48 * k, z, s: k, c })
      .add('glow', new THREE.TorusGeometry(42 * k, 2.4 * k, 6, 30), {
        x,
        y: y + 48 * k,
        z,
        rx: 1.57,
        c: '#ffd27a',
        l: 1.7,
      });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = 14 + (i % 4) * 11,
        yy = 44 - r * r * 0.012;
      P.add('gold', sph(1, 10, 8), {
        x: x + cos(a) * r * k,
        y: y + (48 + yy) * k,
        z: z + sin(a) * r * k,
        s: [(4 + (i % 3) * 2) * k, 2.5 * k, (4 + (i % 3) * 2) * k],
      });
    }
  }
  const taper = (g, n, m) => {
    const p = g.attributes.position;
    for (let i = 0; i <= n; i++) {
      const o = i * (m + 1),
        c = V3(),
        v = V3();
      for (let j = 0; j < m; j++) c.add(v.fromBufferAttribute(p, o + j));
      c.divideScalar(m);
      const k = 1 - 0.95 * (i / n) ** 1.6;
      for (let j = 0; j <= m; j++) {
        v.fromBufferAttribute(p, o + j)
          .sub(c)
          .multiplyScalar(k)
          .add(c);
        p.setXYZ(o + j, v.x, v.y, v.z);
      }
    }
    return g;
  };
  function vine(P, x, y0, y1, z, s, k = 1) {
    const c = t => [
        x + sin(t * 10 + s) * (26 + 40 * t) * k + t * t * 30 * k,
        lerp(y0, y1, t),
        z + cos(t * 4 + s) * 26 * k,
      ],
      th = t => (1 - t * 0.78) * k;
    for (let j = 0; j < 11; j++) {
      const core = j < 3,
        a0 = j * 2.1,
        R0 = core ? 9 : 17 + (j % 3) * 3;
      P.add(
        core ? 'gloss' : 'flow',
        taper(
          tube(
            [...Array(19)].map((_, i) => {
              const t = i / 18,
                p = c(t),
                a = t * (5 + (j % 4)) + a0 + sin(t * 9 + j) * 0.5,
                r = R0 * th(t) * (1 + 0.3 * sin(t * 13 + j * 2));
              return [p[0] + cos(a) * r, p[1], p[2] + sin(a) * r];
            }),
            core ? 9 * k : (0.9 + rnd(j + s) * 1.3) * k,
            64,
            core ? 7 : 4,
          ),
          64,
          core ? 7 : 4,
        ),
        core ? { c: '#3a0a4a' } : { c: ['#ff3fa4', '#ff8ad8', '#b45aff'][j % 3], l: 2.3 },
      );
    }
    for (let i = 0; i < 26; i++) {
      const t = i / 26,
        p = c(t),
        a = i * 2.4,
        r = 20 * th(t);
      P.add('plain', new THREE.ConeGeometry(4.4 * th(t) + 1, 34 * th(t) + 6, 6), {
        x: p[0] + cos(a) * r,
        y: p[1],
        z: p[2] + sin(a) * r,
        rz: -cos(a) * 1.4,
        rx: sin(a) * 1.4,
        c: i % 2 ? '#d9a0d0' : '#7a3a8a',
      });
    }
    glo(1, x, lerp(y0, y1, 0.6), z + 20, '#e040c0', 8, 70);
  }
  function terrain(B, F, S, b, x0, x1) {
    const top = -b.y,
      deep = Math.min(b.h, 620);
    let n = b.x * 0.13 + b.y;
    for (let x = Math.max(b.x, x0); x < Math.min(b.x + b.w, x1);) {
      const w = Math.min(70 + rnd(n) * 90, b.x + b.w - x),
        W2 = b.x + b.w - x - w < 40 ? b.x + b.w - x : w;
      B.add('stone', block(W2 + 1, 34, 232, n, 7, 2), {
        x: x + W2 / 2,
        y: top - 17.5 - rnd(n + 1) * 1.5,
        z: -18 + rnd(n + 2) * 6,
        l: 0.92 + rnd(n + 3) * 0.3,
      });
      x += W2;
      n++;
    }
    const xa = Math.max(b.x, x0),
      xb = Math.min(b.x + b.w, x1);
    if (xb <= xa) return;
    B.add('stone', bx(xb - xa, deep, 150), { x: (xa + xb) / 2, y: top - deep / 2 - 6, z: -40, l: 0.16 });
    for (let y = 32, r = 0; y < deep; r++) {
      const h = Math.min(44 + rnd(n + r) * 34, deep - y + 2);
      for (let x = xa - (r % 2) * 40; x < xb;) {
        const w = 58 + rnd(n++) * 96,
          a = Math.max(x, xa),
          z = Math.min(x + w, xb);
        if (z - a > 14)
          B.add('stone', block(z - a + 1, h, 84, n, 8, 4), {
            x: (a + z) / 2,
            y: top - y - h / 2,
            z: 44 + rnd(n + 5) * 22,
            l: Math.max(0.35, 1 - r * 0.09) * (0.78 + rnd(n + 9) * 0.4),
          });
        x += w;
      }
      y += h - 1;
    }
    if (b.w > 300)
      for (let x = Math.ceil(xa / 330) * 330 + 60; x < xb - 60; x += 330) {
        const r = 32 + rnd(x) * 20;
        if (x - r > xa)
          speaker(F, x, top - 112 - rnd(x + 1) * 30, 104, r, {
            c: ['#ff3fa4', '#19e0cf', '#ffb01c'][Math.abs((x / 330) | 0) % 3],
          });
      }
    if (b.w > 200)
      for (let x = xa + 40; x < xb - 30; x += 190) {
        S.add('plain', sph(1, 9, 6), { x, y: top - 34, z: 100, s: [26 + rnd(x) * 20, 9, 12], c: '#26333a' });
      }
  }
  const lawn = b => {
    const L = [];
    for (let x = b.x; x < b.x + b.w - 1; x += 800) {
      const w = Math.min(800, b.x + b.w - x);
      L.push(
        Grass.build(x, w, -b.y - 1, -132, 101, low0 ? 7 : 13, { skip: LEVEL.spk.filter(q => Math.abs(q.y - b.y) < 5) }),
      );
    }
    return L;
  };
  const low0 = matchMedia('(pointer: coarse)').matches;
  function decorate(F, S, d, sp) {
    const x = d.x,
      y = -d.y,
      z = -62 - rnd(d.i) * 26,
      c = ['#ff3fa4', '#ffb01c', '#19e0cf'][d.i % 3],
      k = 0.9 + rnd(d.i + 4) * 0.35;
    glo(1, x, y + (d.k === 2 ? 60 : 130), z + 40, c, d.k === 2 ? 3 : 7, 40);
    if (d.k === 0) glo(0, x + 42, y + 200, z, '#ffa860', 9, 30);
    if (d.k === 0) {
      hornFlower(F, x, y, z, k * 1.25, d.i, c);
      S.add('metal', cyl(4, 6, 210, 10), { x, y: y + 105, z, c: '#3a4660' })
        .add(
          'metal',
          tube(
            [
              [x, y + 205, z],
              [x + 6, y + 226, z],
              [x + 40, y + 224, z],
            ],
            4,
            12,
            8,
          ),
          { c: '#3a4660' },
        )
        .add('metal', new THREE.ConeGeometry(18, 18, 16, 1, true), { x: x + 42, y: y + 218, z, c: '#3a4660' })
        .add('glow', sph(8), { x: x + 42, y: y + 210, z, c: '#ffc77a', l: 3 });
      sp.push([x + 42, y + 208, z]);
    }
    if (d.k === 1) {
      shroom(F, x, y, z + 20, k * 1.15, d.i, c === '#ffb01c' ? '#ff6a1c' : c);
      S.add('metal', cyl(27, 23, 62, 20), { x, y: y + 31, z, c: '#4a5d68' }).add('metal', cyl(31, 31, 7, 20), {
        x,
        y: y + 66,
        z,
        rz: 0.12,
        c: '#66808c',
      });
      for (let i = 0; i < 3; i++)
        S.add('metal', new THREE.TorusGeometry(27, 1.6, 6, 24), { x, y: y + 14 + i * 17, z, rx: 1.57, c: '#3a4a55' });
    }
    if (d.k === 2) {
      vinylTree(F, x, y, z - 14, k * 0.95, d.i);
      for (let i = -4; i < 5; i++)
        S.add('metal', cyl(2.6, 2.6, 92, 8), { x: x + i * 20, y: y + 46, z, c: '#2c3850' }).add(
          'metal',
          new THREE.ConeGeometry(5, 14, 6),
          { x: x + i * 20, y: y + 98, z, c: '#2c3850' },
        );
      for (const h of [22, 72]) S.add('metal', bx(180, 5, 5), { x, y: y + h, z, c: '#2c3850' });
    }
  }
  function near(B, F, S, x0, x1) {
    // sagome in primo piano e quinte dietro il percorso
    for (let x = Math.ceil(x0 / 470) * 470; x < x1; x += 470) {
      const s = x * 0.01 + 3,
        b = LEVEL.solid.find(q => x > q.x + 60 && x < q.x + q.w - 60 && q.w > 250);
      // davanti alla porta non si pianta niente
      const clear = LEVEL.door && x >= LEVEL.door.x - 310 && x <= LEVEL.door.x + 320;
      if (b) {
        const y = -b.y;
        if (rnd(s) > 0.45 && !clear) {
          let h = 150 + rnd(s + 1) * 170;
          for (let Y = 0, i = 0; Y < h; i++) {
            const k = 44 + rnd(s + i) * 18;
            B.add('stone', block(76 - i * 3, k, 70, s + i, 10, 5), {
              x: x + (rnd(s + i) - 0.5) * 8,
              y: y + Y + k / 2,
              z: -190,
              l: 0.8,
            });
            Y += k - 2;
            h -= 0;
          }
          B.add('stone', block(104, 24, 96, s, 8, 4), { x, y: y + h + 16, z: -190, l: 0.95 });
          glo(1, x, y + h + 42, -170, ['#ff3fa4', '#19e0cf', '#ffb01c'][(x / 470) & 1 ? 0 : 1], 7, 26);
          F.add('glow', sph(13), {
            x,
            y: y + h + 42,
            z: -190,
            c: ['#ff3fa4', '#19e0cf', '#ffb01c'][(x / 470) & 1 ? 0 : 1],
            l: 2,
          }).add('gold', new THREE.TorusGeometry(14, 2, 8, 20), { x, y: y + h + 32, z: -190, rx: 1.57 });
        }
        if (rnd(s + 7) > 0.5) vine(F, x + 190, 760 + 600 - LEVEL.floor, y + 330, -230, s, 1.25);
      }
    }
    for (let x = Math.ceil(x0 / 860) * 860; x < x1; x += 860) {
      const b = LEVEL.solid.find(q => x > q.x && x < q.x + q.w && q.w > 250);
      if (!b) continue;
      const y = -b.y - 175;
      if ((x / 860) & 1 && b.w > 500) {
        for (let i = 0; i < 11; i++) {
          const q = 20 + rnd(i + x) * 30;
          F.add('gloss', sph(1, 22, 16), {
            x: x + rnd(i * 3 + x) * 230,
            y: y + 10 - rnd(i * 5 + x) * 70,
            z: 225 + rnd(i) * 40,
            s: [q, q * 1.15, q],
            c: ['#7a1f9c', '#a3177f', '#4a1a8a'][i % 3],
          }).add('glow', new THREE.TorusGeometry(q * 0.3, 1.6, 6, 18), {
            x: x + rnd(i * 3 + x) * 230,
            y: y + 10 - rnd(i * 5 + x) * 70 + q * 1.12,
            z: 225 + rnd(i) * 40,
            rx: 1.57,
            c: '#ff7ad0',
            l: 1.6,
          });
        }
      } else
        for (let i = 0; i < 5; i++)
          B.add('stone', block(60 + rnd(i + x) * 70, 50 + rnd(i) * 40, 60, i + x, 14, 8), {
            x: x + i * 56,
            y: y - rnd(i + 2) * 40,
            z: 250,
            l: 0.1,
          });
    }
  }

  /* ---- piattaforme e oggetti ---- */
  const ghostM = c =>
    new THREE.MeshBasicMaterial({
      color: C3(c).multiplyScalar(1.6),
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  let gm = {};
  function edges(w, h, d, c) {
    const P = new Pile(),
      t = 1.5,
      D = (L, o, ax) => {
        const n = Math.round(L / 20);
        for (let i = 0; i < n; i++) {
          const p = -L / 2 + ((i + 0.5) * L) / n,
            s = (L / n) * 0.56;
          P.add('e', new THREE.BoxGeometry(ax ? t * 2 : s, ax ? s : t * 2, t * 2), {
            x: ax ? o[0] : p,
            y: ax ? p : o[1],
            z: o[2],
          });
        }
      };
    for (const y of [0, -h]) for (const z of [d / 2, -d / 2]) D(w, [0, y, z], 0);
    for (const x of [-w / 2, w / 2])
      for (const z of [d / 2]) {
        const n = 2;
        for (let i = 0; i < n; i++)
          P.add('e', new THREE.BoxGeometry(3, (h / n) * 0.5, 3), { x, y: (-h * (i + 0.5)) / n, z });
      }
    const m = (gm[c] = gm[c] || Object.assign(ghostM(c), {}));
    m.userData.noShadow = true;
    return P.build({ e: m }, false);
  }
  function makePlat(p) {
    const g = new THREE.Group(),
      on = new THREE.Group(),
      w = p.w;
    let off = null,
      off2 = null,
      extra = {};
    g.add(on);
    const P = new Pile(),
      S = new Pile();
    if (p.k === 's') {
      for (let i = 0; i < 2; i++)
        P.add('stone', block(w / 2 + 1, 50, 96, p.x + i, 8, 2.5), { x: ((i - 0.5) * w) / 2, y: -25, z: 0, l: 1.25 });
      for (const x of [-w * 0.36, w * 0.36]) P.add('metal', bx(9, 54, 100), { x, y: -25, c: '#4a5878' });
      P.add('glow', bx(w - 10, 2.5, 3), { y: -2, z: 49, c: '#bcd0ff', l: 1.3 });
      on.add(P.build(MATS));
      off = edges(w, 48, 92, '#bcd0ff');
    } else if (p.k === 'f') {
      P.add('wood', block(w, 24, 92, p.x, 9, 2), { y: -15, c: '#a8553a', l: 1.3 })
        .add('gold', bx(w + 4, 5, 96), { y: -26 })
        .add('glow', bx(w - 14, 3, 80), { y: -31, c: '#ffb01c', l: 2.2 });
      for (const x of [-1, 1]) vinylDisc(P, x * w * 0.28, -16, 48, 11, {});
      on.add(P.build(MATS));
      const c = carpetTop(w);
      on.add(c);
      off = edges(w, 28, 92, '#ffb01c');
    } else if (p.k === 'beat') {
      const c = p.i ? '#19e0cf' : '#ff3fa4';
      P.add('stone', block(w, 34, 92, p.x, 10, 3), { y: -18, c: p.i ? '#8fd6d0' : '#e0a0c4', l: 1.2 }).add(
        'gold',
        new THREE.TorusGeometry(13, 2.4, 8, 24),
        { y: -18, z: 47 },
      );
      for (const x of [-1, 1]) P.add('glow', bx(w * 0.22, 5, 3), { x: x * w * 0.3, y: -18, z: 47, c, l: 2.6 });
      P.add('glow', bx(w - 12, 2.5, 3), { y: -3, z: 45, c, l: 2.6 }).add('glow', sph(10), {
        y: -18,
        z: 45,
        s: [1, 1, 0.4],
        c,
        l: 2.2,
      });
      on.add(P.build(MATS));
      off = edges(w, 34, 92, c);
    } else if (p.k === 'mov') {
      const d = new THREE.Group();
      P.add('vinyl', cyl(w / 2, w / 2, 9, 56).rotateX(0), { y: -5 })
        .add('label', cyl(w * 0.18, w * 0.18, 11, 32), { y: -4.6 })
        .add('gold', new THREE.TorusGeometry(w / 2, 2.4, 8, 56), { y: -5, rx: 1.57 })
        .add('glow', new THREE.TorusGeometry(w * 0.4, 2, 6, 48), { y: -11, rx: 1.57, c: '#ff3fa4', l: 2.2 });
      d.add(P.build(MATS));
      d.scale.z = 0.85;
      on.add(d);
      extra.spin = d.children[0];
    } else if (p.k === 'speaker') {
      P.add('wood', block(w, 46, 104, 5, 9, 1.5), { y: -36, c: '#a35a70', l: 1.3 }).add(
        'gold',
        cyl(w * 0.43, w * 0.47, 8, 40),
        { y: -10, s: [1, 1, 0.84] },
      );
      speaker(P, -w * 0.25, -35, 52, 17, { c: '#19e0cf' });
      speaker(P, w * 0.25, -35, 52, 17, { c: '#19e0cf' });
      on.add(P.build(MATS));
      const cone = new Pile()
        .add(
          'plain',
          new THREE.LatheGeometry(
            [
              [0, 5],
              [15, 4],
              [16, 0],
              [w * 0.38, 5],
              [w * 0.42, 2],
            ].map(a => new THREE.Vector2(...a)),
            40,
          ),
          { c: '#e3126f', s: [1, 1, 0.84] },
        )
        .add('glow', new THREE.TorusGeometry(w * 0.27, 1.8, 6, 40), {
          rx: 1.57,
          y: 4,
          c: '#ffb01c',
          l: 2.4,
          s: [1, 0.84, 1],
        })
        .build(MATS);
      cone.position.y = -7;
      on.add(cone);
      extra.cone = cone;
    } else {
      let n = p.x;
      for (let x = -w / 2; x < w / 2 - 5;) {
        const s = Math.min(60 + rnd(n) * 40, w / 2 - x);
        P.add('stone', block(s + 1, 36, 104, n++, 9, 3), { x: x + s / 2, y: -18.5, l: 1.1 });
        P.add('stone', block(s * 0.7, 30, 70, n + 9, 9, 5), { x: x + s / 2, y: -46, l: 0.7 });
        x += s;
      }
      on.add(P.build(MATS));
      const c = carpetTop(w);
      c.userData.funk = 1;
      on.add(c);
      extra.car = c;
    }
    if (off) g.add(off);
    return { p, g, on, off, ...extra };
  }
  const carpetTop = w => Grass.build(-w / 2 + 2, w - 4, 0, -44, 47, 5, { edge: 0.4, low: 9, high: 13, bare: -1 });

  /** Una fetta di città lontana: torri su tre piani di profondità. */
  function skyline(B, F, S, x0, i) {
    const dy = 600 - LEVEL.floor;
    for (let k = 0; k < 3; k++) {
      const s = i * 11 + k * 3.7 + 2, x = x0 + k * 500 + rnd(s) * 220;
      tower(B, F, S, x, -560 - rnd(s + 1) * 180, 120 + rnd(s + 2) * 90, 330 + rnd(s + 3) * 330, dy - 1010, s);
      if (rnd(s + 4) > 0.72) vinylTree(F, x + 230, dy - 900, -420, 2.1 + rnd(s) * 0.6, s);
    }
    for (let k = 0; k < 2; k++) {
      const s = i * 17 + k * 5.3 + 40, x = x0 + k * 750 + rnd(s) * 300, z = -1350 - rnd(s + 1) * 300;
      tower(B, F, S, x, z, 230 + rnd(s + 2) * 150, 820 + rnd(s + 3) * 620, dy - 1500, s);
    }
    const s = i * 23 + 90, x = x0 + 400 + rnd(s) * 500;
    tower(B, F, S, x, -2500, 460 + rnd(s + 2) * 200, 1500 + rnd(s + 3) * 900, dy - 2300, s);
    glo(1, x0 + 300, dy - 330, -820, ['#ff4a9c', '#19b8c8', '#ff8a2e', '#6a4aff'][i % 4], 100, 190);
    glo(1, x0 + 1050, dy - 480, -640, ['#ff8a2e', '#5a3aff', '#ff3fa4', '#19a8c8'][i % 4], 80, 170);
    glo(0, x0 + 600, dy - 420, -900, '#5a7ac0', 70, 220);
  }
  /* ---- oggetti singoli: ognuno restituisce un gruppo da aggiungere al livello ---- */
  const PROPS = {
    casa(B, F, S, o) {
      const M4 = new THREE.Matrix4().setPosition(o.x, -o.y, -150),
        on = P => ({
          add(k, g, o = {}) {
            P.add(k, g, { ...o, M: M4 });
            return this;
          },
        }),
        b = on(B),
        f = on(F),
        t = on(S);
      b.add('brick', bx(290, 215, 150), { y: 107, l: 1.15 });
      for (const k of [-1, 1])
        for (let y = 0; y < 5; y++)
          b.add('stone', block(36, 42, 36, y + k, 8, 3), { x: k * 142, y: y * 43 + 21, z: 66 });
      b.add('roof', new THREE.ConeGeometry(240, 150, 4, 4).rotateY(Math.PI / 4), {
        y: 285,
        s: [1, 1, 0.62],
        uv: [5, 3],
      })
        .add('wood', bx(62, 112, 12, 90), { x: 52, y: 56, z: 80, c: '#a85a3c' })
        .add('gold', sph(4), { x: 72, y: 54, z: 89 })
        .add('stone', block(100, 14, 60, 3, 5, 2), { x: 52, y: 5, z: 96 });
      win(b, f, t, -68, 76, 78, 74, 92, 0.2);
      f.add('glow', sph(8), { x: 52, y: 142, z: 90, c: '#19e0cf', l: 2 });
      t.add('glow', sph(6), { x: 52, y: 138, z: 88, c: '#ffc77a', l: 2.5 });
    },
    manifesto(B, F, S, o, add) {
      const mat = keep('manifesto', () => {
        const tx = TEX.draw(256, g => {
          g.fillStyle = '#e8dcc0';
          g.fillRect(0, 0, 256, 256);
          g.fillStyle = '#7a5a3a22';
          for (let i = 0; i < 60; i++) g.fillRect(rnd(i) * 256, rnd(i + 0.5) * 256, 40, 3);
          g.fillStyle = '#2a1a14';
          g.font = '700 42px Fredoka,sans-serif';
          g.textAlign = 'center';
          g.fillText('SCOMPARSI', 128, 48);
          for (const x of [78, 178]) {
            g.fillStyle = '#b85a20';
            g.beginPath();
            g.moveTo(x - 38, 78);
            g.lineTo(x - 18, 102);
            g.lineTo(x + 18, 102);
            g.lineTo(x + 38, 78);
            g.lineTo(x + 36, 136);
            g.lineTo(x, 172);
            g.lineTo(x - 36, 136);
            g.fill();
            g.fillStyle = '#1a0c08';
            for (const e of [-13, 13]) {
              g.beginPath();
              g.arc(x + e, 126, 5, 0, TAU);
              g.fill();
            }
            g.beginPath();
            g.arc(x, 166, 7, 0, TAU);
            g.fill();
          }
          g.font = '700 32px Fredoka,sans-serif';
          g.fillText('li avete visti?', 128, 222);
        });
        return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 });
      });
      add(M(new THREE.PlaneGeometry(92, 92), mat, o.x, 85 - o.y, -50));
      B.add('wood', bx(104, 104, 8, 100), { x: o.x, y: 85 - o.y, z: -56, c: '#8a5a48' }).add('wood', bx(9, 60, 9, 60), {
        x: o.x,
        y: 20 - o.y,
        z: -58,
        c: '#8a5a48',
      });
    },
  };
  function props(list, add) {
    const B = new Pile(),
      F = new Pile(),
      S = new Pile();
    for (const o of list) PROPS[o.k](B, F, S, o, add);
    return { B: B.build(MATS), F: F.build(MATS), S: S.build(MATS) };
  }

  /** Il cono di luce sotto ogni lampione. */
  function lamps(list) {
    const mat = keep('lampione', () =>
      SM(
        {},
        PV,
        'varying vec2 vU;void main(){float e=sin(vU.x*6.283*2.)*.12+.88;gl_FragColor=vec4(vec3(1.,.68,.34)*pow(vU.y,1.6)*.2*e*soft(40.),1.);}',
        { blending: THREE.AdditiveBlending, side: THREE.DoubleSide },
      ),
    );
    return list.map(([x, y, z]) => {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(12, 105, 205, 24, 1, true), mat);
      c.position.set(x, y - 103, z);
      c.renderOrder = 5;
      return c;
    });
  }

  function splashes() {
    const n = 1500,
      p = [],
      q = [];
    const tot = LEVEL.solid.reduce((a, b) => a + b.w, 0);
    LEVEL.solid.forEach((b, k) => {
      for (let i = 0; i < (n * b.w) / tot; i++) {
        p.push(b.x + rnd(i + k * 9.1) * b.w, -b.y + 5, lerp(-120, 95, rnd(i * 1.3 + k)));
        q.push(rnd(i + 0.37));
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('s', new THREE.Float32BufferAttribute(q, 1));
    const mat = keep('schizzi', () =>
      SM(
        { t: { value: 0 }, px: { value: 1 } },
        'attribute float s;uniform float t,px;varying float vK;void main(){vK=fract(t*(1.6+s)+s*17.);vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=22.*px*1000./-m.z;}',
        'varying float vK;void main(){vec2 p=(gl_PointCoord-.5)*2.;float l=length(vec2(p.x,(p.y-.45)*3.2)),r=vK*.85;float a=smoothstep(.13,0.,abs(l-r))*(1.-vK);for(int i=0;i<4;i++){float k=(float(i)-1.5)*.34;vec2 q=vec2(k*vK*1.7,.45-(1.5-abs(k))*2.2*vK*(1.-vK));a+=smoothstep(.11,0.,length(p-q))*(1.-vK);}gl_FragColor=vec4(vec3(.55,.7,1.)*a*.5*soft(6.),1.);}',
        { blending: THREE.AdditiveBlending },
      ),
    );
    const splash = new THREE.Points(g, mat);
    splash.frustumCulled = false;
    splash.renderOrder = 7;
    return splash;
  }

  function coin() {
    const P = new Pile();
    vinylDisc(P, 0, 0, 0, 13, {});
    P.add('glow', new THREE.TorusGeometry(14.5, 1.7, 8, 28), { c: '#ffb52e', l: 1.7 });
    return P.build(MATS);
  }
  function page() {
    const mat = keep('pagina', () => {
      const pg = TEX.draw(128, g => {
          g.fillStyle = '#fff3d0';
          g.fillRect(0, 0, 128, 128);
          g.strokeStyle = '#3f9cc0';
          g.lineWidth = 4;
          for (let i = 0; i < 6; i++) {
            g.beginPath();
            g.moveTo(26, 24 + i * 17);
            g.lineTo(i === 5 ? 70 : 114, 24 + i * 17);
            g.stroke();
          }
          g.fillStyle = '#e3126f';
          g.fillRect(16, 0, 4, 128);
        }),
        pageM = new THREE.MeshStandardMaterial({
          map: pg,
          side: THREE.DoubleSide,
          emissive: '#ffd890',
          emissiveMap: pg,
          emissiveIntensity: 0.55,
        });
      return pageM;
    });
    const g = new THREE.PlaneGeometry(36, 46, 6, 6),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, sin(p.getX(i) * 0.1 + p.getY(i) * 0.05) * 4);
    g.computeVertexNormals();
    return M(g, mat);
  }
  function notebook() {
    const P = new Pile();
    P.add('gloss', block(46, 58, 13, 3, 4, 0), { c: '#d3125f' })
      .add('plain', block(42, 54, 10, 3, 2, 0), { x: 3, c: '#fff0cc' })
      .add('gold', bx(26, 16, 15, 90), { y: 10 });
    for (let i = -4; i < 5; i++) P.add('metal', new THREE.TorusGeometry(4, 1.1, 6, 14), { x: -23, y: i * 6, rx: 1.57 });
    return P.build(MATS);
  }
  function walkman() {
    const P = new Pile();
    P.add('gloss', block(62, 76, 18, 1, 7, 0), { c: '#ff7a0c' })
      .add('plain', block(44, 28, 20, 2, 3, 0), { y: 11, c: '#2a1430' })
      .add('glow', bx(40, 22, 1, 90), { y: 11, z: 10.6, c: '#ffd890', l: 1.3 });
    for (const s of [-1, 1])
      P.add('plain', cyl(6, 6, 2).rotateX(1.57), { x: s * 10, y: 11, z: 12, c: '#1a0c1c' }).add(
        'gloss',
        new THREE.TorusGeometry(10, 5, 10, 22),
        { x: s * 37, y: 26, z: 0, ry: 1.57, c: '#ff7a0c' },
      );
    for (let i = -1; i < 2; i++) P.add('metal', block(11, 12, 8, i, 3, 0), { x: i * 15, y: -22, z: 9 });
    P.add('metal', new THREE.TorusGeometry(38, 2.4, 8, 30, Math.PI), { y: 28 });
    return P.build(MATS);
  }
  function jukebox(c) {
    const B = new Pile(),
      L = new Pile(),
      x = c.x,
      y = -c.y,
      z = -72;
    B.add('wood', bx(86, 84, 48, 90), { x, y: y + 42, z, c: '#b0553c', l: 1.2 })
      .add('wood', cyl(43, 43, 48, 32, 1, false).rotateX(1.57), { x, y: y + 84, z, c: '#b0553c', l: 1.2 })
      .add('gold', new THREE.TorusGeometry(43, 3.5, 8, 30, Math.PI), { x, y: y + 84, z: z + 25 });
    for (const s of [-1, 1]) B.add('gold', cyl(3.5, 3.5, 84, 10), { x: x + s * 43, y: y + 42, z: z + 25 });
    vinylDisc(B, x, y + 86, z + 26, 23, {});
    L.add('glow', new THREE.TorusGeometry(35, 3, 8, 30, Math.PI), { x, y: y + 84, z: z + 27, c: '#ff3fa4', l: 2.6 });
    for (let k = 0; k < 5; k++)
      L.add('glow', bx(9, 38, 4), {
        x: x - 26 + k * 13,
        y: y + 30,
        z: z + 25,
        c: ['#ff3fa4', '#ffb01c', '#19e0cf', '#ffb01c', '#ff3fa4'][k],
        l: 2,
      });
    return { body: B.build(MATS), light: L.build(MATS) };
  }
  function spikes() {
    const P = new Pile();
    for (const s of LEVEL.spk)
      for (let i = 0; i < 5; i++) {
        const x = s.x + 8 + i * 16;
        P.add('gloss', new THREE.ConeGeometry(9, 44 + rnd(i) * 14, 7), {
          x,
          y: -s.y + 20,
          z: (i % 2) * 22 - 8,
          rz: (rnd(i + 3) - 0.5) * 0.5,
          c: '#4a1050',
        }).add('glow', new THREE.ConeGeometry(2.4, 18, 6), {
          x: x + (rnd(i + 3) - 0.5) * -14,
          y: -s.y + 44,
          z: (i % 2) * 22 - 6,
          rz: (rnd(i + 3) - 0.5) * 0.5,
          c: '#5ff6e6',
          l: 3,
        });
      }
    LEVEL.spk.forEach(q => glo(1, q.x + q.w / 2, -q.y + 40, 30, '#19e0cf', 7, 40));
    return P.build(MATS);
  }
  /** Il giradischi gigante: porta del finale a grandezza piena, traguardo dei livelli in piccolo. */
  function record(r = 215) {
    const P = new Pile(),
      k = r / 215;
    vinylDisc(P, 0, 0, 0, r, {});
    P.add('gold', new THREE.TorusGeometry(r, 9 * k, 12, 80)).add(
      'glow',
      new THREE.TorusGeometry(80 * k, 3 * k, 8, 60),
      { z: 9 * k, c: '#ffb01c', l: 2.4 },
    );
    const light = keep('porta', () => new THREE.MeshBasicMaterial({ color: C3('#fff0cc').multiplyScalar(3.4) }));
    const core = M(cyl(76 * k, 76 * k, 6 * k, 48).rotateX(1.57), light);
    core.castShadow = false;
    return { disc: P.build(MATS), core };
  }

  return {
    SM, PV, glows, low0, terrain, lawn, decorate, near, skyline, makePlat, props, lamps, splashes,
    coin, page, notebook, walkman, jukebox, spikes, record,
  };
})();
