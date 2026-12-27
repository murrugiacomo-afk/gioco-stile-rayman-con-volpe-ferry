'use strict';
/* Il motore grafico: disegna due mondi (musica accesa e spenta) nello stesso spazio, con luci, nebbia e bagliori.
   Carica e smonta i livelli: tutto ciò che è di un livello sta nel gruppo `lv` e viene liberato in unload(). */
const Gfx = (() => {
  const { SM, PV, glows, low0 } = Scenery;
  let R, scene, W = 1280, H = 720, dpr = 1, q = 1, sm = 0, slow = 0, lvl = 0, ready = false, curS = null;
  // sempre in scena, qualunque sia il livello
  let ferry, boss, dirL, hemi, sky, shafts, orb, moon, rain, motes, bok, petals, partP;
  const pts = [], mist = [], envs = {}, pools = { tappo: [], labbra: [], zia: [], mini: [], shock: [], wave: [] };
  const atmC = { lo: C3('#000'), hi: C3('#000'), sc: C3('#000') };
  let sh0 = '#1a0a3a';
  // del livello caricato
  let lv = null, groups, splash, plats = [], coins = [], pages = [], jb = [], lampL = [], bookO, walkO, door, goal;
  const lay = o => {
    o.traverse(q => {
      if (q.material && q.material.transparent) q.layers.set(1);
    });
    return o;
  };
  const cam = new THREE.PerspectiveCamera();
  THREE.ColorManagement.legacyMode = false;

  function extras() {
    sky = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      SM(
        {
          t: { value: 0 },
          a: { value: C3('#000') },
          b: { value: C3('#000') },
          c: { value: C3('#000') },
          r: { value: C3('#000') },
          fk: { value: 1 },
          off: { value: 0 },
          sun: { value: new THREE.Vector2(0.5, 0.6) },
          asp: { value: 1.7 },
        },
        'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,.99999,1.);}',
        `varying vec2 vU;uniform float t,fk,off,asp;uniform vec3 a,b,c,r;uniform vec2 sun;${NOI}void main(){vec2 p=vec2(vU.x*asp+off,vU.y);vec2 w=vec2(fbm(p*1.6+t*.03),fbm(p*1.6+vec2(5.2,1.3)-t*.024));float n=fbm(p*1.7+w*2.6);float y=clamp(vU.y+(n-.45)*.34*(.35+fk*.65),0.,1.);vec3 k=mix(c,b,smoothstep(.1,.5,y));k=mix(k,a,smoothstep(.45,.95,y));float s=.5+.5*sin((n+w.x*.7)*26.+t*.35);k+=fk*b*pow(s,5.)*.3*smoothstep(.95,.3,y);vec2 d=(vU-sun)*vec2(asp,1.);float an=atan(d.y,d.x),l=length(d);float ry=pow(.5+.5*sin(an*11.+t*.12+sin(l*5.-t*.3)*.7),3.);k+=r*(ry*.32*fk+.12)*exp(-l*1.7);k+=r*.5*exp(-l*l*22.);float st=step(.9975,h2(floor(p*260.)));k+=st*smoothstep(.55,1.,vU.y)*.7;gl_FragColor=vec4(k*.27,1.);}`,
        { transparent: false, depthTest: false },
      ),
    );
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    scene.add(sky);
    for (const [z, h, o] of [
      [-1500, 1100, 0.6],
      [-760, 760, 0.5],
      [-240, 420, 0.35],
      [170, 200, 0.16],
    ]) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        SM(
          { t: { value: 0 }, c: { value: C3('#fff') }, o: { value: o }, ox: { value: 0 } },
          PV,
          `varying vec2 vU;uniform float t,o,ox;uniform vec3 c;${NOI}void main(){vec2 p=vec2(vU.x*5.+ox,vU.y*1.8);float n=fbm(p+vec2(t*.05,-t*.02)+fbm(p*1.7-t*.03)*1.1);float e=smoothstep(0.,.22,vU.y)*smoothstep(1.,.25,vU.y);gl_FragColor=vec4(c*(.6+n),smoothstep(.25,.85,n)*e*o*soft(170.));}`,
        ),
      );
      m.position.z = z;
      m.userData.h = h;
      m.renderOrder = z > 0 ? 6 : 1;
      scene.add(m);
      mist.push(m);
    }
    shafts = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        SM(
          { t: { value: 0 }, c: { value: C3('#fff') }, s: { value: i * 3.7 } },
          PV,
          `varying vec2 vU;uniform float t,s;uniform vec3 c;${NOI}void main(){float x=vU.x,w=mix(.16,.5,1.-vU.y);float e=smoothstep(w,0.,abs(x-.5));float n=.45+.75*vn(vec2(x*9.+s,t*.16+s));gl_FragColor=vec4(c*e*n*smoothstep(0.,.5,vU.y)*(.1+.03*sin(t*.5+s))*soft(260.),1.);}`,
          { blending: THREE.AdditiveBlending },
        ),
      );
      m.userData.i = i;
      m.renderOrder = 4;
      shafts.add(m);
    }
    scene.add(shafts);
    // gocce, pulviscolo, bokeh: punti che si riciclano attorno alla telecamera
    const wrap = (n, size, z0, z1, vel, col, soft, op) => {
      const p = new Float32Array(n * 3),
        s = new Float32Array(n * 2),
        g = new THREE.BufferGeometry();
      for (let i = 0; i < n; i++) {
        p[i * 3] = rnd(i) * 1e3;
        p[i * 3 + 1] = rnd(i + 0.3) * 1e3;
        p[i * 3 + 2] = lerp(z0, z1, rnd(i + 0.7));
        s[i * 2] = size * (0.4 + rnd(i + 0.9));
        s[i * 2 + 1] = rnd(i + 0.11);
      }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      g.setAttribute('s', new THREE.BufferAttribute(s, 2));
      const m = new THREE.Points(
        g,
        SM(
          {
            t: { value: 0 },
            c: { value: new THREE.Vector2() },
            b: { value: new THREE.Vector2(2e3, 1200) },
            px: { value: 1 },
            k1: { value: C3(col[0]) },
            k2: { value: C3(col[1]) },
            k3: { value: C3(col[2]) },
          },
          `attribute vec2 s;uniform float t,px;uniform vec2 c,b;uniform vec3 k1,k2,k3;varying vec4 vC;void main(){vec3 p=position;vec2 q=vec2(p.x/1e3*b.x+t*${vel[0]}*(.5+s.y)+sin(t*.7+s.y*40.)*22.,p.y/1e3*b.y+t*${vel[1]}*(.4+s.y));p.xy=c+mod(q-c,b)-b*.5;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;float d=-m.z;gl_PointSize=s.x*px*1000./d;vC=vec4(s.y<.4?k1:s.y<.75?k2:k3,${op}*(.45+.55*sin(t*(1.+s.y*2.)+s.y*90.)));}`,
          `varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=${soft};gl_FragColor=vec4(vC.rgb*a*max(vC.a,0.)*soft(16.),1.);}`,
          { blending: THREE.AdditiveBlending },
        ),
      );
      m.frustumCulled = false;
      m.renderOrder = 7;
      scene.add(m);
      return m;
    };
    petals = wrap(90, 15, -330, 300, ['-46.', '-30.'], ['#ff5fb0', '#ff9a3c', '#c86aff'], '1.', '1.');
    {
      const m = petals.material;
      m.blending = THREE.NormalBlending;
      m.vertexShader = m.vertexShader
        .replace('varying vec4 vC;', 'varying vec4 vC;varying vec2 vR;')
        .replace(/}$/, 'vR=vec2(t*(.6+s.y*1.4)+s.y*50.,t*(1.1+s.y)+s.y*20.);vC.a=1.;}');
      m.fragmentShader =
        SOFT +
        'varying vec4 vC;varying vec2 vR;void main(){vec2 p=(gl_PointCoord-.5)*2.;float c=cos(vR.x),s=sin(vR.x);p=mat2(c,-s,s,c)*p;float q=abs(cos(vR.y))*.8+.2;p.y/=q;float r=length(p*vec2(1.,1.7+p.x*.7));float a=smoothstep(.95,.8,r)*soft(10.);if(a<.02)discard;vec3 k=vC.rgb*(.35+.8*q+.5*exp(-abs(p.y)*9.));gl_FragColor=vec4(k,a*.95);}';
    }
    motes = wrap(
      520,
      6,
      -420,
      260,
      ['14.', '13.'],
      ['#ffd27a', '#ff5fb0', '#5ff0de'],
      'pow(max(0.,1.-d),2.)*2.6',
      '1.',
    );
    bok = wrap(
      26,
      78,
      120,
      420,
      ['7.', '5.'],
      ['#ff8a3c', '#ff4fa8', '#19c8bb'],
      'smoothstep(1.,.86,d)*(.55+.45*d)',
      '.13',
    );
    {
      const n = 700,
        p = new Float32Array(n * 6),
        g = new THREE.BufferGeometry();
      for (let i = 0; i < n; i++) {
        const x = rnd(i) * 1e3,
          y = rnd(i + 0.4) * 1e3,
          z = lerp(-600, 330, rnd(i + 0.8));
        p.set([x, y, z, x, y, z + 1e4], i * 6);
      }
      g.setAttribute('position', new THREE.BufferAttribute(p, 3));
      rain = new THREE.LineSegments(
        g,
        SM(
          { t: { value: 0 }, c: { value: new THREE.Vector2() }, b: { value: new THREE.Vector2(2e3, 1200) } },
          'uniform float t;uniform vec2 c,b;varying float a;void main(){vec3 p=position;float e=step(5e3,p.z);p.z-=e*1e4;vec2 q=vec2(p.x/1e3*b.x-t*170.,p.y/1e3*b.y-t*1150.);p.xy=c+mod(q-c,b)-b*.5+e*vec2(4.5,30.);a=e;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
          'varying float a;void main(){gl_FragColor=vec4(vec3(.5,.64,.9)*a*.42*soft(4.),1.);}',
          { blending: THREE.AdditiveBlending },
        ),
      );
      rain.frustumCulled = false;
      rain.renderOrder = 7;
      scene.add(rain);
    }
    {
      const n = 400,
        g = new THREE.BufferGeometry();
      for (const [k, s] of [
        ['position', 3],
        ['c', 3],
        ['s', 1],
      ])
        g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage));
      partP = new THREE.Points(
        g,
        SM(
          { px: { value: 1 } },
          'attribute vec3 c;attribute float s;uniform float px;varying vec3 vC;void main(){vC=c;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=s*px*1000./-m.z;}',
          'varying vec3 vC;void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;float a=pow(max(0.,1.-d),2.2)+.35*max(0.,1.-abs(p.x)*24.)*max(0.,1.-d)+.35*max(0.,1.-abs(p.y)*24.)*max(0.,1.-d);gl_FragColor=vec4(vC*a*2.6*soft(8.),1.);}',
          { blending: THREE.AdditiveBlending },
        ),
      );
      partP.frustumCulled = false;
      partP.renderOrder = 8;
      scene.add(partP);
    }
    // la luna di specchi e quella vera
    const disco = TEX.draw(512, g => {
      for (let y = 0; y < 32; y++)
        for (let x = 0; x < 64; x++) {
          const v = rnd(x * 7.7 + y * 31.1),
            h = v > 0.9 ? '#ffffff' : v > 0.75 ? '#ffe2a0' : v > 0.5 ? '#ff9ac8' : v > 0.25 ? '#e0762e' : '#7a1f7d';
          g.fillStyle = '#2a0838';
          g.fillRect(x * 8, y * 16, 8, 16);
          g.fillStyle = h;
          g.fillRect(x * 8 + 1, y * 16 + 1, 6.4, 13.5);
        }
    });
    orb = new THREE.Mesh(
      sph(300, 64, 40),
      new THREE.MeshBasicMaterial({ map: disco, color: C3('#fff').multiplyScalar(1.05), fog: false }),
    );
    moon = new THREE.Mesh(
      sph(190, 40, 28),
      new THREE.MeshBasicMaterial({ map: MATS.stone.map, color: C3('#b9c9ea').multiplyScalar(0.95), fog: false }),
    );
    scene.add(orb, moon);
  }
  /* ---- avvio ---- */
  async function init(canvas, say) {
    R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    R.shadowMap.enabled = true;
    R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.autoClear = false;
    R.info.autoReset = false;
    R.outputEncoding = THREE.LinearEncoding;
    R.toneMapping = THREE.NoToneMapping;
    if (low0) lvl = 1;
    scene = new THREE.Scene();
    makeMats(gpuTextures(R, low0 ? 512 : 1024));
    await say(0.3);
    hemi = new THREE.HemisphereLight('#fff', '#000', 1);
    dirL = new THREE.DirectionalLight('#fff', 1);
    dirL.castShadow = true;
    dirL.shadow.mapSize.set(2048, 2048);
    dirL.shadow.bias = -0.0006;
    dirL.shadow.normalBias = 5;
    const rimL = new THREE.DirectionalLight('#fff', 1);
    rimL.position.set(1, 0.35, -1.1);
    scene.add(hemi, dirL, dirL.target, rimL);
    dirL.userData.rim = rimL;
    for (let i = 0; i < 5; i++) {
      const l = new THREE.PointLight('#fff', 0, 420, 1.6);
      pts.push(l);
      scene.add(l);
    }
    extras();
    ferry = makeFerry();
    scene.add(ferry.root);
    ferry.root.scale.setScalar(0.92);
    await say(0.8);
    boss = makeBoss();
    scene.add(boss.root);
    boss.root.visible = false;
    lay(scene);
    Post.init(R);
    resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 1.75));
    await say(1);
  }
  /** Riflessi ambientali di uno stile, calcolati una volta sola. */
  function envOf(style, spare) {
    const colors = (STYLES[style] || {}).env || STYLES[spare].env, key = colors.join();
    return envs[key] || (envs[key] = bakeEnv(...colors));
  }
  function bakeEnv(a, b, c) {
      const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(R);
      s.add(
        new THREE.Mesh(
          sph(100),
          new THREE.ShaderMaterial({
            side: THREE.BackSide,
            uniforms: { a: { value: C3(a) }, b: { value: C3(b) }, c: { value: C3(c) } },
            vertexShader:
              'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            fragmentShader:
              'varying vec3 p;uniform vec3 a,b,c;void main(){vec3 k=mix(b,a,smoothstep(-.1,.8,p.y));k=mix(c*.25,k,smoothstep(-.5,.1,p.y));k+=c*4.*smoothstep(.86,.97,dot(p,normalize(vec3(-.5,.6,.65))));k+=vec3(.1,.9,.85)*1.6*smoothstep(.9,.97,dot(p,normalize(vec3(.9,.2,-.3))));gl_FragColor=vec4(k*.3,1.);}',
          }),
        ),
      );
      const t = pm.fromScene(s, 0.03).texture;
      pm.dispose();
      return t;
  }

  /* ---- livelli ---- */
  /** Costruisce la scena di LEVEL. `say` riceve l'avanzamento da 0 a 1 e lascia respirare il browser. */
  async function load(say) {
    unload();
    envs.on = envOf(LEVEL.style, 'funk');
    envs.off = envOf(LEVEL.styleOff, 'street');
    lv = new THREE.Group();
    groups = { B: new THREE.Group(), F: new THREE.Group(), S: new THREE.Group() };
    lv.add(groups.B, groups.F, groups.S);
    const pile3 = () => [new Pile(), new Pile(), new Pile()];
    const addPiles = (list, shadow) => ['B', 'F', 'S'].forEach((k, i) => groups[k].add(list[i].build(MATS, shadow)));

    // terreno e arredo, a fette
    const X0 = LEVEL.bounds.a - 1040, X1 = LEVEL.bounds.b + 1980, CH = 1150, FAR = 1500, far0 = X0 - 1300;
    for (let x0 = X0; x0 < X1; x0 += CH) {
      const [B, F, S] = pile3(), x1 = x0 + CH;
      for (const b of LEVEL.solid) Scenery.terrain(B, F, S, b, x0, x1);
      for (const d of LEVEL.decor) if (d.x >= x0 && d.x < x1) Scenery.decorate(F, S, d, lampL);
      Scenery.near(B, F, S, x0, x1);
      addPiles([B, F, S]);
      await say((0.4 * (x1 - X0)) / (X1 - X0));
    }
    // la città lontana
    for (let x0 = far0, i = 0; x0 < X1 + 1000; x0 += FAR, i++) {
      const piles = pile3();
      Scenery.skyline(...piles, x0, i);
      addPiles(piles, false);
      await say(0.4 + (0.3 * (x0 - far0)) / (X1 + 1000 - far0));
    }
    for (const b of LEVEL.solid) groups.F.add(...Scenery.lawn(b));
    await say(0.75);

    const pr = Scenery.props(LEVEL.props, o => lv.add(o));
    for (const k in pr) groups[k].add(pr[k]);
    groups.S.add(...Scenery.lamps(lampL));
    splash = Scenery.splashes();
    lv.add(splash);
    plats = LEVEL.plat.map(p => Scenery.makePlat(p));
    plats.forEach(o => lv.add(o.g));
    pool('zia', LEVEL.zia.length, makeZia).forEach((o, i) => {
      const z = LEVEL.zia[i];
      if (z) o.root.position.set(z.x, 7 - z.y, -34);
    });
    await say(0.88);

    const coin = Scenery.coin(), put = (o, at) => { o.position.set(at.x, -at.y, 0); lv.add(o); return o; };
    coins = LEVEL.notes.map(n => put(coin.clone(), n));
    pages = LEVEL.pages.map(n => put(Scenery.page(), n));
    if (LEVEL.book) lv.add(bookO = Scenery.notebook());
    if (LEVEL.walk) lv.add(walkO = Scenery.walkman());
    LEVEL.cps.forEach((c, i) => {
      if (c.hidden) return;
      const j = Scenery.jukebox(c);
      lv.add(j.body, j.light);
      jb.push({ i, l: j.light });
    });
    if (LEVEL.door) door = addRecord(LEVEL.door, 215, 212, -190, 16);
    if (LEVEL.goal) goal = addRecord(LEVEL.goal, 85, 88, -70, 7);
    lv.add(Scenery.spikes());
    lay(lv);
    scene.add(lv);
    ready = true;
    await say(1);
  }
  function addRecord(at, r, up, z, gap) {
    const o = Scenery.record(r);
    o.disc.position.set(at.x, up - at.y, z);
    o.core.position.set(at.x, up - at.y, z + gap);
    lv.add(o.disc, o.core);
    return o;
  }
  /** Smonta il livello e libera la memoria della scheda grafica. I materiali sono condivisi: non si toccano. */
  function unload() {
    ready = false;
    glows.F.length = glows.S.length = 0;
    plats = []; coins = []; pages = []; jb = []; lampL = [];
    bookO = walkO = door = goal = splash = null;
    if (!lv) return;
    scene.remove(lv);
    lv.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    R.renderLists.dispose();
    lv = null;
  }

  function resize(w, h, d) {
    W = w;
    H = h;
    dpr = d;
    if (!R) return;
    const pw = Math.max(2, Math.round(w * d * q)),
      ph = Math.max(2, Math.round(h * d * q));
    R.setPixelRatio(1);
    R.setSize(pw, ph, false);
    Post.resize(pw, ph, lvl);
  }
  function look(f, s) {
    const id = s;
    if (curS !== id) {
      curS = id;
      hemi.color.set(s.hemi[0]);
      hemi.groundColor.set(s.hemi[1]);
      hemi.intensity = s.hemi[2] * 0.3;
      dirL.color.set(s.key[0]);
      dirL.intensity = s.key[1] * (f ? 0.72 : 0.95);
      dirL.userData.rim.color.set(s.rim);
      dirL.userData.rim.intensity = f ? 1.5 : 0.8;
      atmC.lo
        .set(s.mist)
        .lerp(C3(s.sky[2]), f ? 0.45 : 0.1)
        .multiplyScalar(f ? 0.115 : 0.15);
      atmC.hi
        .set(s.fog)
        .lerp(C3(s.sky[0]), 0.6)
        .multiplyScalar(f ? 0.2 : 0.22);
      atmC.sc
        .set(s.ray)
        .lerp(C3(s.sky[1]), f ? 0.15 : 0)
        .multiplyScalar(f ? 0.1 : 0.2);
      sh0 = s.sky[0];
      const u = sky.material.uniforms;
      u.a.value.set(s.sky[0]);
      u.b.value.set(s.sky[1]);
      u.c.value.set(s.sky[2]);
      u.r.value.set(s.ray);
      u.fk.value = f ? 1 : 0;
      s.shag.forEach((c, i) => ENV['c' + (i + 1)].value.set(c).multiplyScalar(0.62));
      ENV.uMoss.value.set(s.shag[2]).lerp(C3(s.fog), 0.3).multiplyScalar(0.38);
      ENV.uMossK.value = f ? 1 : 0;
      ENV.uWet.value = f ? 0 : 1;
      ENV.uRimC.value.set(s.rim).multiplyScalar(f ? 1.5 : 1.1);
      MATS.stone.color.set(s.stone);
      MATS.brick.color.set(s.brick);
      MATS.roof.color.set(f ? s.sky[1] : '#4a5674').lerp(C3(s.brick), 0.45);
      mist.forEach(m =>
        m.material.uniforms.c.value
          .set(s.mist)
          .lerp(C3(s.fog), f ? 0.5 : 0)
          .multiplyScalar(f ? 0.13 : 0.22),
      );
      shafts.children.forEach(m => m.material.uniforms.c.value.set(s.ray));
    }
    MATS.foam.color.setScalar(f ? 1.45 : 1.1);
    groups.F.visible = f;
    groups.S.visible = !f;
    orb.visible = f;
    moon.visible = rain.visible = splash.visible = !f;
    motes.visible = bok.visible = petals.visible = f;
    scene.environment = f ? envs.on : envs.off;
    ferry.look(s);
  }
  function setCam(x, y, w, h) {
    // il piano z=0 coincide al pixel con le coordinate di gioco
    const D = Math.max(1150, h * 1.25),
      up = h * 0.17,
      n = 12,
      far = 7000,
      k = n / D;
    cam.position.set(x + w / 2, -(y + h / 2) + up, D);
    cam.rotation.set(0, 0, 0);
    cam.updateMatrixWorld(true);
    cam.projectionMatrix.makePerspective((-w / 2) * k, (w / 2) * k, (h / 2 - up) * k, (-h / 2 - up) * k, n, far);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    return D;
  }
  function pool(k, n, mk) {
    const L = pools[k];
    while (L.length < n) {
      const o = mk();
      lay(o.root);
      scene.add(o.root);
      L.push(o);
    }
    L.forEach((o, i) => (o.root.visible = i < n));
    return L;
  }
  /* s: stato del gioco per questo fotogramma */
  function draw(s, f, st, target) {
    look(f, st);
    const T = s.T,
      D = setCam(s.x, s.y, s.W, s.H),
      cx = s.x + s.W / 2,
      cy = -(s.y + s.H / 2),
      pul = f ? s.pul : 0;
    ENV.uT.value = T;
    ENV.uPul.value = pul;
    // astri e atmosfera
    const zz = -3900,
      kk = (D - zz) / D,
      ox = cx + s.W * 0.2 * kk - cx * 0.012,
      oy = cy + s.H * 0.24 * kk;
    orb.position.set(ox, oy, zz);
    orb.scale.setScalar(((kk * s.H) / 720) * 0.33 * (1 + pul * 0.03));
    orb.rotation.y = T * 0.12;
    moon.position.set(ox, oy, zz);
    moon.scale.setScalar(((kk * s.H) / 720) * 0.33);
    const sp = orb.position.clone().project(cam),
      sun = V3(sp.x * 0.5 + 0.5, sp.y * 0.5 + 0.5);
    const u = sky.material.uniforms;
    u.t.value = T;
    u.off.value = cx * 0.00012;
    u.sun.value.set(sun.x, sun.y);
    u.asp.value = s.W / s.H;
    mist.forEach((m, i) => {
      const q = (D - m.position.z) / D;
      m.scale.set(s.W * q * 1.15, m.userData.h * (s.H > 900 ? 1.3 : 1), 1);
      m.position.x = cx;
      m.position.y = [-650, -640, -660, -760][i] + [260, 150, 60, 0][i] * 0.5 + 600 - LEVEL.floor;
      m.material.uniforms.t.value = T + i * 40;
      m.material.uniforms.ox.value = (cx / (s.W * q)) * 5;
    });
    shafts.children.forEach((m, i) => {
      const per = 760,
        z = i % 2 ? -330 : -820,
        q = (D - z) / D,
        bx0 = Math.round((cx * 1 + (i - 2.5) * 470 * q) / per) * per + rnd(i) * 200;
      m.position.set(bx0, cy + 160, z);
      m.rotation.z = 0.42;
      m.scale.set(300 + i * 40, 1700 * (s.H > 900 ? 1.4 : 1), 1);
      m.material.uniforms.t.value = T;
    });
    const px = Post.rt.w[1] / s.H;
    splash.material.uniforms.t.value = T;
    splash.material.uniforms.px.value = (px * D) / 1000;
    for (const m of [motes, bok, rain, petals]) {
      const U = m.material.uniforms;
      U.t.value = T;
      U.c.value.set(cx, cy);
      U.b.value.set(s.W * 1.7, s.H * 1.6);
      if (U.px) U.px.value = (px * D) / 1000;
    }
    // luci
    dirL.target.position.set(cx, cy - 60, 0);
    dirL.position.set(cx - 420, cy + 760, 640);
    const sc = dirL.shadow.camera,
      ww = Math.max(s.W, s.H) * 0.62;
    if (Math.abs(sc.right - ww) > 1) {
      sc.left = -ww;
      sc.right = ww;
      sc.top = ww;
      sc.bottom = -ww;
      sc.near = 50;
      sc.far = 2300;
      sc.updateProjectionMatrix();
    }
    const c = C3(st.glow),
      p = s.p;
    ENV.uFp.value.set(p.x, -p.y, 0);
    pts[0].position.set(p.x + 30 * p.dir, -p.y + 120, 150);
    pts[0].color.set(f ? '#ffc890' : '#8fb4ff');
    pts[0].intensity = f ? 0.8 : 0.8;
    pts[0].distance = 300;
    const near = (L, n) =>
      L.map(a => [Math.abs(a[0] - cx), a])
        .sort((a, b) => a[0] - b[0])
        .slice(0, n)
        .map(a => a[1]);
    const src = f
      ? near(
          LEVEL.decor.map(d => [d.x, -d.y + 130, 20, d.i]),
          3,
        )
      : near(
          lampL.map(a => [a[0], a[1] - 12, a[2] + 16, 1]),
          3,
        );
    [1, 2, 4].forEach((i, n) => {
      const a = src[n],
        l = pts[i];
      if (!a) {
        l.intensity = 0;
        return;
      }
      l.position.set(a[0], a[1], a[2]);
      l.color.set(f ? [st.glow, st.rim, st.shag[0]][a[3] % 3] : '#ffb068');
      l.intensity = f ? 1.5 + pul * 0.8 : 2;
      l.distance = 480;
    });
    const w0 = s.waves[0],
      sh = s.wipeL;
    pts[3].intensity = 0;
    if (w0) {
      pts[3].position.set(w0.x, -w0.y, 70);
      pts[3].color.set(w0.big ? '#ff5fb0' : '#ffe0a0');
      pts[3].intensity = 1.8;
      pts[3].distance = 420;
    } else if (s.boss) {
      pts[3].position.set(s.boss.x, -s.boss.y + 200, 330);
      pts[3].color.set(s.boss.sh ? '#8fb4ff' : '#ff7a3c');
      pts[3].intensity = 1.1;
      pts[3].distance = 700;
    }
    // piattaforme
    const b2 = Math.floor(s.beat / 2) & 1;
    for (const o of plats) {
      const q = o.p,
        vis = Math.abs(q.x + q.w / 2 - cx) < s.W * 0.7 + 200;
      o.g.visible = vis;
      if (!vis) continue;
      o.g.position.set(q.x + q.w / 2, -q.y, 0);
      const on = q.k === 's' ? !f : q.k === 'f' ? f : q.k === 'beat' ? f && b2 === q.i : true;
      o.on.visible = on;
      if (o.off) o.off.visible = !on;
      if (q.k === 'beat') {
        o.on.position.x = on && s.beat % 2 > 1.45 ? sin(T * 60) * 2.5 : 0;
        o.on.position.y = -pul * 3;
      }
      if (o.spin) o.spin.rotation.y = -(q.mt || 0);
      if (o.cone) {
        const z = f ? q.sq || 0 : 0;
        o.on.scale.y = 1 - z * 0.3;
        o.cone.position.y = -7 + pul * 5;
      }
      if (o.car) o.car.visible = f;
    }
    coins.forEach((m, i) => {
      const n = LEVEL.notes[i];
      m.visible = Math.abs(n.x - cx) < s.W * 0.7 && !s.S.notes.includes(i);
      if (m.visible) {
        m.position.y = -n.y - sin(T * 3 + i) * 4;
        m.rotation.y = T * 2.4 + i * 0.5;
      }
    });
    pages.forEach((m, i) => {
      m.visible = !s.S.verses.includes(LEVEL.pages[i].v);
      m.position.y = -LEVEL.pages[i].y + sin(T * 2.4) * 7;
      m.rotation.set(0, sin(T * 1.4) * 0.7, 0.15);
    });
    if (bookO) {
      bookO.visible = !s.S.book;
      bookO.position.set(LEVEL.book.x, -LEVEL.book.y - 13 + sin(T * 2.4) * 6, 0);
      bookO.rotation.y = sin(T) * 0.6;
    }
    if (walkO) {
      walkO.visible = !s.S.walk;
      walkO.position.set(LEVEL.walk.x, -LEVEL.walk.y + 5 + sin(T * 2.4) * 6, 0);
      walkO.rotation.y = sin(T) * 0.6;
    }
    jb.forEach(j => (j.l.visible = s.S.cp >= j.i));
    if (door) {
      door.disc.visible = !!s.S.won;
      door.disc.rotation.z = -T * (s.song ? 1.5 : 0.2);
      door.core.visible = door.disc.visible && !!((s.S.done && s.S.cp < 0) || (s.song && s.song.i > 3));
    }
    if (goal) {
      const shut = !!LEVEL.boss && !s.S.won;
      goal.disc.visible = !s.pose;
      goal.disc.rotation.z = -T * (shut ? 0.1 : 0.9);
      goal.core.visible = !s.pose && !shut;
      goal.core.scale.setScalar(1 + pul * 0.12);
    }
    pools.zia.forEach((z, i) => {
      z.root.visible = i < LEVEL.zia.length && !s.pose && Math.abs(z.root.position.x - cx) < s.W * 0.8;
      if (z.root.visible) z.pose({ t: T, F: f, beat: s.beat });
    });
    // nemici
    for (const [k, mk] of [
      ['tappo', makeTappo],
      ['labbra', makeLabbra],
    ]) {
      const L = s.foes.filter(o => o.k === k && Math.abs(o.x - cx) < s.W * 0.75),
        O = pool(k, L.length, mk);
      L.forEach((o, i) => {
        O[i].root.position.set(o.x, -o.y + (k === 'tappo' ? 7 : 0), 0);
        O[i].pose({ t: o.t, dir: o.dir, F: f, beat: s.beat });
        O[i].root.rotation.z += o.dead * 0.8;
      });
    }
    {
      const O = pool('mini', s.minis.length, () => {
        const o = makeTappo();
        o.root.scale.setScalar(0.56);
        return o;
      });
      s.minis.forEach((m, i) => {
        O[i].root.position.set(m.x, -m.y - 14, 0);
        O[i].pose({ t: T, dir: 1, F: false, beat: 0 });
        O[i].root.rotation.z = -T * 6;
      });
    }
    {
      const O = pool('shock', s.shocks.length, () => {
        const P = new Pile();
        for (let i = 0; i < 7; i++)
          P.add(i % 2 ? 'glow' : 'stone', i % 2 ? sph(5) : block(20, 40 - Math.abs(i - 3) * 6, 20, i, 6, 4), {
            x: i * 9 - 27,
            y: 14,
            z: (i % 3) * 20 - 20,
            rz: -0.4,
            c: i % 2 ? '#ff8a3c' : '#fff',
            l: i % 2 ? 2.6 : 1.2,
          });
        return { root: P.build(MATS) };
      });
      s.shocks.forEach((o, i) => {
        O[i].root.position.set(o.x, -LEVEL.arena.y + sin(T * 30) * 3, 0);
        O[i].root.scale.x = o.d;
      });
    }
    boss.root.visible = !!s.boss;
    if (s.boss) {
      const b = s.boss;
      boss.root.position.set(b.x, -b.y + 2, 0);
      boss.pose({ ...b, t: T, beat: s.beat, hop: b.st === 'hop' });
      boss.root.rotation.z = -(b.rot || 0);
    }
    // Ferry
    ferry.root.visible = s.ferry !== false;
    const fo = s.fo;
    ferry.root.position.set(p.x, -p.y + (f ? 3 : 1), 0);
    ferry.pose(fo);
    {
      const O = pool('wave', s.waves.length, () => {
        const g = new THREE.Group(),
          m = ['#ffe0a0', '#ff3fa4', '#19e0cf'].map((c, i) => {
            const q = new THREE.Mesh(
              new THREE.TorusGeometry(20 + i * 12, 2.6 - i * 0.4, 6, 26, 2.2),
              new THREE.MeshBasicMaterial({
                color: C3(c).multiplyScalar(2.8),
                transparent: true,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
              }),
            );
            q.rotation.z = -1.1;
            g.add(q);
            return q;
          });
        return { root: g, m };
      });
      s.waves.forEach((w, i) => {
        const g = O[i].root;
        g.position.set(w.x - w.dir * 26, -w.y, 0);
        g.rotation.y = w.dir > 0 ? 0.35 : Math.PI - 0.35;
        g.scale.setScalar((w.big ? 1.25 : 0.75) * (0.8 + w.t));
        O[i].m.forEach((m, j) => {
          m.position.x = j * 5;
          m.material.opacity = clamp(1.4 - w.t * 1.6, 0, 1) * (w.big ? 1 : 0.55);
        });
      });
    }
    {
      const A = partP.geometry.attributes,
        c = new THREE.Color(),
        n = Math.min(400, s.parts.length);
      for (let i = 0; i < n; i++) {
        const q = s.parts[i];
        A.position.setXYZ(i, q.x, -q.y, 20 + (i % 5) * 9);
        c.set(q.c);
        A.c.setXYZ(i, c.r, c.g, c.b);
        A.s.setX(i, q.r * 4.4 * Math.min(1, q.t * 3));
      }
      partP.geometry.setDrawRange(0, n);
      for (const k in A) A[k].needsUpdate = true;
      partP.material.uniforms.px.value = (px * D) / 1000;
    }
    const hw = s.W / 2,
      seen = glows[f ? 'F' : 'S']
        .map(l => {
          const e = ((Math.abs(l.x - cx) * D) / (D - l.z) - hw) / 420;
          l.k = l.k0 * clamp(1 - e, 0, 1) * (1 + pul * 0.35) * (f ? 0.36 : 0.9) * (s.pose ? 0.55 : 1);
          l.e = Math.abs(l.x - cx) - l.k0 * 4;
          return l;
        })
        .filter(l => l.k > 0.01)
        .sort((a, b) => a.e - b.e)
        .slice(0, NL - 1),
      ev = w0
        ? { x: w0.x, y: -w0.y, z: 40, r: 26, c: C3(w0.big ? '#ff5fd0' : '#ffd090'), k: w0.big ? 8 : 4 }
        : s.boss
          ? { x: s.boss.x, y: -s.boss.y + 330, z: -80, r: 90, c: C3(s.boss.sh ? '#7a9cff' : '#ff6a2c'), k: 16 }
          : { x: p.x - p.dir * 10, y: -p.y + 60, z: -30, r: 50, c: C3(f ? '#ffb070' : '#6f94e0'), k: f ? 1.2 : 2.6 };
    R.setRenderTarget(Post.rt.A);
    R.setClearColor('#000');
    R.clear();
    R.render(scene, cam);
    Post.develop(
      scene,
      cam,
      { ...atmC, sun, T, D, dn: f ? 1 : 1.15, gy: -40 - LEVEL.floor, wet: !f, lights: [ev, ...seen] },
      target,
    );
    return sun;
  }
  function render(s) {
    if (!ready) return;
    R.info.reset();
    const on = STYLES[LEVEL.style], off = STYLES[LEVEL.styleOff], st = s.style || (s.F ? on : off), T = Post.rt;
    let src = T.C,
      sun;
    if (s.wipe) {
      const w = s.wipe;
      if (w.blk) {
        R.setRenderTarget(T.C);
        R.setClearColor('#0a0210');
        R.clear();
      } else draw(s, !w.to, w.to ? off : on, T.C);
      sun = draw(s, w.to, w.to ? st : off, T.E);
      src = Post.wipe({
        x: (w.x - s.x) / s.W,
        y: 1 - (w.y - s.y) / s.H,
        asp: s.W / s.H,
        r: w.k * Math.hypot(s.W / s.H, 1) * 1.15,
        T: s.T,
        c: w.to ? '#ff8a3c' : '#6f9bff',
      });
    } else sun = draw(s, s.F, st, T.C);
    const w = s.waves.find(o => o.big);
    Post.finish(
      src,
      sun,
      s.F,
      s.T,
      sh0,
      w && !matchMedia('(prefers-reduced-motion: reduce)').matches
        ? [(w.x - s.x) / s.W, 1 - (w.y - s.y) / s.H, 0.04 + w.t * 0.5, 0.022 * clamp(1.2 - w.t * 2, 0, 1)]
        : null,
    );
  }
  /* qualità automatica: se il dispositivo arranca, abbassa la risoluzione, poi le ombre */
  function pace(dt) {
    if (!ready || dt > 0.2) return;
    sm = lerp(sm || dt, dt, 0.05);
    if (sm > 1 / 44) slow += dt;
    else slow = Math.max(0, slow - dt * 0.5);
    if (slow < 1.4) return;
    slow = 0;
    sm = 0;
    const S = [
        [0.85, 0],
        [0.85, 2],
        [0.7, 2],
        [0.7, 3],
        [0.55, 3],
      ],
      n = S.findIndex(a => (a[0] < q - 0.01 && a[1] >= lvl) || (a[0] <= q + 0.01 && a[1] > lvl));
    if (n >= 0) {
      q = Math.min(q, S[n][0]);
      lvl = S[n][1];
      resize(W, H, dpr);
    } else if (dirL.shadow.mapSize.x > 1024) {
      dirL.shadow.mapSize.set(1024, 1024);
      if (dirL.shadow.map) {
        dirL.shadow.map.dispose();
        dirL.shadow.map = null;
      }
    }
  }
  /* ritratto per la mappa dei mondi */
  /** Stato fittizio in cui non si vede nessun oggetto da raccogliere: per titolo e ritratti. */
  const emptied = () => ({
    notes: LEVEL.notes.map((_, i) => i), verses: LEVEL.pages.map(q => q.v), book: 1, walk: 1, cp: 0,
  });
  function portrait(id, c, T) {
    if (!ready) return;
    const { x, y } = LEVEL.showcase, h = 330, w = (h * c.width) / c.height;
    const s = {
      T, pose: 1, x: x - w / 2, y: y - 198, W: w, H: h, p: { x, y, dir: 1 }, S: emptied(), pul: 0, beat: T * 1.8,
      waves: [], foes: [], minis: [], shocks: [], parts: [],
      fo: {
        t: T, ph: 0, run: 0, ground: true, vy: 0, dir: 1, afro: 1.5, walk: 1, dance: true, beat: T * 1.8, snap: true,
      },
    };
    const sun = draw(s, id !== LEVEL.styleOff, STYLES[id], Post.rt.C);
    Post.finish(Post.rt.C, sun, true, T, sh0);
    c.getContext('2d').drawImage(R.domElement, 0, 0, c.width, c.height);
  }
  return {
    init,
    load,
    unload,
    emptied,
    resize,
    render,
    pace,
    portrait,
    get q() {
      return q;
    },
    tier(a, b) {
      q = a;
      lvl = b;
      resize(W, H, dpr);
    },
    get info() {
      return R.info;
    },
  };
})();
