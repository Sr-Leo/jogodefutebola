/* =========================================================
   v0.39 — clima dinâmico: conforme o país do mandante e a época
   do ano (hemisfério sul x norte): sol, nublado, chuva, temporal,
   neblina e neve. Aparece na pré-partida, no telão e no campo.
   ========================================================= */
Object.assign(ICONS, {
  'sun':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  'cloud':'<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  'cloud-rain':'<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6"/><path d="M8 14v6"/><path d="M12 16v6"/>',
  'snowflake':'<line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
  'cloud-fog':'<path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 17H7"/><path d="M17 21H9"/>',
  'cloud-lightning':'<path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973"/><path d="m13 12-3 5h4l-3 5"/>',
  'eye':'<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>'
});
const WX = {
  sol:{n:'Ensolarado', ic:'sun'}, nublado:{n:'Nublado', ic:'cloud'}, chuva:{n:'Chuva', ic:'cloud-rain'}, temporal:{n:'Temporal', ic:'cloud-lightning'},
  neblina:{n:'Neblina', ic:'cloud-fog'}, neve:{n:'Neve', ic:'snowflake'}
};
/* probabilidades por estação: [sol, nublado, chuva, temporal, neblina, neve] e temperatura média */
const WX_CLIMA = {
  // hemisfério sul (verão = dez-mar)
  br:{verao:[[.38,.2,.24,.18,0,0],29], outono:[[.5,.25,.18,.04,.03,0],24], inverno:[[.55,.22,.12,0,.11,0],18], primavera:[[.42,.25,.22,.11,0,0],24]},
  ar:{verao:[[.5,.22,.18,.1,0,0],27], outono:[[.4,.3,.2,.03,.07,0],17], inverno:[[.36,.36,.15,0,.13,0],10], primavera:[[.45,.27,.2,.08,0,0],19]},
  uy:{verao:[[.5,.22,.18,.1,0,0],26], outono:[[.38,.3,.22,.03,.07,0],17], inverno:[[.3,.35,.2,0,.15,0],10], primavera:[[.44,.28,.2,.08,0,0],18]},
  // hemisfério norte (inverno = dez-fev)
  gb:{inverno:[[.12,.33,.35,.03,.09,.08],4], primavera:[[.3,.35,.3,.02,.03,0],11], verao:[[.48,.3,.2,.02,0,0],19], outono:[[.2,.35,.35,.04,.06,0],11]},
  de:{inverno:[[.12,.35,.2,.01,.1,.22],1], primavera:[[.35,.33,.27,.05,0,0],12], verao:[[.5,.27,.15,.08,0,0],21], outono:[[.25,.35,.28,.02,.1,0],11]},
  fr:{inverno:[[.18,.37,.28,.02,.08,.07],6], primavera:[[.38,.32,.25,.05,0,0],14], verao:[[.6,.2,.12,.08,0,0],23], outono:[[.28,.33,.3,.03,.06,0],13]},
  it:{inverno:[[.3,.33,.24,.02,.09,.02],8], primavera:[[.45,.3,.2,.05,0,0],16], verao:[[.7,.15,.07,.08,0,0],27], outono:[[.35,.3,.27,.04,.04,0],16]},
  es:{inverno:[[.46,.3,.18,.02,.04,0],10], primavera:[[.55,.25,.17,.03,0,0],17], verao:[[.8,.12,.04,.04,0,0],29], outono:[[.5,.25,.2,.05,0,0],18]},
  pt:{inverno:[[.35,.3,.3,.03,.02,0],12], primavera:[[.5,.27,.2,.03,0,0],17], verao:[[.8,.12,.05,.03,0,0],26], outono:[[.45,.27,.24,.04,0,0],18]}
};
function seasonOf(cc, month){
  const south = ['br','ar','uy'].includes(cc);
  const nm = month===11||month<=1 ? 'inverno' : month<=4 ? 'primavera' : month<=7 ? 'verao' : 'outono';   // nomes do norte
  if(!south) return nm;
  return {inverno:'verao', primavera:'outono', verao:'inverno', outono:'primavera'}[nm];
}
function weatherOf(d, M){
  if(M && M.wx) return M.wx;
  const w = d.w, fx = curFixture(d), H = fx ? (fx.home ? myTeam(d) : fx.opp) : myTeam(d);
  const cc = String(H.cc || myTeam(d).cc || 'br').toLowerCase(), C = WX_CLIMA[cc] || WX_CLIMA.br;
  const day = (w.cal && w.cal[w.ci] && w.cal[w.ci].day) || w.date || 0, month = dateOf(w.season, day).getMonth();
  const st = seasonOf(cc, month), [P, T] = C[st];
  const r = (hashId('wx|' + w.season + '|' + day + '|' + (H.id||'')) % 10000)/10000;
  let acc = 0, k = 'sol'; const keys = ['sol','nublado','chuva','temporal','neblina','neve'];
  for(let i=0;i<P.length;i++){ acc += P[i]; if(r < acc){ k = keys[i]; break; } }
  let temp = Math.round(T + ((hashId('t|'+day+(H.id||'')) % 9) - 4) + (k==='sol' ? 2 : k==='chuva'||k==='temporal' ? -2 : k==='neve' ? -5 : 0));
  if(k==='neve') temp = Math.min(temp, 1);
  const o = {k, temp, n: WX[k].n, ic: WX[k].ic, st};
  if(M) M.wx = o;
  return o;
}
/* efeito no jogo: ritmo (velocidade da bola e dos jogadores) e cansaço */
function wxTire(o){ if(!o) return 1; let k = 1; if(o.temp >= 32) k *= 1.35; else if(o.temp >= 28) k *= 1.18; if(o.k==='chuva') k *= 1.08; if(o.k==='temporal') k *= 1.15; if(o.k==='neve') k *= 1.12; if(o.temp <= 2) k *= 1.04; return k; }
function wxPace(o){ if(!o) return {ball:1, run:1};
  return {ball: o.k==='temporal' ? .84 : o.k==='chuva' ? .9 : o.k==='neve' ? .86 : 1, run: o.k==='neve' ? .93 : o.k==='temporal' ? .95 : o.k==='chuva' ? .97 : o.temp >= 32 ? .96 : 1}; }
const wxEffTxt = o => { const p = wxPace(o), t = wxTire(o), a = []; if(p.ball < 1) a.push('bola mais pesada'); if(p.run < 1) a.push('jogo mais lento'); if(t > 1.1) a.push(o.temp >= 28 ? 'calor cansa mais' : 'campo pesado cansa mais'); return a.join(' • '); };
const wxChip = o => o ? `<span class="wxchip wx-${o.k}">${icon(o.ic)} ${o.n} • ${o.temp}°C</span>${wxEffTxt(o) ? `<small class="wxeff">${wxEffTxt(o)}</small>` : ''}` : '';

/* ---------- efeito no campo 2D ---------- */
View2D.prototype.drawWeather = function(g, dt){
  const o = this.o.weather; if(!o || o.k==='sol' && !this._sunDone){ if(o && o.k==='sol'){ /* luz de sol: tom quente e sombras mais marcadas */ } }
  if(!o) return;
  const W = this.W, H = this.H, now = performance.now()/1000, k = o.k;
  g.save(); g.setTransform(this.dpr,0,0,this.dpr,0,0);
  if(k==='sol'){ const gr = g.createLinearGradient(0,0,W,H); gr.addColorStop(0,'rgba(255,214,120,.14)'); gr.addColorStop(.6,'rgba(255,214,120,0)'); g.fillStyle = gr; g.fillRect(0,0,W,H); }
  if(k==='nublado'){ g.fillStyle = 'rgba(70,80,90,.16)'; g.fillRect(0,0,W,H); }
  if(k==='chuva' || k==='temporal'){
    const heavy = k==='temporal';
    g.fillStyle = `rgba(20,30,45,${heavy ? .3 : .2})`; g.fillRect(0,0,W,H);
    // gotas caindo inclinadas pelo vento
    const n = heavy ? 260 : 150, P = this._rain || (this._rain = Array.from({length:320}, ()=>({x:Math.random(), y:Math.random(), v:.7 + Math.random()*.6, l:.6 + Math.random()*.6})));
    g.strokeStyle = 'rgba(205,220,240,.6)'; g.lineWidth = 1.1; g.beginPath();
    for(let i=0;i<n;i++){ const p = P[i]; p.y += (dt||.016)*p.v*(heavy ? 1.9 : 1.4); p.x += (dt||.016)*(heavy ? .25 : .12); if(p.y > 1){ p.y -= 1; p.x = Math.random(); } if(p.x > 1) p.x -= 1;
      const x = p.x*W, y = p.y*H, L = 14*p.l*(heavy ? 1.3 : 1); g.moveTo(x, y); g.lineTo(x - L*(heavy ? .32 : .18), y - L); }
    g.stroke();
    // respingos no gramado
    g.strokeStyle = 'rgba(220,235,255,.35)';
    for(let i=0;i<(heavy ? 26 : 14);i++){ const ph = (now*1.7 + i*.37) % 1, x = ((i*97.13) % 1)*W, y = ((i*57.7 + Math.floor(now*1.7 + i*.37)*13.1) % 1)*H, r = 2 + ph*5;
      g.globalAlpha = 1 - ph; g.beginPath(); g.ellipse(x, y, r, r*.45, 0, 0, Math.PI*2); g.stroke(); }
    g.globalAlpha = 1;
    if(heavy){ this._lt = this._lt ?? 3; this._lt -= dt||.016; if(this._lt < 0){ this._lt = 5 + Math.random()*9; this._flash = .35; }
      if(this._flash > 0){ g.fillStyle = `rgba(235,240,255,${this._flash})`; g.fillRect(0,0,W,H); this._flash -= (dt||.016)*1.6; } }
  }
  if(k==='neve'){
    g.fillStyle = 'rgba(210,220,235,.12)'; g.fillRect(0,0,W,H);
    const P = this._snow || (this._snow = Array.from({length:180}, ()=>({x:Math.random(), y:Math.random(), v:.05 + Math.random()*.08, r:1 + Math.random()*2.2, ph:Math.random()*6})));
    g.fillStyle = 'rgba(255,255,255,.9)';
    P.forEach(p=>{ p.y += (dt||.016)*p.v; p.x += Math.sin(now*.8 + p.ph)*.0006; if(p.y > 1){ p.y -= 1; p.x = Math.random(); }
      g.beginPath(); g.arc(p.x*W, p.y*H, p.r, 0, Math.PI*2); g.fill(); });
  }
  if(k==='neblina'){
    for(let i=0;i<4;i++){ const x = ((now*(8 + i*3) + i*170) % (W + 400)) - 200, y = H*(.15 + i*.22);
      const gr = g.createRadialGradient(x, y, 0, x, y, W*.6); gr.addColorStop(0, 'rgba(225,230,235,.42)'); gr.addColorStop(1, 'rgba(225,230,235,0)'); g.fillStyle = gr; g.fillRect(0,0,W,H); }
    g.fillStyle = 'rgba(220,225,230,.22)'; g.fillRect(0,0,W,H);
  }
  g.restore();
};
/* neve acumulando nas bordas do gramado e bola laranja; gramado molhado com brilho */
View2D.prototype.wxPitch = function(g){
  const o = this.o.weather; if(!o) return;
  if(o.k==='neve'){ g.fillStyle = 'rgba(245,248,252,.32)'; g.fillRect(-PL-3.5, -PW-5.5, 2*(PL+3.5), 2*PW+11);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-PL-3.5, -PW-5.5, 2*(PL+3.5), 3.5); g.fillRect(-PL-3.5, PW+2, 2*(PL+3.5), 3.5); }
  if(o.k==='chuva' || o.k==='temporal'){ g.fillStyle = 'rgba(40,70,110,.12)'; g.fillRect(-PL-3.5, -PW-5.5, 2*(PL+3.5), 2*PW+11); }
};
{ const _st = View2D.prototype.step; View2D.prototype.step = function(dt){ if(this.wxBall == null){ const p = wxPace(this.o.weather); this.wxBall = p.ball; this.wxRun = p.run; } return _st.call(this, dt); }; }
{ const _d = View2D.prototype.draw; View2D.prototype.draw = function(dt){ _d.call(this, dt); if(!this.dead && this.o.weather) this.drawWeather(this.g || this.cv.getContext('2d'), dt); }; }
{ const _dp = View2D.prototype.drawPitch; View2D.prototype.drawPitch = function(g){ _dp.call(this, g);
    if(this.o.weather && (this.o.weather.k==='neve' || this.o.weather.k==='chuva' || this.o.weather.k==='temporal')){ const [a,b,c,d] = this.mat(), dp = this.dpr;
      g.save(); g.setTransform(dp*a, dp*b, dp*c, dp*d, dp*(this.ox - a*this.cx - c*this.cz), dp*(this.oy - b*this.cx - d*this.cz)); this.wxPitch(g); g.restore(); } }; }
