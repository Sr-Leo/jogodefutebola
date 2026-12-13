/* =========================================================
   v0.37 — troféus em 3D (sala de troféus) e a volta olímpica:
   o capitão levanta a taça no lugar do antigo "CAMPEÃO!"
   Os troféus são desenhos próprios (sólidos de revolução com
   brilho de metal), um modelo por tipo de competição.
   ========================================================= */
const TRO_MODELS = {
  // perfil: [y, raio] de cima (0) para baixo (1); m: material de cada faixa
  copa: {prof:[[.02,.5],[.06,.58],[.14,.57],[.26,.52],[.38,.4],[.47,.22],[.53,.1],[.62,.09],[.66,.18],[.7,.1],[.78,.13],[.82,.36],[.84,.42],[.97,.42],[1,.4]],
         metal:'gold', handles:{y0:.1, y1:.4, out:.38, w:.07}, ribbon:true, plinth:.82},
  liga: {prof:[[0,.0],[.02,.07],[.05,.05],[.08,.16],[.11,.3],[.15,.36],[.3,.35],[.45,.3],[.53,.16],[.6,.08],[.67,.12],[.72,.3],[.76,.36],[.98,.36],[1,.34]],
         metal:'gold', band:[.26,.34], star:true, plinth:.74},
  cont: {prof:[[0,.04],[.04,.2],[.12,.38],[.22,.47],[.32,.46],[.42,.36],[.5,.16],[.56,.09],[.68,.08],[.73,.2],[.78,.3],[.8,.4],[.97,.4],[1,.38]],
         metal:'gold', handles:{y0:.08, y1:.36, out:.22, w:.04}, band:[.4,.44], plinth:.78},
  super:{prof:[[.1,.42],[.14,.46],[.28,.4],[.4,.22],[.46,.1],[.6,.09],[.66,.2],[.7,.32],[.95,.32],[1,.3]],
         metal:'silver', star:true, starY:.04, plinth:.68},
  est:  {prof:[[.18,.62],[.22,.64],[.3,.58],[.4,.36],[.47,.12],[.6,.1],[.66,.24],[.72,.38],[.95,.38],[1,.36]],
         metal:'silver', handles:{y0:.2, y1:.36, out:.2, w:.05}, ribbon:true, plinth:.7},
  nt:   {prof:[[0,0],[.04,.2],[.1,.3],[.17,.33],[.24,.3],[.3,.2],[.36,.14],[.48,.12],[.58,.16],[.66,.24],[.72,.3],[.8,.34],[.97,.34],[1,.32]],
         metal:'gold', band:[.78,.84], bandCol:[40,120,70], plinth:.97},
  award:{prof:[[.04,.26],[.1,.32],[.2,.33],[.3,.28],[.38,.16],[.46,.1],[.6,.09],[.66,.18],[.72,.28],[.96,.28],[1,.26]],
         metal:'gold', star:true, starY:0, plinth:.7}
};
const TRO_METAL = {gold:[226,182,64], silver:[205,212,220]};
function troProfile(M, H){
  const P = M.prof, R = new Float32Array(H), D = new Float32Array(H);
  for(let i=0;i<H;i++){ const t = i/(H-1);
    let k = 0; while(k < P.length-2 && P[k+1][0] < t) k++;
    const [y0,r0] = P[k], [y1,r1] = P[k+1];
    const u = t < y0 ? -1 : clamp((t-y0)/Math.max(1e-6, y1-y0), 0, 1), s = u*u*(3-2*u);
    R[i] = u < 0 ? 0 : (t > P[P.length-1][0] ? 0 : r0 + (r1-r0)*s); }
  for(let i=0;i<H;i++) D[i] = (R[Math.min(H-1,i+1)] - R[Math.max(0,i-1)]) * (H-1) / 2;
  return {R, D};
}
const TRO_CACHE = new WeakMap();
function hexRGB(h){ h = String(h||'#888').replace('#',''); if(h.length===3) h = h.split('').map(c=>c+c).join(''); const n = parseInt(h,16)||0; return [(n>>16)&255,(n>>8)&255,n&255]; }
/* desenha um quadro do troféu girando (ângulo th) num canvas */
function troRender(cv, kind, th, c1, c2){
  const M = TRO_MODELS[kind] || TRO_MODELS.copa, W = cv.width, H = cv.height, g = cv.getContext('2d');
  let C = TRO_CACHE.get(cv);
  const top = Math.round(H*.07), bot = Math.round(H*.96), hh = bot-top, sc = W*.4, cx = W/2;
  if(!C || C.k !== kind || C.W !== W || C.H !== H){ C = {k:kind, W, H, img: g.createImageData(W, H), pr: troProfile(M, hh)}; TRO_CACHE.set(cv, C); }
  const img = C.img, px = img.data, {R, D} = C.pr, base = TRO_METAL[M.metal] || TRO_METAL.gold;
  const A = hexRGB(c1 || '#c33'), B = hexRGB(c2 || '#fff'), bc = M.bandCol;
  px.fill(0);
  const Lx = -.42, Ly = -.55, Lz = .72;
  for(let j=0;j<hh;j++){
    const r = R[j]*sc; if(r < .5) continue;
    const t = j/(hh-1), y = top + j, rp = D[j]*sc/hh*1.0;
    const plinth = M.plinth != null && t >= M.plinth, band = M.band && t >= M.band[0] && t <= M.band[1];
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(W-1, Math.ceil(cx + r));
    for(let x=x0; x<=x1; x++){
      const sx = (x + .5 - cx)/r; if(sx < -1 || sx > 1) continue;
      const cz = Math.sqrt(1 - sx*sx); let nx = sx, ny = -rp, nz = cz; const nl = Math.hypot(nx,ny,nz); nx/=nl; ny/=nl; nz/=nl;
      const dif = Math.max(0, nx*Lx + ny*Ly + nz*Lz);
      // reflexo do ambiente: gira com o troféu (é isso que dá a sensação de rotação)
      const rx = 2*nz*nx, ry = 2*nz*ny, rz = 2*nz*nz - 1, psi = Math.atan2(rx, rz) + th;
      let env = .5 + .26*Math.cos(2*psi) + .16*Math.cos(5*psi + 1.3) - .3*ry;
      const hx = Lx, hy = Ly, hz = Lz + 1, hl = Math.hypot(hx,hy,hz), spec = Math.pow(Math.max(0, (nx*hx + ny*hy + nz*hz)/hl), 40);
      let col = base, metal = true;
      if(plinth){ col = [28, 22, 16]; metal = false; }
      if(band){ const phi = Math.asin(sx) + th, k = ((phi/(Math.PI*2))*10 % 1 + 1) % 1; col = bc || (k < .5 ? A : B); metal = !!bc; }
      const k2 = metal ? (.18 + .42*dif + .62*env) : (.25 + .6*dif + .15*env);
      const sp = metal ? spec*235 : spec*90, o = (y*W + x)*4;
      px[o] = Math.min(255, col[0]*k2 + sp); px[o+1] = Math.min(255, col[1]*k2 + sp); px[o+2] = Math.min(255, col[2]*k2 + sp*.9);
      px[o+3] = Math.min(255, 255*Math.min(1, (1 - Math.abs(sx))*r*1.2 + .2));
    }
  }
  g.clearRect(0,0,W,H);
  // sombra no chão
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(cx, bot + 1, sc*.55, H*.022, 0, 0, Math.PI*2); g.fill();
  const handles = (front)=>{ const Hd = M.handles; if(!Hd) return;
    [0, Math.PI].forEach(a0=>{ const a = a0 + th + Math.PI/2, s = Math.sin(a), c = Math.cos(a); if((c >= 0) !== front) return;
      const ya = top + Hd.y0*hh, yb = top + Hd.y1*hh, rr = R[Math.round(Hd.y0*hh)]*sc*.95, out = Hd.out*sc;
      const ex = cx + s*(rr + out*.5), rxw = Math.max(1.5, Math.abs(s)*out*.62);
      const gr = g.createLinearGradient(ex - rxw, 0, ex + rxw, 0), m = TRO_METAL[M.metal] || TRO_METAL.gold;
      gr.addColorStop(0, `rgb(${m.map(v=>v*.45|0)})`); gr.addColorStop(.45, `rgb(${m.map(v=>Math.min(255, v*1.25)|0)})`); gr.addColorStop(1, `rgb(${m.map(v=>v*.55|0)})`);
      g.strokeStyle = gr; g.lineWidth = Math.max(2, Hd.w*sc*(.55 + .45*Math.abs(c))); g.beginPath();
      g.ellipse(ex, (ya+yb)/2, rxw, (yb-ya)/2, 0, 0, Math.PI*2); g.stroke();
      if(M.ribbon && front){ const rw = Math.max(2, sc*.08);   // fitas com as cores do clube
        [[A, -2], [B, 3]].forEach(([cc, dx], i)=>{ g.fillStyle = `rgb(${cc})`; g.beginPath(); const bx = ex + dx*Math.abs(s);
          g.moveTo(bx, yb - 2); g.quadraticCurveTo(bx + (i?6:-6) + Math.sin(th*3+i)*4, yb + hh*.2, bx + (i?3:-3), yb + hh*.38); g.lineTo(bx + (i?3:-3) + rw, yb + hh*.36);
          g.quadraticCurveTo(bx + rw + (i?6:-6), yb + hh*.2, bx + rw, yb - 2); g.fill(); }); }
    }); };
  handles(false);
  const tmp = C.tmp || (C.tmp = document.createElement('canvas')); tmp.width = W; tmp.height = H; tmp.getContext('2d').putImageData(img, 0, 0);
  g.drawImage(tmp, 0, 0);
  handles(true);
  if(M.star){ const sy = top + (M.starY ?? -.02)*hh, rs = sc*.2, k = Math.cos(th);   // estrela no topo: plana, gira com o troféu
    g.save(); g.translate(cx, sy); g.scale(Math.max(.08, Math.abs(k)), 1);
    const gr = g.createLinearGradient(-rs, -rs, rs, rs); gr.addColorStop(0, '#fff3c0'); gr.addColorStop(.5, k > 0 ? '#e2b640' : '#a77f1f'); gr.addColorStop(1, '#7a5c17');
    g.fillStyle = gr; g.beginPath(); for(let i=0;i<10;i++){ const a = -Math.PI/2 + i*Math.PI/5, rr = i%2 ? rs*.42 : rs; g.lineTo(Math.cos(a)*rr, Math.sin(a)*rr); } g.closePath(); g.fill(); g.restore(); }
}
/* todos os troféus 3D na tela giram juntos num único laço */
let TRO_LOOP = 0;
function troLoop(){
  const L = document.querySelectorAll('canvas.tro3d');
  if(!L.length){ TRO_LOOP = 0; return; }
  const t = performance.now()/1000;
  L.forEach((cv, i)=>{ const r = cv.getBoundingClientRect(); if(r.bottom < 0 || r.top > innerHeight) return;
    troRender(cv, cv.dataset.k, t*.9 + i*.8, cv.dataset.c1, cv.dataset.c2); });
  TRO_LOOP = requestAnimationFrame(troLoop);
}
function troKick(){ if(!TRO_LOOP) TRO_LOOP = requestAnimationFrame(troLoop); }
new MutationObserver(()=>{ if(document.querySelector('canvas.tro3d')) troKick(); }).observe(document.documentElement, {childList:true, subtree:true});
function tro3D(kind, size, c1, c2){
  const dp = Math.min(2, devicePixelRatio||1), W = Math.round(size*dp), H = Math.round(size*1.3*dp);
  return `<canvas class="tro3d" data-k="${kind}" data-c1="${c1||''}" data-c2="${c2||''}" width="${W}" height="${H}" style="width:${size}px;height:${Math.round(size*1.3)}px"></canvas>`;
}
/* a estante usa os troféus 3D; ícones pequenos continuam em desenho plano */
{ const _ts = trophySVG; trophySVG = function(comp, size=54){ if(comp==='award' || size < 50) return _ts(comp, size);
    const me = draft && draft.w ? myTeam(draft) : null; return tro3D(comp, size*1.25, me && me.c1, me && me.c2); }; }

/* ---------- levantamento da taça ---------- */
function championParty(d, M, then){
  const me = myTeam(d), box = document.createElement('div'); box.className = 'lift';
  const kind = /Libertadores|Sul-Americana|Champions|Continental|Intercontinental/i.test(M.trophy||'') ? 'cont' : /Supercopa|Recopa/i.test(M.trophy||'') ? 'super'
    : /Copa das Na|Mundial de Sele/i.test(M.trophy||'') ? 'nt' : /Paulista|Carioca|Mineiro|Gaúcho|Estadual|Campeonato [A-Z]/i.test(M.trophy||'') ? 'est'
    : /Brasileirão|Liga|Série|Serie|Premier|Bundesliga|Ligue|Eredivisie|Primeira/i.test(M.trophy||'') ? 'liga' : 'copa';
  box.innerHTML = `<canvas id="liftcv"></canvas><div class="lift-cap"><small>${esc(me.name)} • ${d.w.season}</small><b>${esc(M.trophy||'')}</b></div><span class="ann-tap">Toque para continuar</span>`;
  $('#app').appendChild(box);
  const cv = box.querySelector('#liftcv'), dp = Math.min(2, devicePixelRatio||1);
  const fit = ()=>{ cv.width = Math.round(box.clientWidth*dp); cv.height = Math.round(box.clientHeight*dp); }; fit();
  const g = cv.getContext('2d'), tro = document.createElement('canvas'); tro.width = 160; tro.height = 208;
  let custom = null; if(typeof ART!=='undefined' && ART.tro[M.trophy]){ custom = new Image(); custom.src = ART.tro[M.trophy]; }
  const squad = (d.w.squad||[]).slice().sort((a,b)=>b.ovr-a.ovr).slice(0, 9), cap = squad[0];
  const SK = ['#f1c9a5','#e0ac7e','#c68a5e','#9b6640','#6e4a30'];
  const ppl = squad.map((p,i)=>{ const L = p ? lookFor(p) : {}; const side = i===0 ? 0 : (i%2 ? -1 : 1)*Math.ceil(i/2);
    return {side, skin: L.skin || SK[i%5], hair: L.hairColor || '#2a1a10', num: L.number || i+2, ph: Math.random()*6, cap: i===0}; });
  const conf = [], fw = []; let t0 = performance.now(), raf = 0, done = false, burst = false;
  const cols = [me.c1, me.c2, '#ffd54a', '#ffffff'];
  const figure = (x, y, s, P, t, lift)=>{                     // jogador de frente: pernas, calção, camisa listrada, braços e cabeça
    const jump = P.cap ? 0 : Math.max(0, Math.sin(t*5.2 + P.ph))*s*.22*(t > 2.4 ? 1 : 0);
    y -= jump;
    g.fillStyle = '#0d0d0d'; g.fillRect(x - s*.16, y - s*.05, s*.12, s*.05); g.fillRect(x + s*.04, y - s*.05, s*.12, s*.05);
    g.fillStyle = P.skin; g.fillRect(x - s*.15, y - s*.36, s*.1, s*.3); g.fillRect(x + s*.05, y - s*.36, s*.1, s*.3);
    g.fillStyle = me.c2; g.fillRect(x - s*.2, y - s*.52, s*.4, s*.18);
    g.fillStyle = me.c1; g.beginPath(); g.roundRect ? g.roundRect(x - s*.24, y - s*.95, s*.48, s*.46, s*.06) : g.rect(x - s*.24, y - s*.95, s*.48, s*.46); g.fill();
    g.fillStyle = me.c2; g.globalAlpha = .9; g.fillRect(x - s*.05, y - s*.95, s*.1, s*.46); g.globalAlpha = 1;
    // braços: para cima comemorando; o capitão sobe a taça aos poucos
    const up = P.cap ? lift : Math.min(1, Math.max(0, (t - 1.6)/.6));
    [-1, 1].forEach(sd=>{ const sxp = x + sd*s*.22, syp = y - s*.9, L = s*.5;
      const wig = P.cap ? 0 : Math.sin(t*6 + P.ph + sd)*s*.05*up;
      const hx = P.cap ? x + sd*s*.13 : sxp + sd*(s*.2*up + s*.06*(1-up)) + wig, hy = P.cap ? syp - (L*.15 + L*1.05*up) : syp + L*.75*(1-up) - L*.95*up;
      const mx = (sxp + hx)/2 + sd*s*.1*(P.cap ? 1-up*.6 : .4), my = (syp + hy)/2;
      g.strokeStyle = P.skin; g.lineWidth = s*.09; g.lineCap = 'round'; g.beginPath(); g.moveTo(sxp, syp); g.quadraticCurveTo(mx, my, hx, hy); g.stroke(); });
    g.fillStyle = P.skin; g.beginPath(); g.arc(x, y - s*1.07, s*.13, 0, Math.PI*2); g.fill();
    g.fillStyle = P.hair; g.beginPath(); g.arc(x, y - s*1.11, s*.13, Math.PI, 0); g.fill();
    if(P.cap){ g.fillStyle = '#ffd54a'; g.fillRect(x - s*.26, y - s*.84, s*.06, s*.1); }
  };
  const frame = ()=>{
    const W = cv.width/dp, H = cv.height/dp, t = (performance.now() - t0)/1000;
    g.setTransform(dp,0,0,dp,0,0);
    // fundo: estádio à noite, holofotes e torcida
    const bg = g.createLinearGradient(0,0,0,H); bg.addColorStop(0,'#05080a'); bg.addColorStop(.55,'#0c1a12'); bg.addColorStop(1,'#123b22'); g.fillStyle = bg; g.fillRect(0,0,W,H);
    for(let i=0;i<4;i++){ const a = Math.sin(t*.6 + i*1.7)*.35, x = W*(i+.5)/4; g.save(); g.translate(x, -10); g.rotate(a);
      const lg = g.createLinearGradient(0,0,0,H*.8); lg.addColorStop(0,'rgba(255,250,220,.28)'); lg.addColorStop(1,'rgba(255,250,220,0)'); g.fillStyle = lg;
      g.beginPath(); g.moveTo(-6,0); g.lineTo(6,0); g.lineTo(W*.16, H*.8); g.lineTo(-W*.16, H*.8); g.fill(); g.restore(); }
    for(let i=0;i<140;i++){ const x = (i*37.7) % W, y = H*.18 + ((i*53) % (H*.22)), f = Math.sin(t*9 + i) > .96; g.fillStyle = f ? '#fff' : i%3 ? me.c1 : me.c2; g.globalAlpha = f ? .9 : .35; g.fillRect(x, y + Math.sin(t*4+i)*1.5, 3, 3); }
    g.globalAlpha = 1;
    // palco
    const fy = H*.8, s = Math.min(W/5.8, H/4.4);
    g.fillStyle = '#1b1b1b'; g.fillRect(0, fy, W, H - fy); g.fillStyle = '#2b2b2b'; g.fillRect(0, fy, W, 4);
    g.fillStyle = me.c1; g.fillRect(0, fy + 10, W, 8); g.fillStyle = me.c2; g.fillRect(0, fy + 18, W, 3);
    const lift = Math.min(1, Math.max(0, (t - 1.2)/1.3)), ease = lift*lift*(3-2*lift);
    // de trás para frente: companheiros, depois o capitão com a taça
    ppl.filter(P=>!P.cap).sort((a,b)=>Math.abs(b.side)-Math.abs(a.side)).forEach(P=>figure(W/2 + P.side*s*.6, fy - Math.abs(P.side)*3 - (Math.abs(P.side)%2 ? 0 : 8), s*(1 - Math.abs(P.side)*.05), P, t, 0));
    const C = ppl.find(P=>P.cap);
    if(C){ figure(W/2, fy + 6, s*1.08, C, t, ease);
      if(custom && custom.complete && custom.naturalWidth){ const tg = tro.getContext('2d'); tg.clearRect(0,0,tro.width,tro.height); const k = Math.min(tro.width/custom.naturalWidth, tro.height/custom.naturalHeight); tg.drawImage(custom, (tro.width - custom.naturalWidth*k)/2, tro.height - custom.naturalHeight*k, custom.naturalWidth*k, custom.naturalHeight*k); }
      else troRender(tro, kind, t*1.4, me.c1, me.c2);
      const S2 = s*1.08, th = s*1.55, tw = th*tro.width/tro.height, handY = fy + 6 - S2*.9 - (S2*.5*.15 + S2*.5*1.05*ease), ty = handY - th*.72;
      g.drawImage(tro, W/2 - tw/2, ty, tw, th);
      if(ease > .98 && !burst){ burst = true;
        for(let i=0;i<180;i++) conf.push({x: W/2 + (Math.random()-.5)*W*.3, y: ty + th*.3, vx: (Math.random()-.5)*420, vy: -Math.random()*520 - 120, c: cols[i%4], r: Math.random()*6, w: 3 + Math.random()*4});
        for(let i=0;i<5;i++) fw.push({x: W*(.1 + Math.random()*.8), y: H*(.08 + Math.random()*.25), t: i*.35, c: cols[i%3]}); }
      if(ease > .2){ g.fillStyle = `rgba(255,240,190,${.18*ease + .06*Math.sin(t*8)})`; g.beginPath(); g.arc(W/2, ty + th*.4, th*.9, 0, Math.PI*2); g.fill(); }
    }
    // confete e fogos
    const dt = 1/60;
    conf.forEach(c=>{ c.vy += 520*dt; c.vx *= .985; c.x += c.vx*dt; c.y += Math.min(c.vy, 160)*dt; c.r += .2; if(c.y > H){ c.y = -10; c.vy = 60; }
      g.save(); g.translate(c.x, c.y); g.rotate(c.r); g.fillStyle = c.c; g.fillRect(-c.w/2, -2, c.w*Math.abs(Math.cos(c.r*1.3)), 4); g.restore(); });
    fw.forEach(f=>{ const k = ((t - 2.6 - f.t) % 2.2); if(k < 0 || k > 1.2) return; const n = 22, R = k*90;
      g.globalAlpha = Math.max(0, 1 - k/1.2); g.fillStyle = f.c; for(let i=0;i<n;i++){ const a = i/n*Math.PI*2; g.fillRect(f.x + Math.cos(a)*R, f.y + Math.sin(a)*R + k*k*30, 3, 3); } g.globalAlpha = 1; });
    if(!done) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  const onR = ()=>fit(); window.addEventListener('resize', onR);
  const close = ()=>{ if(done) return; done = true; cancelAnimationFrame(raf); window.removeEventListener('resize', onR); box.classList.add('out'); setTimeout(()=>{ box.remove(); then && then(); }, 300); };
  setTimeout(()=>box.onclick = close, 900); setTimeout(close, 10000);
}
