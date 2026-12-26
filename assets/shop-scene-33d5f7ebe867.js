// Frame scaffolding true to the drawing: ЛСПР-200 by ГОСТ 27321 and МДС 12-40.2008. Tier 2 m, bay 3 m, frame 2 x 1 m, tube 42 mm,
// link 3.05 m, diagonal 3.3 m, rail 1.1 m with a middle one, toe board 150 mm, screw feet, anchors every 4 m in a checkerboard.
// LESA('#hero') puts the scene behind the content of that section and builds the scaffold as the section scrolls by.
window.LESA = (where, opt = {}) => {
  const box = document.querySelector(where);
  if (!box || !window.THREE) return;
  const T = THREE, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, small = innerWidth < 800;
  const tiers = opt.tiers || 4, bays = small ? 2 : (opt.bays || 4), BAY = 3, TIER = 2, DEEP = 1, accent = new T.Color(opt.accent || '#E85D04');
  const holder = document.createElement('div');
  holder.setAttribute('aria-hidden', 'true');
  holder.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
  (box.querySelector('[data-scene]') || box).prepend(holder);
  let gl;
  try { gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch { return; }
  gl.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 2));
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1.15;
  gl.shadowMap.enabled = !small;
  gl.shadowMap.type = T.PCFShadowMap;
  gl.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  holder.append(gl.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, 0.1, 160), mid = new T.Vector3(), V = (x, y, z) => new T.Vector3(x, y, z);
  scene.fog = new T.Fog('#171c21', 26, 78);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // ---- The sky, its glow and the reflections on steel.
  const sky = new T.Mesh(new T.SphereGeometry(95, 40, 24), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, a: { value: accent } },
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform float t;uniform vec3 a;
      float h(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}
      float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float y=max(p.y,0.);vec2 q=p.xz/(y+.22);float c=n(q*1.6+t*.02)*.6+n(q*3.7-t*.03)*.3+n(q*8.)*.1;
        vec3 low=mix(vec3(.10,.115,.13),a*1.1,.7*exp(-y*6.)*(.55+.45*smoothstep(-.4,.9,p.x)));
        vec3 col=mix(low,vec3(.028,.036,.046),smoothstep(0.,.55,y));
        col+=a*.16*smoothstep(.45,.85,c)*exp(-y*3.2);col+=vec3(.05,.06,.07)*smoothstep(.5,.9,c)*(1.-y);
        gl_FragColor=vec4(col,1.);}`,
  }));
  scene.add(sky);
  const env = new T.Scene(), panel = (c, k, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  env.background = new T.Color('#12161a');
  panel('#ffffff', 5, 0, 9, 3, 12, 5); panel('#dfe9f2', 3, -9, 2, 5, 4, 10); panel('#ff8a3c', 5, 9, 1, -2, 5, 7); panel('#aebccb', 2, 0, 1, 10, 16, 3);
  const pm = new T.PMREMGenerator(gl);
  scene.environment = pm.fromScene(env, 0.03).texture;
  scene.environmentIntensity = 0.75;
  const sun = new T.DirectionalLight('#ffd2a6', 2.6);
  sun.position.set(11, 15, 13);
  if (!small) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 14, bottom: -6, near: 1, far: 50 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; }
  const rim = new T.DirectionalLight(accent, 1.5);
  rim.position.set(-12, 5, -3);
  scene.add(sun, sun.target, rim, new T.HemisphereLight('#8fa3b5', '#1b1712', 0.55));

  // ---- Shapes.
  function fuse(list) {
    const g = new T.BufferGeometry(), P = [], N = [];
    for (const x of list) { const q = x.index ? x.toNonIndexed() : x; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    return g;
  }
  const up = V(0, 1, 0);
  const tube = (a, b, r = 0.026) => { const d = b.clone().sub(a), g = new T.CylinderGeometry(r, r, d.length(), small ? 8 : 12, 1); return g.applyMatrix4(new T.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(up, d.normalize()), V(1, 1, 1))); };
  const block = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
  const collar = (y, z) => [tube(V(0, y - 0.035, z), V(0, y + 0.035, z), 0.037)];
  const frame = [tube(V(0, 0, 0), V(0, 2, 0)), tube(V(0, 0, DEEP), V(0, 2, DEEP)), tube(V(0, 1.9, 0), V(0, 1.9, DEEP)), tube(V(0, 1.55, 0), V(0, 1.55, DEEP), 0.019), ...[0.3, 0.7].map(z => tube(V(0, 1.55, z), V(0, 1.9, z), 0.016)), tube(V(0, 1.2, 0), V(0, 1.55, 0.3), 0.016), tube(V(0, 1.2, DEEP), V(0, 1.55, DEEP - 0.3), 0.016), ...collar(0.04, 0), ...collar(0.04, DEEP)];
  const rungs = [tube(V(0, 0, 0.38), V(0, 1.9, 0.38), 0.018), ...[0.25, 0.55, 0.85, 1.15, 1.45, 1.75].map(y => tube(V(0, y, 0), V(0, y, 0.38), 0.014))];
  const boards = []; for (let i = 0; i < 4; i++) boards.push(block(BAY - 0.02, 0.04, 0.222, BAY / 2, 0, 0.14 + i * 0.238));
  const screw = []; for (let i = 0; i < 9; i++) screw.push(tube(V(0, -0.2 + i * 0.022, 0), V(0, -0.192 + i * 0.022, 0), 0.024));
  // Separate batches for painted frames, galvanized couplings and the planks stored beside the bays.
  const fittings=[];
  if(opt.day)for(const y of [.25,1.1,1.65,1.94]){
    fittings.push(tube(V(0,y-.044,DEEP),V(0,y+.044,DEEP),.043),block(.11,.055,.05,0,y,DEEP+.035),tube(V(0,y,DEEP+.05),V(0,y,DEEP+.095),.019));
  }
  const kinds = {
    ...(opt.day?{
      couplings:{geo:fuse(fittings),mat:'steel'},
      braceLock:{geo:fuse([tube(V(0,0,0),V(0,0,.068),.042),tube(V(0,0,.068),V(0,0,.09),.018)]),mat:'dark'},
      endGuard:{geo:fuse([.55,1.1].map(y=>tube(V(0,y,0),V(0,y,DEEP),.022))),mat:'hot'},
      sidePost:{geo:tube(V(0,0,0),V(0,1.12,0),.026),mat:'hot'},
      plinth:{geo:block(BAY-.04,.068,.07,BAY/2,-.08,DEEP),mat:'dark'}
    }:{}),
    foot: { geo: fuse([block(0.16, 0.012, 0.16, 0, -0.244, 0), tube(V(0, -0.24, 0), V(0, 0.06, 0), 0.018), ...screw, tube(V(0, -0.03, 0), V(0, 0, 0), 0.05)]), mat: 'dark' },
    pad: { geo: block(0.36, 0.05, 1.5, 0, -0.275, DEEP / 2), mat: 'wood' },
    frame: { geo: fuse(frame), mat: 'steel' },
    ladder: { geo: fuse([...frame, ...rungs]), mat: 'steel' },
    flag: { geo: fuse([block(0.012, 0.07, 0.03, 0, 0, 0.035), tube(V(0, 0, 0), V(0, 0, 0.06), 0.009)]), mat: 'hot' },
    link: { geo: fuse([tube(V(0, 0, 0), V(BAY, 0, 0), 0.0165)]), mat: 'steel' },
    cross: { geo: fuse([tube(V(0, 0, 0), V(BAY, 1.4, 0), 0.0165), tube(V(0, 1.4, 0.012), V(BAY, 0, 0.012), 0.0165)]), mat: 'steel' },
    deck: { geo: fuse(boards), mat: 'wood' },
    toe: { geo: block(BAY, 0.15, 0.026, BAY / 2, 0.075, 0), mat: 'wood' },
    rail: { geo: fuse([tube(V(0, 0, 0), V(BAY, 0, 0), 0.0165)]), mat: 'hot' },
    post: { geo: fuse([tube(V(0, 0, DEEP), V(0, 1.12, DEEP)), tube(V(0, 0, 0), V(0, 0.2, 0))]), mat: 'steel' },
    anchor: { geo: fuse([tube(V(0, 0, 0), V(0, 0, -0.52), 0.0165), block(0.09, 0.09, 0.012, 0, 0, -0.52)]), mat: 'dark' },
  };
  const mats = {
    steel: new T.MeshStandardMaterial({ color: '#c3cbd2', metalness: 0.85, roughness: 0.34 }),
    dark: new T.MeshStandardMaterial({ color: '#555d66', metalness: 0.8, roughness: 0.45 }),
    hot: new T.MeshStandardMaterial({ color: accent, metalness: 0.25, roughness: 0.4, emissive: accent, emissiveIntensity: 0.14 }),
    wood: new T.MeshStandardMaterial({ color: '#b98a55', metalness: 0, roughness: 0.82 }),
  };

  if(opt.day){kinds.frame.mat=kinds.ladder.mat=kinds.post.mat='hot';mats.hot.emissiveIntensity=.025;mats.hot.color.set('#ec5206');mats.wood.color.set('#ca8a49')}
  // ---- Where every piece stands and when it comes: from the ground up, as fitters really do it.
  const parts = [], X0 = -bays * BAY / 2, put = (kind, when, x, y, z) => parts.push({ kind, when, to: V(X0 + x, y, z) });
  for (let t = 0; t < tiers; t++) {
    const y = t * TIER, at = t / tiers, step = 1 / tiers;
    for (let b = 0; b <= bays; b++) {
      const x = b * BAY, d = (b / (bays + 1)) * step * 0.25;
      if (!t) { put('pad', d * 0.4, x, 0, 0); put('foot', 0.02 + d * 0.4, x, 0, 0); put('foot', 0.03 + d * 0.4, x, 0, DEEP); }
      put(b === 1 ? 'ladder' : 'frame', at + step * 0.12 + d, x, y, 0);
      for (const fy of [0.25, 1.1, 1.65]) put('flag', at + step * 0.14 + d, x, y + fy, DEEP);
      if ((t % 2 === 0) === (b % 2 === 0)) put('anchor', at + step * 0.8 + d, x, y + 1.7, 0);
      if (t === tiers - 1) put('post', at + step * 0.72 + d, x, y + 2, 0);
      if(opt.day){
        put('couplings',at+step*.16+d,x,y,0);
        if(b===0||b===bays){
          put('endGuard',at+step*.76+d,x,y+2,0);
          if(t===tiers-1)put('sidePost',at+step*.72+d,x,y+2,0);
        }
        if(b===0||b===bays-1)put('braceLock',at+step*.43+d,x+BAY/2,y+.95,DEEP+.015);
        if(b!==bays)put('plinth',at+step*.52+d,x,y+2,0);
      }
      if (b === bays) continue;
      put('link', at + step * 0.3 + d, x, y + 1.1, 0);
      put('link', at + step * 0.32 + d, x, y + 0.25, DEEP);
      if (b === 0 || b === bays - 1) put('cross', at + step * 0.4 + d, x, y + 0.25, DEEP + 0.03);
      put('deck', at + step * 0.52 + d, x, y + TIER - 0.04, 0);
      put('toe', at + step * 0.62 + d, x, y + TIER, DEEP - 0.01);
      put('rail', at + step * 0.7 + d, x, y + TIER + 0.55, DEEP);
      put('rail', at + step * 0.74 + d, x, y + TIER + 1.1, DEEP);
    }
  }
  const last = Math.max(...parts.map(p => p.when));
  for (const p of parts) { p.when = p.when / last * 0.86; p.from = p.to.clone().add(V((rnd() - 0.5) * 7, 4 + rnd() * 5, 5 + rnd() * 6)); p.q = new T.Quaternion().setFromEuler(new T.Euler((rnd() - 0.5) * 3, (rnd() - 0.5) * 3, (rnd() - 0.5) * 3)); p.k = -1; }
  const meshes = {};
  for (const k of Object.keys(kinds)) {
    const mine = parts.filter(p => p.kind === k);
    if (!mine.length) continue;
    const m = meshes[k] = new T.InstancedMesh(kinds[k].geo, mats[kinds[k].mat], mine.length);
    m.castShadow = m.receiveShadow = !small;
    m.frustumCulled = false;
    mine.forEach((p, i) => { p.i = i; });
    scene.add(m);
  }

  // ---- The drawing the building grows out of: thin centre lines.
  const pts = [];
  for (const p of parts.slice().sort((a, b) => a.when - b.when)) {
    const o = p.to, l = (a, b) => pts.push(o.x + a[0], o.y + a[1], o.z + a[2], o.x + b[0], o.y + b[1], o.z + b[2]);
    if (p.kind === 'frame' || p.kind === 'ladder') { l([0, 0, 0], [0, 2, 0]); l([0, 0, DEEP], [0, 2, DEEP]); l([0, 1.9, 0], [0, 1.9, DEEP]); }
    if (p.kind === 'cross') { l([0, 0, 0], [BAY, 1.4, 0]); l([0, 1.4, 0], [BAY, 0, 0]); }
    if (p.kind === 'rail' || p.kind === 'link') l([0, 0, 0], [BAY, 0, 0]);
  }
  const lines = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pts, 3)), new T.LineBasicMaterial({ color: '#8fb4d6', transparent: true, opacity: 0.4, depthWrite: false }));
  scene.add(lines);

  // ---- The wall being worked on, the ground, the city, the dust.
  const paper = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const wallW = bays * BAY + 4.5, wallH = tiers * TIER + 3.4;
  const face = lit => paper(1024, 1024, g => {
    g.fillStyle = lit ? '#000' : '#4b5157'; g.fillRect(0, 0, 1024, 1024);
    if (!lit) { for (let y = 0; y < 1024; y += 32) for (let x = -64; x < 1024; x += 64) { const v = 70 + rnd() * 22; g.fillStyle = `rgb(${v},${v + 4},${v + 8})`; g.fillRect(x + (y / 32 % 2) * 32, y, 62, 30); } }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const x = c * 256 + 62, y = r * 256 + 52, on = (r * 7 + c * 5) % 3 === 0;
      if (lit) { if (on) { const s = g.createLinearGradient(x, y, x, y + 150); s.addColorStop(0, '#ffd79a'); s.addColorStop(1, '#b86a26'); g.fillStyle = s; g.fillRect(x + 8, y + 8, 116, 134); g.fillStyle = '#000'; g.fillRect(x + 62, y, 8, 150); } } else { g.fillStyle = '#23282d'; g.fillRect(x - 6, y - 6, 144, 162); g.fillStyle = on ? '#5b4630' : '#12171c'; g.fillRect(x + 8, y + 8, 116, 134); g.fillStyle = '#2d3339'; g.fillRect(x + 62, y, 8, 150); g.fillStyle = '#6b7279'; g.fillRect(x - 14, y + 154, 160, 12); }
    }
  });
  const skin = face(false), glow = face(true);
  for (const t of [skin, glow]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(wallW / 12, wallH / 12); }
  const wall = new T.Mesh(new T.BoxGeometry(wallW, wallH, 6), new T.MeshStandardMaterial({ map: skin, emissiveMap: glow, emissive: '#ffffff', emissiveIntensity: 0.9, roughness: 0.95 }));
  wall.position.set(0, wallH / 2 - 0.3, -3.52);
  wall.receiveShadow = !small;
  scene.add(wall);
  const ground = new T.Mesh(new T.PlaneGeometry(220, 220), new T.ShaderMaterial({
    transparent: true, uniforms: { a: { value: accent } }, vertexShader: 'varying vec2 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec2 w;uniform vec3 a;float g(vec2 q,float s,float k){vec2 r=abs(fract(q/s-.5)-.5)*s/fwidth(q);return (1.-min(min(r.x,r.y)/k,1.));}
      void main(){float d=length(w);vec3 c=vec3(.042,.05,.058);c+=vec3(.16,.22,.28)*g(w,1.,1.)*.35*exp(-d*.07);c+=a*g(w,3.,1.4)*.55*exp(-d*.055);c+=a*.10*exp(-d*.09);gl_FragColor=vec4(c,1.-smoothstep(38.,80.,d));}`,
  }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.31;
  scene.add(ground);
  if (!small) { const sh = new T.Mesh(new T.PlaneGeometry(50, 50), new T.ShadowMaterial({ opacity: 0.45 })); sh.rotation.x = -Math.PI / 2; sh.position.y = -0.3; sh.receiveShadow = true; scene.add(sh); }
  const lamps = paper(64, 128, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 128); for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) if (rnd() > 0.72) { g.fillStyle = rnd() > 0.6 ? '#ffcf8f' : '#9db7cc'; g.fillRect(x, y, 3, 4); } });
  const city = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new T.MeshStandardMaterial({ color: '#12171c', emissiveMap: lamps, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 1 }), 54), M = new T.Matrix4();
  for (let i = 0; i < 54; i++) { const a = -Math.PI * (0.06 + 0.88 * (i / 53)), r = 30 + rnd() * 24; M.compose(V(Math.cos(a) * r * 1.25, -0.4, Math.sin(a) * r), new T.Quaternion().setFromAxisAngle(up, rnd() * 3), V(3 + rnd() * 4, 5 + rnd() * rnd() * 22, 3 + rnd() * 4)); city.setMatrixAt(i, M); }
  scene.add(city);
  // A tower crane turns slowly over the roofs.
  const crane = new T.Group(), dk = new T.MeshStandardMaterial({ color: '#2a3036', roughness: 0.8 }), arm = new T.Group();
  crane.add(new T.Mesh(fuse([tube(V(0, 0, 0), V(0, 20, 0), 0.28)]), dk));
  arm.add(new T.Mesh(fuse([tube(V(-5, 0, 0), V(15, 0, 0), 0.2), tube(V(0, 3, 0), V(14, 0.1, 0), 0.06), tube(V(0, 3, 0), V(-5, 0.1, 0), 0.06), tube(V(0, 0, 0), V(0, 3, 0), 0.16), tube(V(10, 0, 0), V(10, -6, 0), 0.03), block(2, 1, 1.2, -4.6, -0.5, 0)]), dk));
  const eye = new T.Mesh(new T.SphereGeometry(0.22, 8, 8), new T.MeshBasicMaterial({ color: '#ff5a2a', fog: false }));
  eye.position.set(0, 3.2, 0); arm.add(eye); arm.position.y = 20; crane.add(arm); crane.position.set(-21, -0.5, -24); scene.add(crane);
  const nDust = small ? 160 : 420, dust = new T.BufferGeometry(), dp = new Float32Array(nDust * 3);
  for (let i = 0; i < nDust; i++) { dp[i * 3] = (rnd() - 0.5) * 30; dp[i * 3 + 1] = rnd() * 13; dp[i * 3 + 2] = rnd() * 16 - 1; }
  dust.setAttribute('position', new T.BufferAttribute(dp, 3));
  const dot = paper(32, 32, g => { const s = g.createRadialGradient(16, 16, 0, 16, 16, 16); s.addColorStop(0, '#fff'); s.addColorStop(1, '#0000'); g.fillStyle = s; g.fillRect(0, 0, 32, 32); });
  const motes = new T.Points(dust, new T.PointsMaterial({ map: dot, size: 0.075, color: '#ffd9b0', transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending }));
  scene.add(motes);
  // Floodlight beams.
  const beams = [-1, 1].map(s => { const g = new T.ConeGeometry(2.6, 17, 28, 1, true).translate(0, -8.5, 0), m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: s > 0 ? accent : new T.Color('#9fc0dd') } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;void main(){gl_FragColor=vec4(c,.085*pow(u.y,1.6));}' })); m.position.set(s * (wallW / 2 + 4), 14, -5); scene.add(m); return m; });
  // ---- Day: a catalogue shows steel as it is on a site at noon (Север-леса, 22.12): light plaster wall, real sky, concrete, no glow.
  if (opt.day) {
    gl.toneMappingExposure = 1.0;
    scene.fog = new T.Fog('#dfe6ec', 40, 130);
    sky.material = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float y=max(p.y,0.);gl_FragColor=vec4(mix(vec3(.88,.91,.94),vec3(.47,.66,.86),smoothstep(0.,.6,y)),1.);}' });
    const plaster=paper(1024,1024,g=>{
      g.fillStyle='#ded9ce';g.fillRect(0,0,1024,1024);
      for(let i=0;i<11000;i++){g.fillStyle=rnd()>.45?'#9c8b7b26':'#ffffff52';g.fillRect(rnd()*1024,rnd()*1024,2,2)}
      for(let r=0;r<4;r++)for(let c=0;c<4;c++){
        const x=c*256,y=r*256;
        g.fillStyle='#b9b3a8';g.fillRect(x,y,256,2);g.fillRect(x,y,1,256);
        g.fillStyle='#fff9ed';g.fillRect(x,y+2,256,3);
        for(const a of [18,232])for(const b of [24,227]){g.fillStyle='#b7aea4';g.beginPath();g.arc(x+a,y+b,2,0,7);g.fill()}
        g.fillStyle='#958e81';g.fillRect(x+48,y+44,160,169);
        const glass=g.createLinearGradient(x,y+45,x+36,y+205);
        glass.addColorStop(0,'#1b303e');glass.addColorStop(.24,'#537489');glass.addColorStop(.67,'#9bafbf');glass.addColorStop(1,'#506478');
        g.fillStyle=glass;g.fillRect(x+55,y+50,148,155);
        g.fillStyle='#28394895';
        for(let i=0;i<10;i++){const h=rnd()*45+12;g.fillRect(x+55+i*14.75,y+205-h,15,h)}
        g.fillStyle='#e6f4ff20';g.beginPath();g.moveTo(x+55,y+56);g.lineTo(x+196,y+56);g.lineTo(x+55,y+176);g.fill();
        g.fillStyle='#34414a';g.fillRect(x+127,y+50,5,158);g.fillRect(x+55,y+102,148,5);
        g.fillStyle='#ffffff99';g.fillRect(x+126,y+50,1,152);g.fillRect(x+55,y+107,148,1);
        g.fillStyle='#504b4138';g.fillRect(x+42,y+213,171,8);
      }
    });
    plaster.anisotropy = gl.capabilities.getMaxAnisotropy(); if (T.SRGBColorSpace) plaster.colorSpace = T.SRGBColorSpace; plaster.wrapS = plaster.wrapT = T.RepeatWrapping; plaster.repeat.set(wallW / 12, wallH / 12);
    wall.material = new T.MeshStandardMaterial({ map: plaster, roughness: 0.9 });
    const paving=paper(256,256,g=>{
      g.fillStyle='#b6b3ad';g.fillRect(0,0,256,256);g.strokeStyle='#8c8a83';g.strokeRect(0,0,256,256);
      for(let i=0;i<4200;i++){g.fillStyle=rnd()>.5?'#fff2':'#2212';g.fillRect(rnd()*256,rnd()*256,2,2)}
    });
    paving.wrapS=paving.wrapT=T.RepeatWrapping;paving.repeat.set(88,88);
    ground.material = new T.MeshStandardMaterial({map:paving,roughness:1});
    const add=(pieces,mat)=>{
      if(!pieces.length)return;
      const mesh=new T.Mesh(fuse(pieces),mat);mesh.castShadow=mesh.receiveShadow=!small;scene.add(mesh);
    };
    const sills=[],pipes=[],boards=[],straps=[],orange=[],stripe=[];
    for(let i=0;i<wallW/3;i++)for(let j=0;j<4;j++){
      const x=-wallW/2+i*3+1.5,y=wallH-.3-j*3-2.45;
      if(x+1<wallW/2&&y>0)sills.push(block(2.04,.075,.22,x,y,-.436));
    }
    for(const sign of [-1,1]){
      const x=sign*(bays*BAY/2+1.55);
      for(let k=0;k<2;k++)boards.push(block(.11,.14,1.1,x+k*1.52-.76,-.23,1.42));
      for(let k=0;k<5;k++)for(let i=0;i<5-k;i++){
        if(sign>0)pipes.push(tube(V(x-1.22,-.11+k*.087,1+i*.1+k*.05),V(x+1.22,-.11+k*.087,1+i*.1+k*.05),.046));
        else boards.push(block(2.45,.065,.185,x,-.12+k*.071,1.05+i*.19));
      }
      for(const delta of [-.76,.76])straps.push(block(.035,.015,.96,x+delta,.21,1.43));
      for(const z of [2.26,3.55]){
        const a=x-sign*.74;
        straps.push(block(.38,.048,.38,a,-.275,z));
        for(let i=0;i<5;i++)(i%2?stripe:orange).push(new T.CylinderGeometry(.14-(i+1)*.022,.14-i*.022,.11,12).translate(a,-.195+i*.11,z));
      }
    }
    add(sills,new T.MeshStandardMaterial({color:'#d4cebf'}));add(pipes,mats.steel);add(boards,mats.wood);add(straps,mats.dark);add(orange,mats.hot);add(stripe,new T.MeshStandardMaterial({color:'#ffffff'}));
    const skyline=paper(128,256,g=>{
      g.fillStyle='#bdc9d3';g.fillRect(0,0,128,256);
      for(let y=5;y<246;y+=16)for(let x=6;x<122;x+=15){
        g.fillStyle=rnd()>.4?'#8f9ead':'#a0b0bb';g.fillRect(x,y,10,9);
        g.fillStyle='#d5dde3';g.fillRect(x,y+9,11,2);
      }
    });
    city.material = new T.MeshStandardMaterial({map:skyline,roughness:1});
    dk.color.set('#e8a400');
    sun.color.set('#fff4e0'); sun.intensity = 3.2; rim.color.set('#cfe3ff'); rim.intensity = 0.6;
    scene.add(new T.HemisphereLight('#dbe9ff', '#9c8f7c', 1.3));
    lines.visible = false; motes.visible = false; beams.forEach(b => (b.visible = false));
  }

  // ---- Dimensions from the drawing, shown once the thing stands.
  const marks = [['Шаг секции 3 м', V(X0 + BAY * 1.5, -0.1, DEEP + 0.5)], ['Высота яруса 2 м', V(X0 + bays * BAY + 0.25, 1, DEEP + 0.1)], ['Ширина прохода 1 м', V(X0 - 0.25, 2.5, 0.5)]].map(([t, v]) => { const e = document.createElement('span'); e.textContent = t; e.style.cssText = `position:absolute;left:0;top:0;font:600 ${small ? 12 : 15}px/1 Bahnschrift,'Segoe UI',sans-serif;color:#fff;background:#14181ccc;border-left:3px solid #${accent.getHexString()};padding:6px 9px;opacity:0;transition:opacity .5s;white-space:nowrap`; holder.append(e); return { e, v }; });

  // ---- Running.
  let goal = calm ? 1 : 0, p = calm ? 1 : 0, born = performance.now(), seen = true, mx = 0, my = 0, sx = 0, sy = 0, shownAt = -1;
  const one = new T.Quaternion(), pos = V(), q = new T.Quaternion(), sc = V(), white = new T.Color('#ffffff'), tint = new T.Color();
  function place(at) {
    if (Math.abs(at - shownAt) < 0.0002) return;
    shownAt = at;
    const touched = new Set(), coloured = new Set();
    for (const x of parts) {
      const k = Math.max(0, Math.min(1, (at - x.when) / 0.085));
      if (k === x.k) continue;
      x.k = k;
      const e = 1 - Math.pow(1 - k, 4);
      pos.lerpVectors(x.from, x.to, e);
      q.copy(x.q).slerp(one, Math.min(1, e * 1.08));
      sc.setScalar(k <= 0 ? 0 : Math.min(1, 0.3 + e));
      M.compose(pos, q, sc);
      meshes[x.kind].setMatrixAt(x.i, M);
      touched.add(x.kind);
      if (kinds[x.kind].mat === 'steel') { tint.copy(accent).multiplyScalar(2).lerp(white, k < 0.7 ? 0.2 : (k - 0.7) / 0.3); meshes[x.kind].setColorAt(x.i, k >= 1 ? white : tint); coloured.add(x.kind); }
    }
    for (const k of touched) meshes[k].instanceMatrix.needsUpdate = true;
    for (const k of coloured) meshes[k].instanceColor.needsUpdate = true;
    lines.geometry.setDrawRange(0, Math.floor(pts.length / 6 * Math.min(1, 0.15 + at * 1.35)) * 2);
    lines.material.opacity = 0.5 * (1 - at * at) + 0.02;
  }
  function size() { const w = holder.clientWidth || 1, h = holder.clientHeight || 1; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(holder);
  size();
  const track = box.closest('[data-track]') || box;
  // A tall track is a sticky scene: it builds while pinned. A short section has no pinned run, so it builds as it comes up the screen and stands finished once centred.
  const read = () => { const r = track.getBoundingClientRect(), run = Math.max(1, r.height - innerHeight), k = r.height < innerHeight * 1.4 ? (innerHeight - r.top) / Math.max(1, (innerHeight + r.height) / 2) : -r.top / run; goal = calm ? 1 : Math.max(0, Math.min(1, k)); };
  addEventListener('scroll', read, { passive: true });
  read();
  let ua = 0, ue = 0, uz = 1, drag = null; const opts = new Map(); holder.style.touchAction = 'pan-y'; const orbit = box.classList.contains('clone-3d'); if (orbit) { holder.style.cursor = 'grab'; holder.style.pointerEvents = 'auto'; }
  holder.addEventListener('pointerdown', e => { opts.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY, ua, ue]; holder.style.cursor = 'grabbing'; holder.setPointerCapture?.(e.pointerId); });
  holder.addEventListener('pointermove', e => { if (!opts.has(e.pointerId)) return; const was = [...opts.values()]; opts.set(e.pointerId, [e.clientX, e.clientY]); if (opts.size === 2) { const n = [...opts.values()], d0 = Math.hypot(was[0][0] - was[1][0], was[0][1] - was[1][1]), d1 = Math.hypot(n[0][0] - n[1][0], n[0][1] - n[1][1]); if (d0) uz = Math.min(1.6, Math.max(0.6, uz * d0 / d1)); return; } if (drag) { ua = Math.max(-0.85, Math.min(0.85, drag[2] - (e.clientX - drag[0]) * 0.005)); if (e.pointerType !== 'touch') ue = Math.max(-0.5, Math.min(0.9, drag[3] + (e.clientY - drag[1]) * 0.006)); } });
  const oup = e => { opts.delete(e.pointerId); if (!opts.size) { drag = null; holder.style.cursor = 'grab'; } }; holder.addEventListener('pointerup', oup); holder.addEventListener('pointercancel', oup);
  holder.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); uz = Math.min(1.6, Math.max(0.6, uz * (1 + e.deltaY * 0.002))); }, { passive: false });
  const zb = document.createElement('div'); zb.style.cssText = 'position:absolute;right:12px;bottom:12px;display:flex;gap:6px;z-index:3'; [['+', 0.8, 'Приблизить'], ['−', 1.25, 'Отдалить'], ['⟲', 0, 'Вернуть вид']].forEach(([t, k, l]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-label', l); b.style.cssText = 'width:44px;height:44px;border-radius:50%;border:1px solid #e1e3e7;background:#fff;color:#141519;font:600 20px/1 system-ui;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.08)'; b.onclick = () => { if (k) uz = Math.min(1.6, Math.max(0.6, uz * k)); else { ua = ue = 0; uz = 1; } }; zb.append(b); }); if (orbit) holder.append(zb);
  const hint = document.createElement('div'); hint.textContent = 'Вращайте модель, приближайте кнопками'; hint.style.cssText = 'position:absolute;left:12px;bottom:18px;font:500 13px/1.3 system-ui;color:#33363d;background:rgba(255,255,255,.85);padding:6px 10px;border-radius:8px;z-index:3;max-width:calc(100% - 190px);pointer-events:none'; if (orbit&&!opt.day) holder.append(hint);
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  new IntersectionObserver(l => { const was = seen; seen = l[0].isIntersecting; if (seen && !was) draw(); }, { rootMargin: '10%' }).observe(box);
  let pendingFrame=0;
  function draw(){if(!pendingFrame&&seen)pendingFrame=requestAnimationFrame(t=>{pendingFrame=0;tick(t)})}
  if(opt.day){
    for(const ev of ['pointermove','wheel','click'])holder.addEventListener(ev,draw,{passive:true});
    addEventListener('scroll',draw,{passive:true});
    new ResizeObserver(draw).observe(holder);
  }
  let before = 0;
  function tick(now) {
    if (!seen) return;
    const dt = Math.min(0.05, (now - before) / 1000 || 0.016), time = now / 1000;
    before = now;
    // The first tier builds itself, so that the first screen is never empty.
    const own = calm ? 1 : Math.min(1, (performance.now() - born) / 3400) * 0.34, want = calm ? 1 : Math.max(own, 0.34 + goal * 0.72);
    const target=goal>.001?Math.min(1,want):own;
    p += (target - p) * Math.min(1, dt * 5);
    place(p);
    sx += (mx - sx) * Math.min(1, dt * 3); sy += (my - sy) * Math.min(1, dt * 3);
    const tall = cam.aspect < 0.9, g = goal, a = ua - 0.62 + g * 1.08 + sx * 0.16 + (calm ? 0 : (opt.day?0:Math.sin(time * 0.22) * 0.02)), far = tall ? 27 - g * 3 : 19.5 - Math.sin(g * Math.PI) * 4.5 + g * 1.5, high = 2.6 + g * 3.6 - sy * 1.2;
    // On a wide screen the scaffold stands to the right, the words to the left.
    const off = opt.day ? 0 : tall ? 0 : -Math.min(4.2, cam.aspect * 2.2) * (1 - g * 0.05);
    mid.set(off * Math.cos(a), tall ? 4.2 + g * 1.6 : 2.5 + g * 1.5, -off * Math.sin(a));
    if(opt.day)mid.set(0,4,.4);
    const fz = (opt.day?Math.max(19,(bays*BAY+2)/cam.aspect*1.93):far) * uz; cam.position.set(mid.x + Math.sin(a) * fz, mid.y + (high - 1.4) * uz + ue * fz * 0.6, mid.z + Math.cos(a) * fz);
    cam.lookAt(mid);
    sky.material.uniforms.t.value = time;
    if (!calm&&!opt.day) { arm.rotation.y = Math.sin(time * 0.07) * 1.3; eye.visible = time % 1.6 < 0.9; motes.rotation.y = time * 0.012; motes.position.y = Math.sin(time * 0.2) * 0.4; beams.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * (0.34 + Math.sin(time * 0.3 + i * 2) * 0.16); b.rotation.x = -0.3; }); }
    gl.render(scene, cam);
    const placed = []; /* labels that would cover each other are lifted one above the other (24.12: two labels met on a phone) */
    for (const m of marks) { const v = m.v.clone().project(cam), on = p > 0.94 && Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.9; m.e.style.opacity = on ? 1 : 0; if (on) { const W = holder.clientWidth, H = holder.clientHeight, w = m.e.offsetWidth, h = m.e.offsetHeight, x = Math.min(W - w - 8, Math.max(8, (v.x + 1) / 2 * W - w / 2)), y = Math.min(H - h - 64, Math.max(8, (1 - v.y) / 2 * H - h / 2)); /* above the zoom buttons and the hint */ let yy = y; for (let k = 0; k < 4; k++) { const hit = placed.find(r => x < r.x + r.w && r.x < x + w && yy < r.y + r.h && r.y < yy + h); if (!hit) break; yy = hit.y - h - 6; } placed.push({ x, y: yy, w, h }); m.e.style.transform = `translate(${x}px,${yy}px)`; } } // a label stays whole inside the block (24.12: «Высота яруса 2 м» was cut at the right edge)
    if (!calm && (!opt.day||Math.abs(p-target)>.001||(!goal&&own<.34)||Math.abs(sx-mx)+Math.abs(sy-my)>.005))draw();
  }
  // Shaders compile and buffers upload before the first visible frame: compiled in the background where the GPU allows it,
  // then one frame is drawn while the canvas is still transparent, so the first scroll only moves the camera.
  const first = () => { place(p); try { gl.render(scene, cam); } catch {} requestAnimationFrame(tick); };
  if (gl.compileAsync) gl.compileAsync(scene, cam).then(first, first); else { try { gl.compile(scene, cam); } catch {} first(); }
  if (calm) new ResizeObserver(() => requestAnimationFrame(tick)).observe(holder);
  return { set: v => { goal = v; } };
};
// The words come first: the scene starts once the page has loaded and is quiet, on a phone at the first touch or a little later. Until then the section's own background is seen.
{
  const build = window.LESA;
  window.LESA = (where, opt) => {
    const small = innerWidth < 800;
    let on = false;
    const go = () => { if (on) return; on = true; clearTimeout(timer); ['scroll', 'pointerdown', 'pointermove', 'keydown'].forEach(e => removeEventListener(e, go)); build(where, opt); const c = document.querySelector(where + ' canvas'); if (c) { c.style.opacity = 0; c.style.transition = 'opacity .8s'; requestAnimationFrame(() => requestAnimationFrame(() => { c.style.opacity = 1; })); } };
    // The scene is built while the page stands still, never inside a scroll: a scroll or touch only asks for it at the next idle moment.
    const idle = (ms) => 'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: ms }) : setTimeout(go, Math.min(ms, 200));
    let timer = 0; const soon = () => idle(300);
    ['scroll', 'pointerdown', 'pointermove', 'keydown'].forEach(e => addEventListener(e, soon, { passive: true, once: true }));
    const later = () => { timer = setTimeout(() => idle(1000), opt?.day ? 0 : small ? 2500 : 600); };
    document.readyState === 'complete' ? later() : addEventListener('load', later);
  };
}
