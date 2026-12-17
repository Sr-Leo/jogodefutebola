/* só quem está no banco pode entrar (jogos antigos sem banco: todo o elenco) */
const onBench = (M, p) => !M.bench || M.bench.includes(p.id);
/* =========================================================
   PARTIDA — extras
   • gols dos outros jogos da rodada (alerta no canto)
   • estatísticas de cada jogador por minuto
   • painel do intervalo / comando em tela cheia
   ========================================================= */

/* ---------- outros jogos da mesma rodada ---------- */
function otherGames(d, fx){
  const list = [];
  const goalsFor = (t, n) => { const st = teamStars(d, t), w = [.30,.19,.14,.11], out = [];
    const others = d.w.leagues ? rosterOf(d, t).filter(p=>!st.includes(p.n) && p.pos!=='GOL').map(p=>p.n) : [];
    for(let i=0;i<n;i++){ let r = Math.random(), j = 0; if(r >= .74 && others.length){ out.push(pick(others)); continue; } while(j<3 && r > w[j]){ r -= w[j]; j++; } out.push(st[j]); } return out; };
  const used = [];   // minutos já usados: gols de jogos diferentes ficam espaçados
  const freeMin = () => { let m = randi(1,90); for(let k=0;k<30 && used.some(u=>Math.abs(u-m)<3);k++) m = randi(1,90); used.push(m); return m; };
  const mk = (pair, g, pen, i) => {
    const H = teamOf(d,pair[0]), A = teamOf(d,pair[1]);
    const goals = [...goalsFor(H,g[0]).map(n=>({s:0,n})), ...goalsFor(A,g[1]).map(n=>({s:1,n}))]
      .map(x=>({...x, min:freeMin()})).sort((a,b)=>a.min-b.min);
    list.push({i, pair, final:g, pen, cur:[0,0], goals});
  };
  if(fx.est){
    if(fx.r!=null) (d.w.est.fixtures[fx.r]||[]).forEach((g,i)=>{ if(g.includes(d.clubId)) return; mk(g, quickSim(teamOf(d,g[0]).str, teamOf(d,g[1]).str), null, i); });
    else if(fx.k==='ko'){ const K = d.w.est.ko[fx.s]; (estPairs(d, fx.s)||[]).forEach((p,i)=>{ if(p.includes(d.clubId) || K.res[i+'-'+fx.leg]) return; const g = estLegGame(K, p, fx.leg); mk(g, quickSim(teamOf(d,g[0]).str, teamOf(d,g[1]).str), null, i); }); }
  } else if(!fx.cup){
    const games = d.w.league.fixtures[d.w.round] || [];
    games.forEach((g,i)=>{ if(i===fx.i) return; mk(g, quickSim(teamOf(d,g[0]).str, teamOf(d,g[1]).str), null, i); });
  } else {
    const c = cupOf(d, fx.comp), st = c && c.stages[fx.st];
    if(st) gamesOf(st, fx.md).forEach(g=>{ if(g.k===fx.gk || resOf(st, g.k)) return;
      const sc = simScore(d, g.h, g.a); mk([g.h, g.a], sc, null, g.i); list[list.length-1].k = g.k; });
  }
  return list;
}
function otherGoalsAt(M){
  if(!M.others) return;
  M.others.forEach(o=>o.goals.forEach(g=>{
    if(g.min!==M.min || g.done) return; g.done = true; o.cur[g.s]++;
    if(!M.skip) otherAlert(M, o, g);
  }));
}
/* fila: um alerta por vez, sem empilhar */
function otherAlert(M, o, g){
  M.altQ = M.altQ || []; M.altQ.push({o, g, cur:o.cur.slice()});
  if(M.altQ.length > 3) M.altQ.splice(0, M.altQ.length-3);
  if(!M.altBusy) pumpAlerts(M);
}
function pumpAlerts(M){
  const it = M.altQ && M.altQ.shift(); if(!it || MATCH!==M){ M.altBusy = false; return; }
  M.altBusy = true;
  showOtherAlert(M, it.o, it.g, it.cur);
  setTimeout(()=>pumpAlerts(M), 4200);
}
function showOtherAlert(M, o, g, cur){
  const d = draft, H = teamOf(d,o.pair[0]), A = teamOf(d,o.pair[1]), sc = g.s===0 ? H : A;
  // partida ao vivo: o gol dos outros jogos aparece na linha de baixo do telão
  const tl = $('#tlAlt');
  if(tl){ M.altHold = Date.now() + 4200;
    tl.className = 'tl-alt gol'; void tl.offsetWidth;
    tl.innerHTML = altRow(H, A, cur, `<span class="tl-g">${icon('ball')} ${g.min}'</span>`, `<span class="tl-gn">${esc(g.n.split(' ').slice(-1)[0])}</span>`, g.s);
    return; }
  const box = $('#oth'); if(!box) return;
  const el = document.createElement('div'); el.className = 'oa';
  el.innerHTML = `<span class="om">${g.min}'</span><div><b><i style="background:${H.c1}"></i>${esc(H.short)} <em>${cur[0]} x ${cur[1]}</em> ${esc(A.short)}<i style="background:${A.c1}"></i></b>
    <small>${icon('ball')} ${esc(g.n)} • ${esc(sc.short)}</small></div>`;
  box.innerHTML = ''; box.appendChild(el);
  setTimeout(()=>{ el.classList.add('out'); setTimeout(()=>el.remove(), 400); }, 3600);
}
/* resultados dos outros jogos já sorteados: o fim da rodada usa exatamente eles */
function othersByIndex(others){ const m = {}; (others||[]).forEach(o=>m[o.i]=o); return m; }

/* ---------- estatísticas individuais ---------- */
const STAT_W = {
  pass:{GOL:.45,ZAG:1.1,LD:1,LE:1,VOL:1.45,MC:1.5,MD:1,ME:1,MEI:1.25,PD:.8,PE:.8,SA:.85,ATA:.6},
  tkl: {GOL:0,ZAG:1.3,LD:1.2,LE:1.2,VOL:1.7,MC:1,MD:.7,ME:.7,MEI:.4,PD:.35,PE:.35,SA:.3,ATA:.25},
  int: {GOL:.1,ZAG:1.6,LD:1,LE:1,VOL:1.3,MC:.8,MD:.5,ME:.5,MEI:.3,PD:.2,PE:.2,SA:.2,ATA:.15},
  drb: {GOL:0,ZAG:.1,LD:.6,LE:.6,VOL:.3,MC:.6,MD:1.2,ME:1.2,MEI:1.3,PD:2,PE:2,SA:1.3,ATA:1},
  crs: {GOL:0,ZAG:0,LD:1.6,LE:1.6,VOL:.05,MC:.2,MD:1.3,ME:1.3,MEI:.3,PD:1.5,PE:1.5,SA:.2,ATA:.1},
  kp:  {GOL:0,ZAG:.15,LD:.6,LE:.6,VOL:.5,MC:1,MD:1,ME:1,MEI:1.8,PD:1.3,PE:1.3,SA:1.2,ATA:.8},
};
const PASS_ACC = {GOL:-.06,ZAG:.06,LD:.0,LE:.0,VOL:.05,MC:.03,MD:-.01,ME:-.01,MEI:-.02,PD:-.05,PE:-.05,SA:-.03,ATA:-.07};
function pst(M, id){ return M.pst[id] || (M.pst[id] = {pa:0,pc:0,tka:0,tk:0,int:0,dra:0,dr:0,cr:0,crc:0,sh:0,sot:0,g:0,as:0,kp:0,sv:0,gc:0,km:0,min:0,fc:0}); }
function slotRole(M, id){ const i = M.slots.indexOf(id); return i>=0 ? FORMATIONS[M.formation][i][0] : null; }
function spread(M, table, mean, fn){
  const ids = M.slots.filter(Boolean), roles = ids.map(id=>slotRole(M,id));
  const sum = roles.reduce((s,r)=>s+(table[r]||0),0); if(!sum) return;
  ids.forEach((id,i)=>{ const lam = mean*(table[roles[i]]||0)/sum; let n = Math.floor(lam) + (Math.random() < lam%1 ? 1 : 0); while(n-- > 0) fn(id, roles[i]); });
}
function weightedSlot(M, table, except){
  const ids = M.slots.filter(id=>id && id!==except), w = ids.map(id=>(table[slotRole(M,id)]||0) * (table===STAT_W.kp ? (instrFx(draft, id, slotRole(M,id)).as||1) : 1)), tot = w.reduce((a,b)=>a+b,0);
  let r = Math.random()*tot; for(let i=0;i<ids.length;i++){ r -= w[i]; if(r<=0) return ids[i]; } return ids[0];
}
function playerMinute(d, M, ps){
  const sty = M.style==='posse' ? .03 : M.style==='contra' ? -.03 : M.style==='retranca' ? -.02 : 0;
  M.slots.forEach(id=>{ if(!id) return; const st = pst(M,id), role = slotRole(M,id), e = (M.E[id]||80)/100;
    st.min++; st.km += (role==='GOL' ? .045 : .1 + (['MC','VOL','LD','LE','MD','ME'].includes(role)?.022:0)) * (.72 + .28*e) * rnd(.9,1.1); });
  spread(M, STAT_W.pass, ps*10.5, (id, role)=>{ const p = pById(d,id), st = pst(M,id);
    const acc = clamp(.62 + ((p?ensureAttrs(p).at.pas:60)-55)*.008 + (PASS_ACC[role]||0) + sty - ((M.E[id]||80)<50?.05:0), .5, .95);
    st.pa++; if(Math.random()<acc) st.pc++; });
  spread(M, STAT_W.tkl, (1-ps)*.9, (id)=>{ const p = pById(d,id), st = pst(M,id); st.tka++; if(Math.random() < clamp(.5 + ((p?ensureAttrs(p).at.des:60)-55)*.009, .35, .88)) st.tk++; });
  spread(M, STAT_W.int, (1-ps)*.6, id=>pst(M,id).int++);
  spread(M, STAT_W.drb, ps*.45, (id)=>{ const p = pById(d,id), st = pst(M,id); st.dra++; if(Math.random() < clamp(.45 + ((p?ensureAttrs(p).at.dri:60)-55)*.009, .25, .85)) st.dr++; });
  spread(M, STAT_W.crs, ps*.32, (id)=>{ const st = pst(M,id); st.cr++; if(Math.random()<.3) st.crc++; });
}
function shotStat(d, M, s, goal, kind){
  if(!M.pst || !s) return;
  const st = pst(M, s.id); st.sh++;
  if(goal || kind==='save' || (!kind && Math.random()<.4)) st.sot++;
  if(goal) st.g++;
  if(Math.random() < (goal ? .75 : .55)){ const a = weightedSlot(M, STAT_W.kp, s.id); if(a){ const sa = pst(M,a); sa.kp++; if(goal) sa.as++; } }
}
function gkStat(d, M, goal, kind){
  if(!M.pst) return;
  const gi = FORMATIONS[M.formation].findIndex(x=>x[0]==='GOL'), id = M.slots[gi]; if(!id) return;
  const st = pst(M, id);
  if(goal) st.gc++; else if(kind==='save' || (!kind && Math.random()<.38)) st.sv++;
}
/* nota parcial: todo mundo começa com 5,0 e sobe ou desce com o que faz em campo */
const BASE_RATING = 5.0;
function liveRating(st, role){
  if(!st || !st.min) return BASE_RATING;
  let r = BASE_RATING + st.g*1.0 + st.as*.6 + st.kp*.12 + st.tk*.12 + st.int*.08 + st.dr*.08 + st.sv*.35 - st.gc*.25 + (st.sot-st.sh*.4)*.1;
  if(st.pa) r += (st.pc/st.pa - .78)*(role==='GOL' ? .8 : 2.2);
  return clamp(Math.round(r*10)/10, 3, 10);
}
/* números que importam para cada posição */
function statRows(st, role){
  const pct = (a,b) => b ? Math.round(a/b*100)+'%' : '—';
  const R = {
    pass:['Passes certos', `${st.pc}/${st.pa}`, pct(st.pc,st.pa)],
    kp:['Passes decisivos', st.kp], as:['Assistências', st.as], g:['Gols', st.g],
    sh:['Finalizações', st.sh, `${st.sot} no gol`], dr:['Dribles certos', `${st.dr}/${st.dra}`],
    tk:['Desarmes', `${st.tk}/${st.tka}`, pct(st.tk,st.tka)], int:['Interceptações', st.int],
    cr:['Cruzamentos', `${st.crc}/${st.cr}`], sv:['Defesas', st.sv], gc:['Gols sofridos', st.gc],
    km:['Distância', st.km.toFixed(1).replace('.',',')+' km'], fc:['Faltas cometidas', st.fc||0],
  };
  const by = {
    GOL:['sv','gc','pass','km'],
    ZAG:['tk','int','pass','fc','km','g'], VOL:['tk','int','pass','kp','fc','km'],
    LD:['tk','int','cr','pass','km','as'], LE:['tk','int','cr','pass','km','as'],
    MC:['pass','kp','tk','dr','sh','km'], MD:['pass','cr','dr','kp','sh','km'], ME:['pass','cr','dr','kp','sh','km'],
    MEI:['pass','kp','as','dr','sh','g'],
    PD:['g','sh','dr','kp','cr','as'], PE:['g','sh','dr','kp','cr','as'], SA:['g','sh','dr','kp','as','pass'], ATA:['g','sh','kp','dr','as','pass'],
  }[role] || ['pass','tk','sh','km'];
  return by.map(k=>R[k]);
}

/* ---------- painel do intervalo / comando (tela cheia) ---------- */
function managePanel(title){
  const d = draft, M = MATCH; if(!M) return;
  M.cmd = !title; M.paused = true; if(M.view) M.view.paused = true;
  let box = $('#htp'); if(!box){ box = document.createElement('div'); box.id = 'htp'; box.className = 'htp'; $('#app').appendChild(box); }
  const me = myTeam(d), my = M.home?M.sc[0]:M.sc[1], op = M.home?M.sc[1]:M.sc[0];
  const sel = M.htSel && M.slots.includes(M.htSel) ? M.htSel : null;
  const f = FORMATIONS[M.formation];
  const bench = d.w.squad.filter(p=>!M.slots.includes(p.id) && !p.inj && !p.susp && !M.played.has(p.id) && onBench(M, p));
  const selI = sel ? M.slots.indexOf(sel) : -1, selRole = selI>=0 ? f[selI][0] : null, selP = sel ? pById(d, sel) : null;
  // banco em ordem de posição: goleiro → atacante
  // com um jogador selecionado, o banco mostra só quem joga na posição dele (ou todos, se pedir para improvisar)
  const fitBench = selRole ? bench.filter(p=>playsAt(p, selRole)) : bench;
  const benchSorted = (selRole && !M.htAll ? fitBench : bench).slice().sort(bySquadOrder);
  const aux = d.w.staff.aux, isHT = !!title;
  if(aux && isHT && !M.htTips) M.htTips = halftimeTips(d, M, aux);
  const st = sel ? pst(M, sel) : null, nota = sel ? liveRating(st, selRole) : null;
  box.innerHTML = `
    <div class="htbar">
      <div class="htt">${title ? icon('pause')+' INTERVALO' : icon('clipboard-list')+' COMANDO'} <span class="htsc">${esc(me.short)} <b>${my} x ${op}</b> ${esc(M.opp.short)}</span><small>${M.min}' • Substituições ${M.subs}/5</small></div>
      <button class="btn-next" id="htgo">${title ? '2º tempo ›' : 'Voltar ao jogo ›'}</button>
    </div>
    <div class="htgrid">
      <div class="htpitch pitch" id="htpitch">
        <div class="pl-line"></div><div class="pl-circle"></div><div class="pl-box top"></div><div class="pl-box bot"></div>
        <canvas id="htheat"></canvas>
        ${f.map(([role,x,y],i)=>{ const p = pById(d,M.slots[i]); if(!p) return ''; const r = liveRating(M.pst[p.id], role);
          return `<button class="tok pr-${role} ${p.id===sel?"on":""}" data-id="${p.id}" data-i="${i}" style="left:${tokX(x)}%;top:${(1 + y*0.93).toFixed(1)}%">
            <span class="tav">${miniAv(p, myTeam(d))}<b class="tov">${Math.round(effOvr(p,role))}</b><b class="trt">${r.toFixed(1).replace('.',',')}</b></span><span class="tn">${esc(p.name.split(' ').slice(-1)[0])}<i class="trp">${role}</i></span>
            <span class="te ${enCls(M.E[p.id])}"><i style="width:${Math.round(M.E[p.id])}%"></i></span></button>`; }).join('')}
      </div>
      <div class="htdet card">
        ${selP ? `<div class="hdh">${posBadge(selRole)}<div><b>${esc(selP.name)}</b><small>${selRole}${selP.pos!==selRole?` (joga de ${selP.pos})`:''} • Geral ${Math.round(effOvr(selP,selRole))}</small></div>
            <div class="hnota ${nota>=6.5?'g':nota<4.5?'b':''}"><small>Nota</small><b>${nota!=null?nota.toFixed(1).replace('.',','):'—'}</b></div></div>
          <div class="hen"><small>Energia</small><span class="enbig ${enCls(M.E[sel])}"><i style="width:${Math.round(M.E[sel])}%"></i></span><b class="enpct ${enCls(M.E[sel])}">${Math.round(M.E[sel])}%</b></div>
          <div class="hstats">${statRows(st, selRole).map(([l,v,x])=>`<div><small>${l}</small><b>${v}</b>${x!=null?`<em>${x}</em>`:''}</div>`).join('')}</div>
          ${instrChips(d, selP, selRole)}
          <p class="hint">${icon('flame')} Mapa de calor no campo • arraste um reserva do banco sobre ele para substituir</p>`
        : `<div class="hempty">${icon('pointer')}<b>Toque num jogador</b><p>Veja os números dele no jogo e o mapa de calor. Arraste um reserva sobre um jogador para substituir, ou um jogador sobre outro para trocar de posição.</p></div>`}
      </div>
      <div class="htside">
        ${matchBench(d, M)}
        ${`<div class="card httip htin"><div class="sec">${icon('brain')} AUXILIAR TÉCNICO${aux?` <small>${esc(aux.name)} <span class="stars">${stars(aux.lvl)}</span></small>`:''}</div>
            ${!aux ? '<p class="muted">Sem auxiliar técnico. Contrate um na Comissão técnica para receber dicas no intervalo.</p>'
              : !isHT ? '<p class="muted">As dicas do auxiliar ficam para o intervalo.</p>'
              : M.htTips.length ? `<div class="tips">${M.htTips.map(T=>`<div class="tip1">${icon(T.icon)}<p>${T.text}</p></div>`).join('')}</div>`
              : '<p class="muted">"Está tudo certo, professor. Mantém assim."</p>'}</div>
          <div class="card htsty htin"><div class="sec">${icon('clipboard-list')} ESTILO DE JOGO</div>
            <div class="stygrid">${COACH_STYLES.map(x=>`<button class="stb ${M.style===x.id?'sel':''}" data-sty="${x.id}">${icon(x.icon)}<span>${x.name}<small class="stt">desgaste ${x.tl}</small></span></button>`).join('')}</div></div>`}
      </div>
    </div>`;
  matchDnD(d, M, box, title);
  const setStyle = v => { if(v===M.style) return; M.style = v;
    const T = (M.htTips||[]).find(t=>t.kind==='style' && !t.used); if(T && T.style===v){ T.used = true; M.tipBonus += T.right ? 2.5 : -1; } addEv(M,'clipboard-list',`Mudança tática: ${COACH_STYLES.find(x=>x.id===v).name}.`,'tipev'); toast(`Estilo: ${COACH_STYLES.find(x=>x.id===v).name}`); managePanel(title); };
  box.querySelectorAll('[data-sty]').forEach(b=>b.onclick=()=>setStyle(b.dataset.sty));

  box.querySelectorAll('[data-ins]').forEach(b=>b.onclick=()=>{ setInstr(d, sel, b.dataset.ins); if(M.view && !M.view.dead) M.view.setInstr(M.home?0:1, selI, instrOf(d, sel, selRole));
    addEv(M,'clipboard-list',`Instrução para ${esc(selP.name.split(' ').slice(-1)[0])}: ${INSTR[b.dataset.ins].n.toLowerCase()}.`,'tipev'); managePanel(title); });
  const imp = $('#htimp'); if(imp) imp.onclick = ()=>{ M.htAll = !M.htAll; managePanel(title); };
  $('#htgo').onclick = ()=>{ M.htAll = false; if(M.forceSub && M.slots.includes(M.forceSub)){ const fp = pById(d, M.forceSub); toast(`Substitua ${fp.name.split(' ').slice(-1)[0]}: ele não tem condições de jogo`); M.htSel = M.forceSub; managePanel(title); return; } M.forceSub = null; box.remove(); M.cmd = false; M.htSel = null; M.htTips = null; if(title && M.view && !M.view.dead && !M.skip){ $('#tip') && ($('#tip').innerHTML=''); drawControls(); secondHalfStart(d, M); return; } flushSubBanners(d, M, !!title); M.paused = false; if(title){ M.resumed = true; if(M.view){ M.view.flip = -1; M.view.kickoff(1); } } if(M.view) M.view.paused = false; $('#tip') && ($('#tip').innerHTML=''); drawControls(); loop(); };
  if(sel) requestAnimationFrame(()=>drawHeat(M, sel, selI));
}
/* mapa de calor no campo vertical (próprio gol embaixo) */
/* mapa de calor: grade fina, suavizada, com escala de cor de lápis (frio → quente) */
const HEAT_RAMP = [[0,[120,180,230]],[.35,[110,200,140]],[.6,[250,215,80]],[.8,[245,150,60]],[1,[215,60,45]]];
function heatColor(v){
  for(let i=1;i<HEAT_RAMP.length;i++) if(v <= HEAT_RAMP[i][0]){ const [a,ca] = HEAT_RAMP[i-1], [b,cb] = HEAT_RAMP[i], t = (v-a)/(b-a);
    return ca.map((x,k)=>Math.round(x + (cb[k]-x)*t)); }
  return HEAT_RAMP[HEAT_RAMP.length-1][1];
}
function drawHeat(M, id, slotI){
  const cv = $('#htheat'); if(!cv) return;
  const pw = cv.parentElement, w = pw.clientWidth, h = pw.clientHeight, dpr = Math.min(devicePixelRatio||1, 2);
  cv.width = w*dpr; cv.height = h*dpr; const g = cv.getContext('2d'); g.scale(dpr,dpr); g.clearRect(0,0,w,h);
  let H = M.heat && M.heat[id] ? M.heat[id].slice() : null; let tot = H && H.length===HEAT_C*HEAT_R ? H.reduce((a,b)=>a+b,0) : 0;
  if(!tot){ // ainda sem dados: mancha leve em volta da posição do esquema
    const [, fx, fy] = FORMATIONS[M.formation][slotI]; H = new Array(HEAT_C*HEAT_R).fill(0);
    for(let r=0;r<HEAT_R;r++) for(let c=0;c<HEAT_C;c++){ const dx = (c+.5)/HEAT_C*100-fx, dy = (r+.5)/HEAT_R*100-fy; H[r*HEAT_C+c] = Math.exp(-(dx*dx/180 + dy*dy/150))*.6; }
  }
  // o mapa nasce em cima do jogador: o centro de onde ele andou é levado até o botão dele no campo
  // (lateral já bate com o esquema; a profundidade varia com a forma do time, então é ela que alinhamos)
  { const [, fx, fy] = FORMATIONS[M.formation][slotI]; let sr = 0, sc = 0, sw = 0;
    for(let r=0;r<HEAT_R;r++) for(let c=0;c<HEAT_C;c++){ const v = H[r*HEAT_C+c]; sr += v*r; sc += v*c; sw += v; }
    if(sw){ const dr = (fy/100*HEAT_R - .5) - sr/sw, dc = ((fx/100*HEAT_C - .5) - sc/sw)*.5, H2 = new Array(HEAT_C*HEAT_R).fill(0);
      for(let r=0;r<HEAT_R;r++) for(let c=0;c<HEAT_C;c++){ const v = H[r*HEAT_C+c]; if(!v) continue;
        const rr = r + dr, cc = c + dc, r0 = Math.floor(rr), c0 = Math.floor(cc), ar = rr-r0, ac = cc-c0;
        [[r0,c0,(1-ar)*(1-ac)],[r0,c0+1,(1-ar)*ac],[r0+1,c0,ar*(1-ac)],[r0+1,c0+1,ar*ac]].forEach(([y,x,k])=>{ y = clamp(y,0,HEAT_R-1); x = clamp(x,0,HEAT_C-1); H2[y*HEAT_C+x] += v*k; }); }
      H = H2; }
    // um pouco de calor de base no próprio botão: o mapa sempre começa nele
    const tot2 = H.reduce((a,b)=>a+b,0) || 1;
    for(let r=0;r<HEAT_R;r++) for(let c=0;c<HEAT_C;c++){ const dx = (c+.5)/HEAT_C*100-fx, dy = (r+.5)/HEAT_R*100-fy; H[r*HEAT_C+c] += tot2*.012*Math.exp(-(dx*dx/60 + dy*dy/50)); }
  }
  // suaviza de leve (3x3): mantém as zonas onde ele realmente esteve bem marcadas
  const K = [0,1,2,1,0], S = new Array(HEAT_C*HEAT_R).fill(0);
  for(let r=0;r<HEAT_R;r++) for(let c=0;c<HEAT_C;c++){ let acc = 0, ws = 0;
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){ const rr=r+i, cc=c+j; if(rr<0||cc<0||rr>=HEAT_R||cc>=HEAT_C) continue; const k = K[i+2]*K[j+2]; acc += H[rr*HEAT_C+cc]*k; ws += k; }
    S[r*HEAT_C+c] = acc/ws; }
  const mx = Math.max(...S) || 1;
  // pinta numa imagem do tamanho da grade e amplia com suavização
  const off = document.createElement('canvas'); off.width = HEAT_C; off.height = HEAT_R;
  const og = off.getContext('2d'), img = og.createImageData(HEAT_C, HEAT_R);
  for(let i=0;i<S.length;i++){ const v = Math.pow(S[i]/mx, .7); const [R,G,B] = heatColor(v);
    img.data[i*4]=R; img.data[i*4+1]=G; img.data[i*4+2]=B; img.data[i*4+3] = v < .12 ? 0 : Math.round(255*Math.min(.9, .25 + v*.7)); }
  og.putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  // mesma área usada pelos botões dos jogadores (com margem), para o calor bater com a posição deles
  g.drawImage(off, w*.06, h*.01, w*.88, h*.93);
}

/* =========================================================
   FALTAS, CARTÕES, PÊNALTIS, ESCANTEIOS E IMPEDIMENTOS
   Índices de time: 0 = o meu, 1 = o adversário.
   ========================================================= */
function initDiscipline(M){
  M.st = {fouls:[0,0], corners:[0,0], yc:[0,0], rc:[0,0], off:[0,0]};
  M.cardsOf = {}; M.oppRed = 0; M.myRed = 0; M.sentOff = new Set(); M.oppOff = new Set(); M.redType = {};
}
const teamName = (d, M, t) => t===0 ? myTeam(d).short : M.opp.short;
function cornerFor(d, M, t){
  if(!M.st) initDiscipline(M);
  M.st.corners[t]++;
  if(!M.skip){ addEv(M,'flag',`Escanteio para o ${esc(teamName(d,M,t))}.`,'muted'); drawStats(); }
}
/* quem comete a falta: o índice vem do campo 2D (quando há) ou é sorteado pela posição */
function bookPlayer(d, M, t, idx, card, pen){
  const isCoach = d.mode==='treinador';
  M.st.fouls[t]++;
  let key, name;
  if(t===0){
    if(isCoach){
      let id = idx!=null && idx>=0 ? M.slots[idx] : null;
      if(!id || !pById(d,id) || slotRole(M,id)==='GOL') id = weightedSlot(M, STAT_W.tkl);
      const p = pById(d, id); if(!p) return null; key = id; name = p.name;
      const st = pst(M, id); st.fc = (st.fc||0) + 1;
    } else { const j = randi(0, Math.max(0,(M.mateFull||[]).length-1)); name = (M.mateFull||[])[j] || 'um companheiro'; key = 'm'+j; }
  } else {
    if(M.oppNames && M.oppFormation){
      const f = FORMATIONS[M.oppFormation]; let i = idx;
      if(i==null || i<0 || !f[i] || f[i][0]==='GOL' || M.oppOff.has(i)){
        const w = f.map((r,k)=> r[0]==='GOL' || M.oppOff.has(k) ? 0 : (STAT_W.tkl[r[0]]||.3)+.1); let x = Math.random()*w.reduce((a,b)=>a+b,0);
        i = w.findIndex(v=>(x-=v)<=0); if(i<0) i = 1; }
      name = M.oppNames[i]; key = 'o'+i; idx = i;
    } else { name = pick(teamStars(d, M.opp)); key = 'o'+name; }
  }
  const T = esc(teamName(d,M,1-t));
  if(pen && !M.skip) addEv(M,'flag',`Pênalti para o ${T}! Falta de ${esc(name)}.`, t===0 ? 'bad' : 'tipev');
  let res = null;
  if(M.cardsOf[key]==='y' && card==='y' && Math.random() < .7) card = null;   // quem já tem amarelo se segura
  if(card==='y'){ res = M.cardsOf[key]==='y' ? '2y' : 'y'; M.cardsOf[key] = res==='2y' ? 'r' : 'y'; }
  else if(card==='r'){ res = 'r'; M.cardsOf[key] = 'r'; }
  if(res==='y'){ M.st.yc[t]++; if(!M.skip) addEv(M,'square',`Cartão amarelo para ${esc(name)} (${esc(teamName(d,M,t))}).`,'muted'); }
  if(res==='2y' || res==='r'){
    if(res==='2y') M.st.yc[t]++;
    M.st.rc[t]++;
    if(!M.skip) addEv(M,'square',`${res==='2y' ? 'Segundo amarelo e' : 'Cartão'} vermelho! ${esc(name)} (${esc(teamName(d,M,t))}) está expulso.`, t===0 ? 'bad' : 'tipev');
    if(t===0){ M.myRed++; if(isCoach){ const i = M.slots.indexOf(key); if(i>=0){ (M.roleOf = M.roleOf || {})[key] = FORMATIONS[M.formation][i][0]; M.slots[i] = null; } M.sentOff.add(key); M.redType[key] = res; } }
    else { M.oppRed++; if(idx!=null) M.oppOff.add(idx); }
  }
  if(!M.skip) drawStats();
  return res;
}
function foulBy(d, M, t, card, pen){ let done = false; return {card, pen, apply: (idx, ov) => { if(done) return null; done = true; return bookPlayer(d, M, t, idx, ov || card, pen); }}; }
/* de onde nasce a finalização: jogada, escanteio ou falta perto da área */
function shotOrigin(d, M, t, V){
  const r = Math.random();
  if(r < .09) return {origin:'freekick', foul: foulBy(d, M, 1-t, Math.random()<.18 ? 'y' : null)};
  if(r < .22){ if(!V) cornerFor(d, M, t); return {origin:'corner'}; }   // com o campo, o escanteio é contado quando é cobrado
  return {origin:'open'};
}
/* lesão durante a partida (seu time): para o jogo, atendimento e decisão */
function injuryMinute(d, M, V, mySide){
  if(M.injBusy || (M.injN||0) >= 2 || M.min < 3) return;
  const nutri = staffLvl(d,'nutri');
  const on = M.slots.map((id,i)=>({id, i})).filter(o=>o.id && pById(d, o.id));
  const w = on.map(o=>1 + Math.max(0, 70 - (M.E[o.id] ?? 100))/25);
  const tot = w.reduce((a,b)=>a+b, 0);
  if(Math.random() > .00016*tot*(1-nutri*.12)*(1-staffLvl(d,'med')*.1)) return;
  let r = Math.random()*tot, k = 0; while(k < w.length-1 && (r -= w[k]) > 0) k++;
  const o = on[k], p = pById(d, o.id);
  const out = Math.random() < .42;
  const benchOk = d.w.squad.some(q=>!M.slots.includes(q.id) && !q.inj && !q.susp && !M.played.has(q.id) && onBench(M, q));
  const canSub = out && M.subs < 5 && benchOk;
  M.injBusy = true; M.injN = (M.injN||0) + 1;
  const apply = ()=>injuryResult(d, M, p, o.i, out, canSub, V, mySide);
  addEv(M, 'bandage', `${esc(p.name)} sente lesão e é atendido.`, 'bad');
  if(V) V.queue({type:'injury', side: mySide, idx: o.i, out, canSub, apply});
  else apply();
}
function injuryResult(d, M, p, i, out, canSub, V, mySide){
  M.injBusy = false;
  if(!out){ M.E[p.id] = Math.max(20, (M.E[p.id] ?? 100) - 8); addEv(M, 'user-check', `${esc(p.name)} é liberado e volta ao jogo.`, 'muted'); return; }
  const r = Math.random(); p.injMatch = Math.max(1, (r < .55 ? 1 : r < .85 ? 2 : r < .96 ? 3 : 4) - (Math.random() < staffLvl(d,'med')*.15 ? 1 : 0));   // a maioria fica fora só 1 jogo
  addEv(M, 'user-x', `${esc(p.name)} não tem condições de continuar.`, 'bad');
  if(M.slots[i]!==p.id) return;
  if(canSub && V){ M.forceSub = p.id; setTimeout(()=>{ if(MATCH!==M || M.over) return; M.htSel = p.id; managePanel(); }, 2000); return; }
  if(canSub){   // jogo sem campo (pular para o fim): o auxiliar faz a troca
    const role = FORMATIONS[M.formation][i][0];
    const bench = d.w.squad.filter(q=>!M.slots.includes(q.id) && !q.inj && !q.susp && !M.played.has(q.id) && onBench(M, q)).sort((a,b)=>(fitFor(b,role)-fitFor(a,role)));
    const inn = bench[0]; (M.roleOf = M.roleOf || {})[p.id] = role; M.slots[i] = inn.id; M.played.add(inn.id); M.subs++;
    addEv(M, 'arrow-left-right', `Sai ${esc(p.name)} (lesionado), entra ${esc(inn.name)}.`, 'tipev'); return;
  }
  // sem trocas: o time fica com um a menos
  (M.roleOf = M.roleOf || {})[p.id] = FORMATIONS[M.formation][i][0]; M.slots[i] = null; (M.injOff = M.injOff || new Set()).add(p.id);
  if(V) V.injuredOut(mySide, i);
}
const fitFor = (q, role) => roleOvr(q, role);
function minuteEvents(d, M, share, V, mySide, shotMine, shotOpp){
  const sh = [share, 1-share], sideOf = t => t===0 ? mySide : 1-mySide;
  for(const t of [0,1]){
    // faltas: quem defende mais comete mais
    if(Math.random() < .06 + .12*(1-sh[t])){
      const card = Math.random() < .078 ? 'y' : Math.random() < .004 ? 'r' : null;
      if(Math.random() < .013){ const f = foulBy(d, M, t, card || (Math.random()<.4?'y':null), true); (t===0 ? shotOpp : shotMine)(Math.random() < .77, 'penalty', f); }
      else if(V && (card || Math.random() < .5)) V.queue({type:'foul', side: sideOf(1-t), card, apply: foulBy(d, M, t, card).apply});
      else { QUIET_EV = !!V; try { bookPlayer(d, M, t, null, card); } finally { QUIET_EV = false; } }
    }
    // escanteio sem finalização
    if(Math.random() < .034*sh[t]*2){
      if(V) V.queue({type:'corner', side: sideOf(t), apply: ()=>{}, lost: ()=>cornerFor(d, M, t)});   // com o campo: conta quando o escanteio é cobrado de verdade
      else cornerFor(d, M, t);
    }
    // impedimento
    if(Math.random() < .026){
      const apply = () => { M.st.off[t]++; if(!M.skip) addEv(M,'flag',`Impedimento: ${esc(teamName(d,M,t))}.`,'muted'); };
      if(V) V.queue({type:'offside', side: sideOf(t), apply}); else apply();
    }
  }
}
/* depois do jogo: vermelho suspende; 3 amarelos também */
function applyDiscipline(d, M){
  if(d.mode!=='treinador' || !M.cardsOf) return;
  Object.entries(M.cardsOf).forEach(([id, c])=>{
    const p = pById(d, id); if(!p) return;
    if(c==='r'){ p.susp = M.redType[id]==='r' && Math.random() < .35 ? 2 : 1; news(d,'square',`${p.name} foi expulso e cumpre ${p.susp} jogo(s) de suspensão.`); }
    else if(c==='y'){ p.yc = (p.yc||0) + 1; if(p.yc >= 3){ p.yc = 0; p.susp = 1; news(d,'square',`${p.name} recebeu o 3º amarelo e está suspenso no próximo jogo.`); } }
  });
}

/* ---------- tela de fim de jogo ----------
   Placar grande sobre o campo, gols de cada lado, estatísticas comparadas e o destaque.
   "Seguir" leva ao resumo normal (notas, coletiva, prêmios). */
function showFullTime(d, M){
  if(!MATCH || MATCH!==M || $('#ftp')) return;
  const me = myTeam(d), H = M.home ? me : M.opp, A = M.home ? M.opp : me;
  const hid = M.home ? d.clubId : M.opp.id;
  const goals = side => M.goalLog.filter(g => side==='h' ? g.t===hid : g.t!==hid);
  const glist = side => goals(side).map(g=>`<span>${icon('ball')} ${esc((g.n||'Gol').split(' ').slice(-1)[0])}${g.m?` <small>${g.m}'</small>`:''}</span>`).join('') || '<span class="none">—</span>';
  const poss = M.possN ? Math.round(M.possSum/M.possN) : 50, hp = M.home ? poss : 100-poss;
  const side = (arr) => M.home ? arr : [arr[1], arr[0]];
  const st = M.st || {corners:[0,0], fouls:[0,0], yc:[0,0], rc:[0,0]};
  const rows = [['Posse de bola', [hp, 100-hp], '%'], ['Finalizações', side(M.shots)], ['Escanteios', side(st.corners)], ['Faltas', side(st.fouls)], ['Amarelos', side(st.yc)], ['Vermelhos', side(st.rc)]];
  let star = null;
  if(M.pst) Object.entries(M.pst).forEach(([id, s])=>{ const p = pById(d, id); if(!p) return; const r = liveRating(s, p.pos); if(r!=null && (!star || r > star.r)) star = {p, r}; });
  const myG = M.home?M.sc[0]:M.sc[1], opG = M.home?M.sc[1]:M.sc[0];
  const res = myG>opG ? 'w' : myG<opG ? 'l' : 'd';
  const box = document.createElement('div'); box.id = 'ftp'; box.className = `ftp ${res}`;
  box.innerHTML = `<div class="ft-card">
      <div class="ft-k">${icon('flag')} FIM DE JOGO • ${esc(M.compName||'')} ${M.label?'• '+esc(M.label):''}</div>
      <div class="ft-sb">
        ${[['h',H,0],['a',A,1]].map(([k,T,ix])=>`<div class="ft-team ${k}">
          <div class="ft-th">${crest(T,44)}<b>${esc(T.name)}</b></div>
          <div class="ft-g">${glist(k)}</div>
          <div class="ft-list">${rows.map(([n,v,u])=>`<div><span>${n}</span><b>${v[ix]}${u||''}</b></div>`).join('')}</div>
        </div>`).join(`<div class="ft-sc"><b data-n="${M.sc[0]}">0</b><i>x</i><b data-n="${M.sc[1]}">0</b>${M.pen?`<small>Pênaltis ${M.pen[0]} x ${M.pen[1]}</small>`:''}<span class="ft-res">${res==='w'?'Vitória':res==='l'?'Derrota':'Empate'}</span></div>`)}
      </div>
      <div class="ft-f">${star ? `<div class="ft-star">${icon('star')}<div><small>Destaque do seu time</small><b>${esc(star.p.name)}</b></div><em>${star.r.toFixed(1).replace('.',',')}</em></div>` : '<span></span>'}
        <button class="btn-next" id="ftgo">Seguir ›</button></div>
    </div>`;
  ($('#app')).appendChild(box);
  // placar sobe contando
  box.querySelectorAll('.ft-sc b[data-n]').forEach((b,k)=>{ const n = +b.dataset.n; let i = 0; if(!n) return; const t = setInterval(()=>{ b.textContent = ++i; if(i>=n) clearInterval(t); }, 260 + k*40); });
  $('#ftgo').onclick = ()=>{ box.classList.add('out'); setTimeout(()=>{ box.remove(); afterFullTime(d, M); }, 220); };
}

/* posição em que ele jogou (a do esquema, se terminou em campo) */
function playedRole(M, p){ const i = M.slots ? M.slots.indexOf(p.id) : -1; return i>=0 ? FORMATIONS[M.formation][i][0] : (M.roleOf && M.roleOf[p.id]) || p.pos; }
/* ficha do jogador no jogo: nota, minutos e os números que importam para a posição */
function matchPlayerSheet(d, M, id){
  const p = pById(d, id); if(!p) return;
  const role = playedRole(M, p), st = M.pst && M.pst[id], r = M.ratings[id];
  const rows = st ? statRows(st, role) : [];
  const extra = [];
  if(M.goalsBy[id]) extra.push(`${icon('ball')} ${M.goalsBy[id]} ${M.goalsBy[id]>1?'gols':'gol'}`);
  if(st && st.as) extra.push(`${icon('hand')} ${st.as} ${st.as>1?'assistências':'assistência'}`);
  const cd = M.cardsOf && M.cardsOf[id];
  if(cd==='y') extra.push(`<i class="cardi y"></i> Amarelo`);
  if(cd==='r') extra.push(`<i class="cardi r"></i> Expulso${M.redType && M.redType[id]==='2y'?' (2º amarelo)':''}`);
  sheet(`<div class="mps-h">${posBadge(role)}<div style="flex:1;min-width:0"><h3 style="margin:0">${esc(p.name)}</h3><div class="muted">Jogou de ${role}${role!==p.pos?` (posição ${p.pos})`:''}${st?` • ${Math.round(st.min)} min`:''}</div></div>
      <div class="mps-r ${r>=6.5?'hi':r<4.5?'lo':''}"><small>Nota</small><b>${r!=null?r.toFixed(1).replace('.',','):'—'}</b></div></div>
    ${extra.length?`<div class="mps-x">${extra.map(x=>`<span>${x}</span>`).join('')}</div>`:''}
    ${rows.length ? `<div class="mps-g">${rows.map(([k,v,sub])=>`<div><small>${k}</small><b>${v}</b>${sub?`<em>${sub}</em>`:''}</div>`).join('')}</div>`
      : '<p class="muted">Sem números detalhados desta partida (jogo simulado sem a visão do campo).</p>'}
    <button class="btn-ghost" style="width:100%;margin-top:14px" data-close>Fechar</button>`,
  (bg, close)=>{ bg.querySelector('[data-close]').onclick = close; });
}

/* depois do apito: grava o jogo, festa se houver taça, coletiva automática e então o resumo */
function afterFullTime(d, M){
  if(!M.saved){ const n0 = (d.w.trophies||[]).length; commitMatch(d, M); const t = (d.w.trophies||[]).slice(n0); if(t.length) M.trophy = t[t.length-1].name; }
  // coletivas desativadas por enquanto: depois do apito vai direto ao resumo
  const next = ()=>{ if(d.w.press) d.w.press.pending = false; go('matchEnd', true); };
  if(M.trophy && !M.partied){ M.partied = true; championParty(d, M, next); } else next();
}

/* leituras do auxiliar no intervalo: estilo, cansaço, quem está mal e quem está pendurado.
   Quanto melhor o auxiliar, mais dicas (1 a 3) e mais certeira a de estilo. */
function halftimeTips(d, M, aux){
  const list = [], f = FORMATIONS[M.formation];
  const myG = M.home?M.sc[0]:M.sc[1], opG = M.home?M.sc[1]:M.sc[0];
  const read = myG<opG ? 'Estamos atrás no placar.' : myG>opG ? 'Estamos na frente.' : 'O jogo está travado.';
  const oppS = COACH_STYLES.find(x=>x.id===M.oppStyle).name.toLowerCase();
  const ideal = idealStyle(M), right = Math.random() < 0.45 + 0.1*aux.lvl, sty = right ? ideal : pick(COACH_STYLES.filter(x=>x.id!==ideal)).id;
  const nm = COACH_STYLES.find(x=>x.id===sty).name;
  list.push(sty===M.style ? {kind:'info', icon:'clipboard-list', text:`${read} Eles estão no estilo ${oppS}. Do jeito que está, mantém <b>${nm.toLowerCase()}</b>.`}
    : {kind:'style', icon:'clipboard-list', style:sty, right, act:'Mudar estilo', text:`${read} Eles estão no estilo ${oppS}. Sugiro mudarmos para <b>${nm}</b>.`});
  const on = M.slots.map((id,i)=>({p:pById(d,id), i, role:f[i][0]})).filter(x=>x.p);
  const nick = p => esc(p.name.split(' ').slice(-1)[0]);
  const tired = on.filter(x=>x.role!=='GOL').sort((a,b)=>(M.E[a.p.id]??100)-(M.E[b.p.id]??100))[0];
  if(tired && (M.E[tired.p.id]??100) < 62) list.push({kind:'sub', id:tired.p.id, icon:'battery-low', act:'Ver reservas', text:`<b>${nick(tired.p)}</b> está cansado (${Math.round(M.E[tired.p.id])}% de energia). No segundo tempo ele vai cair de rendimento.`});
  const rated = on.map(x=>({...x, r: liveRating(M.pst && M.pst[x.p.id], x.role)})).filter(x=>x.r!=null).sort((a,b)=>a.r-b.r)[0];
  if(rated && rated.r < 4.6 && (!tired || rated.p.id!==tired.p.id)) list.push({kind:'sub', id:rated.p.id, icon:'thumbs-down', act:'Ver reservas', text:`<b>${nick(rated.p)}</b> não está bem (nota ${rated.r.toFixed(1).replace('.',',')}). Vale pensar numa troca.`});
  const yel = on.find(x=>M.cardsOf && M.cardsOf[x.p.id]==='y' && ['ZAG','VOL','LD','LE'].includes(x.role));
  if(yel) list.push({kind:'sub', id:yel.p.id, icon:'square', act:'Ver reservas', text:`<b>${nick(yel.p)}</b> está pendurado com amarelo. Mais uma falta e ficamos com um a menos.`});
  return list.slice(0, clamp(aux.lvl, 1, 3));
}

/* faixa de energia: verde (descansado), amarelo (cansando), vermelho (esgotado) */
function enCls(e){ return e>60 ? 'en-ok' : e>40 ? 'en-mid' : 'en-low'; }

/* posições dos botões no campinho com margem: o goleiro e os pontas não ficam cortados na borda */
const tokY = y => Math.round((4 + y*0.86)*10)/10;
const tokX = x => Math.round((6 + x*0.88)*10)/10;

/* telão: linha de baixo com os placares dos outros jogos (passa um por vez) */
/* linha alinhada ao placar principal: mandante à esquerda, placar no centro, visitante à direita */
function altRow(H, A, cur, pre, post, gs){
  return `<span class="tl-l">${pre||''}<b class="${gs===0?'sc':''}">${esc(H.short)}</b><i style="background:${H.c1}"></i></span><em>${cur[0]} x ${cur[1]}</em><span class="tl-r"><i style="background:${A.c1}"></i><b class="${gs===1?'sc':''}">${esc(A.short)}</b>${post||''}</span>`; }
function altTicker(M){
  clearInterval(M._altIv); let k = 0;
  const show = () => {
    const tl = $('#tlAlt'); if(!tl || MATCH!==M){ clearInterval(M._altIv); return; }
    if(M.altHold && Date.now() < M.altHold) return;
    const L = (M.others||[]).filter(o=>o.pair && teamOf(draft, o.pair[0]) && teamOf(draft, o.pair[1]));
    if(!L.length){ tl.className = 'tl-alt none'; tl.innerHTML = ''; return; }
    const o = L[k++ % L.length], H = teamOf(draft, o.pair[0]), A = teamOf(draft, o.pair[1]);
    tl.className = 'tl-alt'; void tl.offsetWidth; tl.classList.add('in');
    tl.innerHTML = altRow(H, A, o.cur || [0,0], '', `<span class="tl-on">${(k-1) % L.length + 1}/${L.length}</span>`);
  };
  show(); M._altIv = setInterval(show, 3200);
}
