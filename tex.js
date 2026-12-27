'use strict';
/* Materiali scolpiti sulla GPU: rilievo -> colore, normali, ruvidità. 1024 px, senza giunture. */
const GLN = `float h1(vec2 p){p=fract(p*vec2(.1031,.1030)+.017);p+=dot(p,p.yx+33.33);return fract((p.x+p.x*p.y)*p.y*7.13+p.x*3.1);}
vec2 h22(vec2 p){return vec2(h1(p),h1(p+37.7));}
float vp(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(mod(i,P)),h1(mod(i+vec2(1,0),P)),f.x),mix(h1(mod(i+vec2(0,1),P)),h1(mod(i+1.,P)),f.x),f.y);}
float fp(vec2 u,float P){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vp(u*P+float(i)*3.,P);P*=2.;a*=.5;}return s;}
vec4 vor(vec2 p,float P){vec2 i=floor(p),f=fract(p),mr=vec2(0),mg=vec2(0);float m=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h22(mod(i+g,P)),r=g+o-f;float d=dot(r,r);if(d<m){m=d;mr=r;mg=g;}}float e=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 g=mg+vec2(x,y),o=h22(mod(i+g,P)),r=g+o-f;vec2 q=r-mr;if(dot(q,q)>1e-5)e=min(e,dot(.5*(mr+r),normalize(q)));}return vec4(e,h1(mod(i+mg,P)+9.),mr);}
float facet(vec2 u,float P,float k){vec4 v=vor(u*P+(fp(u,P*2.)-.5)*.45,P);float a=v.y*6.283;return dot(v.zw,vec2(cos(a),sin(a)))*k+(v.y-.5)*k*.6-(1.-smoothstep(0.,.07,v.x))*k*.55;}`;
function gpuTextures(R, S) {
  const U = v => ({ value: v }), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; sc.add(q);
  const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', go = (f, u, to) => { q.material = new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 v;' + GLN + f, depthTest: false, depthWrite: false }); R.setRenderTarget(to); R.render(sc, cam); q.material.dispose(); };
  const kinds = { // x rilievo, y chiarezza, z tinta, w ruvidità
    stone: ['float c=vp(u*4.,4.);float k=facet(u,4.,.62)+facet(u+.37,11.,.2)*(.4+c);float n=fp(u,16.);k+=(n-.5)*.34;vec4 pv=vor(u*30.,30.);float p=smoothstep(.3,.05,length(pv.zw))*step(.72,pv.y)*.16;k-=p;return vec4(.5+k*.7,.62+n*.5-p,vp(u*3.+2.,3.),.72+.3*n);', 6.5],
    brick: ['float R=5.;vec2 w=u+vec2(0.,.022*sin(u.x*12.566)+.03*(vp(u*5.,5.)-.5));float Y=w.y*R,r=floor(Y),o=h1(vec2(mod(r,R),3.)),X=w.x*3.+o,c=floor(X);vec2 id=vec2(mod(c,3.),mod(r,R));float rw=.5+.3*(h1(id+5.)-.5);vec2 l=vec2(fract(X),fract(Y));vec2 b=min(l,1.-l)*vec2(1.6,1.);float e=min(b.x,b.y)-.05*vp(u*22.,22.);float cr=length(max(vec2(.16)-b,0.))/.16;float body=smoothstep(.02,.15,e)*(1.-.35*smoothstep(.7,1.4,cr));float n=fp(u,20.),a=h1(id+1.)*6.283;float f=dot(l-.5,vec2(cos(a),sin(a)))*.22+facet(u+h1(id),9.,.24)+(h1(id+7.)-.5)*.22;return vec4(body*(.6+f)+(n-.5)*.22,.3+body*(.34+.45*h1(id+2.))+.25*n,h1(id+4.),.7+.3*n);', 7.5],
    wood: ['float x=u.x*4.,p=floor(x),l=fract(x),s=h1(vec2(p,2.));float w=fp(vec2(u.x*.5,u.y)+s,4.);float g=.5+.5*sin((u.x*150.+w*34.+sin(u.y*12.566+s*6.)*2.4));g=mix(g,fp(vec2(u.x*2.,u.y),32.),.4);float e=smoothstep(0.,.05,min(l,1.-l));float ck=smoothstep(.62,.7,vp(vec2(u.x*40.,u.y*5.)+s,40.))*.3;return vec4(e*(.55+.28*g-ck)+s*.12,.4+.45*g+s*.2-ck,s,.6+.3*g);', 4.5],
    roof: ['float R=8.,Y=u.y*R,b=-9.;vec4 o=vec4(0.);for(int k=0;k<2;k++){float r=floor(Y)+float(k),v=Y-r;float X=u.x*7.+mod(r,2.)*.5,c=floor(X);vec2 id=vec2(mod(c,7.),mod(r,R));float x=fract(X)-.5,z=h1(id);float bot=-.42+.5*pow(abs(x)*1.9,2.2)+z*.16;float in1=smoothstep(0.,.05,v-bot)*smoothstep(.5,.44,abs(x));float h=in1*(.95-v*.55+(z-.5)*.2);if(h>b){b=h;o=vec4(h,.35+.6*z,h1(id+3.),.6+.3*z);}}float n=fp(u,16.);o.x+=(n-.5)*.24;o.y+=(n-.5)*.4;return o;', 6.],
    foam: ['float h=.8;for(int i=0;i<3;i++){float P=14.+float(i)*13.;vec4 c=vor(u*P,P);h-=smoothstep(.34-.06*float(i),.05,length(c.zw))*step(.45,c.y)*(.5-.1*float(i));}float n=fp(u,12.);return vec4(h+(n-.5)*.3,.45+h*.5+(n-.5)*.4,n,.95);', 3.2],
  }, out = {};
  const Hh = new THREE.WebGLRenderTarget(S, S, { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
  const T = () => { const t = new THREE.WebGLRenderTarget(S, S, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); t.texture.anisotropy = 8; return t; };
  for (const k in kinds) {
    go(`vec4 mat(vec2 u){${kinds[k][0]}}void main(){gl_FragColor=mat(v);}`, {}, Hh); const u = { h: U(Hh.texture), p: U(1 / S), s: U(kinds[k][1] * S / 1024) }, a = T(), b = T(), c = T();
    go('uniform sampler2D h;uniform float p;float g(vec2 o){return texture2D(h,v+o*p).x;}void main(){vec4 m=texture2D(h,v);float s=0.;for(int i=0;i<16;i++){float a=float(i)*2.4,r=3.+float(i)*1.7;s+=g(vec2(cos(a),sin(a))*r);}float cv=clamp(.72+(m.x-s/16.)*2.6,.12,1.35);float x=m.y*cv;gl_FragColor=vec4(clamp(x*mix(vec3(1.12,.98,.88),vec3(.86,.99,1.16),m.z),0.,1.),1.);}', u, a);
    go('uniform sampler2D h;uniform float p,s;float g(vec2 o){return texture2D(h,v+o*p).x;}void main(){vec2 d=vec2(g(vec2(-1,0))-g(vec2(1,0)),g(vec2(0,-1))-g(vec2(0,1)))*s;d+=vec2(g(vec2(-3,0))-g(vec2(3,0)),g(vec2(0,-3))-g(vec2(0,3)))*s*.35;gl_FragColor=vec4(normalize(vec3(d,1.))*.5+.5,1.);}', u, b);
    go('uniform sampler2D h;void main(){vec4 m=texture2D(h,v);float r=clamp(m.w*(1.12-m.x*.4),0.,1.);gl_FragColor=vec4(r,r,r,1.);}', u, c); out[k] = { map: a.texture, normalMap: b.texture, roughnessMap: c.texture };
  } Hh.dispose(); R.setRenderTarget(null); return out;
}
/* Uniform condivise da tutti i materiali: cambiano con il genere */
const ENV = { uMoss: { value: new THREE.Color() }, uMossK: { value: 0 }, uWet: { value: 0 }, uRimC: { value: new THREE.Color() }, uT: { value: 0 }, uPul: { value: 0 }, uFp: { value: new THREE.Vector3() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() } };
const WN = `float wh(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}float wn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+1.),f.x),f.y),f.z);}`;
/* Pietra vissuta: macchie, muschio colorato sulle facce in alto, pozzanghere sotto la pioggia */
function weather(m, k = 1) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, ENV);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP,wN;').replace('#include <project_vertex>', '#include <project_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;wN=normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wP,wN;uniform vec3 uMoss;uniform float uMossK,uWet;float mossA,wetA;${WN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\nfloat b1=wn(wP*.011),b2=wn(wP*.045+9.),b3=wn(wP*.21);float up=smoothstep(.35,.85,wN.y+(b3-.5)*.5);mossA=${k.toFixed(1)}*uMossK*clamp(up*smoothstep(.3,.62,b2*.6+b1*.5)+smoothstep(.62,.8,b1*.55+b2*.45+b3*.12)*.55,0.,1.);wetA=uWet*(.35+.65*up*smoothstep(.35,.6,b2));diffuseColor.rgb*=.62+.75*b1*b2*1.6+.12*b3;diffuseColor.rgb=mix(diffuseColor.rgb,uMoss*(.35+.9*b3*b3+.3*b2),mossA*.9);diffuseColor.rgb*=1.-wetA*.35;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,mossA);roughnessFactor=mix(roughnessFactor,.16,wetA*.85);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vNormal),clamp(mossA*.35+wetA*up*.6,0.,.8)));');
  }; m.customProgramCacheKey = () => 'wx' + k; return m;
}
/* Controluce sui personaggi */
const RIMG = s => { Object.assign(s.uniforms, { uRimC: ENV.uRimC }); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uRimC;').replace('#include <output_fragment>', 'float rf=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.6);outgoingLight+=uRimC*rf*(.35+.65*smoothstep(-.4,.8,normal.y+normal.x*.5))*(.25+diffuseColor.rgb);\n#include <output_fragment>'); };
const rim = m => { m.onBeforeCompile = RIMG; m.customProgramCacheKey = () => 'rim'; return m; };
