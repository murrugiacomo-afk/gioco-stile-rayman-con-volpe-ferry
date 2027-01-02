'use strict';
/* Cassetta degli attrezzi 3D: scultura da campi di distanza, pietra, pellicce, texture. Tutto generato. */
const C3 = h => new THREE.Color(h), V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/* ---- campi di distanza ---- */
const SD = {
  ell: (x, y, z, cx, cy, cz, a, b, c) => { x -= cx; y -= cy; z -= cz; const k = Math.hypot(x / a, y / b, z / c), q = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return q ? k * (k - 1) / q : -Math.min(a, b, c); },
  cap: (x, y, z, a, b, r1, r2 = r1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - lerp(r1, r2, t); },
  box: (x, y, z, cx, cy, cz, a, b, c, r) => { x = Math.abs(x - cx) - a + r; y = Math.abs(y - cy) - b + r; z = Math.abs(z - cz) - c + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; },
  u: (a, b, k = 4) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; },
  s: (a, b, k = 2) => -SD.u(-a, b, k),
};
const n3 = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), h = (a, b, c) => rnd(a * 1.7 + b * 57.3 + c * 113.9), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z); return lerp(lerp(lerp(h(X, Y, Z), h(X + 1, Y, Z), u), lerp(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v), lerp(lerp(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), lerp(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v), w) * 2 - 1; };
/* Da campo di distanza a mesh liscia (surface nets) */
function sculpt(f, a, b, st, col) {
  const nx = Math.ceil((b[0] - a[0]) / st) + 1, ny = Math.ceil((b[1] - a[1]) / st) + 1, nz = Math.ceil((b[2] - a[2]) / st) + 1, D = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k), vi = new Int32Array(D.length).fill(-1), P = [], I = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[id(i, j, k)] = f(a[0] + i * st, a[1] + j * st, a[2] + k * st);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0, X = 0, Y = 0, Z = 0, n = 0; const d = []; for (let c = 0; c < 8; c++) { d[c] = D[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (d[c] < 0) m |= 1 << c; } if (!m || m === 255) continue;
    for (let c = 0; c < 8; c++) for (const q of [1, 2, 4]) if (!(c & q)) { const e = c | q; if (d[c] < 0 !== d[e] < 0) { const t = d[c] / (d[c] - d[e]); X += (c & 1) + (q === 1 ? t : 0); Y += (c >> 1 & 1) + (q === 2 ? t : 0); Z += (c >> 2) + (q === 4 ? t : 0); n++; } }
    vi[id(i, j, k)] = P.length / 3; P.push(a[0] + (i + X / n) * st, a[1] + (j + Y / n) * st, a[2] + (k + Z / n) * st);
  }
  const quad = (p, q, r, s, flip) => { if (p < 0 || q < 0 || r < 0 || s < 0) return; flip ? I.push(p, r, q, p, s, r) : I.push(p, q, r, p, r, s); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = D[id(i, j, k)] < 0;
    if (o !== D[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], !o);
    if (o !== D[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], !o);
    if (o !== D[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], !o); }
  const N = [], CC = [], U = [], c = new THREE.Color(), e = st * .5;
  for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; let X = f(x + e, y, z) - f(x - e, y, z), Y = f(x, y + e, z) - f(x, y - e, z), Z = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(X, Y, Z) || 1; N.push(X / l, Y / l, Z / l); c.set(col ? typeof col === 'function' ? col(x, y, z) : col : '#fff'); CC.push(c.r, c.g, c.b); U.push(x / 40 + z / 40, y / 40); }
  const g = new THREE.BufferGeometry(), F = (n, d, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(d, s)); F('position', P, 3); F('normal', N, 3); F('color', CC, 3); F('uv', U, 2); g.setIndex(I); return g;
}
/* ---- pietra: un cubo smussato e consumato, uv in scala mondo ---- */
function block(w, h, d, s = 1, bev = 9, amp = 3) {
  const g = new THREE.BoxGeometry(w, h, d, clamp(Math.round(w / 26), 3, 9), clamp(Math.round(h / 26), 2, 7), 3), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, b = Math.min(bev, w / 3, h / 3, d / 3), v = V3(), q = V3(), cl = new Float32Array(p.count * 3), base = .82 + rnd(s + 5) * .3, wm = (rnd(s + 6) - .5) * .12;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); q.set(clamp(v.x, -w / 2 + b, w / 2 - b), clamp(v.y, -h / 2 + b, h / 2 - b), clamp(v.z, -d / 2 + b, d / 2 - b));
    const ax = Math.abs(n.getX(i)) > .5, ay = Math.abs(n.getY(i)) > .5; u.setXY(i, (ax ? v.z : v.x) / 190 + rnd(s) * 7, (ay ? v.z : v.y) / 190 + rnd(s + 3) * 7);
    const D = v.clone().sub(q).normalize(), eg = (Math.abs(v.x) > w / 2 - 1 ? 1 : 0) + (Math.abs(v.y) > h / 2 - 1 ? 1 : 0) + (Math.abs(v.z) > d / 2 - 1 ? 1 : 0), sh = base * (eg > 1 ? 1.28 + n3(v.x * .1 + s, v.y * .1, 7) * .4 : .92) * lerp(.72, 1.08, clamp(v.y / h + .5, 0, 1)); cl[i * 3] = sh * (1 + wm); cl[i * 3 + 1] = sh; cl[i * 3 + 2] = sh * (1 - wm); const k = n3(v.x * .05 + s * 9, v.y * .05, v.z * .05) * amp; v.copy(q).addScaledVector(D, b + k); p.setXYZ(i, v.x, v.y, v.z); D.x += n3(v.x * .06 + s, v.y * .06, 3) * .22; D.y += n3(v.x * .06, v.y * .06 + s, 9) * .15; D.normalize(); n.setXYZ(i, D.x, D.y, D.z);
  } g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); return g;
}
/* ---- unisce molte geometrie in poche draw call ---- */
class Pile {
  constructor() { this.m = {}; }
  add(k, geo, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(), M = new THREE.Matrix4().compose(V3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), typeof o.s === 'number' ? V3(o.s, o.s, o.s) : V3(...(o.s || [1, 1, 1]))); g.applyMatrix4(M); if (o.M) g.applyMatrix4(o.M);
    const n = g.attributes.position.count, c = C3(o.c || '#fff'), L = o.l || 1, old = g.attributes.color, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = c.r * L * (old ? old.getX(i) : 1); col[i * 3 + 1] = c.g * L * (old ? old.getY(i) : 1); col[i * 3 + 2] = c.b * L * (old ? old.getZ(i) : 1); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); if (o.uv) { const u = g.attributes.uv; for (let i = 0; i < n; i++) u.setXY(i, u.getX(i) * o.uv[0], u.getY(i) * o.uv[1]); } (this.m[k] = this.m[k] || []).push(g); return this;
  }
  build(mats, shadow = true) {
    const G = new THREE.Group(); for (const k in this.m) { const L = this.m[k], n = L.reduce((a, g) => a + g.attributes.position.count, 0), g = new THREE.BufferGeometry(); for (const [a, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const A = new Float32Array(n * s); let o = 0; for (const q of L) { A.set(q.attributes[a].array, o); o += q.attributes[a].array.length; } g.setAttribute(a, new THREE.BufferAttribute(A, s)); } const me = new THREE.Mesh(g, mats[k]); me.castShadow = shadow && !mats[k].userData.noShadow; me.receiveShadow = true; G.add(me); } return G;
  }
}
/* ---- pelliccia: gusci sovrapposti che si diradano verso la punta ---- */
function furGeo(g0, N, L0 = 1) { const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count, o = new THREE.BufferGeometry(); for (const [a, s] of [['position', 3], ['normal', 3], ['color', 3]]) { const A = new Float32Array(n * s * N); for (let i = 0; i < N; i++) A.set(g.attributes[a].array, i * n * s); o.setAttribute(a, new THREE.BufferAttribute(A, s)); } const L = new Float32Array(n * N); for (let i = 0; i < N; i++) L.fill((i + L0) / N, i * n, (i + 1) * n); o.setAttribute('aL', new THREE.BufferAttribute(L, 1)); return o; }
const BEND = `vec3 bendP(vec3 p){ float d=clamp(length(p)/90.,0.,1.3); return p+uBend*d*d; }`;
function furMat(o = {}, shell = true) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough || .85, metalness: 0, envMapIntensity: .6, color: o.color || '#fff' }), U = m.userData.u = { uLen: { value: o.len || 6 }, uDen: { value: o.den || .8 }, uGrav: { value: o.grav || V3(0, -.35, 0) }, uBend: { value: V3() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${shell ? 'attribute float aL;varying float vL;varying vec3 vQ;' : ''}uniform float uLen;uniform vec3 uGrav,uBend;${BEND}`).replace('#include <begin_vertex>', shell ? `vL=aL;vQ=position;vec3 transformed=bendP(position+normalize(normal+uGrav*aL*aL)*uLen*aL);` : 'vec3 transformed=bendP(position);');
    if (shell) s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vL;varying vec3 vQ;uniform float uDen;float fh(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 q=vQ*uDen,id=floor(q);float h=fh(id+7.);vec3 j=vec3(fh(id+1.),fh(id+2.),fh(id+3.))*.5-.25;float dd=length(fract(q)-.5-j);if(vL>.001&&(h*1.12<vL*.95||dd>(1.05-vL)*.66+.06))discard;diffuseColor.rgb*=mix(.42,1.3,vL)*(.82+.36*fh(id+5.));`);
    RIMG(s); if (shell) s.fragmentShader = s.fragmentShader.replace('outgoingLight+=uRimC*rf', 'outgoingLight+=uRimC*rf*(.3+vL)');
  }; m.customProgramCacheKey = () => 'fur' + shell; return m;
}
function fur(geo, o, N = 12) { const G = new THREE.Group(), a = furMat(o, false), b = furMat(o); a.color.multiplyScalar(.6); b.userData.u.uBend = a.userData.u.uBend; const m = new THREE.Mesh(geo, a), s = new THREE.Mesh(furGeo(geo, N), b); m.castShadow = true; m.receiveShadow = s.receiveShadow = true; G.add(m, s); G.u = b.userData.u; G.mats = [a, b]; return G; }
/* ---- texture ---- */
const TEX = (() => {
  const h2 = (x, y, P) => rnd(((x % P + P) % P) * 1.31 + ((y % P + P) % P) * 71.7 + P), f = t => t * t * (3 - 2 * t);
  const vn = (x, y, P) => { const X = Math.floor(x), Y = Math.floor(y), u = f(x - X), v = f(y - Y); return lerp(lerp(h2(X, Y, P), h2(X + 1, Y, P), u), lerp(h2(X, Y + 1, P), h2(X + 1, Y + 1, P), u), v); };
  const fbm = (x, y, P, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vn(x * P, y * P, P); P *= 2; a *= .5; } return s; };
  const S = 256;
  function maps(hf, str, dark = .5, rep = 1) {
    const H = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) H[y * S + x] = hf(x / S, y / S); const at = (x, y) => H[((y + S) % S) * S + (x + S) % S];
    const mk = F => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), d = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const r = F(x, y), i = (y * S + x) * 4; d.data[i] = r[0]; d.data[i + 1] = r[1]; d.data[i + 2] = r[2]; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
    const normalMap = mk((x, y) => { const X = (at(x - 1, y) - at(x + 1, y)) * str, Y = (at(x, y + 1) - at(x, y - 1)) * str, l = Math.hypot(X, Y, 1); return [X / l * 127 + 128, Y / l * 127 + 128, 127 / l + 128]; });
    const map = mk((x, y) => { const v = clamp(lerp(dark, 1.06, at(x, y)), 0, 1) * 255; return [v, v, v]; }); map.encoding = THREE.sRGBEncoding; const roughnessMap = mk((x, y) => { const v = 255 * clamp(.98 - at(x, y) * .42, 0, 1); return [v, v, v]; }); return { map, normalMap, roughnessMap };
  }
  const crack = (x, y, P) => Math.abs(fbm(x, y, P, 3) * 2 - .88);
  return {
    stone: () => maps((x, y) => { const c = Math.min(1, crack(x, y, 4) * 9) * .3 + Math.min(1, crack(y + .3, x, 7) * 7) * .12; return c + fbm(x, y, 9, 4) * .62; }, 5, .28),
    brick: () => maps((x, y) => { const R = 6, r = Math.floor(y * R), k = 4, o = (r % 2) * .5 + rnd(r) * .2, X = x * k + o, i = Math.floor(X), u = X - i, v = y * R - r, w = .06 + vn(x * 24, y * 24, 24) * .05, e = Math.min(Math.min(u, 1 - u) * 1.5, Math.min(v, 1 - v)); return clamp(e / w - .25, 0, 1) * (.42 + rnd(((i % k) + k) % k * 9 + r * 31) * .3) + fbm(x, y, 14, 3) * .32; }, 4.5, .2),
    wood: () => maps((x, y) => { const p = Math.floor(x * 4), u = x * 4 - p; return clamp(Math.min(u, 1 - u) * 22, 0, 1) * (.35 + .35 * Math.abs(sin((y * 2 + fbm(x, y, 4) * 1.6 + p * 3) * 9 + x * 60))) + fbm(x * 1, y, 16, 3) * .3; }, 3, .3),
    roof: () => maps((x, y) => { const R = 8, r = Math.floor(y * R), X = x * 7 + (r % 2) * .5, u = X - Math.floor(X), v = y * R - r; return clamp(1.1 - Math.hypot((u - .5) * 1.7, v * .8), 0, 1) * .8 + .2 * fbm(x, y, 12, 3); }, 4, .15),
    foam: () => maps((x, y) => clamp(vn(x * 40, y * 40, 40) * 1.7 - .1, 0, 1) * .6 + fbm(x, y, 12, 3) * .4, 3.5, .55),
    vinyl() { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), G = g.createImageData(512, 512); for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const X = x - 256, Y = y - 256, r = Math.hypot(X, Y) || 1, s = sin(r * 1.9) * .5 * (r > 90 && r < 246 ? 1 : 0), i = (y * 512 + x) * 4; G.data[i] = 128 + X / r * s * 127; G.data[i + 1] = 128 - Y / r * s * 127; G.data[i + 2] = 230; G.data[i + 3] = 255; } g.putImageData(G, 0, 0); return new THREE.CanvasTexture(c); },
    label(c1, c2) { return TEX.draw(256, g => { g.fillStyle = c1; g.fillRect(0, 0, 256, 256); g.fillStyle = c2; for (let i = 0; i < 12; i += 2) { g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 190, i / 12 * TAU, (i + 1) / 12 * TAU); g.fill(); } g.fillStyle = c1; g.beginPath(); g.arc(128, 128, 52, 0, TAU); g.fill(); g.fillStyle = '#120818'; g.beginPath(); g.arc(128, 128, 13, 0, TAU); g.fill(); }); },
    draw(s, f, srgb = true) { const c = document.createElement('canvas'); c.width = c.height = s; f(c.getContext('2d'), s); const t = new THREE.CanvasTexture(c); if (srgb) t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; },
    glass: () => TEX.draw(256, g => { const c = ['#ff2f8e', '#ffb01c', '#18d8c4', '#7a3cff', '#ff6a1c']; for (let k = 11; k >= 0; k--) { g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = k * 15 + 8 + sin(a * 5 + k * .7) * 9; g.lineTo(128 + cos(a) * r, 128 + sin(a) * r); } g.fillStyle = c[k % 5]; g.fill(); g.strokeStyle = '#0c0212'; g.lineWidth = 5; g.stroke(); } g.lineWidth = 8; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + cos(i / 6 * TAU) * 200, 128 + sin(i / 6 * TAU) * 200); g.stroke(); } g.strokeRect(0, 0, 256, 256); }),
    pane: () => TEX.draw(128, g => { const G = g.createLinearGradient(0, 0, 0, 128); G.addColorStop(0, '#ffcf7c'); G.addColorStop(1, '#a8541c'); g.fillStyle = G; g.fillRect(0, 0, 128, 128); g.fillStyle = '#0a0d16'; g.fillRect(58, 0, 12, 128); g.fillRect(0, 52, 128, 10); g.strokeStyle = '#0a0d16'; g.lineWidth = 14; g.strokeRect(0, 0, 128, 128); }),
    soft: () => TEX.draw(64, g => { const G = g.createRadialGradient(32, 32, 0, 32, 32, 32); G.addColorStop(0, '#fff'); G.addColorStop(.25, '#ffffff99'); G.addColorStop(1, '#fff0'); g.fillStyle = G; g.fillRect(0, 0, 64, 64); }, false),
  };
})();
/* ======================================================================
   SARTORIA: tutto ciò che serve ai personaggi "scolpiti".
   Ogni vertice porta colore dipinto (gradienti, occlusione, spigoli consumati), tinta del guardaroba e tipo di materia;
   un solo shader legge un pacco di rilievi (pelo, ciocche, tela, maglia, cuoio, metallo, sughero, denim). Poche draw call.
   ====================================================================== */
const SAR = (() => {
  const LAY = { fur: 0, hair: 1, cloth: 2, knit: 3, leather: 4, metal: 5, cork: 6, denim: 7, skin: 8 };
  /* colori: esadecimale -> lineare */
  const cc = {}, L = h => cc[h] || (cc[h] = (() => { const n = parseInt(h.length < 5 ? h.replace(/[^#]/g, '$&$&').slice(1) : h.slice(1), 16), c = { r: (n >> 16) / 255, g: (n >> 8 & 255) / 255, b: (n & 255) / 255 }, f = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return [f(c.r), f(c.g), f(c.b)]; })());
  const mix = (a, b, k) => { k = k < 0 ? 0 : k > 1 ? 1 : k; const r = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; if (a.length > 3) for (let i = 3; i < a.length; i++) r[i] = a[i]; return r; };
  const ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  /* ---- rilievi ---- */
  let det = null;
  function detail() {
    if (det) return det; const S = 256, N = 9, D = new Uint8Array(S * S * 4 * N), R = new Float32Array(4096); for (let i = 0; i < 4096; i++) R[i] = rnd(i * 1.37 + 3);
    const vn = (x, y, P, Q) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = ((X % P) + P) % P, b = (a + 1) % P, c = ((Y % Q) + Q) % Q, d = (c + 1) % Q, h = (i, j) => R[(i * 57 + j * 131 + P * 7) & 4095]; return (h(a, c) * (1 - u) + h(b, c) * u) * (1 - v) + (h(a, d) * (1 - u) + h(b, d) * u) * v; };
    const n = (u, v, P, Q = P) => vn(u * P, v * Q, P, Q), fb = (u, v, P) => n(u, v, P) * .5 + n(u, v, P * 2) * .27 + n(u, v, P * 4) * .15 + n(u, v, P * 8) * .08;
    const cell = (u, v, P) => { const x = u * P, y = v * P, X = Math.floor(x), Y = Math.floor(y); let a = 9, b = 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const p = ((X + i) % P + P) % P, q = ((Y + j) % P + P) % P, dx = X + i + R[(p * 57 + q * 131) & 4095] - x, dy = Y + j + R[(p * 91 + q * 37 + 999) & 4095] - y, d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return [a, b - a]; };
    const HF = [
      (u, v) => { const w = v + .012 * sin(u * TAU * 2 + 1) + .02 * n(u, v, 5); return n(u, w, 7, 56) * .55 + n(u, w, 13, 100) * .3 + n(u, v, 6, 16) * .25; },
      (u, v) => { const w = v + .015 * sin(u * TAU + v * TAU); return n(u, w, 2, 26) * .6 + n(u, w, 3, 72) * .42; },
      (u, v) => (.5 + .5 * sin(u * TAU * 34)) * (.5 + .5 * sin(v * TAU * 34)) * .4 + (.5 + .5 * sin((u + v) * TAU * 34)) * .14 + fb(u, v, 5) * .8,
      (u, v) => { const q = u * 9 % 1, r = Math.min(1, Math.sin(q * Math.PI) * 1.7); return r * .8 + .2 * (.5 + .5 * sin((v * 30 + Math.abs(q - .5) * 1.4) * TAU)) * r + n(u, v, 40) * .1; },
      (u, v) => { const c = cell(u + n(u, v, 6) * .05, v, 17); return Math.min(1, c[1] * 3.2) * .36 + fb(u, v, 4) * .7 - Math.max(0, .06 - Math.abs(fb(u, v, 3) - .5)) * 4; },
      (u, v) => { let s = .5 + (n(u, v, 4, 90) - .5) * .12 + (n(v, u, 3, 80) - .5) * .1; for (let i = 0; i < 9; i++) { const a = R[i * 7] * 3, d = Math.abs(((u * Math.round(cos(a) * 3) + v * Math.round(sin(a) * 3) + R[i * 7 + 1]) % 1 + 1) % 1 - .5); if (d < .006 && n(u, v, 5 + i) > .55) s -= .35; } return s + (fb(u, v, 6) - .5) * .5; },
      (u, v) => { const c = cell(u + n(u, v, 9) * .03, v, 13), d = cell(v, u, 31); let h = Math.min(1, c[1] * 2.4) * .3 + R[(c[0] * 40 | 0) & 63] * .06 + Math.min(1, d[1] * 3) * .16 + fb(u, v, 5) * .5; const p = n(u, v, 11, 22); if (p > .74) h -= (p - .74) * 2.6; return h; },
      (u, v) => (.5 + .5 * sin((u + v * 1) * TAU * 30)) * .34 + n(u, v, 8, 64) * .24 + fb(u, v, 4) * .6,
      (u, v) => fb(u, v, 7) * .6 + n(u, v, 60) * .2,
    ], H = new Float32Array(S * S);
    HF.forEach((f, k) => { let lo = 9, hi = -9; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const h = f(x / S, y / S); H[y * S + x] = h; if (h < lo) lo = h; if (h > hi) hi = h; } const o = k * S * S * 4, at = (x, y) => H[(y & 255) * S + (x & 255)]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = o + (y * S + x) * 4; D[i] = clamp(128 + (at(x + 1, y) - at(x - 1, y)) * 300, 0, 255); D[i + 1] = clamp(128 + (at(x, y + 1) - at(x, y - 1)) * 300, 0, 255); D[i + 2] = (at(x, y) - lo) / (hi - lo) * 255; D[i + 3] = 255; } });
    det = new THREE.DataArrayTexture(D, S, S, N); det.format = THREE.RGBAFormat; det.wrapS = det.wrapT = THREE.RepeatWrapping; det.magFilter = THREE.LinearFilter; det.minFilter = THREE.LinearMipmapLinearFilter; det.generateMipmaps = true; det.anisotropy = 4; det.userData = { keep: true }; det.needsUpdate = true; return det;
  }
  /* ---- da campo di distanza a mesh: salta i blocchi vuoti, poi dipinge occlusione e curvatura ---- */
  function carve(f, a, b, st, col, o = {}) {
    const nx = Math.ceil((b[0] - a[0]) / st) + 1, ny = Math.ceil((b[1] - a[1]) / st) + 1, nz = Math.ceil((b[2] - a[2]) / st) + 1, D = new Float32Array(nx * ny * nz), nn = nx * ny, B = 4, lim = B * st * .87 * (o.safe || 1.5);
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
      const h = (B - 1) / 2 * st, c = f(a[0] + i * st + h, a[1] + j * st + h, a[2] + k * st + h), sk = Math.abs(c) > lim, K = Math.min(nz, k + B), J = Math.min(ny, j + B), I = Math.min(nx, i + B);
      for (let r = k; r < K; r++) for (let q = j; q < J; q++) for (let p = i; p < I; p++) D[p + nx * q + nn * r] = sk ? c : f(a[0] + p * st, a[1] + q * st, a[2] + r * st);
    }
    const vi = new Int32Array(D.length).fill(-1), P = [], I = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], d = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const o0 = i + nx * j + nn * k; let m = 0; for (let c = 0; c < 8; c++) { d[c] = D[o0 + (c & 1) + (c >> 1 & 1) * nx + (c >> 2) * nn]; if (d[c] < 0) m |= 1 << c; } if (!m || m === 255) continue;
      let X = 0, Y = 0, Z = 0, n = 0; for (const [c, e] of E) if ((d[c] < 0) !== (d[e] < 0)) { const t = d[c] / (d[c] - d[e]), ax = c ^ e; X += (c & 1) + (ax === 1 ? t : 0); Y += (c >> 1 & 1) + (ax === 2 ? t : 0); Z += (c >> 2) + (ax === 4 ? t : 0); n++; }
      vi[o0] = P.length / 3; P.push(a[0] + (i + X / n) * st, a[1] + (j + Y / n) * st, a[2] + (k + Z / n) * st);
    }
    const quad = (p, q, r, s, fl) => { if (p < 0 || q < 0 || r < 0 || s < 0) return; fl ? I.push(p, r, q, p, s, r) : I.push(p, q, r, p, r, s); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = i + nx * j + nn * k, s = D[q] < 0; if (s !== D[q + 1] < 0) quad(vi[q - nx - nn], vi[q - nn], vi[q], vi[q - nx], !s); if (s !== D[q + nx] < 0) quad(vi[q - 1 - nn], vi[q - 1], vi[q], vi[q - nn], !s); if (s !== D[q + nn] < 0) quad(vi[q - 1 - nx], vi[q - nx], vi[q], vi[q - 1], !s); }
    const n = P.length / 3, N = new Float32Array(n * 3), C = new Float32Array(n * 3), M = new Float32Array(n * 4), W = new Float32Array(n), e = st * .45, oc = o.occ, sc = o.as || 1, ft = oc ? (x, y, z) => Math.min(f(x, y, z), oc(x, y, z)) : f, T = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    for (let i = 0; i < n; i++) {
      let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], X = 0, Y = 0, Z = 0, av = 0; for (const t of T) { const v = f(x + t[0] * e, y + t[1] * e, z + t[2] * e); X += t[0] * v; Y += t[1] * v; Z += t[2] * v; av += v; }
      const l = Math.hypot(X, Y, Z) || 1; X /= l; Y /= l; Z /= l; const g = Math.max(.4, l / (4 * e)), f0 = clamp(f(x, y, z) / g, -st * .5, st * .5); x -= X * f0; y -= Y * f0; z -= Z * f0; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
      let cv = 0; const w = 1.5 * sc; for (const t of T) cv += f(x + t[0] * w * .58, y + t[1] * w * .58, z + t[2] * w * .58); cv = clamp(cv / 4 / w * 3.2, -1, 1);
      let q = 0; for (const s of [1.4, 3.4, 7, 12]) { const t = s * sc; q += .29 * Math.max(0, 1 - ft(x + X * t, y + Y * t, z + Z * t) / t); } const ao = 1 - Math.min(.86, q);
      N[i * 3] = X; N[i * 3 + 1] = Y; N[i * 3 + 2] = Z; const c = col(x, y, z, [X, Y, Z], cv, ao), k = 1 + cv * (cv > 0 ? o.edge || .16 : .34); C[i * 3] = c[0] * ao ** .85 * k; C[i * 3 + 1] = c[1] * ao ** 1.12 * k; C[i * 3 + 2] = c[2] * ao ** 1.1 * k;
      M[i * 4] = o.lay || 0; M[i * 4 + 1] = c[3] || 0; M[i * 4 + 2] = c[4] === undefined ? o.rough || .85 : c[4]; M[i * 4 + 3] = c[5] === undefined ? o.metal || 0 : c[5]; if (o.wt) W[i] = o.wt(x, y, z);
    }
    return { P, N, C, M, W, U: new Float32Array(n * 2), I };
  }
  /* ---- ciocca modellata: spina curva, sezione a mandorla con solchi, punta affilata ---- */
  const c3 = V3(), t3 = V3(), n3v = V3(), b3 = V3();
  function lock(pts, w, th, out, col, o = {}) {
    const cu = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), n = o.n || 10, K = o.k || 10, len = cu.getLength(), P = [], C = [], U = [], M = [], I = [], sd = o.seed || 0, gr = o.gr === undefined ? .13 : o.gr, up = V3(...out).normalize(), sh = o.shape || (t => (.25 + .75 * Math.sin(Math.min(1, t * 2.3) * Math.PI / 2)) * Math.pow(1 - t, .55) * (1.28 - .28 * t)), v0 = rnd(sd) * 3, dk = o.dk || .6;
    for (let i = 0; i <= n; i++) {
      const t = i / n, q = t < .001 ? .0001 : t; cu.getPoint(t, c3); cu.getTangent(q, t3); if (o.tw) n3v.copy(up).applyAxisAngle(t3, o.tw * t); else n3v.copy(up); n3v.addScaledVector(t3, -n3v.dot(t3)).normalize(); b3.crossVectors(t3, n3v); const s = i === n ? .03 : sh(t);
      for (let j = 0; j < K; j++) { const A = j / K * TAU, sa = sin(A), ca = cos(A), g = 1 - gr * (.5 + .5 * cos(A * 5 + sd)) * (sa > 0 ? 1 : .4), h = th * s * sa * g * (sa > 0 ? 1 : .6), x = w * s * ca * (1 - .12 * Math.abs(sa)); P.push(c3.x + b3.x * x + n3v.x * h, c3.y + b3.y * x + n3v.y * h, c3.z + b3.z * x + n3v.z * h); const c = col(t, sa, sd), d = (.62 + .38 * ss(-.7, .5, sa)) * (dk + (1 - dk) * ss(0, .32, t)) * (.9 + .2 * g); C.push(c[0] * d, c[1] * d ** 1.2, c[2] * d ** 1.2); M.push(o.lay === undefined ? 11 : o.lay + 10, c[3] || 0, o.rough || .72, o.metal || 0); U.push(t * len / 30 + v0, Math.abs(j / K * 2 - 1) * w / 14 + v0); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K, c = a + K, d = b + K; I.push(a, b, c, b, d, c); }
    const N = normals(P, I); return { P, N, C: new Float32Array(C), M: new Float32Array(M), W: new Float32Array(P.length / 3).fill(o.w || 0), U: new Float32Array(U), I };
  }
  function normals(P, I) { const N = new Float32Array(P.length); for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2], X = y * w - z * v, Y = z * u - x * w, Z = x * v - y * u; for (const k of [a, b, c]) { N[k] += X; N[k + 1] += Y; N[k + 2] += Z; } } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }
  /* geometrie di three -> stessa stoffa */
  function prim(g, c, o = {}) { const n = g.attributes.position.count, C = new Float32Array(n * 3), M = new Float32Array(n * 4), q = Array.isArray(c) ? c : L(c); for (let i = 0; i < n; i++) { C.set(q.slice(0, 3), i * 3); M.set([(o.lay || 0) + (o.uv ? 10 : 0), q[3] || 0, o.rough === undefined ? .7 : o.rough, o.metal || 0], i * 4); } return { P: g.attributes.position.array, N: g.attributes.normal.array, C, M, W: new Float32Array(n).fill(o.w || 0), U: g.attributes.uv.array, I: g.index ? g.index.array : [...Array(n).keys()] }; }
  /* ---- cucitura: unisce i pezzi ---- */
  class Suit {
    constructor() { this.p = []; }
    add(q, o) { if (o) { const M = new THREE.Matrix4().compose(V3(o.x || 0, o.y || 0, o.z || 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), typeof o.s === 'object' ? V3(...o.s) : V3(o.s || 1, o.s || 1, o.s || 1)), R = new THREE.Matrix3().getNormalMatrix(M), v = V3(), P = new Float32Array(q.P.length), N = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { v.set(q.P[i], q.P[i + 1], q.P[i + 2]).applyMatrix4(M); P[i] = v.x; P[i + 1] = v.y; P[i + 2] = v.z; v.set(q.N[i], q.N[i + 1], q.N[i + 2]).applyMatrix3(R).normalize(); N[i] = v.x; N[i + 1] = v.y; N[i + 2] = v.z; } let I = q.I; if (M.determinant() < 0) { I = Array.from(I); for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } } q = { ...q, P, N, I }; } this.p.push(q); return this; }
    geo() { let n = 0, m = 0; for (const q of this.p) { n += q.P.length / 3; m += q.I.length; } const g = new THREE.BufferGeometry(), I = new Uint32Array(m); for (const [k, a, s] of [['P', 'position', 3], ['N', 'normal', 3], ['C', 'color', 3], ['M', 'aM', 4], ['W', 'aW', 1], ['U', 'uv', 2]]) { const A = new Float32Array(n * s); let o = 0; for (const q of this.p) { A.set(q[k], o); o += q[k].length; } g.setAttribute(a, new THREE.BufferAttribute(A, s)); } let o = 0, b = 0; for (const q of this.p) { for (let i = 0; i < q.I.length; i++) I[o + i] = q.I[i] + b; o += q.I.length; b += q.P.length / 3; } g.setIndex(new THREE.BufferAttribute(I, 1)); this.p = null; return g; }
  }
  /* ---- shader ---- */
  const BEZ = `uniform vec3 uB[4];uniform vec3 uFr;uniform float uLn,uWd;
void bez(vec3 r,vec3 n,out vec3 p,out vec3 m){float t=clamp(r.y/uLn,0.,1.),h=1.-t;p=uB[0]*h*h*h+uB[1]*3.*h*h*t+uB[2]*3.*h*t*t+uB[3]*t*t*t;vec3 T=normalize((uB[1]-uB[0])*h*h+(uB[2]-uB[1])*2.*h*t+(uB[3]-uB[2])*t*t+vec3(1e-4,1e-4,0.));vec3 X=normalize(uFr-T*dot(uFr,T)),Z=cross(X,T);p+=(X*r.x+Z*r.z)*uWd+T*(r.y-t*uLn);m=X*n.x+T*n.y+Z*n.z;}`;
  const JAW = 'uniform float uJaw,uSm;attribute float aW;vec3 jawP(vec3 p,float w){float a=-uJaw*w;vec2 c=p.xy-vec2(5.,-6.);return vec3(vec2(5.,-6.)+vec2(c.x*cos(a)-c.y*sin(a),c.x*sin(a)+c.y*cos(a)),p.z);}';
  /* molle nel vertice: uv = (peso, quale molla 1-3), aW = quanto sale il labbro di sotto a bocca chiusa (negativo: denti che rientrano) */
  const SPR = `attribute float aW;uniform vec3 uS[3],uPv[3];uniform vec4 uF;uniform float uOnF;
vec3 sprR(vec3 q,vec3 s,float w){float a=s.x*w,b=s.y*w;q=vec3(q.x*cos(a)-q.y*sin(a),q.x*sin(a)+q.y*cos(a),q.z);return vec3(q.x,q.y*cos(b)-q.z*sin(b),q.y*sin(b)+q.z*cos(b));}
vec3 sprN(vec3 n,vec2 u){int i=int(u.y+.5);return i>0?sprR(n,uS[i-1],u.x):n;}
vec3 sprP(vec3 p,vec2 u,float w){int i=int(u.y+.5);if(i>0){vec3 s=uS[i-1],v=uPv[i-1];return v+sprR((p-v)*(1.-clamp(s.z*min(1.,u.x*4.),0.,1.)),s,u.x);}if(uOnF<.5)return p;if(uOnF>1.5){float k=smoothstep(-6.2,-9.4,p.y+uF.y*0.)*smoothstep(1.,19.,p.x);p.y-=k*uF.x*17.;p.x-=k*uF.x*(6.+max(0.,p.x-20.)*.35);p.y+=(1.-k)*uF.x*smoothstep(10.,34.,p.x)*3.5;return p;}
float c=-10.+p.z*p.z*.026+p.z*.07,d=p.y-c,k=(p.z-1.)*(p.z-1.)/170.,m=exp(-d*d/70.)*smoothstep(2.,12.,p.x)*smoothstep(1.,-3.,p.y);if(w>0.)p.y+=w*(1.-uF.x);else p.x+=w*(1.-min(uF.x,1.));p.y+=m*(uF.y*min(k,1.6)*4.5+uF.w*p.z*.22);p.z=mix(p.z,(p.z-1.)*.56+1.,uF.z*m);p.x+=uF.z*m*2.4;return p;}`;
  const spring = face => ({ uS: { value: [V3(), V3(), V3()] }, uPv: { value: [V3(), V3(), V3()] }, uF: { value: new THREE.Vector4(1, 0, 0, 0) }, uOnF: { value: face || 0 } });
  /* disegno a mano nel pixel: occhi (calotta, uv piane) e bocca (coordinate della testa a riposo) */
  const EYE = `{vec2 q=vUu*2.-1.;float r=length(q),aa=fwidth(r)*1.1+.004,w=max(.055,fwidth(q.y)*.75);if(r>1.)discard;
float op=clamp(uE.x,0.,1.),x=q.x,cl=smoothstep(.3,.0,op),yT=mix(-.42,1.02,op)+uE.z*x*(1.-abs(op*2.-1.)*.6)+mix(.06*(1.-x*x),(x*x-1.)*.2+.12,cl)*step(op,.97),yB=mix(-1.2,-.1,uE.y)+uE.y*.2*(1.-x*x)*-1.;
vec3 wh=mix(vec3(.93,.88,.84),vec3(.50,.40,.70),smoothstep(.25,-.05,yT-q.y)*.55*step(op,.96)+smoothstep(.0,.9,x)*.5);vec2 pp=(q-uE4.xy)/vec2(1.,1.18);float pz=max(uE4.z,min(.46,fwidth(r)*2.5)),pr=length(pp)/pz;
wh*=.93;wh=mix(vec3(.012,.008,.012),wh,smoothstep(1.-aa/pz,1.+aa/pz,pr));wh=mix(wh,vec3(1.),smoothstep(.3+aa/pz,.3-aa/pz,length((pp-vec2(-.25,.34)*pz)/pz)));
vec3 lid=uLid*(.82+.3*smoothstep(-.3,1.,q.y)),ink=vec3(.022,.008,.012);vec3 c=mix(wh,lid,smoothstep(-aa,aa,q.y-yT));c=mix(c,lid,smoothstep(aa,-aa,q.y-yB)*step(.01,uE.y));c=mix(c,lid*.96,smoothstep(.08,.03,op)*step(q.y,yT));
c=mix(c,ink,smoothstep(w*1.25+aa,w*1.25-aa,abs(q.y-yT))*step(op,.98));if(uE.y>.01)c=mix(c,ink,smoothstep(w*.6+aa,w*.6-aa,abs(q.y-yB)));
float rim=q.y>yT?.07:.1;rim=max(rim,fwidth(r)*(q.y>yT?.5:.95));float cr=smoothstep(1.-rim-aa,1.-rim+aa,r);c=mix(c,q.y>yT?mix(ink,uLid,.12):mix(ink,uLid*.9,cl),cr);diffuseColor.rgb=c;eyeK=smoothstep(aa,-aa,q.y-yT)*smoothstep(-aa,aa,q.y-yB);}`;
  const c3s = h => 'vec3(' + L(h).map(v => v.toFixed(4)).join(',') + ')';
  const TAI = `if(vLay<.5){float a=atan(vQ.z,vQ.x)/6.28318,w=abs(fract(a*7.+20.)-.5)*2.,w2=abs(fract(a*17.+20.3)-.5)*2.,e=vQ.y/uLn-.5+(w*.7+w2*.3)*.2,q=fwidth(vQ.y/uLn)+.002;vec3 c=mix(${c3s('#ca4f22')},${c3s('#9c2f12')},smoothstep(-q,q,e+.07+w2*.05)*.75);c=mix(c,${c3s('#f1d9b4')},smoothstep(-q,q,e));float u=a*24.+vQ.y*.05,y=vQ.y*.085,o=step(0.,e);c=mix(c,mix(${c3s('#8f2a10')},${c3s('#c79a6c')},o),cio(vec2(u,y),.2,.5)*mix(.75,.85,o));c=mix(c,mix(${c3s('#ee8a42')},${c3s('#fff4dc')},o),cio(vec2(u+7.5,y+.4),.13,.3)*.8);diffuseColor.rgb*=c;}`;
  const MOU = `if(vLay<.5){vec3 p=vQ;float Z=abs(p.z),t=p.x*.9+p.y*.5+60.,zz=abs(fract(t*.2)-.5)*2.,z2=abs(fract(t*.46+.2)-.5)*2.,l=(p.x>6.?mix(2.6,-1.4,smoothstep(8.,38.,p.x)):2.6-(6.-p.x)*.42)+((zz*.7+z2*.3)-.5)*4.4*smoothstep(7.,-3.,p.x),tp=p.x>12.?smoothstep(6.6,6.,Z+smoothstep(20.,40.,p.x)*1.6)*smoothstep(.3,.5,vN0.y):0.,q=fwidth(p.y-l)*.8+.05;
vec3 c=mix(${c3s('#ca4f22')},${c3s('#f1d9b4')},smoothstep(q,-q,p.y-l)*(1.-tp));
if(p.y>9.&&p.x<8.){float ea=smoothstep(.35,.6,vUu.y);vec3 A=vec3(-1.6,19.,11.8),B=vec3(-8.5,49.,20.),n=vec3(.9197,.1,.3799),D=B-A,r=vec3(p.xy,Z)-A;float t=clamp(dot(r,D)/dot(D,D),0.,1.);r-=D*t;float m=dot(r,n),d=sqrt(dot(r,r)+m*m*1.2)-mix(10.6,.6,pow(t,.95)),q2=fwidth(d)*.8+.05,fr=smoothstep(-.35,.1,dot(vec3(vN0.xy,abs(vN0.z)),n))*ea;vec3 bk=vec3(.024,.008,.012);
c=mix(c,bk,max(smoothstep(q2,-q2,d-1.5+smoothstep(30.,18.,p.y)*1.2)*fr,ea*smoothstep(-q2*2.,q2*2.,p.y-39.5+sin(p.z*2.)*.8+d*.6)));c=mix(c,mix(${c3s('#d8ab7e')},${c3s('#9c6248')},smoothstep(28.,18.,p.y)),smoothstep(q2,-q2,d)*fr);{float u=dot(r,normalize(cross(n,D)))/6.,h=t-.36-.16*(1.-abs(fract(u*1.4+.5)-.5)*4.)*.6-.1*(1.-abs(u)),q3=fwidth(h)*.8+.004;c=mix(c,${c3s('#f0d8b0')},smoothstep(q3,-q3,h)*smoothstep(q2,-q2,d+2.)*fr*smoothstep(1.,.8,abs(u)));}}
{float b=smoothstep(9.,2.,p.x)*smoothstep(16.,11.,p.y)*smoothstep(-19.,-14.,p.y),v=p.y*.2+p.x*.055,u=-p.x*.13+p.y*.03;if(b>0.){float o=smoothstep(-.4,.4,l-p.y);c=mix(c,mix(${c3s('#96300f')},${c3s('#cfa074')},o),cio(vec2(v*1.35,u),.24,.62)*b*.95);c=mix(c,mix(${c3s('#ee8a42')},${c3s('#fff6e2')},o),cio(vec2(v*1.35+5.3,u+.5),.17,.4)*b*.9);}}
diffuseColor.rgb*=c;float q4=fwidth(p.y)+.25,zz4=abs(fract(Z*.17+.2)-.5)*3.,f4=p.y-(20.5-Z*.10-max(0.,p.x)*.16-zz4*.8);oM*=1.-smoothstep(-q4,q4,f4)*step(p.y,34.)*smoothstep(.1,.3,vN0.x+.25)*step(p.x,24.);float j4=p.y+(p.x>6.?mix(10.8,6.6,smoothstep(8.,40.,p.x)):10.8+(6.-p.x)*.06);oM*=smoothstep(-q4,q4,j4+zz4*.35*step(p.x,8.));}
{vec3 p=vQ;float o=uF.x,X0=mix(17.5,13.,o)+uF.z*4.,X1=mix(29.,40.,smoothstep(.05,.3,o)),u=(p.x-23.)/6.,yc=-7.8-u*.45+uF.y*(u*u-.5)*1.5+uF.w*.55*u*sign(p.z);float px=length(vec2(dFdx(p.y),dFdy(p.y)));vec3 ink=vec3(.03,.008,.012);
if(p.y<4.&&p.x>8.){float W=max(.42,px*.6),dl=abs(p.y-yc),tp=smoothstep(X0-.6,X0+2.2,p.x)*smoothstep(X1+.6,X1-2.,p.x);if(o<.3)diffuseColor.rgb=mix(diffuseColor.rgb,ink,smoothstep(W*tp+px*.7+.02,W*tp-px*.3,dl)*step(X0-.6,p.x)*step(p.x,X1+.6)*smoothstep(.0,.35,tp)*(1.-smoothstep(.1,.3,o)));
float h=smoothstep(.04,.14,o);if(h>0.){vec3 v=vSP;float xm=mix(16.,10.,o),t=(v.x-xm)/mix(9.,13.,o),up=-7.4+o*3.5*smoothstep(10.,34.,v.x)-.02*(v.x-24.)-1.2*o*smoothstep(.35,.0,t),ln=t<=0.?0.:t<1.?sqrt(1.-(1.-t)*(1.-t)):1.,dp=(.9+o*17.6)*ln,py=length(vec2(dFdx(v.y),dFdy(v.y)))+.02;
float e=max(v.y-up,up-dp-v.y),f=smoothstep(py*.7,-py*.7,e)*step(0.,t);vec3 c=mix(vec3(.10,.008,.02),vec3(.03,.004,.012),smoothstep(up-dp,up,v.y));float s=(up-v.y)/max(dp,.1);c=mix(c,vec3(.60,.10,.15),smoothstep(.02,-.02,length(vec2((v.x-xm-7.)/9.,(s-1.03)/.46))-1.));
float tz=1.7+.7*smoothstep(.3,.0,abs(fract(v.x*.28+.1)-.5))*1.;c=mix(c,vec3(.9,.86,.8),smoothstep(py*.7,-py*.7,up-v.y-tz)*smoothstep(xm+6.,xm+6.4,v.x)*smoothstep(.15,.4,o));
float lw=max(.2,py*.9);c=mix(c,ink,smoothstep(-lw-py*.5,-lw+py*.5,e));float fr2=smoothstep(.0,.35,o);diffuseColor.rgb=mix(diffuseColor.rgb,c,f*h);diffuseColor.rgb=mix(diffuseColor.rgb,ink,smoothstep(lw+py*.6,lw-py*.6,abs(e))*step(0.,t)*h*.9);}}}`;
  /* la luce del posto: la scrive world.js a ogni cambio di scena (SAR.scena), la leggono personaggi, contorni e oggetti */
  const LUCE = { uSol: { value: V3(-.56, .62, .55).normalize() }, uSoC: { value: V3(1.16, 1.06, .92) }, uOmb: { value: V3(.44, .32, .60) }, uMez: { value: V3(.90, .85, .90) }, uBor: { value: V3(.95, .45, 1.0) } };
  const unit = (c, k) => { const m = Math.max(c.r, c.g, c.b, .001); return [c.r / m * k + 1 - k, c.g / m * k + 1 - k, c.b / m * k + 1 - k]; };
  function scena(dir, st, f, air = {}) { const d = V3().copy(dir).normalize(), K = (u, a, b) => u.value.set(a[0] * b[0], a[1] * b[1], a[2] * b[2]), C = h => new THREE.Color(h); LUCE.uSol.value.set(d.x * 1.5, d.y * .8, d.z * .68).normalize(); K(LUCE.uSoC, unit(C(st.key[0]), .55), [1.24, 1.16, 1.06]); K(LUCE.uMez, unit(C(st.hemi[0]), .22), [.94, .88, .90]); K(LUCE.uOmb, unit(C(st.hemi[0]).lerp(C(st.sky[1]), .35), .62), [.56, .45, .60]); const b = C(air.mist || st.mist).lerp(C(st.sky[1]), .35).lerp(C(st.rim), .12), q = unit(b, .86); LUCE.uBor.value.set(...q).multiplyScalar(f ? 1.15 : .9); }
  const PIEGHE = `if(ly>7.5&&vRM.y<=.001&&(abs(vRM.x-.865)<.006||abs(vRM.x-.95)<.006||abs(vRM.x-.935)<.006)){vec3 q=vQ;float a=atan(q.z,q.x),n1=sin(q.y*.11+a*1.7+.6),p=q.y*.30+1.5*sin(a*1.+.4)+n1*1.3,w=abs(fract(p*.32)-.5)*2.,f=smoothstep(.42,1.,w)*smoothstep(-.55,.5,sin(a*2.+q.y*.09+1.1)),p2=q.y*.19-a*1.1+2.,w2=abs(fract(p2*.5)-.5)*2.;f+=.7*smoothstep(.5,1.,w2)*smoothstep(.1,.8,sin(a*1.5-q.y*.07));fP=f;f*=2.3;dH+=vec2(dFdx(f),dFdy(f));}`;
  const TOON = `{
#define HR(v) (abs(vRM.x-v)<.006)
#define LN(t,w,q) smoothstep(w+q,w-q,abs(fract(t)-.5))
if(HR(.75)){float a=atan(vQ.z,vQ.x)*.6366,v=vQ.y/7.,qa=min(.2,fwidth(a)),qv=min(.2,fwidth(v));diffuseColor.rgb*=mix(1.,.2,LN(a,.2,qa)*.75)*mix(1.,.2,LN(v,.2,qv)*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.72,.2),max(LN(a+.5,.035,qa),LN(v+.5,.035,qv))*.8);}
if(HR(.77)){vec2 g=vQ.zy/7.4;g.x+=step(1.,mod(floor(g.y),2.))*.5;vec2 f=fract(g)-.5;float r=length(f),q=min(.3,fwidth(vQ.y)/7.4+.01),e=.33+.09*cos(atan(f.y,f.x)*5.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.035,.03),smoothstep(q,-q,r-e));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.62,.2),smoothstep(q,-q,r-.13));}
if(HR(.79)){float a=atan(vQ.z,vQ.x)*3.2;diffuseColor.rgb*=mix(1.,.55,LN(a,.055,min(.12,fwidth(a))));}
if(HR(.835)){float a=atan(vQ.z,vQ.x)*5.1,q=fwidth(a);diffuseColor.rgb*=mix(1.,.5,LN(a,.13,min(.3,q))*smoothstep(.7,.25,q));}
if(HR(.935)){vec2 p=vQ.zy;float e=abs(abs(p.x)+max(0.,p.y-54.5)*.73-8.1),q=fwidth(p.y)*.7+.02,d=min(e,abs(p.y-59.7)),k=e<abs(p.y-59.7)?p.y:p.x;if(vN0.x>.3)diffuseColor.rgb*=1.+.9*smoothstep(.13+q,.13-q,d)*step(.38,fract(k*.72))*smoothstep(.5,.2,q);}
if(HR(.865)){float a=atan(vQ.z,vQ.x),q=fwidth(vQ.y)*.7+.02,r=length(vQ.xz),d=abs(abs(abs(a)-1.7)*r-.75),s=smoothstep(.16+q,.16-q,d)*step(.36,fract(vQ.y*.62)),h=abs(vQ.y-36.6+sin(a+.7)*.9);s=max(s,smoothstep(.16+q,.16-q,h)*step(.36,fract(a*r*.62)));float tw=(vQ.y+a*r)*2.4,wq=fwidth(tw);diffuseColor.rgb*=1.-.13*LN(tw,.2,.2)*smoothstep(.5,.2,wq);diffuseColor.rgb*=1.+.42*smoothstep(7.5,1.,length(vec2(vQ.y-16.5,vQ.z*.9)))*step(0.,vQ.x)*(.7+.3*sin(vQ.y*3.+vQ.z*2.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.40,.10),s*.85*smoothstep(.55,.25,q));}
if(HR(.45)){float a=vQ.y*2.6+abs(fract(atan(vQ.z,vQ.x)*5.)-.5)*3.;diffuseColor.rgb*=1.-.2*smoothstep(.1,.9,sin(a))*smoothstep(1.4,.4,fwidth(vQ.y*2.6));}
vec3 A=diffuseColor.rgb,V=normalize(vViewPosition),NG=normalize(mix(normalize(vNormal)*faceDirection,normal,.55)),Lp=pDir/max(A,vec3(.004));float nv=clamp(dot(NG,V),0.,1.),nl=dot(NG,uSol)+(hv-.5)*.07,I=nl*sSol;
sSol*=oM;float a=smoothstep(.10,.22,nl)*smoothstep(.15,.6,sSol),b=smoothstep(.60,.76,nl)*smoothstep(.4,.9,sSol);vec3 c=mix(A*uOmb+vec3(.008,.005,.022),A*uMez,a);c=mix(c,A*uSoC*.99+vec3(.02,.014,.008),b);c+=A*Lp*.30;
c+=(A*.7+.05)*uBor*smoothstep(.0,-.9,NG.y)*(1.-a)*.30;{float e=1.-nv,d=dot(NG.xy,normalize(vec2(-uSol.x,.30)));c+=uBor*(A*1.1+.10)*smoothstep(.42,.66,e)*smoothstep(.10,.55,d)*.95;c+=uSoC*(A*.8+.08)*smoothstep(.62,.80,e)*smoothstep(.25,.7,dot(NG,uSol))*sSol*.6;}
#ifdef EYEK
c=mix(c,A*mix(vec3(.88,.86,.96),vec3(1.05),a),eyeK);
#endif
{float rf=dot(reflect(-normalize(vViewPosition),normal),normalize(vec3(-.25,.75,.6)));if(HR(.55)){c*=.86;c+=(A*1.5+.02)*vec3(1.,.8,.8)*pow(1.-nv,1.7);}if(HR(.35))c+=(A*.8+.05)*smoothstep(.45,.95,rf)*.75;if(HR(.22))c+=(A*.9+vec3(.05,.055,.09))*smoothstep(.35,.8,rf)*.9;}if(vRM.y<-.01)c=mix(c,A,-vRM.y);if(vRM.x<.3)c+=vec3(1.,.95,.95)*smoothstep(.93,.965,dot(reflect(-normalize(vViewPosition),normal),normalize(vec3(-.25,.75,.6))))*.8;outgoingLight=c*uFil;}
#include <output_fragment>`;
  /* contorno: guscio rovesciato, spessore in unita' ma chiuso tra un minimo e un massimo di pixel */
  function ink(o = {}) { const u = { uW: { value: o.w || .34 }, uH: { value: 720 }, uInk: { value: new THREE.Vector3(...L('#1d0910')) } }; const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: Object.assign(u, o.bend || {}, o.spr || {}), vertexShader: `uniform float uW,uH;attribute vec4 aM;${o.bend ? BEZ : ''}${o.spr ? SPR : ''}void main(){vec3 P=position,N=normal;${o.bend ? 'bez(position,normal,P,N);' : ''}${o.spr ? 'P=sprP(position,uv,aW);N=sprN(normal,uv);' : ''}vec4 v=modelViewMatrix*vec4(P,1.);vec3 n=normalize(normalMatrix*N);float px=projectionMatrix[1][1]*uH*.5/max(1.,-v.z),t=clamp(uW*px,.85,3.2)/px*step(-.6,aM.w);v.xyz+=n*t;gl_Position=projectionMatrix*v;}`, fragmentShader: `uniform vec3 uInk;void main(){gl_FragColor=vec4(uInk,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}` }); m.userData = { keep: true, ink: true }; return m; }
  const bend = L => ({ uB: { value: [V3(), V3(), V3(), V3()] }, uFr: { value: V3(1, 0, 0) }, uLn: { value: L }, uWd: { value: 1 } });
  const FR = `uniform highp sampler2DArray uDet;varying vec3 vQ,vN0;varying vec2 vUu,vRM;flat varying float vLay;
vec4 tx(vec2 p,float l){return texture(uDet,vec3(p,l));}
float cio(vec2 p,float w,float n){float i0=floor(p.x),j=fract(sin(i0*12.9898)*43758.5);p.y+=j*3.;vec2 i=floor(p),f=fract(p);float h=fract(sin(dot(i,vec2(41.7,289.1)))*9173.7);if(h>n)return 0.;float c=.3+.4*fract(h*37.)+(f.y*f.y-.3)*(fract(h*91.)-.5)*.7,t=w*pow(f.y,.6)*smoothstep(1.,.72,f.y),q=fwidth(p.x)*.8+.01;return smoothstep(t+q,t-q,abs(f.x-c))*smoothstep(.55,.2,q)*step(.02,t);}`;
  const hooks = (s, B, J, K) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aM;uniform vec3 uPal[6];varying vec3 vQ,vN0;varying vec2 vUu,vRM;flat varying float vLay;${B ? BEZ : ''}${J ? JAW : ''}${K ? SPR : ''}`)
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb*=uPal[int(aM.y+.5)];vQ=position;vN0=normal;vUu=uv;vLay=aM.x;vRM=aM.zw;');
    if (B) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 bp,objectNormal;bez(position,normal,bp,objectNormal);').replace('#include <begin_vertex>', 'vec3 transformed=bp;');
    if (J) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=jawP(position,aW);');
    if (K) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal=sprN(normal,uv);').replace('#include <begin_vertex>', 'vec3 transformed=sprP(position,uv,aW);');
  };
  /* dal ciclo delle luci servono solo due cose: l'ombra del sole e le lampade vicine */
  const LFB = 'vec3 pDir=vec3(0.);float sSol=1.;\n' + THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_DIR_LIGHTS > 0 )', 'pDir=reflectedLight.directDiffuse;\n#if ( NUM_DIR_LIGHTS > 0 )').replace(/(#pragma unroll_loop_start\s*for \( int i = 0; i < NUM_DIR_LIGHTS[\s\S]*?)(RE_Direct\()/, '$1\n#if UNROLLED_LOOP_INDEX == 0\nsSol=directLight.color.g/max(directionalLight.color.g,.0001);\n#endif\n$2');
  function cloth(o = {}) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: o.env || .8, side: o.side || THREE.FrontSide }); const pal = o.pal || { value: [V3(1, 1, 1), V3(1, 1, 1), V3(1, 1, 1), V3(1, 1, 1), V3(1, 1, 1), V3(1, 1, 1)] };
    m.onBeforeCompile = s => {
      s.uniforms.uDet = { value: detail() }; s.uniforms.uPal = pal; s.uniforms.uFil = pal.fill || { value: .36 }; s.uniforms.uSoft = { value: o.soft === undefined ? 1 : o.soft }; s.uniforms.uVel = { value: o.velvet || 1 }; if (o.eye) Object.assign(s.uniforms, o.eye); Object.assign(s.uniforms, o.bend || {}, o.jaw || {}, o.spr || {}); hooks(s, !!o.bend, !!o.jaw, !!o.spr); if (o.mouth) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSP;').replace('vec3 transformed=sprP(position,uv,aW);', 'vec3 transformed=sprP(position,uv,aW);vSP=transformed;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FR).replace('#include <color_fragment>', `#include <color_fragment>
float oM=1.,fP=0.,hv,ly=mod(vLay+.5,10.);ly=floor(ly);vec2 dH;{float sc=ly<.5?.06:ly<1.5?(vLay>9.5?1.:.05):ly<2.5?.1:ly<3.5?.085:ly<4.5?.11:ly<5.5?.035:ly<6.5?.022:ly<7.5?.05:.04;
float bs=ly<.5?.5:ly<1.5?.8:ly<2.5?.5:ly<3.5?1.8:ly<4.5?.45:ly<5.5?.5:ly<6.5?2.4:ly<7.5?1.:.5;if(ly<.5)bs*=uSoft;vec3 X=dFdx(vQ),Y=dFdy(vQ);
if(vLay>9.5){vec4 a=tx(vUu,ly);hv=a.b;vec2 g=(a.rg-.502)*bs*24.;dH=vec2(dot(g,dFdx(vUu)),dot(g,dFdy(vUu)));}
else{vec3 q=vQ*sc,w=pow(abs(normalize(vN0)),vec3(4.));w/=w.x+w.y+w.z;bool rb=ly>2.5&&ly<3.5;vec4 a=tx(q.xy,ly),b=rb?tx(q.zy,ly):tx(q.yz,ly),c=tx(q.xz,ly);hv=a.b*w.z+b.b*w.x+c.b*w.y;vec2 A=a.rg-.502,Bb=b.rg-.502,Cc=c.rg-.502;if(rb)Bb=Bb.yx;vec3 G=vec3(A.x*w.z+Cc.x*w.y,A.y*w.z+Bb.x*w.x,Bb.y*w.x+Cc.y*w.y)*bs;dH=vec2(dot(G,X),dot(G,Y));}
float al=ly<.5?.42:ly<1.5?.45:ly<2.5?.4:ly<3.5?.8:ly<4.5?.5:ly<5.5?.7:ly<6.5?1.1:ly<7.5?.75:.25;if(ly<.5)al*=uSoft;diffuseColor.rgb*=1.+(hv-.52)*al*1.5;}
${o.toon?PIEGHE:''}`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vRM.x+(.5-hv)*(ly>3.5&&ly<5.5?.5:.12),.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=max(vRM.y,0.);')
        .replace('#include <normal_fragment_maps>', `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float de=dot(sx,r1);vec3 g=sign(de)*(dH.x*r1+dH.y*r2);normal=normalize(abs(de)*normal-g);}`);
      RIMG(s); s.fragmentShader = (o.eye || o.tutto ? '#define EYEK\nfloat eyeK=0.;uniform vec4 uE,uE4;uniform vec3 uLid;\n' : '') + (o.tutto ? 'varying vec3 vSP;\n#define uF vE0\n' : o.mouth ? 'uniform vec4 uF;varying vec3 vSP;\n' : '') + (o.tail || o.tutto ? 'uniform float uLn;\n' : '') + 'uniform float uFil,uSoft,uVel;\n' + s.fragmentShader; s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', '{float fz=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.5);outgoingLight+=diffuseColor.rgb*fz*uVel*(ly<1.5?.5:ly<3.5?.32:0.)*(ambientLightColor+.15);float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);outgoingLight+=diffuseColor.rgb*nv*uFil+uRimC*pow(1.-nv,2.4)*(.3+diffuseColor.rgb)*smoothstep(-.7,.6,normal.x*.6+normal.y)*1.5;outgoingLight=mix(outgoingLight,diffuseColor.rgb*.6,clamp(-vRM.y,0.,1.));}\n#include <output_fragment>');
      if (o.toon) { const f = s.fragmentShader, i = f.indexOf('{float fz='), j = f.indexOf('#include <output_fragment>', i); s.fragmentShader = f.slice(0, i) + TOON + f.slice(j + 26); Object.assign(s.uniforms, LUCE); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSol,uSoC,uOmb,uMez,uBor;').replace('#include <lights_fragment_begin>', LFB); const DIS = o.tutto ? `if(vTp>2.5)${EYE}else if(vTp>1.5){${TAI}}else if(vTp>.5){${MOU}}` : o.eye ? EYE : o.tail ? TAI : MOU; if (o.eye || o.mouth || o.tail || o.tutto) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', DIS + '\n#include <roughnessmap_fragment>').replace('float roughnessFactor=', DIS + '\nfloat roughnessFactor='); }
    }; m.customProgramCacheKey = () => 'sar' + !!o.bend + !!o.jaw + !!o.spr + !!o.toon + !!o.eye + !!o.mouth + !!o.tail + (o.tutto ? 'V' : ''); m.userData = { pal, keep: o.keep, tutto: o.tutto }; return m;
  }
  function depth(b) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { Object.assign(s.uniforms, b); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BEZ).replace('#include <begin_vertex>', 'vec3 transformed,bn;bez(position,vec3(0.,1.,0.),transformed,bn);'); }; m.customProgramCacheKey = () => 'sardep'; return m; }
  /* due ossa -> curva morbida */
  function limb2(u, a, k, b, fr) { const B = u.uB.value, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, mz = (a.z + b.z) / 2, kx = k.x + (k.x - mx) * .3, ky = k.y + (k.y - my) * .3, kz = k.z + (k.z - mz) * .3; B[0].copy(a); B[1].set(lerp(a.x, kx, .86), lerp(a.y, ky, .86), lerp(a.z, kz, .86)); B[2].set(lerp(b.x, kx, .86), lerp(b.y, ky, .86), lerp(b.z, kz, .86)); B[3].copy(b); u.uFr.value.copy(fr); }
  return { LAY, L, mix, ss, carve, lock, prim, Suit, cloth, bend, depth, limb2, BEZ, SPR, spring, ink, detail, LUCE, scena };
})();
