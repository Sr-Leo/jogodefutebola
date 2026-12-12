/* =========================================================
   CALENDÁRIO, COMPETIÇÕES E TROFÉUS
   Cada temporada é uma lista de eventos com data (w.cal).
   "Seguir" processa o próximo evento (w.ci).
   ========================================================= */
const MONTHS = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const MONTHS_FULL = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const WDAYS = ['dom','seg','ter','qua','qui','sex','sáb'];
const COMP_ICON = {liga:'shield', copa:'award', cont:'globe', est:'map-pin', super:'star', cdb:'award', lib:'globe', sula:'globe', ucl:'globe', uel:'globe', quad:'shield', natcup:'award'};
const COMP_CLASS = {liga:'c-liga', copa:'c-copa', cont:'c-cont', est:'c-est', super:'c-super'};

const dayIdx = (m, dd) => Math.round((Date.UTC(2027, m, dd) - Date.UTC(2027, 0, 1)) / 864e5);
const dateOf = (season, day) => new Date(season, 0, 1 + day);
function fmtDate(d, day){ const t = dateOf(d.w.season, day); return {wd:WDAYS[t.getDay()], dd:String(t.getDate()).padStart(2,'0'), mm:MONTHS[t.getMonth()], m:t.getMonth()}; }
const monthKey = d => d.w.season + '-' + dateOf(d.w.season, d.w.date||0).getMonth();

/* ---------- competições ---------- */
const cupOf = (d, id) => (d.w.cups||[]).find(c=>c.id===id);
function compName(d, comp){ return comp==='liga' ? d.w.league.name : comp==='est' ? (d.w.est||{}).name : (cupOf(d,comp)||{name:comp}).name; }
function compIcon(c){ return !c ? 'trophy' : c.kind==='cont' ? 'globe' : c.kind==='super' ? 'star' : c.kind==='quad' ? 'shield' : 'award'; }
function compCls(c){ return !c ? '' : c.kind==='cont' ? (['sula','uel'].includes(c.id) ? 'c-sula' : 'c-cont') : c.kind==='super' ? 'c-super' : c.kind==='quad' ? 'c-quad' : 'c-copa'; }
const evCls = (d, e) => e.comp==='liga' ? 'c-liga' : e.comp==='est' ? 'c-est' : e.comp ? compCls(cupOf(d,e.comp)) : 'c-'+e.type;
function cupResult(sa, sb){
  const [a,b] = quickSim(sa, sb); let pen = null;
  if(a===b) pen = penalties(sa, sb);
  return {g:[a,b], pen};
}
function penalties(sa, sb){
  const pa = clamp(.5 + (sa-sb)/80, .25, .75); let A = 0, B = 0;
  for(let i=0;i<5;i++){ if(Math.random()<.75+(pa-.5)*.3) A++; if(Math.random()<.75-(pa-.5)*.3) B++; }
  while(A===B){ if(Math.random()<.75) A++; if(Math.random()<.75) B++; }
  return [A,B];
}
const cupWinner = (r, p) => r.g[0]!==r.g[1] ? (r.g[0]>r.g[1]?p[0]:p[1]) : (r.pen[0]>r.pen[1]?p[0]:p[1]);
const cupStage = (d, c) => compStageText(d, c);

/* eventos que aparecem na agenda (os jogos de copas sem você ficam de fora) */
function calShown(d, e){
  if(e.type!=='match' && e.type!=='draw') return true;
  if(e.comp==='liga' || e.comp==='est') return true;
  const c = cupOf(d, e.comp); if(!c || !inComp(d,c)) return false;
  if(e.type==='draw') return isStop(d, e);
  return eventMine(d, e) || (!c.stages[e.st].drawn && aliveIn(d, c));
}
function nextStop(d){ const w = d.w; for(let i=w.ci; i<(w.cal||[]).length; i++){ const e = w.cal[i]; if(e.type==='end' || isStop(d, e)) return e; } return null; }
/* ---------- calendário ---------- */
function myLeagueDays(d){ return leagueDays(d, d.w.league); }
function buildCalendar(d){
  const w = d.w, ev = [], y = w.season, nR = w.league.fixtures.length, LD = myLeagueDays(d);
  ev.push({type:'window', open:true,  day:dIdx(y,0,10)}, {type:'window', open:false, day:dIdx(y,2,3)});
  ev.push({type:'window', open:true,  day:dIdx(y,6,1)},  {type:'window', open:false, day:dIdx(y,7,2)});
  for(let r=0;r<nR;r++) ev.push({type:'match', comp:'liga', r, day:LD[r], done: r < w.round});
  ev.push(...compEvents(d));
  if(w.est){ for(let r=0;r<w.est.fixtures.length;r++) ev.push({type:'match', comp:'est', r, day: dIdx(y,0,12) + r*4}); ev.push({type:'match', comp:'est', k:'f', day: dIdx(y,1,11)}); }
  if(w.nt) NT_DAYS().forEach((day,k)=>ev.push({type:'nt', k, day}));
  ev.push({type:'awards', day:dIdx(y,11,15)}, {type:'gala', day:dIdx(y,11,18)}, {type:'end', day:dIdx(y,11,22)});
  const ord = e => e.type==='draw' ? 0 : e.type==='match' ? (e.comp==='liga' ? 2 : 1) : 3;
  ev.sort((a,b)=>a.day-b.day || ord(a)-ord(b));
  ev.forEach((e,i)=>e.id=i);
  w.cal = ev; w.ci = ev.findIndex(e=>!e.done);
}
function setupSeason(d){
  const w = d.w;
  w.date = 0; w.awardsDone = {}; w.cs = {}; w.ns = {};
  buildSeasonComps(d);
  w.est = d.mode==='treinador' && cfgOf(d).est && d.level==='principal' && (club(d.clubId)||{}).cc==='br' ? makeEstadual(d) : null;
  resetTeamIndex();
  buildCalendar(d);
  if(d.mode==='treinador') makeObjectives(d);
}
const curEvent = d => d.w.cal ? d.w.cal[d.w.ci] : null;
function eventMine(d, e){
  if(!e || e.type!=='match') return false;
  if(e.comp==='liga') return true;
  if(e.comp==='est') return e.k==='f' ? estFinalPair(d).includes(d.clubId) : true;
  const c = cupOf(d, e.comp); if(!c) return false;
  if(c.stages[e.st].fromLeague && !c.stages[e.st].drawn) return false;   // quadrangular: só depois da 1ª fase
  if(!c.stages[e.st].drawn && c.stages[e.st].drawDay==null) drawStage(d, c, e.st);
  return !!myGame(d, c, e.st, e.md);
}
function curFixture(d){
  const e = curEvent(d);
  if(e && e.comp==='est') return estFixture(d, e);
  if(!e || e.comp==='liga'){ const r = e ? e.r : d.w.round, fx = myFixture(d, r);
    return {...fx, comp:'liga', compName:d.w.league.name, label:`Rodada ${r+1}`}; }
  const c = cupOf(d,e.comp), st = c.stages[e.st], g = myGame(d, c, e.st, e.md), home = g.h===d.clubId;
  let penRule = null;
  if(st.type==='ko' && e.md===st.legs-1){
    if(st.legs===1) penRule = {my:0, opp:0};
    else { const r0 = resOf(st, KEY(g.i,0)); const p = st.pairs[g.i]; const mineFirst = p[0]===d.clubId;
      penRule = r0 ? {my: mineFirst ? r0[0] : r0[1], opp: mineFirst ? r0[1] : r0[0]} : {my:0, opp:0}; }
  }
  return {home, opp:teamOf(d, home?g.a:g.h), comp:c.id, compName:c.name, label:stageLabel(st, e.md, g), cup:true, st:e.st, md:e.md, gk:g.k, gi:g.i, penRule};
}
function closeEvent(d){ const e = curEvent(d); if(e){ e.done = true; d.w.ci++; } }

/* ---------- avançar ---------- */
function advance(d){
  const w = d.w;
  // processa sozinho o que não envolve o seu time (outros jogos, sorteios sem você)
  let e = curEvent(d);
  while(e && e.type!=='end' && !isStop(d, e)){
    stepDate(d, e.day); runSilent(d, e); w.ci++; e = curEvent(d);
  }
  if(!e) return {go:'seasonEnd'};
  stepDate(d, e.day);
  if(e.type==='end') return {go:'seasonEnd'};
  let ann = null;
  if(e.comp && w.cal.findIndex(x=>x.comp===e.comp && (e.comp==='liga'||e.comp==='est'||isStop(d,x))) === w.ci){
    const nm = compName(d, e.comp), c = cupOf(d, e.comp), L = w.league;
    if(nm) ann = {icon: e.comp==='liga' ? 'shield' : e.comp==='est' ? 'map-pin' : compIcon(c), kicker:`Começa • temporada ${w.season}`, title: nm,
      sub: e.comp==='liga' ? `${L.teams.length} clubes em pontos corridos${defOf(L).legs===2?', ida e volta':', turno único'}.` : e.comp==='est' ? '7 rodadas e a final entre os 2 primeiros.' : compSubtitle(c)};
  }
  const r = advanceEvent(d, e);
  if(ann) r.ann = ann;
  return r;
}
function stepDate(d, day){
  const w = d.w, m0 = dateOf(w.season, w.date||0).getMonth(), m1 = dateOf(w.season, day).getMonth();
  for(let m=m0+1; m<=m1; m++) monthTick(d);
  const days = Math.max(0, day - (w.date||0));
  if(days && d.mode==='treinador' && w.squad){ const nutri = staffLvl(d,'nutri'); w.squad.forEach(p=>{ p.energy = clamp((p.energy??100) + days*(8 + nutri*1.2)*ageRecF(p.age), 0, 100); }); }   // descanso: ~3 dias recuperam um jogo; sequência de jogos ainda desgasta
  if(days) stepTraining(d, days);
  if(days && d.mode==='treinador'){ const w0 = Math.floor((w.date||0)/7), w1 = Math.floor(day/7); for(let k=0; k<Math.min(4, w1-w0); k++) staffWeek(d); }
  w.date = Math.max(w.date||0, day); syncLeagues(d);
}
function compSubtitle(c){
  if(!c) return '';
  const t = c.stages.map(s=>s.type==='groups' ? 'grupos' : s.type==='swiss' ? 'fase de liga' : s.legs===2 ? s.name.toLowerCase()+' (ida e volta)' : s.name.toLowerCase());
  return c.kind==='super' ? 'Jogo único que vale taça.' : t.slice(0,3).join(', ') + (t.length>3 ? '… final em jogo único.' : '.');
}
function advanceEvent(d, e){
  const w = d.w;
  if(e.type==='nt'){ const html = ntWindow(d, e.k); closeEvent(d); save(); return html ? {sheet: html} : {}; }
  if(e.type==='match'){
    if(eventMine(d,e)) { save(); return {go:'match'}; }
    if(e.comp==='est'){ const html = simEstFinal(d); closeEvent(d); save(); return {sheet: html}; }
    runSilent(d, e); w.ci++; save(); return {};
  }
  if(e.type==='draw'){
    const c = cupOf(d,e.comp); prepStageFromLeague(d, c, e.st); drawStage(d, c, e.st); closeEvent(d);
    const g = myGame(d, c, e.st, 0), st = c.stages[e.st];
    if(g){ const o = teamOf(d, g.h===d.clubId ? g.a : g.h); news(d,'dices', st.type==='ko' ? `Sorteio da ${c.name}: ${myTeam(d).name} enfrenta o ${o.name} (${st.name.toLowerCase()}).` : `Sorteio da ${c.name}: ${myTeam(d).name} conhece seus adversários na ${st.name.toLowerCase()}.`); }
    save(); return {drawShow: {c: c.id, s: e.st}};
  }
  if(e.type==='window'){
    w.window = e.open; closeEvent(d);
    news(d,'arrow-left-right', e.open ? 'A janela de transferências está aberta.' : 'A janela de transferências fechou.');
    save(); return {ann: e.open
      ? {icon:'arrow-left-right', kicker:'Transferências', title:'Janela aberta', sub:`Contratações e vendas liberadas até ${dateOf(w.season, (w.cal.find(x=>x.type==='window' && !x.open && x.day>e.day)||{day:e.day}).day).toLocaleDateString('pt-BR',{day:'numeric',month:'long'})}.`}
      : {icon:'lock', kicker:'Transferências', title:'Janela fechada', sub:'Novas contratações só na próxima janela. Pré-contratos continuam liberados.', tone:'muted'}};
  }
  if(e.type==='awards' || e.type==='gala'){ finishWorldSeason(d); const res = ceremony(d, e.type); closeEvent(d); save();
    return {awards: res, ann: {icon: e.type==='gala'?'crown':'award', kicker:'Dia de premiação', title: e.type==='gala'?'Gala anual':'Prêmios da temporada', sub: e.type==='gala'?'Os melhores do mundo do futebol são anunciados hoje.':'Hora de conhecer os destaques do campeonato.', confetti:true}}; }
  closeEvent(d); save(); return {};
}
let ADVANCING = false;
function doAdvance(d){
  if(ADVANCING) return;
  // dia de jogo com vaga aberta na escalação: avisa e leva até a Escalação
  const nx = nextStop(d);
  if(d.mode==='treinador' && nx && nx.type==='match' && eventMine(d, nx) && lineupHoles(d).length){
    const H = lineupHoles(d);
    announce({icon:'user-x', tone:'danger', kicker:'Antes do jogo', title:'Escalação incompleta', sub: H.map(h=>h.name ? `<b>${esc(h.name)}</b> (${h.role}) está ${esc(h.why)}.` : `Vaga de <b>${h.role}</b> aberta.`).join('<br>') + '<br>Escolha quem entra.', ms:3600})
      .then(()=>go('lineup'));
    return;
  }
  const from = d.w.date||0;
  const a = advance(d);
  if(d.mode==='treinador' && d.w && d.w.window) transferOffers(d);
  ADVANCING = true; d._cm = null;
  const sg = $('#seguir'); if(sg) sg.classList.add('busy');
  flipDate(d, from, d.w.date||0).then(()=> a.ann ? announce(a.ann) : null).then(()=>{
    ADVANCING = false;
    if(a.go){ if(a.go==='match' && d._sim){ d._sim = false; d._autoSim = true; } go(a.go); return; }
    refresh();
    if(a.awards) awardShow(d, a.awards);
    if(a.drawShow) drawShow(d, cupOf(d, a.drawShow.c), a.drawShow.s);
    if(a.sheet) sheet(a.sheet, (bg,close)=>{ const b = bg.querySelector('[data-close]'); if(b) b.onclick = close; });
    if(a.toast) toast(a.toast);
  });
}

/* ---------- troféus ---------- */
function winTrophy(d, comp, name){
  const w = d.w, t = myTeam(d);
  w.trophies = w.trophies || []; w.clubTro = w.clubTro || {};
  const item = {comp, name, season:w.season, club:d.clubId};
  w.trophies.push(item); (w.clubTro[d.clubId] = w.clubTro[d.clubId] || []).push(item);
  news(d,'trophy',`CAMPEÃO! ${t.name} conquista a ${name} ${w.season}!`);
  if(d.mode==='treinador' && w.squad) pTitles(d, name);
  if(d.mode==='treinador'){
    const prize = ({liga:0, copa:t.rep*0.8, cont:t.rep*2, est:t.rep*.3, super:t.rep*.4}[comp] || 0) * (d.level==='base'?.15:1);
    w.money += prize; if(prize > 0 && typeof addTransfer==='function'){ addTransfer(d, prize); news(d,'coins',`Premiação da ${name}: +${moneyM(prize)} no caixa e na verba de transferências.`); } payTitleBonus(d);
    w.meters.torcida = clamp(w.meters.torcida+15,0,100); w.meters.diretoria = clamp(w.meters.diretoria+10,0,100);
  } else w.me.fame = clamp(w.me.fame + (comp==='cont'?12:comp==='liga'?8:5), 0, 100);
}
/* títulos históricos de cada clube (fixos por clube) */
function hashStr(s){ let h = 2166136261; for(const ch of s){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h>>>0; }
function clubHistory(d, id){
  const t = teamOf(d, id) || club(id); const h = hashStr(id + (t?t.name:'')), rep = t ? t.rep : 2;
  return { liga: h % (rep*rep*2+1), copa: (h>>>5) % (rep*3+1), cont: rep>=4 ? (h>>>9) % (rep*2) : 0 };
}

function addCoachAward(d, name){
  const w = d.w; w.coach.awards = w.coach.awards || [];
  w.coach.awards.push({name, season:w.season, club:d.clubId});
  (w.trophies = w.trophies||[]).push({comp:'award', name, season:w.season, club:d.clubId});
  news(d,'medal',`${d.profile.name} é eleito ${name} ${w.season}!`);
}
function grantAward(d, id){
  const w = d.w; if(w.awards.some(a=>a.id===id && a.season===w.season)) return;
  const a = AWARDS.find(x=>x.id===id); w.awards.push({id, season:w.season});
  w.me.fame = clamp(w.me.fame+10,0,100); news(d, a.icon, `${d.profile.name} vence o prêmio ${a.name} ${w.season}!`);
}

/* ---------- textos dos eventos ---------- */
function evInfo(d, e){
  const w = d.w;
  if(e.type==='match'){
    if(e.comp==='est'){ const E = w.est;
      if(e.k==='f'){ const p = E.final.pair; if(!p) return {icon:'map-pin', comp:E.name, title:'Final', text:'Os 2 melhores', mine:false};
        return {icon:'map-pin', comp:E.name, title:'Final', H:teamOf(d,p[0]), A:teamOf(d,p[1]), res:E.final.res, mine:p.includes(d.clubId)}; }
      const fx = estFixture(d, e), H = fx.home?myTeam(d):fx.opp, A = fx.home?fx.opp:myTeam(d);
      return {icon:'map-pin', comp:E.name, title:`Rodada ${e.r+1}`, H, A, res: E.results[e.r] && E.results[e.r][fx.i], mine:true}; }
    if(e.comp==='liga'){ const fx = myFixture(d, e.r), H = fx.home?myTeam(d):fx.opp, A = fx.home?fx.opp:myTeam(d);
      const res = w.league.results[e.r] && w.league.results[e.r][fx.i];
      return {icon:'shield', comp:w.league.name, title:`Rodada ${e.r+1}`, H, A, res, mine:true}; }
    const c = cupOf(d,e.comp); if(!c) return {icon:'trophy', comp:'Copa', title:'Jogo', text:''};
    const st = c.stages[e.st], g = st.drawn ? myGame(d, c, e.st, e.md) : null;
    if(g){ const r = resOf(st, g.k); return {icon:compIcon(c), comp:c.name, title:stageLabel(st, e.md, g), H:teamOf(d,g.h), A:teamOf(d,g.a), res: r ? {g:r, pen: st.type==='ko' && e.md===st.legs-1 ? st.pen[g.i] && (e.md===0 ? st.pen[g.i] : [st.pen[g.i][1], st.pen[g.i][0]]) : null} : null, mine:true}; }
    const inIt = aliveIn(d, c) && !st.drawn;
    return {icon:compIcon(c), comp:c.name, title:stageLabel(st, e.md), text: inIt ? 'Adversário a definir' : 'Outros jogos', mine:false};
  }
  if(e.type==='draw'){ const c = cupOf(d,e.comp); return {icon:'dices', comp:c.name, title:'Sorteio', text:c.stages[e.st].name}; }
  if(e.type==='nt'){ const N = w.nt; return {icon:'globe', comp: N ? `Seleção ${nation(N.code)[1]}` : 'Seleção', title: e.k===1 ? 'Copa das Nações' : 'Data Fifa', text: e.k===1 ? 'Torneio de seleções' : 'Amistosos'}; }
  if(e.type==='window') return {icon:'arrow-left-right', comp:'Mercado', title: e.open ? 'Janela abre' : 'Janela fecha', text:'Transferências'};
  if(e.type==='awards') return {icon:'medal', comp:w.league.name, title:'Premiação', text:'Melhores do campeonato'};
  if(e.type==='gala') return {icon:'star', comp:'Gala anual', title:'Premiação', text: 'Melhores do mundo'};
  return {icon:'flag', comp:`Temporada ${w.season}`, title:'Fim da temporada', text:'Balanço do ano'};
}
function resTxt(r){ if(!r) return ''; const g = r.g || r; return `${g[0]} x ${g[1]}${r.pen?` <small>(${r.pen[0]}-${r.pen[1]} pên.)</small>`:''}`; }

/* carrossel do topo do hub */
/* ---------- calendário de mesa do hub ----------
   Página do dia atual (com argolas) + próximo compromisso + Seguir.
   Ao seguir, as folhas viram uma a uma até a nova data. */
const WDAYS_FULL = ['domingo','segunda','terça','quarta','quinta','sexta','sábado'];
function deskPage(d, day){
  const t = dateOf(d.w.season, day);
  return `<small class="dm">${MONTHS[t.getMonth()]} ${t.getFullYear()}</small><b class="dd">${t.getDate()}</b><small class="dw">${WDAYS_FULL[t.getDay()]}</small>`;
}
function calCarousel(d){
  const w = d.w, e = nextStop(d);
  const done = !e || e.type==='end', isMatch = e && e.type==='match' && eventMine(d, e);
  let next = '<div class="nx-empty">Temporada encerrada</div>';
  if(e){ const f = fmtDate(d, e.day), I = evInfo(d, e), days = e.day - (w.date||0);
    const body = I.H ? `<div class="evm">${crest(I.H,24)}<b>${esc(I.H.short)}</b><span>${I.res?resTxt(I.res):'x'}</span><b>${esc(I.A.short)}</b>${crest(I.A,24)}</div>`
                     : `<div class="evt">${esc(I.text||'')}</div>`;
    next = `<div class="nx-when">${days<=0?'Hoje':days===1?'Amanhã':`Em ${days} dias`} • ${f.wd} ${f.dd} ${f.mm}</div>
      <div class="evc1">${icon(I.icon)} ${esc(I.comp)}</div><div class="evc2">${esc(I.title)}</div>${body}`; }
  return `<div class="calbar ${isMatch?'mday':''}">
    <button class="deskcal" id="deskcal" aria-label="Abrir calendário"><span class="rings"><i></i><i></i><i></i></span><div class="dpage" id="dpage">${deskPage(d, w.date||0)}</div></button>
    <button class="nextev ${e ? evCls(d,e) : ''}" id="nextev">${next}</button>
    ${isMatch ? `<div class="seg2"><button class="seguir play" id="seguir"><span>Jogar partida</span>${icon('ball')}</button><button class="seguir sim" id="simular"><span>Simular partida</span>${icon('fast-forward')}</button></div>`
      : `<button class="seguir" id="seguir"><span>${done?'Encerrar temporada':'Seguir'}</span>${icon('chevron-right')}</button>`}</div>`;
}
function bindCarousel(d){
  $('#deskcal').onclick = $('#nextev').onclick = ()=>{ d._cm = null; d._cal = 'agenda'; go('calendar'); };
  $('#seguir').onclick = ()=> doAdvance(d);
  const sm = $('#simular'); if(sm) sm.onclick = ()=>{ d._sim = true; doAdvance(d); };
}
/* vira as folhas do calendário de mesa de uma data para outra */
function flipDate(d, from, to){
  return new Promise(res=>{
    const el = document.getElementById('dpage');
    if(!el || to<=from || !el.animate || (typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches)) return res();
    const n = Math.min(to-from, 8), days = [];
    for(let i=1;i<=n;i++) days.push(Math.round(from + (to-from)*i/n));
    let i = 0;
    const step = ()=>{
      if(i>=days.length) return res();
      const day = days[i++], last = i===days.length;
      const old = el.cloneNode(true); old.removeAttribute('id'); old.classList.add('flip');
      el.parentElement.appendChild(old);
      el.innerHTML = deskPage(d, day);
      const dur = last ? 420 : Math.max(90, 220 - i*20);
      const a = old.animate([{transform:'rotateX(0deg)', opacity:1},{transform:'rotateX(-100deg)', opacity:.15}], {duration:dur, easing:'cubic-bezier(.5,0,.9,.5)'});
      a.onfinish = ()=>{ old.remove(); step(); };
    };
    step();
  });
}

/* mês em grade (agenda) com marcas nos dias com eventos */
function calLegend(d){
  const items = [['c-liga', d.w.league.name.replace('Brasileirão ','')]];
  if(d.w.est) items.push(['c-est', 'Estadual']);
  myComps(d).forEach(c=>{ const k = compCls(c); if(!items.some(x=>x[1]===c.name)) items.push([k, c.name.replace(/^Copa (Libertadores|Sul-Americana|Intercontinental)$/,'$1').replace('Série C • Quadrangulares de acesso','Quadrangular')]); });
  items.push(['c-window','Janela'], ['c-awards','Prêmios']);
  return items.map(([k,n])=>`<span><i class="${k}"></i>${esc(n)}</span>`).join('');
}
function monthGrid(d, m){
  const w = d.w, first = new Date(dateOf(w.season, 0).getFullYear(), m, 1), dim = new Date(first.getFullYear(), m+1, 0).getDate();
  const today = dateOf(w.season, w.date||0), byDay = {};
  w.cal.forEach(e=>{ if(!calShown(d,e)) return; const t = dateOf(w.season, e.day); if(t.getMonth()===m) (byDay[t.getDate()] = byDay[t.getDate()] || []).push(e); });
  let cells = '';
  for(let i=0;i<first.getDay();i++) cells += '<span class="mg-x"></span>';
  for(let dd=1; dd<=dim; dd++){
    const ev = byDay[dd] || [], isT = today.getMonth()===m && today.getDate()===dd, past = new Date(first.getFullYear(), m, dd) < new Date(today.getFullYear(), today.getMonth(), today.getDate());
    // o dia é pintado com a cor da competição (jogo seu = cor cheia; dois eventos = dia dividido)
    const main = ev.find(e=>e.type==='match' && eventMine(d,e)) || ev[0], second = ev.find(e=>e!==main && evCls(d,e)!==evCls(d,main));
    const mine = main && main.type==='match' && eventMine(d,main);
    cells += `<button class="mg-d ${isT?'today':''} ${past?'past':''} ${ev.length?'has '+evCls(d,main):''} ${mine?'mine':''} ${second?'two':''}" ${second?`style="--cc2:var(--${evCls(d,second)})"`:''} ${ev.length?`data-ev="${ev[0].id}"`:''}><b>${dd}</b></button>`;
  }
  return `<div class="mgrid card"><div class="mg-h"><button class="mini" id="mgp" ${m<=0?'disabled':''}>${icon('chevron-left')}</button><b>${MONTHS_FULL[m]} ${first.getFullYear()}</b><button class="mini" id="mgn" ${m>=11?'disabled':''}>${icon('chevron-right')}</button></div>
    <div class="mg-w">${['D','S','T','Q','Q','S','S'].map(x=>`<span>${x}</span>`).join('')}</div><div class="mg-g">${cells}</div>
    <div class="mg-l">${calLegend(d)}</div></div>`;
}

/* sorteio e rodadas de copa */
function pairRow(d, h, a, r, me, extra=''){
  const H = teamOf(d,h), A = teamOf(d,a);
  return `<div class="pair ${me?'me':''}">${crest(H,22)}<span>${esc(H.name)}</span><i>${r?resTxt(r):'x'}</i><span>${esc(A.name)}</span>${crest(A,22)}${extra}</div>`;
}
function drawHTML(d, c, si){
  const st = c.stages[si]; let body = '';
  if(st.type==='ko') body = st.pairs.map(p=>pairRow(d, p[0], p[1], null, p.includes(d.clubId))).join('');
  else if(st.type==='groups') body = st.groups.map((g,gi)=>`<small class="rdn">Grupo ${String.fromCharCode(65+gi)}</small><div class="grp ${g.includes(d.clubId)?'me':''}">${g.map(id=>{ const t = teamOf(d,id); return `<span>${crest(t,18)} ${esc(t.name)}</span>`; }).join('')}</div>`).join('');
  else { const mine = []; st.md.forEach((m,k)=>m.forEach(x=>{ if(x.includes(d.clubId)) mine.push({k, x}); }));
    body = mine.length ? `<p class="muted" style="margin:0 0 8px">Seus 8 adversários na fase de liga:</p>` + mine.map(o=>`<small class="rdn">${o.k+1}ª rodada</small>` + pairRow(d, o.x[0], o.x[1], null, true)).join('') : '<p class="muted">Sorteio feito: 36 clubes, 8 jogos cada.</p>'; }
  return `<h3>${icon('dices')} SORTEIO • ${esc(c.name.toUpperCase())}</h3><p class="muted" style="margin:-6px 0 10px">${esc(st.name)}</p>${body}
    <button class="btn-next" style="width:100%;margin-top:12px" data-close>Fechar</button>`;
}
function cupRoundHTML(d, c, si, md){
  const st = c.stages[si];
  return `<h3>${icon(compIcon(c))} ${esc(c.name.toUpperCase())}</h3><p class="muted" style="margin:-6px 0 10px">${esc(stageLabel(st, md))}${c.champion?` • campeão: ${esc(teamOf(d,c.champion).name)}`:''}</p>
    ${gamesOf(st, md).map(g=>pairRow(d, g.h, g.a, resOf(st,g.k), g.h===d.clubId||g.a===d.clubId)).join('')}
    <button class="btn-next" style="width:100%;margin-top:12px" data-close>Fechar</button>`;
}

/* ---------- partida de copa ---------- */
function finishCupMatch(d, M, score, pen, extra){
  const c = cupOf(d, M.comp), st = c.stages[M.stI];
  st.res[M.gk] = score;
  if(pen && st.type==='ko'){ const p = st.pairs[M.gi], g = gamesOf(st, M.md).find(x=>x.k===M.gk); st.pen[M.gi] = g.h===p[0] ? pen : [pen[1], pen[0]]; }
  creditMatch(d, c.id, [M.home ? d.clubId : M.opp.id, M.home ? M.opp.id : d.clubId], score, extra.goals);
  const pre = {}; (extra.others||[]).forEach(o=>{ if(o.k) pre[o.k] = o; });
  simStageMD(d, c, M.stI, M.md, pre);
  const gf = M.home?score[0]:score[1], ga = M.home?score[1]:score[0];
  let outcome = gf>ga?'win':gf<ga?'loss':'draw';
  if(pen) outcome = (M.home ? pen[0]>pen[1] : pen[1]>pen[0]) ? 'win' : 'loss';
  postMatch(d, outcome, M.home, extra, gf, ga);
  closeEvent(d); save();
}

/* ---------- migração de saves antigos ---------- */
function migrateCalendar(d){
  const w = d.w; if(!w || w.cal) return;
  w.cups = []; w.awardsDone = {}; w.trophies = w.trophies || []; w.clubTro = w.clubTro || {};
}
function initCareerStats(d){
  const w = d.w;
  w.trophies = w.trophies || []; w.clubTro = w.clubTro || {};
  if(d.mode==='treinador' && !w.coach) w.coach = {j:0,v:0,e:0,dr:0,gf:0,gc:0,awards:[], since:w.season, reg: String(hashStr(d.profile.name+d.createdAt)%900000+100000)};
}

/* ---------- artilharia (todos os times) ---------- */
function teamStars(d, t){
  const w = d.w; w.stars = w.stars || {};
  if(!w.stars[t.id]) w.stars[t.id] = [0,1,2,3].map(()=>genName(t.cc||'br').name);
  return w.stars[t.id];
}
function credit(d, comp, teamId, name){
  const w = d.w; w.cs = w.cs || {}; const c = w.cs[comp] = w.cs[comp] || {};
  const k = teamId+'|'+name; (c[k] = c[k] || {n:name, t:teamId, g:0}).g++;
}
function creditRandom(d, comp, teamId, n){
  const t = teamOf(d, teamId); if(!t) return [];
  const st = teamStars(d, t), wts = [.30,.19,.14,.11], out = [];
  const others = d.w.leagues ? rosterOf(d, t).filter(p=>!st.includes(p.n) && p.pos!=='GOL').map(p=>p.n) : [];
  for(let i=0;i<n;i++){ let r = Math.random(), nm;
    if(r < .74 || !others.length){ let j = 0; while(j<3 && r > wts[j]){ r -= wts[j]; j++; } nm = st[j]; }
    else nm = pick(others);   // gols de zagueiro, volante e lateral também acontecem
    credit(d, comp, teamId, nm); out.push(nm); }
  return out;
}
function creditMatch(d, comp, pair, score, goals){
  let sA, sB;
  if(goals){ goals.forEach(g=>credit(d, comp, g.t, g.n)); sA = goals.filter(g=>g.t===pair[0]).map(g=>g.n); sB = goals.filter(g=>g.t===pair[1]).map(g=>g.n); }
  else { sA = creditRandom(d, comp, pair[0], score[0]); sB = creditRandom(d, comp, pair[1], score[1]); }
  // números da temporada dos destaques (só jogos de liga)
  const key = comp==='liga' ? 'L:'+d.w.lk : String(comp).startsWith('L:') ? comp : null;
  if(key && d.w.leagues){ rosterMatch(d, key, teamOf(d,pair[0]), score[0], score[1], sA); rosterMatch(d, key, teamOf(d,pair[1]), score[1], score[0], sB); }
}
