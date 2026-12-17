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
const GW = 3.66, GH = 2.44;
const MO_FIELD = false;   // lances no campo desligados: só pênaltis (cobrar e defender) ficam com o jogador                       // meia largura e altura do gol (m)
const gaussN = () => { let u = 0, v = 0; while(!u) u = Math.random(); while(!v) v = Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };

/* resultado do chute a partir da mira (tz, ty) — a chance que o lance já tinha pesa, a mira decide o resto */
function aimOutcome(S, c, tz, ty, pen){
  const ex = c ? Math.hypot((c.side===0 ? PL : -PL) - c.x, c.z) : 11;
  const fin = c && c.attr ? clamp((c.attr.fin || 65)/100, .3, .99) : .7;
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
    const my = this.o.mySide, on = this.o.interact && my!=null && !this.dead && !this.replay && S && S.type==='shot' && !S.free && S.ev && S.ev.apply && !S.uiDone && !(window.MATCH && MATCH.skip);   // lance solto (sem evento na súmula) não vira decisão
    if(!on) return _shoot.call(this, c, S, o);
    if(this.b.y > 1.2){ if(MO_FIELD && c.side===my && !c.isGK){ S.uiDone = true; this.ui = {zoomField:true, c, S, o, t0: performance.now()}; fieldMoment(this, 'header', c, S, o); return; } return _shoot.call(this, c, S, o); }
    if(S.origin==='penalty'){ S.uiDone = true; this.ui = {pen:true, t0:performance.now()}; penaltyScene(this, c, S, o, c.side===my); return; }
    if(!MO_FIELD || c.side!==my || (S.uiN||0) >= 3) return _shoot.call(this, c, S, o);   // fora o pênalti, o jogo segue simulado
    const mates = this.teams[my].filter(p=>p!==c && !p.off && !p.isGK);
    this.ui = {zoomField:true, c, S, o, t0: performance.now()};
    fieldMoment(this, S.origin==='freekick' ? 'free' : 'shot', c, S, o);
  };

  /* o resultado escolhido vai para a súmula pelo mesmo caminho de sempre */
  const _sh2 = View2D.prototype.shoot;
  View2D.prototype.shoot = function(c, S, o={}){
    if(S && S.aim){
      const A = S.aim; S.aim = null; S.ev.goal = A.kind==='goal'; if(!S.ev.goal) S.ev.var = false;
      const rr = Math.random; let first = true;
      Math.random = () => first ? (first = false, A.kind==='goal' ? 0 : A.kind==='save' ? .1 : A.kind==='wide' ? .5 : A.kind==='over' ? .75 : .9) : rr();
      S.forced = true; try { _shoot.call(this, c, S, o); } finally { Math.random = rr; S.forced = false; }
      // mira do jogador no lugar da sorteada
      const b = this.b; if(b.mode==='shot'){ b.tz = A.tz; b.ty = A.ty; if(A.cv) b.cv = A.cv; if(A.v){ b.dur = Math.hypot(b.tx - b.from.x, b.tz - b.from.z)/A.v; }
        // o goleiro sempre tenta: defende quando chega, ou se estica e não alcança
        const gk = this.gkOf(1-c.side); if(gk && A.kind!=='wide' && A.kind!=='over'){ gk.dive = {z: A.kind==='save' ? A.tz : (A.kz ?? lerp(gk.z, A.tz, .55)), at: Math.max(0, b.dur - .42)}; } }
      return;
    }
    return _sh2.call(this, c, S, o);
  };

  /* enquanto decide, o campo congela (o relógio da partida também) */
  const _st = View2D.prototype.step;
  View2D.prototype.step = function(dt){
    const U = this.ui;
    if(U) return;
    // jogada de ataque: com a bola no campo de ataque e companheiros à frente, você escolhe passe, lançamento ou enfiada
    const S = MO_FIELD ? this.seq : null, my = this.o.mySide, c = this.owner();
    if(S && c && this.o.interact && my!=null && S.type==='shot' && !S.free && S.ev && S.ev.apply && S.origin==='open' && !S.uiPre && !S.uiDone && S.side===my && c.side===my && !c.isGK && !this.restart && !this.replay && !(window.MATCH && MATCH.skip)){
      const ax = c.x*(my===0 ? 1 : -1);
      if(ax > PL - 45 && ax < PL - 14){
        S.uiPre = true;
        const ahead = this.teams[my].filter(p=>p!==c && !p.off && !p.isGK && p.x*(my===0 ? 1 : -1) > ax - 2).length;
        if(ahead >= 1 && Math.random() < .6){ this.ui = {zoomField:true, c, S, o:{}, t0: performance.now()}; fieldMoment(this, 'attack', c, S, {}); return; }
      }
    }
    // na defesa: adversário com a bola perto da sua área e um defensor seu por perto — deslize para o carrinho
    if(S && c && this.o.interact && my!=null && S.type==='shot' && !S.free && S.ev && S.ev.apply && S.origin==='open' && !S.uiDef && S.side!==my && c.side!==my && !c.isGK && !this.restart && !this.replay && !(window.MATCH && MATCH.skip)){
      const ax = c.x*(c.side===0 ? 1 : -1);
      if(ax > PL - 38 && ax < PL - 10){
        S.uiDef = true;
        const def = this.teams[my].filter(p=>!p.off && !p.isGK).map(p=>({p, d: Math.hypot(p.x - c.x, p.z - c.z)})).sort((a,b)=>a.d-b.d)[0];
        if(def && def.d < 9 && Math.random() < .5){ this.ui = {zoomField:true, c, S, o:{}, t0: performance.now(), tk: def.p}; fieldMoment(this, 'defend', c, S, {}, def.p); return; }
      }
    }
    return _st.call(this, dt);
  };
  const bd = Object.getOwnPropertyDescriptor(View2D.prototype, 'busy');
  Object.defineProperty(View2D.prototype, 'busy', {configurable:true, get(){ return !!this.ui || bd.get.call(this); }});

  const _dr = View2D.prototype.draw;
  View2D.prototype.draw = function(dt){ _dr.call(this, dt); };
}

/* tela → mundo (inversa da projeção do campo) */
function scrToWorld(V, sx, sy){
  const [a,b,c,d] = V.mat(), det = a*d - b*c || 1, X = sx - V.ox, Y = sy - V.oy;
  return [V.cx + (d*X - c*Y)/det, V.cz + (-b*X + a*Y)/det];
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
  let raf, last = performance.now(); const T0 = (V.ui && V.ui.t0) || performance.now();
  const tick = now => { const dt = Math.min(.05, (now - last)/1000); last = now; if(st.phase!=='aim') st.t += dt;
    if(st.phase==='aim' && !shooting && now - T0 > 12000) choose(W/2 + rnd(-60, 60), gyT + rnd(20, 60));
    if(st.phase==='aim' && shooting && now - T0 > 15000) choose(mX(pick([-2.6, 2.6])), mY(.8));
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


/* =========================================================================
   Momentos decisivos no próprio campo (como no World Soccer Champs)
   O jogo fica em câmera lenta (congelado e em preto e branco), a câmera fecha
   no lance e um aviso diz o que dá para fazer:
   - PASSE CURTO: toque num companheiro.  PASSE LONGO: dois toques (lançamento ou cruzamento).
   - PASSE AVANÇADO: arraste a bola para o espaço vazio (o companheiro corre atrás).
   - DRIBLAR: toque entre os cones.
   - CHUTE / CHUTE COM CURVA: arraste a bola até o gol; a curva do dedo é a curva da bola.
   - CABEÇADA: toque quando o cursor estiver no verde e depois deslize para o gol.
   - DESARME: deslize do seu jogador até o adversário para dar o carrinho.
   No canto, o cartão do jogador (VEL PAS CHU DES e estrelas) e o botão para pular o lance.
   ========================================================================= */
const MO_TXT = {
  pass:['PASSE CURTO','Toque em um companheiro para passar'],
  long:['PASSE LONGO','Toque duas vezes em um companheiro para lançar / cruzar'],
  thru:['PASSE AVANÇADO','Arraste a bola em profundidade para o espaço'],
  drib:['DRIBLAR','Toque entre os cones'],
  shot:['CHUTE','Arraste a bola até o gol'],
  curve:['CHUTE COM CURVA','Arraste a bola com curva'],
  free:['FALTA','Arraste a bola com curva até o gol'],
  head1:['CABEÇADA','Toque no verde pra pular!'],
  head2:['CABEÇADA','Deslize para marcar!'],
  def:['DESARME','Deslize do seu jogador até o adversário para dar o carrinho']
};
/* goleiro lendo a bola: anda até onde a bola parece ir a cada instante (a curva engana) */
function keeperRead(P0, T, curve, v, gkq, evGoal){
  const L = Math.hypot(T[0] - P0[0], T[1] - P0[1]) || 1, nx = -(T[1] - P0[1])/L, nz = (T[0] - P0[0])/L;
  const C = [(P0[0] + T[0])/2 + nx*curve*L*1.4, (P0[1] + T[1])/2 + nz*curve*L*1.4];
  const dur = L*(1 + Math.abs(curve)*.35)/v, kv = (2.6 + gkq*1.4)*(evGoal ? .9 : 1.05), reach = .85 + gkq*.35, react = .23 + (1 - gkq)*.15, mis = gaussN();
  let kz = 0;
  for(let el = 0; el < dur; el += .016){ const t = el/dur; if(el <= react) continue;
    const B = [(1-t)*(1-t)*P0[0] + 2*(1-t)*t*C[0] + t*t*T[0], (1-t)*(1-t)*P0[1] + 2*(1-t)*t*C[1] + t*t*T[1]];
    const dv = [2*(1-t)*(C[0] - P0[0]) + 2*t*(T[0] - C[0]), 2*(1-t)*(C[1] - P0[1]) + 2*t*(T[1] - C[1])];
    const pred = B[1] + dv[1]*((PL - B[0])/Math.max(.1, dv[0])), tgt = clamp(pred + mis*(1 - t), -GW - .1, GW + .1);
    kz += clamp(tgt - kz, -kv*.016, kv*.016); }
  return {save: Math.abs(T[1] - kz) <= reach, kz, C, dur};
}
function fieldMoment(V, type, c, S, o, tk){
  const my = V.o.mySide, atk = type==='defend' ? c.side : my, dir = atk===0 ? 1 : -1;
  const host = V.el || V.cv.parentElement, U = V.ui;
  const A = p => [p.x*dir, p.z*dir], toW = (ax, az) => [ax*dir, az*dir];
  const at = p => (p && p.attr) || {}, num = v => Math.round(v || 60);
  const stats = p => { const a = at(p); return p.isGK ? {VEL: a.sai, PAS: a.rep, CHU: 30, DES: a.ref} : {VEL: a.vel, PAS: a.pas, CHU: Math.max(a.chu||0, a.fin||0) || 60, DES: Math.max(a.des||0, a.mar||0) || 50}; };
  const team = s => V.teams[s].filter(p=>!p.off);
  const gk = team(1 - atk).find(p=>p.isGK), gkq = gk && gk.attr ? clamp((gk.attr.ref || 70)/100, .4, .99) : .7;
  const [cax, caz] = A(c);
  // câmera: fecha no lance, de frente para o gol
  U.zoom = type==='attack' ? 1.85 : type==='defend' ? 1.95 : 2.15;
  const focusAx = type==='defend' ? cax + 4 : Math.min(PL - 9, cax + (type==='attack' ? 10 : 7));
  [U.fx, U.fz] = toW(focusAx, caz*.6);
  V.cv.style.transition = 'filter .25s'; V.cv.style.filter = 'grayscale(1) brightness(.9)';
  // camada por cima do campo (colorida) + aviso, cartão do jogador e botão de pular
  if(getComputedStyle(host).position === 'static') host.style.position = 'relative';
  const ov = document.createElement('canvas'); ov.className = 'mo-cv'; host.appendChild(ov);
  const box = document.createElement('div'); box.className = 'mo-ui';
  const who = type==='defend' ? tk : c, st0 = stats(who), stars = clamp(Math.round(((st0.VEL||60) + (st0.PAS||60) + (st0.CHU||60) + (st0.DES||60))/4/20*2)/2, 1, 5);
  box.innerHTML = `<div class="mo-toast"><b>!</b><div><h4></h4><p></p></div></div>
    <div class="mo-card"><div class="nm">${who.num || ''} ${esc(who.name || '')}</div><div class="at">VEL ${num(st0.VEL)} PAS ${num(st0.PAS)} CHU ${num(st0.CHU)} DES ${num(st0.DES)}</div><div class="sr">${[1,2,3,4,5].map(i=>`<i class="${i <= stars ? 'on' : i - .5 <= stars ? 'half' : ''}" style="--k:${i}"></i>`).join('')}</div></div>
    <button class="mo-skip" aria-label="Pular lance"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4H6v16h8"/><path d="M11 12h10"/><path d="M17 8l4 4-4 4"/></svg></button>`;
  host.appendChild(box);
  const dp = Math.min(window.devicePixelRatio || 1, 2);
  const size = ()=>{ ov.width = V.cv.clientWidth*dp; ov.height = V.cv.clientHeight*dp; };
  size(); const g = ov.getContext('2d');
  const st = {phase:'aim', path:null, last:null, hint:0, t0: performance.now(), mode: type==='header' ? 'head1' : null, hb:{x:0, dir:1, g0: rnd(.25, .6)}, done:false};
  // dicas que se revezam conforme o lance
  const opp = team(1 - atk).filter(p=>!p.isGK);
  const blocker = type==='attack' || type==='shot' ? opp.map(p=>{ const [ax, az] = A(p); return {p, ax, az, d: Math.hypot(ax - cax, az - caz)}; }).filter(x=>x.ax > cax - .5 && x.d < 5.5).sort((a,b)=>a.d-b.d)[0] : null;
  let cones = null;
  if(blocker){ const side = blocker.az >= caz ? -1 : 1, gx = Math.min(PL - 3, cax + 5), gz = clamp(caz + side*2.6, -PW + 2, PW - 2); cones = {gx, gz, r: 1.7}; }
  const hints = type==='attack' ? ['pass','long','thru'].concat(cones ? ['drib'] : [], ['shot'])
    : type==='shot' ? ['shot','curve','pass'].concat(cones ? ['drib'] : [])
    : type==='free' ? ['free','pass'] : type==='header' ? ['head1'] : ['def'];
  const setHint = k => { const [h, p] = MO_TXT[k]; box.querySelector('.mo-toast h4').textContent = h; box.querySelector('.mo-toast p').textContent = p; };
  setHint(hints[0]);
  const LIM = type==='header' ? 7000 : 11000;
  const close = after => { if(st.done) return; st.done = true; cancelAnimationFrame(raf); ov.remove(); box.remove(); V.cv.style.filter = ''; V.ui = null; after && after(); };
  box.querySelector('.mo-skip').onclick = ()=> auto();
  const auto = ()=> close(()=>{ if(type==='shot' || type==='free' || type==='header'){ S.uiDone = true; V.shoot(c, S, o); } });
  // --- desenho
  const SP = (x, z) => V.S(x, z);
  const dash = (pts, col) => { g.save(); g.setLineDash([9, 8]); g.lineWidth = 3; g.strokeStyle = col || 'rgba(255,255,255,.9)'; g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i)=> i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore(); };
  const xMark = (x, y) => { g.save(); g.setLineDash([6, 5]); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - 14, y - 10); g.lineTo(x + 14, y + 10); g.moveTo(x + 14, y - 10); g.lineTo(x - 14, y + 10); g.stroke(); g.restore(); };
  const cone = (x, y, s) => { g.save(); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + s*.25, y + s*.1, s*.6, s*.22, 0, 0, Math.PI*2); g.fill();
    g.fillStyle = '#ff7a00'; g.beginPath(); g.moveTo(x, y - s*1.3); g.lineTo(x + s*.45, y); g.lineTo(x - s*.45, y); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.fillRect(x - s*.24, y - s*.8, s*.48, s*.14); g.fillRect(x - s*.34, y - s*.45, s*.68, s*.14);
    g.fillStyle = '#e46400'; g.fillRect(x - s*.6, y - s*.05, s*1.2, s*.18); g.restore(); };
  let raf;
  const draw = now => {
    if(ov.width !== V.cv.clientWidth*dp) size();
    g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, ov.width, ov.height);
    const zk = (V.zoom || 1);
    // aro laranja embaixo de quem decide
    const [px, py] = SP(who.x, who.z); g.strokeStyle = 'rgba(255,170,60,.85)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(px, py + 4*zk, 15*zk, 9*zk, 0, 0, Math.PI*2); g.stroke();
    if(type==='defend'){ const [ox, oy] = SP(c.x, c.z); g.strokeStyle = 'rgba(255,80,60,.9)'; g.lineWidth = 2.5; g.setLineDash([5, 4]); g.beginPath(); g.ellipse(ox, oy + 4*zk, 15*zk, 9*zk, 0, 0, Math.PI*2); g.stroke(); g.setLineDash([]); }
    // números dos companheiros
    if(type!=='defend' && type!=='header'){ g.font = `800 ${Math.round(10 + 2*zk)}px 'Barlow Condensed', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'bottom';
      team(atk).forEach(p=>{ if(p===c || p.isGK) return; const [x, y] = SP(p.x, p.z); g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.55)'; g.strokeText(String(p.num), x, y - 16*zk); g.fillStyle = p===st.sel ? '#ffd65a' : '#fff'; g.fillText(String(p.num), x, y - 16*zk); }); }
    // cones do drible
    if(cones && st.phase==='aim'){ const [w0, w1] = toW(cones.gx, cones.gz), [gx, gy] = SP(w0, w1), rr = cones.r*(V.s||6)*zk;
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(gx, gy, rr, rr*.62, 0, 0, Math.PI*2); g.stroke();
      cone(gx - rr*.85, gy - rr*.45, 9*zk*.8); cone(gx + rr*.85, gy + rr*.45, 9*zk*.8); }
    // barra da cabeçada
    if(st.mode==='head1'){ const t = (now - st.t0)/1000, H = st.hb; H.x = .5 + .5*Math.sin(t*3.4); const w = 70*Math.min(1.6, zk*.7), x0 = px - w/2, y0 = py - 44*zk;
      g.fillStyle = '#111'; g.fillRect(x0 - 2, y0 - 2, w + 4, 14); g.fillStyle = '#444'; g.fillRect(x0, y0, w, 10); g.fillStyle = '#35c64a'; g.fillRect(x0 + w*H.g0, y0, w*.26, 10);
      g.fillStyle = '#fff'; g.fillRect(x0 + w*H.x - 1.5, y0 - 3, 3, 16); }
    // rastro do dedo
    if(st.path && st.path.length > 1){ dash(st.path); const e = st.path[st.path.length - 1]; xMark(e[0], e[1]); }
    raf = requestAnimationFrame(draw);
    // tempo e dicas
    const el = now - st.t0; if(st.phase==='aim'){ const hi = Math.floor(el/2600) % hints.length; if(hi !== st.hint && st.mode!=='head2'){ st.hint = hi; setHint(hints[hi]); } if(el > LIM) auto(); }
  };
  raf = requestAnimationFrame(draw);

  // --- ações
  const mateAt = (wx, wz) => { let best = null; team(atk).forEach(p=>{ if(p===c || p.isGK) return; const dd = Math.hypot(p.x - wx, p.z - wz); if(dd < 3 && (!best || dd < best.dd)) best = {p, dd}; }); return best && best.p; };
  const doPass = (q, lofted) => close(()=>{ decidePass(V, q, lofted); S.uiPre = true; });
  const doThrough = (wx, wz) => { let q = null, bd = 1e9; team(atk).forEach(p=>{ if(p===c || p.isGK) return; const dd = Math.hypot(p.x - wx, p.z - wz); if(dd < bd){ bd = dd; q = p; } });
    if(!q) return; close(()=>{ const L = Math.hypot(wx - c.x, wz - c.z); V.pass(c, {x:wx, z:wz, r:q, L, open:4, lofted:false}, {}); S.shooter = q; S.uiN = (S.uiN||0) + 1; S.t = Math.min(S.t, 7); S.bonus = (S.bonus||0) + .1; S.uiPre = true; }); };
  const doDribble = () => {
    const a = at(c), b = at(blocker.p), pr = clamp(.55 + ((a.dri||65) - (b.des||65))/120 + ((a.vel||65) - (b.vel||65))/250, .2, .9);
    close(()=>{
      const [gx, gz] = toW(cones.gx, cones.gz);
      if(Math.random() < pr){ c.x = lerp(c.x, gx, .45); c.z = lerp(c.z, gz, .45); c.tx = gx; c.tz = gz; c.urg = 1; blocker.p.stun = 1.6; blocker.p.x -= dir*1.2; V.setAnim && V.setAnim(blocker.p, 'beaten'); S.bonus = (S.bonus||0) + .08; S.uiPre = true; S.t = Math.min(S.t, 6); V.whistle = {text:'DRIBLOU!', t:0, x:c.x, z:c.z}; }
      else steal(blocker.p, c);
    });
  };
  const steal = (t, from) => { S.ev.goal = false; S.ev.var = false; V.applyEv('block'); V.endSeq(); const b = V.b; b.mode = 'held'; b.owner = t; b.last = t.side; from.stun = 1.2; V.setAnim && V.setAnim(t, 'tackle'); };
  const doShot = (Tz, curve, power, header) => close(()=>{
    const s = 1 - Math.abs(curve)/.45, P0 = [cax, caz], fin = clamp(((header ? at(c).cab : Math.max(at(c).fin||0, at(c).chu||0)) || 65)/100, .3, .99);
    const L0 = Math.hypot(PL - cax, Tz - caz), err = (.18 + L0*.014)*(1.3 - fin*.6)*(.75 + power*.12)*(.65 + .35*s)*(header ? 1.5 : 1);
    const T = [PL, Tz + gaussN()*err], v = header ? 14 : clamp(12 + power*4.5, 13, 28)*(.78 + .22*s);
    let kind = null, kz;
    if((!header && power > 3 && s > .7 && Math.random() < .3) || Math.random() < (header ? .12 : .03)) kind = 'over';
    else if(Math.abs(T[1]) > GW + .1) kind = 'wide';
    else if(Math.abs(Math.abs(T[1]) - GW) < .1) kind = 'post';
    const R = keeperRead(P0, T, curve, v, gkq, S.ev.goal); kz = R.kz;
    if(!kind) kind = R.save ? 'save' : 'goal';
    // curva no campo: deslocamento lateral no meio do voo
    const L = Math.hypot(T[0] - P0[0], T[1] - P0[1]) || 1, off = curve*L*1.4*.5, nx = -(T[1] - P0[1])/L*off, nz = (T[0] - P0[0])/L*off;
    S.uiDone = true; S.uiN = (S.uiN||0) + 1;
    S.aim = {kind, tz: (kind==='wide' ? Math.sign(T[1]||1)*clamp(Math.abs(T[1]), 4.4, 7) : clamp(T[1], -3.6, 3.6))*dir, ty: kind==='over' ? rnd(3, 4) : header ? rnd(.6, 2) : rnd(.3, 1.8), kz: clamp(kz, -3.4, 3.4)*dir, v,
      cv: Math.abs(curve) > .04 ? [nx*dir, nz*dir] : null};
    V.shoot(c, S, o);
  });
  // --- toque e arrasto
  ov.addEventListener('pointerdown', e=>{ if(st.phase!=='aim') return; const r = ov.getBoundingClientRect(); st.path = [[e.clientX - r.left, e.clientY - r.top]]; st.pt0 = performance.now(); ov.setPointerCapture && ov.setPointerCapture(e.pointerId); e.preventDefault(); });
  ov.addEventListener('pointermove', e=>{ if(!st.path) return; const r = ov.getBoundingClientRect(); st.path.push([e.clientX - r.left, e.clientY - r.top]); });
  ov.addEventListener('pointerup', e=>{
    if(!st.path || st.phase!=='aim') return; const r = ov.getBoundingClientRect(); st.path.push([e.clientX - r.left, e.clientY - r.top]);
    const P = st.path, a0 = P[0], b0 = P[P.length - 1], len = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), ms = Math.max(30, performance.now() - st.pt0); st.path = null;
    const [wx, wz] = scrToWorld(V, b0[0], b0[1]), [bax, baz] = [wx*dir, wz*dir];
    // cabeçada: primeiro o tempo do pulo, depois o deslize
    if(st.mode==='head1'){ const H = st.hb; if(H.x >= H.g0 && H.x <= H.g0 + .26){ st.mode = 'head2'; setHint('head2'); } else { close(()=>{ S.uiDone = true; S.aim = {kind: pick(['over','wide']), tz: pick([-1,1])*rnd(4.4, 6)*dir, ty: rnd(2.6, 3.6)}; V.shoot(c, S, o); }); } if(len < 14) return; }
    if(len < 14){
      if(type==='defend') return;
      if(cones){ const [cx0, cz0] = toW(cones.gx, cones.gz); if(Math.hypot(wx - cx0, wz - cz0) < cones.r + .9) return doDribble(); }
      const q = mateAt(wx, wz), now = performance.now();
      if(q){ if(st.last && st.last.q===q && now - st.last.t < 330){ clearTimeout(st.last.to); st.last = null; return doPass(q, true); }
        if(st.last) clearTimeout(st.last.to); st.sel = q; st.last = {q, t: now, to: setTimeout(()=>{ if(st.phase==='aim' && !st.done){ st.last = null; doPass(q, false); } }, 340)}; return; }
      if(type==='free' && bax > PL - 3 && Math.abs(baz) < GW + 1.5) return doShot(baz, 0, 1.8, false);
      return;
    }
    // arrasto
    const wa = scrToWorld(V, a0[0], a0[1]), ua = [wa[0]*dir, wa[1]*dir], ux = bax - ua[0], uz = baz - ua[1];
    if(type==='defend'){   // carrinho: o deslize tem que terminar perto do adversário
      const dd = Math.hypot(wx - c.x, wz - c.z), a = at(tk), b = at(c), pr = clamp(.5 + ((a.des||60) - (b.dri||65))/110 - (dd > 2.2 ? .35 : 0), .1, .85);
      return close(()=>{ if(Math.random() < pr){ tk.x = lerp(tk.x, c.x, .7); tk.z = lerp(tk.z, c.z, .7); steal(tk, c); V.whistle = {text:'DESARME!', t:0, x:c.x, z:c.z}; } else { tk.stun = 1.6; V.setAnim && V.setAnim(tk, 'tackle'); } });
    }
    let dev = 0; P.forEach(pt=>{ const w0 = scrToWorld(V, pt[0], pt[1]), q0 = [w0[0]*dir - ua[0], w0[1]*dir - ua[1]], cr = (q0[0]*uz - q0[1]*ux)/Math.max(.01, Math.hypot(ux, uz)); if(Math.abs(cr) > Math.abs(dev)) dev = cr; });
    const curve = clamp(-dev/Math.max(1, Math.hypot(ux, uz)), -.45, .45), power = clamp(len/ms, .5, 3.5);
    if(ux > .3){
      const t = (PL - ua[0])/ux, Tz = ua[1] + uz*t;
      const toGoal = Math.abs(Tz) < 8 && (bax > PL - 12 || Math.hypot(ux, uz) > (PL - cax)*.45);
      if(toGoal || st.mode==='head2' || type==='shot' && bax > PL - 18 || type==='free') return doShot(clamp(Tz, -9, 9), st.mode==='head2' ? 0 : curve, power, st.mode==='head2');
    }
    if(st.mode==='head2') return;
    doThrough(clamp(bax, -PL + 3, PL - 3)*dir, clamp(baz, -PW + 2, PW - 2)*dir);
  });
}
