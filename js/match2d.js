/* =========================================================
   PARTIDA 2D — vista de cima, jogadores como botões
   Eixos do mundo: x = comprimento (-52,5 a 52,5), z = largura (-34 a 34).
   O lado 0 (mandante) ataca para +x.
   "Coordenadas de ataque" de um time: ax cresce em direção ao gol
   adversário (próprio gol em -52,5) e az é a largura vista por quem ataca.

   Cada jogador decide sozinho para onde ir, conforme a função dele
   e a fase do time: com a bola (apoio, infiltração, ultrapassagem,
   abrir o campo) ou sem a bola (pressão, cobertura, marcação, linha).
   Ninguém se teletransporta: todos aceleram e têm velocidade máxima.
   Os lances que a simulação sorteia (chute, defesa, gol) são
   construídos a partir da jogada que está acontecendo.
   ========================================================= */
const PL = 52.5, PW = 34;
const HEAT_C = 24, HEAT_R = 36;   // células de ~2,8 m
const lerp = (a, b, k) => a + (b-a)*k;
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
function colorDist(a, b){
  const p = h => [1,3,5].map(i=>parseInt(h.substr(i,2),16));
  const A = p(a), B = p(b); return Math.hypot(A[0]-B[0], A[1]-B[1], A[2]-B[2]);
}
function shade(hex, k){
  const n = parseInt(hex.slice(1),16); let r = n>>16, g = (n>>8)&255, b = n&255;
  const f = c => Math.round(k>0 ? c + (255-c)*k : c*(1+k));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
const MAXSP = {GOL:6.2,ZAG:7.3,LD:8.3,LE:8.3,VOL:7.5,MC:7.7,MD:8.1,ME:8.1,MEI:7.9,PD:8.7,PE:8.7,SA:8.3,ATA:8.4};
// quanto cada setor puxa para o lado da bola (com e sem a bola)
// quanto cada setor desliza para o lado da bola (menos = time mais aberto e espaçado)
/* velocidade em campo pela Velocidade do jogador (e o duelo drible × desarme) */
function spOf(role, at){ const b = MAXSP[role] || 7; if(!at) return b + rnd(-.35,.35); return role==='GOL' ? b : b * (.62 + at.vel/100*.58) + rnd(-.1,.1); }
function duel(tackler, carrier){ const t = tackler && tackler.attr, c = carrier && carrier.attr; if(!t || !c) return 1; return clamp((1 + ((t.des*.6 + t.mar*.2 + t.for*.2) - (c.dri*.75 + c.for*.25))/45) * ((tackler.ins && tackler.ins.tk) || 1), .45, 2); }
const PULL_ATT = {gk:0, def:.05, mid:.12, att:.06};
const PULL_DEF = {gk:0, def:.17, mid:.21, att:.08};
const segD2 = (px,pz, ax,az, bx,bz) => { const dx=bx-ax, dz=bz-az, L=dx*dx+dz*dz||1; const t = clamp(((px-ax)*dx+(pz-az)*dz)/L,0,1); return Math.hypot(px-(ax+dx*t), pz-(az+dz*t)); };

class View2D {
  constructor(container, o){
    this.el = container; this.o = o;
    this.queueList = []; this.seq = null; this.paused = false; this.timeScale = 1; this.dead = false;
    this.posShare = .5; this.time = 0; this.tick = 0;
    this.rec = []; this.recT = 0; this.replay = null; this.celebrate = null; this.ripple = null;
    this.fade = 0; this.fadeDir = 0; this.restart = null; this.carrier = null; this.cards = []; this.whistle = null; this.hold = 0; this.pfoul = null; this.bump = null; this.trail = null;
    this.cv = document.createElement('canvas'); this.cv.className = 'm2dcv';
    container.prepend(this.cv); this.g = this.cv.getContext('2d');
    this.zoom = 1; this.cx = 0; this.cz = 0;
    this.vert = !!o.vert; this.flip = o.flip || 1;   // campo em pé (de baixo para cima) e lado do campo (troca no intervalo)
    this.buildTeams(); this.buildRef();
    this.b = {x:0, z:0, y:0, mode:'held', owner:null};
    this.kickoff(0);
    this.cv.addEventListener('click', ()=>{ if(this.replay) this.replay.t = 1e9; else if(this.intro && !this.intro.skip){ this.intro.skip = true; this.cutTo(()=>{ this.intro = null; [...this.players, this.ref].forEach(p=>{ p.hidden = false; p.inLine = false; }); this.kickoff(0); }); } });
    this.ro = new ResizeObserver(()=>this.resize()); this.ro.observe(container); this.resize();
    this.last = performance.now();
    this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
  }
  destroy(){ this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.cv.remove(); }
  resize(){
    const w = this.el.clientWidth, h = this.el.clientHeight; if(!w||!h) return;
    const dpr = Math.min(window.devicePixelRatio||1, 2);
    this.cv.width = Math.round(w*dpr); this.cv.height = Math.round(h*dpr);
    this.cv.style.width = w+'px'; this.cv.style.height = h+'px';
    this.W = w; this.H = h; this.dpr = dpr; this._stf = null; this._stk = null; this._fl = null; this._flagTex = null; this._mos = null; this._tx = null;
    const V = this.vert, padX = 8, padTop = V ? 146 : 30, padBot = V ? 104 : 34;
    const LW = V ? 2*PW + 11 : 2*PL + 7, LH = V ? 2*PL + 7 : 2*PW + 11;
    this.s = Math.min((w - padX*2)/LW, (h - padTop - padBot)/LH);
    this.ox = w/2; this.oy = padTop + (h - padTop - padBot)/2;
  }
  buildTeams(){
    const H = this.o.home, A = this.o.away;
    let aShirt = A.c1, aRing = A.c2;
    if(colorDist(H.c1, A.c1) < 130){ aShirt = colorDist(H.c1, A.c2) > 130 ? A.c2 : (isLight(H.c1)?'#1f2937':'#f3f4f6'); aRing = A.c1; }
    this.players = [];
    [[H, H.c1, H.c2, '#f59e0b'],[A, aShirt, aRing, '#22d3ee']].forEach(([T, shirt, ring, gk], side)=>{
      const dir = side===0 ? 1 : -1;
      FORMATIONS[T.formation].forEach(([role, fx, fy], i)=>{
        const isGK = role==='GOL', c1 = isGK ? gk : shirt, c2 = isGK ? '#111827' : ring;
        this.players.push({c1, c2, num: isGK?1:i+1, numC: isLight(c1)?'#111111':'#ffffff',
          side, dir, role, idx:i, isGK, grp:POS_GROUP[role]||'mid', name:(T.names&&T.names[i])||role,
          d:(100-fy)/100, lat:(fx-50)/50, ins: INSTR[(T.instr||[])[i]] || INSTR.pad, attr:(T.attrs||[])[i] || null, form:(T.forms||[])[i] || 0, maxSp: spOf(role, (T.attrs||[])[i]),
          ph1:Math.random()*6, ph2:Math.random()*6, f1:rnd(.25,.5), f2:rnd(.2,.45),
          x:0, z:0, vx:0, vz:0, tx:0, tz:0, urg:.5, rot:0, anim:'run', at:0, stun:0, job:null});
      });
    });
    this.teams = [0,1].map(s=>this.players.filter(p=>p.side===s));
  }
  buildRef(){ this.ref = {c1:'#111111', c2:'#f5c518', num:'', numC:'#fff', anim:'run', at:0, x:-8, z:-12, vx:0, vz:0, tx:0, tz:0, urg:.6, maxSp:7, rot:0, stun:0, isRef:true, ph1:1, ph2:2, f1:.3, f2:.3}; }

  /* ---------- utilidades ---------- */
  A(p, side){ const dir = side===0?1:-1; return [p.x*dir, p.z*dir]; }          // mundo → ataque
  Wd(side, ax, az){ const dir = side===0?1:-1; return [ax*dir, az*dir]; }      // ataque → mundo
  team(side){ return this.teams[side]; }
  gkOf(side){ return this.teams[side].find(p=>p.isGK); }
  setName(side, idx, name){ const p = this.teams[side].find(q=>q.idx===idx); if(p){ p.name = name;
    if(p.med){ p.med = false; p.off = false; p.stun = 0; p.urg = .8; p.anim = null; }
    if(this.b.owner===p && this.o.onCarrier) this.o.onCarrier(p); } }
  /* substituição como na TV: o quarto árbitro levanta a placa; quem entra espera na lateral (lado a lado, se forem vários);
     quem sai caminha até lá, os dois se cumprimentam e quem entra vai até a posição dele */
  subSwap(side, idx, name){ return this.subCeremony(side, [{idx, name}]); }
  subCeremony(side, list, onStart){
    // todas as trocas pedidas no mesmo momento (dos dois times) saem juntas: junta o lote e começa no próximo quadro
    if(!this._subBatch){ this._subBatch = []; setTimeout(()=>this.startSubBatch(), 0); }
    this._subBatch.push([side, list, onStart]); this.hold = Math.max(this.hold||0, 1);
    return 0;
  }
  startSubBatch(){
    const B = this._subBatch || []; this._subBatch = null;
    [0,1].forEach(sd=>{ const parts = B.filter(x=>x[0]===sd); if(!parts.length) return;
      const list = [].concat(...parts.map(x=>x[1])), cbs = parts.map(x=>x[2]).filter(Boolean);
      this.subCeremonyNow(sd, list, T=>cbs.forEach(cb=>cb(T))); });
  }
  subCeremonyNow(side, list, onStart){
    const ZL = PW, items = [];
    const k0 = (this.subCers||[]).filter(C=>C.side===side).reduce((a,C)=>a+C.items.length, 0);   // troca já em andamento do mesmo time: fica ao lado
    const used = new Set(this.teams[side].map(q=>q.num));
    list.forEach((o,k)=>{
      let p = this.teams[side].find(q=>q.idx===o.idx), gone = false;
      if(!p){ const g0 = (this.gone||{})[side+'_'+o.idx]; if(!g0) return; p = g0; delete this.gone[side+'_'+o.idx];
        Object.assign(p, {off:false, med:false, stun:0, anim:'run', x:0, z:PW+5, vx:0, vz:0}); this.players.push(p); this.teams[side].push(p); gone = true; }
      const ghost = {...p, anim:null, ins:null, face:null, enter:null}; if(gone) ghost.gone = true;
      const bx = (side===0 ? -1 : 1)*(5 + (k+k0)*4.4);                       // cada time troca do seu lado do meio-campo
      let n = 12 + Math.floor(Math.random()*14); while(used.has(n)) n++; used.add(n);
      this.setName(side, o.idx, o.name); p.num = n;
      const hurt = gone || p.med || (p.off && !p.red);
      const spot = hurt ? this.Wd(side, ...this.shapeDef(p, 0, 0)) : [p.x, p.z];
      if(gone){ p.x = spot[0]; p.z = spot[1]; }
      if(hurt){ if(gone) ghost.gone = true; p.off = false; p.med = false; p.stun = 0; p.anim = 'run'; }
      items.push({p, ghost, hurt, start:[p.x, p.z], spot, wait:[bx, ZL+2.5], meet:[bx, ZL-1.6], exit:[bx + (side===0?-1:1)*1.2, ZL+5.3]});
    });
    if(!items.length) return 0;
    const far = Math.max(...items.map(it=>Math.hypot(it.start[0]-it.meet[0], it.start[1]-it.meet[1])));
    const T1 = clamp(far/10, 1.6, 3.4), G = 1.1, T2 = clamp(far/11, 1.3, 3.1);
    const C = {side, items, t:0, T0:1.1, T1, G, T2, total:1.1 + T1 + G + T2 + .3};
    { const live = (this.subCers||[]); if(live.length) C.t = Math.min(...live.map(x=>x.t)); }
    this.cerStop = this.stopN || 0;   // entra no mesmo ritmo da troca que já está na placa
    items.forEach(it=>{ it.p.cer = C; });
    (this.subCers = this.subCers || []).push(C);
    this.hold = Math.max(this.hold||0, C.total);
    if(onStart) onStart(C.total);
    return C.total;
  }
  subPose(C, it){
    const e = k => k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2, L = (a,b,k)=>[lerp(a[0],b[0],k), lerp(a[1],b[1],k)];
    const t = C.t, a = C.T0, b = a + C.T1, c = b + C.G, dd = c + C.T2;
    let out, inn, oa = 1, shake = 0;
    if(it.hurt){ const k = clamp((t - a*.5)/(C.total - a*.5 - .3), 0, 1), e = k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2;   // reserva entra direto para a posição
      const sg = it.start[1] >= 0 ? 1 : -1;
      return {out: [it.start[0], it.start[1] + sg*3.5*e], inn: [lerp(it.wait[0], it.spot[0], e), lerp(it.wait[1], it.spot[1], e)], oa: Math.max(0, 1 - k*1.8), shake: 0, greet: false}; }
    if(t < a){ out = it.start; inn = it.wait; }
    else if(t < b){ out = L(it.start, it.meet, e((t-a)/C.T1)); inn = it.wait; }
    else if(t < c){ const k = (t-b)/C.G; out = it.meet; inn = L(it.wait, [it.meet[0], it.meet[1]+3.1], Math.min(1, k*2.5)); shake = Math.sin(k*Math.PI); }
    else { const k = clamp((t-c)/C.T2, 0, 1); out = L(it.meet, it.exit, e(k)); oa = 1 - k; inn = L([it.meet[0], it.meet[1]+3.1], it.spot, e(k)); }
    return {out, inn, oa, shake, greet: t >= b && t < c};
  }
  drawSubs(g, r, dt){
    if(!this.subCers || !this.subCers.length) return;
    this.subCers = this.subCers.filter(C=>{
      C.t += dt;
      C.items.forEach(it=>{
        const P = this.subPose(C, it);
        if(P.oa > .02 && !it.ghost.gone){ const G = it.ghost; G.x = P.out[0]; G.z = P.out[1]; g.globalAlpha = P.oa; this.drawButton(g, G, r); g.globalAlpha = 1; }
        if(P.greet){ const [x1,y1] = this.S(P.out[0], P.out[1]), [x2,y2] = this.S(P.inn[0], P.inn[1]), mx = (x1+x2)/2, my = (y1+y2)/2 - r*.2;
          g.save(); g.strokeStyle = '#ffe38a'; g.lineWidth = 2; g.globalAlpha = P.shake;
          for(let k=0;k<6;k++){ const a = k*Math.PI/3; g.beginPath(); g.moveTo(mx + Math.cos(a)*r*.55, my + Math.sin(a)*r*.55); g.lineTo(mx + Math.cos(a)*r*(.9+P.shake*.35), my + Math.sin(a)*r*(.9+P.shake*.35)); g.stroke(); }
          g.fillStyle = '#fff'; g.beginPath(); g.arc(mx, my, r*.32, 0, Math.PI*2); g.fill(); g.restore(); }
      });
      const done = C.t >= C.total; if(done) C.items.forEach(it=>{ if(it.p.cer===C) it.p.cer = null; });
      return !done;
    });

  }
  /* quarto árbitro (com a placa durante as trocas) e bandeirinhas acompanhando a linha de impedimento */
  drawOfficials(g, r, dt){
    const ref = this.ref, b = this.b, mk = (x, z) => ({...ref, x, z, anim:null, face:null, num:'', ins:null});
    // bandeirinhas: um em cada metade, em lados opostos do campo
    this.lin = this.lin || [{x: PL*.4, z: -(PW+1.5), h: 1}, {x: -PL*.4, z: PW+1.5, h: -1}];
    this.lin.forEach(L=>{
      const defs = this.teams[L.h===1 ? 1 : 0].filter(p=>!p.off).map(p=>p.x).sort((a,c)=> L.h===1 ? c-a : a-c);
      const x2 = defs[1] ?? 0, tgt = L.h===1 ? clamp(Math.max(x2, b.x), 1, PL) : clamp(Math.min(x2, b.x), -PL, -1);
      L.x = lerp(L.x, tgt, Math.min(1, dt*2.6));
      const R = this.restart, up = R && R.offside && R.t < 2.8 && Math.sign(b.x||1)===L.h;
      const o = mk(L.x, L.z); this.drawButton(g, o, r*.62);
      const [x, y] = this.S(L.x, L.z), sx = x + (L.h===1 ? 1 : -1)*0, h = up ? r*1.9 : r*.9;
      g.save(); g.strokeStyle = '#2b2b2b'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(sx + r*.45, y); g.lineTo(sx + r*.45, y - h); g.stroke();
      g.fillStyle = '#f5c518'; g.fillRect(sx + r*.45, y - h, r*.75, r*.55); g.fillStyle = '#d62828'; g.beginPath(); g.moveTo(sx + r*.45, y - h); g.lineTo(sx + r*1.2, y - h); g.lineTo(sx + r*.45, y - h + r*.55); g.fill();
      g.restore();
    });
    // quarto árbitro entre os bancos
    const fx = 0, fz = PW + 3.4, o4 = mk(fx, fz); this.drawButton(g, o4, r*.62);
    const C = (this.subCers||[])[0];
    if(C && C.t < C.T0 + C.T1 + C.G){
      const [x, y] = this.S(fx, fz), it = C.items, w = r*3.2, h = r*1.5*Math.min(it.length, 3), wy = this.S(it[0].wait[0], it[0].wait[1])[1];
      const top = wy < y ? y + r*1.1 : y - r*1.1 - h;                   // a placa fica do lado oposto de quem espera
      g.save(); g.fillStyle = '#0b0f0d'; g.strokeStyle = '#d4af37'; g.lineWidth = 1.4;
      g.beginPath(); g.roundRect ? g.roundRect(x - w/2, top, w, h, 3) : g.rect(x - w/2, top, w, h); g.fill(); g.stroke();
      g.font = `800 ${Math.round(r*1.05)}px 'Barlow Condensed', sans-serif`; g.textBaseline = 'middle';
      it.slice(0,3).forEach((q,k)=>{ const yy = top + r*.75 + k*r*1.5;
        g.textAlign = 'right'; g.fillStyle = '#ff5a4a'; g.fillText(String(q.ghost.num), x - r*.25, yy);
        g.textAlign = 'left'; g.fillStyle = '#4cdf7f'; g.fillText(String(q.p.num), x + r*.25, yy); });
      g.restore();
    }
    // monitor do VAR na beira do campo
    const [mx, my] = this.S(0, -(PW+3.3)); g.save(); g.fillStyle = '#0b0f0d'; g.strokeStyle = '#9fd4ff'; g.lineWidth = 1.2;
    g.fillRect(mx - r*.9, my - r*.6, r*1.8, r*1.2); g.strokeRect(mx - r*.9, my - r*.6, r*1.8, r*1.2);
    if(this.varCk){ g.fillStyle = 'rgba(159,212,255,' + (.35 + .35*Math.sin(performance.now()/120)) + ')'; g.fillRect(mx - r*.75, my - r*.45, r*1.5, r*.9); }
    g.restore();
  }
  setForm(side, idx, f){ const p = this.teams[side].find(q=>q.idx===idx); if(p) p.form = f || 0; }
  setInstr(side, idx, k){ const p = this.teams[side].find(q=>q.idx===idx); if(p) p.ins = INSTR[k] || INSTR.pad; }
  setAttrs(side, idx, at){ const p = this.teams[side].find(q=>q.idx===idx); if(p && at){ p.attr = at; p.maxSp = spOf(p.role, at); } }
  /* cansado corre bem menos; quem acabou de entrar voa */
  setEnergy(side, idx, E){ const f = .52 + .48*clamp((E ?? 100)/100, 0, 1); this.teams[side].forEach(p=>{ if(idx<0 || p.idx===idx) p.ef = f; }); }
  setPossession(share){ this.posShare = clamp(share, .25, .75); }
  /* bola em zona neutra (perto do meio, sem bola parada perigosa nem lance de chute): é aqui que o árbitro apita o fim */
  get calm(){ const b = this.b; return !this.restart && !this.seq && !this.pfoul && !this.queueList.length && b.mode!=='shot' && Math.abs(b.x) < PL*.3; }
  get calmish(){ const b = this.b; return !this.restart && !this.pfoul && b.mode!=='shot' && Math.abs(b.x) < PL*.55; }
  get busy(){ return !!((this.seq && this.seq.ev && this.seq.ev.goal && this.seq.t < 25) || this.varCk || this.pendingVar || this.intro || this.celebrate || this.replay || this.fadeDir || this.hold > 0 || this.pfoul || (this.seq && this.seq.type==='injury')) || (!!this.seq && this.seq.t < (this.timeScale>1.2 ? 4.5 : 6) && this.queueList.length >= (this.timeScale>1.2 ? 2 : 1)); }
  queue(ev){
    // fila cheia: chances sem gol que sobraram são contadas direto, sem atrasar o relógio
    // fila cheia: o lance menos interessante é contado direto, sem aparecer
    this.queueList.push(ev);
    // faltas e impedimentos aparecem mais (são o que dá ritmo real ao jogo); chute sem perigo é o primeiro a ficar só na súmula
    const prio = e => e.goal ? 9 : e.origin==='penalty' ? 8 : e.card ? 7 : (e.origin==='freekick' || e.origin==='corner') ? 5 : e.type==='offside' ? 4.5 : e.type==='foul' ? 4 : e.type==='corner' ? 3.5 : !e.type ? 3 : 1;
    while(this.queueList.length > 3){
      let k = -1; this.queueList.forEach((e,i)=>{ if(!e.goal && !e.card && e.type!=='injury' && (k<0 || prio(e) < prio(this.queueList[k]))) k = i; });
      if(k < 0) break;
      const e = this.queueList.splice(k,1)[0];
      QUIET_EV = true;   // lance que não aparece no campo: conta na súmula, mas não pisca no canto da tela
      try { if(e.foul && e.foul.apply) e.foul.apply(null); if(e.lost) e.lost(); else if(e.apply) e.apply(null); } finally { QUIET_EV = false; }
    }
  }
  shareOf(side){ return side===0 ? this.posShare : 1-this.posShare; }
  setAnim(p, a){ p.anim = a; p.at = 0; }
  owner(){ return this.b.mode==='held' ? this.b.owner : null; }
  possSide(){ const o = this.owner(); if(o) return o.side; if(this.b.mode==='pass' && this.b.to) return this.b.to.side; return this.lastSide ?? 0; }
  giveBall(p){
    const b = this.b; b.mode = 'held'; b.owner = p; b.y = 0; this.lastSide = p.side; b.last = p.side;
    p.dec = p.ret ? .12 : rnd(.25,.6); p.feintT = 0; p.pend = null; p.waitBall = false;
    if(this.carrier!==p){ this.carrier = p; if(this.o.onCarrier) this.o.onCarrier(p); }
  }

  /* ---------- reinícios ---------- */
  kickoff(side){ this.stopN = (this.stopN||0) + 1; setTimeout(()=>this.ballOut(), 0);
    this.players.forEach(p=>{
      if(p.off) return;
      const [ax, az] = this.shapeDef(p, -PL*.15, 0);
      const [x, z] = this.Wd(p.side, Math.min(ax, -1.5), az);
      p.x = p.tx = x; p.z = p.tz = z; p.vx = p.vz = 0; p.stun = 0; p.anim = 'run'; p.job = null;
    });
    const k = this.teams[side].filter(p=>p.grp==='att').sort((a,c)=>c.d-a.d)[0] || this.teams[side][10];
    k.x = side===0 ? -.4 : .4; k.z = 0;
    const m = this.teams[side].filter(p=>p.grp==='mid').sort((a,c)=>c.d-a.d)[0];
    if(m){ m.x = side===0 ? -6 : 6; m.z = 3; }
    this.ref.x = -6; this.ref.z = -10;
    this.b.x = 0; this.b.z = 0; this.b.y = 0; this.giveBall(k); k.dec = .9;
    this.cool = 9;                                   // jogo recomeça com troca de passes antes de qualquer lance de perigo
    this.restart = null; this.whistle = null;
  }
  /* ---------- cena de entrada: times saem do túnel, perfilam e vão para o pontapé ---------- */
  startIntro(){
    this.kickoff(0);                                        // calcula as posições do pontapé inicial
    this.players.forEach(p=>{ p.kx = p.x; p.kz = p.z; });
    this.b.mode = 'dead'; this.b.owner = null; this.carrier = null;
    const tz = PW + 5;                                      // boca do túnel, no meio do lado de baixo
    [0,1].forEach(side=>this.teams[side].forEach((p,i)=>{
      p.x = p.tx = side===0 ? -1.3 : 1.3; p.z = p.tz = tz; p.vx = p.vz = 0; p.anim = 'run';
      // como no hino: as duas filas saem do túnel lado a lado e formam uma linha só, paralela à lateral,
      // de frente para a arquibancada principal — árbitro no meio, mandante de um lado, visitante do outro
      p.delay = .35 + i*.2; p.hidden = true; p.col = side===0 ? -1.3 : 1.3;
      p.lx = (side===0 ? -1 : 1)*(3.2 + i*2.3); p.lz = PW - 10;
    }));
    this.ref.x = this.ref.tx = 0; this.ref.z = this.ref.tz = tz; this.ref.col = 0; this.ref.lx = 0; this.ref.lz = PW - 10; this.ref.delay = 0; this.ref.hidden = true;
    this.intro = {t:0};
  }
  stepIntro(dt){
    const I = this.intro; I.t += dt;
    const all = [...this.players, this.ref];
    all.forEach(p=>{
      if(!I.endT || I.t < I.endT){                           // entrada em fila e perfilamento para o hino
        if(I.t < p.delay) return;
        p.hidden = false;
        // sai do túnel em coluna até a altura da linha e depois anda de lado até o seu lugar
        if(!p.inLine && p.z > p.lz + .35){ p.tx = p.col; p.tz = p.lz; } else { p.tx = p.lx; p.tz = p.lz; }
        p.urg = .8;
        if(p.inLine || Math.hypot(p.x - p.lx, p.z - p.lz) < .3){ p.x = p.lx; p.z = p.lz; p.vx = p.vz = 0; p.inLine = true; p.face = 0; return; }   // parado, de frente para a arquibancada
      } else {                                               // cumprimento feito: cada um para sua posição
        if(p.isRef){ p.tx = -6; p.tz = -10; } else { p.tx = p.kx; p.tz = p.kz; }
        p.urg = .95;
      }
      this.move(p, dt);
    });
    // todos na linha: hino por ~3 s; depois cada um vai para sua posição
    if(!I.endT && (all.every(p=>p.inLine) || I.t > 13)){ I.lineAt = I.t; I.endT = I.t + 3; }
    if(I.endT && I.t >= I.endT) this.separate();
    const ready = I.endT && I.t > I.endT + 1.6 && this.players.every(p=>Math.hypot(p.x-p.kx, p.z-p.kz) < 2.5);
    if((ready || I.t > 21) && !I.skip){ I.skip = true; this.intro = null; this.players.forEach(p=>{ p.hidden = false; p.inLine = false; }); this.kickoff(0); }
  }
  // fade preto curto para reposicionar sem ninguém "pular" na tela
  cutTo(fn){ this.fadeDir = 1; this.afterFade = fn; }

  /* ---------- forma do time ---------- */
  shapeAtt(p, bax, baz){
    let ax = -PL + 10 + p.d*78 + bax*.42;
    if(p.grp==='def') ax = Math.min(ax, p.role==='ZAG' ? 4 : 18);
    if(p.ins && p.ins.fa) ax += p.ins.fa;   // instrução: sobe ou segura
    if(p.isGK) ax = -PL + 3;
    ax = clamp(ax, -PL+3, PL-9);
    const w = p.lat*(p.grp==='att' ? 31 : p.grp==='def' ? 29 : 27);   // com a bola o time abre o campo
    let az = w + (baz - w)*PULL_ATT[p.grp];
    // instruções individuais: o jeito de jogar aparece no posicionamento
    const k = p.ins && p.ins.k;
    if(k==='seg') ax = Math.min(ax, p.role==='ZAG' ? -PL+17 : -PL+28);
    else if(k==='apo'){ ax = Math.max(ax, Math.min(bax + 7, PL-13)); az = Math.sign(p.lat||1)*(PW-3.5); }
    else if(k==='che'){ if(bax > -14){ ax = Math.max(ax, PL-15); az *= .45; } }
    else if(k==='ata') ax = Math.max(ax, PL-17);
    else if(k==='mar') ax = Math.max(Math.min(ax, bax - 7, 4), -PL+16);
    else if(k==='arm'){ ax = lerp(ax, bax - 7, .6); az = lerp(az, baz, .45); }
    else if(k==='sai' && bax < -PL+32){ ax = Math.min(ax, -PL+13); az *= 1.3; }
    // estilo do treinador: retranca não sobe, ofensivo empurra o time, contra-ataque solta os da frente, posse aproxima as linhas
    const sty = this.styleOf(p.side);
    if(!p.isGK){
      if(sty==='retranca'){ if(p.grp!=='att') ax -= 8; else ax -= 3; az *= .9; }
      else if(sty==='ofensivo'){ ax += p.grp==='def' ? 5 : 4; az *= 1.08; }
      else if(sty==='contra'){ if(p.grp==='att') ax += 5; else if(p.grp==='mid') ax -= 2; }
      else if(sty==='posse'){ if(p.grp==='att') ax -= 2; if(p.grp==='mid') az *= .88; }
      ax = clamp(ax, -PL+3, PL-9);
    }
    return [ax, clamp(az, -PW+2, PW-2)];
  }
  styleOf(side){ try { return (this.o.styleOf && this.o.styleOf(side)) || 'posse'; } catch(e){ return 'posse'; } }
  shapeDef(p, bax, baz){
    let ax = -PL + 5 + p.d*58 + (bax + PL*.2)*.30;
    if(p.grp==='att') ax = Math.max(ax, -6);   // atacantes ficam adiantados esperando o contra-ataque
    if(p.ins && p.ins.fd) ax += p.ins.fd;
    if(p.isGK) ax = -PL + 2;
    ax = clamp(ax, -PL+3, PL-12);
    const w = p.lat*(p.grp==='def' ? 22 : p.grp==='att' ? 24 : 20);
    let az = w + (baz - w)*clamp(PULL_DEF[p.grp]*((p.ins && p.ins.pull) || 1), 0, .7);
    const k = p.ins && p.ins.k;
    if(k==='rec'){ ax = Math.min(ax, -PL + 21 + (bax + PL)*.3); az = lerp(az, p.lat*24, .3); }   // volta para perto da própria área
    else if(k==='ata') ax = Math.max(ax, 5);                                                       // fica no campo de ataque
    else if(k==='pre' && bax > -12){ ax = Math.max(ax, bax - 5); az = lerp(az, baz, .55); }        // sobe em cima de quem sai jogando
    else if(k==='seg') ax = Math.min(ax, -PL + 16);
    else if(k==='mar'){ ax = lerp(ax, bax - 3, .25); }
    if(!p.isGK) ax = clamp(ax, -PL+3, PL-6);
    // estilo sem a bola: retranca fecha atrás, ofensivo marca no alto, contra-ataque recua mas deixa gente na frente
    const sty = this.styleOf(p.side);
    if(!p.isGK){
      if(sty==='retranca'){ if(p.grp!=='att') ax -= 9; else ax -= 6; az *= .85; }
      else if(sty==='ofensivo'){ ax += 7; }
      else if(sty==='contra'){ if(p.grp==='att') ax += 3; else ax -= 5; az *= .92; }
      else if(sty==='posse'){ ax += 2; }
      ax = clamp(ax, -PL+3, PL-6);
    }
    return [ax, clamp(az, -PW+3, PW-3)];
  }

  /* ---------- planejamento (4 vezes por segundo) ---------- */
  plan(){
    const b = this.b, own = this.owner(), ps = this.possSide();
    const ev = this.seq && this.seq.stage>=1 && this.seq.stage<2 ? this.seq : null;
    const t = this.time;
    [0,1].forEach(side=>{
      const T = this.teams[side], [bax, baz] = this.A(b, side), att = side===ps;
      const opp = this.teams[1-side];
      // linha de defesa adversária (para infiltração)
      const dls = opp.filter(q=>!q.off).map(q=>this.A(q,side)[0]).sort((a,q)=>q-a), defLine = dls[1] ?? 0;   // penúltimo adversário (o goleiro costuma ser o último)
      const out = T.filter(p=>!p.isGK && !p.off);
      T.forEach(p=>{ p.job = null; if(p.run){ p.run.t -= .25; if(p.run.t <= 0) p.run = null; } });
      if(att){
        const c = own && own.side===side ? own : (b.mode==='pass' ? b.to : null);
        // infiltração: atacante mais adiantado (ou o finalizador do lance)
        let runner = ev && ev.side===side ? ev.shooter : null;
        if(!runner && bax > -12) runner = out.filter(p=>p!==c && p.grp==='att').sort((a,q)=>this.A(q,side)[0]-this.A(a,side)[0])[0];
        if(runner && runner!==c && !runner.job){
          const box = ev && ev.side===side;
          runner.job = {ax: box ? ev.boxAx : Math.min(defLine - .8, PL-10), az: box ? ev.boxAz : clamp(runner.lat*16, -20, 20), urg: box ? 1 : .85};
        }
        // tabela: quem tocou dispara para receber de volta
        out.forEach(p=>{ if(p.run && p!==c) p.job = {ax:p.run.ax, az:p.run.az, urg:1}; });
        // facão: o ponta/atacante do lado oposto corta em diagonal para dentro, na linha do último defensor
        if(bax > PL-45 && Math.abs(baz) > 12){
          const fw = out.filter(p=>p!==c && !p.job && ['att','mid'].includes(p.grp) && Math.sign(p.lat||0) === -Math.sign(baz) && Math.abs(p.lat) > .3)
            .sort((a,q)=>this.A(q,side)[0]-this.A(a,side)[0])[0];
          if(fw) fw.job = {ax: Math.min(defLine - .8, PL-11), az: -Math.sign(baz)*7, urg: .9};
        }
        // ultrapassagem do lateral do lado da bola
        if(bax > -5 && Math.abs(baz) > 9){
          const fb = out.find(p=>p.grp==='def' && p.role!=='ZAG' && Math.sign(p.lat)===Math.sign(baz) && p!==c && !p.job && !(p.ins && p.ins.k==='seg'));
          if(fb) fb.job = {ax: Math.min(bax + 9, PL-8), az: Math.sign(baz)*(PW-4), urg: .95};
        }
        // dois apoios perto de quem tem a bola, buscando espaço livre
        if(c){
          const [cax, caz] = this.A(c, side);
          const spots = [[cax+13, caz+12],[cax+13, caz-12],[cax-10, caz+(caz>0?-11:11)],[cax+20, caz*.5]]
            .map(([x,z])=>[clamp(x,-PL+6,PL-6), clamp(z,-PW+3,PW-3)])
            .map(([x,z])=>({x, z, free: Math.min(...opp.map(q=>{ const [qx,qz]=this.A(q,side); return Math.hypot(qx-x,qz-z); }))}))
            .sort((a,q)=>q.free-a.free);
          out.filter(p=>p!==c && !p.job).map(p=>{ const [x,z]=this.A(p,side); return {p, dd:Math.hypot(x-cax,z-caz)}; })
            .map(s=>({...s, dd: s.dd - (s.p.ins && s.p.ins.k==='arm' ? 12 : 0) + (s.p.ins && ['seg','mar'].includes(s.p.ins.k) ? 6 : 0)})).filter(s=>s.dd < 24).sort((a,q)=>a.dd-q.dd).slice(0,2).forEach((s,i)=>{ const sp = spots[i]; s.p.job = {ax:sp.x, az:sp.z, urg:.6}; });
        }
      } else {
        // sem a bola: quem está mais perto pressiona, o segundo cobre, os outros marcam
        const tgt = own || b;
        const [tx, tz] = this.A(tgt, side);
        const byDist = out.map(p=>{ const [x,z]=this.A(p,side); return {p, dd:Math.hypot(x-tx,z-tz)}; }).sort((a,q)=>a.dd-q.dd);
        // pressiona quem está perto e é do setor da bola (o atacante não volta até a própria área)
        const kk = o => o.p.ins && o.p.ins.k;
        const presser = byDist.find(o=>o.dd < 16 && !(o.p.grp==='att' && tx < -15 && kk(o)!=='rec') && !(kk(o)==='ata' && tx < 0)) || (byDist[0] && byDist[0].dd < 8 && kk(byDist[0])!=='ata' ? byDist[0] : null);
        if(presser){ const toGoal = Math.atan2(0 - tz, -PL - tx); presser.p.job = {ax: tx + Math.cos(toGoal)*1.3, az: tz + Math.sin(toGoal)*1.3, urg: presser.dd < 6 ? .95 : .8, press:true}; }
        const cover = byDist.find(o=>o!==presser && o.p.grp!=='att' && o.dd < 20);
        if(cover){ const k = 11/Math.max(11, Math.hypot(-PL-tx, -tz)); cover.p.job = {ax: tx + (-PL-tx)*k, az: tz + (0-tz)*k, urg:.65}; }
        // pressão na saída: quem tem a instrução sobe junto em cima da bola no campo deles
        if(tx > -8) out.filter(p=>p.ins && p.ins.k==='pre' && !p.job && (!presser || p!==presser.p)).slice(0,2).forEach((p,i)=>{ p.job = {ax: tx - 3, az: tz + (i ? -1 : 1)*4.5, urg: .9, press:true}; });
        const attackers = opp.filter(q=>!q.isGK).map(q=>{ const [x,z] = this.A(q,side); return {q,x,z}; });
        const taken = new Set();
        out.forEach(p=>{
          if(p.job || (p.grp==='att' && !(p.ins && p.ins.k==='rec')) || (p.ins && p.ins.k==='ata')) return;
          const [sx, sz] = this.shapeDef(p, tx, tz);
          // marca por zona: só quem entrou na zona dele, e cada atacante tem um marcador só
          let near = null, nd = (p.grp==='def' ? 7 : 5.5) * (p.ins && p.ins.k==='mar' ? 1.6 : p.ins && p.ins.k==='rec' ? 1.3 : 1);
          attackers.forEach(a=>{ if(taken.has(a.q)) return; const dd = Math.hypot(a.x-sx, a.z-sz); if(dd<nd){ nd = dd; near = a; } });
          if(near){ taken.add(near.q); p.job = {ax: lerp(sx, near.x-2.2, .45), az: lerp(sz, near.z*.92, .45), urg:.6}; }
        });
      }
      // goleiro: no caminho entre a bola e o centro do gol
      const gk = this.gkOf(side);
      if(gk && !(gk.anim==='dive' && gk.at<1.2)){
        const [gx, gz] = this.A(b, side), dist = Math.hypot(gx+PL, gz);
        const gi = gk.ins && gk.ins.k, gm = gi==='lib' ? 1.8 : gi==='deb' ? .45 : 1;
        gk.job = {ax: -PL + clamp(1.2 + dist*.06*gm, 1.2, gi==='lib' ? 14 : gi==='deb' ? 3 : 6.5), az: clamp(gz*.22, -3, 3), urg:.9};
      }
      // alvo final: tarefa especial ou forma do time + balanço individual
      T.forEach(p=>{
        if(p.off) return;
        if(p.anim==='dive' && p.at<1.2) return;
        if(p.waitBall && b.mode==='pass' && b.to===p){ p.tx = b.tx; p.tz = b.tz; p.urg = 1; return; }
        let ax, az, urg;
        if(p.offRun){ ax = p.offRun.ax; az = p.offRun.az; urg = 1; }
        else if(p.job){ ax = p.job.ax; az = p.job.az; urg = p.job.urg; }
        else { [ax, az] = att ? this.shapeAtt(p, bax, baz) : this.shapeDef(p, bax, baz); urg = att ? .42 : .5;
          const wob = p.grp==='def' ? .4 : p.grp==='mid' ? .8 : 1.1; ax += Math.sin(t*p.f1 + p.ph1)*wob; az += Math.cos(t*p.f2 + p.ph2)*wob; }
        // regra do impedimento: sem a bola, ninguém fica à frente do penúltimo defensor (nem da bola)
        if(att && !p.isGK && p!==own && !p.offRun && !this.restart && !(ev && p===ev.shooter && ev.side===side)){ const lim = Math.max(defLine - .6, bax); if(ax > lim) ax = lim; }
        [p.tx, p.tz] = this.Wd(side, clamp(ax, -PL+.8, PL-.8), clamp(az, -PW+1, PW-1)); p.urg = urg;
      });
    });
    // bola solta: os mais próximos de cada time vão nela
    if(b.mode==='loose'){
      [0,1].forEach(side=>{
        this.teams[side].filter(p=>!p.off && (!p.isGK || Math.abs(b.x - p.dir*-PL) < 16)).map(p=>({p, dd:Math.hypot(p.x-b.x,p.z-b.z)})).sort((a,q)=>a.dd-q.dd)
          .filter((s,i)=>i===0 || (i===1 && s.dd < 5))
          .forEach(s=>{ s.p.tx = b.x + (b.vx||0)*.4; s.p.tz = b.z + (b.vz||0)*.4; s.p.urg = s.dd < 12 ? 1 : .8; });
      });
    }
    // árbitro acompanha de lado (ou vai até quem levou cartão)
    const cd = this.cards.find(c=>c.t < 2.4);
    if(cd){ this.ref.tx = cd.p.x - 1.8; this.ref.tz = cd.p.z - 1.2; this.ref.urg = 1; }
    else { this.ref.tx = clamp(b.x - 8, -PL+10, PL-10); this.ref.tz = clamp(b.z*.6 - 12, -PW+4, PW-4); this.ref.urg = .6; }
    if(this.restart) this.restartTargets();
  }
  /* posições de bola parada */
  restartTargets(){
    const R = this.restart, b = this.b; if(!R.taker && !['goalkick','gkhold'].includes(R.type)) this.pickTaker();
    const att = this.teams[R.side], def = this.teams[1-R.side], [bax, baz] = this.A(b, R.side);
    const setA = (p, ax, az, urg=.85) => { [p.tx, p.tz] = this.Wd(R.side, clamp(ax,-PL-1,PL+1), clamp(az,-PW-1,PW+1)); p.urg = urg; };
    const setD = (p, ax, az, urg=.85) => { [p.tx, p.tz] = this.Wd(1-R.side, clamp(ax,-PL-1,PL+1), clamp(az,-PW-1,PW+1)); p.urg = urg; };
    this.players.forEach(p=>{ p.wall = false; });
    if(R.type==='goalkick') def.forEach(p=>{ if(p.off) return; const [ax, az] = this.A({x:p.tx, z:p.tz}, R.side); if(ax < -PL+18 && Math.abs(az) < 21) setD(p, -(-PL+19.5), -az, .8); });
    if(R.taker){ const back = R.type==='throw' ? 0 : 1; setA(R.taker, bax - back, baz*(R.type==='throw' ? 1.03 : 1), R.t > 3 ? 1.25 : .85); }
    // adversário longe da bola (9,15 m)
    if(['freekick','corner'].includes(R.type)) def.forEach(p=>{ if(p.off) return; const dx = p.tx-b.x, dz = p.tz-b.z, dd = Math.hypot(dx,dz); if(dd < 9.3){ const k = 9.6/Math.max(dd,.1); p.tx = b.x + dx*k; p.tz = b.z + dz*k; } });
    if(R.type==='freekick' && R.direct){
      const wall = def.filter(p=>!p.isGK && !p.off).map(p=>({p, d:Math.hypot(p.x-b.x,p.z-b.z)})).sort((a,c)=>a.d-c.d).slice(0,4);
      const [dax, daz] = this.A(b, 1-R.side), gx = -PL - dax, gz = 0 - daz, L = Math.hypot(gx,gz), ux = gx/L, uz = gz/L;
      wall.forEach((w,i)=>{ const off = (i-1.5)*1.05; setD(w.p, dax + ux*9.15 - uz*off, daz + uz*9.15 + ux*off, .9); w.p.wall = true; });
    }
    if(R.type==='corner'){
      const box = att.filter(p=>!p.isGK && !p.off && p!==R.taker).sort((a,c)=>(c.grp==='att')-(a.grp==='att') || (c.role==='ZAG')-(a.role==='ZAG')).slice(0,5);
      const S = this.seq; if(S && S.shooter && !box.includes(S.shooter) && S.shooter!==R.taker) box[box.length-1] = S.shooter;
      const spots = [[PL-6,-3],[PL-8,3],[PL-11,0],[PL-9,-7],[PL-13,6]];
      box.forEach((p,i)=>setA(p, spots[i][0]+Math.sin(this.time*1.3+i)*.8, spots[i][1], .9));
      const markers = def.filter(p=>!p.isGK && !p.off).slice(0);
      box.forEach((a,i)=>{ const m = markers.sort((x,y)=>Math.hypot(x.x-a.x,x.z-a.z)-Math.hypot(y.x-a.x,y.z-a.z))[0]; if(!m) return; markers.splice(markers.indexOf(m),1); const [ax, az] = this.A(a, 1-R.side); setD(m, ax-1.2, az*.9, .9); });
      markers.slice(0,2).forEach((m,i)=>setD(m, -PL+1, i?3.2:-3.2, .8));
    }
    if(R.type==='penalty'){
      this.players.forEach(p=>{ if(p.off || p===R.taker) return;
        if(p.isGK && p.side!==R.side){ setD(p, -PL+.6, 0, .7); return; }
        const [ax, az] = this.A(p, R.side);
        if(ax > PL-18.5 && Math.abs(az) < 21) setA(p, PL-19.5 - Math.random()*.1, clamp(az, -18, 18), .8);
      });
    }
  }

  /* ---------- movimento (sem teletransporte) ---------- */
  move(p, dt){
    if(p.stun > 0){ p.stun -= dt; p.vx *= .8; p.vz *= .8; }
    else {
      const dx = p.tx - p.x, dz = p.tz - p.z, dd = Math.hypot(dx, dz);
      const sp = dd < .25 ? 0 : Math.min(p.maxSp*(p.ef||1)*(p.urg||.5)*(p===this.owner() ? .82 : 1)*(this.wxRun||1), dd*1.7);
      const wx = dd ? dx/dd*sp : 0, wz = dd ? dz/dd*sp : 0;
      const acc = 7.5*dt, ex = wx-p.vx, ez = wz-p.vz, el = Math.hypot(ex, ez);
      if(el > acc){ p.vx += ex/el*acc; p.vz += ez/el*acc; } else { p.vx = wx; p.vz = wz; }
    }
    p.x = clamp(p.x + p.vx*dt, -PL-4, PL+4); p.z = clamp(p.z + p.vz*dt, -PW-6, PW+6);
    const sp = Math.hypot(p.vx, p.vz); if(sp > .6) p.face = Math.atan2(p.vx, p.vz);
    p.at += dt;
  }
  separate(){
    const L = this.players, bx = this.b.x, bz = this.b.z;
    for(let i=0;i<L.length;i++) for(let j=i+1;j<L.length;j++){
      const a = L[i], c = L[j]; if(a.wall && c.wall) continue; const dx = c.x-a.x, dz = c.z-a.z, d2 = dx*dx+dz*dz;
      const nb = Math.abs(a.x-bx) + Math.abs(a.z-bz) < 5 || Math.abs(c.x-bx) + Math.abs(c.z-bz) < 5, R0 = nb ? 2.1 : 3.2;   // perto da bola pode haver disputa de corpo
      if(d2 < R0*R0 && d2 > 1e-4){ const d = Math.sqrt(d2), push = (R0-d)*.22; if(push<=0) continue;
        const ux = dx/d*push, uz = dz/d*push; a.x -= ux; a.z -= uz; c.x += ux; c.z += uz; }
    }
  }

  /* ---------- quem tem a bola decide ---------- */
  pressureOn(c){ let m = 99; this.teams[1-c.side].forEach(q=>{ const d = Math.hypot(q.x-c.x,q.z-c.z); if(d<m) m = d; }); return m; }
  laneOpen(side, x0,z0, x1,z1){ let m = 9; this.teams[1-side].forEach(q=>{ const d = segD2(q.x,q.z,x0,z0,x1,z1); if(d<m) m = d; }); return m; }
  bestPass(c, opts={}){
    const side = c.side, [cax, caz] = this.A(c, side); let best = null;
    this.teams[side].forEach(r=>{
      if(r===c || r.stun>0) return;
      const lead = opts.lead ?? .55, L0 = Math.hypot(r.x-c.x, r.z-c.z), tt = L0/18;
      const dx = clamp(r.x + r.vx*tt*lead, -PL+1.5, PL-1.5), dz = clamp(r.z + r.vz*tt*lead, -PW+1.5, PW-1.5);
      const L = Math.hypot(dx-c.x, dz-c.z); if(L < 5 || L > (opts.maxL||40)) return;
      if(r.isGK && !opts.allowGK) return;
      const [rax] = this.A({x:dx,z:dz}, side), gain = rax - cax;
      const open = this.laneOpen(side, c.x,c.z, dx,dz), space = Math.min(8, this.pressureOn({x:dx,z:dz,side}));
      let sc = gain*(opts.prog||.3) + Math.min(open,5)*1.1 + space*.5 - L*.09 + rnd(0,1.6);
      if(L > 24) sc -= 3;
      if(r.off) return;
      if(opts.prefer && r===opts.prefer) sc += 30;
      const prot = this.seq && this.seq.side===side && this.seq.stage===1 && r===this.seq.shooter;
      if(!prot && this.offsidePos(r, c)) sc -= 40;                                   // impedido: ninguém em sã consciência toca
      if(Math.abs(dz) > 20 && rax > -10) sc += .8;                           // abrir o jogo pelos lados
      { const sty = this.styleOf(side);                                        // o jeito do time escolher o passe
        if(sty==='posse') sc += (L < 16 ? 1.6 : -(L - 16)*.18) + Math.min(open,5)*.4 - (L > 24 ? 2 : 0);
        else if(sty==='contra') sc += gain*.22 + (L > 20 && gain > 8 ? 1.8 : 0);
        else if(sty==='ofensivo') sc += gain*.12 + (Math.abs(dz) > 18 && rax > 10 ? 1.2 : 0);
        else if(sty==='retranca') sc += (cax < -PL + 30 ? gain*.18 + (L > 22 ? 1.2 : 0) : 0); }
      if(!best || sc > best.sc) best = {r, x:dx, z:dz, L, open, sc, lofted: L>24 || open<1.6 && L>16};
    });
    return best;
  }
  /* posição de impedimento no momento do passe */
  offsidePos(r, c){
    const side = r.side, [rax] = this.A(r, side), [cax] = this.A(c, side); if(rax <= 0 || rax <= cax) return false;
    const dls = this.teams[1-side].filter(q=>!q.off).map(q=>this.A(q,side)[0]).sort((a,q)=>q-a);
    return rax > (dls[1] ?? PL) + .35;
  }
  /* só o goleiro entre ele e o gol (ninguém da linha no corredor à frente) */
  oneOnOne(c, cax, caz){
    if(cax < PL-40 || Math.abs(caz) > 24) return false;
    // ninguém da defesa entre ele e o gol (quem vem correndo atrás não conta)
    return !this.teams[1-c.side].some(q=>{ if(q.isGK || q.off) return false; const [qx, qz] = this.A(q, c.side);
      if(qx < cax + 1) return false; const t = clamp((qx - cax)/Math.max(1, PL - cax), 0, 1), lane = lerp(caz, 0, t);
      return Math.abs(qz - lane) < 4.5; });
  }
  turnoverBias(side){ return clamp((1-this.shareOf(side))*2, .55, 1.6); }
  pass(c, P, opts={}){
    const b = this.b, side = c.side, ev = this.seq && this.seq.side===side && this.seq.stage===1;
    let risk = clamp(.03 + Math.max(0, 3.2-P.open)*.11 + (P.lofted?.06:0), 0, .55) * this.turnoverBias(side) * ((c.ins && c.ins.pass) || 1) * (c.attr ? clamp(1 + (66 - (P.lofted ? (c.attr.cru*.6+c.attr.pas*.4) : c.attr.pas))/55, .55, 1.6) : 1);
    // cansaço e fase: quem está esgotado ou mal erra mais (e o passe sai torto)
    const tired = 1 - (c.ef ?? 1), fm = c.form || 0;
    risk *= 1 + tired*1.8 - fm*.25;
    if(ev) risk *= .15; if(opts.safe) risk *= .5;
    if(this.seq && this.seq.type==='shot' && this.seq.stage===0 && this.seq.side!==side && this.seq.t > 1.2) risk = Math.max(risk, .55);
    if(opts.clear) risk = .8;
    let tx = P.x, tz = P.z, to = P.r, cut = null;
    { const q = c.attr ? (c.attr.pas||60)/100 : .65, err = Math.max(0, (1 - q)*2.2 + tired*4 - fm*.8) * (ev ? .4 : 1);   // passe torto: o companheiro tem que ajustar
      if(err > .4 && !opts.clear){ tx = clamp(tx + rnd(-err, err), -PL+1, PL-1); tz = clamp(tz + rnd(-err, err), -PW+1, PW-1); } }
    if(Math.random() < risk){
      // interceptação: o adversário mais perto da linha do passe chega antes
      let best = null; this.teams[1-side].forEach(q=>{ if(q.isGK) return; const d = segD2(q.x,q.z,c.x,c.z,P.x,P.z); if(!best || d<best.d) best = {q,d}; });
      if(best && best.d < 7){ let k = clamp(((best.q.x-c.x)*(P.x-c.x)+(best.q.z-c.z)*(P.z-c.z))/(P.L*P.L), .35, .9);
        if(opts.clear) k = Math.max(k, .8);
        tx = c.x + (P.x-c.x)*k; tz = c.z + (P.z-c.z)*k; to = best.q; cut = opts.clear ? 'head' : Math.random() < .33 ? 'out' : true; }
    }
    // tabela: passe curto no campo de ataque e quem tocou dispara
    if(!cut && !opts.cross && P.L < 16 && !P.lofted && !c.isGK && this.A(c, side)[0] > -18 && Math.random() < (opts.oneTwo ?? .3)){
      const [cax, caz] = this.A(c, side); c.run = {ax: Math.min(cax+13, PL-7), az: clamp(caz + (caz>0?-4:4), -PW+3, PW-3), t:1.9}; P.r.ret = c;
    } else if(P.r) P.r.ret = null;
    b.last = side;
    // impedimento: o receptor estava adiantado na hora do toque (fora dos lances combinados pela simulação)
    const prot = this.seq && this.seq.side===side && this.seq.stage===1;
    const offs = !cut && !opts.cross && !prot && to && to.side===side && this.offsidePos(to, c);
    const L = Math.hypot(tx-c.x, tz-c.z), spd = P.lofted ? 19 : 15 + L*.22;
    Object.assign(b, {mode:'pass', from:{x:b.x, z:b.z}, tx, tz, to, t:0, dur: Math.max(.35, L/(spd*(this.wxBall||1))), h: P.lofted ? Math.min(7, 2 + L*.13) : 0, cut, cross: !!opts.cross, owner:null});
    to.tx = tx; to.tz = tz; to.urg = 1; to.waitBall = true;
    if(offs){ b.offside = true; if(this.o.onOffside) this.o.onOffside(side); }
    this.setAnim(c, P.lofted ? 'kick' : 'touch'); c.dec = 99;
  }
  decide(c, dt){
    const side = c.side, [cax, caz] = this.A(c, side), pr = this.pressureOn(c);
    const S = this.seq && this.seq.type==='shot' && this.seq.side===side && this.seq.stage===1 ? this.seq : null;
    if(c.pend){ c.pend.t -= dt; if(c.pend.t <= 0){ const q = c.pend.q; c.pend = null; this.tackle(q, c); return; } }
    if(c.feintT > 0){ c.feintT -= dt; return; }
    // direção da condução: para frente; o finalizador vai para a zona do chute
    if(S && S.origin==='penalty' && !S.fouled && cax > -10){ const [x,z] = this.Wd(side, PL-11, clamp(caz*.4, -9, 9)); c.tx = x; c.tz = z; c.urg = 1.3; c.dec = Math.max(c.dec, .4); c.rush = 1; if(cax > PL-30) return; }
    else if(S && c===S.shooter){ const fx = cax > S.boxAx - 2 ? Math.min(cax + 5, PL-8) : S.boxAx;   // já passou da zona: segue em frente, nunca volta
      const [x,z] = this.Wd(side, fx, cax > S.boxAx - 2 ? clamp(caz*.7, -12, 12) : S.boxAz); c.tx = x; c.tz = z; c.urg = .95; }
    else { const g = this.Wd(side, Math.min(cax+9, PL-4), caz*.85); c.tx = g[0]; c.tz = g[1]; c.urg = pr < 3 ? .95 : .78; }
    // cara a cara com o goleiro: vai para o gol e finaliza (nunca para e volta)
    const oo = !c.isGK && !this.pfoul && !(S && S.origin==='penalty') && !(this.seq && this.seq.free) && this.oneOnOne(c, cax, caz);
    if(oo){ const [gx, gz] = this.Wd(side, PL-6, clamp(caz*.35, -4, 4)); c.tx = gx; c.tz = gz; c.urg = 1.25; c.rush = 1;
      if(cax > PL-17 || (cax > PL-24 && c.dec < -1.2)){
        if(S){ S.shooter = c; this.shoot(c, S); }
        else { const F = {ev:{goal:false, apply:null, side}, type:'shot', side, stage:1, t:0, shooter:c, origin:'open', free:true}; this.seqSaved = this.seq || null; this.seq = F; this.shoot(c, F); }   // finalização só no campo (goleiro defende ou vai para fora)
        return; }
      c.dec = Math.min(c.dec, .25) - dt; return; }
    c.dec -= dt; if(c.dec > 0) return;
    c.dec = rnd(.45, 1.0);
    // devolve a tabela
    if(c.ret && c.ret.run && !c.ret.off){ const mate = c.ret; c.ret = null;
      const P = this.bestPass(c, {prefer:mate, lead:.9, maxL:26}); if(P && P.r===mate && P.open > 1.2){ this.pass(c, P, {oneTwo:0}); return; } }
    if(S) return this.decideAttack(c, S, cax, caz, pr);
    // sem lance da simulação na frente: cruza da ponta (a zaga corta), trava no defensor ou recicla a posse
    if(cax > PL-24 && !c.isGK){
      if(Math.abs(caz) > 14 && Math.random() < .55){ const tgt = this.teams[side].filter(r=>!r.off && r!==c && this.A(r,side)[0] > PL-20)[0];
        if(tgt){ const L = Math.hypot(tgt.x-c.x, tgt.z-c.z); this.pass(c, {r:tgt, x:tgt.x, z:tgt.z, L, open:.5, lofted:true}, {cross:true, clear:true}); return; } }
      if(Math.abs(caz) < 16 && Math.random() < .35 && this.blockToCorner(c)) return;
      const P = this.bestPass(c, {prog:-.15, maxL:26}); if(P){ this.pass(c, P, {safe:true}); return; }
    }
    // finta: atacante pressionado tenta passar pelo marcador
    if(pr < 2.6 && ['att','mid'].includes(c.grp) && cax > -15 && Math.random() < .3) return this.feint(c);
    // segue conduzindo se tem espaço
    if(pr > 7 && cax < PL-25 && Math.random() < .3){ c.dec = rnd(.3,.6); return; }
    // de vez em quando inverte o jogo para o outro lado
    if(cax > -25 && cax < 20 && pr > 3 && Math.random() < .07){
      const far = this.teams[side].filter(r=>!r.off && !r.isGK && Math.sign(this.A(r,side)[1]) === -Math.sign(caz||1) && Math.abs(this.A(r,side)[1]) > 16)
        .sort((a,q)=>this.pressureOn(q)-this.pressureOn(a))[0];
      if(far && this.pressureOn(far) > 6){ const L = Math.hypot(far.x-c.x, far.z-c.z); this.pass(c, {r:far, x:far.x+far.vx*.6, z:far.z+far.vz*.6, L, open:5, lofted:true}); return; }
    }
    const P = this.bestPass(c, {prog: cax < -20 ? .15 : .32, maxL: cax < -25 ? 30 : 24});
    if(P) this.pass(c, P);
  }
  decideAttack(c, S, cax, caz, pr){
    const sh = S.shooter, [sax, saz] = this.A(sh, c.side);
    if(c!==sh && cax > PL-18 && Math.abs(caz) < 16 && pr > 1.2){ S.shooter = c; this.shoot(c, S); return; }   // entrou na área com ângulo: chuta
    // quem tem a bola está bem mais perto do gol que o finalizador combinado: ele assume (não recua para entregar)
    if(c!==sh && cax > PL-30 && cax > sax + 5 && pr > 2){ S.shooter = c; S.minAx = Math.min(S.minAx, PL-17); S.boxAx = Math.max(cax + 3, PL-14); S.boxAz = clamp(caz*.5, -8, 8); c.dec = .2; return; }
    if(c===sh){
      // finaliza quando chega na zona combinada (área, entrada da área ou de longe)
      if(cax >= S.minAx || (cax > PL-17 && Math.abs(caz) < 14)){ this.shoot(c, S); return; }
      // longe da zona: toca e se infiltra (tabela); perto: conduz até lá
      if((cax < S.minAx - 14 || pr < 2.2) && Math.random() < .7){ const P = this.bestPass(c, {prog:.6, maxL:22}); if(P){ this.pass(c, P, {safe:true, oneTwo:.95}); return; } }
      c.dec = .2; return;
    }
    const near = Math.hypot(sax - S.boxAx, saz - S.boxAz) < 8 || sax >= S.minAx - 3;
    // cruzamento da ponta para quem chega na área
    if(near && S.zone==='box' && Math.abs(caz) > 15 && cax > PL-30){ const P = this.bestPass(c, {prefer:sh, lead:.8, maxL:40}); if(P && P.r===sh){ P.lofted = true; this.pass(c, P, {cross:true}); this.b.h = 3.6; return; } }
    if(near || S.t > 4){ const P = this.bestPass(c, {prefer:sh, lead:.8, maxL: S.t > 4 ? 32 : 28}); if(P && P.r===sh && P.open > .8){ this.pass(c, P, {safe:true}); return; } }
    // ainda montando: conduz se tem espaço, senão toca curto para frente (às vezes tabela)
    if((pr > 6 || (S.t > 5 && pr > 3)) && cax < PL-30 && Math.random() < .6){ c.dec = .35; return; }
    if(Math.hypot(sh.x-c.x, sh.z-c.z) > 30){ const fwd = this.teams[c.side].filter(r=>r!==c && !r.off && !r.isGK && this.A(r,c.side)[0] > cax + 6 && !this.offsidePos(r, c) && this.laneOpen(c.side, c.x, c.z, r.x, r.z) > 1.4)
        .sort((a,q)=>this.A(q,c.side)[0]-this.A(a,c.side)[0])[0];
      if(fwd){ const L = Math.hypot(fwd.x-c.x, fwd.z-c.z); this.pass(c, {r:fwd, x:fwd.x+fwd.vx*.4, z:fwd.z+fwd.vz*.4, L, open:3, lofted: L > 24}, {safe:true}); return; } }
    const P = this.bestPass(c, {prog:.8, maxL:24}); if(P && this.A(P,c.side)[0] > cax - 6) this.pass(c, P, {safe:true, oneTwo:.4});
  }
  feint(c){
    const side = c.side, def = this.teams[1-side].reduce((m,q)=>{ const d = Math.hypot(q.x-c.x,q.z-c.z); return d < m.d ? {q,d} : m; }, {q:null,d:99}).q;
    const sideStep = (Math.random()<.5?-1:1)*3.2, [cax, caz] = this.A(c, side), [x, z] = this.Wd(side, cax+3.5, clamp(caz+sideStep, -PW+2, PW-2));
    c.tx = x; c.tz = z; c.urg = 1; c.dec = .55; c.feintT = .5; this.setAnim(c, 'touch');
    if(!def || Math.hypot(def.x-c.x, def.z-c.z) > 3) return;
    if(Math.random() < .38*this.turnoverBias(side)*duel(def, c)) c.pend = {q:def, t:.28};
    else { def.stun = .9; this.setAnim(def, 'beaten'); }
  }
  // a cada 0,25 s quem pressiona de perto pode roubar a bola
  tryTackle(){
    const c = this.owner(); if(!c || c.stun>0 || this.restart || c.isGK) return;
    if(this.seq && this.seq.origin==='penalty' && this.seq.side===c.side && this.seq.stage===1) return;   // o lance do pênalti: ele vai até a área e só para na falta
    const side = c.side, S = this.seq && this.seq.side===side && this.seq.stage===1;
    const forced = this.seq && this.seq.stage===0 && this.seq.side!==side && this.seq.t > 1;
    const pr = this.teams[1-side].filter(q=>!q.isGK && q.stun<=0 && !q.off).map(q=>({q, d:Math.hypot(q.x-c.x, q.z-c.z)})).sort((a,b)=>a.d-b.d)[0];
    if(!pr || pr.d > 2.1) return;
    if(forced || Math.random() < .1*this.turnoverBias(side)*(S ? .1 : 1)*duel(pr.q, c)) this.tackle(pr.q, c);
  }
  tackle(t, c){
    c.feintT = 0; c.pend = null;
    this.setAnim(t, 'tackle'); c.stun = .55; this.setAnim(c, 'beaten');
    // perto da lateral, o desarme às vezes manda a bola para fora
    if(Math.abs(c.z) > 21 && Math.random() < .3){ const b = this.b; Object.assign(b, {mode:'loose', owner:null, vx:rnd(-2,2), vz:(c.z>0?1:-1)*((PW-Math.abs(c.z))*1.15+4), last:t.side, noPick:.9}); this.carrier = null; return; }
    const b = this.b, d = Math.hypot(t.x-b.x, t.z-b.z);
    if(d > 1.3){ Object.assign(b, {mode:'loose', owner:null, vx:(t.x-b.x)*2.4, vz:(t.z-b.z)*2.4, last:t.side, noPick:.12}); this.carrier = null; t.tx = b.x; t.tz = b.z; return; }
    this.giveBall(t); t.dec = rnd(.3,.6);
  }

  /* ---------- lances sorteados pela simulação ---------- */
  startSeq(ev){
    const S = {ev, type: ev.type || 'shot', side: ev.side, stage: 0, t: 0};
    if(S.type==='shot'){
      const T = this.teams[ev.side].filter(p=>!p.off);
      let sh = T.find(p=>p.idx===ev.shooter && !p.isGK);
      if(!sh) sh = T.filter(p=>!p.isGK).sort((a,c)=>c.d-a.d)[0];
      S.shooter = sh; S.origin = ev.origin || 'open';
      const r = Math.random();
      S.zone = S.origin==='corner' ? 'box' : r < .6 ? 'box' : r < .88 ? 'edge' : 'long';
      if(sh.grp==='def' && S.origin==='open') S.zone = r < .5 ? 'edge' : 'long';
      const Z = {box:[rnd(7,12), rnd(-7,7)], edge:[rnd(17,21), rnd(-9,9)], long:[rnd(24,28), rnd(-8,8)]}[S.zone];
      S.boxAx = PL - Z[0]; S.boxAz = Z[1]; S.minAx = PL - (S.zone==='box' ? 15 : S.zone==='edge' ? 22.5 : 29.5);
      if(this.possSide()===ev.side && this.owner()) S.stage = 1;
    }
    this.seq = S;
  }
  shoot(c, S, o={}){
    const b = this.b, dir = c.side===0?1:-1, r0 = Math.random(), r = S.forced ? r0 : Math.min(.999, r0 + (1 - (c.ef ?? 1))*.5 - (c.form||0)*.1), ev = S.ev;   // cansado ou em má fase manda mais para fora
    let kind, tz, ty;
    if(ev.goal){ kind = 'goal'; const corner = Math.random()<.7; tz = corner ? pick([-1,1])*rnd(2,3.2) : rnd(-1.4,1.4); ty = corner ? pick([rnd(.25,.7), rnd(1.5,2.1)]) : rnd(.4,1.5); }
    else if(r<.42){ kind = 'save'; tz = rnd(-2.6,2.6); ty = rnd(.3,1.9); }
    else if(r<.68){ kind = 'wide'; tz = pick([-1,1])*rnd(4.4,7.5); ty = rnd(.2,1.4); }
    else if(r<.84){ kind = 'over'; tz = rnd(-3,3); ty = rnd(3,4.4); }
    else { kind = 'post'; tz = pick([-1,1])*3.6; ty = rnd(.5,2); }
    const gx = dir*(PL + (kind==='wide'||kind==='over' ? 3 : kind==='save' ? -.7 : kind==='post' ? 0 : 1.2));
    const L = Math.hypot(gx-c.x, tz-c.z), head = b.y > 1.2;
    Object.assign(b, {mode:'shot', cv:null, from:{x:b.x, z:b.z}, tx:gx, tz, ty, t:0, dur: L/(head ? 15 : o.arc ? 21 : rnd(24,30)), kind, owner:null, by:c, h:0, arc:o.arc||0, last:c.side});
    S.stage = 1.5; S.kind = kind;
    this.setAnim(c, head ? 'header' : 'shoot');
    const gk = this.gkOf(1-c.side);
    if(gk && (kind==='save' || kind==='goal' && Math.random()<.75 || kind==='post' && Math.random()<.5)){
      gk.dive = {z: kind==='save' ? tz : lerp(gk.z, tz, .55), at: Math.max(0, b.dur - .42)};
    }
  }
  /* ---------- bola parada ---------- */
  pickTaker(){
    const R = this.restart, b = this.b, T = this.teams[R.side].filter(p=>!p.off && !p.isGK);
    if(R.shooter && !R.shooter.off){ R.taker = R.shooter; return; }
    if(R.type==='corner'){ R.taker = T.filter(p=>p.grp!=='def' || p.role!=='ZAG').sort((a,c)=>Math.hypot(a.x-b.x,a.z-b.z)-Math.hypot(c.x-b.x,c.z-b.z))[0]; return; }
    R.taker = T.sort((a,c)=>Math.hypot(a.x-b.x,a.z-b.z)-Math.hypot(c.x-b.x,c.z-b.z))[0];
  }
  setRestart(type, side, x, z, extra={}){
    const b = this.b; b.mode = 'dead'; b.owner = null; b.x = x; b.z = z; b.y = 0; b.vx = b.vz = 0;
    this.restart = {type, side, x, z, t:0, ...extra}; this.lastSide = side; this.stopN = (this.stopN||0) + 1;
    if(type!=='penalty') setTimeout(()=>this.ballOut(), 0);
    this.players.forEach(p=>{ p.waitBall = false; p.ret = null; p.run = null; });
    const label = {throw:'LATERAL', corner:'ESCANTEIO', freekick: extra.offside ? 'IMPEDIMENTO' : 'FALTA', penalty:'PÊNALTI', goalkick:'TIRO DE META'}[type];
    if(label) this.whistle = {text:label, t:0, x, z};
    if(type==='corner' && this.o.onCorner) this.o.onCorner(side);
    this.tick = 0;
  }
  // falta: o adversário mais próximo de quem sofreu comete; a simulação diz se tem cartão
  foulOn(victim, opts={}){
    const side = victim.side;
    const F = opts.fouler && !opts.fouler.off ? opts.fouler : this.teams[1-side].filter(p=>!p.isGK && !p.off).sort((a,c)=>Math.hypot(a.x-victim.x,a.z-victim.z)-Math.hypot(c.x-victim.x,c.z-victim.z))[0];
    if(!F) return;
    this.setAnim(victim, 'beaten'); victim.stun = .8; this.setAnim(F, 'tackle');
    let card = opts.card || null, review = null;
    // VAR: alguns vermelhos (e raros amarelos) são revisados no vídeo antes de valer
    if(opts.apply && card && this.o.onVar){ if(card==='r' && Math.random() < .35) review = Math.random() < .45 ? 'y' : 'r';
      else if(card==='y' && Math.random() < .06) review = Math.random() < .45 ? 'r' : 'y'; }
    if(opts.apply && !review){ const res = opts.apply(F.idx); if(res) card = res; }
    let [ax, az] = this.A(victim, side);
    if(opts.pen){ ax = PL-11; az = 0; } else if(ax > PL-16.5 && Math.abs(az) < 20.2) ax = PL-16.8;   // falta na entrada da área (o contato foi fora)
    const [x, z] = this.Wd(side, clamp(ax, -PL+1, PL-1), clamp(az, -PW+.6, PW-.6));
    this.setRestart(opts.pen ? 'penalty' : 'freekick', side, x, z, {shooter: opts.shooter, direct: !!opts.direct, wait: card ? 3 : (opts.pen || opts.direct) ? 1.8 : .9, fouler:F, card: review ? null : card});
    if(review){ const vis = {p:F, c:card, then:null, t:0}; this.cards.push(vis); this.highlight('card', {p:F, card});
      this.varCk = {kind:'card', F, from:card, to:review, apply:opts.apply, R:this.restart, vis, side:F.side, delay:.3}; return; }
    if(card){ this.cards.push({p:F, c: card==='2y' ? 'y' : card, then: card==='2y' ? 'r' : null, t:0}); this.highlight('card', {p:F, card}); }
  }
  // falta com disputa: o defensor mais próximo corre até quem sofre e só então dá o bote
  startFoul(victim, opts={}){
    if(this.pfoul) return;
    const side = victim.side;
    const F = this.teams[1-side].filter(p=>!p.isGK && !p.off).sort((a,c)=>Math.hypot(a.x-victim.x,a.z-victim.z)-Math.hypot(c.x-victim.x,c.z-victim.z))[0];
    if(!F){ this.foulOn(victim, opts); return; }
    // pênalti: o bote é dentro da área; se precisar, quem sofre ainda dá dois passos para dentro
    this.pfoul = {F, V:victim, opts, t:0};
    victim.dec = 99;
  }
  stepFoul(dt){
    const P = this.pfoul, F = P.F, V = P.V; P.t += dt;
    if(F.off || V.off){ this.pfoul = null; return; }
    // a falta só é marcada no contato, onde ele acontece: dentro da área é pênalti, fora é falta
    const [vax, vaz] = this.A(V, V.side), inArea = vax > PL-16.3 && Math.abs(vaz) < 20;
    if(P.opts.pen){ if(!inArea){ const [x,z] = this.Wd(V.side, PL-11, clamp(vaz*.4, -8, 8)); V.tx = x; V.tz = z; V.urg = P.t > 6 ? .7 : 1; } }   // quem sofre o pênalti entra na área
    else if(vax > PL-21){ const [x,z] = this.Wd(V.side, Math.min(vax, PL-19.5), clamp(vaz, -PW+1, PW-1)); V.tx = x; V.tz = z; V.urg = .7; }   // falta comum: o lance acontece antes da área
    // o defensor corre no corpo (mira um pouco à frente de quem conduz) e acelera com o tempo
    F.tx = V.x + (V.vx||0)*.25; F.tz = V.z + (V.vz||0)*.25; F.urg = P.t > 4 ? 1.6 : 1.3; F.job = null;
    if(P.t > 6 && !P.swap){ P.swap = 1; const nf = this.teams[1-V.side].filter(p=>!p.isGK && !p.off && p!==F).sort((a,c)=>Math.hypot(a.x-V.x,a.z-V.z)-Math.hypot(c.x-V.x,c.z-V.z))[0];
      if(nf && Math.hypot(nf.x-V.x, nf.z-V.z) < Math.hypot(F.x-V.x, F.z-V.z) - 2){ P.F = nf; return; } }
    if(!P.opts.pen && inArea){ if(P.t > 7){ this.pfoul = null; V.dec = .4; } return; }   // entrou na área sem falta: o lance segue limpo
    if(P.opts.pen && !inArea && P.t < 14) return;
    const dd = Math.hypot(F.x-V.x, F.z-V.z);
    if(dd < 1.5 || P.t > 16){
      if(P.t > 16 && dd >= 1.5){ F.x = V.x - (V.vx||0)*.1 - .9; F.z = V.z; }   // segurança: nunca trava o jogo
      this.pfoul = null; V.dec = .5;
      // o lugar do contato decide: pênalti dentro da área, falta fora (mantém o resultado do lance)
      const pen = inArea;
      this.foulOn(V, {...P.opts, pen, direct: P.opts.direct || (pen !== !!P.opts.pen && !!P.opts.shooter), fouler:P.F});
      this.bump = {x:V.x, z:V.z, t:0};
    }
  }
  // destaque na tela: pausa curta (tempo real) para a pessoa ver o cartão ou a troca
  highlight(kind, data){ this.hold = Math.max(this.hold||0, kind==='card' ? 2 : 1.35); if(this.o.onHighlight) this.o.onHighlight(kind, data); }
  // a bola saiu (lateral, escanteio, tiro de meta, falta): momento de fazer as trocas pendentes
  // troca em andamento que já passou da placa: nova troca não entra junto, espera a próxima bola parada
  // troca nova não entra se já houve (ou está passando da placa) uma troca nesta mesma parada: espera a próxima bola parada
  subLate(){ const L = this.subCers||[]; if(L.some(C=>C.t > C.T0 + .3)) return true; return !L.length && !this._subBatch && this.restart && this.cerStop != null && this.cerStop === (this.stopN||0); }
  deferSubs(){ this._waitNext = this.stopN || 0; }
  ballOut(){
    if(this._waitNext != null && this._waitNext === (this.stopN || 0)) return;   // a troca adiada só entra na próxima parada
    this._waitNext = null;
    const midCer = this.restart && (this.subCers||[]).length && !this.subLate() && !this.fadeDir && !(this.fade > 0) && !this.celebrate && !this.varCk && !this.pendingVar;   // pedida ainda na placa: entra junto
    if(this.restart && this.subLate() && this.onBallOut){ this.deferSubs(); return; }
    if(!midCer && (this.fadeDir || this.fade > 0 || this.celebrate || this.varCk || this.pendingVar || this.hold > 0 || (this.restart && this.restart.t < 1.7))){ clearTimeout(this._boT); this._boT = setTimeout(()=>{ this._boT = null; this.ballOut(); }, 150); return; }
    const f = this.onBallOut; if(f){ this.onBallOut = null; f(); } }
  /* lesão: o jogo para, ele é atendido fora do campo e depois volta ou sai */
  stepInjury(S, dt){
    const b = this.b, ev = S.ev;
    if(S.stage===0){
      if((b.mode==='shot' || this.pfoul) && S.t < 6) return;
      const V = this.teams[ev.side].find(p=>p.idx===ev.idx && !p.off);
      if(!V){ if(ev.apply) ev.apply(); return this.endSeq(); }
      S.victim = V; S.stage = 1; S.t = 0;
      // bola parada com o time que estava com ela; reinício depois do atendimento
      const own = this.owner(), ps = own ? own.side : (this.lastSide ?? ev.side);
      let [ax, az] = this.A({x:b.x, z:b.z}, ps); if(ax > PL-16.5 && Math.abs(az) < 20.2) ax = PL-18;
      const [x, z] = this.Wd(ps, clamp(ax, -PL+3, PL-3), clamp(az, -PW+1, PW-1));
      this.setRestart('freekick', ps, x, z, {wait: 4.2});
      this.whistle = {text:'ATENDIMENTO', t:0, x:V.x, z:V.z};
      this.setAnim(V, 'beaten'); V.stun = 1.4;
      V.off = true; V.med = true; V.job = null;
      // sai de campo andando (no ritmo da substituição); o jogo só recomeça com ele fora
      const to = [V.x, (V.z>0?1:-1)*(PW+1.8)], dur = clamp(Math.abs(to[1]-V.z)/5.5, 2, 5.5);
      this.medWalk = {p:V, from:[V.x, V.z], to, t:-1.4, dur}; V.x = to[0]; V.z = to[1]; V.tx = to[0]; V.tz = to[1]; V.vx = V.vz = 0;
      this.highlight('inj', {p:V}); this.hold = Math.max(this.hold||0, dur + 1.6);
      return;
    }
    if(S.stage===1 && S.t > 1.2){
      S.stage = 2; const V = S.victim;
      if(ev.apply) ev.apply();
      if(!ev.out){ V.off = false; V.med = false; V.urg = .8; this.highlight('injok', {p:V}); }
      else this.highlight('injout', {p:V, sub: !!ev.canSub});
      return this.endSeq();
    }
  }
  // lesionado sem substituição possível: deixa o campo de vez
  injuredOut(side, idx){ const p = this.teams[side].find(q=>q.idx===idx); if(p){ p.med = false; this.sendOff(p); } }
  sendOff(p){ p.off = true; p.job = null; p.tx = p.x; p.tz = (p.z>0?1:-1)*(PW+5); p.urg = .5; p.anim = 'sad'; p.at = 0; this.rec = []; }
  // encerra trocas presas: quem sai some, quem entra já está em campo
  endSubCers(){ (this.subCers||[]).forEach(C=>{ try { (C.items||[]).forEach(it=>{ ['p','inn','out','pin','pout'].forEach(k=>{ const q = it[k]; if(q && typeof q==='object' && 'hidden' in q) q.hidden = false; }); }); } catch(e){} });
    this.subCers = []; this._subBatch = null; this.hold = 0; this.players.forEach(p=>{ if(!p.off) p.hidden = false; }); }
  /* vigia de travamento: se a bola e todos os jogadores ficam parados por alguns segundos fora de uma pausa de verdade, o jogo segue */
  watchStall(dt){
    // conta só a bola: um jogador andando sozinho (cobrador que nunca chega, goleiro balançando) não segura mais o vigia
    const b = this.b, cer = this.subCers && this.subCers.length, inj = this.seq && this.seq.type==='injury';
    const busyish = this.intro || this.celebrate || this.ui || this.varCk || this.pendingVar || this.replay || this.fadeDir || this.entering || (this.hold > 0 && !cer);
    const key = Math.round(b.x*4) + ',' + Math.round(b.z*4);
    if(busyish || key !== this._stK){ this._stK = key; this._stT = 0; return; }
    this._stT = (this._stT||0) + dt;
    const waitSubs = this.restart && (this.onBallOut || this._subBatch);   // bola parada esperando trocas: tem prazo próprio (até ~18 s)
    if(this._stT < (cer || inj || waitSubs ? 22 : 9)) return;
    this._stT = 0; console.warn('[campo] destravando lance parado');
    try { if(this.seq && this.seq.stage < 2) this.applyEv(); } catch(e){}
    const pend = this.onBallOut; this.onBallOut = null; this._waitNext = null;
    this.seq = null; this.restart = null; this.pfoul = null; this.endSubCers(); this.hold = 0;
    if(pend){ try { pend(); } catch(e){} }   // troca que esperava a bola parar: entra agora, não se perde
    this.players.forEach(p=>{ if(p.off) return; p.job = null; p.stun = 0; p.urg = 0; });
    b.x = clamp(b.x, -PL+2, PL-2); b.z = clamp(b.z, -PW+2, PW-2); b.y = 0; b.h = 0;
    const side = this.lastSide ?? 0, near = this.teams[side].filter(p=>!p.off && !p.hidden).sort((a,c)=>Math.hypot(a.x-b.x, a.z-b.z) - Math.hypot(c.x-b.x, c.z-b.z))[0];
    if(near){ near.x = b.x - (side===0?.6:-.6); near.z = b.z; this.giveBall(near); }
  }
  /* volta do intervalo: só quem entra corre da lateral até a posição; o resto espera na saída de bola */
  halfEnter(list, delay, done){
    const items = [], used = new Set(this.players.map(q=>q.side+'_'+q.num));
    list.forEach((o,k)=>{ const p = this.teams[o.side].find(q=>q.idx===o.idx); if(!p) return;
      this.setName(o.side, o.idx, o.name); let n = 12 + Math.floor(Math.random()*14); while(used.has(o.side+'_'+n)) n++; used.add(o.side+'_'+n); p.num = n;
      Object.assign(p, {off:false, hidden:false, med:false, red:false, stun:0, job:null});
      const kk = items.filter(it=>it.p.side===o.side).length, from = [(o.side===0?-1:1)*(4 + kk*3.2), PW+3.5];
      items.push({p, from, to:[p.x, p.z]}); p.x = from[0]; p.z = from[1]; p.entering = true; });
    const far = items.length ? Math.max(...items.map(it=>Math.hypot(it.to[0]-it.from[0], it.to[1]-it.from[1]))) : 0;
    this.entering = {t:-delay, T: items.length ? clamp(far/8, 1.8, 4.2) : 0, items, done};
  }
  stepEntering(dt){
    const E = this.entering; E.t += dt; if(E.t < 0) return;
    const k = clamp(E.t/Math.max(.01, E.T), 0, 1), e = k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2;
    E.items.forEach(it=>{ const p = it.p, nx = lerp(it.from[0], it.to[0], e), nz = lerp(it.from[1], it.to[1], e);
      p.vx = dt ? (nx-p.x)/dt : 0; p.vz = dt ? (nz-p.z)/dt : 0; p.x = nx; p.z = nz; p.anim = 'run'; });
    if(E.t >= E.T){ E.items.forEach(it=>{ const p = it.p; p.vx = p.vz = 0; p.x = it.to[0]; p.z = it.to[1]; p.entering = false; }); this.entering = null; if(E.done) E.done(); }
  }
  stepRestart(dt){
    const R = this.restart; R.t += dt; const b = this.b, S = this.seq;
    if(this.onBallOut && this._waitNext == null && !this._boT && R.t > 1.7){ this._boT = setTimeout(()=>{ this._boT = null; this.ballOut(); }, 0); }   // troca pedida com a bola já parada: dispara agora (antes ficava esperando para sempre)
    if((this.onBallOut && this._waitNext == null) || this._subBatch || (this.subCers && this.subCers.length)){ if(R.t > 14){ this.onBallOut = null; this._subBatch = null; if(R.t > 18) this.endSubCers(); } return; }   // trocas pendentes: a bola só volta a rolar depois delas
    if(R.type==='goalkick'){
      const gk = this.gkOf(R.side); if(!gk){ this.restart = null; return; }
      const [x,z] = this.Wd(R.side, -PL+5.5, gk.z>0?6:-6);
      if(R.t < .2){ b.mode = 'dead'; R.bx = x; R.bz = z; }
      b.x = lerp(b.x, R.bx, Math.min(1,dt*4)); b.z = lerp(b.z, R.bz, Math.min(1,dt*4)); b.y = 0;
      gk.tx = x - (R.side===0?1:-1)*.8; gk.tz = z; gk.urg = .7;
      if(R.t > 1.3 && (Math.hypot(gk.x-b.x, gk.z-b.z) < 2.7 || R.t > 5)){
        this.restart = null; this.giveBall(gk);
        const P = this.bestPass(gk, {maxL: Math.random()<.5 ? 24 : 55, prog:.4}); if(P){ P.lofted = P.L>24; this.pass(gk, P, {safe:true}); }
      }
      return;
    }
    if(R.type==='gkhold'){
      if(R.t > 1.1){ this.restart = null; const P = this.bestPass(R.p, {maxL:35, prog:.1}); if(P) this.pass(R.p, P, {safe:true}); }
      return;
    }
    // cartão: vermelho tira o jogador de campo
    if(R.card && !R.cardDone && R.t > 1.6){ R.cardDone = true; if(R.card==='r' || R.card==='2y'){ R.fouler.red = true; this.sendOff(R.fouler); } }
    let tk = R.taker;
    if(!tk || tk.off){   // cobrador expulso ou substituído: o mais perto da bola cobra
      tk = this.teams[R.side].filter(p=>!p.off && !p.isGK && !p.hidden).sort((a,c)=>Math.hypot(a.x-b.x, a.z-b.z) - Math.hypot(c.x-b.x, c.z-b.z))[0] || this.gkOf(R.side);
      R.taker = tk || null; if(!tk){ this.restart = null; return; } }
    if(R.t > 6 && Math.hypot(tk.x - b.x, tk.z - b.z) > 2.7){        // cobrador longe: o mais perto bate
      const nt = this.teams[R.side].filter(p=>!p.off && !p.isGK).sort((a,c)=>Math.hypot(a.x-b.x,a.z-b.z)-Math.hypot(c.x-b.x,c.z-b.z))[0];
      if(nt && nt!==tk){ R.taker = nt; if(S && S.type==='shot' && S.side===R.side) S.shooter = nt; R.t = Math.max(0, (R.wait||1.3) - .6); return; }
    }
    const near = Math.hypot(tk.x - b.x, tk.z - b.z) < 2.7;
    if(!near){ tk.urg = Math.max(tk.urg||0, R.t > 3 ? 1.2 : .9); if(R.t > 9){ R.taker = null; R.t = Math.max(0, (R.wait||1.3) - .4); } return; }   // espera o cobrador chegar à bola
    const ready = R.t > (R.wait || 1.3);
    if(!ready) return;
    const shotSeq = S && S.type==='shot' && S.stage===1 && S.side===R.side ? S : null;
    this.restart = null; this.whistle = null;
    b.mode = 'held'; b.owner = tk; this.giveBall(tk);
    if(R.type==='penalty' && shotSeq){ this.shoot(tk, shotSeq); return; }
    if(R.type==='freekick' && R.direct && shotSeq){ this.shoot(tk, shotSeq, {arc:2.4}); return; }
    if(R.type==='corner'){
      const box = this.teams[R.side].filter(p=>!p.off && p!==tk && this.A(p,R.side)[0] > PL-17);
      const tgt = shotSeq && box.includes(shotSeq.shooter) ? shotSeq.shooter : pick(box.length ? box : this.teams[R.side].filter(p=>p!==tk && !p.off));
      const L = Math.hypot(tgt.x-b.x, tgt.z-b.z);
      if(shotSeq && tgt===shotSeq.shooter){ this.pass(tk, {r:tgt, x:tgt.x, z:tgt.z, L, open:5, lofted:true}, {cross:true}); this.b.h = 4.2; this.b.cut = null; this.b.to = tgt; this.b.tx = tgt.x; this.b.tz = tgt.z; }
      else { this.pass(tk, {r:tgt, x:tgt.x, z:tgt.z, L, open:.5, lofted:true}, {cross:true, clear:true}); }
      return;
    }
    if(R.type==='throw'){ const P = this.bestPass(tk, {maxL:20, prog:.25}); if(P){ P.lofted = true; this.pass(tk, P, {safe:true}); this.b.h = Math.min(this.b.h, 2.2); } return; }
    // falta indireta / impedimento: toque curto ou bola na área
    const [ax, az] = this.A(b, R.side);
    if(!R.offside && ax > PL-35 && Math.abs(az) > 12){
      const box = this.teams[R.side].filter(p=>!p.off && p!==tk && this.A(p,R.side)[0] > PL-18);
      if(box.length){ const t = pick(box), L = Math.hypot(t.x-b.x, t.z-b.z); this.pass(tk, {r:t, x:t.x, z:t.z, L, open:.5, lofted:true}, {cross:true, clear:true}); return; }
    }
    const P = this.bestPass(tk, {maxL:22, prog:.2}); if(P) this.pass(tk, P, {safe:true});
  }
  /* cada tipo de lance espera a situação certa para acontecer */
  stepSeq(S, dt){
    const own = this.owner(), b = this.b;
    const mine = own && own.side===S.side, [oax, oaz] = own ? this.A(own, own.side) : [0,0];
    if(S.type==='foul'){
      if(b.mode==='shot') return;
      // falta acontece no lance: em quem conduz, com um adversário perto; sem isso, entra só na súmula
      const inArea = mine && oax > PL-19 && Math.abs(oaz) < 22;               // na área (ou colado nela) a falta seria pênalti: espera sair
      const victim = mine && !own.isGK && !inArea && this.pressureOn(own) < 4.5 ? own : null;
      if(!victim){ if(S.t > 14){ QUIET_EV = true; try { if(S.ev.apply) S.ev.apply(null); } finally { QUIET_EV = false; } this.endSeq(); } return; }
      this.startFoul(victim, {apply: S.ev.apply, card: S.ev.card}); S.stage = 2; this.endSeq(); return;
    }
    if(S.type==='injury') return this.stepInjury(S, dt);
    if(S.type==='offside'){
      if(mine && S.stage===0){
        // penúltimo defensor (o goleiro costuma ser o último)
        const defs = this.teams[1-S.side].filter(p=>!p.off).map(p=>this.A(p,S.side)[0]).sort((a,c)=>c-a);
        const line = defs[1] ?? 0, ballAx = oax;
        const run = this.teams[S.side].filter(p=>!p.off && p!==own && !p.isGK).filter(p=>{ const ax = this.A(p,S.side)[0]; return ax > 0 && ax > line + .4 && ax > ballAx + .4; })
          .sort((a,c)=>this.A(c,S.side)[0]-this.A(a,S.side)[0])[0];
        // ninguém adiantado ainda: o atacante mais avançado arrisca a corrida nas costas da zaga (e sai cedo demais)
        if(!run && S.t > .6){ const fw = this.teams[S.side].filter(p=>!p.off && p!==own && !p.isGK).sort((a,c)=>this.A(c,S.side)[0]-this.A(a,S.side)[0])[0];
          if(fw && !fw.offRun) fw.offRun = {ax: Math.min(line + 3.5, PL-6), az: clamp(this.A(fw,S.side)[1], -16, 16)}; }
        if(run){ this.teams[S.side].forEach(p=>{ p.offRun = null; }); const [rx, rz] = this.Wd(S.side, Math.min(this.A(run,S.side)[0]+4, PL-8), this.A(run,S.side)[1]);
          this.pass(own, {r:run, x:rx, z:rz, L:Math.hypot(rx-own.x, rz-own.z), open:5, lofted:false}); b.offside = true; b.cut = null; b.to = run; b.tx = rx; b.tz = rz; S.stage = 1; }
      }
      if(S.t > 10 && S.stage===0){ this.teams[S.side].forEach(p=>{ p.offRun = null; }); this.endSeq(); }   // não deu: não houve impedimento
      return;
    }
    if(S.type==='corner'){
      if(S.stage===0 && mine && oax > PL-38 && this.blockToCorner(own)) S.stage = 1;   // chute/cruzamento travado por um defensor
      if(S.t > 9 && S.stage===0) this.endSeq();
      if(S.stage===1 && S.t > 14) this.endSeq();
      return;
    }
    // finalização
    if(S.t > 16 && !S.ev.goal && S.origin!=='penalty' && S.stage < 1.5){ this.applyEv(); this.endSeq(); return; }   // lance que não sai: fica só na súmula
    if(S.stage===0){
      if(mine){ S.stage = 1; if(!S.relost) S.t = 0; }
      else if(S.t > 2.6 && !S.relost){ S.stage = 1; S.t = 0; }
      return;
    }
    if(S.stage!==1) return;
    if(this.possSide()!==S.side){ S.lost = (S.lost||0) + dt; if(S.lost > 1.2){ S.stage = 0; S.relost = true; S.t = Math.max(S.t, 1.1); S.lost = 0; } return; } else S.lost = 0;
    if(S.fouled) return;                                              // já virou bola parada
    // pênalti: só quando quem tem a bola já está dentro da área; até lá ele conduz para lá
    if(mine && S.origin==='penalty' && oax > PL-15.5 && Math.abs(oaz) < 18){ S.fouled = true; this.startFoul(own, {pen:true, shooter:S.shooter, apply: S.ev.foul && S.ev.foul.apply}); return; }
    if(mine && S.origin==='freekick' && oax > PL-33 && oax < PL-17 && Math.abs(oaz) < 17){ S.fouled = true; this.startFoul(own, {direct:true, shooter:S.shooter, apply: S.ev.foul && S.ev.foul.apply}); return; }
    if(mine && S.origin==='corner' && oax > PL-36 && this.blockToCorner(own)){ S.origin = 'corner_taken'; return; }
    if(S.origin==='penalty' && S.t > 18){   // não deu para levar até a área: conta tudo sem aparecer (nada de "pênalti" no canto sem pênalti no campo)
      QUIET_EV = true; try { if(S.ev.foul && S.ev.foul.apply) S.ev.foul.apply(null); this.applyEv(); } finally { QUIET_EV = false; } this.endSeq(); return; }
    if(S.t > 10 && ['freekick','corner'].includes(S.origin)){   // não deu: a falta é contada sem aparecer e vira jogada normal
      if(S.ev.foul && S.ev.foul.apply){ QUIET_EV = true; try { S.ev.foul.apply(null); } finally { QUIET_EV = false; } } S.origin = 'open'; }
    // ataque sem gol demorando: quem está com a bola arrisca de fora (defesa ou para fora)
    if(S.t > 8 && mine && !S.ev.goal && S.origin==='open' && oax > PL-32 && Math.abs(oaz) < 22){ S.shooter = own; this.shoot(own, S); return; }
    // lance demorando: quem estiver com a bola perto da área conclui
    if(S.t > 7 && mine && own!==S.shooter && (oax > PL-26 || (S.ev.goal && S.t > 9 && oax > -5))){ S.shooter = own; S.minAx = Math.max(S.minAx, PL-18); S.boxAx = PL-12; S.boxAz = clamp(oaz*.5, -8, 8); }
    if(S.t > 12 && S.origin!=='penalty'){
      if(!S.ev.goal){ this.applyEv(); this.endSeq(); }                       // o ataque não deu em nada: só conta
      else if(mine && own!==S.shooter){ S.shooter = own; S.minAx = PL-18; S.boxAx = PL-12; S.boxAz = 0; }
    }
  }
  // o atacante chuta/cruza, um defensor no caminho trava e a bola sai pela linha de fundo
  blockToCorner(c){
    const side = c.side, gx = (side===0?1:-1)*PL;
    const blk = this.teams[1-side].filter(q=>!q.off && !q.isGK).map(q=>({q, d:segD2(q.x,q.z,c.x,c.z,gx,0), r:Math.hypot(q.x-c.x,q.z-c.z)}))
      .filter(o=>o.d < 3 && o.r > 1.5 && o.r < 14 && (o.q.x-c.x)*(gx-c.x) > 0).sort((a,b)=>a.r-b.r)[0];
    if(!blk) return false;
    const q = blk.q, b = this.b;
    Object.assign(b, {mode:'pass', from:{x:b.x, z:b.z}, tx:q.x, tz:q.z, to:q, t:0, dur:Math.max(.18, blk.r/24), h:.4, cut:'corner', cross:false, owner:null, last:side});
    q.waitBall = true; this.setAnim(c, 'shoot'); c.dec = 99;
    return true;
  }
  applyEv(kind){ const S = this.seq; if(!S || S.stage>=2) return; S.stage = 2; if(S.ev.apply) S.ev.apply(kind, S.shooter && S.shooter.side===S.side ? S.shooter.idx : null); }
  endSeq(){ const sv = this.seq && this.seq.free ? this.seqSaved : null; this.seqSaved = null; this.seq = sv && sv !== this.seq ? sv : null; if(this.seq) this.seq.t = Math.min(this.seq.t, 2); }

  /* ---------- VAR: o árbitro vai ao monitor, analisa e decide ---------- */
  stepVar(dt){
    const V = this.varCk, now = performance.now();
    if(V.delay > 0){ V.delay -= dt; return; }
    if(!V.t0){ V.t0 = now; this.whistle = {text:'CHECAGEM DO VAR', t:0, x:0, z:-(PW-4)}; if(this.o.onVar) this.o.onVar('start', V); }
    const el = (now - V.t0)/1000, ref = this.ref;
    ref.tx = 0; ref.tz = -(PW+1.6); ref.urg = .7; this.move(ref, dt);                // árbitro vai até o monitor
    this.players.forEach(q=>{ q.vx *= .9; q.vz *= .9; q.anim = q.anim==='cel_arms' ? 'run' : q.anim; });
    if(el > 4.2 && !V.decided){ V.decided = true;
      if(V.kind==='goal'){
        if(V.off){ V.ev.apply && V.ev.apply('annul', V.idx); V.result = 'annul'; }
        else { V.ev.apply && V.ev.apply('goal', V.idx); V.result = 'goal'; }
      } else {
        const res = V.apply(V.F.idx, V.to) || V.to; V.result = res;
        V.vis.c = res==='2y' ? 'y' : res; V.vis.then = res==='2y' ? 'r' : null;
        if(V.R && this.restart===V.R){ V.R.card = res; V.R.cardDone = false; V.R.t = Math.min(V.R.t, .3); }
      }
      if(this.o.onVar) this.o.onVar('decide', V);
    }
    if(el > 6.4){ this.varCk = null;
      if(V.kind==='goal'){
        if(V.result==='goal') this.cutTo(()=>this.kickoff(this.concede ?? 0));
        else { const ds = 1 - V.side, [x, z] = this.Wd(ds, -PL+22, rnd(-10, 10)); this.cutTo(()=>{ this.setRestart('freekick', ds, x, z, {offside:true, wait:1.2}); }); }
      }
    }
  }

  /* ---------- passo da simulação visual ---------- */
  step(dt){
    if(this.hold > 0) return;      // pausa para o destaque (cartão, substituição)
    if(this.varCk){ this.stepVar(dt); return; }
    this.time += dt;
    if(this.intro){ this.stepIntro(dt); return; }
    if(this.celebrate){ this.stepCelebrate(dt); this.record(dt); return; }
    // lance da fila
    if(this.cool > 0) this.cool -= dt;
    if(!this.seq && this.queueList.length && !this.restart && this.b.mode!=='dead' && !(this.cool > 0)) this.startSeq(this.queueList.shift());
    const S = this.seq;
    if(S && !this.restart){ S.t += dt; this.stepSeq(S, dt); }
    // cartões e expulsos saindo de campo
    this.cards.forEach(c=>{ c.t += dt; if(c.then && c.t > 1.2){ c.c = c.then; c.then = null; } }); this.cards = this.cards.filter(c=>c.t < 3);
    if(this.whistle){ this.whistle.t += dt; if(this.whistle.t > 1.8) this.whistle = null; }
    this.players.filter(p=>p.off && !p.med && Math.abs(p.z) > PW+2.5).forEach(p=>{
      this.players.splice(this.players.indexOf(p),1); const T = this.teams[p.side]; T.splice(T.indexOf(p),1); this.rec = [];
      if(!p.red) (this.gone = this.gone || {})[p.side+'_'+p.idx] = p;     // saiu machucado: uma troca depois pode trazer alguém
    });
    this.tick -= dt; if(this.tick <= 0){ this.tick = .25; this.plan(); if(!this.pfoul) this.tryTackle(); }
    if(this.pfoul) this.stepFoul(dt);
    if(this.restart) this.stepRestart(dt);
    const own = this.owner();
    if(own && own.stun<=0 && !this.restart) this.decide(own, dt);
    this.players.forEach(p=>this.move(p, dt)); this.move(this.ref, dt);
    this.separate();
    this.stepBall(dt);
    this.record(dt);
  }
  stepBall(dt){
    const b = this.b;
    if(b.mode==='held' && b.owner){
      const o = b.owner, f = o.face ?? (o.side===0 ? Math.PI/2 : -Math.PI/2);
      b.x = o.x + Math.sin(f)*.8; b.z = o.z + Math.cos(f)*.8; b.y = 0;
      return;
    }
    if(b.mode==='pass'){
      b.t += dt; const k = clamp(b.t/b.dur, 0, 1), e = b.h ? k : 1-(1-k)*(1-k)*.35 - .65*(1-k);
      const kk = b.h ? k : clamp(1-Math.pow(1-k,1.6), 0, 1);
      b.x = lerp(b.from.x, b.tx, kk); b.z = lerp(b.from.z, b.tz, kk); b.y = b.h ? Math.sin(k*Math.PI)*b.h : 0;
      const r = b.to;
      if(k>=1){
        if(b.offside){ b.offside = false; const S = this.seq; if(S && S.type==='offside'){ this.applyEv(); this.endSeq(); }
          const [ax, az] = this.A(b, 1-r.side); this.setRestart('freekick', 1-r.side, b.x, b.z, {offside:true, wait:1.2}); return; }
        if(b.cut==='corner'){ r.waitBall = false; this.setAnim(r, 'tackle');
          const sgn = r.side===1 ? 1 : -1, zz = (r.z>=0?1:-1)*Math.max(Math.abs(r.z) + rnd(2,6), 5.5);
          Object.assign(b, {mode:'loose', vx:(sgn*(PL+4) - b.x)*1.5, vz:(zz - b.z)*1.5, y:.5, last:r.side, noPick:1.2, cut:null}); return; }
        if(b.cut==='head' || b.cut==='out'){ r.waitBall = false; this.setAnim(r, b.cut==='head' ? 'header' : 'touch');
          const away = r.side===0 ? 1 : -1;
          if(b.cut==='head'){ b.mode = 'loose'; b.vx = away*rnd(12,18); b.vz = rnd(-8,8); b.y = 1.5; }
          else { b.mode = 'loose'; b.vx = rnd(-3,3); b.vz = (b.z>=0?1:-1)*((PW-Math.abs(b.z))*1.15 + 4); b.noPick = .9; }
          b.last = r.side; b.cut = null; return; }
        if(Math.hypot(r.x-b.x, r.z-b.z) < 2.2){ r.waitBall = false;
          if(b.cross && this.seq && r===this.seq.shooter){ b.y = 1.5; this.shoot(r, this.seq); return; }
          this.giveBall(r); if(b.cut) this.setAnim(r, 'tackle');
          const S = this.seq; if(S && S.stage===1 && r===S.shooter) r.dec = .22;   // domina e finaliza
        } else { r.waitBall = false; b.mode = 'loose'; b.vx = (b.tx-b.from.x)/b.dur*.25; b.vz = (b.tz-b.from.z)/b.dur*.25; }
      }
      return;
    }
    if(b.mode==='shot'){
      b.t += dt; const k = clamp(b.t/b.dur, 0, 1);
      b.x = lerp(b.from.x, b.tx, k); b.z = lerp(b.from.z, b.tz, k); b.y = lerp(.2, b.ty, k) + Math.sin(k*Math.PI)*(b.ty>2.5?1.2:.3);
      if(b.cv){ const s = Math.sin(k*Math.PI); b.x += b.cv[0]*s; b.z += b.cv[1]*s; }   // chute com curva
      const gk = this.gkOf(b.by.side===0?1:0);
      if(gk.dive && b.t >= gk.dive.at && gk.anim!=='dive'){ this.setAnim(gk, 'dive'); gk.tz = gk.dive.z; gk.tx = gk.x; gk.urg = 1; gk.maxSp0 = gk.maxSp; gk.maxSp = 9; }
      if(gk.anim==='dive'){ gk.z = lerp(gk.z, gk.dive ? gk.dive.z : gk.z, Math.min(1, dt*9)); }
      if(k>=1) this.shotEnd(gk);
      return;
    }
    if(b.mode==='loose'){
      b.x += (b.vx||0)*dt; b.z += (b.vz||0)*dt; b.vx *= Math.pow(.35, dt); b.vz *= Math.pow(.35, dt); b.y = Math.max(0, (b.y||0) - dt*4);
      if(Math.abs(b.z) > PW){                                   // lateral
        const side = 1 - (b.last ?? 0), z = (b.z>0?1:-1)*PW, x = clamp(b.x, -PL+2, PL-2); this.setRestart('throw', side, x, z, {wait:1.1}); return; }
      if(Math.abs(b.x) > PL){                                   // linha de fundo
        const goalOf = b.x > 0 ? 1 : 0;                         // de quem é o gol desse lado
        const S = this.seq;
        if(b.last === goalOf){ const side = 1-goalOf, [x, z] = this.Wd(side, PL-.5, (b.z>=0?1:-1)*(PW-.5)*(side===0?1:-1));
          this.setRestart('corner', side, x, z, {wait:2.2});
          if(S && S.type==='corner' && S.stage<2){ S.stage = 2; this.endSeq(); }
        } else this.setRestart('goalkick', goalOf, b.x, b.z);
        return; }
      if(b.noPick > 0){ b.noPick -= dt; return; }
      let best = null; this.players.forEach(p=>{ if(p.off) return; const d = Math.hypot(p.x-b.x, p.z-b.z); if(d < 1.8 && p.stun<=0 && (!best || d<best.d)) best = {p,d}; });
      if(best) this.giveBall(best.p);
    }
  }
  shotEnd(gk){
    const b = this.b, S = this.seq, kind = b.kind, side = b.by.side;
    if(gk.maxSp0){ gk.maxSp = gk.maxSp0; gk.maxSp0 = 0; } gk.dive = null;
    if(kind==='goal'){
      if(S && S.ev.var && this.o.onVar){ S.stage = 2; this.pendingVar = {kind:'goal', ev:S.ev, side, off:!!S.ev.varOff, idx: S.shooter && S.shooter.side===S.side ? S.shooter.idx : null, name: b.by.name}; }
      else this.applyEv('goal');
      this.ripple = {s: side===0?1:-1, t:0};
      this.b.mode = 'dead'; this.b.x = (side===0?1:-1)*(PL+1.5);
      this.endSeq(); this.startCelebrate(b.by); return;
    }
    this.applyEv(kind);
    if(kind==='save'){
      if(Math.random()<.5){ this.setAnim(gk,'catch'); this.giveBall(gk); gk.dec = 1.1; this.restart = {type:'gkhold', t:0, p:gk}; }
      else if(Math.random()<.45){ b.mode = 'loose'; b.last = gk.side; b.noPick = .8; b.vx = (side===0?1:-1)*rnd(3,6); b.vz = (b.z>=0?1:-1)*rnd(4,8); this.setAnim(gk,'dive'); }   // espalma para escanteio
      else { b.mode = 'loose'; b.last = gk.side; b.vx = -(side===0?1:-1)*rnd(5,9); b.vz = pick([-1,1])*rnd(4,8); }
    } else if(kind==='post'){ b.mode = 'loose'; b.vx = -(side===0?1:-1)*rnd(6,10); b.vz = -Math.sign(b.z||1)*rnd(1,5); b.x = (side===0?1:-1)*(PL-.4); }
    else this.setRestart('goalkick', 1-side, b.x, b.z);
    this.endSeq();
  }
  /* ---------- gol: comemoração e replay ---------- */
  startCelebrate(p){
    this.celebrate = {p, t:0, side:p.side};
    if(this.o.onGoal) this.o.onGoal(p.side, p.name);
    const [cx, cz] = this.Wd(p.side, PL-3, (p.z*(p.side===0?1:-1)) > 0 ? PW-3 : -PW+3);
    this.celebrate.cx = cx; this.celebrate.cz = cz;
    this.players.forEach(q=>{ q.anim = q.side===p.side ? (q===p ? 'cel_arms' : 'run') : 'sad'; q.at = 0; });
  }
  stepCelebrate(dt){
    const C = this.celebrate; C.t += dt;
    this.players.forEach(q=>{
      if(q===C.p){ q.tx = C.cx; q.tz = C.cz; q.urg = 1; }
      else if(q.side===C.side && !q.isGK){ q.tx = C.p.x + Math.sin(q.idx)*2.2; q.tz = C.p.z + Math.cos(q.idx)*2.2; q.urg = .9; if(Math.hypot(q.x-C.p.x,q.z-C.p.z)<4) q.anim = 'cel_arms'; }
      else { q.tx = q.x*.97; q.tz = q.z*.97; q.urg = .25; }
      this.move(q, dt);
    });
    this.separate();
    if(C.t > 2.8){
      this.celebrate = null;
      if(this.pendingVar){ this.varCk = {...this.pendingVar, delay:0}; this.pendingVar = null; this.concede = 1-C.side; return; }
      this.cutTo(()=>this.kickoff(1-C.side));   // sem replay: depois da comemoração, saída de bola
      this.concede = 1-C.side;
    }
  }
  record(dt){
    if(this.replay) return;
    this.recT += dt; if(this.recT < 1/30) return; this.recT = 0;
    if(this.celebrate && this.celebrate.t > .9) return;
    this.rec.push({b:[this.b.x,this.b.z,this.b.y||0], p:this.players.map(p=>[p.x,p.z,p.anim,p.at])});
    if(this.rec.length > 150) this.rec.shift();
  }
  stepReplay(dt){
    const R = this.replay; R.t += dt*.6; const i = Math.floor(R.t*30);
    if(i >= R.frames.length-1 || R.t > R.dur){
      this.replay = null; this.rec = []; if(this.o.onReplay) this.o.onReplay(false);
      this.cutTo(()=>this.kickoff(this.concede ?? 0)); return;
    }
    const f = R.frames[i];
    this.b.x = f.b[0]; this.b.z = f.b[1]; this.b.y = f.b[2];
    this.players.forEach((p,k)=>{ p.x = f.p[k][0]; p.z = f.p[k][1]; p.anim = f.p[k][2]; p.at = f.p[k][3]; });
  }

  /* ---------- mapa de calor ---------- */
  heatOf(p){
    const H = this.o.heat; if(!H) return null;
    const key = this.o.idOf ? this.o.idOf(p) : (p.side+'_'+p.idx); if(!key) return null;
    return H[key] || (H[key] = new Array(HEAT_C*HEAT_R).fill(0));
  }
  trackHeat(dt){
    if(this.replay || this.celebrate || this.intro || this.fade > 0 || this.restart || this.b.mode==='dead' || this.hold > 0) return;   // só com a bola rolando
    this.players.forEach(p=>{
      const h = this.heatOf(p); if(!h) return;
      // posição contínua dividida entre as 4 células vizinhas (bilinear): o mapa não "pula" de célula
      const u = clamp((p.x*p.dir + PL)/(2*PL), 0, 1), v = clamp((p.z*p.dir + PW)/(2*PW), 0, 1);
      const fr = clamp((1-u)*HEAT_R - .5, 0, HEAT_R-1.001), fc = clamp(v*HEAT_C - .5, 0, HEAT_C-1.001);
      const r0 = Math.floor(fr), c0 = Math.floor(fc), ar = fr-r0, ac = fc-c0;
      h[r0*HEAT_C+c0] += dt*(1-ar)*(1-ac); h[r0*HEAT_C+c0+1] += dt*(1-ar)*ac;
      h[(r0+1)*HEAT_C+c0] += dt*ar*(1-ac); h[(r0+1)*HEAT_C+c0+1] += dt*ar*ac;
    });
  }

  /* ---------- desenho ---------- */
  /* mundo → tela. Em pé: quem começa no lado 0 ataca para cima; no 2º tempo (flip) tudo gira 180° */
  mat(){ const k = this.s*this.zoom*this.flip; return this.vert ? [0,-k,k,0] : [k,0,0,k]; }
  S(x, z){ const [a,b,c,d] = this.mat(), dx = x - this.cx, dz = z - this.cz; return [this.ox + a*dx + c*dz, this.oy + b*dx + d*dz]; }
  Dv(fx, fz){ const [a,b,c,d] = this.mat(), k = Math.abs(this.s*this.zoom) || 1; return [(a*fx + c*fz)/k, (b*fx + d*fz)/k]; }
  /* arquibancada e torcida: lotação pela fase/moral; jogo grande tem bandeirão e sinalizadores.
     A multidão é desenhada em 4 quadros (cada torcedor mexe um pouco a cada quadro) que se alternam: dá vida sem pesar. */
  standsFrames(){
    const C = this.o.crowd || {fill:.6}, W = this.W, H = this.H, dp = this.dpr, key = [W,H,this.flip,this.vert].join('|');
    if(this._stk === key && this._stf) return this._stf;
    const pts = [[-PL-3.5,-PW-5.5],[PL+3.5,-PW-5.5],[PL+3.5,PW+5.5],[-PL-3.5,PW+5.5]].map(([x,z])=>this.S(x,z));
    const x0 = Math.min(...pts.map(p=>p[0])), x1 = Math.max(...pts.map(p=>p[0])), y0 = Math.min(...pts.map(p=>p[1])), y1 = Math.max(...pts.map(p=>p[1]));
    this._stb = {x0, x1, y0, y1};
    const home = C.home || {c1:'#c33',c2:'#fff'}, away = C.away || {c1:'#33c',c2:'#fff'};
    const ST = C.stadium || {type:'classic'}, TY = ST.type, gap = 4 + (ST.track ? 9 : 0);   // pista de atletismo e placas afastam a torcida
    this._stx = {ST, gap};
    const fill = clamp(C.fill ?? .6, .06, 1), ash = C.awayShare ?? .12, SK = ['#f1c9a5','#e0ac7e','#c68a5e','#9b6640','#6e4a30','#4a3020'];
    // gera os torcedores uma vez (posição, cores, jeito de torcer)
    const rng = srng(11 + (C.seed||1)), fans = [], zones = [];
    const maxDep = TY==='small' ? 30 : 1e9;
    const zone = (ax, ay, bx, by, horiz, far) => {                     // far: lado da arquibancada que fica mais longe do campo
      // campo pequeno: poucas fileiras, o resto é gramado e árvores
      if(horiz && by-ay > maxDep){ if(far==='-') ay = by - maxDep; else by = ay + maxDep; }
      if(!horiz && bx-ax > maxDep){ if(far==='-') ax = bx - maxDep; else bx = ax + maxDep; }
      if(bx - ax < 6 || by - ay < 6) return; zones.push({ax, ay, bx, by, horiz, far});
      const rowS = TY==='caldeirao' ? 6.1 : 7.2, colS = TY==='caldeirao' ? 4.8 : 5.4, len = horiz ? bx-ax : by-ay, dep = horiz ? by-ay : bx-ax;
      const Z = zones[zones.length-1]; Z.rowS = rowS;
      for(let r = 0; r*rowS < dep - 4; r++){
        for(let c = 0; c*colS < len - 4; c++){
          if(Math.floor(c / 22) !== Math.floor((c+1) / 22)) continue;   // escadas/corredores
          const t = (c*colS)/len, isAway = t > 1 - ash;
          if(rng() > (isAway ? Math.min(1, fill*1.15) : fill)) continue;
          const T = isAway ? away : home, q = rng();
          const shirt = q < .5 ? T.c1 : q < .78 ? T.c2 : q < .9 ? '#e9e4d8' : '#26292b';
          const along = (horiz ? ax : ay) + 3 + c*colS + (r%2 ? colS/2 : 0) + (rng()-.5)*1.2;
          const deep = far==='-' ? (horiz ? by : bx) - 4 - r*rowS : (horiz ? ay : ax) + 4 + r*rowS;
          fans.push({x: horiz ? along : deep, y: horiz ? deep : along, horiz, shirt, skin: SK[Math.floor(rng()*SK.length)], ph: rng()*6.28, arms: rng() < .14, flag: rng() < .025 ? T.c1 : null, away: isAway, row: r});
        }
      }
    };
    // arena e caldeirão fecham as quinas; estádio clássico e campo pequeno deixam as quinas abertas (torres de luz)
    const cx0 = (TY==='arena' || TY==='caldeirao') ? 0 : x0 - gap, cx1 = (TY==='arena' || TY==='caldeirao') ? W : x1 + gap;
    zone(cx0, 0, cx1, y0 - gap, true, '-'); zone(cx0, y1 + gap, cx1, H, true, '+'); zone(0, y0 - (TY==='arena'?gap:0), x0 - gap, y1 + (TY==='arena'?gap:0), false, '-'); zone(x1 + gap, y0 - (TY==='arena'?gap:0), W, y1 + (TY==='arena'?gap:0), false, '+');
    this._zones = zones;
    this._fans = fans;
    const frames = [];
    for(let k = 0; k < 4; k++){
      const cv = document.createElement('canvas'); cv.width = Math.round(W*dp); cv.height = Math.round(H*dp);
      const g = cv.getContext('2d'); g.scale(dp, dp);
      this.stadiumBase(g, W, H, x0, x1, y0, y1, ST, home, gap);
      zones.forEach(Z=>{                                                // degraus/cadeiras conforme o estádio
        const horiz = Z.horiz, dep = horiz ? Z.by-Z.ay : Z.bx-Z.ax, rs = Z.rowS || 7.2;
        for(let a = 0; a < dep; a += rs){
          const row = Math.round(a/rs);
          let fill;
          if(TY==='arena') fill = (Math.floor(row/3) % 2 ? home.c2 : home.c1);
          else if(TY==='small') fill = row % 2 ? '#6b4a2b' : '#7a5733';
          else if(TY==='caldeirao') fill = row % 4 === 0 ? home.c1 : row % 4 === 2 ? home.c2 : 'rgba(150,160,150,.14)';
          else fill = `rgba(150,160,150,${.09 + .05*(row % 2)})`;
          g.fillStyle = fill; g.globalAlpha = TY==='arena' ? .42 : TY==='caldeirao' && row % 2 === 0 ? .35 : 1;
          if(horiz){ const yy = Z.far==='-' ? Z.by - a - rs : Z.ay + a; g.fillRect(Z.ax, yy, Z.bx-Z.ax, rs-1.2); g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(Z.ax, Z.far==='-' ? yy : yy+rs-1.2, Z.bx-Z.ax, 1);
            if(TY==='arena'){ g.fillStyle = 'rgba(0,0,0,.28)'; for(let q = Z.ax; q < Z.bx; q += 5.4) g.fillRect(q, yy, 1, rs-1.2); } }
          else { const xx = Z.far==='-' ? Z.bx - a - rs : Z.ax + a; g.fillRect(xx, Z.ay, rs-1.2, Z.by-Z.ay); g.globalAlpha = 1;
            if(TY==='arena'){ g.fillStyle = 'rgba(0,0,0,.28)'; for(let q = Z.ay; q < Z.by; q += 5.4) g.fillRect(xx, q, rs-1.2, 1); } }
          g.globalAlpha = 1;
        }
        // escadas (corredores) em concreto claro
        g.fillStyle = 'rgba(200,205,200,.13)';
        if(horiz) for(let q = Z.ax + 22*5.4; q < Z.bx; q += 22*5.4 + 5.4) g.fillRect(q - 1, Z.ay, 4, Z.by-Z.ay);
        else for(let q = Z.ay + 22*5.4; q < Z.by; q += 22*5.4 + 5.4) g.fillRect(Z.ax, q - 1, Z.bx-Z.ax, 4);
        // sombra da cobertura no fundo e mureta junto ao campo
        const gr = horiz ? g.createLinearGradient(0, Z.far==='-' ? Z.ay : Z.by, 0, Z.far==='-' ? Z.by : Z.ay) : g.createLinearGradient(Z.far==='-' ? Z.ax : Z.bx, 0, Z.far==='-' ? Z.bx : Z.ax, 0);
        gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(.45, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(Z.ax, Z.ay, Z.bx-Z.ax, Z.by-Z.ay);
        g.fillStyle = '#2b3430'; if(horiz) g.fillRect(Z.ax, Z.far==='-' ? Z.by-2 : Z.ay, Z.bx-Z.ax, 2); else g.fillRect(Z.far==='-' ? Z.bx-2 : Z.ax, Z.ay, 2, Z.by-Z.ay);
      });
      fans.forEach(f=>{                                                  // ombros + cabeça, cada um mexendo no seu ritmo
        const bob = Math.sin(f.ph + k*1.57) * 0.7, up = f.horiz ? bob : 0, sd = f.horiz ? 0 : bob;
        const x = f.x + sd, y = f.y + up;
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 2.4, y + 1.6, 4.8, 1.2);
        g.fillStyle = f.shirt; g.beginPath(); g.ellipse(x, y + .9, 2.5, 1.7, 0, 0, Math.PI*2); g.fill();
        if(f.arms && (k % 2 === 0)){ g.strokeStyle = f.skin; g.lineWidth = 1; g.beginPath(); g.moveTo(x-2, y); g.lineTo(x-2.8, y-3.4); g.moveTo(x+2, y); g.lineTo(x+2.8, y-3.4); g.stroke(); }
        g.fillStyle = f.skin; g.beginPath(); g.arc(x, y - 1.1, 1.35, 0, Math.PI*2); g.fill();
      });
      this.stadiumTop(g, W, H, zones, ST, home);
      frames.push(cv);
    }
    this._stk = key; this._stf = frames;
    return frames;
  }
  /* fundo do estádio: chão, pista de atletismo, gramado e árvores (campo pequeno) */
  stadiumBase(g, W, H, x0, x1, y0, y1, ST, home, gap){
    const TY = ST.type;
    if(TY==='small'){ const gr = g.createLinearGradient(0,0,0,H); gr.addColorStop(0,'#14301c'); gr.addColorStop(1,'#0f2616'); g.fillStyle = gr; g.fillRect(0,0,W,H);
      const r = srng(ST.seed||7); for(let i=0;i<90;i++){ const x = r()*W, y = r()*H; if(x > x0-40 && x < x1+40 && y > y0-40 && y < y1+40) continue;
        g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(x+2, y+3, 7 + r()*6, 0, Math.PI*2); g.fill();
        g.fillStyle = ['#1f4d2a','#255a31','#2c6a38'][i%3]; g.beginPath(); g.arc(x, y, 6 + r()*6, 0, Math.PI*2); g.fill(); } }
    else { g.fillStyle = TY==='arena' ? '#121518' : '#0d110f'; g.fillRect(0,0,W,H); }
    if(ST.track){ const t = 9, X0 = x0 - t - 1, Y0 = y0 - t - 1, X1 = x1 + t + 1, Y1 = y1 + t + 1;
      g.fillStyle = '#a5503a'; g.fillRect(X0, Y0, X1-X0, Y1-Y0);
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = .6; for(let k=1;k<4;k++){ g.strokeRect(X0 + k*2.2, Y0 + k*2.2, X1-X0-k*4.4, Y1-Y0-k*4.4); } }
    // fosso/alambrado entre campo e torcida
    if(TY==='classic' || TY==='small'){ g.strokeStyle = 'rgba(200,210,205,.35)'; g.lineWidth = 1; g.setLineDash([1.5,1.5]); g.strokeRect(x0 - gap + 1.5, y0 - gap + 1.5, x1-x0 + 2*gap - 3, y1-y0 + 2*gap - 3); g.setLineDash([]); }
  }
  /* cobertura (arena) e mureta de trás */
  stadiumTop(g, W, H, zones, ST, home){
    if(!ST.roof) return;
    zones.forEach(Z=>{ const rw = 9;
      g.fillStyle = 'rgba(40,44,48,.92)';
      if(Z.horiz){ const y = Z.far==='-' ? Z.ay : Z.by - rw; g.fillRect(Z.ax, y, Z.bx-Z.ax, rw);
        g.strokeStyle = 'rgba(160,170,180,.35)'; g.lineWidth = .7; for(let x = Z.ax; x < Z.bx; x += 9){ g.beginPath(); g.moveTo(x, y); g.lineTo(x + 9, y + rw); g.moveTo(x + 9, y); g.lineTo(x, y + rw); g.stroke(); }
        g.fillStyle = 'rgba(255,250,220,.7)'; for(let x = Z.ax + 4; x < Z.bx; x += 14) g.fillRect(x, Z.far==='-' ? y + rw - 1.5 : y, 2.5, 1.5); }
      else { const x = Z.far==='-' ? Z.ax : Z.bx - rw; g.fillRect(x, Z.ay, rw, Z.by-Z.ay);
        g.strokeStyle = 'rgba(160,170,180,.35)'; g.lineWidth = .7; for(let y = Z.ay; y < Z.by; y += 9){ g.beginPath(); g.moveTo(x, y); g.lineTo(x + rw, y + 9); g.moveTo(x, y + 9); g.lineTo(x + rw, y); g.stroke(); } }
      const sh = Z.horiz ? g.createLinearGradient(0, Z.far==='-' ? Z.ay + rw : Z.by - rw, 0, Z.far==='-' ? Z.ay + rw + 16 : Z.by - rw - 16) : g.createLinearGradient(Z.far==='-' ? Z.ax + rw : Z.bx - rw, 0, Z.far==='-' ? Z.ax + rw + 16 : Z.bx - rw - 16, 0);
      sh.addColorStop(0, 'rgba(0,0,0,.45)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(Z.ax, Z.ay, Z.bx-Z.ax, Z.by-Z.ay);
    });
  }
  /* placas de publicidade (LED animado na arena) e torres de iluminação */
  drawBoards(g, now){
    const B = this._stb, X = this._stx; if(!B || !X) return;
    const ST = X.ST, TY = ST.type, gap = X.gap, C = this.o.crowd || {}, home = C.home || {c1:'#c33', c2:'#fff'};
    const ox = B.x0 - 2.6, oy = B.y0 - 2.6, ow = B.x1 - B.x0 + 5.2, oh = B.y1 - B.y0 + 5.2, th = 2.4;
    const brands = this._brands || (this._brands = (typeof CLUB_BRANDS!=='undefined' ? CLUB_BRANDS : ['FUTEBOL']).slice(0, 8));
    const segs = [[ox, oy, ow, th, 1], [ox, oy + oh - th, ow, th, 1], [ox, oy, th, oh, 0], [ox + ow - th, oy, th, oh, 0]];
    segs.forEach(([x, y, w, h, hz], si)=>{
      const L = hz ? w : h, n = Math.max(1, Math.floor(L/34));
      for(let i=0;i<n;i++){ const a = i*L/n, len = L/n - .6;
        const led = TY==='arena', k = led ? Math.floor(now*.5 + i*.37 + si) : i + si;
        const cA = led ? [home.c1, '#0b0f14', home.c2, '#e6e6e6', '#1b6cff'][k % 5] : ['#d9d4c5','#1d4f8a','#b33','#e3b23c','#245e3a'][k % 5];
        g.fillStyle = cA; if(hz) g.fillRect(x + a, y, len, h); else g.fillRect(x, y + a, w, len);
        if(led){ g.fillStyle = 'rgba(255,255,255,.12)'; const sh = (now*30 + i*11) % len; if(hz) g.fillRect(x + a + sh, y, 3, h); else g.fillRect(x, y + a + sh, w, 3); } }
    });
    if(TY==='classic' || TY==='small'){                               // torres de luz nas quinas abertas
      [[B.x0 - gap - 8, B.y0 - gap - 8], [B.x1 + gap + 8, B.y0 - gap - 8], [B.x0 - gap - 8, B.y1 + gap + 8], [B.x1 + gap + 8, B.y1 + gap + 8]].forEach(([x, y])=>{
        g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - 1, y - 1, 6, 6);
        g.fillStyle = '#6b7276'; g.fillRect(x - 3.5, y - 3.5, 7, 7);
        g.fillStyle = '#fffbe0'; for(let i=0;i<3;i++) for(let j=0;j<3;j++) g.fillRect(x - 3 + i*2.2, y - 3 + j*2.2, 1.6, 1.6);
        const gl = g.createRadialGradient(x, y, 0, x, y, 22); gl.addColorStop(0, 'rgba(255,250,220,.35)'); gl.addColorStop(1, 'rgba(255,250,220,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, 22, 0, Math.PI*2); g.fill(); });
    }
  }
  /* bandeirões: textura do pano por tipo (listras, escudo, frase, ídolo) */
  tifoTex(T, bw, bh){
    const C = this.o.crowd || {}, home = C.home || {c1:'#c33', c2:'#fff'}, cv = document.createElement('canvas');
    cv.width = Math.round(bw*2); cv.height = Math.round(bh*2); const t = cv.getContext('2d'); t.scale(2,2);
    const ink = c => isLight(c) ? '#111' : '#fff';
    const fit = (txt, maxW, h0) => { let fs = h0; t.font = `800 ${fs}px 'Barlow Condensed', sans-serif`; while(t.measureText(txt).width > maxW && fs > 6){ fs -= 1; t.font = `800 ${fs}px 'Barlow Condensed', sans-serif`; } };
    if(T.t==='stripes'){ for(let q=-6;q<Math.ceil(bw/20)+6;q++){ t.fillStyle = q%2 ? home.c1 : home.c2; t.beginPath(); t.moveTo(q*20, 0); t.lineTo(q*20+20, 0); t.lineTo(q*20+20-bh*.7, bh); t.lineTo(q*20-bh*.7, bh); t.fill(); }
      t.fillStyle = 'rgba(0,0,0,.2)'; t.fillRect(0, bh*.24, bw, bh*.52); t.fillStyle = ink(home.c1); fit(T.text||'', bw*.9, Math.round(bh*.46)); t.textAlign = 'center'; t.textBaseline = 'middle'; t.fillText(T.text||'', bw/2, bh/2 + 1); }
    else if(T.t==='phrase' || T.t==='idol'){
      t.fillStyle = home.c1; t.fillRect(0, 0, bw, bh); t.fillStyle = home.c2; t.fillRect(0, 0, bw, bh*.12); t.fillRect(0, bh*.88, bw, bh*.12);
      t.fillStyle = ink(home.c1); t.textAlign = 'center'; t.textBaseline = 'middle';
      if(T.t==='idol'){ t.font = `700 ${Math.round(bh*.2)}px 'Barlow Condensed', sans-serif`; t.globalAlpha = .85; t.fillText('★ ★ ★', bw/2, bh*.27); t.globalAlpha = 1; fit(T.text, bw*.86, Math.round(bh*.44)); t.fillText(T.text, bw/2, bh*.62); }
      else { fit(T.text||'', bw*.9, Math.round(bh*.5)); t.fillText(T.text||'', bw/2, bh/2 + 1); } }
    else if(T.t==='crest'){
      const bands = 7; for(let q=0;q<bands;q++){ t.fillStyle = q%2 ? home.c1 : home.c2; t.fillRect(q*bw/bands, 0, bw/bands + 1, bh); }
      t.fillStyle = 'rgba(0,0,0,.25)'; t.fillRect(0,0,bw,bh);
      const img = new Image(), sz = bh*.9, me = {c1:home.c1, c2:home.c2, short: C.short||'', name: C.name||''};
      img.onload = ()=>{ t.drawImage(img, bw/2 - sz*.43, bh*.05, sz*.87, sz); };
      try { img.src = (typeof ART!=='undefined' && C.id && ART.crest[C.id]) ? ART.crest[C.id] : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(crest(me, 100).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')); } catch(e){}
      if(T.text && bw > bh*2.4){ t.fillStyle = ink(home.c1); t.textAlign = 'center'; t.textBaseline = 'middle'; fit(T.text, (bw - sz)/2 - 8, Math.round(bh*.36)); t.fillText(T.text, bw*.2, bh/2); t.fillText(T.text, bw*.8, bh/2); } }
    else if(T.t==='name'){
      t.fillStyle = home.c2; t.fillRect(0, 0, bw, bh); t.fillStyle = home.c1; t.fillRect(0, bh*.1, bw, bh*.8);
      t.fillStyle = ink(home.c1); t.textAlign = 'center'; t.textBaseline = 'middle'; fit(T.text||'', bw*.92, Math.round(bh*.62)); t.fillText(T.text||'', bw/2, bh/2 + 1); }
    else if(T.t==='stars'){
      t.fillStyle = home.c1; t.fillRect(0, 0, bw, bh); t.fillStyle = home.c2; t.fillRect(0, bh*.46, bw, bh*.08);
      const n = T.n || 3, r = Math.min(bh*.17, bw/(n*3)); t.fillStyle = '#f5c542';
      for(let q=0;q<n;q++) this.star(t, bw/2 + (q - (n-1)/2)*r*2.6, bh*.25, r);
      t.fillStyle = ink(home.c1); t.textAlign = 'center'; t.textBaseline = 'middle'; fit(T.text||'', bw*.9, Math.round(bh*.34)); t.fillText(T.text||'', bw/2, bh*.76); }
    else if(T.t==='trophy'){
      t.fillStyle = home.c1; t.fillRect(0, 0, bw, bh); t.fillStyle = 'rgba(0,0,0,.18)'; t.fillRect(0, 0, bw, bh);
      const cx = bh*.6, s0 = bh*.8; this.cup(t, cx, bh*.1, s0); if(bw > bh*3) this.cup(t, bw - cx, bh*.1, s0);
      t.fillStyle = ink(home.c1); t.textAlign = 'center'; t.textBaseline = 'middle'; fit(T.text||'', bw - bh*2.6, Math.round(bh*.46)); t.fillText(T.text||'', bw/2, bh/2 + 1); }
    else if(T.t==='mascot'){
      t.fillStyle = home.c1; t.fillRect(0, 0, bw, bh); t.fillStyle = home.c2; t.fillRect(0, 0, bw, bh*.08); t.fillRect(0, bh*.92, bw, bh*.08);
      this.mascot(t, T.k||0, bh*.62, bh/2, bh*.86, isLight(home.c1) ? '#151515' : '#fff', home.c1);
      if(bw > bh*2){ t.fillStyle = ink(home.c1); t.textAlign = 'left'; t.textBaseline = 'middle'; fit(T.text||'', bw - bh*1.4, Math.round(bh*.44)); t.fillText(T.text||'', bh*1.25, bh/2 + 1); } }
    return cv;
  }
  star(t, x, y, r){ t.beginPath(); for(let i=0;i<10;i++){ const a = -Math.PI/2 + i*Math.PI/5, rr = i%2 ? r*.45 : r; t.lineTo(x + Math.cos(a)*rr, y + Math.sin(a)*rr); } t.closePath(); t.fill(); }
  cup(t, cx, y, h){   // taça genérica: copa, alças, haste e base
    const w = h*.62, gd = t.createLinearGradient(cx - w/2, 0, cx + w/2, 0); gd.addColorStop(0, '#b8860b'); gd.addColorStop(.45, '#ffe07a'); gd.addColorStop(1, '#a87a0a');
    t.fillStyle = gd; t.strokeStyle = gd; t.lineWidth = h*.06;
    t.beginPath(); t.moveTo(cx - w/2, y); t.lineTo(cx + w/2, y); t.quadraticCurveTo(cx + w*.45, y + h*.5, cx, y + h*.55); t.quadraticCurveTo(cx - w*.45, y + h*.5, cx - w/2, y); t.fill();
    t.beginPath(); t.arc(cx - w*.5, y + h*.18, h*.13, Math.PI*.5, Math.PI*1.5); t.stroke(); t.beginPath(); t.arc(cx + w*.5, y + h*.18, h*.13, -Math.PI*.5, Math.PI*.5); t.stroke();
    t.fillRect(cx - h*.05, y + h*.55, h*.1, h*.2); t.fillRect(cx - w*.32, y + h*.75, w*.64, h*.08); t.fillRect(cx - w*.4, y + h*.83, w*.8, h*.1);
  }
  mascot(t, k, cx, cy, s, col, bg){   // mascotes genéricos desenhados aqui: águia, leão e lobo
    t.save(); t.translate(cx, cy); t.fillStyle = col; t.strokeStyle = col; const u = s/10;
    if(k===0){ // águia de asas abertas
      t.beginPath(); t.moveTo(0, -u*1.5); for(const sd of [-1, 1]){ t.lineTo(sd*u*1.4, -u*1.8); for(let f=0; f<4; f++){ t.lineTo(sd*u*(2.4 + f*.9), -u*(3.6 - f*.4)); t.lineTo(sd*u*(2.2 + f*.9), -u*(2.2 - f*.6)); } t.lineTo(sd*u*1.2, u*.6); t.lineTo(0, -u*1.5); } t.fill();
      t.beginPath(); t.ellipse(0, u*.6, u*1.1, u*2.4, 0, 0, Math.PI*2); t.fill(); t.beginPath(); t.arc(0, -u*2.4, u*1, 0, Math.PI*2); t.fill();
      t.fillStyle = '#f5c542'; t.beginPath(); t.moveTo(u*.6, -u*2.6); t.lineTo(u*1.7, -u*2.2); t.lineTo(u*.6, -u*1.9); t.fill();
      t.beginPath(); t.moveTo(-u*1.1, u*2.8); t.lineTo(0, u*4.2); t.lineTo(u*1.1, u*2.8); t.fillStyle = col; t.fill(); }
    else if(k===1){ // leão: juba em pontas e rosto
      t.beginPath(); for(let i=0;i<18;i++){ const a = i*Math.PI/9, rr = i%2 ? u*3.4 : u*4.4; t.lineTo(Math.cos(a)*rr, Math.sin(a)*rr); } t.closePath(); t.fill();
      t.fillStyle = bg; t.beginPath(); t.arc(0, u*.3, u*2.4, 0, Math.PI*2); t.fill();
      t.fillStyle = col; t.beginPath(); t.arc(-u*.9, -u*.3, u*.35, 0, Math.PI*2); t.arc(u*.9, -u*.3, u*.35, 0, Math.PI*2); t.fill();
      t.beginPath(); t.moveTo(-u*.6, u*.7); t.lineTo(u*.6, u*.7); t.lineTo(0, u*1.4); t.fill(); t.lineWidth = u*.25; t.beginPath(); t.moveTo(0, u*1.4); t.lineTo(0, u*1.9); t.moveTo(-u*.8, u*2.1); t.quadraticCurveTo(0, u*1.6, u*.8, u*2.1); t.stroke(); }
    else { // lobo de perfil
      t.beginPath(); t.moveTo(-u*3, u*4); t.lineTo(-u*2.6, -u*1); t.lineTo(-u*1.8, -u*4.2); t.lineTo(-u*.8, -u*1.8); t.lineTo(u*.2, -u*3.8); t.lineTo(u*.7, -u*1.4); t.lineTo(u*3.8, -u*.2); t.lineTo(u*3.9, u*.7); t.lineTo(u*1.2, u*1.4); t.lineTo(u*1.6, u*4); t.closePath(); t.fill();
      t.fillStyle = bg; t.beginPath(); t.ellipse(-u*.1, -u*.6, u*.45, u*.25, -.3, 0, Math.PI*2); t.fill(); }
    t.restore();
  }
  /* pano tremulando: fatias com onda dupla, rajadas de vento, dobras (encolhe/estica) e luz conforme a inclinação */
  drawCloth(g, tex, bx, by, bw, bh, now, seed, unf){
    const n = Math.max(24, Math.round(bw/4)), sw = bw/n, gust = .6 + .4*Math.sin(now*.37 + seed) + .25*Math.sin(now*1.3 + seed*2);
    const hh = bh*unf; if(hh < 1) return;
    for(let i=0;i<n;i++){
      const u = i/n, ph = now*2.1 - i*.23 + seed, ph2 = now*3.3 - i*.51 + seed*1.7;
      const off = (Math.sin(ph)*3 + Math.sin(ph2)*1.2)*gust, slope = Math.cos(ph)*.9 + Math.cos(ph2)*.5;
      const sq = 1 - .07*Math.abs(Math.sin(ph))*gust;                 // dobra: a fatia encurta um pouco
      const yy = by + off + (bh - hh) + (bh*(1-sq))/2;
      g.drawImage(tex, i*sw*2, 0, sw*2+1, tex.height, bx + i*sw, yy, sw+.7, hh*sq);
      const lit = slope*gust; g.fillStyle = lit > 0 ? `rgba(255,255,255,${Math.min(.2, lit*.1)})` : `rgba(0,0,0,${Math.min(.32, -lit*.17)})`;
      g.fillRect(bx + i*sw, yy, sw+.7, hh*sq);
    }
    // mãos segurando as bordas
    g.fillStyle = '#e0ac7e'; for(let i=0;i<=n;i+=Math.max(4, Math.round(n/7))){ const ph = now*2.1 - i*.23 + seed; g.beginPath(); g.arc(bx + i*sw, by + Math.sin(ph)*3*gust + bh, 1.6, 0, Math.PI*2); g.fill(); }
  }
  /* mosaico: a torcida levanta cartões e forma as cores e o nome do clube */
  drawMosaic(g, Z, now, alpha){
    const C = this.o.crowd || {}, home = C.home || {c1:'#c33', c2:'#fff'}, w = Z.bx-Z.ax, h = Z.by-Z.ay; if(w < 20 || h < 12) return;
    if(!this._mos || this._mos.w !== w || this._mos.h !== h){ const cv = document.createElement('canvas'); cv.width = Math.round(w); cv.height = Math.round(h); const t = cv.getContext('2d');
      const n = 9; for(let q=0;q<n;q++){ t.fillStyle = q%2 ? home.c1 : home.c2; t.fillRect(q*w/n, 0, w/n + 1, h); }
      t.fillStyle = isLight(home.c1) ? '#111' : home.c1; t.fillRect(0, h*.28, w, h*.44);
      t.fillStyle = isLight(home.c1) ? home.c2 : '#fff'; t.textAlign = 'center'; t.textBaseline = 'middle'; let fs = Math.round(h*.4); t.font = `800 ${fs}px 'Barlow Condensed', sans-serif`;
      const txt = (C.name || C.short || '').toUpperCase(); while(t.measureText(txt).width > w*.9 && fs > 6){ fs--; t.font = `800 ${fs}px 'Barlow Condensed', sans-serif`; } t.fillText(txt, w/2, h/2 + 1);
      // pixeliza em "cartões"
      const px = 3.2, out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height; const o = out.getContext('2d'); o.imageSmoothingEnabled = false;
      const sm = document.createElement('canvas'); sm.width = Math.max(1, Math.round(w/px)); sm.height = Math.max(1, Math.round(h/px)); sm.getContext('2d').drawImage(cv, 0, 0, sm.width, sm.height);
      o.drawImage(sm, 0, 0, sm.width, sm.height, 0, 0, out.width, out.height);
      o.fillStyle = 'rgba(0,0,0,.22)'; for(let x=0;x<out.width;x+=px) o.fillRect(x, 0, .6, out.height); for(let y=0;y<out.height;y+=px) o.fillRect(0, y, out.width, .6);
      this._mos = {cv: out, w, h}; }
    g.globalAlpha = alpha; g.drawImage(this._mos.cv, Z.ax, Z.ay, w, h);
    // brilho correndo e alguns cartões virando
    const sx = ((now*60) % (w + 60)) - 30; const gr = g.createLinearGradient(Z.ax + sx - 20, 0, Z.ax + sx + 20, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(Z.ax, Z.ay, w, h);
    g.fillStyle = 'rgba(0,0,0,.35)'; for(let i=0;i<18;i++){ const x = Z.ax + ((i*97.3 + Math.floor(now*3)*31) % w), y = Z.ay + ((i*53.1 + Math.floor(now*3)*17) % h); g.fillRect(x, y, 3.2, 3.2); }
    g.globalAlpha = 1;
  }
  drawStands(g, dt){
    const F = this.standsFrames(), C = this.o.crowd || {}, now = performance.now()/1000;
    const party = this.celebrate && this.celebrate.side === (C.homeSide ?? 0);
    const k = Math.floor(now * (party ? 9 : 2.6)) % F.length;            // comemorando: pula tudo mais rápido
    g.save(); g.setTransform(1,0,0,1,0,0); g.drawImage(F[k], 0, 0); g.restore();
    const B = this._stb, dp = this.dpr; if(!B) return;
    g.save(); g.setTransform(dp,0,0,dp,0,0);
    // bandeirinhas na mão de alguns torcedores
    (this._fans||[]).forEach(f=>{ if(!f.flag) return; const w = Math.sin(now*4 + f.ph)*2.2;
      g.strokeStyle = '#ddd'; g.lineWidth = .8; g.beginPath(); g.moveTo(f.x+1.6, f.y); g.lineTo(f.x+1.6, f.y-8); g.stroke();
      g.fillStyle = f.flag; g.beginPath(); g.moveTo(f.x+1.6, f.y-8); g.quadraticCurveTo(f.x+5, f.y-8 + w*.5, f.x+8, f.y-7 + w); g.lineTo(f.x+8, f.y-3.5 + w); g.quadraticCurveTo(f.x+5, f.y-4 + w*.5, f.x+1.6, f.y-4.5); g.fill(); });
    this.drawBoards(g, now);
    // mosaico na entrada dos times, no começo do jogo e nos gols do mandante
    // o que fica escondido atrás do telão e dos controles não recebe bandeirão nem mosaico
    if(!this._occT || now - this._occT > 1){ this._occT = now; const cr = this.cv.getBoundingClientRect();
      this._occ = [...document.querySelectorAll('.m2d .telao, .m2d .hud, #mctl, .mctl')].map(e=>e.getBoundingClientRect()).filter(r=>r.width && r.height)
        .map(r=>({x0:r.left-cr.left, y0:r.top-cr.top, x1:r.right-cr.left, y1:r.bottom-cr.top})); }
    const hidden = (x0, y0, x1, y1) => { const a = (x1-x0)*(y1-y0) || 1; let cov = 0; (this._occ||[]).forEach(o=>{ const w = Math.min(x1,o.x1) - Math.max(x0,o.x0), h = Math.min(y1,o.y1) - Math.max(y0,o.y0); if(w > 0 && h > 0) cov += w*h; }); return cov/a; };
    const Zs = this._zones || [], endZ = Zs.filter(Z=>Z.horiz).map(Z=>({Z, v:(Z.bx-Z.ax)*(Z.by-Z.ay)*(1 - hidden(Z.ax, Z.ay, Z.bx, Z.by))})).sort((a,b)=>b.v-a.v).map(o=>o.Z)[0];
    this._t0 = this._t0 || now;
    const since = now - this._t0, homeParty = party;
    let mosZ = null;
    if(C.mosaic && endZ){ const a = this.intro ? 1 : since < 28 ? clamp((28 - since)/3, 0, 1) : homeParty ? .95 : 0; if(a > .01) this.drawMosaic(g, endZ, now, a); if(a > .3) mosZ = endZ; }
    // bandeirões: cada um no seu setor, aparecem e somem (desenrolando) ao longo do jogo
    const TF = C.tifos || (C.big ? [{t:'stripes', text: C.banner || ''}] : []);
    if(TF.length){
      const slots = [];
      Zs.filter(Z=>Z.horiz).forEach(Z=>{ const zh = Z.by - Z.ay, zw = Z.bx - Z.ax; if(zh < 16) return;
        const bh = Math.min(zh - 6, 48), y = Z.far==='-' ? Z.by - bh - 4 : Z.ay + 3;
        // o setor é dividido em 2 ou 3 panos lado a lado (larguras diferentes); se o do meio ficar atrás do telão, sobram os das pontas
        const n = zw > 330 ? 3 : 2, sh = n===3 ? [.4, .3, .3] : [.56, .44], gap = 6; let x0 = Z.ax + 3;
        sh.forEach((f, q)=>{ const ww = (zw - 6 - gap*(n-1))*f; slots.push({x: x0, y, w: ww, h: bh, main: q===0}); x0 += ww + gap; });
        slots.push({x: Z.ax + zw*.18, y, w: zw*.64, h: bh, alt: true}); });   // reserva: só entra se os outros ficarem escondidos
      for(let i = slots.length-1; i >= 0; i--){ const sl = slots[i]; if(hidden(sl.x, sl.y, sl.x+sl.w, sl.y+sl.h) > .25) slots.splice(i, 1); }
      Zs.filter(Z=>!Z.horiz).forEach(Z=>{ const zw = Z.bx - Z.ax, zh = Z.by - Z.ay; if(zw < 22) return;
        slots.push({x: Z.ax + 2, y: Z.ay + zh*.3, w: zw - 4, h: Math.min(zh*.4, 60), vert: true}); });
      for(let i = slots.length-1; i >= 0; i--){ const sl = slots[i]; if(hidden(sl.x, sl.y, sl.x+sl.w, sl.y+sl.h) > .25) slots.splice(i, 1); }
      if(mosZ) for(let i = slots.length-1; i >= 0; i--){ const sl = slots[i]; if(sl.y >= mosZ.ay - 2 && sl.y + sl.h <= mosZ.by + 2 && sl.x >= mosZ.ax - 2 && sl.x + sl.w <= mosZ.bx + 2) slots.splice(i, 1); }   // mosaico de pé: sem bandeirão por cima
      { const kept = []; slots.forEach(sl=>{ if(!kept.some(k=>sl.x < k.x+k.w && k.x < sl.x+sl.w && sl.y < k.y+k.h && k.y < sl.y+sl.h)) kept.push(sl); }); slots.length = 0; slots.push(...kept); }
      this._tx = this._tx || {};
      // cada lugar da arquibancada mostra um pano; os panos se revezam e cada um tem o seu tamanho
      slots.forEach((sl, j)=>{
        const rot = Math.floor((since + j*11)/34), want = TF.length===1 ? 0 : j===0 && !(rot % 3) ? 0 : (j + rot) % TF.length;
        const st = this._tx[j] = this._tx[j] || {u: 0, cur: want};
        const show = st.cur===want && (j===0 || this.intro || homeParty || ((since + j*13) % 37) < 27);
        st.u = clamp(st.u + (show ? 1 : -1)*.02, 0, 1);
        if(st.u <= 0){ st.cur = want; return; }
        const T = TF[st.cur]; if(!T) return;
        let {x, y, w, h} = sl; const k = T.sz || 1;
        const ww = w*(sl.vert ? 1 : (T.t==='crest' || T.t==='mascot' ? Math.min(1, h*2.6*k/w) : k)), hh = h*(sl.vert ? k : .72 + .28*k);
        x += (w - ww)/2 + (T.t==='crest' && sl.main ? Math.sin(since*.12)*(w - ww)/2 : 0); y += sl.vert ? (h - hh)/2 : (sl.y > this.H/2 ? 0 : h - hh); w = ww; h = hh;
        const key = T.t + '|' + Math.round(w) + '|' + Math.round(h) + '|' + (T.text||'') + (sl.vert ? 'v' : '');
        if(!st.tex || st.key !== key){ st.key = key; st.tex = sl.vert ? this.tifoTex(T, h, w) : this.tifoTex(T, w, h); }
        if(sl.vert){ g.save(); g.translate(x + w/2, y + h/2); g.rotate(-Math.PI/2); this.drawCloth(g, st.tex, -h/2, -w/2, h, w, now, j*1.9, st.u); g.restore(); }
        else this.drawCloth(g, st.tex, x, y, w, h, now, j*1.9, st.u);
      });
    }
    if(C.big){
      // sinalizadores: chama forte, faíscas e fumaça colorida que sobe e se espalha com o vento
      this._fl = this._fl || Array.from({length: 9}, (_,i)=>{ const top = i%2===0;
        return {x: B.x0 + (i+.5)*(B.x1-B.x0)/9 + rnd(-8,8), y: top ? Math.max(8, B.y0 - rnd(8, Math.max(9, B.y0-12))) : Math.min(this.H - 8, B.y1 + rnd(8, Math.max(9, this.H - B.y1 - 12))),
          c: i%3===0 ? '#ff3b1f' : (C.home||{}).c1 || '#ff3b1f', smoke: i%3===2 ? '#e9e9e9' : ((C.home||{}).c1 || '#c9c9c9'), ph: rnd(0,6)}; });
      const wind = Math.sin(now*.3)*.6 + .4;
      this._fl.forEach(f=>{
        for(let k2=0;k2<9;k2++){ const t = ((now*.22 + k2/9 + f.ph) % 1), r = 4 + t*22;      // fumaça: bolhas que sobem, crescem e somem
          g.globalAlpha = .34*(1-t)*(t < .08 ? t/.08 : 1); g.fillStyle = f.smoke;
          g.beginPath(); g.arc(f.x + wind*t*34 + Math.sin(t*6+f.ph)*5, f.y - t*48, r, 0, Math.PI*2); g.fill(); }
        const fl = .75 + .25*Math.sin(now*23 + f.ph)*Math.sin(now*9.1 + f.ph);
        const gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, 24*fl); gr.addColorStop(0, 'rgba(255,255,235,1)'); gr.addColorStop(.18, 'rgba(255,220,150,.95)'); gr.addColorStop(.42, f.c); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.globalAlpha = .95; g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, 24*fl, 0, Math.PI*2); g.fill();
        g.fillStyle = '#fff6d8'; for(let k3=0;k3<6;k3++){ const a = now*7 + k3*1.05 + f.ph, d = 5 + ((now*30 + k3*13) % 12); g.globalAlpha = .8; g.fillRect(f.x + Math.cos(a)*d, f.y - Math.abs(Math.sin(a))*d, 1.3, 1.3); }
        g.globalAlpha = 1;
      });
    }
    g.restore();
  }
  drawPitch(g){
    g.fillStyle = this.bgC || (this.bgC = typeof palHex==='function' ? palHex('#0b2015') : '#0b2015'); g.fillRect(0,0,this.W,this.H);
    this.drawStands(g);
    const [a,b,c,d] = this.mat(), k = this.s*this.zoom, px = 1/k, dp = this.dpr;
    g.save(); g.setTransform(dp*a, dp*b, dp*c, dp*d, dp*(this.ox - a*this.cx - c*this.cz), dp*(this.oy - b*this.cx - d*this.cz));
    const n = 14, wv = 2*(PL+3.5)/n;
    for(let i=0;i<n;i++){ g.fillStyle = i%2 ? '#1f6b38' : '#237541'; g.fillRect(-PL-3.5+i*wv, -PW-5.5, wv + px, 2*PW+11); }
    g.strokeStyle = 'rgba(212,175,55,.45)'; g.lineWidth = px; g.strokeRect(-PL-3.5, -PW-5.5, 2*(PL+3.5), 2*PW+11);
    const LWm = Math.max(1.5*px, .14); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = LWm; g.lineJoin = 'round';
    const rect = (x0,z0,x1,z1)=>g.strokeRect(x0, z0, x1-x0, z1-z0);
    rect(-PL,-PW,PL,PW);
    g.beginPath(); g.moveTo(0,-PW); g.lineTo(0,PW); g.stroke();
    g.beginPath(); g.arc(0,0,9.15,0,Math.PI*2); g.stroke();
    [-1,1].forEach(sd=>{
      const gx = sd*PL;
      rect(Math.min(gx, gx-sd*16.5), -20.16, Math.max(gx, gx-sd*16.5), 20.16);
      rect(Math.min(gx, gx-sd*5.5), -9.16, Math.max(gx, gx-sd*5.5), 9.16);
      g.beginPath(); g.arc(gx-sd*11, 0, 9.15, sd>0 ? Math.PI-0.93 : -0.93, sd>0 ? Math.PI+0.93 : 0.93); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(gx-sd*11, 0, Math.max(1.5*px,.22), 0, Math.PI*2); g.fill();
      const rip = this.ripple && this.ripple.s===sd ? Math.sin(this.ripple.t*18)*Math.max(0,1-this.ripple.t/1.4)*.5 : 0;
      const x0 = gx, x1 = gx + sd*2.2 + rip*sd, z0 = -3.66, z1 = 3.66;
      g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(Math.min(x0,x1), z0, Math.abs(x1-x0), z1-z0);
      g.save(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = px;
      for(let q=1;q<6;q++){ const zz = z0 + (z1-z0)*q/6; g.beginPath(); g.moveTo(x0,zz); g.lineTo(x1,zz); g.stroke(); }
      for(let q=1;q<3;q++){ const xx = x0 + (x1-x0)*q/3; g.beginPath(); g.moveTo(xx,z0); g.lineTo(xx,z1); g.stroke(); }
      g.restore();
      g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(2*px,.25); g.strokeRect(Math.min(x0, gx+sd*2.2), z0, 2.2, z1-z0);
      g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = LWm;
    });
    [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([u,v])=>{ g.beginPath(); g.arc(u*PL, v*PW, 1, u>0?(v>0?Math.PI:Math.PI/2):(v>0?-Math.PI/2:0), u>0?(v>0?1.5*Math.PI:Math.PI):(v>0?0:Math.PI/2)); g.stroke(); });
    g.restore();
  }
  drawButton(g, p, r){
    const [x, y] = this.S(p.x, p.z), A = p.anim, t = p.at;
    let sc = 1, lift = 0, alpha = 1;
    if(A==='kick' || A==='shoot' || A==='touch') sc = 1 + (A==='touch'?.08:.18)*Math.sin(Math.min(1,t/.35)*Math.PI);
    if(A==='tackle') sc = 1 + .14*Math.max(0, 1-t/.5);
    if(A==='header') lift = Math.sin(Math.min(1,t/.6)*Math.PI)*.55;
    if(A==='dive') lift = Math.sin(Math.min(1,t/.55)*Math.PI)*.45;
    if(A==='cel_arms') lift = Math.abs(Math.sin(t*7 + (p.idx||0)))*.32;
    if(A==='sad') alpha = .7;
    if(A==='beaten' && t < .8) sc = .9;
    const R = r*sc*(1+lift*.35), dy = lift*r*.9;
    g.globalAlpha = alpha*g.globalAlpha;
    // botão chapado: sombra dura deslocada, cor sólida, contorno escuro e filete na cor 2 (sem brilho nem degradê)
    const off = r*.24 + dy*.5, cy = y - dy, ink = '#0a1d13';
    g.fillStyle = 'rgba(5,17,10,.85)'; g.beginPath(); g.arc(x + off, y + off, R, 0, Math.PI*2); g.fill();
    g.fillStyle = p.c1; g.beginPath(); g.arc(x, cy, R, 0, Math.PI*2); g.fill();
    g.strokeStyle = ink; g.lineWidth = Math.max(1.2, R*.13); g.stroke();
    g.strokeStyle = p.c2; g.lineWidth = Math.max(1, R*.14); g.beginPath(); g.arc(x, cy, R*.7, 0, Math.PI*2); g.stroke();
    // para onde ele está virado: um "bico" na borda do botão
    if(p.face!=null && !p.isRef){ const fa = p.face, [fx, fz] = this.Dv(Math.sin(fa), Math.cos(fa));
      g.fillStyle = p.c2; g.beginPath(); g.moveTo(x + fx*R*1.4, cy + fz*R*1.4); g.lineTo(x + fx*R*.9 - fz*R*.4, cy + fz*R*.9 + fx*R*.4); g.lineTo(x + fx*R*.9 + fz*R*.4, cy + fz*R*.9 - fx*R*.4); g.closePath(); g.fill();
      g.strokeStyle = ink; g.lineWidth = 1.2; g.stroke(); }
    // instrução: setinha para o ataque (ofensiva) ou para o próprio gol (defensiva); losango nas especiais
    if(p.ins && p.ins.cat && this.o.showIns !== false){ const sgn = p.ins.cat==='def' ? -1 : 1, [ux, uy] = this.Dv(p.dir*sgn, 0), qx = x + ux*R*1.75, qy = cy + uy*R*1.75, h = R*.55;
      g.fillStyle = '#f2c94c'; g.strokeStyle = '#0a1d13'; g.lineWidth = 1.2; g.beginPath();
      if(p.ins.cat==='esp'){ g.moveTo(qx, qy-h*.7); g.lineTo(qx+h*.7, qy); g.lineTo(qx, qy+h*.7); g.lineTo(qx-h*.7, qy); }
      else { g.moveTo(qx + ux*h, qy + uy*h); g.lineTo(qx - ux*h*.4 - uy*h*.8, qy - uy*h*.4 + ux*h*.8); g.lineTo(qx - ux*h*.4 + uy*h*.8, qy - uy*h*.4 - ux*h*.8); }
      g.closePath(); g.fill(); g.stroke(); }
    // cansado: gotas de suor; em má fase: setinha vermelha para baixo
    if(!p.isRef && !p.off && R > 5){
      if((p.ef ?? 1) < .8){ const n = p.ef < .7 ? 2 : 1, ph = (this.now||0)*3 + p.idx; g.fillStyle = '#7fd3ff'; g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1;
        for(let k=0;k<n;k++){ const dx = x + R*(k ? -1.15 : 1.15), dy = cy - R*1.05 + ((ph + k*.5) % 1)*R*.7, r2 = R*.26;
          g.beginPath(); g.moveTo(dx, dy - r2*1.6); g.quadraticCurveTo(dx + r2, dy, dx, dy + r2); g.quadraticCurveTo(dx - r2, dy, dx, dy - r2*1.6); g.fill(); g.stroke(); } }
      if((p.form||0) < -.45){ const qx = x - R*1.25, qy = cy + R*.9, h = R*.38; g.fillStyle = '#ff5a4f'; g.beginPath(); g.moveTo(qx, qy + h); g.lineTo(qx - h*.8, qy - h*.4); g.lineTo(qx + h*.8, qy - h*.4); g.closePath(); g.fill(); }
    }
    if(p.num!=='' && R > 6){ g.fillStyle = p.numC; g.font = `800 ${Math.round(R*.95)}px 'Barlow Condensed', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(p.num), x, cy + R*.06); }
    g.globalAlpha = 1;
  }
  draw(dt){
    const g = this.g, b = this.b, R = this.replay, C = this.celebrate;
    if(this.ripple){ this.ripple.t += dt; if(this.ripple.t > 2) this.ripple = null; }
    // lance de decisão: câmera fecha no jogador com a bola, olhando para o gol (quem está no quadro é quem pode receber)
    const U = this.ui && this.ui.zoomField && this.ui.c ? this.ui : null, ud = U ? (U.c.side===0 ? 1 : -1) : 0;
    const wantZoom = R ? 2.1 : U ? (U.zoom || 2.35) : C ? 1.45 : 1;
    const fx = R ? b.x : U ? (U.fx ?? U.c.x + ud*9) : C ? C.p.x : 0, fz = R ? b.z : U ? (U.fz ?? U.c.z*.7) : C ? C.p.z : 0;
    const k = 1-Math.exp(-(R?6:U?5:2.5)*dt);
    this.zoom = lerp(this.zoom, wantZoom, k);
    this.cx = lerp(this.cx, wantZoom>1 ? clamp(fx, -PL+PL/wantZoom, PL-PL/wantZoom) : 0, k);
    this.cz = lerp(this.cz, wantZoom>1 ? clamp(fz, -PW+PW/wantZoom, PW-PW/wantZoom) : 0, k);
    g.setTransform(this.dpr,0,0,this.dpr,0,0);
    this.drawPitch(g);
    const r = Math.max(this.vert ? 9.5 : 8, (this.vert ? 1.85 : 1.55)*this.s*this.zoom);
    const own = this.owner();
    // rastro do passe/chute em andamento
    if(b.mode==='pass' || b.mode==='shot'){ g.save(); g.strokeStyle = b.mode==='shot' ? 'rgba(255,214,102,.55)' : 'rgba(255,255,255,.28)'; g.setLineDash([4,5]); g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(...this.S(b.from.x, b.from.z)); g.lineTo(...this.S(b.x, b.z)); g.stroke(); g.restore(); }
    // choque da falta
    if(this.bump){ this.bump.t += dt; const k = this.bump.t/.6; if(k >= 1) this.bump = null; else { g.save(); g.globalAlpha = 1-k; g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.arc(...this.S(this.bump.x, this.bump.z), r*(1.2 + k*2.2), 0, Math.PI*2); g.stroke(); g.restore(); } }
    // falta se armando: linha de quem vai no bote
    if(this.pfoul){ const P = this.pfoul; g.save(); g.strokeStyle = 'rgba(255,120,90,.55)'; g.setLineDash([3,4]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(...this.S(P.F.x, P.F.z)); g.lineTo(...this.S(P.V.x, P.V.z)); g.stroke(); g.restore(); }
    if(own){ g.save(); g.strokeStyle = 'rgba(212,175,55,.95)'; g.lineWidth = 2; g.beginPath(); g.arc(...this.S(own.x, own.z), r*1.45, 0, Math.PI*2); g.stroke(); g.restore(); }
    this.drawOfficials(g, r, dt);
    this.drawSubs(g, r, dt);
    if(this.medWalk){ const M = this.medWalk; M.t += dt; if(M.t >= M.dur) this.medWalk = null; }
    [...this.players, this.ref].filter(p=>!(this.intro && p.hidden)).map(p=>[p, this.S(p.x, p.z)[1]]).sort((a,c)=>a[1]-c[1]).map(q=>q[0]).forEach(p=>{
      const MW = this.medWalk;
      if(MW && MW.p===p){ const k = clamp(MW.t/MW.dur, 0, 1), e = k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2, ox = p.x, oz = p.z;
        p.x = lerp(MW.from[0], MW.to[0], e); p.z = lerp(MW.from[1], MW.to[1], e); this.drawButton(g, p, r); p.x = ox; p.z = oz; return; }
      const C = p.cer;
      if(C){ const it = C.items.find(q=>q.p===p); if(it){ const P = this.subPose(C, it), ox = p.x, oz = p.z; p.x = P.inn[0]; p.z = P.inn[1]; this.drawButton(g, p, r); p.x = ox; p.z = oz; return; } }
      this.drawButton(g, p, p.isRef ? r*.72 : r); });
    if(this.intro) this.drawIntro(g, r);
    if(b.mode!=='dead' || this.restart){
      const bh = Math.max(0, b.y||0), br = Math.max(4.5, .55*this.s*this.zoom)*(1+bh*.06);
      const [bsx, bsy] = this.S(b.x, b.z);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(bsx+bh*1.2*this.zoom, bsy+bh*1.6*this.zoom, br*.9, br*.8, 0, 0, Math.PI*2); g.fill();
      const bx = bsx, by = bsy - bh*2.2*this.zoom;
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(bx, by, br, 0, Math.PI*2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(bx + br*.12, by - br*.08, br*.3, 0, Math.PI*2); g.fill();
    }
    // nome de quem está com a bola, logo acima dele
    if(own && !this.intro && !own.isRef && own.name){ const [ox, oy] = this.S(own.x, own.z), nm = String(own.name).split(' ').slice(-1)[0];
      g.save(); g.font = `700 ${this.vert ? 12 : 11}px 'Barlow Condensed', sans-serif`; const tw = g.measureText(nm).width + 16, h = 17;
      const x = clamp(ox, tw/2 + 4, this.W - tw/2 - 4), y = Math.max(h, oy - r*1.75 - h/2 - 3);
      g.fillStyle = 'rgba(6,14,10,.88)'; g.beginPath(); g.roundRect ? g.roundRect(x - tw/2, y - h/2, tw, h, 4) : g.rect(x - tw/2, y - h/2, tw, h); g.fill();
      g.fillStyle = own.c1; g.fillRect(x - tw/2 + 4, y - 3, 4, 6);
      g.strokeStyle = 'rgba(212,175,55,.6)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#f4f1e6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm, x + 3, y + 1);
      g.beginPath(); g.moveTo(x - 4, y + h/2); g.lineTo(x + 4, y + h/2); g.lineTo(x, y + h/2 + 4); g.closePath(); g.fillStyle = 'rgba(6,14,10,.88)'; g.fill(); g.restore(); }
    // cartões levantados pelo árbitro
    this.players.forEach(p=>{ if(!p.med) return; const [x, y0] = this.S(p.x, p.z), y = y0 - r*1.9, s = r*.7;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, s, 0, Math.PI*2); g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#d62828'; g.fillRect(x - s*.18, y - s*.6, s*.36, s*1.2); g.fillRect(x - s*.6, y - s*.18, s*1.2, s*.36); });
    this.cards.forEach(c=>{ if(c.p.off && c.t > 2.2) return; const [x0c, y0c] = this.S(c.p.x, c.p.z), x = x0c + r*.9, y = y0c - r*1.9, k = Math.min(1, c.t*5);
      g.save(); g.translate(x, y); g.rotate(-.18); g.scale(k, k);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-r*.42+2, -r*.6+2, r*.84, r*1.2);
      g.fillStyle = c.c==='r' ? '#d62828' : '#f2c230'; g.fillRect(-r*.42, -r*.6, r*.84, r*1.2); g.restore(); });
    // aviso da bola parada
    if(this.whistle && !R){ const w = this.whistle, a = Math.min(1, w.t*6, (1.8-w.t)*3);
      g.globalAlpha = Math.max(0,a); g.font = `700 13px 'Barlow Condensed', sans-serif`; const tw = g.measureText(w.text).width + 22;
      const [wx, wy] = this.S(w.x, w.z), x = clamp(wx, tw/2+6, this.W-tw/2-6), y = clamp(wy - r*3, this.vert ? 70 : 40, this.H-60);
      g.fillStyle = 'rgba(6,18,11,.9)'; g.beginPath(); g.roundRect ? g.roundRect(x-tw/2, y-12, tw, 24, 4) : g.rect(x-tw/2, y-12, tw, 24); g.fill();
      g.strokeStyle = '#d4af37'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#e9cd6b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(w.text, x, y+1); g.globalAlpha = 1; }
    if(this.fade > 0) this.drawWipe(g);
  }
  drawWipe(g){
    const W = this.W, H = this.H, f = this.fade, inn = this.fadeDir >= 0 && !this.wipeOut;
    if(this.fadeDir > 0) this.wipeOut = false; else if(this.fadeDir < 0) this.wipeOut = true;
    const e = f<.5 ? 2*f*f : 1-Math.pow(-2*f+2,2)/2, sk = H*.35, span = W + sk*2;
    // entrando: a borda da frente avança da esquerda; saindo: a borda de trás avança e a cortina sai pela direita
    const front = this.wipeOut ? W + sk : -sk + e*span, back = this.wipeOut ? -sk + (1-e)*span : -sk*2;
    const L = this.wipeOut ? back : -sk*2, R = this.wipeOut ? W + sk*2 : front;
    const H0 = this.o.home || {}, A0 = this.o.away || {};
    const band = (x0, x1, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x1, 0); g.lineTo(x1 - sk, H); g.lineTo(x0 - sk, H); g.closePath(); g.fill(); };
    g.save();
    band(L, R, '#0b1f15');
    band(R - 26, R - 14, H0.c1 || '#d4af37'); band(R - 12, R - 4, '#d4af37'); band(L + 4, L + 12, A0.c1 || '#d4af37');
    // listras finas de "TV" e a marca no centro enquanto cobre
    g.globalAlpha = .07; g.fillStyle = '#fff'; for(let y=0;y<H;y+=6) g.fillRect(Math.max(0,L), y, Math.min(W, R) - Math.max(0,L), 2); g.globalAlpha = 1;
    if(e > .6){ g.globalAlpha = clamp((e-.6)/.3, 0, 1); g.fillStyle = '#d4af37'; g.font = `800 ${Math.round(Math.min(W,H)*.06)}px 'Barlow Condensed', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('FUTEBOL CARREIRA', W/2, H/2); g.globalAlpha = 1; }
    g.restore();
  }
  drawIntro(g, r){
    const I = this.intro, H = this.o.home, A = this.o.away;
    // boca do túnel
    const [tx, ty] = this.S(0, PW + 1.2), [tdx, tdy] = this.Dv(0, 1);
    const tr = Math.abs(tdx) > .5 ? [tdx>0 ? tx : tx - r*1.6, ty - r*2.4, r*1.6, r*4.8] : [tx - r*2.4, tdy>0 ? ty : ty - r*1.6, r*4.8, r*1.6];
    g.fillStyle = 'rgba(5,16,10,.92)'; g.fillRect(...tr);
    g.strokeStyle = '#d4af37'; g.lineWidth = 1.5; g.strokeRect(...tr);
    const a = Math.min(1, I.t*1.5) * (I.endT && I.t > I.endT - .2 ? Math.max(0, 1-(I.t-I.endT+.2)*1.6) : 1); if(a <= 0) return;
    g.globalAlpha = a;
    const cx = this.W/2, cy = this.oy - (2*(this.vert ? PL : PW)*this.s)*.33;   // acima da fila, sem cobrir os jogadores perfilados
    const w = Math.min(this.W*(this.vert ? .92 : .7), 420), h = 80;
    g.fillStyle = 'rgba(8,24,15,.92)'; g.beginPath(); g.roundRect ? g.roundRect(cx-w/2, cy-h/2, w, h, 8) : g.rect(cx-w/2, cy-h/2, w, h); g.fill();
    g.strokeStyle = 'rgba(212,175,55,.55)'; g.lineWidth = 1; g.stroke();
    const nail = (nx, ny)=>{ const gr = g.createRadialGradient(nx-1.2, ny-1.4, .5, nx, ny, 4.5); gr.addColorStop(0,'#fff6cf'); gr.addColorStop(.4,'#d4af37'); gr.addColorStop(1,'#7a5c17'); g.fillStyle = gr; g.beginPath(); g.arc(nx, ny, 4.5, 0, Math.PI*2); g.fill(); };
    nail(cx-w/2+10, cy-h/2+10); nail(cx+w/2-10, cy-h/2+10);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#e9cd6b'; g.font = `700 13px 'Barlow Condensed', sans-serif`;
    g.fillText(!I.endT || I.t < I.endT ? (I.lineAt ? 'EXECUÇÃO DOS HINOS' : 'ENTRADA DOS TIMES') : 'BOLA ROLANDO EM INSTANTES', cx, cy-22);
    g.font = `700 26px 'Barlow Condensed', sans-serif`;
    const hn = (H.name||'').toUpperCase(), an = (A.name||'').toUpperCase();
    g.fillStyle = '#eef2ea'; g.textAlign = 'right'; g.fillText(hn, cx-16, cy+2); g.textAlign = 'left'; g.fillText(an, cx+16, cy+2);
    g.textAlign = 'center'; g.fillStyle = '#9bb3a2'; g.font = `700 16px 'Barlow Condensed', sans-serif`; g.fillText('x', cx, cy+2);
    g.fillStyle = H.c1; g.fillRect(cx - w/2 + 12, cy-4, 6, 12); g.fillStyle = A.c1; g.fillRect(cx + w/2 - 18, cy-4, 6, 12);
    if(this.o.title){ g.fillStyle = '#9bb3a2'; g.font = `500 12px Barlow, sans-serif`; g.fillText(this.o.title, cx, cy+26); }
    if(I.t > 1.5 && I.t < 8){ g.fillStyle = 'rgba(238,242,234,.55)'; g.font = `600 10px Barlow, sans-serif`; g.fillText('toque para pular', cx, this.H - 44); }
    g.globalAlpha = 1;
  }
  /* transição: cortina na horizontal (entra pela esquerda, a cena troca com a tela coberta e ela sai pela direita) */
  stepFade(dt){
    if(!this.fadeDir) return;
    this.fade = clamp(this.fade + this.fadeDir*dt*2.4, 0, 1);
    if(this.fade>=1 && this.fadeDir>0){ this.fadeDir = -1; const f = this.afterFade; this.afterFade = null; if(f) f(); }
    if(this.fade<=0 && this.fadeDir<0) this.fadeDir = 0;
  }
  /* a aceleração (2x, 4x...) vale só com a bola rolando; comemoração, VAR, trocas, cartões e transições em tempo normal */
  get liveScale(){ return (this.celebrate || this.varCk || this.pendingVar || this.intro || this.fadeDir) ? 1 : this.timeScale; }   // cartão, troca e atendimento usam a pausa em tempo real
  loop(now){
    if(this.dead) return;
    this.raf = requestAnimationFrame(this.loop);   // o próximo quadro vem sempre, mesmo se algo falhar neste
    const dt = clamp((now-this.last)/1000, 0, .05); this.last = now; this.now = now/1000;
    if(this.hold > 0 && !this.paused) this.hold -= dt;
    try {
      if(!this.paused){
        this.stepFade(dt);
        if(this.replay) this.stepReplay(dt);
        else if(this.entering) this.stepEntering(dt);
        else { const sdt = dt*this.liveScale, n = Math.max(1, Math.ceil(sdt/.025)); for(let i=0;i<n;i++) this.step(sdt/n); this.trackHeat(sdt); }
      }
      this._err = 0;
    } catch(e){
      // um lance com erro não pode travar a partida: depois de alguns quadros com falha, o lance é descartado e o jogo segue
      if(!this._err) console.error('[campo]', e);
      if(++this._err > 20){ this._err = 0; try { if(this.seq && !this.seq.applied) this.applyEv(); } catch(_){}
        this.seq = null; this.restart = null; this.replay = null; this.subCers = []; this._subBatch = null; this.onBallOut = null; this._waitNext = null; this.hold = 0; this.pfoul = null; this.ui = null;
        try { this.kickoff ? this.players.forEach(p=>{ p.hidden = false; p.stun = 0; }) : 0; this.b.mode = 'loose'; } catch(_){} }
    }
    if(!this.paused) this.watchStall(dt);
    try { if(this.W) this.draw(this.paused ? 0 : dt); } catch(e){ if(!this._derr){ this._derr = 1; console.error('[campo/desenho]', e); } }
  }
}
let VIEW = null;
