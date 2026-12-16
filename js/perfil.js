/* =========================================================
   FICHA DO ATLETA (elenco): foto, dados, atributos, carreira
   temporada a temporada, clubes, títulos e prêmios individuais.
   • Números do seu time contam de verdade (todas as competições).
   • O passado antes de chegar ao jogo é montado uma vez e fica salvo.
   ========================================================= */
const pSS = p => p.ss = p.ss || {j:0, g:0, a:0, rs:0, cs:0, sv:0, tk:0};
/* depois de cada jogo do seu time (modo treinador) */
function pStatTick(d, M){
  const ga = M.home ? M.sc[1] : M.sc[0];
  M.played.forEach(id=>{ const p = pById(d, id); if(!p) return; const st = (M.pst||{})[id] || {}, s = pSS(p);
    s.j++; s.g += M.goalsBy[id] || 0; s.a += st.as || 0; s.rs += M.ratings[id] || 6; s.sv += st.sv || 0; s.tk += st.tk || 0;
    if(ga===0 && ['GOL','ZAG','LD','LE'].includes(p.pos) && (st.min==null || st.min>=60)) s.cs++; });
}
/* geral aproximado numa temporada passada (jovem era pior; veterano já foi melhor) */
function pastOvr(p, yearsAgo){
  let o = p.ovr, a = p.age;
  for(let k=0; k<yearsAgo; k++){ a--; o -= a<=22 ? 3 : a<=26 ? 1.2 : a<=29 ? .2 : -1; }
  return clamp(o, 38, 95);
}
const repForOvr = o => clamp(Math.round((o - 52)/7), 1, 5);
/* números estimados de uma temporada (sempre os mesmos para o mesmo jogador) */
function estSeason(p, o, rng, rep){
  const gk = p.pos==='GOL', at = ensureAttrs(p).at, lvl = 50 + rep*7;
  const j = Math.round(clamp(.35 + (o - lvl)/25 + rng()*.35, .12, 1) * (34 + rng()*14));
  const g = gk ? 0 : Math.round(j*GOAL_R[p.pos]*Math.pow(Math.max(at.fin, at.chu*.9, at.cab*.85)/70, 1.5)*(.6+rng()*.8));
  const a = gk ? 0 : Math.round(j*AST_R[p.pos]*Math.pow((at.pas+at.vis+at.cru)/210, 1.3)*(.6+rng()*.8));
  const n = j ? clamp(6.2 + (o - lvl)/22 + (g + a*.6)/Math.max(1,j)*1.1 + (rng()-.5)*.6, 5.4, 8.6) : 0;
  return {j, g, a, n: Math.round(n*10)/10};
}
function clubPick(rng, rep, cc, not){
  let pool = CLUBS.filter(c=>c.id!==not && Math.abs(c.rep - rep) <= 1 && (rng() < .7 ? c.cc===cc : true));
  if(!pool.length) pool = CLUBS.filter(c=>c.id!==not && Math.abs(c.rep - rep) <= 1);
  if(!pool.length) pool = CLUBS.filter(c=>c.id!==not);
  return pool[Math.floor(rng()*pool.length)];
}
/* passado do jogador até a temporada anterior; "last" = clube onde ele estava por último */
function ensureBackstory(d, p, last){
  if(p.hist) return p;
  const w = d.w, rng = srng(hashStr(p.id + '|bk')), cc = (p.nat||'br').toLowerCase();
  const me = myTeam(d), lastC = (last && (clubByName(d, last) || {name:last})) || me;
  const n = clamp(p.age - 18, 0, 9);
  const rows = [], tit = [];
  let cur = lastC, left = 1 + Math.floor(rng()*4);
  for(let k=1; k<=n; k++){
    const s = w.season - k, o = pastOvr(p, k);
    if(left-- <= 0){ cur = clubPick(rng, repForOvr(o), cc, cur.id); left = Math.floor(rng()*4); }
    const rep = cur.rep || repForOvr(o), st = estSeason(p, o, rng, rep);
    rows.unshift({s, cid: cur.id || null, c: cur.name, ...st, est: 1});
    // campeão com o clube (chance maior em clube grande)
    if(cur.id && rng() < Math.max(0, rep - 2.5)*.1){ const L = leagueOfTeam(d, cur.id) || (cur.league ? {name: cur.league.split('•').pop().trim()} : null); if(L) tit.unshift({name: L.name, s, c: cur.name}); }
    if(cur.id && rng() < .05*rep) tit.unshift({name: (CUP_NAMES[cur.cc] || 'Copa nacional'), s, c: cur.name});
  }
  // revelado nas categorias de base
  const o0 = pastOvr(p, n + 1), base = n ? clubPick(rng, Math.max(1, repForOvr(o0 + 6)), cc, null) : cur;
  p.base = {cid: base.id || null, c: base.name};
  p.hist = rows; p.tit = tit.concat(p.tit || []);
  return p;
}
const CUP_NAMES = {br:'Copa do Brasil', ar:'Copa Argentina', pt:'Taça de Portugal', es:'Copa do Rei', gb:'Copa da Inglaterra', it:'Copa da Itália', de:'Copa da Alemanha', fr:'Copa da França'};
/* chegou ao seu clube: o passado termina no clube de onde ele veio */
function joinHist(d, p, from){ ensureBackstory(d, p, from); p.joinS = d.w.season; }
/* fim de temporada: a linha do ano vai para o histórico */
function pSeasonClose(d){
  const w = d.w, me = myTeam(d);
  w.squad.forEach(p=>{ ensureBackstory(d, p); if(p.hist.some(r=>r.s===w.season && !r.loan)) return;
    const s = pSS(p); p.hist.push({s: w.season, cid: d.clubId, c: me.name, j: s.j, g: s.g, a: s.a, n: s.j ? Math.round(s.rs/s.j*10)/10 : 0, cs: s.cs, sv: s.sv});
    p.ss = null; });
  (w.loanedOut||[]).forEach(x=>{ const p = x.p; if(!p) return; ensureBackstory(d, p); if(p.hist.some(r=>r.s===w.season)) return;
    const c = clubByName(d, x.to) || {name: x.to}, rng = srng(hashStr(p.id + '|' + w.season));
    p.hist.push({s: w.season, cid: c.id || null, c: c.name, ...estSeason(p, p.ovr, rng, c.rep || repForOvr(p.ovr)), loan: 1, est: 1}); p.ss = null; });
}
/* títulos do seu time vão para a ficha de quem estava no elenco */
function pTitles(d, name){
  const w = d.w, me = myTeam(d);
  w.squad.forEach(p=>{ ensureBackstory(d, p); p.tit = p.tit || []; if(!p.tit.some(t=>t.name===name && t.s===w.season)) p.tit.push({name, s: w.season, c: me.name, mine: 1}); });
}
/* clubes por onde passou (sequências seguidas no mesmo clube) */
function clubStints(d, p){
  const out = [];
  const rows = p.hist.concat(p.ss && p.ss.j ? [{s: d.w.season, cid: d.clubId, c: myTeam(d).name, j: p.ss.j, g: p.ss.g}] : []);
  if(!rows.some(r=>r.s===d.w.season) && d.w.squad.includes(p)) rows.push({s: d.w.season, cid: d.clubId, c: myTeam(d).name, j: 0, g: 0});
  rows.forEach(r=>{ const L = out[out.length-1];
    if(L && L.c===r.c && !r.loan === !L.loan){ L.s1 = r.s; L.j += r.j; L.g += r.g; }
    else out.push({c: r.c, cid: r.cid, s0: r.s, s1: r.s, j: r.j, g: r.g, loan: r.loan}); });
  return out;
}
const clubObjFor = (d, r) => (r.cid && (teamOf(d, r.cid) || CLUBS.find(c=>c.id===r.cid))) || clubByName(d, r.c);
const nota1 = v => v ? v.toFixed(1).replace('.', ',') : '-';

function playerSheet(d, p, tab){
  ensureAttrs(p); ensureBackstory(d, p);
  const w = d.w, me = myTeam(d), gk = p.pos==='GOL', s = pSS(p);
  tab = tab || d._pt || 'res'; d._pt = tab;
  const potTxt = p.age<=23 ? (staffLvl(d,'olh') >= 3 ? `${p.pot}` : `${clamp(p.pot-2,p.ovr,99)}–${clamp(p.pot+2,p.ovr,99)}`) : p.ovr;
  const info = playerInfo(p), tr = (w.train||[]).find(t=>t.pid===p.id);
  const tabs = [['res','Resumo'],['att','Atributos'],['car','Carreira'],['tit','Títulos']];
  const bodyOf = tab => { let body = '';
  if(tab==='res'){
    body = `
      <div class="fi-row f3">${ff(p.ctr && p.ctr.type==='prod' ? 'Produtividade' : 'Contrato', p.loanIn ? 'Empréstimo' : p.ctr ? `até ${ctrEnd(d, p.ctr)}` : '—')}${ff('Função', p.ctr ? roleName(p.ctr.role) : '—')}${ff('Salário', `${moneyM(wageOf(p))}/mês`)}</div>
      <div class="fi-row f3">${ff('Perna', info.foot)}${ff('Altura', info.height)}${ff('No clube desde', p.joinS || ensureBackstory(d,p).hist.filter(r=>r.c===me.name).reduce((m,r)=>Math.min(m,r.s), w.season))}</div>
      ${p.ctr && p.ctr.type==='prod' && !p.loanIn ? `<p class="fi-note">${icon('trending-up')} Base ${moneyM(p.ctr.wage)} + ${moneyM(p.ctr.bApp)} por jogo + ${moneyM(p.ctr.bGoal)} ${bonusOf(p, p.ctr).s}</p>` : ''}
      ${p.ctr && p.ctr.promTit ? `<p class="fi-note">${icon('handshake')} Promessa: ${PROM_TXT[p.ctr.prom || 'tit']} (${p.ctr.promTit})</p>` : ''}
      ${p.ctr && p.ctr.release ? `<p class="fi-note">${icon('door-open')} Cláusula de saída: ${moneyM(p.ctr.release)}</p>` : p.ctr && p.ctr.promTit ? `<p class="fi-note">${icon('trophy')} Prometemos brigar por títulos</p>` : ''}
      <div class="fi-sec">Temporada ${w.season} • todas as competições</div>
      <div class="pf-k">${[['Jogos', s.j], ...(gk ? [['Sem sofrer gol', s.cs], ['Defesas', s.sv]] : [['Gols', s.g], ['Assist.', s.a]]), ['Nota', nota1(s.j ? s.rs/s.j : 0)]].map(([l,v])=>`<div><small>${l}</small><b>${v}</b></div>`).join('')}</div>
      <div class="pf-bars">
        <div><small>${icon('battery-medium')} Energia</small><span class="pf-bar"><i style="width:${Math.round(p.energy??100)}%;background:${(p.energy??100)>=75?'#3f9a63':(p.energy??100)>=50?'#c99a1e':'#c8453a'}"></i></span><b>${Math.round(p.energy??100)}%</b></div>
        <div><small>${icon('smile')} Moral</small><span class="pf-bar"><i style="width:${Math.round(p.mor??70)}%;background:${(p.mor??70)>=60?'#3f9a63':(p.mor??70)>=40?'#c99a1e':'#c8453a'}"></i></span><b>${Math.round(p.mor??70)}</b></div>
      </div>
      ${tr ? `<p class="fi-note">${icon('dumbbell')} Treinando ${trainLabel(tr)} • ${Math.round((1-tr.left/tr.total)*100)}%</p>` : ''}
      ${p.inj ? `<p class="fi-note bad">${icon('bandage')} Lesionado por mais ${p.inj} rodada(s).</p>` : ''}${p.susp ? `<p class="fi-note bad">${icon('ban')} Suspenso por ${p.susp} jogo(s).</p>` : ''}
      ${p.listed ? `<p class="fi-note">${icon('tag')} Na lista de transferências por ${moneyM(p.listed)}</p>` : ''}${p.loanListed ? `<p class="fi-note">${icon('repeat')} Na lista de empréstimos</p>` : ''}${p.loanIn ? `<p class="fi-note">${icon('repeat')} Emprestado pelo ${esc(p.loanIn.from)}</p>` : ''}`;
  } else if(tab==='att'){
    body = `<div class="pf-pos">${posBadge(p.pos)}<small>principal</small>${(p.pos2||[]).map(r=>posBadge(r)).join('')}${(p.pos2||[]).length ? '<small>secundárias</small>' : ''}</div>${attrsHTML(p)}`;
  } else if(tab==='car'){
    const rows = p.hist.slice().reverse(), cur = {s: w.season, c: me.name, cid: d.clubId, j: s.j, g: s.g, a: s.a, n: s.j ? Math.round(s.rs/s.j*10)/10 : 0, now: 1};
    const all = [cur, ...rows], T = all.reduce((t,r)=>({j: t.j + r.j, g: t.g + r.g, a: t.a + r.a}), {j:0, g:0, a:0});
    const st = clubStints(d, p).reverse();
    body = `
      <div class="fi-sec">Temporada a temporada</div>
      <table class="pf-t"><thead><tr><th>Ano</th><th>Clube</th><th>J</th><th>${gk ? 'SG' : 'G'}</th>${gk ? '' : '<th>A</th>'}<th>Nota</th></tr></thead><tbody>
        ${all.map(r=>{ const c = clubObjFor(d, r); return `<tr class="${r.now ? 'now' : ''}"><td>${r.s}${r.now ? '<i>atual</i>' : ''}</td><td><span class="pf-c">${c ? crest(c, 16) : ''}<span>${esc(c && c.short || r.c)}${r.loan ? ' <em>emp.</em>' : ''}</span></span></td><td>${r.j}</td><td>${gk ? (r.cs ?? (r.est ? Math.round(r.j*.3) : 0)) : r.g}</td>${gk ? '' : `<td>${r.a}</td>`}<td>${nota1(r.n)}</td></tr>`; }).join('')}
      </tbody><tfoot><tr><td colspan="2">Carreira</td><td>${T.j}</td><td>${gk ? '—' : T.g}</td>${gk ? '' : `<td>${T.a}</td>`}<td></td></tr></tfoot></table>
      <div class="fi-sec">Clubes</div>
      <div class="pf-cl">${st.map(x=>{ const c = clubObjFor(d, x); return `<div>${c ? crest(c, 26) : ''}<span><b>${esc(x.c)}${x.loan ? ' (empréstimo)' : ''}</b><small>${x.s0===x.s1 ? x.s0 : `${x.s0}–${x.s1}`} • ${x.j} jogos${gk ? '' : `, ${x.g} gols`}</small></span></div>`; }).join('')}
        ${p.base ? `<div>${clubObjFor(d, p.base) ? crest(clubObjFor(d, p.base), 26) : ''}<span><b>${esc(p.base.c)}</b><small>Categorias de base</small></span></div>` : ''}</div>`;
  } else {
    const T = (p.tit||[]).slice().sort((a,b)=>b.s-a.s), A = (p.awards||[]).slice().sort((a,b)=>b.season-a.season);
    const grp = {}; T.forEach(t=>{ (grp[t.name] = grp[t.name] || []).push(t); });
    body = `
      <div class="fi-sec">Títulos (${T.length})</div>
      ${T.length ? `<div class="pf-tl">${Object.entries(grp).map(([nm, L])=>`<div>${icon('trophy')}<span><b>${L.length>1 ? `${L.length}× ` : ''}${esc(nm)}</b><small>${L.map(t=>`${t.s} (${esc(clubObjFor(d, {c:t.c}) ? clubObjFor(d, {c:t.c}).short : t.c)})`).join(', ')}</small></span></div>`).join('')}</div>` : `<p class="fi-note">Nenhum título ainda.</p>`}
      <div class="fi-sec">Prêmios individuais (${A.length})</div>
      ${A.length ? `<div class="pf-tl">${A.map(a=>`<div>${icon('medal')}<span><b>${esc(a.name)}</b><small>${a.season}</small></span></div>`).join('')}</div>` : `<p class="fi-note">Nenhum prêmio individual ainda.</p>`}`;
  }
  return body; };
  const acts = p.loanIn ? `<button class="btn-ghost" style="width:100%" data-close>Fechar</button>` : `<div class="pacts">
      <button class="pact" data-a="sell">${icon('coins')}<span>Vender já</span></button>
      <button class="pact" data-a="list">${icon('tag')}<span>${p.listed?'Lista (editar)':'Pôr na lista'}</span></button>
      <button class="pact" data-a="loan">${icon('repeat')}<span>Emprestar</span></button>
      <button class="pact" data-a="llist">${icon('clipboard-list')}<span>${p.loanListed?'Sair da lista emp.':'Lista empréstimo'}</span></button>
      <button class="pact" data-a="renew">${icon('file-signature')}<span>Renovar</span></button></div>
    <div class="fi-btns"><button class="btn-ghost" data-close>Fechar</button><button class="btn-ghost dark" data-a="train">${icon('dumbbell')} Treinar</button></div>`;
  sheet(`<div class="ficha pfi">
      ${fichaHead('Ficha do atleta', 'Registro do jogador')}
      <div class="fi-top sm">
        <div class="fi-photo">${avatar(lookFor(p), 'jogador', me)}</div>
        <div class="fi-data">
          ${ff('Nome', esc(p.name), 'wide')}
          <div class="fi-row f3">${ff('Idade', `${p.age} anos`)}${ff('Posição', posBadge(p.pos))}${ff('Nação', `${nation(p.nat)[2]} ${esc(nation(p.nat)[1])}`)}</div>
          <div class="fi-row f3">${ff('Geral', p.ovr)}${ff('Potencial', potTxt)}${ff('Valor', moneyM(pValue(p)))}</div>
        </div>
      </div>
      <div class="seg pf-tabs">${tabs.map(([k,n])=>`<button data-tab="${k}" class="${tab===k?'sel':''}">${n}</button>`).join('')}</div>
      <div class="pf-body">${bodyOf(tab)}</div>
    </div>${acts}`,
  (bg, close)=>{
    bg.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);
    bg.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{ d._pt = b.dataset.tab;
      bg.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('sel', x===b)); bg.querySelector('.pf-body').innerHTML = bodyOf(d._pt); });
    bg.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{ close(); const a = b.dataset.a;
      if(a==='train'){ trainSheet(d, p); return; }
      if(a==='sell') sellNow(d, p); else if(a==='list') listSheet(d, p); else if(a==='loan') loanOutSheet(d, p); else if(a==='llist'){ if(p.loanListed) delete p.loanListed; else p.loanListed = true; save(); refresh(); toast(p.loanListed ? 'Na lista de empréstimos: as propostas chegam nas mensagens' : 'Retirado da lista de empréstimos'); }
      else negotiate(d, p, {renew:true, onDone:()=>{ delete p.leaving; news(d,'file-signature',`${p.name} renova até ${ctrEnd(d, p.ctr)}.`); save(); refresh(); toast('Contrato renovado'); }, onFail:()=>{ save(); }}); });
  }, 'fsheet pfs');
}
