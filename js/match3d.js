/* =========================================================
   v0.39 — partida em 3D
   Mesma simulação da partida 2D (View2D), desenhada em 3D com
   three.js e o pacote de animações "Universal Animation Library"
   (Quaternius, CC0): parado, andando, trotando, correndo, pulo,
   queda, comemoração. Chute, passe, carrinho e mergulho do goleiro
   são poses por cima da animação (perna/tronco), sincronizadas com
   o momento em que a bola sai do pé.
   ========================================================= */
let THREE_READY = null, PLAYER_GLTF = null;
function load3D(){
  if(THREE_READY) return THREE_READY;
  THREE_READY = new Promise((res, rej)=>{
    const go = ()=>{
      const L = new THREE.GLTFLoader(); L.setMeshoptDecoder(THREE.MeshoptDecoder);
      const urls = ['assets/player.glb', 'https://sr-leo.github.io/jogodefutebola/assets/player.glb'];   // a segunda serve a versão hospedada fora do GitHub Pages
      const tryLoad = i => L.load(urls[i], g=>{ PLAYER_GLTF = g; res(g); }, undefined, e=>{ if(i + 1 < urls.length) tryLoad(i + 1); else { THREE_READY = null; rej(e); } });
      tryLoad(0);
    };
    if(window.THREE && window.THREE.GLTFLoader) return go();
    const s = document.createElement('script'); s.src = 'js/vendor/three-bundle.js'; s.onload = go; s.onerror = e=>{ THREE_READY = null; rej(e); };
    document.head.appendChild(s);
  });
  return THREE_READY;
}
const SKIN3 = ['#f1c9a5','#e0ac7e','#c68a5e','#9b6640','#6e4a30'], HAIR3 = ['#1d140e','#3a2414','#5a3a1e','#0f0f0f','#a57a45','#2a1a10'];
const c3 = h => new THREE.Color(h || '#888');

class View3D {
  constructor(host, V, o={}){
    this.V = V; this.o = o; this.host = host; this.dead = false;
    const T = THREE;
    this.cv = document.createElement('canvas'); this.cv.className = 'm3dcv'; host.prepend(this.cv);
    this.R = new T.WebGLRenderer({canvas:this.cv, antialias: (devicePixelRatio||1) < 2, powerPreference:'high-performance'});
    this.R.setPixelRatio(Math.min(devicePixelRatio||1, 1.75));
    this.R.outputColorSpace = T.SRGBColorSpace; this.R.toneMapping = T.ACESFilmicToneMapping; this.R.toneMappingExposure = 1.05;
    this.S = new T.Scene();
    this.cam = new T.PerspectiveCamera(40, 1, .5, 900);
    this.camMode = o.camMode || 'tv';
    this.clock = new T.Clock();
    this.buildWorld();
    this.buildPlayers();
    this.buildBall();
    this.label = document.createElement('div'); this.label.className = 'm3dlbl'; host.appendChild(this.label);
    this.onR = ()=>this.resize(); addEventListener('resize', this.onR); this.resize();
    this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  /* ---------- cenário: gramado, linhas, gols, arquibancadas, luzes, clima ---------- */
  buildWorld(){
    const T = THREE, S = this.S, wx = (this.V.o.weather || {}).k || 'sol';
    const sky = {sol:'#7fb6e6', nublado:'#9aa5ad', chuva:'#5d6873', temporal:'#3e4650', neblina:'#c4c9cc', neve:'#cfd8e0'}[wx];
    S.background = c3(sky);
    S.fog = new T.Fog(c3(sky), wx==='neblina' ? 40 : 160, wx==='neblina' ? 150 : 520);
    const hemi = new T.HemisphereLight(0xe8f2ff, 0x2a3a20, wx==='sol' ? 1.25 : .95); S.add(hemi);
    const sun = new T.DirectionalLight(0xfff1d8, wx==='sol' ? 2.0 : wx==='temporal' ? .7 : 1.1); sun.position.set(-60, 120, -40); S.add(sun);
    const fill = new T.DirectionalLight(0xdfe8ff, wx==='sol' ? 1.0 : .7); fill.position.set(50, 70, 60); S.add(fill);
    // gramado com faixas e linhas (textura desenhada)
    const W = 2*(PL+6), H = 2*(PW+8), cv = document.createElement('canvas'); cv.width = 2048; cv.height = Math.round(2048*H/W);
    const g = cv.getContext('2d'), sx = cv.width/W, sz = cv.height/H, X = x => (x + W/2)*sx, Z = z => (z + H/2)*sz;
    const n = 18; for(let i=0;i<n;i++){ g.fillStyle = i%2 ? '#2f7d3f' : '#358a46'; g.fillRect(X(-PL) + i*(2*PL/n)*sx, 0, (2*PL/n)*sx + 1, cv.height); }
    g.fillStyle = '#2f7a3d'; g.fillRect(0,0,cv.width,Z(-PW)); g.fillRect(0,Z(PW),cv.width,cv.height); g.fillRect(0,0,X(-PL),cv.height); g.fillRect(X(PL),0,cv.width,cv.height);
    if(wx==='neve'){ g.fillStyle = 'rgba(245,248,252,.55)'; g.fillRect(0,0,cv.width,cv.height); }
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = .12*sx;
    const R = (x0,z0,x1,z1)=>g.strokeRect(X(x0), Z(z0), (x1-x0)*sx, (z1-z0)*sz);
    R(-PL,-PW,PL,PW); g.beginPath(); g.moveTo(X(0),Z(-PW)); g.lineTo(X(0),Z(PW)); g.stroke();
    g.beginPath(); g.ellipse(X(0),Z(0),9.15*sx,9.15*sz,0,0,Math.PI*2); g.stroke();
    [-1,1].forEach(s=>{ const x = s*PL; R(Math.min(x, x - s*16.5), -20.16, Math.max(x, x - s*16.5), 20.16); R(Math.min(x, x - s*5.5), -9.16, Math.max(x, x - s*5.5), 9.16);
      g.beginPath(); g.ellipse(X(x - s*11), Z(0), 9.15*sx, 9.15*sz, 0, s>0 ? Math.PI*.705 : -Math.PI*.295, s>0 ? Math.PI*1.295 : Math.PI*.295); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(X(x - s*11), Z(0), .2*sx, 0, Math.PI*2); g.fill(); });
    g.beginPath(); g.arc(X(0), Z(0), .2*sx, 0, Math.PI*2); g.fill();
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const ground = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshStandardMaterial({map:tex, roughness: wx==='chuva'||wx==='temporal' ? .55 : .95, metalness:0}));
    ground.rotation.x = -Math.PI/2; S.add(ground);
    // gols com rede
    const post = new T.MeshStandardMaterial({color:0xffffff, roughness:.4}), net = new T.MeshBasicMaterial({color:0xffffff, wireframe:true, transparent:true, opacity:.35});
    [-1,1].forEach(s=>{ const x = s*PL, grp = new T.Group();
      const cyl = (len, r=.07) => new T.Mesh(new T.CylinderGeometry(r, r, len, 10), post);
      const p1 = cyl(2.44); p1.position.set(x, 1.22, -3.66); const p2 = cyl(2.44); p2.position.set(x, 1.22, 3.66);
      const bar = cyl(7.32); bar.rotation.x = Math.PI/2; bar.position.set(x, 2.44, 0); grp.add(p1, p2, bar);
      const back = new T.Mesh(new T.PlaneGeometry(7.32, 2.44, 18, 6), net); back.position.set(x + s*1.8, 1.22, 0); back.rotation.y = Math.PI/2; grp.add(back);
      const top = new T.Mesh(new T.PlaneGeometry(1.8, 7.32, 4, 18), net); top.rotation.x = -Math.PI/2; top.rotation.z = Math.PI/2; top.position.set(x + s*.9, 2.44, 0); grp.add(top);
      [-3.66, 3.66].forEach(z=>{ const side = new T.Mesh(new T.PlaneGeometry(1.8, 2.44, 4, 6), net); side.position.set(x + s*.9, 1.22, z); grp.add(side); });
      S.add(grp); });
    this.buildStands();
    // chuva / neve em partículas ao redor da câmera
    if(['chuva','temporal','neve'].includes(wx)){
      const N = wx==='neve' ? 1600 : wx==='temporal' ? 4200 : 2600, pos = new Float32Array(N*3);
      for(let i=0;i<N;i++){ pos[i*3] = (Math.random()-.5)*120; pos[i*3+1] = Math.random()*45; pos[i*3+2] = (Math.random()-.5)*120; }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3));
      this.precip = new T.Points(geo, new T.PointsMaterial({color: wx==='neve' ? 0xffffff : 0xcfe0f5, size: wx==='neve' ? .28 : .12, transparent:true, opacity: wx==='neve' ? .95 : .7, depthWrite:false}));
      this.precip.userData = {k: wx}; S.add(this.precip);
    }
  }
  buildStands(){
    const T = THREE, S = this.S, C = this.V.o.crowd || {}, home = C.home || {c1:'#c33', c2:'#fff'}, away = C.away || {c1:'#33c', c2:'#fff'};
    const ST = C.stadium || {type:'classic'}, TY = ST.type, fill = C.fill ?? .7;
    // textura da torcida: cabeças e camisas, maioria com as cores do mandante
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = TY==='arena' ? home.c1 : '#6b706c'; g.fillRect(0,0,512,256); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0,0,512,256);
    for(let y=0;y<256;y+=8){ g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y+7, 512, 1);
      for(let x=0;x<512;x+=6){ if(Math.random() > fill) continue; const away1 = x > 420 && Math.random() < .8, cc = away1 ? (Math.random()<.6?away.c1:away.c2) : (Math.random()<.62?home.c1:Math.random()<.7?home.c2:'#2a2a2a');
        g.fillStyle = cc; g.fillRect(x+1, y+3, 4, 5); g.fillStyle = SKIN3[(x*7+y)%5]; g.fillRect(x+2, y, 2.5, 3); } }
    this.crowdTex = new T.CanvasTexture(cv); this.crowdTex.colorSpace = T.SRGBColorSpace; this.crowdTex.wrapS = this.crowdTex.wrapT = T.RepeatWrapping;
    const mat = new T.MeshStandardMaterial({map:this.crowdTex, roughness:1});
    const conc = new T.MeshStandardMaterial({color:0x8c918d, roughness:1});
    const gap = ST.track ? 12 : 7, rise = TY==='caldeirao' ? 1.05 : TY==='small' ? .55 : .8, rows = TY==='small' ? 5 : TY==='caldeirao' ? 22 : 16, step = 1.1;
    const side = (len, along, dist, rot) => {
      const grp = new T.Group();
      for(let r=0;r<rows;r++){ const tier = new T.Mesh(new T.BoxGeometry(len, rise, step), r%1===0 ? mat : conc);
        tier.material = mat; tier.position.set(0, r*rise + rise/2, r*step); grp.add(tier);
        tier.material.map.repeat.set(len/16, 1); }
      const back = new T.Mesh(new T.BoxGeometry(len, rows*rise + 3, .6), conc); back.position.set(0, (rows*rise + 3)/2, rows*step + .3); grp.add(back);
      if(ST.roof){ const roof = new T.Mesh(new T.BoxGeometry(len + 4, .5, rows*step*.8), new T.MeshStandardMaterial({color:0x3b4046, roughness:.8}));
        roof.position.set(0, rows*rise + 6, rows*step*.55); grp.add(roof); }
      grp.position.set(along.x, 0, along.z); grp.rotation.y = rot; grp.translateZ(dist); S.add(grp); grp.userData.side = {nx: Math.round(Math.sin(rot)), nz: Math.round(Math.cos(rot)), dist}; (this.stands = this.stands || []).push(grp); return grp; };
    const corners = TY==='arena' || TY==='caldeirao';
    side(2*PL + (corners ? 2*(PW+gap) : 0), {x:0, z:0}, PW + gap, 0);
    side(2*PL + (corners ? 2*(PW+gap) : 0), {x:0, z:0}, PW + gap, Math.PI);
    side(2*PW + (corners ? 0 : 0), {x:0, z:0}, PL + gap, Math.PI/2);
    side(2*PW, {x:0, z:0}, PL + gap, -Math.PI/2);
    if(ST.track){ const tr = new T.Mesh(new T.PlaneGeometry(2*(PL+gap), 2*(PW+gap)), new T.MeshStandardMaterial({color:0xa5503a, roughness:1}));
      tr.rotation.x = -Math.PI/2; tr.position.y = -.02; S.add(tr); }
    // placas de publicidade (LED na arena)
    const bcv = document.createElement('canvas'); bcv.width = 1024; bcv.height = 32; this.boardCv = bcv; this.boardTex = new T.CanvasTexture(bcv); this.boardTex.colorSpace = T.SRGBColorSpace;
    this.drawBoards(0);
    const bm = new T.MeshBasicMaterial({map:this.boardTex});
    [[0, -(PW+3), 0, 2*PL], [0, PW+3, Math.PI, 2*PL], [-(PL+3), 0, Math.PI/2, 2*PW], [PL+3, 0, -Math.PI/2, 2*PW]].forEach(([x,z,r,len])=>{
      const b = new T.Mesh(new T.PlaneGeometry(len, .9), bm); b.position.set(x, .45, z); b.rotation.y = r; S.add(b); });
    // torres de luz (estádio clássico) ou anel de luz (arena)
    if(!ST.roof){ [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{ const t = new T.Mesh(new T.CylinderGeometry(.4,.6,38,8), conc); t.position.set(a*(PL+gap+12), 19, b*(PW+gap+12)); S.add(t);
      const lamp = new T.Mesh(new T.BoxGeometry(6,3,.6), new T.MeshBasicMaterial({color:0xfffbe6})); lamp.position.set(a*(PL+gap+12), 38, b*(PW+gap+12)); lamp.lookAt(0,0,0); S.add(lamp); }); }
  }
  drawBoards(t){
    const g = this.boardCv.getContext('2d'), C = this.V.o.crowd || {}, h = C.home || {c1:'#c33', c2:'#fff'}, led = ((C.stadium||{}).type)==='arena';
    const cols = led ? [h.c1, '#0b0f14', h.c2, '#1b6cff', '#e6e6e6'] : ['#d9d4c5','#1d4f8a','#b33','#e3b23c','#245e3a'];
    const off = led ? Math.floor(t*.5) : 0;
    for(let i=0;i<16;i++){ g.fillStyle = cols[(i + off) % cols.length]; g.fillRect(i*64, 0, 64, 32);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.font = '700 16px sans-serif'; g.textAlign = 'center'; g.fillText(i%2 ? 'FUTEBOL CARREIRA' : (C.short || 'FC'), i*64+32, 22); }
    this.boardTex.needsUpdate = true;
  }
  /* ---------- jogadores: o mesmo boneco animado, com o uniforme pintado por região do corpo ---------- */
  kitGeometry(base, kit){
    const T = THREE, geo = base.clone(), pos = geo.attributes.position, n = pos.count, col = new Float32Array(n*3);
    const C = {shirt:c3(kit.c1), trim:c3(kit.c2), shorts:c3(kit.shorts || kit.c2), socks:c3(kit.socks || kit.c1), skin:c3(kit.skin), hair:c3(kit.hair), boot:c3('#111'), glove:c3(kit.glove || kit.skin)};
    // posições quantizadas: volta para metros usando a caixa real de cada parte do boneco
    geo.computeBoundingBox(); const bb = geo.boundingBox;
    const REAL = n === 3390 ? {y0:.0005, y1:1.829, x1:.972, z0:-.164, z1:.205} : {y0:.0996, y1:1.665, x1:.950, z0:-.121, z1:.116};
    const ky = (REAL.y1 - REAL.y0)/Math.max(1e-6, bb.max.y - bb.min.y), kx = REAL.x1/Math.max(1e-6, Math.max(Math.abs(bb.min.x), bb.max.x)), kz = (REAL.z1 - REAL.z0)/Math.max(1e-6, bb.max.z - bb.min.z);
    const v = new T.Vector3();
    for(let i=0;i<n;i++){ v.fromBufferAttribute(pos, i); v.set(v.x*kx, REAL.y0 + (v.y - bb.min.y)*ky, REAL.z0 + (v.z - bb.min.z)*kz); const y = v.y, ax = Math.abs(v.x);
      let c;
      if(y > 1.70 && v.z < .09) c = C.hair;
      else if(y > 1.47) c = C.skin;
      else if(y > .98){ c = ax < .40 ? (ax > .37 || y > 1.445 && ax < .07 ? C.trim : C.shirt) : ax > .74 ? C.glove : C.skin; }
      else if(y > .72) c = C.shorts;
      else if(y > .50) c = C.skin;
      else if(y > .11) c = y > .46 ? C.trim : C.socks;
      else c = C.boot;
      col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b; }
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    return geo;
  }
  makeMan(kit){
    const T = THREE, root = T.SkeletonUtils.clone(PLAYER_GLTF.scene), mat = new T.MeshStandardMaterial({vertexColors:true, roughness:.75, metalness:0});
    root.traverse(o=>{ if(o.isSkinnedMesh){ o.geometry = this.kitGeometry(o.geometry, kit); o.material = mat; o.frustumCulled = false; } });
    const mixer = new T.AnimationMixer(root), A = {};
    PLAYER_GLTF.animations.forEach(cl=>{ const a = mixer.clipAction(cl); A[cl.name] = a; });
    ['Idle_Loop','Walk_Loop','Jog_Fwd_Loop','Sprint_Loop'].forEach(k=>{ const a = A[k]; if(a){ a.play(); a.setEffectiveWeight(k==='Idle_Loop'?1:0); } });
    const bones = {}; root.traverse(o=>{ if(o.isBone) bones[o.name.replace(/[.\s]/g,'')] = o; });   // three.js tira o ponto dos nomes (DEF-thigh.R → DEF-thighR)
    const shadow = new T.Mesh(new T.CircleGeometry(.55, 16), new T.MeshBasicMaterial({color:0x000000, transparent:true, opacity:.28, depthWrite:false}));
    shadow.rotation.x = -Math.PI/2; shadow.position.y = .02;
    return {root, mixer, A, bones, shadow, one:null, yaw:0, kick:0, kickSide:1, lean:0, dive:0, fall:0, prevAnim:null};
  }
  buildPlayers(){
    const V = this.V; this.men = new Map();
    const all = [...V.players, V.ref].filter(Boolean);
    all.forEach((p, i)=>{
      const kit = p.isRef ? {c1:'#111111', c2:'#f5c518', shorts:'#111111', socks:'#111111'}
        : {c1:p.c1, c2:p.c2, shorts: p.isGK ? '#1b1b1b' : (isLight(p.c1) ? p.c2 : '#ffffff'), socks: p.c1, glove: p.isGK ? '#f2f2f2' : null};
      if(!p.isGK && !p.isRef && isLight(p.c1) && isLight(p.c2)) kit.shorts = '#1d2b5a';
      kit.skin = SKIN3[(Math.abs(hashId(String(p.name||i))) >> 2) % 5] || SKIN3[1]; kit.hair = HAIR3[Math.abs(hashId(String(p.name||i))) % HAIR3.length];
      const m = this.makeMan(kit); m.p = p; m.root.scale.setScalar(1);
      this.S.add(m.root, m.shadow); this.men.set(p, m);
    });
    // bandeirinhas
    this.lins = [0,1].map(()=>{ const m = this.makeMan({c1:'#f5c518', c2:'#111', shorts:'#111', socks:'#111', skin:SKIN3[1], hair:HAIR3[0]}); this.S.add(m.root, m.shadow); return m; });
  }
  buildBall(){
    const T = THREE, cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = (this.V.o.weather||{}).k==='neve' ? '#ff8a1e' : '#ffffff'; g.fillRect(0,0,256,128);
    g.fillStyle = '#111'; for(let i=0;i<10;i++){ const x = (i%5)*52 + (i>4?26:0) + 13, y = i>4 ? 88 : 36; g.beginPath(); for(let k=0;k<5;k++){ const a = k/5*Math.PI*2 - Math.PI/2; g.lineTo(x + Math.cos(a)*11, y + Math.sin(a)*11); } g.fill(); }
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
    this.ball = new T.Mesh(new T.SphereGeometry(.24, 20, 14), new T.MeshStandardMaterial({map:tex, roughness:.45}));
    this.ballSh = new T.Mesh(new T.CircleGeometry(.3, 14), new T.MeshBasicMaterial({color:0, transparent:true, opacity:.35, depthWrite:false})); this.ballSh.rotation.x = -Math.PI/2;
    this.S.add(this.ball, this.ballSh);
  }
  resize(){ const r = this.host.getBoundingClientRect(); this.w = r.width; this.h = r.height; this.R.setSize(r.width, r.height, false); this.cv.style.width = r.width+'px'; this.cv.style.height = r.height+'px'; this.cam.aspect = r.width/Math.max(1, r.height); this.cam.updateProjectionMatrix(); }
  /* ---------- quadro a quadro ---------- */
  loop(){
    if(this.dead) return;
    requestAnimationFrame(this.loop);
    const dt = Math.min(.05, this.clock.getDelta()), V = this.V, b = V.b, now = performance.now()/1000;
    const paused = V.paused || V.hold > 0;
    // jogadores
    this.men.forEach((m, p)=>{
      const vis = !(this.V.intro && p.hidden) && !(p.off && !p.med && Math.abs(p.z) > PW + 6);
      m.root.visible = m.shadow.visible = vis; if(!vis) return;
      m.root.position.set(p.x, 0, p.z); m.shadow.position.set(p.x, .02, p.z);
      const sp = paused ? 0 : Math.hypot(p.vx||0, p.vz||0);
      // para onde olha: direção da corrida; parado, olha para a bola
      let yaw = m.yaw;
      if(sp > .6) yaw = Math.atan2(p.vx, p.vz);
      else { const dx = b.x - p.x, dz = b.z - p.z; if(dx*dx + dz*dz > .5) yaw = Math.atan2(dx, dz); }
      let dy = yaw - m.yaw; while(dy > Math.PI) dy -= Math.PI*2; while(dy < -Math.PI) dy += Math.PI*2;
      m.yaw += dy*Math.min(1, dt*(sp > 4 ? 6 : 9)); m.root.rotation.y = m.yaw;
      // mistura das corridas pela velocidade, com o passo acompanhando o deslocamento (sem patinar)
      const A = m.A, wI = clamp(1 - sp/1.4, 0, 1), wW = clamp(1 - Math.abs(sp - 1.6)/1.6, 0, 1), wJ = clamp(1 - Math.abs(sp - 4)/2.4, 0, 1), wS = clamp((sp - 4.6)/2.2, 0, 1);
      const tot = wI + wW + wJ + wS || 1;
      const special = m.one && m.one.isRunning();
      const k = special ? .15 : m.kick > 0 ? .35 : m.slide > 0 ? .2 : 1;   // durante o chute a corrida quase para
      if(A.Idle_Loop) A.Idle_Loop.setEffectiveWeight(wI/tot*k);
      if(A.Walk_Loop){ A.Walk_Loop.setEffectiveWeight(wW/tot*k); A.Walk_Loop.timeScale = clamp(sp/1.5, .5, 1.6); }
      if(A.Jog_Fwd_Loop){ A.Jog_Fwd_Loop.setEffectiveWeight(wJ/tot*k); A.Jog_Fwd_Loop.timeScale = clamp(sp/3.9, .7, 1.4); }
      if(A.Sprint_Loop){ A.Sprint_Loop.setEffectiveWeight(wS/tot*k); A.Sprint_Loop.timeScale = clamp(sp/6.4, .8, 1.35); }
      // gatilhos vindos da simulação 2D
      if(p.anim !== m.prevAnim || (p.at||0) < m.prevAt){ this.trigger(m, p, p.anim); }
      m.prevAnim = p.anim; m.prevAt = p.at || 0;
      // comemoração do gol
      const C = V.celebrate;
      if(C && C.side===p.side && !p.isGK && !m.celeb){ m.celeb = true; this.playOnce(m, 'Dance_Loop', true); }
      if(!C && m.celeb){ m.celeb = false; if(m.one) m.one.fadeOut(.3); m.one = null; }
      m.mixer.update(paused ? 0 : dt);
      this.pose(m, p, dt, paused);
    });
    // bandeirinhas acompanham a linha do impedimento
    (V.lin || []).forEach((L, i)=>{ const m = this.lins[i]; if(!m) return; const ox = m.root.position.x, nx = L.x;
      m.root.position.set(nx, 0, L.z); m.shadow.position.set(nx, .02, L.z); const sp = Math.abs(nx - ox)/Math.max(dt, 1e-3);
      m.A.Idle_Loop.setEffectiveWeight(sp < .8 ? 1 : 0); m.A.Jog_Fwd_Loop.setEffectiveWeight(sp >= .8 ? 1 : 0); m.root.rotation.y = nx > ox ? Math.PI/2 : -Math.PI/2; m.mixer.update(dt); });
    // bola: posição, altura e giro
    const by = Math.max(.24, (b.y||0) + .24);
    const bx = b.mode==='held' && b.owner ? b.owner.x + Math.sin(this.men.get(b.owner)?.yaw||0)*.55 : b.x, bz = b.mode==='held' && b.owner ? b.owner.z + Math.cos(this.men.get(b.owner)?.yaw||0)*.55 : b.z;
    const dvx = bx - this.ball.position.x, dvz = bz - this.ball.position.z;
    this.ball.position.set(bx, by, bz); this.ballSh.position.set(bx, .02, bz); this.ballSh.scale.setScalar(clamp(1 - (by-.24)*.12, .3, 1));
    this.ball.rotation.x += dvz/.24; this.ball.rotation.z -= dvx/.24;
    // câmera de transmissão
    this.updateCam(dt);
    // chuva/neve seguem a câmera
    if(this.precip){ const P = this.precip.geometry.attributes.position, snow = this.precip.userData.k==='neve', vy = snow ? 2.2 : 26, vx = snow ? .6 : 4;
      for(let i=0;i<P.count;i++){ let y = P.getY(i) - vy*dt, x = P.getX(i) + vx*dt*(snow ? Math.sin(now + i) : 1); if(y < 0){ y += 45; } P.setX(i, x > 60 ? x - 120 : x); P.setY(i, y); }
      P.needsUpdate = true; this.precip.position.set(this.cam.position.x, 0, this.cam.position.z); }
    if(this.boardT == null || now - this.boardT > .5){ this.boardT = now; if(((V.o.crowd||{}).stadium||{}).type==='arena') this.drawBoards(now); }
    // a torcida pula quando o mandante faz gol
    if(this.crowdTex){ const party = V.celebrate && V.celebrate.side===((V.o.crowd||{}).homeSide ?? 0); this.crowdTex.offset.y = party ? Math.abs(Math.sin(now*9))*.02 : Math.sin(now*1.3)*.003; }
    this.R.render(this.S, this.cam);
    this.drawLabel();
  }
  /* animações de uma vez (pulo, queda, comemoração) e poses por cima (chute, carrinho, mergulho) */
  playOnce(m, name, loop){
    const a = m.A[name]; if(!a) return;
    if(m.one && m.one !== a) m.one.fadeOut(.15);
    a.reset(); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1); a.clampWhenFinished = true; a.setEffectiveWeight(1); a.fadeIn(.12).play(); m.one = a;
    if(!loop){ const dur = a.getClip().duration; clearTimeout(m.oneT); m.oneT = setTimeout(()=>{ if(m.one === a){ a.fadeOut(.25); m.one = null; } }, dur*1000*.95); }
  }
  trigger(m, p, an){
    const b = this.V.b;
    if(an==='kick' || an==='shoot' || an==='touch'){ m.kick = an==='touch' ? .32 : .44; m.kickT = 0; m.kickPow = an==='touch' ? .55 : an==='shoot' ? 1.15 : .95;
      // pé do chute: o lado em que a bola está
      const rx = Math.cos(m.yaw), rz = -Math.sin(m.yaw), side = (b.x - p.x)*rx + (b.z - p.z)*rz; m.kickSide = side >= 0 ? -1 : 1; }
    else if(an==='header'){ this.playOnce(m, 'Jump_Start'); }
    else if(an==='tackle'){ m.slide = .7; }
    else if(an==='beaten'){ if((p.stun||0) >= 1.2) this.playOnce(m, 'Death01'); else this.playOnce(m, 'Hit_Chest'); }
    else if(an==='dive'){ m.dive = 1.1; m.diveDir = Math.sign((p.tz ?? p.z) - p.z) || 1; }
    else if(an==='catch'){ this.playOnce(m, 'Interact'); }
  }
  pose(m, p, dt, paused){
    if(paused) return;
    const B = m.bones;
    // chute: coxa vai para trás e vem com força, canela acompanha; braço oposto abre para equilibrar
    if(m.kick > 0){ m.kickT += dt; const T = m.kickT/m.kick, P = m.kickPow;
      const u = (T - .35)/.65, back = T < .35 ? Math.sin(T/.35*Math.PI/2) : Math.cos(u*Math.PI/2) - Math.sin(u*Math.PI)*1.6;   // recua, chuta e acompanha o movimento
      const s = m.kickSide > 0 ? 'R' : 'L', th = B['DEF-thigh' + s], sh = B['DEF-shin' + s];
      const fwd = -back*.85*P;                                    // + = perna à frente
      this.swing(m, th, -fwd);                                     // gira em torno do eixo lateral do corpo (no mundo)
      this.swing(m, sh, T < .5 ? 1.2*P*Math.sin(T/.5*Math.PI) : .15*(1-T));   // joelho dobra no recuo e estica no contato
      if(T >= 1) m.kick = 0; }
    // carrinho: corpo inclina para trás e a perna estica rente ao chão
    if(m.slide > 0){ m.slide -= dt; const k = Math.sin(Math.min(1, (0.7 - m.slide)/0.7)*Math.PI);
      m.root.rotation.x = -k*.9; m.root.position.y = -k*.05; this.swing(m, B['DEF-thighR'], -k*1.0); this.swing(m, B['DEF-shinL'], k*1.1); }
    else m.root.rotation.x = 0;
    // mergulho do goleiro: deita de lado no ar na direção da bola, braços esticados
    if(m.dive > 0){ m.dive -= dt; const t = 1 - m.dive/1.1, k = t < .55 ? Math.sin(t/.55*Math.PI/2) : 1;
      m.root.rotation.z = -m.diveDir*k*1.35; m.root.position.y = Math.sin(Math.min(1, t/.6)*Math.PI)*.9;
      }
    else if(!m.dive || m.dive <= 0){ m.root.rotation.z = 0; if(!m.slide || m.slide <= 0) m.root.position.y = 0; }
    // goleiro pronto (agachado) quando a bola está perto da área dele
    if(p.isGK && !m.one && m.dive <= 0){ const near = Math.abs(this.V.b.x - p.x) < 30; if(near && Math.hypot(p.vx||0,p.vz||0) < 1 && m.A.Crouch_Idle_Loop && !m.crouch){ m.crouch = true; this.playOnce(m, 'Crouch_Idle_Loop', true); } if((!near || Math.hypot(p.vx||0,p.vz||0) >= 1) && m.crouch){ m.crouch = false; if(m.one){ m.one.fadeOut(.2); m.one = null; } } }
  }
  /* gira um osso em torno do eixo lateral do jogador (direita do corpo), em coordenadas do mundo:
     ângulo negativo leva o pé para a frente, positivo para trás */
  swing(m, bone, ang){
    if(!bone || !ang) return;
    const T = THREE, q = this._q || (this._q = new T.Quaternion()), ax = this._ax || (this._ax = new T.Vector3());
    m.root.updateMatrixWorld(true);
    ax.set(Math.cos(m.yaw), 0, -Math.sin(m.yaw));
    bone.parent.getWorldQuaternion(q); ax.applyQuaternion(q.invert()).normalize();
    bone.quaternion.premultiply(q.setFromAxisAngle(ax, ang));
  }
  updateCam(dt){
    const V = this.V, b = V.b, cam = this.cam;
    const tgt = this.ct || (this.ct = new THREE.Vector3(b.x, 0, b.z));
    tgt.x += (clamp(b.x, -PL+6, PL-6) - tgt.x)*Math.min(1, dt*2.2); tgt.z += (clamp(b.z*.75, -PW+8, PW-8) - tgt.z)*Math.min(1, dt*1.8);
    let px, py, pz, lx = tgt.x, ly = 0, lz = tgt.z;
    if(this.camMode==='end'){
      const dir = V.flip || 1;   // mesma orientação do campo 2D em pé: o seu time ataca para cima
      cam.fov = 52; px = tgt.x - dir*24; py = 15; pz = tgt.z*.85; lx = tgt.x + dir*12;
    } else if(this.camMode==='alta'){
      cam.fov = 45; px = tgt.x*.9; py = 62; pz = tgt.z - 42; lz = tgt.z*.8;
    } else {
      const portrait = this.w < this.h;
      cam.fov = portrait ? 44 : 34; px = tgt.x*.92; py = portrait ? 22 : 24; pz = -(PW + (portrait ? 20 : 40)); lz = tgt.z*.6;
    }
    const C = V.celebrate; if(C && C.p){ px = C.p.x - 10; py = 6; pz = C.p.z - 10; lx = C.p.x; ly = 1.2; lz = C.p.z; cam.fov = 40; }
    cam.updateProjectionMatrix();
    if(!this.cp) this.cp = new THREE.Vector3(px, py, pz);
    this.cp.x += (px - this.cp.x)*Math.min(1, dt*2.5); this.cp.y += (py - this.cp.y)*Math.min(1, dt*2.5); this.cp.z += (pz - this.cp.z)*Math.min(1, dt*2.5);
    cam.position.copy(this.cp); cam.lookAt(lx, ly, lz);
    // a arquibancada entre a câmera e o campo some (como numa transmissão)
    (this.stands||[]).forEach(g=>{ const s = g.userData.side, c = this.cp.x*s.nx + this.cp.z*s.nz; g.visible = c < s.dist + 2; });
  }
  /* nome em cima de quem está com a bola */
  drawLabel(){
    const b = this.V.b, o = b.mode==='held' && b.owner && !b.owner.isRef ? b.owner : null;
    if(!o){ this.label.style.opacity = 0; return; }
    const v = new THREE.Vector3(o.x, 2.3, o.z).project(this.cam);
    this.label.style.opacity = v.z < 1 ? 1 : 0;
    this.label.style.transform = `translate(${(v.x*.5+.5)*this.w}px, ${(-v.y*.5+.5)*this.h}px) translate(-50%,-100%)`;
    if(this.label._n !== o.name){ this.label._n = o.name; this.label.innerHTML = `<i style="background:${o.c1}"></i>${esc(String(o.name||'').split(' ').slice(-1)[0])}`; }
  }
  setCam(mode){ this.camMode = mode; this.cp = null; }
  destroy(){ this.dead = true; removeEventListener('resize', this.onR); try { this.R.dispose(); } catch(e){} this.cv.remove(); this.label.remove(); }
}
/* com o 3D ligado, o campo 2D não é desenhado (a simulação continua a mesma) */
{ const _d = View2D.prototype.draw; View2D.prototype.draw = function(dt){ if(this.v3) return; _d.call(this, dt); }; }
{ const _x = View2D.prototype.destroy; View2D.prototype.destroy = function(){ if(this.v3obj){ this.v3obj.destroy(); this.v3obj = null; } this.v3 = false; return _x.apply(this, arguments); }; }
/* botões da partida: liga/desliga o 3D e troca a câmera */
const CAM3 = [['tv','TV'],['end','Atrás do gol'],['alta','Aérea']];
function start3D(d, M, V){
  const host = document.getElementById('m3d'); if(!host || !V) return;
  let bar = host.querySelector('.v3bar');
  if(!bar){ bar = document.createElement('div'); bar.className = 'v3bar'; host.appendChild(bar); }
  const cfg = d.cfg = d.cfg || {};
  const draw = ()=>{ const on = !!V.v3obj;
    bar.innerHTML = `<button class="v3b ${on?'on':''}" id="v3t">${on ? '2D' : '3D'}</button>${on ? `<button class="v3b" id="v3c">${icon('rotate-ccw')} ${CAM3.find(c=>c[0]===(cfg.cam3||'tv'))[1]}</button>` : ''}`;
    bar.querySelector('#v3t').onclick = ()=>{ cfg.v3 = !V.v3obj; save(); cfg.v3 ? on3() : off3(); };
    const c = bar.querySelector('#v3c'); if(c) c.onclick = ()=>{ const i = CAM3.findIndex(x=>x[0]===(cfg.cam3||'tv')); cfg.cam3 = CAM3[(i+1) % CAM3.length][0]; save(); V.v3obj && V.v3obj.setCam(cfg.cam3); draw(); };
  };
  const on3 = ()=>{ bar.classList.add('loading'); bar.querySelector('#v3t').textContent = 'Carregando…';
    load3D().then(()=>{ if(V.dead || V.v3obj) return; try { V.v3obj = new View3D(host, V, {camMode: cfg.cam3 || (fieldVert() ? 'end' : 'tv')}); if(!cfg.cam3) cfg.cam3 = V.v3obj.camMode; V.v3 = true; V.cv.style.opacity = '0'; }
      catch(e){ console.error(e); toast('Não foi possível abrir o 3D neste aparelho'); cfg.v3 = false; }
      bar.classList.remove('loading'); draw(); })
    .catch(e=>{ console.error(e); toast('Não foi possível carregar o 3D (verifique a conexão)'); cfg.v3 = false; bar.classList.remove('loading'); draw(); }); };
  const off3 = ()=>{ if(V.v3obj){ V.v3obj.destroy(); V.v3obj = null; } V.v3 = false; V.cv.style.opacity = ''; draw(); };
  draw();
  if(cfg.v3) on3();
}
