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
