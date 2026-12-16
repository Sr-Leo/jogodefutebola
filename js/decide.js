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
    const my = this.o.mySide, on = this.o.interact && my!=null && !this.dead && !this.replay && S && S.type==='shot' && !S.free && S.ev && S.ev.apply && !S.uiDone && !(window.MATCH && MATCH.skip);   // lance solto (sem evento na súmula) não vira decisão
    if(!on || this.b.y > 1.2 || S.origin==='corner') return _shoot.call(this, c, S, o);
    if(S.origin==='penalty'){ S.uiDone = true; this.ui = {pen:true, t0:performance.now()}; penaltyScene(this, c, S, o, c.side===my); return; }
    if(c.side!==my || (S.uiN||0) >= 3) return _shoot.call(this, c, S, o);
    const mates = this.teams[my].filter(p=>p!==c && !p.off && !p.isGK);
    this.ui = {scene:true, c, S, o, t0: performance.now()};
    decisionScene(this, c, S, o, mates, 'shot');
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
    if(U) return;
    // jogada de ataque: com a bola no campo de ataque e companheiros à frente, você escolhe passe, lançamento ou enfiada
    const S = this.seq, my = this.o.mySide, c = this.owner();
    if(S && c && this.o.interact && my!=null && S.type==='shot' && !S.free && S.ev && S.ev.apply && S.origin==='open' && !S.uiPre && !S.uiDone && c.side===my && !c.isGK && !this.restart && !this.replay && !(window.MATCH && MATCH.skip)){
      const ax = c.x*(my===0 ? 1 : -1);
      if(ax > PL - 42 && ax < PL - 17){
        S.uiPre = true;
        const ahead = this.teams[my].filter(p=>p!==c && !p.off && !p.isGK && p.x*(my===0 ? 1 : -1) > ax - 2).length;
        if(ahead >= 2 && Math.random() < .7){ this.ui = {scene:true, c, S, o:{}, t0: performance.now(), build:true}; decisionScene(this, c, S, {}, null, 'build'); return; }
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

/* ---------- cena de decisão: o ataque ampliado, com o gol grande no alto da tela ----------
   Toque num companheiro: passe rasteiro. Dois toques: lançamento por cima.
   Arrastar para o espaço vazio: bola enfiada (quem estiver mais perto corre atrás).
   Arrastar em direção ao gol: chute. A curva do dedo vira a curva da bola, e o goleiro
   (um botão como os outros) corre para tentar alcançar. Na falta, um toque no gol também chuta. */
function decisionScene(V, c, S, o, mates, kind){
  const my = c.side, dir = my===0 ? 1 : -1, kits = [V.o.home || {}, V.o.away || {}];
  const A = p => [p.x*dir, p.z*dir], [cax, caz] = A(c);
  const fk = S.origin==='freekick', build = kind==='build';
  // recorte: do gol até um pouco atrás de quem está com a bola
  const zc = clamp(caz*.4, -5, 5), hw = 9.5, D = clamp(PL - cax + 7, 16, 48);
  const ov = document.createElement('div'); ov.className = 'dcscene';
  ov.innerHTML = `<div class="dc-h">${fk ? 'FALTA A SEU FAVOR' : build ? 'JOGADA DE ATAQUE' : 'CHANCE DE GOL'}<small>você decide</small></div><canvas></canvas>
    <div class="dc-t">${build ? 'Escolha a jogada: toque no companheiro para passar, dois toques para lançar por cima ou arraste para o espaço vazio para a bola enfiada' : fk ? 'Arraste até o gol para chutar (a curva do dedo é a curva da bola) ou toque no gol' : 'Arraste até o gol para chutar • a curva do dedo é a curva da bola'}${build ? '' : '<br>Toque no companheiro: passe • dois toques: lançamento • arraste para o espaço: bola enfiada'}</div><div class="dc-bar"><i></i></div>`;
  document.body.appendChild(ov);
  const cv = ov.querySelector('canvas'), dp = Math.min(window.devicePixelRatio||1, 2);
  const W = Math.min(window.innerWidth, 520), Hmax = Math.max(320, window.innerHeight - 150), H = Math.round(Math.min(Hmax, 46 + (D + 2)*Math.min(W/(2*hw), (Hmax - 66)/D)));
  cv.width = W*dp; cv.height = H*dp; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const g = cv.getContext('2d'); g.scale(dp, dp);
  const top = 46, k = Math.min(W/(2*hw), (H - top - 20)/D);
  const X = az => W/2 + (az - zc)*k, Y = ax => top + (PL - ax)*k;
  const toW = (sx, sy) => [PL - (sy - top)/k, zc + (sx - W/2)/k];     // tela → [ax, az]
  const R = clamp(k*.95, 13, 22);
  const team = s => V.teams[s].filter(p=>!p.off);
  const pos = p => { const [ax, az] = A(p); let sx = X(az), sy = Y(ax), out = false;
    if(sx < R || sx > W - R || sy > H - R){ out = true; sx = clamp(sx, R, W - R); sy = clamp(sy, R, H - R); } return {sx, sy, out}; };
  const gk = team(1 - my).find(p=>p.isGK), [gax0, gaz0] = gk ? A(gk) : [PL - 1, 0];
  const st = {t0: performance.now(), phase:'aim', path:null, last:null, shot:null, res:null, kz: clamp(gaz0, -3, 3), kx: Math.min(PL - .6, gax0), msg:''};
  const LIM = 12000;
  const button = (x, y, kit, num, o={}) => {
    g.save(); g.globalAlpha = o.alpha ?? 1;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x + 2, y + R*.55, R*.95, R*.4, 0, 0, Math.PI*2); g.fill();
    const gr = g.createRadialGradient(x - R*.35, y - R*.4, R*.1, x, y, R); gr.addColorStop(0, '#fff'); gr.addColorStop(.18, kit.c1 || '#c33'); gr.addColorStop(1, shade(kit.c1 || '#c33'));
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, Math.PI*2); g.fill();
    g.lineWidth = R*.2; g.strokeStyle = kit.c2 || '#fff'; g.beginPath(); g.arc(x, y, R*.78, 0, Math.PI*2); g.stroke();
    if(num!=null && num!==''){ g.fillStyle = kit.n || kit.c2 || '#fff'; g.font = `800 ${Math.round(R*.9)}px 'Barlow Condensed', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(num), x, y + 1); }
    if(o.ring){ g.lineWidth = 3; g.strokeStyle = o.ring; g.beginPath(); g.arc(x, y, R + 5 + (o.pulse||0)*3, 0, Math.PI*2); g.stroke(); }
    g.restore();
  };
  const shade = c => { const m = /^#?([0-9a-f]{6})$/i.exec(String(c).trim()); if(!m) return '#333'; const n = parseInt(m[1], 16); return `rgb(${(n>>16&255)*.55|0},${(n>>8&255)*.55|0},${(n&255)*.55|0})`; };
  const kitP = p => ({c1: p.c1, c2: p.c2, n: p.numC});
  const gkKit = {c1: my===0 ? '#f0c419' : '#2b2b2b', c2: my===0 ? '#222' : '#eee'};
  const bez = (P0, C, T, t) => [ (1-t)*(1-t)*P0[0] + 2*(1-t)*t*C[0] + t*t*T[0], (1-t)*(1-t)*P0[1] + 2*(1-t)*t*C[1] + t*t*T[1] ];
  const draw = ()=>{
    const now = performance.now(), pulse = .5 + .5*Math.sin(now/170);
    g.clearRect(0, 0, W, H);
    for(let i=0;i*k*5 < H + 40;i++){ g.fillStyle = i%2 ? '#2d7a3c' : '#276d35'; g.fillRect(0, top + i*k*5 - k*5, W, k*5); }
    g.fillStyle = '#0d2416'; g.fillRect(0, 0, W, Y(PL));
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2;
    const line = (pts) => { g.beginPath(); pts.forEach(([ax, az], i)=> i ? g.lineTo(X(az), Y(ax)) : g.moveTo(X(az), Y(ax))); g.stroke(); };
    line([[PL, -40], [PL, 40]]);
    line([[PL, -20.16], [PL - 16.5, -20.16], [PL - 16.5, 20.16], [PL, 20.16]]);
    line([[PL, -9.16], [PL - 5.5, -9.16], [PL - 5.5, 9.16], [PL, 9.16]]);
    g.beginPath(); g.arc(X(0), Y(PL - 11), 9.15*k, Math.PI*.2, Math.PI*.8); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(X(0), Y(PL - 11), 2.5, 0, Math.PI*2); g.fill();
    // gol com rede
    const gx0 = X(-GW), gx1 = X(GW), gy = Y(PL), nd = 2*k;
    g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(gx0, gy - nd, gx1 - gx0, nd);
    g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1;
    for(let x=gx0; x<=gx1; x+=8){ g.beginPath(); g.moveTo(x, gy - nd); g.lineTo(x, gy); g.stroke(); }
    for(let y=gy - nd; y<=gy; y+=8){ g.beginPath(); g.moveTo(gx0, y); g.lineTo(gx1, y); g.stroke(); }
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(gx0, gy); g.lineTo(gx0, gy - nd); g.lineTo(gx1, gy - nd); g.lineTo(gx1, gy); g.stroke();
    // jogadores
    team(1 - my).forEach(p=>{ if(p.isGK) return; const P = pos(p); if(!P.out) button(P.sx, P.sy, kitP(p), p.num, {}); });   // adversário fora do quadro não aparece
    team(my).forEach(p=>{ if(p===c || p.isGK) return; const P = pos(p); button(P.sx, P.sy, kitP(p), p.num, {alpha: P.out ? .5 : 1, ring: st.phase==='aim' ? (st.sel===p ? '#ffd65a' : 'rgba(120,220,255,.9)') : null, pulse}); });
    const C0 = pos(c); button(C0.sx, C0.sy, kitP(c), c.num, {ring: st.phase==='aim' ? '#fff' : null});
    // goleiro
    { const kx0 = X(st.kz), ky0 = Y(st.kx); if(st.dive){ g.save(); g.globalAlpha = .45; g.fillStyle = gkKit.c1; g.beginPath(); g.ellipse(kx0 + st.dive*R*.9, ky0, R*1.6, R*.55, 0, 0, Math.PI*2); g.fill(); g.restore(); }
      button(kx0 + (st.dive||0)*R*.7, ky0, gk ? kitP(gk) : gkKit, gk ? gk.num : 1, {}); }
    // bola
    let bx = C0.sx, by = C0.sy - R*1.1;
    if(st.shot){ const S2 = st.shot, t = clamp((now - S2.t0)/S2.dur, 0, 1), [ax, az] = bez(S2.P0, S2.C, S2.T, t); bx = X(az); by = Y(ax);
      g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 3; g.beginPath(); for(let q=0;q<=t;q+=.04){ const [a1, z1] = bez(S2.P0, S2.C, S2.T, q); q ? g.lineTo(X(z1), Y(a1)) : g.moveTo(X(z1), Y(a1)); } g.stroke(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, Math.max(5, R*.38), 0, Math.PI*2); g.fill(); g.strokeStyle = '#222'; g.lineWidth = 1; g.stroke();
    // rastro do dedo
    if(st.path && st.path.length > 1){ g.strokeStyle = 'rgba(255,214,90,.85)'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); st.path.forEach(([x, y], i)=> i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    if(st.res && now - st.res.at > 100){ const txt = {goal:'GOL!', save:'DEFENDEU!', post:'NA TRAVE!', wide:'PARA FORA!', over:'POR CIMA!'}[st.res.kind];
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, H*.42, W, 60); g.fillStyle = st.res.kind==='goal' ? '#7ee39a' : '#ff8a7a';
      g.font = `800 38px 'Barlow Condensed', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W/2, H*.42 + 31); }
  };
  let raf;
  const bar = ov.querySelector('.dc-bar i');
  const tick = ()=>{
    const now = performance.now();
    if(st.phase==='aim'){ const left = 1 - (now - st.t0)/LIM; bar.style.width = Math.max(0, left*100) + '%'; if(left <= 0) return close(()=>{ if(build){ V.ui = null; } else decideAuto(V); }); }
    if(st.phase==='fly') stepKeeper(now);
    draw(); raf = requestAnimationFrame(tick);
  };
  const close = after => { cancelAnimationFrame(raf); ov.remove(); after && after(); };
  raf = requestAnimationFrame(tick);

  /* ---- chute: trajetória curva e goleiro tentando chegar ---- */
  const fin = c.at ? clamp((c.at.fin||65)/100, .3, .99) : .7, gkq = gk && gk.at ? clamp((gk.at.ref || gk.at.gk || 70)/100, .4, .99) : .7;
  // peso da bola: chute reto sai forte (e menos preciso); com curva sai mais fraco, porém mais bem colocado
  const shoot = (T, curve, speed) => {
    const P0 = [cax, caz], L0 = Math.hypot(T[0] - P0[0], T[1] - P0[1]), s = 1 - Math.abs(curve)/.45, power = clamp(speed, .5, 3.5);
    const err = (.18 + L0*.014)*(1.3 - fin*.6)*(.75 + power*.12)*(.65 + .35*s); T = [PL, T[1] + gaussN()*err];
    const L = Math.hypot(T[0] - P0[0], T[1] - P0[1]), nx = -(T[1] - P0[1])/L, nz = (T[0] - P0[0])/L, mid = [(P0[0] + T[0])/2, (P0[1] + T[1])/2];
    const C = [mid[0] + nx*curve*L*1.4, mid[1] + nz*curve*L*1.4];
    const v = clamp(12 + power*4.5, 13, 28)*(.78 + .22*s), dur = (L*(1 + Math.abs(curve)*.35)/v)*1000;
    let kind = null; const az = T[1];
    if((power > 3 && s > .7 && Math.random() < .3) || Math.random() < .03) kind = 'over';
    else if(Math.abs(az) > GW + .1) kind = 'wide';
    else if(Math.abs(Math.abs(az) - GW) < .1) kind = 'post';
    // goleiro: lê a direção da bola a cada instante (a curva engana) e anda até onde ela parece ir
    const kv = (2.6 + gkq*1.4)*(S.ev.goal ? .9 : 1.05), reach = .85 + gkq*.35;
    st.shot = {P0, C, T, dur, t0: performance.now(), kind, kv, reach, mis: gaussN(), react: 230 + (1 - gkq)*150, v};
    st.phase = 'fly';
  };
  const stepKeeper = now => {
    const S2 = st.shot, el = now - S2.t0, t = clamp(el/S2.dur, 0, 1), dt = Math.min(.05, (now - (S2.lt || now))/1000); S2.lt = now;
    if(el > S2.react && S2.kind!=='over' && S2.kind!=='wide'){
      const B = bez(S2.P0, S2.C, S2.T, t), dv = [2*(1-t)*(S2.C[0] - S2.P0[0]) + 2*t*(S2.T[0] - S2.C[0]), 2*(1-t)*(S2.C[1] - S2.P0[1]) + 2*t*(S2.T[1] - S2.C[1])];
      const pred = B[1] + dv[1]*((PL - B[0])/Math.max(.1, dv[0])), tgt = clamp(pred + S2.mis*(1 - t), -GW - .1, GW + .1);
      st.kz += clamp(tgt - st.kz, -S2.kv*dt, S2.kv*dt);
      if(1 - t < .3) st.dive = clamp((S2.T[1] - st.kz)/S2.reach, -1, 1);
    }
    if(t >= 1 && !st.res){
      let kind = S2.kind;
      if(!kind){ kind = Math.abs(S2.T[1] - st.kz) <= S2.reach ? 'save' : 'goal'; }
      st.res = {kind, at: now}; st.phase = 'end';
      setTimeout(()=>close(()=>{ S.uiDone = true; S.uiN = (S.uiN||0) + 1;
        S.aim = {kind, tz: (kind==='wide' ? Math.sign(S2.T[1]||1)*rnd(4.4, 6) : clamp(S2.T[1], -3.6, 3.6))*dir, ty: kind==='over' ? rnd(3, 4) : rnd(.3, 1.8)};
        V.ui = null; V.shoot(c, S, o); }), 1500);
    }
  };

  /* ---- entrada: toque, dois toques e arrasto ---- */
  const mateAt = (x, y) => { let best = null; team(my).forEach(p=>{ if(p===c || p.isGK) return; const P = pos(p), dd = Math.hypot(P.sx - x, P.sy - y); if(dd < R + 14 && (!best || dd < best.dd)) best = {p, dd}; }); return best && best.p; };
  const pass = (q, lofted) => close(()=>{ V.ui = null; decidePass(V, q, lofted); });
  const through = (ax, az) => { const wx = clamp(ax, -PL + 3, PL - 3)*dir, wz = clamp(az, -PW + 2, PW - 2)*dir;
    let q = null, bd = 1e9; team(my).forEach(p=>{ if(p===c || p.isGK) return; const dd = Math.hypot(p.x - wx, p.z - wz); if(dd < bd){ bd = dd; q = p; } });
    if(!q) return; close(()=>{ V.ui = null; const L = Math.hypot(wx - c.x, wz - c.z); V.pass(c, {x:wx, z:wz, r:q, L, open:4, lofted:false}, {}); S.shooter = q; S.uiN = (S.uiN||0) + 1; S.t = Math.min(S.t, 7); S.bonus = (S.bonus||0) + .1; }); };
  cv.addEventListener('pointerdown', e=>{ if(st.phase!=='aim') return; const r = cv.getBoundingClientRect(); st.path = [[e.clientX - r.left, e.clientY - r.top]]; st.pt0 = performance.now(); cv.setPointerCapture && cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e=>{ if(!st.path || st.phase!=='aim') return; const r = cv.getBoundingClientRect(); st.path.push([e.clientX - r.left, e.clientY - r.top]); });
  cv.addEventListener('pointerup', e=>{
    if(!st.path || st.phase!=='aim') return; const r = cv.getBoundingClientRect(); st.path.push([e.clientX - r.left, e.clientY - r.top]);
    const P = st.path, a = P[0], b = P[P.length - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ms = Math.max(30, performance.now() - st.pt0); st.path = null;
    if(len < 14){   // toque
      const q = mateAt(b[0], b[1]), now = performance.now();
      if(q){ if(st.last && st.last.q===q && now - st.last.t < 320){ clearTimeout(st.last.to); st.last = null; return pass(q, true); }
        if(st.last) clearTimeout(st.last.to); st.sel = q; st.last = {q, t: now, to: setTimeout(()=>{ if(st.phase==='aim'){ st.last = null; pass(q, false); } }, 330)}; return; }
      const [ax, az] = toW(b[0], b[1]);
      if(fk && ax > PL - 2.5 && Math.abs(az) < GW + 1.5) return shoot([PL, az], 0, 1.6);
      return;
    }
    // arrasto: direção do começo ao fim, curva pelo ponto mais afastado da linha reta
    const wa = toW(a[0], a[1]), wb = toW(b[0], b[1]), ux = wb[0] - wa[0], uz = wb[1] - wa[1];
    let dev = 0; P.forEach(pt=>{ const w0 = toW(pt[0], pt[1]), cr = ((w0[0] - wa[0])*uz - (w0[1] - wa[1])*ux)/Math.max(.01, Math.hypot(ux, uz)); if(Math.abs(cr) > Math.abs(dev)) dev = cr; });
    const curve = clamp(-dev/Math.max(1, Math.hypot(ux, uz)), -.45, .45), speed = len/ms;
    if(ux > .5){
      // o gol que o dedo apontou: a linha do arrasto estendida até a linha de fundo
      const t = (PL - wa[0])/ux, Tz = wa[1] + uz*t, distPx = Math.hypot(X(0) - X(caz), Y(PL) - Y(cax));
      if(Math.abs(Tz) < 7.5 && (wb[0] > PL - 14 || len > distPx*.45)) return shoot([PL, Tz], curve, speed);
    }
    through(wb[0], wb[1]);
  });
}
