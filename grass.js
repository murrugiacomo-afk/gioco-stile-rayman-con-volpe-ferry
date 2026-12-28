'use strict';
/* Erba di velluto: fili veri, uno per uno, che ondeggiano, saltano a tempo e si aprono al passaggio di Ferry. */
const Grass = (() => {
  let mat; const blade = new THREE.BufferGeometry(); { const P = [], I = [], n = 4; for (let i = 0; i < n; i++) { const t = i / n; P.push(-.5, t, 0, .5, t, 0); } P.push(0, 1, 0); for (let i = 0; i < n - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } I.push(n * 2 - 2, n * 2 - 1, n * 2); blade.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); blade.setIndex(I); }
  function material() {
    const m = new THREE.MeshStandardMaterial({ roughness: .62, side: THREE.DoubleSide, envMapIntensity: .7 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, ENV);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 iP;attribute vec4 iA;attribute float iD;uniform float uT,uPul;uniform vec3 uFp;varying float vT;varying vec3 vW;`)
        .replace('#include <beginnormal_vertex>', `vec3 bw=(modelMatrix*vec4(iP,1.)).xyz;float t=position.y,an=iA.z,sd=iA.w;vec2 fc=vec2(cos(an),sin(an));vec3 objectNormal=normalize(vec3(position.x*.9+fc.x*.35,.75-iD*.5,.45+iD*.6+fc.y*.2));`)
        .replace('#include <begin_vertex>', `vec2 wd=vec2(sin(uT*1.3+bw.x*.013+sd*2.)+.5*sin(uT*2.9+bw.x*.04+bw.z*.03),cos(uT*1.1+bw.z*.02+sd*3.)*.5)*.16;vec2 dF=vec2(bw.x-uFp.x,bw.z);float near=exp(-dot(dF,dF)/1500.)*smoothstep(70.,0.,abs(bw.y-uFp.y));float H=iA.x*(1.+uPul*.13*(1.-iD))*(1.-near*.45);vec2 lean=fc*(.22+sd*.3)+wd+normalize(dF+.01)*near*1.1;float t2=t*t;vec3 g=vec3(lean.x*t2,t-dot(lean,lean)*t2*.28,lean.y*t2);vec3 dr=vec3(lean.x*t2*.6,.28*sin(t*2.2)-t2*1.05,.34*sin(t*1.9)+wd.y*t2*.4);vec3 transformed=iP+mix(g,dr,iD)*H;transformed.x+=position.x*iA.y*(1.-t*.55);vT=t;vW=bw;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vT;varying vec3 vW;uniform vec3 c1,c2,c3;uniform float uPul;${WN}`)
        .replace('#include <color_fragment>', `float a1=wn(vec3(vW.x*.0055,0.,vW.z*.012)),a2=wn(vec3(vW.x*.019+5.,vW.y*.02,vW.z*.025)),a3=wh(floor(vW*3.));vec3 tip=mix(c3,c2,smoothstep(.25,.55,a1*.7+a2*.35));tip=mix(tip,c1,smoothstep(.55,.82,a1*.6+a2*.5));tip*=.75+.5*a3;vec3 ro=mix(c3,vec3(.03,.0,.06),.72)*.5;diffuseColor.rgb=mix(ro,tip,smoothstep(.05,.95,vT));`)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=tip*pow(vT,3.)*(.05+.10*uPul*smoothstep(.45,.75,a2));`)
        .replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;');
    }; m.customProgramCacheKey = () => 'grass'; m.userData.keep = true; return m;
  }
  const nz = (x, z) => n3(x * .011, 3.3, z * .017) * .6 + n3(x * .037, 1.1, z * .05) * .4;
  /* w: larghezza, y: quota, z0..z1: fascia, dens: fili per unità di larghezza */
  function build(x0, w, y, z0, z1, dens, o = {}) {
    mat = mat || material(); const P = [], A = [], D = [], n = Math.max(1, w * dens | 0), zf = z1; for (let i = 0; i < n; i++) {
      const s = x0 * 3.1 + i * 1.37 + y, x = x0 + rnd(s) * w, edge = rnd(s + .5) < (o.edge || .2), z = edge ? zf - rnd(s + .2) * 7 : lerp(z0, z1, rnd(s + .2)), m = nz(x, z); if (o.skip && o.skip.some(q => x > q.x - 26 && x < q.x + q.w + 26 && (q.all || z > -60))) continue; if (!edge && m < (o.bare ?? -.22) && rnd(s + .9) > .12) continue; if (edge && nz(x, 160) < -.3 && rnd(s + .8) > .2) continue;
      const back = smooth(-20, -110, z), tall = lerp(o.low || 13, o.high || 34, back) * (.62 + .7 * rnd(s + .3)) * (1 + clamp(m, -.3, .5) * .8), k = edge ? .55 + rnd(s + .6) * .45 : 0; P.push(x, y - (edge ? rnd(s + .7) * 6 : 0), z); A.push(edge ? 17 + rnd(s + .3) * 26 * (.6 + m) : tall, (2.4 + rnd(s + .1) * 2.4) * (o.wide || 1), rnd(s + .4) * TAU, rnd(s + .77)); D.push(k); }
    const g = new THREE.InstancedBufferGeometry(); g.index = blade.index; g.attributes.position = blade.attributes.position; g.attributes.normal = blade.attributes.normal; g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(P), 3)); g.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4)); g.setAttribute('iD', new THREE.InstancedBufferAttribute(new Float32Array(D), 1)); g.instanceCount = D.length; g.boundingSphere = new THREE.Sphere(V3(x0 + w / 2, y, 0), w / 2 + 180);
    const me = new THREE.Mesh(g, mat); me.receiveShadow = true; return me;
  }
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  return { build };
})();
