/* =========================================================================
   Lances decisivos nas mãos do jogador
   - Chance de gol do seu time (cara a cara, finalização, falta direta):
     o jogo congela e você decide. Toque no gol = chute naquele canto;
     toque num companheiro = passe rasteiro; dois toques = lançamento por
     cima no espaço vazio, e ele corre atrás da bola.
   - Pênalti (a favor ou contra): cena própria com os jogadores desenhados
     como gente. Cobrando: toque onde quer chutar. Defendendo: toque onde
     o goleiro vai pular.
   - Desligado nas configurações (cfg.interact = false), o jogo segue como antes.
   ========================================================================= */
const GW = 3.66, GH = 2.44;                       // meia largura e altura do gol (m)
const gaussN = () => { let u = 0, v = 0; while(!u) u = Math.random(); while(!v) v = Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };

/* resultado do chute a partir da mira (tz, ty) — a chance que o lance já tinha pesa, a mira decide o resto */
function aimOutcome(S, c, tz, ty, pen){
  const ex = c ? Math.hypot((c.side===0 ? PL : -PL) - c.x, c.z) : 11;
  const fin = c && c.at ? clamp((c.at.fin || 65)/100, .3, .99) : .7;
  const sz = (pen ? .28 : .3 + ex*.028)*(1.35 - fin*.6), sy = (pen ? .2 : .18 + ex*.014)*(1.35 - fin*.6);
  const az = tz + gaussN()*sz, ay = Math.max(.05, ty + gaussN()*sy);
  const out = {tz: az, ty: ay};
  if(Math.abs(az) > GW + .14 || ay > GH + .1){
    if(Math.abs(Math.abs(az) - GW) < .3 && ay < GH) { out.kind = 'post'; out.tz = Math.sign(az)*3.6; }
    else if(ay > GH + .1){ out.kind = 'over'; out.ty = rnd(3, 4.2); }
    else { out.kind = 'wide'; out.tz = Math.sign(az)*rnd(4.4, 6.5); }
    return out;
  }
  if(pen) return out;                              // no pênalti o goleiro decide na cena
  const corner = Math.abs(az)/GW, edgeY = (ay < .5 || ay > 1.9) ? .18 : 0;
  const base = (S.ev.goal ? .55 : .1) + (S.bonus || 0);
  out.kind = Math.random() < clamp(base*1.3*(.45 + .75*corner + edgeY), .04, .93) ? 'goal' : 'save';
  if(out.kind==='save') out.tz = clamp(az, -GW + .3, GW - .3);
  return out;
}

{
  /* ---------- o chute é o gancho: antes dele, a decisão ---------- */
  const _shoot = View2D.prototype.shoot;
  View2D.prototype.shoot = function(c, S, o={}){
    if(S && S.aim){ return _shoot.call(this, c, S, o); }
    const my = this.o.mySide, on = this.o.interact && my!=null && !this.dead && !this.replay && S && S.type==='shot' && !S.uiDone && !(window.MATCH && MATCH.skip);
    if(!on || this.b.y > 1.2 || S.origin==='corner') return _shoot.call(this, c, S, o);
    if(S.origin==='penalty'){ S.uiDone = true; this.ui = {pen:true, t0:performance.now()}; penaltyScene(this, c, S, o, c.side===my); return; }
    if(c.side!==my || (S.uiN||0) >= 2) return _shoot.call(this, c, S, o);
    const mates = this.teams[my].filter(p=>p!==c && !p.off && !p.isGK);
    this.ui = {c, S, o, mates, t0: performance.now(), lim: 9000, last:null};
    bindDecideInput(this);
  };

  /* o resultado escolhido vai para a súmula pelo mesmo caminho de sempre */
  const _sh2 = View2D.prototype.shoot;
  View2D.prototype.shoot = function(c, S, o={}){
    if(S && S.aim){
      const A = S.aim; S.aim = null; S.ev.goal = A.kind==='goal'; if(!S.ev.goal) S.ev.var = false;
      const rr = Math.random; let first = true;
      Math.random = () => first ? (first = false, A.kind==='goal' ? 0 : A.kind==='save' ? .1 : A.kind==='wide' ? .5 : A.kind==='over' ? .75 : .9) : rr();
      try { _shoot.call(this, c, S, o); } finally { Math.random = rr; }
      // mira do jogador no lugar da sorteada
      const b = this.b; if(b.mode==='shot'){ b.tz = A.tz; b.ty = A.ty; const gk = this.gkOf(1-c.side); if(gk && gk.dive) gk.dive.z = A.kind==='save' ? A.tz : gk.dive.z; }
      return;
    }
    return _sh2.call(this, c, S, o);
  };

  /* enquanto decide, o campo congela (o relógio da partida também) */
  const _st = View2D.prototype.step;
  View2D.prototype.step = function(dt){
    const U = this.ui;
    if(U){ if(!U.pen && performance.now() - U.t0 > U.lim) decideAuto(this); return; }
    return _st.call(this, dt);
  };
  const bd = Object.getOwnPropertyDescriptor(View2D.prototype, 'busy');
  Object.defineProperty(View2D.prototype, 'busy', {configurable:true, get(){ return !!this.ui || bd.get.call(this); }});

  const _dr = View2D.prototype.draw;
  View2D.prototype.draw = function(dt){ _dr.call(this, dt); if(this.ui && !this.ui.pen) drawDecide(this); };
}

/* tela → mundo (inversa da projeção do campo) */
function scrToWorld(V, sx, sy){
  const [a,b,c,d] = V.mat(), det = a*d - b*c || 1, X = sx - V.ox, Y = sy - V.oy;
  return [V.cx + (d*X - c*Y)/det, V.cz + (-b*X + a*Y)/det];
}
function bindDecideInput(V){
  if(V._uiBound) return; V._uiBound = true;
  V.cv.addEventListener('pointerdown', e=>{
    const U = V.ui; if(!U || U.pen) return;
    e.stopPropagation();
    const r = V.cv.getBoundingClientRect(), [wx, wz] = scrToWorld(V, e.clientX - r.left, e.clientY - r.top);
    const dir = U.c.side===0 ? 1 : -1, gx = wx*dir;
    // gol: zona generosa em volta da boca do gol
    if(gx > PL - 7 && Math.abs(wz) < 9.5){
      const tz = clamp(wz*dir, -9.5, 9.5)*(GW + .9)/9.5*dir, ty = clamp((gx - (PL - 7))/9*3, .15, 3);
      decideShot(V, tz*dir, ty); return;
    }
    let best = null; U.mates.forEach(p=>{ const dd = Math.hypot(p.x - wx, p.z - wz); if(dd < 6 && (!best || dd < best.dd)) best = {p, dd}; });
    if(!best) return;
    const now = performance.now();
    if(U.last && U.last.p===best.p && now - U.last.t < 320){ clearTimeout(U.last.to); U.last = null; decidePass(V, best.p, true); return; }
    if(U.last) clearTimeout(U.last.to);
    U.last = {p:best.p, t:now, to: setTimeout(()=>{ if(V.ui===U){ U.last = null; decidePass(V, best.p, false); } }, 330)};
    U.sel = best.p;
  }, {capture:true});
}
function decideShot(V, tz, ty){
  const U = V.ui; if(!U) return; V.ui = null;
  const {c, S, o} = U; S.uiDone = true; S.uiN = (S.uiN||0) + 1;
  S.aim = aimOutcome(S, c, tz, ty, false);
  V.shoot(c, S, o);
}
function decidePass(V, q, lofted){
  const U = V.ui; if(!U) return; V.ui = null;
  const {c, S} = U, dir = c.side===0 ? 1 : -1;
  const open = Math.min(...V.teams[1-c.side].filter(p=>!p.off).map(p=>Math.hypot(p.x - q.x, p.z - q.z)));
  let x = q.x, z = q.z;
  if(lofted){ x = clamp(q.x + dir*7, -PL + 4, PL - 4); if(dir*x > PL - 5) x = dir*(PL - 5); z = q.z*.85; }
  const L = Math.hypot(x - c.x, z - c.z);
  V.pass(c, {x, z, r:q, L, open: lofted ? Math.max(open, 4) : open, lofted}, {});
  S.shooter = q; S.uiN = (S.uiN||0) + 1; S.t = Math.min(S.t, 7);
  S.bonus = (S.bonus||0) + (open > 6 ? .14 : open > 3.5 ? .07 : -.04) + (lofted ? .04 : 0);
}
function decideAuto(V){ const U = V.ui; V.ui = null; if(U && U.S){ U.S.uiDone = true; V.shoot(U.c, U.S, U.o); } }

/* desenho: companheiros marcados, gol destacado e o tempo para decidir */
function drawDecide(V){
  const U = V.ui, g = V.g, t = performance.now(), dp = V.dpr || 1;
  g.save(); g.setTransform(dp, 0, 0, dp, 0, 0);
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, V.W, V.H);
  const pulse = .5 + .5*Math.sin(t/160), dir = U.c.side===0 ? 1 : -1;
  // gol
  const P = [[PL - 6.5, -9.5], [PL + 2, -9.5], [PL + 2, 9.5], [PL - 6.5, 9.5]].map(([x, z])=>V.S(x*dir, z*dir));
  g.beginPath(); P.forEach(([x, y], i)=> i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
  g.fillStyle = `rgba(255,214,90,${.16 + pulse*.14})`; g.fill(); g.strokeStyle = '#ffd65a'; g.lineWidth = 2; g.setLineDash([6, 4]); g.stroke(); g.setLineDash([]);
  // companheiros
  U.mates.forEach(p=>{ const [x, y] = V.S(p.x, p.z), r = (13 + pulse*3)*Math.min(1.6, V.zoom||1); if(x < -20 || y < -20 || x > V.W + 20 || y > V.H + 20) return;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI*2); g.strokeStyle = p===U.sel ? '#ffd65a' : 'rgba(120,220,255,.9)'; g.lineWidth = p===U.sel ? 3 : 2; g.stroke(); });
  const [cx, cy] = V.S(U.c.x, U.c.z); g.beginPath(); g.arc(cx, cy, 15*Math.min(1.6, V.zoom||1), 0, Math.PI*2); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.stroke();
  // faixa de instrução + tempo
  const w = Math.min(V.W - 20, 380), x0 = (V.W - w)/2, y0 = V.H - 128;
  g.fillStyle = 'rgba(8,20,13,.92)'; g.beginPath(); g.roundRect ? g.roundRect(x0, y0, w, 62, 10) : g.rect(x0, y0, w, 62); g.fill();
  g.strokeStyle = 'rgba(255,214,90,.6)'; g.lineWidth = 1; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ffd65a'; g.font = `800 15px 'Barlow Condensed', sans-serif`;
  g.fillText(U.S.origin==='freekick' ? 'FALTA A SEU FAVOR: VOCÊ DECIDE' : 'CHANCE DE GOL: VOCÊ DECIDE', V.W/2, y0 + 15);
  g.fillStyle = '#eef2ea'; g.font = `600 12px Barlow, sans-serif`;
  g.fillText('Toque no gol para chutar • no companheiro para passar', V.W/2, y0 + 33);
  g.fillText('Dois toques no companheiro: lançamento no espaço', V.W/2, y0 + 48);
  const k = clamp(1 - (t - U.t0)/U.lim, 0, 1);
  g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x0 + 10, y0 + 57, w - 20, 3);
  g.fillStyle = '#ffd65a'; g.fillRect(x0 + 10, y0 + 57, (w - 20)*k, 3);
  g.restore();
}

/* ---------- pênalti: cena com os jogadores desenhados ---------- */
function drawFigure(g, x, y, s, kit, o={}){
  // s = altura em px. o.back: de costas; o.gk: luvas; o.lean: inclinação (-1..1); o.dive: mergulho (-1..1); o.kick: 0..1
  const c1 = kit.c1 || '#c00', c2 = kit.c2 || '#fff', skin = o.skin || '#c98d5f';
  g.save(); g.translate(x, y);
  const dv = o.dive || 0; if(dv) g.rotate(dv*1.25);
  if(o.lean) g.rotate(o.lean*.15);
  const u = s/10;
  // pernas
  const kick = o.kick || 0;
  g.strokeStyle = skin; g.lineCap = 'round'; g.lineWidth = u*1.05;
  g.beginPath(); g.moveTo(-u*.8, -u*4.2); g.lineTo(-u*1.1 - kick*u*.5, -u*.6); g.stroke();
  g.beginPath(); g.moveTo(u*.8, -u*4.2); g.lineTo(u*1.1 + kick*u*2.2, -u*.6 - kick*u*2.4); g.stroke();
  // meiões e chuteiras
  g.strokeStyle = c2; g.lineWidth = u*1.15;
  g.beginPath(); g.moveTo(-u*1.0 - kick*u*.4, -u*2.2); g.lineTo(-u*1.1 - kick*u*.5, -u*.7); g.stroke();
  g.beginPath(); g.moveTo(u*1.0 + kick*u*1.5, -u*2.3 - kick*u*1.6); g.lineTo(u*1.1 + kick*u*2.2, -u*.7 - kick*u*2.4); g.stroke();
  g.fillStyle = '#111'; g.beginPath(); g.ellipse(-u*1.2 - kick*u*.5, -u*.35, u*.8, u*.4, 0, 0, Math.PI*2); g.fill();
  g.beginPath(); g.ellipse(u*1.2 + kick*u*2.2, -u*.35 - kick*u*2.4, u*.8, u*.4, 0, 0, Math.PI*2); g.fill();
  // calção
  g.fillStyle = c2; g.beginPath(); g.roundRect ? g.roundRect(-u*1.9, -u*5.2, u*3.8, u*1.6, u*.4) : g.rect(-u*1.9, -u*5.2, u*3.8, u*1.6); g.fill();
  // braços
  const arm = o.gk ? (dv ? 1 : .55) : .2;
  g.strokeStyle = c1; g.lineWidth = u*1.0;
  g.beginPath(); g.moveTo(-u*1.9, -u*8.1); g.lineTo(-u*3.2, -u*8.1 + u*3*(1-arm) - u*2.2*arm); g.stroke();
  g.beginPath(); g.moveTo(u*1.9, -u*8.1); g.lineTo(u*3.2, -u*8.1 + u*3*(1-arm) - u*2.2*arm); g.stroke();
  g.fillStyle = o.gk ? '#f4f4f4' : skin;
  g.beginPath(); g.arc(-u*3.25, -u*8.1 + u*3*(1-arm) - u*2.2*arm, u*.6, 0, Math.PI*2); g.fill();
  g.beginPath(); g.arc(u*3.25, -u*8.1 + u*3*(1-arm) - u*2.2*arm, u*.6, 0, Math.PI*2); g.fill();
  // camisa
  g.fillStyle = c1; g.beginPath(); g.moveTo(-u*2.1, -u*8.6); g.lineTo(u*2.1, -u*8.6); g.lineTo(u*1.8, -u*5.0); g.lineTo(-u*1.8, -u*5.0); g.closePath(); g.fill();
  g.fillStyle = c2; g.fillRect(-u*2.1, -u*8.6, u*4.2, u*.5);
  if(o.back && o.num!=null){ g.fillStyle = c2; g.font = `800 ${Math.round(u*2.2)}px 'Barlow Condensed', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(o.num), 0, -u*6.7); }
  // cabeça
  g.fillStyle = skin; g.beginPath(); g.arc(0, -u*9.6, u*1.05, 0, Math.PI*2); g.fill();
  g.fillStyle = o.hair || '#2a1a10'; g.beginPath(); g.arc(0, -u*9.85, u*1.05, Math.PI*1.05, Math.PI*1.95); g.fill();
  if(o.back){ g.beginPath(); g.arc(0, -u*9.6, u*1.06, Math.PI*.9, Math.PI*2.1); g.fill(); }
  g.restore();
}
function penaltyScene(V, c, S, o, shooting){
  const my = V.o.mySide, kits = [V.o.home || {}, V.o.away || {}];
  const atk = kits[c.side], gkKit = {c1: c.side===my ? '#2b2b2b' : '#f0c419', c2: c.side===my ? '#111' : '#222'};
  const host = document.body;
  const ov = document.createElement('div'); ov.className = 'pkscene';
  ov.innerHTML = `<div class="pk-box"><div class="pk-h">${shooting ? 'PÊNALTI A FAVOR' : 'PÊNALTI CONTRA'}</div><canvas></canvas><div class="pk-t">${shooting ? 'Toque no gol onde quer chutar' : 'Toque onde o goleiro vai pular'}</div></div>`;
  host.appendChild(ov);
  const cv = ov.querySelector('canvas'), dp = Math.min(window.devicePixelRatio||1, 2);
  const W = Math.min(window.innerWidth - 24, 420), H = Math.round(W*.82);
  cv.width = W*dp; cv.height = H*dp; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const g = cv.getContext('2d'); g.scale(dp, dp);
  // geometria do gol na tela
  const gxL = W*.12, gxR = W*.88, gyT = H*.18, gyB = H*.58, mX = tz => lerp(gxL, gxR, (tz + GW)/(2*GW)), mY = ty => lerp(gyB, gyT, ty/GH);
  const toAim = (px, py) => [clamp((px - gxL)/(gxR - gxL)*2*GW - GW, -GW - 1.2, GW + 1.2), clamp((gyB - py)/(gyB - gyT)*GH, .1, GH + 1)];
  const st = {phase:'aim', t:0, aim:null, res:null, kTz:0, kTy:.9, kAt:0};
  const draw = ()=>{
    g.clearRect(0, 0, W, H);
    // arquibancada e gramado
    const sky = g.createLinearGradient(0, 0, 0, H*.6); sky.addColorStop(0, '#0e1a2b'); sky.addColorStop(1, '#1b2c3f'); g.fillStyle = sky; g.fillRect(0, 0, W, H*.6);
    for(let i=0;i<220;i++){ const x = (i*53.7)%W, y = (i*29.3)%(H*.5); g.fillStyle = ['#c33','#ddd','#36c','#e8c34a','#2a8'][i%5]; g.globalAlpha = .35; g.fillRect(x, y, 3, 3); } g.globalAlpha = 1;
    const grass = g.createLinearGradient(0, H*.55, 0, H); grass.addColorStop(0, '#2f7d3c'); grass.addColorStop(1, '#1f5c2b'); g.fillStyle = grass; g.fillRect(0, H*.55, W, H*.45);
    for(let i=0;i<6;i++){ g.fillStyle = i%2 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.04)'; g.fillRect(0, H*.58 + i*H*.07, W, H*.07); }
    // rede
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1;
    for(let x=gxL; x<=gxR; x+=10){ g.beginPath(); g.moveTo(x, gyT); g.lineTo(x + (x - W/2)*.06, gyB - 6); g.stroke(); }
    for(let y=gyT; y<=gyB; y+=10){ g.beginPath(); g.moveTo(gxL, y); g.lineTo(gxR, y); g.stroke(); }
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'square'; g.beginPath(); g.moveTo(gxL, gyB); g.lineTo(gxL, gyT); g.lineTo(gxR, gyT); g.lineTo(gxR, gyB); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, gyB + 2); g.lineTo(W, gyB + 2); g.stroke();
    // goleiro
    const k = st.phase==='fly' || st.phase==='end' ? clamp((st.t - st.kAt)/.45, 0, 1) : 0;
    const kx = lerp(W/2, mX(clamp(st.kTz, -2.9, 2.9)), k), ky = lerp(gyB, Math.min(gyB, mY(st.kTy) + (gyB - gyT)*.35), k);
    drawFigure(g, kx + (st.phase==='aim' ? Math.sin(performance.now()/260)*4 : 0), ky, (gyB - gyT)*.88, gkKit, {gk:true, dive: k*clamp(st.kTz/2.6, -1, 1)});
    // bola
    const bt = st.phase==='fly' || st.phase==='end' ? clamp((st.t - .35)/.42, 0, 1) : 0;
    const bx0 = W/2, by0 = H*.86, aim = st.res || {tz:0, ty:0};
    const bx = lerp(bx0, mX(aim.tz), bt), by = lerp(by0, mY(aim.ty), bt) - Math.sin(bt*Math.PI)*H*.06, br = lerp(H*.035, H*.016, bt);
    // cobrador (de costas)
    const run = st.phase==='fly' || st.phase==='end' ? clamp(st.t/.35, 0, 1) : 0;
    drawFigure(g, lerp(W*.34, W*.45, run), H*.99, H*.36, atk, {back:true, kick: st.t > .3 && st.t < .7 ? 1 : 0, num:c.num});
    g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, br, 0, Math.PI*2); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#222'; g.beginPath(); g.arc(bx - br*.2, by - br*.15, br*.35, 0, Math.PI*2); g.fill();
    if(st.mark){ g.strokeStyle = '#ffd65a'; g.lineWidth = 2; g.beginPath(); g.arc(mX(st.mark[0]), mY(st.mark[1]), 10, 0, Math.PI*2); g.stroke(); }
    if(st.phase==='end' && st.t > 1){ const txt = {goal:'GOL!', save:'DEFENDEU!', post:'NA TRAVE!', wide:'PARA FORA!', over:'POR CIMA!'}[st.res.kind];
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, H*.62, W, 56); g.fillStyle = (st.res.kind==='goal') === shooting ? '#7ee39a' : '#ff8a7a';
      g.font = `800 34px 'Barlow Condensed', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W/2, H*.62 + 28); }
  };
  let raf, last = performance.now();
  const tick = now => { const dt = Math.min(.05, (now - last)/1000); last = now; if(st.phase!=='aim') st.t += dt;
    if(st.phase==='aim' && !shooting && now - V.ui.t0 > 12000) choose(W/2 + rnd(-60, 60), gyT + rnd(20, 60));
    if(st.phase==='aim' && shooting && now - V.ui.t0 > 15000) choose(mX(pick([-2.6, 2.6])), mY(.8));
    if(st.phase==='fly' && st.t > 1) st.phase = 'end';
    draw(); if(st.phase==='end' && st.t > 2.4) return finish(); raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);
  const choose = (px, py)=>{
    if(st.phase!=='aim') return;
    const [tz, ty] = toAim(px, py); st.mark = [clamp(tz, -GW - 1, GW + 1), clamp(ty, 0, GH + .8)];
    let shot, dive;
    if(shooting){ shot = aimOutcome(S, c, tz, ty, true); dive = Math.random() < .2 ? [rnd(-.5, .5), rnd(.4, 1.2)] : [pick([-1,1])*rnd(1.4, 3), rnd(.4, 1.7)]; }
    else { const r = Math.random(); const az = r < .18 ? rnd(-.8, .8) : pick([-1,1])*rnd(1.4, 3.4), ay = rnd(.2, 2.1);
      shot = aimOutcome(S, c, az, ay, true); dive = [tz, ty]; }
    if(!shot.kind){   // no alvo: o goleiro pega se chegou perto do ponto
      const dd = Math.hypot(shot.tz - dive[0], (shot.ty - dive[1])*.8), hard = Math.abs(shot.tz) > 2.7 && shot.ty > 1.8;
      const pSave = (dd < .9 ? .86 : dd < 1.7 ? .5 : dd < 2.3 ? .14 : 0)*(hard ? .5 : 1);
      shot.kind = Math.random() < pSave ? 'save' : 'goal';
      if(shot.kind==='save'){ dive = [shot.tz, shot.ty]; }
    }
    st.kTz = dive[0]; st.kTy = dive[1]; st.kAt = shooting ? .3 : .28; st.res = shot; st.phase = 'fly'; st.t = 0;
    ov.querySelector('.pk-t').textContent = '';
  };
  cv.addEventListener('pointerdown', e=>{ const r = cv.getBoundingClientRect(); choose(e.clientX - r.left, e.clientY - r.top); });
  const finish = ()=>{ cancelAnimationFrame(raf); ov.remove(); V.ui = null;
    const R = st.res; S.aim = {kind:R.kind, tz: R.kind==='wide' ? Math.sign(R.tz||1)*rnd(4.4, 6) : clamp(R.tz, -3.6, 3.6), ty: R.ty};
    V.shoot(c, S, o); };
}
