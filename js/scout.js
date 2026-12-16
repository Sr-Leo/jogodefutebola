/* =========================================================
   Olheiro: ficha de quem pode ser contratado (mercado e elencos dos clubes)
   ========================================================= */
function srng(seed){ let a = seed>>>0; return ()=>{ a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a>>>15, 1 | a); t = t + Math.imul(t ^ t>>>7, 61 | t) ^ t; return ((t ^ t>>>14)>>>0) / 4294967296; }; }
const GOAL_R = {GOL:0, ZAG:.05, LD:.04, LE:.04, VOL:.05, MC:.09, MD:.13, ME:.13, MEI:.2, PD:.27, PE:.27, SA:.36, ATA:.46};
const AST_R  = {GOL:0, ZAG:.03, LD:.1, LE:.1, VOL:.06, MC:.13, MD:.17, ME:.17, MEI:.25, PD:.21, PE:.21, SA:.17, ATA:.14};
function leagueOfTeam(d, tid){ return Object.values(d.w.leagues||{}).find(L=>L.teams.some(t=>t.id===tid)); }

/* números da temporada: reais para os destaques conhecidos do clube; estimados (sempre os mesmos) para os demais */
function scoutStats(d, p){
  const w = d.w, L = (p.fromId && leagueOfTeam(d, p.fromId)) || w.league;
  let R = Math.min((L.results||[]).length, L.fixtures.length), cur = true;
  if(R < 4){ R = L.fixtures.length; cur = false; }   // começo do ano: mostra a temporada passada
  const label = `Temporada ${cur ? w.season : w.season-1}`;
  if(cur && p.fromId){ const s = ((w.ns||{})['L:'+L.key]||{})[p.fromId+'|'+p.name];
    if(s && s.j) return {label, liga:L.name, j:s.j, g:s.g, a:s.a, nota:s.rs/s.j, cs:s.cs, tk:s.tk, sv:s.sv}; }
  const r = srng(hashStr(p.id+'|'+label)), at = ensureAttrs(p).at, gk = p.pos==='GOL';
  const j = Math.round(R*clamp(.3 + r()*.45 + (p.ovr-60)/60, .1, 1));
  const g = gk ? 0 : Math.round(j*GOAL_R[p.pos]*Math.pow(Math.max(at.fin, at.chu*.9, at.cab*.85)/70, 1.6)*(.6+r()*.8));
  const a = gk ? 0 : Math.round(j*AST_R[p.pos]*Math.pow((at.pas+at.vis+at.cru)/210, 1.4)*(.6+r()*.8));
  const nota = clamp(6.1 + (p.ovr-62)/24 + (g + a*.6)/Math.max(1,j)*1.1 + (r()-.5)*.6, 5.3, 8.7);
  const cs = gk || ['ZAG','LD','LE'].includes(p.pos) ? Math.round(j*(.18 + r()*.2)*(gk ? at.ref/75 : 1)) : 0;
  const tk = gk ? 0 : Math.round(j*(at.des+at.mar)/140*(['ZAG','VOL','LD','LE'].includes(p.pos) ? 1.8 : .8)*(.7+r()*.6));
  const sv = gk ? Math.round(j*(2 + r()*1.6)*(at.ref+at.ela)/150) : 0;
  return {label, liga: L.name, j, g, a, nota, cs, tk, sv};
}

/* elenco completo de outro clube (gerado quando você abre, renovado a cada temporada) */
function clubSquad(d, t){
  const w = d.w; w.tsq = w.tsq || {};
  let c = w.tsq[t.id];
  if(!c || c.s !== w.season){
    const ps = makeSquad(teamStr(d, t), t.cc||'br', d.level), used = new Set();
    rosterOf(d, t).forEach(r=>{ const q = ps.find(x=>x.pos===r.pos && !used.has(x)); if(q){ used.add(q); q.name = r.n; q.age = r.age; } });
    ps.forEach(q=>{ q.from = t.name; q.fromId = t.id; q.cy = Math.random()<.2 ? 1 : randi(2,4);
      q.ask = Math.round(pValue(q)*rnd(1.2,1.5)*(q.cy===1?.8:1)*100)/100; });   // clube que não quer vender pede mais
    c = w.tsq[t.id] = {s:w.season, at:Date.now(), ps};
    const ks = Object.keys(w.tsq); if(ks.length > 10) delete w.tsq[ks.sort((a,b)=>w.tsq[a].at-w.tsq[b].at)[0]];
  }
  c.at = Date.now();
  return c.ps;
}
/* contratado: sai do mercado, do elenco do clube e da lista de destaques dele */
function dropFromSources(d, p){
  const w = d.w; w.market = (w.market||[]).filter(x=>x.id!==p.id);
  const tid = p.fromId; if(!tid) return;
  if(w.tsq && w.tsq[tid]) w.tsq[tid].ps = w.tsq[tid].ps.filter(x=>x.id!==p.id);
  const t = teamOf(d, tid), nn = () => genName((t && t.cc)||'br').name;
  const R = (w.roster||{})[tid]; if(R) R.forEach(r=>{ if(r.n===p.name) r.n = nn(); });
  const S = (w.stars||{})[tid]; if(S){ const i = S.indexOf(p.name); if(i>=0){ S[i] = nn(); if(R){ const map = {0:'ATA',1:'MEI',2:'PE',3:'MC'}; const r = R.find(x=>x.pos===map[i]); if(r) r.n = S[i]; } } }
}

function scoutSheet(d, p){
  ensureAttrs(p);
  const s = scoutStats(d, p), gk = p.pos==='GOL', w = d.w, t = p.fromId ? teamOf(d, p.fromId) : null;
  const olh = staffLvl(d,'olh'), spread = olh >= 3 ? 0 : 3 - olh;   // olheiro bom revela o potencial exato
  const potTxt = p.age<=23 ? (spread ? `${clamp(p.pot-spread,p.ovr,99)}–${clamp(p.pot+spread,p.ovr,99)}` : `${p.pot}`) : p.ovr;
  const nota = s.j ? s.nota.toFixed(1).replace('.',',') : '-';
  sheet(`
    <div style="display:flex;gap:14px;align-items:center;margin-bottom:12px">${posBadge(p.pos)}<div style="flex:1;min-width:0"><h3 style="margin:0">${esc(p.name)}</h3><div class="muted">${nation(p.nat)[2]} ${nation(p.nat)[1]} • ${p.age} anos</div><div class="muted">${t?crest(t,18)+' ':''}${esc(p.from)}</div></div><div class="ovr big">${p.ovr}</div></div>
    <div class="kpis card"><div><small>Potencial</small><b>${potTxt}</b></div><div><small>Valor</small><b>${moneyM(pValue(p))}</b></div><div><small>Salário</small><b>${moneyM(pWage(p))}</b></div></div>
    <p class="muted" style="margin:10px 0 0">${icon('file-signature')} ${p.cy===1 ? 'Contrato termina no fim da temporada' : `Contrato até ${w.season+p.cy-1}`} • salário estimado ${moneyM(pWage(p))}/mês</p>
    <div class="sec-title">ESTATÍSTICAS • ${s.label.toUpperCase()}</div>
    <p class="muted" style="margin:-6px 0 6px;font-size:12px">${esc(s.liga)}</p>
    <div class="kpis card"><div><small>Jogos</small><b>${s.j}</b></div>${gk ? `<div><small>Sem sofrer gol</small><b>${s.cs}</b></div><div><small>Defesas</small><b>${s.sv}</b></div>` : `<div><small>Gols</small><b>${s.g}</b></div><div><small>Assist.</small><b>${s.a}</b></div>`}</div>
    <div class="kpis card" style="margin-top:8px"><div><small>Nota média</small><b>${nota}</b></div>${gk ? `<div><small>Defesas/jogo</small><b>${s.j?(s.sv/s.j).toFixed(1).replace('.',','):'-'}</b></div>` : `<div><small>Desarmes</small><b>${s.tk}</b></div><div><small>Part. em gols</small><b>${s.g+s.a}</b></div>`}</div>
    <div class="sec-title">POSIÇÕES</div>
    <div class="posrow">${posBadge(p.pos)}<small>principal</small>${(p.pos2||[]).map(r=>posBadge(r)).join('')}</div>
    <div class="sec-title">ATRIBUTOS</div>${attrsHTML(p)}
    ${preOk(d, p) ? `<div class="endcbox">${icon('file-signature')}<div><b>Fim de contrato</b><small>Faltam menos de 6 meses de contrato com o ${esc(p.from||'clube')}. Dá para acertar um pré-contrato direto com ele.</small></div></div>
      <button class="btn-next" style="width:100%;margin-top:12px" data-pre>${icon('file-signature')} Fazer pré-contrato <small style="display:block;font-weight:500;opacity:.8">chega sem custo em ${w.season+1}</small></button>
      <button class="btn-ghost" style="width:100%;margin-top:8px" data-offer ${w.window ? '' : 'disabled'}>${icon('coins')} Comprar agora do ${esc(p.from||'clube')}${w.window ? '' : ' • janela fechada'}</button>`
    : `<button class="btn-next" style="width:100%;margin-top:14px" data-offer>${icon('pen-line')} Fazer proposta</button>`}
    <button class="btn-ghost" style="width:100%;margin-top:10px" data-watch>${icon('star')} ${isWatched(d, p) ? 'Remover dos observados' : 'Observar jogador'}</button>
    <button class="btn-ghost" style="width:100%;margin-top:10px" data-close>Fechar</button>`,
  (bg, close)=>{
    bg.querySelector('[data-close]').onclick = close;
    bg.querySelector('[data-offer]').onclick = ()=>{ close(); setTimeout(()=>buySheet(d, p), 280); };
    const pr = bg.querySelector('[data-pre]'); if(pr) pr.onclick = ()=>{ close(); setTimeout(()=>preSign(d, p), 280); };
    bg.querySelector('[data-watch]').onclick = ()=>{ toggleWatch(d, p); close(); try { refresh(); } catch(e){} };
  });
}
