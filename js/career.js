/* =========================================================
   CARREIRA DO TREINADOR — gestão
   Configurações, contratos, mercado (lista, empréstimos,
   parcelas), finanças (banco, transferban), diretoria,
   mensagens, coletiva pós-jogo, troca de técnicos,
   propostas de clubes e seleções, estaduais.
   Valores internos sempre em € milhões; a moeda escolhida
   só muda a exibição (moneyM).
   ========================================================= */

/* ---------- configurações ---------- */
const DIFFS = {
  facil:   {name:'Fácil',    desc:'Mais dinheiro, rivais mais fracos e diretoria paciente.', money:1.5, rival:-3, board:1.4, market:.12, rate:.06, slack:2},
  normal:  {name:'Normal',   desc:'O equilíbrio pensado para a carreira.',                     money:1,   rival:0,  board:1,   market:0,   rate:.10, slack:1},
  dificil: {name:'Difícil',  desc:'Caixa apertado, rivais fortes e cobrança alta.',            money:.75, rival:2,  board:.75, market:-.08, rate:.14, slack:0},
  lendario:{name:'Lendário', desc:'Sem margem para erro: só para quem gosta de sofrer.',       money:.5,  rival:4,  board:.55, market:-.15, rate:.18, slack:0}
};
const DEFAULT_CFG = {cur:'BRL', diff:'normal', ban:true, nt:true, est:true, interact:true};
const cfgOf = d => (d && d.cfg) || {cur:'EUR', diff:'normal', ban:false, nt:false, est:false};
const diffOf = d => DIFFS[cfgOf(d).diff] || DIFFS.normal;

SCREENS.setup = () => {
  const d = draft; d.cfg = d.cfg || {...DEFAULT_CFG}; const C = d.cfg;
  const tog = (id, on, title, sub, ic) => `<button class="tog ${on?'on':''}" data-t="${id}"><span class="ti">${icon(ic)}</span><span class="tt"><b>${title}</b><small>${sub}</small></span><span class="tsw"><i></i></span></button>`;
  return {
    title:'Configurações', cls:'formgrid', step:[3,4],
    html:`
      <div class="field"><label>Moeda</label>
        <div class="chips" id="cCur">${Object.entries(CURRENCIES).map(([k,c])=>`<button class="chip ${C.cur===k?'sel':''}" data-v="${k}">${c.name}</button>`).join('')}</div>
        <div class="hint">Os valores são adaptados à realidade de cada moeda (não é conversão direta do euro).</div></div>
      <div class="field"><label>Nível</label>
        <div class="opts" id="cDiff">${Object.entries(DIFFS).map(([k,v])=>`<button class="opt ${C.diff===k?'sel':''}" data-v="${k}"><span class="oi">${icon(k==='facil'?'smile':k==='normal'?'scale':k==='dificil'?'trending-up':'crown')}</span><b>${v.name}</b><small>${v.desc}</small></button>`).join('')}</div></div>
      <div class="field"><label>Regras da carreira</label>
        ${tog('ban', C.ban, 'Transferban por dívidas', 'Com o caixa negativo, o clube fica proibido de contratar.', 'ban')}
        ${tog('nt', C.nt, 'Treinar seleções também', 'Receber convites de seleções e comandar nas datas Fifa.', 'globe')}
        ${tog('est', C.est, 'Jogar estaduais (Brasil)', 'Clubes brasileiros disputam o estadual no início do ano.', 'map-pin')}
        ${tog('interact', C.interact!==false, 'Bater e defender pênaltis', 'Nos pênaltis, você escolhe onde chutar e para onde o goleiro pula.', 'hand')}
      </div>`,
    footer:`<button class="btn-next" id="next">Próximo ›</button>`,
    mount(){
      bindChips('#cCur', v=>C.cur=v);
      $$('#cDiff .opt').forEach(b=>b.onclick=()=>{ C.diff=b.dataset.v; $$('#cDiff .opt').forEach(x=>x.classList.toggle('sel',x===b)); });
      $$('.tog').forEach(b=>b.onclick=()=>{ if(b.dataset.t==='interact' && C.interact==null) C.interact = true; C[b.dataset.t] = !C[b.dataset.t]; b.classList.toggle('on', C[b.dataset.t]); });
      $('#next').onclick = ()=> go('clubs');
    }
  };
};

/* ---------- contratos ---------- */
const CROLES = [
  {id:'imp', name:'Importante', desc:'Titular absoluto', rank:4},
  {id:'tit', name:'Titular',    desc:'Joga a maioria',   rank:3},
  {id:'rod', name:'Rodízio',    desc:'Reveza com outros',rank:2},
  {id:'res', name:'Reserva',    desc:'Entra quando precisa', rank:1},
  {id:'jov', name:'Promessa',   desc:'Jovem em formação', rank:2}
];
const roleName = id => (CROLES.find(r=>r.id===id)||CROLES[2]).name;
const wageOf = p => (p.ctr && p.ctr.wage!=null ? p.ctr.wage : pWage(p)) * (p.loanIn && p.loanIn.share!=null ? p.loanIn.share/100 : 1);   // emprestado: só a parte que nós pagamos
/* ---------- orçamento: teto salarial (jogadores + comissão + novos) e verba de transferência (compras e empréstimos) ---------- */
const payroll = d => d.w.squad.reduce((s,p)=>s+wageOf(p),0) + loanedOutWages(d) + STAFF_ROLES.reduce((s,r)=>s+(d.w.staff[r.id] ? d.w.staff[r.id].sal : 0),0);
function budgetFor(d){
  const w = d.w, pay = payroll(d), cash = Math.max(0, w.money);
  return {tr: Math.round(cash*.6*1000)/1000, sal: Math.round(Math.max(pay*1.05, pay + cash*.4/12)*1000)/1000, s: w.season};
}
function bud(d){ const w = d.w; if(!w.bud || w.bud.s !== w.season){ w.bud = budgetFor(d); if(w.prizeCarry){ w.bud.tr = Math.round((w.bud.tr + w.prizeCarry*.4)*1000)/1000; w.prizeCarry = 0; } } return w.bud; }
const wageRoom = d => bud(d).sal - payroll(d);
/* cabe na folha? (extra = aumento mensal que a contratação/renovação traz) */
/* finanças livres: o jogo só alerta; confirmar de novo segue em frente (e as consequências vêm depois) */
let _riskOk = null;
function riskConfirm(key, msg){
  const now = Date.now();
  if(_riskOk && _riskOk.key === key && now - _riskOk.t < 8000){ _riskOk = null; return true; }
  _riskOk = {key, t: now};
  toast(`${msg} Toque de novo para confirmar mesmo assim.`, 4200);
  return false;
}
function fitsWage(d, extra){ if(extra <= .0005) return true; const r = wageRoom(d);
  if(extra <= r + .0005) return true;
  return riskConfirm('w|' + Math.round(extra*1e6), `Atenção: a folha passa do teto em ${moneyM(extra - Math.max(0, r))}/mês. Isso pesa nas finanças e a diretoria pode reagir.`); }
function fitsTransfer(d, amount){ const b = bud(d);
  if(amount <= b.tr + .0005) return true;
  return riskConfirm('t|' + Math.round(amount*1e6), `Atenção: ${moneyM(amount)} passa da verba de transferências (${moneyM(Math.max(0, b.tr))}). O caixa pode ficar negativo, com risco de transferban e de perder o cargo.`); }
function fitsCash(d, amount){ if(amount <= d.w.money + .0005) return true;
  return riskConfirm('c|' + Math.round(amount*1e6), `Atenção: o caixa (${moneyM(d.w.money)}) não cobre ${moneyM(amount)}. O clube ficará no vermelho.`); }
const spendTransfer = (d, v) => { const b = bud(d); b.tr = Math.round(Math.max(0, b.tr - v)*1000)/1000; };
const addTransfer = (d, v) => { const b = bud(d); b.tr = Math.round((b.tr + v)*1000)/1000; };
function startersAvg(d){ const ids = d.w.lineup.slots.filter(Boolean); return ids.length ? ids.reduce((s,id)=>s+(pById(d,id)||{ovr:60}).ovr,0)/ids.length : myTeam(d).str; }
function expectedRole(d, p){
  if(p.age <= 20 && p.pot - p.ovr >= 8) return 'jov';
  const a = startersAvg(d);
  return p.ovr >= a+3 ? 'imp' : p.ovr >= a-2 ? 'tit' : p.ovr >= a-7 ? 'rod' : 'res';
}
function initContracts(d){
  const sq = d.w.squad.slice().sort((a,b)=>b.ovr-a.ovr), starters = new Set(d.w.lineup.slots);
  sq.forEach((p,i)=>{ if(p.ctr) return;
    const role = p.age<=20 && p.pot-p.ovr>=8 ? 'jov' : i<3 ? 'imp' : starters.has(p.id) ? 'tit' : i<18 ? 'rod' : 'res';
    p.ctr = {y: randi(1,4), wage: Math.round(pWage(p)*1000)/1000, role, bGoal:0, bApp:0, bTitle:0};
    p.mor = p.mor ?? 70;
  });
}
/* negociação de contrato
   Dois tipos: FIXO (salário cheio, luvas e bônus opcionais) e PRODUTIVIDADE
   (salário-base menor + valor por jogo disputado + valor por gol). */
const CTYPES = {fixo:'Contrato fixo', prod:'Contrato de produtividade'};

/* ---------- transferban ---------- */
const banned = d => cfgOf(d).ban && d.w.money < 0;

/* ---------- comprar (à vista ou parcelado) ou pegar emprestado ---------- */
/* pré-contrato: contrato termina em menos de 6 meses (último ano, a partir de 1º de julho);
   negocia só com o jogador, sem o clube, e ele chega de graça na próxima temporada */
const preOk = (d, p) => p.cy===1 && (d.w.date||0) >= dayIdx(6,1);
function preSign(d, p){
  const w = d.w;
  if(banned(d)){ toast('Transferban: o clube não pode registrar jogadores com caixa negativo'); return; }
  if((w.precon||[]).length >= 5){ toast('Limite de 5 pré-contratos por temporada'); return; }
  negotiate(d, p, {pre:true, onDone: ()=>{
    const from = p.from; delete p.ask; p.joinFrom = from; delete p.from;
    (w.precon = w.precon || []).push(p); dropFromSources(d, p); delete p.fromId;
    logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from, to:myTeam(d).name, fee:0, kind:'pré-contrato'});
    news(d,'file-signature',`Pré-contrato assinado: ${p.name} (${p.pos}, ${p.ovr}) chega do ${from} na próxima temporada.`);
    save(); refresh(); presentPlayer(d, p, {from, pre:true});
  }, onFail: ()=>{ save(); refresh(); }});
}
/* tocar num jogador do mercado: com menos de 6 meses de contrato, escolhe entre pré-contrato (só com ele) ou compra agora */
function marketPick(d, p){
  if(!preOk(d, p)) return buySheet(d, p);
  if(typeof scoutSheet==='function' && !p._fromFicha) return scoutSheet(d, p);   // fim de contrato: abre a ficha com as duas opções
  sheet(`<h3>${icon('file-signature')} ${esc(p.name.toUpperCase())}</h3>
    <p class="muted" style="margin:-4px 0 12px">O contrato com o ${esc(p.from)} termina em menos de 6 meses. Você pode acertar direto com ele, sem negociar com o clube.</p>
    <button class="opt" data-k="pre"><b>${icon('file-signature')} Pré-contrato</b><small>Negocia só com o jogador • chega sem custo de transferência em ${d.w.season+1}</small></button>
    <button class="opt" data-k="buy" style="margin-top:8px"><b>${icon('coins')} Contratar agora</b><small>Negocia com o ${esc(p.from)} (compra ou empréstimo)</small></button>`,
    (bg, close)=>{ bg.querySelector('[data-k="pre"]').onclick = ()=>{ close(); setTimeout(()=>preSign(d, p), 280); };
      bg.querySelector('[data-k="buy"]').onclick = ()=>{ close(); setTimeout(()=>buySheet(d, p, true), 280); }; });
}

function removeFromSquad(d, p){
  const w = d.w; w.squad = w.squad.filter(x=>x.id!==p.id);
  w.lineup.slots = w.lineup.slots.map(id=>id===p.id?null:id);
  w.presets.forEach(pr=>{ if(pr) pr.slots = pr.slots.map(id=>id===p.id?null:id); });
}
function buyerClub(d, p){
  const pool = d.w.league.teams.filter(t=>t.id!==d.clubId).concat(CLUBS.filter(c=>c.id!==d.clubId && c.league!==myTeam(d).league));
  const fit = pool.filter(t=>Math.abs(baseStr(t.rep, 'principal') - p.ovr) < 12);
  return pick(fit.length ? fit : pool);
}
function sellNow(d, p){
  if(!d.w.window){ toast('A janela de transferências está fechada'); return; }
  if(d.w.squad.length<=16){ toast('Elenco mínimo é de 16 jogadores'); return; }
  if(p.loanIn){ toast('Jogador emprestado não pode ser vendido'); return; }
  const buyer = buyerClub(d, p), offer = Math.round(pValue(p)*rnd(.72,1.05)*100)/100;
  return sellSheet(d, p, buyer.name, offer);
  confirmSheet('VENDA IMEDIATA',`${crest(buyer,40)}<br><b>${esc(buyer.name)}</b> paga <b>${moneyM(offer)}</b> agora por ${esc(p.name)} (valor de mercado ${moneyM(pValue(p))}).<br><small class="muted">Na lista de transferências você pode receber propostas melhores.</small>`,'Vender',()=>{
    d.w.money += offer; addTransfer(d, offer); removeFromSquad(d, p); logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from:myTeam(d).name, to:buyer.name, fee:offer, kind:'venda'});
    news(d,'arrow-left-right',`${p.name} foi vendido ao ${buyer.name} por ${moneyM(offer)}.`); save(); refresh(); toast('Venda concluída');
  }, false);
}

/* ---------- caixa de mensagens ---------- */
function inbox(d){ return d.w.inbox = d.w.inbox || []; }
function addMsg(d, m){ inbox(d).unshift({id:nid(), read:false, s:d.w.season, date:d.w.date||0, ...m}); d.w.inbox = d.w.inbox.slice(0,40); }
const unread = d => inbox(d).filter(m=>!m.read && !m.done).length;
SCREENS.inbox = () => {
  const d = draft, list = inbox(d);
  list.forEach(m=>m.read = true); save();
  return { title:'Mensagens', cls:'gridlist',
    html: list.length ? list.map(m=>`<div class="card msg ${m.done?'done':''}">
        <div class="mh">${icon(m.icon||'mail')}<div style="flex:1"><b>${esc(m.from||'')}</b><small class="muted">${(f=>`${f.dd} ${f.mm}`)(fmtDate(d, m.date))} ${m.s}</small></div>${m.tag?`<span class="pill">${m.tag}</span>`:''}</div>
        <p>${m.text}</p>
        ${m.done ? `<small class="muted">${esc(m.done)}</small>` : (m.opts||[]).length ? `<div class="mopts">${m.opts.map((o,i)=>`<button class="mini ${i===0?'ok':''}" data-m="${m.id}" data-o="${i}">${esc(o)}</button>`).join('')}</div>` : ''}
      </div>`).join('') : '<p class="empty">Nenhuma mensagem por enquanto.</p>',
    mount(){ $$('[data-m]').forEach(b=>b.onclick=()=>{ const m = list.find(x=>x.id===b.dataset.m); answerMsg(d, m, +b.dataset.o); }); } };
};
function answerMsg(d, m, i){
  const w = d.w, p = m.pid ? (pById(d, m.pid) || (w.market||[]).find(x=>x.id===m.pid)) : null, label = m.opts[i];
  const done = txt => { m.done = txt; save(); refresh(); };
  const mor = v => { if(p) p.mor = clamp((p.mor??70)+v, 0, 100); };
  switch(m.kind){
    case 'minutes':
      if(i===0){ mor(10); p.promise = (w.date||0) + 45; done('Você prometeu mais minutos.'); }
      else if(i===1){ mor(-8); w.meters.elenco = clamp(w.meters.elenco-1,0,100); done('Você pediu paciência.'); }
      else if(i===2){ p.listed = Math.round(pValue(p)*100)/100; mor(5); done('Ele entrou na lista de transferências.'); }
      else { p.loanListed = true; mor(6); done('Ele entrou na lista de empréstimos.'); }
      break;
    case 'loanReq':
      if(i===0){ p.loanListed = true; mor(10); done('Ele entrou na lista de empréstimos. As propostas chegam na caixa de mensagens.'); }
      else { mor(-10); done('Você segurou o jogador no elenco.'); }
      break;
    case 'loanOffer': {
      if(!p || !w.squad.includes(p)){ done('O jogador não está mais no elenco.'); break; }
      if(i===1){ done('Proposta recusada.'); break; }
      loanOutSheet(d, p, {club:m.club, msg:m}); return; }
    case 'position':
      if(i===0){ mor(8); p.promisePos = true; done(`Você vai usá-lo como ${p.pos}.`); } else { mor(-6); done('Ele vai continuar na função atual.'); }
      break;
    case 'sale':
      if(i===0){ p.listed = Math.round(pValue(p)*100)/100; mor(10); done('Ele foi colocado na lista de transferências.'); }
      else if(i===1){ p.loanListed = true; mor(8); done('Ele foi colocado na lista de empréstimos.'); }
      else { mor(-12); w.meters.elenco = clamp(w.meters.elenco-3,0,100); done('Você segurou o jogador.'); }
      break;
    case 'offer': {
      if(!p || !w.squad.includes(p)){ done('O jogador não está mais no elenco.'); break; }
      if(m.opts[i]==='Recusar'){ done('Proposta recusada.'); break; }
      sellSheet(d, p, m.club, m.amount, {msg:m}); return;
      if(i===0){
        if(!w.window){ toast('A janela está fechada: a venda só pode ser feita com ela aberta'); return; }
        w.money += m.amount; addTransfer(d, m.amount); removeFromSquad(d, p); logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from:myTeam(d).name, to:m.club, fee:m.amount, kind:'venda'}); news(d,'arrow-left-right',`${p.name} vendido ao ${m.club} por ${moneyM(m.amount)}.`); done(`Vendido por ${moneyM(m.amount)}.`); toast('Venda concluída');
      } else if(i===1) done('Proposta recusada.');
      else { const ok = Math.random() < .5; if(ok){ m.amount = Math.round(m.amount*1.15*100)/100; m.text = m.text.replace(/<b>[^<]*<\/b>(?=[^<]*$)/, `<b>${moneyM(m.amount)}</b>`); m.opts = ['Aceitar','Recusar']; m.tag = 'Contraproposta aceita'; save(); refresh(); toast(`${m.club} topou ${moneyM(m.amount)}!`); }
        else done('Eles recusaram a contraproposta.'); }
      break; }
    case 'cjob':
      if(i===0){ coachContractSheet(d, d.clubId, {renew:true, msg:m}); return; }
      done('Você decidiu deixar o contrato acabar.'); break;
    case 'job':
      if(i===0){ coachContractSheet(d, m.club, {msg:m}); return; }
      if(false){ w.nextClub = m.club; done(`Combinado: você assume o ${club(m.club).name} na próxima temporada.`); news(d,'briefcase',`${d.profile.name} acerta com o ${club(m.club).name} para a próxima temporada.`); }
      else done('Proposta recusada.');
      break;
    case 'ntjob':
      if(i===0){ takeNationalTeam(d, m.nat); done(`Você agora comanda a seleção ${nation(m.nat)[1]}.`); }
      else done('Convite recusado.');
      break;
    case 'loanopt':
      if(i===0){ if(!fitsCash(d, p.loanIn.buy)) return; if(!fitsTransfer(d, p.loanIn.buy)) return; spendTransfer(d, p.loanIn.buy); w.money -= p.loanIn.buy; news(d,'pen-line',`${p.name} é comprado em definitivo por ${moneyM(p.loanIn.buy)}.`); delete p.loanIn; p.ctr.y = 3; done('Compra efetivada.'); }
      else { p.loanIn.back = true; done('Ele volta ao clube de origem no fim da temporada.'); }
      break;
    case 'renew':
      if(i===0){ negotiate(d, p, {renew:true, onDone: ()=>{ news(d,'file-signature',`${p.name} renova contrato por ${yrsName(p.ctr.y)}.`); done(`Renovado até ${ctrEnd(d, p.ctr)}.`); }}); return; }
      else { p.leaving = true; done('Ele sai de graça no fim do contrato.'); }
      break;
    case 'staffRaise': case 'staffOffer': {
      const s = w.staff[m.role];
      if(!s || s.id!==m.sid){ done('Ele já não está mais no clube.'); break; }
      const title = STAFF_ROLES.find(r=>r.id===m.role).name.toLowerCase();
      if(m.kind==='staffOffer'){
        if(i===0){ if(!fitsWage(d, m.amount - s.sal)) return; s.sal = m.amount; s.calmS = w.season; s.mor = clamp(s.mor + 15, 0, 100); news(d,'handshake',`${s.name} fica no clube com salário de ${moneyM(m.amount)}.`); done(`Você cobriu a oferta: ${moneyM(m.amount)}/mês.`); }
        else { const fine = s.sal*3; w.money += fine; w.staff[m.role] = null; news(d,'arrow-left-right',`${s.name} sai para ser ${title} do ${m.club}. O clube recebe ${moneyM(fine)}.`); done(`Liberado. O clube recebeu ${moneyM(fine)}.`); }
        break; }
      if(i===0){ if(!fitsWage(d, m.amount - s.sal)) return; s.sal = m.amount; s.calmS = w.season; s.mor = clamp(s.mor + 20, 0, 100); done(`Aumento dado: ${moneyM(m.amount)}/mês.`); }
      else if(i===1){ s.mor = clamp(s.mor - 18, 0, 100); done('Você recusou. Ele ficou chateado.'); }
      else { const mid = Math.round((s.sal + m.amount)/2*1000)/1000;
        if(!fitsWage(d, mid - s.sal)) return;
        if(Math.random() < .55 + (s.mor-50)/200){ s.sal = mid; s.calmS = w.season; s.mor = clamp(s.mor + 8, 0, 100); done(`Ele aceitou o meio-termo: ${moneyM(mid)}/mês.`); }
        else { s.mor = clamp(s.mor - 10, 0, 100); done('Ele não aceitou o meio-termo.'); } }
      break; }
    default: done(label);
  }
}

/* ---------- finanças: banco, parcelas ---------- */
function loanLimit(d){ const c = club(d.clubId) || {budget:20}; return Math.max(1, (d.level==='base' ? c.budget*.08 : c.budget/6) * .8 * diffOf(d).money); }
const debtOf = d => (d.w.loans||[]).reduce((s,l)=>s+l.pay*l.left,0);
SCREENS.finance = () => {
  const d = draft, w = d.w, D = diffOf(d);
  const wages = w.squad.reduce((s,p)=>s+wageOf(p),0) + loanedOutWages(d), staff = Object.values(w.staff).filter(Boolean).reduce((s,x)=>s+x.sal,0);
  const spons = w.sponsors.reduce((s,x)=>s+x.monthly,0), loansM = (w.loans||[]).reduce((s,l)=>s+l.pay,0);
  const parcelas = (w.pay||[]).filter(x=>x.next===1).reduce((s,x)=>s+x.amount,0);
  const net = w.tv + spons - wages - staff - loansM - parcelas;
  const room = Math.max(0, loanLimit(d) - debtOf(d));
  const B = bud(d), pay = payroll(d), maxT = Math.max(0, B.tr + 12*(B.sal - pay));
  return { title:'Finanças', cls:'gridlist',
    html:`
      <div class="card budc">
        <div class="mh2">${icon('scale')}<div><b>Orçamento da temporada</b><small>Divida entre salários e transferências. A verba de transferência só serve para comprar e pegar emprestado; o teto salarial cobre elenco, comissão técnica e quem chegar.</small></div></div>
        <div class="budk"><div><small>${icon('coins')} Transferências</small><b id="btr">${moneyM(B.tr)}</b></div><div><small>${icon('users')} Teto salarial</small><b id="bsal">${moneyM(B.sal)}/mês</b></div></div>
        <input type="range" id="bslider" min="0" max="1000" step="1" value="${maxT ? Math.round(B.tr/maxT*1000) : 0}" ${maxT ? '' : 'disabled'}>
        <div class="budl"><span>Mais para salários</span><span>Mais para transferências</span></div>
        <div class="budu"><small>Folha atual ${moneyM(pay)}/mês • livre <b id="bfree">${moneyM(Math.max(0,B.sal-pay))}</b>/mês</small><div class="tbar"><i id="bbar" style="width:${Math.min(100, Math.round(pay/Math.max(.001,B.sal)*100))}%"></i></div></div>
        <p class="hint" style="margin:6px 0 0">Tirar ${moneyM(5)} das transferências libera ${moneyM(5/12)}/mês na folha (vale por uma temporada). Vendas voltam para a verba de transferência; a diretoria refaz o orçamento a cada temporada.</p>
      </div>
      <div class="kpis card"><div><small>Caixa</small><b class="${w.money<0?'neg':''}">${moneyM(w.money)}</b></div><div><small>Saldo previsto/mês</small><b class="${net<0?'neg':''}">${net>=0?'+':''}${moneyM(net)}</b></div><div><small>Dívida no banco</small><b>${moneyM(debtOf(d))}</b></div></div>
      ${banned(d)?`<p class="banwarn">${icon('ban')} TRANSFERBAN ATIVO: com o caixa negativo o clube não pode contratar.</p>`:''}
      <div class="sec-title">MÊS A MÊS</div>
      <div class="card fin">
        <div><span>${icon('trending-up')} Direitos de TV</span><b class="pos">+${moneyM(w.tv)}</b></div>
        <div><span>${icon('handshake')} Patrocínios</span><b class="pos">+${moneyM(spons)}</b></div>
        <div><span>${icon('users')} Salários do elenco</span><b class="neg">−${moneyM(wages)}</b></div>
        <div><span>${icon('briefcase')} Comissão técnica</span><b class="neg">−${moneyM(staff)}</b></div>
        <div><span>${icon('landmark')} Empréstimos</span><b class="neg">−${moneyM(loansM)}</b></div>
        <div><span>${icon('receipt')} Parcelas de compras (próx. mês)</span><b class="neg">−${moneyM(parcelas)}</b></div>
      </div>
      <div class="sec-title">BANCO</div>
      <div class="card">
        <p class="muted" style="margin:0 0 8px">Limite de crédito: ${moneyM(loanLimit(d))} • disponível ${moneyM(room)} • juros ${Math.round(D.rate*100)}% ao ano</p>
        <div class="chips keep" id="bank">${[.25,.5,1].map(k=>room*k).filter(v=>v>=.05).map(v=>`<button class="chip" data-v="${v}">Pegar ${moneyM(v)}</button>`).join('') || '<span class="muted">Sem crédito disponível.</span>'}</div>
        ${(w.loans||[]).map(l=>`<div class="loan"><div><b>${moneyM(l.amount)}</b><small class="muted"> • ${l.left} parcelas de ${moneyM(l.pay)}</small></div><button class="mini" data-q="${l.id}">Quitar ${moneyM(l.pay*l.left*.97)}</button></div>`).join('')}
      </div>
      <div class="sec-title">PARCELAS DE CONTRATAÇÕES</div>
      ${(w.pay||[]).length ? (w.pay||[]).map(x=>`<div class="card loan"><div><b>${esc(x.label)}</b><small class="muted"> • ${x.left} ${x.left===1?'parcela':'parcelas'} de ${moneyM(x.amount)} ${x.every===3?'(trimestral)':'(mensal)'}</small></div></div>`).join('') : '<p class="empty">Nenhuma compra parcelada.</p>'}
      <div class="sec-title">EMPRÉSTIMOS DE JOGADORES</div>
      ${(w.squad.filter(p=>p.loanIn).sort(bySquadOrder).map(p=>`<div class="card loan"><div><b>${esc(p.name)}</b><small class="muted"> • veio do ${esc(p.loanIn.from)} ${p.loanIn.type==='opt'?`• opção ${moneyM(p.loanIn.buy)}`:p.loanIn.type==='mand'?`• obrigação ${moneyM(p.loanIn.buy)}`:'• simples'}</small></div></div>`).join('') +
        (w.loanedOut||[]).map(x=>`<div class="card loan"><div><b>${esc(x.p.name)}</b><small class="muted"> • emprestado ao ${esc(x.to)} ${x.type==='opt'?`• opção ${moneyM(x.buy)}`:x.type==='mand'?`• obrigação ${moneyM(x.buy)}`:''}</small></div></div>`).join('')) || '<p class="empty">Nenhum empréstimo de jogador.</p>'}`,
    mount(){
      const sl = $('#bslider'); if(sl) sl.oninput = ()=>{ const T = maxT*(+sl.value)/1000; B.tr = Math.round(T*1000)/1000; B.sal = Math.round((pay + (maxT - T)/12)*1000)/1000;
        $('#btr').textContent = moneyM(B.tr); $('#bsal').textContent = moneyM(B.sal)+'/mês'; $('#bfree').textContent = moneyM(Math.max(0, B.sal-pay)); $('#bbar').style.width = Math.min(100, Math.round(pay/Math.max(.001,B.sal)*100))+'%'; };
      if(sl) sl.onchange = ()=>save();
      
      $$('#bank .chip').forEach(b=>b.onclick=()=>{ const v = +b.dataset.v, months = v > 4 ? 24 : 12, pay = v*(1+D.rate*months/12)/months;
        confirmSheet('EMPRÉSTIMO BANCÁRIO',`Você recebe <b>${moneyM(v)}</b> agora e paga <b>${months} parcelas de ${moneyM(pay)}</b> (juros de ${Math.round(D.rate*100)}% ao ano).`,'Pegar',()=>{
          w.money += v; (w.loans = w.loans||[]).push({id:nid(), amount:v, pay, left:months}); news(d,'landmark',`Clube pega ${moneyM(v)} emprestado no banco.`); save(); refresh(); }, false); });
      $$('[data-q]').forEach(b=>b.onclick=()=>{ const l = w.loans.find(x=>x.id===b.dataset.q), v = l.pay*l.left*.97;
        if(w.money < v){ toast('Caixa insuficiente para quitar'); return; }
        w.money -= v; w.loans = w.loans.filter(x=>x!==l); news(d,'landmark','Empréstimo bancário quitado.'); save(); refresh(); });
    } };
};
/* fechamento do mês: salários pelo contrato, banco, parcelas, transferban, mensagens */
function careerMonth(d){
  const w = d.w; let out = 0;
  if((w.date||0) >= dayIdx(7,1) && w.midTurn !== w.season){ w.midTurn = w.season; loanHalfTurn(d, false);
    w.squad.slice().forEach(p=>{ if(p.ctr && p.ctr.endMid && !p.loanIn){ if(p.leaving || w.squad.length > 20){ removeFromSquad(d, p); news(d,'user-x',`${p.name} deixa o clube: fim do contrato de 6 meses.`); }
      else { delete p.ctr.endMid; p.ctr.y = 1; news(d,'file-signature',`${p.name} renova até o fim da temporada.`); } } }); }
  coachRenewCheck(d);
  (w.loans||[]).forEach(l=>{ w.money -= l.pay; out += l.pay; l.left--; }); w.loans = (w.loans||[]).filter(l=>l.left>0);
  (w.pay||[]).forEach(x=>{ x.next--; if(x.next<=0 && x.left>0){ w.money -= x.amount; out += x.amount; x.left--; x.next = x.every; } }); w.pay = (w.pay||[]).filter(x=>x.left>0);
  if(out) news(d,'landmark',`Banco e parcelas de contratações: −${moneyM(out)}.`);
  const was = w.ban; w.ban = banned(d);
  if(w.ban && !was) addMsg(d,{kind:'info', icon:'ban', from:'Federação', tag:'Transferban', text:'Com o caixa negativo, o clube está proibido de registrar novos jogadores até equilibrar as contas.'});
  if(!w.ban && was) news(d,'circle-check','Transferban suspenso: as contas voltaram ao azul.');
  playerMessages(d); aiCoachChanges(d); jobOffers(d); careerReminders(d);
}

/* ---------- mensagens dos jogadores ---------- */
function playerMessages(d){
  const w = d.w, f = FORMATIONS[w.lineup.formation], today = w.date||0;
  w.squad.forEach(p=>{
    p.mor = clamp((p.mor??70) + ((70-(p.mor??70))*.1), 0, 100);
    if(p.loanIn || (p.lastMsg && today - p.lastMsg < 50)) return;
    const role = p.ctr ? p.ctr.role : 'rod', apps = p.mApps||0, games = w.mGames||0, at = w.lineup.slots.indexOf(p.id);
    if(p.promise && today > p.promise && apps < games*.4){ p.mor = clamp(p.mor-18,0,100); p.promise = null; }
    if(['imp','tit'].includes(role) && games >= 2 && apps < games*.4 && Math.random() < .6){
      p.lastMsg = today; addMsg(d,{kind:'minutes', pid:p.id, icon:'message-square', from:p.name, tag:'Quer jogar',
        text:`Professor, meu contrato diz que sou <b>${roleName(role).toLowerCase()}</b>, mas joguei só ${apps} de ${games} partidas. Preciso de mais minutos.`, opts:['Você vai ter chances','Continue treinando','Liberar para venda','Liberar por empréstimo']});
    } else if(at>=0 && f[at][0]!==p.pos && !POS_RELATED[f[at][0]].includes(p.pos) && !p.promisePos && Math.random() < .45){
      p.lastMsg = today; addMsg(d,{kind:'position', pid:p.id, icon:'message-square', from:p.name, tag:'Posição',
        text:`Estou jogando como <b>${f[at][0]}</b>, mas rendo mais como <b>${p.pos}</b>. Posso voltar para a minha posição?`, opts:[`Vou te usar de ${p.pos}`,'Preciso de você aí']});
    } else if((p.mor??70) < 40 && Math.random() < .65){
      p.lastMsg = today; addMsg(d,{kind:'sale', pid:p.id, icon:'frown', from:p.name, tag:'Quer sair',
        text:'Não estou feliz no clube. Gostaria de ser negociado na próxima janela.', opts:['Liberar para venda','Liberar por empréstimo','Você fica']});
    } else if(p.age <= 23 && !p.loanListed && games >= 4 && apps < games*.25 && p.ovr < startersAvg(d) - 3 && Math.random() < .25){
      p.lastMsg = today; addMsg(d,{kind:'loanReq', pid:p.id, icon:'repeat', from:p.name, tag:'Quer ser emprestado',
        text:`Professor, quase não tenho jogado (${apps} de ${games} partidas). Com ${p.age} anos eu preciso de minutos: posso ir emprestado para ganhar ritmo e voltar mais forte?`, opts:['Liberar por empréstimo','Você fica']});
    }
    p.mApps = 0;
  });
  w.mGames = 0;
}
/* propostas pelos jogadores da lista (e às vezes pelos craques) durante a janela */
function transferOffers(d){
  const w = d.w; if(!w.window) return;
  aiTransfers(d);
  // cláusula de saída: um clube maior pode pagar e levar o jogador
  w.squad.slice().forEach(p=>{
    if(!p.ctr || !p.ctr.release || p.loanIn || Math.random() > .025) return;
    const c = buyerClub(d, p), fee = p.ctr.release;
    if((c.rep||2) <= (myTeam(d).rep||2)) return;
    if(playerRefusesMove(d, p, c, myTeam(d))){ news(d,'user-x',`O ${c.name} pagou a cláusula de ${p.name}, mas ele recusou a mudança e fica no clube.`); return; }
    w.money += fee; addTransfer(d, fee); removeFromSquad(d, p);
    logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from:myTeam(d).name, to:c.name, fee, kind:'venda'});
    news(d,'arrow-left-right',`O ${c.name} paga a cláusula de saída de ${p.name} (${moneyM(fee)}) e leva o jogador.`);
    addMsg(d,{kind:'info', icon:'arrow-left-right', from:c.name, tag:'Cláusula de saída', text:`O ${esc(c.name)} depositou ${moneyM(fee)} e acionou a cláusula de saída de ${esc(p.name)}. Ele já se despediu do elenco.`});
  });
  w.squad.forEach(p=>{
    const open = inbox(d).some(m=>m.kind==='offer' && m.pid===p.id && !m.done);
    if(open) return;
    if(p.loanListed && w.window && !inbox(d).some(m=>m.kind==='loanOffer' && m.pid===p.id && !m.done) && (w.date||0) - (p.loAt||-99) >= 21 && Math.random() < .3){
      p.loAt = w.date||0;
      const c = buyerClub(d, p), sh = pick([50, 70, 100, 100]);
      addMsg(d,{kind:'loanOffer', pid:p.id, club:c.name, share:sh, icon:'repeat', from:c.name, tag:'Lista de empréstimos',
        text:`O ${esc(c.name)} quer ${esc(p.name)} (${p.pos}, ${p.ovr}) emprestado e se propõe a pagar ${sh}% do salário. Abra a ficha para definir duração, taxa e opção de compra.`, opts:['Abrir ficha','Recusar']});
    }
    const listed = p.listed, chance = listed ? .32*clamp(1.6 - listed/pValue(p), .2, 1.2) : (p.ovr >= startersAvg(d)+4 ? .03 : 0);
    if(Math.random() >= chance) return;
    const c = buyerClub(d, p), amount = Math.round((listed || pValue(p)*rnd(1.05,1.35))*rnd(.82,1.08)*100)/100;
    addMsg(d,{kind:'offer', pid:p.id, club:c.name, amount, icon:'hand-coins', from:c.name, tag:listed?'Lista':'Sondagem',
      text:`O ${esc(c.name)} oferece <b>${moneyM(amount)}</b> por ${esc(p.name)} (${p.pos}, ${p.ovr}). Abra a ficha para aceitar ou negociar.`, opts:['Abrir ficha','Recusar']});
  });
}

/* ---------- diretoria: objetivos de acordo com a realidade ---------- */
function cupReach(d, c){ return compReach(d, c); }
const natCupOf = d => ['cdb','natcup','copa'].map(id=>cupOf(d,id)).find(c=>c && inComp(d,c)) || null;
const contCupOf = d => ['lib','sula','ucl','uel'].map(id=>cupOf(d,id)).find(c=>c && inComp(d,c)) || null;
const REACH = ['—','Oitavas','Quartas','Semifinal','Final','Campeão'];
function makeObjectives(d){
  const w = d.w, t = myTeam(d), exp = expectedPos(d), n = w.league.teams.length, D = diffOf(d), list = [];
  const zs = defOf(w.league).zones || [], down = zs.find(z=>z.k==='down'), up = zs.find(z=>z.k==='up'||z.k==='quad');
  if(exp===1 && t.rep>=4) list.push({id:'liga', type:'pos', n: D.slack>=1 ? 2 : 1, w:3});
  else if(up && exp <= up.to + 2) list.push({id:'liga', type:'pos', n: up.to, w:3, label: up.k==='quad' ? 'Classificar para o quadrangular de acesso' : 'Conquistar o acesso'});
  else if(down && exp >= down.from - 3) list.push({id:'liga', type:'pos', n: down.from-1, w:3, safe:true});
  else list.push({id:'liga', type:'pos', n:clamp(exp + D.slack, 1, n), w:3});
  const copa = natCupOf(d); if(copa) list.push({id:'copa', type:'cup', comp:copa.id, n: t.rep>=5 ? 4 : t.rep>=4 ? 3 : 2, w:1});
  const cont = contCupOf(d); if(cont) list.push({id:'cont', type:'cup', comp:cont.id, n: cont.id==='sula'||cont.id==='uel' ? (t.rep>=4?3:2) : t.rep>=5 ? 3 : 2, w:1});
  if(w.est) list.push({id:'est', type:'est', n: t.rep>=4 ? 5 : 4, w:1});
  list.push({id:'fin', type:'money', w:1});
  if(t.rep<=3 || Math.random()<.4) list.push({id:'base', type:'youth', n:1, w:1});
  const C = ensureCoachCtr(d), cy = C ? w.season - C.start : -1;
  if(C && C.exp[cy]) list.unshift({id:'ctr', type:'ctr', e:C.exp[cy], yr:cy+1, w:2});
  w.goals = list; w.promoted = 0;
}
function objText(d, o){
  const n = d.w.league.teams.length;
  if(o.type==='pos') return o.label ? o.label : o.safe ? `Escapar do rebaixamento (não terminar nos ${n-o.n} últimos)` : o.n===1 ? 'Ser campeão da liga' : `Terminar a liga entre os ${o.n} primeiros`;
  if(o.type==='cup') return `${(cupOf(d,o.comp)||{name:'Copa'}).name}: chegar ${o.n>=4?'à final':o.n===3?'à semifinal':o.n===2?'às quartas':'às oitavas'}`;
  if(o.type==='est') return o.n>=5 ? `Vencer o ${d.w.est ? d.w.est.name : 'estadual'}` : `Chegar à final do ${d.w.est ? d.w.est.name : 'estadual'}`;
  if(o.type==='money') return 'Terminar a temporada com caixa positivo';
  if(o.type==='youth') return 'Promover pelo menos 1 jovem da base';
  if(o.type==='ctr') return `Meta do contrato (${o.yr}º ano): ${o.e.text}`;
  return '';
}
function objStatus(d, o){
  const w = d.w;
  if(o.type==='pos'){ const p = w.round ? myPos(d) : null; return {cur: p ? p+'º' : '—', ok: p!=null && p<=o.n}; }
  if(o.type==='cup'){ const r = cupReach(d, cupOf(d,o.comp)); return {cur: REACH[r], ok: r >= o.n}; }
  if(o.type==='est'){ const E = w.est; const r = !E ? 0 : E.champion===d.clubId ? 5 : E.final && E.final.pair && E.final.pair.includes(d.clubId) ? 4 : 0; return {cur: r===5?'Campeão':r===4?'Finalista':'—', ok: r >= o.n}; }
  if(o.type==='money') return {cur: moneyM(w.money), ok: w.money >= 0};
  if(o.type==='youth') return {cur: String(w.promoted||0), ok: (w.promoted||0) >= o.n};
  if(o.type==='ctr') return ctrStatus(d, o.e);
  return {cur:'—', ok:false};
}
SCREENS.board = () => {
  const d = draft, w = d.w; if(!w.goals) makeObjectives(d);
  const conf = w.meters.diretoria;
  return { title:'Diretoria', cls:'gridlist',
    html:`
      <div class="card" style="text-align:center"><div class="bigic">${icon('landmark')}</div>
        <div class="sec-title" style="margin-top:4px">CONFIANÇA DA DIRETORIA</div>
        <div class="bars">${meterBar('Diretoria', conf, 'landmark')}</div>
        <p class="muted">${conf>=65?'A diretoria está satisfeita com o trabalho.':conf>=35?'A diretoria acompanha de perto.':conf>=15?'Seu cargo está ameaçado. Resultados, já!':'Situação crítica: a demissão pode sair a qualquer momento.'}</p></div>
      ${(C=>C ? `<div class="sec-title">SEU CONTRATO</div><div class="card ctrc"><div class="mh2">${icon('file-signature')}<div><b>${moneyM(C.wage)}/mês • até ${ctrUntil(C)}</b><small>${C.y} ${C.y===1?'ano':'anos'} a partir de ${C.start}</small></div></div>
        <div class="fi-goals dark">${C.exp.map((e,i)=>`<div class="fg ${C.start+i===w.season?'now':''} ${C.start+i<w.season?'past':''}"><span class="fy">${i+1}º ano<small>${C.start+i}</small></span><b>${e.text}</b></div>`).join('')}</div></div>` : '')(ensureCoachCtr(d))}
      <div class="sec-title">OBJETIVOS DA TEMPORADA ${w.season}</div>
      ${w.goals.map(o=>{ const s = objStatus(d,o); return `<div class="card obj ${s.ok?'ok':''}"><span class="oi">${icon(s.ok?'circle-check':'target')}</span><div style="flex:1"><b>${objText(d,o)}</b><small class="muted">Peso ${'●'.repeat(o.w)} • atual: ${s.cur}</small></div></div>`; }).join('')}
      <p class="hint">Os objetivos são definidos no início de cada temporada conforme a força do elenco, o tamanho do clube e o nível escolhido (${diffOf(d).name}). Cumprir aumenta a confiança; falhar pode custar o cargo.</p>`};
};
function evalObjectives(d, lines){
  const w = d.w, D = diffOf(d); if(!w.goals) return 0;
  let delta = 0;
  w.goals.forEach(o=>{ const s = objStatus(d,o);
    if(s.ok){ delta += o.w*4; lines.push(['circle-check',`Objetivo cumprido: ${objText(d,o)}.`]); }
    else { const near = o.type==='pos' && !o.safe && myPos(d) <= o.n + 2;
      delta -= o.w*(near ? 2 : 5)/D.board; lines.push(['circle-x',`Objetivo não cumprido: ${objText(d,o)}${near?' (ficou perto)':''}.`]); } });
  return Math.round(delta);
}

/* ---------- técnicos: trocas nos rivais, demissão, propostas ---------- */
function coachName(d, teamId){ const w = d.w; w.tc = w.tc || {}; return w.tc[teamId] || (w.tc[teamId] = pick(STAFF_FIRST)+' '+pick(LAST_BR.concat(LAST_INT))); }
function coachRep(d){ const C = d.w.coach || {j:0,v:0}; const wr = C.j ? C.v/C.j : .4; return wr*10 + (d.w.trophies||[]).length*1.5 + Math.min(C.j,120)/40; }
function aiCoachChanges(d){
  const w = d.w; if(!w.round || Math.random() > .3) return;
  const st = standings(d), bottom = st.slice(-4).map(r=>r.t).filter(t=>t.id!==d.clubId);
  const t = pick(bottom); if(!t) return;
  const old = coachName(d, t.id); w.tc[t.id] = pick(STAFF_FIRST)+' '+pick(LAST_BR.concat(LAST_INT));
  logCoach(d, {club:t.name, team:t.id, out:old, inn:w.tc[t.id], why: pick(['Demitido após a sequência ruim','Demitido','Pediu demissão','Saiu em comum acordo'])});
  news(d,'user-x',`${t.name} demite o técnico ${old}. ${w.tc[t.id]} assume o comando.`);
  const P = coachPerf(d);
  if(!t.filler && club(t.id) && t.rep >= myTeam(d).rep && P.ok && P.v > .62 && styleFit(clubStyle(t.id), d.profile.style || 'posse') > 0 && Math.random() < .5) offerJob(d, t.id, `Depois de demitir ${old}, a diretoria procura um técnico com o seu estilo e gostou da sua campanha.`);
}
/* cada clube tem o seu jeito de jogar (sempre o mesmo) e procura técnico que combine com ele */
function clubStyle(id){ return COACH_STYLES[hashStr('estilo|'+id) % COACH_STYLES.length].id; }
const STYLE_NEAR = {ofensivo:['posse','contra'], posse:['ofensivo'], contra:['ofensivo','retranca'], retranca:['contra']};
function styleFit(a, b){ return a===b ? 1 : (STYLE_NEAR[a]||[]).includes(b) ? .5 : 0; }
/* desempenho do técnico como o mercado enxerga: campanha atual (contra o esperado pelo elenco), aproveitamento e títulos */
function coachPerf(d){
  const w = d.w, C = w.coach || {j:0,v:0,e:0};
  if(d.level==='base') return {ok:false, v:0, games:C.j};
  const ownGames = (C.j||0), wr = ownGames ? (C.v + (C.e||0)/3)/ownGames : 0;
  let rel = 0, pos = 0;
  try { const T = standings(d), n = T.length; pos = T.findIndex(r=>r.t.id===d.clubId) + 1;
    const exp = w.league.teams.slice().sort((a,b)=>(b.str||0)-(a.str||0)).findIndex(t=>t.id===d.clubId) + 1;
    rel = (exp - pos)/n; } catch(e){}
  const last = (w.history||[]).slice(-2), past = last.reduce((s,h)=>s + (h.pos<=4 ? .08 : h.pos<=8 ? .03 : h.pos>=15 ? -.06 : 0), 0);
  const tro = Math.min(.3, (w.trophies||[]).length*.07);
  const v = clamp(.35 + rel*1.3 + (wr - .45)*1.1 + past + tro, 0, 1);
  // só avaliam quem já mostrou trabalho: metade do campeonato na temporada ou boa parte da anterior
  const ok = ownGames >= 14 && ((w.round||0) >= 12 || last.length > 0);
  return {ok, v, pos, wr, games: ownGames};
}
function offerJob(d, id, why){
  const c = club(id); if(!c || id===d.clubId || d.w.nextClub || inbox(d).some(m=>m.kind==='job' && m.club===id && !m.done)) return;
  const cs = clubStyle(id), my = d.profile.style || 'posse', sn = x => (COACH_STYLES.find(s=>s.id===x)||{name:x}).name, fit = styleFit(cs, my);
  const P = coachPerf(d);
  addMsg(d,{kind:'job', club:id, icon:'briefcase', from:c.name, tag:'Proposta de emprego',
    text:`O ${esc(c.name)} (${c.league}, ${stars(c.rep)}) quer você como técnico a partir da próxima temporada. ${why || `A diretoria acompanha a sua campanha: ${P.pos ? `${P.pos}º lugar, ` : ''}${Math.round(P.wr*100)}% de aproveitamento em ${P.games} jogos.`} O clube joga no estilo <b>${sn(cs)}</b>${fit===1 ? ', o mesmo seu' : fit ? `, parecido com o seu (${sn(my)})` : ''}. Orçamento: ${moneyM(c.budget/6*diffOf(d).money)}. Na ficha estão o salário, a duração e as metas de cada ano.`, opts:['Abrir ficha','Recusar']});
}
function jobOffers(d){
  const w = d.w, cur = myTeam(d).rep, P = coachPerf(d), my = d.profile.style || 'posse', rep = coachRep(d);
  if(P.ok && P.v > .55 && Math.random() < (P.v - .5)*.08){
    const up = P.v > .85 ? 2 : P.v > .68 ? 1 : 0;
    const pool = CLUBS.filter(c=>c.id!==d.clubId && c.rep >= cur - (up ? 0 : 1) && c.rep <= cur + up);
    // clubes do mesmo estilo procuram muito mais; estilo oposto quase nunca
    const wts = pool.map(c=>.15 + styleFit(clubStyle(c.id), my)*2), tot = wts.reduce((a,b)=>a+b,0);
    let r = Math.random()*tot, ch = null; pool.forEach((c,i)=>{ if(!ch && (r -= wts[i]) <= 0) ch = c; });
    if(ch && (styleFit(clubStyle(ch.id), my) > 0 || Math.random() < .25)) offerJob(d, ch.id);
  }
  if(cfgOf(d).nt && !w.nt && Math.random() < .015 + Math.max(0, rep-6)*.012){
    const nats = Object.keys(NT_STR).filter(k=>k!==(w.ntLeft||''));
    const k = rep > 9 ? pick(nats) : pick(nats.filter(k=>NT_STR[k] < 80));
    if(!inbox(d).some(m=>m.kind==='ntjob' && !m.done)) addMsg(d,{kind:'ntjob', nat:k, icon:'globe', from:`Federação • ${nation(k)[1]}`, tag:'Seleção',
      text:`A seleção ${esc(nation(k)[1])} ${nation(k)[2]} convida você para ser o técnico, acumulando com o clube. Os jogos acontecem nas datas Fifa.`, opts:['Aceitar','Recusar']});
  }
}
/* demissão: confiança muito baixa */
function checkFired(d){
  const w = d.w, D = diffOf(d);
  if(w.fired) return true;
  const lim = 9 * (1/D.board);
  if(w.round >= 6 && w.meters.diretoria < Math.min(14, lim)){ w.fired = true; news(d,'user-x',`${d.profile.name} é demitido do ${myTeam(d).name}.`); save(); return true; }
  return false;
}
SCREENS.fired = () => {
  const d = draft, w = d.w, cur = myTeam(d);
  if(!w.firedOffers){ const pool = shuffle(CLUBS.filter(c=>c.id!==d.clubId && c.rep <= Math.max(1, cur.rep-1) + 1)); w.firedOffers = pool.slice(0,3).map(c=>c.id); save(); }
  return { title:'Demitido', noBack:true, cls:'gridlist',
    html:`<div class="verdict l">${w.resigned ? 'SEM CLUBE' : 'DEMITIDO'}</div>
      <div class="card" style="text-align:center"><p>${w.resigned ? `Você pediu demissão do <b>${esc(cur.name)}</b>.` : `A diretoria do <b>${esc(cur.name)}</b> decidiu encerrar o seu trabalho.`}</p><p class="muted">Sua carreira continua: estes clubes querem você${w.endDone ? ' para a próxima temporada' : ', e a temporada segue de onde parou'}.</p></div>
      <div class="sec-title">PROPOSTAS</div>
      ${w.firedOffers.map(id=>{ const c = club(id); return `<button class="club" data-id="${id}">${crest(c,56)}<div class="info"><div class="nm">${c.flag} ${c.name}</div><div class="lg">${c.league}</div><div class="meta"><span class="stars">${stars(c.rep)}</span></div></div></button>`; }).join('')}`,
    mount(){ $$('.club').forEach(b=>b.onclick=()=>confirmSheet('ASSINAR?',`Você assume o <b>${esc(club(b.dataset.id).name)}</b>${w.endDone ? ' na próxima temporada' : ' e a temporada continua de onde está'}.`,'Assinar',()=>{ switchClub(d, b.dataset.id, true); save(); resetTo(['home','modeMenu','hub']); toast(`Bem-vindo ao ${club(b.dataset.id).name}!`); }, false)); } };
};
/* troca de clube: monta elenco, liga e calendário novos, mantendo a história do técnico */
function switchClub(d, id, now){
  // no meio da temporada: o mundo segue do mesmo dia, com a mesma tabela; só troca o clube que você comanda
  { const w = d.w, k = w && w.leagues && !w.endDone && d.mode==='treinador' && d.level==='principal' && Object.keys(w.leagues).find(k=>w.leagues[k].teams.some(t=>t.id===id));
    if(k) return switchClubMid(d, id, k); }
  const nc = d.w.nextCtr;
  const w = d.w, ended = !!w.endDone, keep = {history:w.history, trophies:w.trophies, clubTro:w.clubTro, coach:w.coach, news:w.news, nt:w.nt, season:w.season, inbox:w.inbox, tc:w.tc, stars:w.stars};
  const old = myTeam(d).name;
  const oldLeagues = w.leagues && w.level!=='base' && d.level==='principal' ? {leagues:w.leagues, pool:w.pool, qual:w.qual} : null;
  d.clubId = id; d.level = 'principal';
  initWorld(d);
  Object.assign(d.w, keep);
  // o mundo continua o mesmo: só muda a liga que você acompanha
  if(oldLeagues){ const k = Object.keys(oldLeagues.leagues).find(k=>oldLeagues.leagues[k].teams.some(t=>t.id===id));
    if(k){ d.w.leagues = oldLeagues.leagues; d.w.pool = oldLeagues.pool; d.w.qual = oldLeagues.qual; d.w.lk = k; wireWorld(d); } } d.w.inbox = (keep.inbox||[]).filter(m=>m.kind==='info' || m.done);
  if(ended){ d.w.season++; d.profile.age++; }
  d.w.coach.since = d.w.season; d.w.fired = false; d.w.firedOffers = null; d.w.nextClub = null;
  d.w.cctr = nc ? {...nc, club:id, start:d.w.season} : null; delete d.w.nextCtr;
  news(d,'briefcase',`${d.profile.name} deixa o ${old} e assume o ${club(id).name}.`);
  logCoach(d, {club:club(id).name, team:id, out:'—', inn:d.profile.name, why:'Novo técnico (você)', me:true});
  setupSeason(d);
}

function switchClubMid(d, id, k){
  const w = d.w, nc = w.nextCtr, old = myTeam(d).name, c = club(id) || teamOf(d, id);
  d.clubId = id; w.lk = k; resetTeamIndex();
  const t = myTeam(d), L = w.league;
  let r = 0; while(L.results && L.results[r]) r++;
  w.round = r;
  w.squad = makeSquad(t.str, c.cc, d.level, id);
  w.youth = Array.from({length:5},()=>genYouth(c.cc));
  w.lineup = {formation: w.lineup ? w.lineup.formation : '4-3-3', style: d.profile.style, slots:[]}; w.lineup.slots = autoLineup(d, w.lineup.formation);
  w.presets = [null,null,null]; w.autoPre = {on:true, i:null};
  w.meters = {elenco:60, torcida:55, diretoria:60};
  const wages = w.squad.reduce((s,p)=>s+pWage(p),0);
  w.tv = Math.round(wages*0.95*1000)/1000; w.money = Math.round(((c.budget||20)/6)*diffOf(d).money*10)/10; w.bud = null;
  w.loanedOut = []; w.precon = []; w.pay = []; w.tsq = {};
  initContracts(d); refreshMarket(d); refreshClubSponsorOffers(d);
  w.press = {pending:false, ctx:'general'};
  if(c.cc!=='br') w.est = null;
  // calendário a partir de hoje: o que já passou fica como passado
  const today = w.date || 0; buildCalendar(d); w.cal.forEach(e=>{ if(e.day < today) e.done = true; }); w.ci = w.cal.findIndex(e=>!e.done);
  w.coach.since = w.season; w.fired = false; w.firedOffers = null; w.nextClub = null; w.resigned = false;
  w.cctr = nc ? {...nc, club:id, start:w.season} : null; delete w.nextCtr;
  w.inbox = (w.inbox||[]).filter(m=>m.kind==='info' || m.done);
  news(d,'briefcase',`${d.profile.name} deixa o ${old} e assume o ${t.name}.`);
  logCoach(d, {club:t.name, team:id, out:'—', inn:d.profile.name, why:'Novo técnico (você)', me:true});
  if(typeof makeObjectives==='function') makeObjectives(d);
}
/* pedir demissão: você sai do clube e escolhe outra proposta (a temporada continua) */
function resignJob(d){
  confirmSheet('PEDIR DEMISSÃO?', `Você deixa o <b>${esc(myTeam(d).name)}</b> agora. Outros clubes vão mandar propostas e a temporada continua de onde está.`, 'Pedir demissão', ()=>{
    const w = d.w; w.fired = true; w.resigned = true; w.firedOffers = null;
    news(d,'user-x',`${d.profile.name} pede demissão do ${myTeam(d).name}.`); save(); resetTo(['home','modeMenu','hub']); });
}
/* ---------- seleções ---------- */
const NT_STR = {BR:86,AR:86,FR:86,ES:85,DE:84,GB:84,PT:83,IT:82,NL:81,UY:79,CO:78,MX:76,US:75,JP:75,NG:73,AO:66};
function takeNationalTeam(d, code){
  const w = d.w; w.nt = {code, since:w.season, v:0, e:0, dr:0, games:[]};
  news(d,'globe',`${d.profile.name} é o novo técnico da seleção ${nation(code)[1]}.`);
  addNtEvents(d);
}
const NT_DAYS = () => [dayIdx(2,24), dayIdx(5,9), dayIdx(8,7), dayIdx(9,12), dayIdx(10,16)];
function addNtEvents(d){
  const w = d.w; if(!w.nt || !w.cal) return;
  const today = w.date||0, cur = w.cal[w.ci];
  NT_DAYS().forEach((day,i)=>{ if(day > today && !w.cal.some(e=>e.type==='nt' && e.day===day)) w.cal.push({type:'nt', k:i, day}); });
  const done = w.cal.slice(0, w.ci), rest = w.cal.slice(w.ci).sort((a,b)=>a.day-b.day || (a===cur?-1:0));
  w.cal = done.concat(rest); w.cal.forEach((e,i)=>e.id=i);
}
function ntWindow(d, k){
  const w = d.w, N = w.nt; if(!N) return null;
  const me = NT_STR[N.code] + Math.min(3, coachRep(d)/4);
  const opps = shuffle(Object.keys(NT_STR).filter(c=>c!==N.code));
  const games = [], tour = k===1;
  const play = (opp, ko) => { let r = quickSim(me, NT_STR[opp]); let pen = null; if(ko && r[0]===r[1]) pen = penalties(me, NT_STR[opp]);
    const win = r[0]>r[1] || (pen && pen[0]>pen[1]); if(r[0]>r[1]) N.v++; else if(r[0]<r[1]) N.dr++; else N.e++;
    const g = {opp, r, pen, label: ko ? ['Quartas','Semifinal','Final'][games.length] : 'Amistoso internacional'}; games.push(g); return win; };
  if(tour){ let alive = true; for(let i=0;i<3 && alive;i++) alive = play(opps[i], true);
    if(alive){ w.trophies = w.trophies||[]; w.trophies.push({comp:'nt', name:`Copa das Nações (${nation(N.code)[1]})`, season:w.season, club:'nt-'+N.code}); news(d,'trophy',`CAMPEÃO! A seleção ${nation(N.code)[1]} vence a Copa das Nações com ${d.profile.name}!`); } }
  else { play(opps[0]); play(opps[1]); }
  N.games = games.concat(N.games).slice(0,20);
  const flag = c => nation(c)[2];
  return `<h3>${icon('globe')} DATA FIFA • ${esc(nation(N.code)[1]).toUpperCase()}</h3>
    ${games.map(g=>`<div class="pair me"><span>${flag(N.code)} ${esc(nation(N.code)[1])}</span><i>${g.r[0]} x ${g.r[1]}${g.pen?` <small>(${g.pen[0]}-${g.pen[1]} pên.)</small>`:''}</i><span>${esc(nation(g.opp)[1])} ${flag(g.opp)}</span></div><small class="muted">${g.label}</small>`).join('')}
    <button class="btn-next" style="width:100%;margin-top:14px" data-close>Continuar</button>`;
}
SCREENS.nt = () => {
  const d = draft, w = d.w, N = w.nt;
  if(!N) return { title:'Seleção', html:`<p class="empty">Você não comanda nenhuma seleção.${cfgOf(d).nt?' Convites chegam pelas mensagens quando seu trabalho chamar atenção.':''}</p>` };
  const n = nation(N.code);
  return { title:'Seleção', cls:'gridlist',
    html:`<div class="card" style="text-align:center"><div style="font-size:54px">${n[2]}</div><b>${esc(n[1])}</b><p class="muted">Técnico desde ${N.since} • força ${NT_STR[N.code]}</p>
      <div class="kpis"><div><small>Vitórias</small><b>${N.v}</b></div><div><small>Empates</small><b>${N.e}</b></div><div><small>Derrotas</small><b>${N.dr}</b></div></div></div>
      <div class="sec-title">ÚLTIMOS JOGOS</div>
      ${N.games.length ? N.games.map(g=>`<div class="pair me"><span>${n[2]} ${esc(n[1])}</span><i>${g.r[0]} x ${g.r[1]}</i><span>${esc(nation(g.opp)[1])} ${nation(g.opp)[2]}</span></div><small class="muted">${g.label}</small>`).join('') : '<p class="empty">Os jogos acontecem nas datas Fifa (mar, jun, set, out e nov).</p>'}
      <button class="link-danger" id="quit">Deixar a seleção</button>`,
    mount(){ $('#quit').onclick=()=>confirmSheet('DEIXAR A SELEÇÃO?','Você deixa o cargo na federação.','Deixar',()=>{ w.ntLeft = N.code; w.nt = null; w.cal = w.cal.filter((e,i)=>e.type!=='nt' || i < w.ci); w.cal.forEach((e,i)=>e.id=i); news(d,'globe','Você deixou o comando da seleção.'); save(); back(); }); } };
};

/* ---------- estaduais (Brasil) ---------- */
const ESTADUAL = {gua:'Campeonato Carioca', pau:'Campeonato Paulista', pam:'Campeonato Gaúcho', mir:'Campeonato Mineiro', bat:'Campeonato Baiano', ldn:'Campeonato Pernambucano', sec:'Campeonato Cearense'};
function makeEstadual(d){
  const me = myTeam(d), used = new Set(CLUBS.map(c=>c.name));
  const teams = [];
  for(let i=0;i<7;i++){ const t = makeFiller('br', clamp(Math.round(rnd(1, Math.max(2, me.rep-.5))),1,4), used); t.str = baseStr(t.rep, 'principal') + diffOf(d).rival; teams.push(t); }
  const ids = shuffle([d.clubId, ...teams.map(t=>t.id)]);
  return {id:'est', name: ESTADUAL[d.clubId] || 'Campeonato Estadual', teams, fixtures: roundRobin(ids).slice(0,7), results:[], final:{pair:null, res:null}, champion:null};
}
function estStandings(d){
  const E = d.w.est, rows = {}, ids = [d.clubId, ...E.teams.map(t=>t.id)];
  ids.forEach(id=>rows[id]={t:teamOf(d,id), j:0,v:0,e:0,dr:0,gp:0,gc:0,pts:0});
  E.results.forEach((res,r)=>res && res.forEach((sc,i)=>{ if(!sc) return; const [h,a] = E.fixtures[r][i], H=rows[h], A=rows[a];
    H.j++;A.j++;H.gp+=sc[0];H.gc+=sc[1];A.gp+=sc[1];A.gc+=sc[0];
    if(sc[0]>sc[1]){H.v++;A.dr++;H.pts+=3;} else if(sc[0]<sc[1]){A.v++;H.dr++;A.pts+=3;} else {H.e++;A.e++;H.pts++;A.pts++;} }));
  return Object.values(rows).sort((x,y)=>y.pts-x.pts || (y.gp-y.gc)-(x.gp-x.gc) || y.gp-x.gp);
}
function estFinalPair(d){
  const E = d.w.est; if(E.final.pair) return E.final.pair;
  const st = estStandings(d), pair = [st[0].t.id, st[1].t.id];
  if(E.results.filter(Boolean).length >= E.fixtures.length) E.final.pair = pair;   // só fixa com a fase de grupos encerrada
  return pair;
}
function estFixture(d, e){
  const E = d.w.est;
  if(e.k==='f'){ const p = estFinalPair(d), home = p[0]===d.clubId; return {home, opp:teamOf(d, home?p[1]:p[0]), comp:'est', compName:E.name, label:'Final', cup:true, est:true}; }
  const games = E.fixtures[e.r], i = games.findIndex(g=>g.includes(d.clubId)), g = games[i], home = g[0]===d.clubId;
  return {i, r:e.r, home, opp:teamOf(d, home?g[1]:g[0]), comp:'est', compName:E.name, label:`Rodada ${e.r+1}`, est:true};
}
function finishEst(d, M, score, pen, extra={}){
  const w = d.w, E = w.est, e = curEvent(d);
  const gf = M.home?score[0]:score[1], ga = M.home?score[1]:score[0];
  if(e.k==='f'){
    E.final.res = {g:score, pen};
    const p = E.final.pair, homeWin = score[0]>score[1] || (score[0]===score[1] && pen && pen[0]>pen[1]);
    E.champion = homeWin ? p[0] : p[1];
    creditMatch(d,'est',p,score,extra.goals);
    if(E.champion===d.clubId) winTrophy(d,'est',E.name); else news(d,'trophy',`${teamOf(d,E.champion).name} é campeão do ${E.name}.`);
  } else {
    const pre = othersByIndex(extra.others);
    E.results[e.r] = E.fixtures[e.r].map((g,i)=>{
      if(g.includes(d.clubId)) { creditMatch(d,'est',g,score,extra.goals); return score; }
      if(pre[i]){ const o = pre[i]; creditMatch(d,'est',g,o.final,o.goals.map(x=>({t:g[x.s], n:x.n}))); return o.final; }
      const r = quickSim(teamOf(d,g[0]).str, teamOf(d,g[1]).str); creditMatch(d,'est',g,r); return r; });
  }
  const outcome = gf>ga ? 'win' : gf<ga ? 'loss' : (pen ? ((M.home?pen[0]>pen[1]:pen[1]>pen[0])?'win':'loss') : 'draw');
  postMatch(d, outcome, M.home, extra, gf, ga);
  closeEvent(d); save();
}
function simEstFinal(d){
  const E = d.w.est, p = estFinalPair(d), r = cupResult(teamOf(d,p[0]).str+2, teamOf(d,p[1]).str);
  E.final.res = r; E.champion = (r.g[0]>r.g[1] || (r.pen && r.pen[0]>r.pen[1])) ? p[0] : p[1]; creditMatch(d,'est',p,r.g);
  news(d,'trophy',`${teamOf(d,E.champion).name} é campeão do ${E.name}.`);
  return `<h3>${icon('map-pin')} FINAL • ${esc(E.name).toUpperCase()}</h3><div class="pair"><span>${esc(teamOf(d,p[0]).name)}</span><i>${resTxt(r)}</i><span>${esc(teamOf(d,p[1]).name)}</span></div>
    <p class="muted" style="margin-top:10px">${icon('trophy')} Campeão: <b>${esc(teamOf(d,E.champion).name)}</b></p><button class="btn-next" style="width:100%;margin-top:14px" data-close>Continuar</button>`;
}

/* ---------- coletiva pós-jogo com perguntas do jogo ---------- */
function postPressQuestions(d, F){
  const opp = F.opp, sc = `${F.gf} x ${F.ga}`, qs = [];
  const eff = (e,t,di,mor) => ({elenco:e, torcida:t, diretoria:di, ...(mor?{mor}:{})});
  if(F.gf > F.ga) qs.push({q:`Vitória por ${sc} sobre o ${opp}. O que funcionou hoje?`, a:[
    ['O grupo merece todo o crédito, foi uma vitória coletiva.', eff(4,2,1)], ['Acertamos na estratégia, o plano de jogo funcionou.', eff(1,2,3)], ['Ainda dá para melhorar muito, não estou satisfeito.', eff(-2,1,2)]]});
  else if(F.gf < F.ga) qs.push({q:`Derrota por ${sc} para o ${opp}. Qual a explicação?`, a:[
    ['A responsabilidade é minha, vou corrigir.', eff(3,1,-1)], ['Faltou entrega de alguns jogadores.', eff(-5,2,1)], ['A arbitragem pesou no resultado.', eff(1,3,-2)]]});
  else qs.push({q:`Empate em ${sc} com o ${opp}. Ponto ganho ou dois perdidos?`, a:[
    ['Ponto importante, o time competiu bem.', eff(2,-1,0)], ['Dois pontos perdidos, tínhamos que vencer.', eff(-1,2,1)], ['Faz parte, agora é pensar no próximo jogo.', eff(1,0,1)]]});
  if(F.star) qs.push({q:`${F.star.name} ${F.star.goals>1?`marcou ${F.star.goals} vezes`:F.star.goals?'deixou o dele':'foi o destaque'}. Como você avalia a atuação dele?`, a:[
    ['Atuação de craque, ele é fundamental para nós.', eff(2,2,0,{id:F.star.id, v:8})], ['Fez o trabalho dele, como todos.', eff(1,0,0,{id:F.star.id, v:2})], ['Pode render ainda mais.', eff(-1,0,1,{id:F.star.id, v:-6})]]});
  if(F.red) qs.push({q:`A expulsão de ${F.red.name} atrapalhou o time?`, a:[
    ['Ele vai conversar comigo, isso não pode acontecer.', eff(-1,1,2,{id:F.red.id, v:-8})], ['Lance normal de jogo, ele tem meu apoio.', eff(3,-1,-1,{id:F.red.id, v:6})], ['Prefiro não comentar arbitragem.', eff(0,0,0)]]});
  qs.push(F.pos ? {q:`O time está em ${F.pos}º na liga. Dá para brigar por mais?`, a:[
    ['Vamos lutar até o fim por algo grande.', eff(2,3,-1)], ['É jogo a jogo, sem prometer nada.', eff(1,0,2)], ['Precisamos de reforços para isso.', eff(-2,1,-3)]]}
    : pick(PRESS.general));
  return qs.slice(0,3);
}

/* bônus por desempenho conforme a posição: atacante ganha por gol, meia por assistência, defensor e goleiro por jogo sem sofrer gol */
const BONUS_KIND = {g:{n:'Por gol', s:'por gol', ask:'ganhar por gol marcado'}, a:{n:'Por assistência', s:'por assistência', ask:'ganhar por assistência'}, cs:{n:'Por jogo sem sofrer gol', s:'por jogo sem sofrer gol', ask:'ganhar por jogo sem sofrer gol'}};
const bonusKind = p => { const r = (p && p.pos) || 'MC'; return ['ATA','SA','PD','PE','CA'].includes(r) ? 'g' : ['MEI','MC','ME','MD'].includes(r) ? 'a' : 'cs'; };
const bonusOf = (p, c) => BONUS_KIND[(c && c.bKind) || bonusKind(p)];
/* bônus de contrato: por jogo (produtividade) e pelo objetivo da posição */
function payBonuses(d, M){
  let tot = 0; const oi = M.home ? 1 : 0, conceded = (M.sc||[0,0])[M.home ? 1 : 0];
  M.played.forEach(id=>{ const p = pById(d,id); if(!p || !p.ctr) return; const k = p.ctr.bKind || bonusKind(p), st = (M.pst||{})[id] || {};
    const n = k==='g' ? (M.goalsBy[id]||0) : k==='a' ? (st.as||0) : (conceded===0 ? 1 : 0);
    tot += (p.ctr.bApp||0) + (p.ctr.bGoal||0)*n; });
  if(tot > 0){ d.w.money -= tot; d.w.lastBonus = tot; }
}
/* título: bônus de quem tem cláusula */
function payTitleBonus(d){ let tot = 0; d.w.squad.forEach(p=>{ if(p.ctr && p.ctr.bTitle) tot += p.ctr.bTitle; }); if(tot){ d.w.money -= tot; news(d,'coins',`Bônus por título pagos ao elenco: ${moneyM(tot)}.`); } }
function pressFacts(d, M, gf, ga){
  const top = Object.entries(M.goalsBy||{}).sort((a,b)=>b[1]-a[1])[0];
  const best = top ? pById(d, top[0]) : null;
  const rat = Object.entries(M.ratings||{}).sort((a,b)=>b[1]-a[1])[0], rp = rat ? pById(d, rat[0]) : null;
  const red = M.sentOff && [...M.sentOff][0] ? pById(d, [...M.sentOff][0]) : null;
  const star = best ? {id:best.id, name:best.name, goals:top[1]} : rp ? {id:rp.id, name:rp.name, goals:0} : null;
  d.w.press = {pending:true, ctx: gf>ga?'win':gf<ga?'loss':'draw', facts:{gf, ga, opp:M.opp.name, star, red: red ? {id:red.id, name:red.name} : null, pos: M.comp==='liga' && d.w.round>=3 ? myPos(d) : null}};
}

/* ---------- virada de temporada ---------- */
function careerSeasonEnd(d, lines){
  const w = d.w;
  const ob = evalObjectives(d, lines);
  w.meters.diretoria = clamp(w.meters.diretoria + ob, 0, 100);
  // promessa de brigar por títulos: cobrada no fim da temporada
  { const pos = w.round ? myPos(d) : 99, tit = (w.trophies||[]).some(t=>t.season===w.season && t.comp!=='award');
    w.squad.forEach(p=>{ if(!p.ctr || p.ctr.promTit !== w.season) return;
      const k = p.ctr.prom || 'tit', ok = k==='tit' ? (pos <= 4 || tit) : k==='cont' ? (pos <= 6 || tit) : k==='start' ? (p.apps||0) >= Math.max(1, (w.round||1)*.55) : true;
      if(k==='proj'){ p.mor = clamp((p.mor??70) + 3, 0, 100); return; }
      if(ok){ p.mor = clamp((p.mor??70) + 6, 0, 100); }
      else { p.mor = clamp((p.mor??70) - 18, 0, 100); lines.push(['frown',`${p.name} cobra a promessa: ${PROM_TXT[k]} não foi cumprido.`]); } }); }
  if(w.meters.diretoria < 15 && !w.nextClub){ w.fired = true; lines.push(['user-x','A diretoria decidiu não renovar com você. Hora de procurar outro clube.']); }
  else { const C = ensureCoachCtr(d); if(C && ctrUntil(C) <= w.season && !w.nextClub){ w.fired = true; lines.push(['file-x','Seu contrato terminou e não foi renovado. Hora de procurar outro clube.']); } }
  w.squad.filter(p=>p.ctr && !p.loanIn && p.ctr.y<=1 && p.leaving).forEach(p=>lines.push(['file-signature',`${p.name} sai de graça: contrato encerrado.`]));
  return ob;
}
/* fim do contrato em texto (6 meses termina em junho ou dezembro) */
const ctrEnd = (d, c) => !c ? '—' : c.y < 1 ? (c.endMid ? `jun/${d.w.season}` : `dez/${d.w.season}`) : `${d.w.season + c.y - 1}`;
const yrsName = y => y < 1 ? '6 meses' : `${y} ${y===1 ? 'ano' : 'anos'}`;
/* empréstimo por tempo: 6 meses, 1 ano ou 2 anos (contado em "meias temporadas": a virada de julho e a de fim de ano) */
const LOAN_LENS = [[1,'6 meses'],[2,'1 ano'],[4,'2 anos']];
const loanLenName = h => (LOAN_LENS.find(x=>x[0]===h) || [0,'1 ano'])[1];
const loanFeeF = h => ({1:.6, 2:1, 4:1.7})[h] || 1;
function loanUntilTxt(d, h){ const w = d.w, mid = (w.date||0) >= dayIdx(7,1); let n = h || 2, s = w.season, half = mid ? 'end' : 'mid';
  while(--n > 0){ if(half==='mid') half = 'end'; else { half = 'mid'; s++; } }
  return half==='mid' ? `até jun/${s}` : `até o fim de ${s}`; }
/* virada de meio de temporada (1º de julho): empréstimos de 6 meses terminam */
function loanHalfTurn(d, end){
  const w = d.w;
  w.squad.slice().forEach(p=>{ const L = p.loanIn; if(!L || L.halves==null) return; L.halves--;
    if(L.halves > 0) return; if(end) return;                                  // no fim de temporada quem decide é a virada do ano
    if(L.type==='mand' || (L.type==='opt' && L.bought)){ w.money -= L.buy; spendTransfer(d, L.buy); delete L.share; news(d,'pen-line',`${p.name} fica em definitivo: ${moneyM(L.buy)} pagos ao ${L.from}.`); delete p.loanIn; p.ctr.y = 3; }
    else { removeFromSquad(d, p); news(d,'repeat',`${p.name} volta ao ${L.from}: fim do empréstimo de ${loanLenName(L.len)}.`); } });
  w.loanedOut = (w.loanedOut||[]).filter(x=>{ if(x.halves==null) return true; x.halves--; if(x.halves > 0 || end) return true;
    const bought = x.type==='mand' || (x.type==='opt' && Math.random() < .5);
    if(bought){ w.money += x.buy; news(d,'coins',`${x.to} compra ${x.p.name} em definitivo por ${moneyM(x.buy)}.`); }
    else { x.p.energy = 100; w.squad.push(x.p); news(d,'repeat',`${x.p.name} volta do empréstimo ao ${x.to}.`); }
    return false; });
}
/* contratos, empréstimos de ida e volta */
function careerNewSeason(d){
  const w = d.w;
  // empréstimos que chegaram
  loanHalfTurn(d, true);
  w.squad.slice().forEach(p=>{ if(!p.loanIn) return; const L = p.loanIn;
    if(L.halves != null && L.halves > 0){ p.age++; return; }                // empréstimo longo: segue no clube
    if(L.type==='mand' || (L.type==='opt' && L.bought)){ w.money -= L.buy; spendTransfer(d, L.buy); delete L.share; news(d,'pen-line',`${p.name} fica em definitivo: ${moneyM(L.buy)} pagos ao ${L.from}.`); delete p.loanIn; p.ctr.y = 3; }
    else { removeFromSquad(d, p); news(d,'repeat',`${p.name} volta ao ${L.from} após o empréstimo.`); } });
  // emprestados que voltam (ou são comprados)
  const stay = (w.loanedOut||[]).filter(x=>x.halves != null && x.halves > 0); stay.forEach(x=>{ x.p.age++; });
  (w.loanedOut||[]).filter(x=>!stay.includes(x)).forEach(x=>{ const bought = x.type==='mand' || (x.type==='opt' && Math.random() < .5);
    if(bought){ w.money += x.buy; news(d,'coins',`${x.to} compra ${x.p.name} em definitivo por ${moneyM(x.buy)}.`); }
    else { x.p.age++; x.p.energy = 100; if(x.p.age<=23) setOvr(x.p, Math.min(x.p.pot, x.p.ovr + randi(1,4))); else ageAttrs(x.p); w.squad.push(x.p); news(d,'repeat',`${x.p.name} volta do empréstimo ao ${x.to}.`); } });
  w.loanedOut = stay;
  // contratos
  w.squad.slice().forEach(p=>{ if(!p.ctr || p.loanIn) return; p.ctr.y--;
    if(p.ctr.y<=0){ if(p.leaving || (w.squad.length > 20 && Math.random() < .4)){ removeFromSquad(d, p); news(d,'user-x',`${p.name} deixa o clube com o fim do contrato.`); }
      else { p.ctr.y = 1; p.ctr.wage = Math.round(pWage(p)*1.1*1000)/1000; news(d,'file-signature',`${p.name} renova por 1 ano com aumento.`); } }
    delete p.leaving; delete p.renewAsked; p.mApps = 0; });
  w.squad.forEach(p=>{ if(!p.ctr){ p.ctr = {y:3, wage:Math.round(pWage(p)*1000)/1000, role:expectedRole(d,p), bGoal:0, bApp:0, bTitle:0}; p.mor = p.mor ?? 70; } });
  arrivePrecontracts(d);
  inbox(d).forEach(m=>{ if(!m.done && ['offer','minutes','position','sale','renew','loanopt'].includes(m.kind)) m.done = 'Expirou.'; });
  w.mGames = 0;
}
/* avisos durante o ano: renovação e opção de compra */
function careerReminders(d){
  const w = d.w, day = w.date||0;
  if(day < dayIdx(7,1)) return;
  w.squad.forEach(p=>{
    if(p.ctr && !p.loanIn && p.ctr.y<=1 && !p.renewAsked && !p.leaving){ p.renewAsked = true;
      addMsg(d,{kind:'renew', pid:p.id, icon:'file-signature', from:p.name, tag:'Contrato',
        text:`Meu contrato termina no fim da temporada. Vamos conversar sobre a renovação? (${p.pos}, ${p.ovr}, ${p.age} anos)`, opts:['Negociar renovação','Deixar sair']}); }
    if(p.loanIn && p.loanIn.type==='opt' && !p.loanIn.asked && day >= dayIdx(9,1)){ p.loanIn.asked = true;
      addMsg(d,{kind:'loanopt', pid:p.id, icon:'repeat', from:p.loanIn.from, tag:'Opção de compra',
        text:`Vai exercer a opção de compra de ${esc(p.name)} por <b>${moneyM(p.loanIn.buy)}</b>?`, opts:['Comprar agora','Devolver no fim da temporada']}); }
  });
}

/* ---------- registros de movimentação ---------- */
function logTransfer(d, t){ const w = d.w; (w.tlog = w.tlog || []).unshift({...t, s:w.season, date:w.date||0}); w.tlog = w.tlog.slice(0,80); }
function logCoach(d, c){ const w = d.w; (w.clog = w.clog || []).unshift({...c, s:w.season, date:w.date||0}); w.clog = w.clog.slice(0,40); }
/* negócios entre outros clubes durante a janela */
function aiTransfers(d){
  const w = d.w; if(!w.window || !w.market || w.market.length < 10) return;
  const n = Math.random() < .5 ? 1 : Math.random() < .6 ? 2 : 0;
  const clubs = w.league.teams.filter(t=>t.id!==d.clubId).concat(CLUBS.filter(c=>c.id!==d.clubId));
  for(let i=0;i<n;i++){
    const p = pick(w.market), to = pick(clubs.filter(c=>c.name!==p.from)); if(!to) continue;
    const kind = p.cy===1 && Math.random()<.3 ? 'livre' : Math.random()<.2 ? 'empréstimo' : 'compra';
    const fee = kind==='compra' ? Math.round(p.ask*rnd(.85,1.15)*100)/100 : 0;
    logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from:p.from, to:to.name, fee, kind});
    w.market = w.market.filter(x=>x!==p);
    if(p.ovr >= myTeam(d).str + 4) news(d,'arrow-left-right',`${to.name} contrata ${p.name} (${p.pos}, ${p.ovr}) do ${p.from}${fee?` por ${moneyM(fee)}`:''}.`);
  }
}
/* chegada dos pré-contratados na virada da temporada */
function arrivePrecontracts(d){
  const w = d.w; (w.precon||[]).forEach(p=>{ const from = p.joinFrom; delete p.joinFrom; delete p.cy; p.age++; ageAttrs(p); joinHist(d, p, from); w.squad.push(p); news(d,'file-signature',`${p.name} se apresenta: chega do ${from} pelo pré-contrato.`); });
  w.precon = [];
}

/* ---------- aba de contratos do elenco ---------- */
function monthsLeft(d, p){ const m = dateOf(d.w.season, d.w.date||0).getMonth(); if(p.ctr.y < 1) return Math.max(1, (p.ctr.endMid ? 6 : 12) - m); return Math.max(1, (p.ctr.y-1)*12 + (12-m)); }
function contractsScreen(d){
  const w = d.w, list = w.squad.slice().sort(bySquadOrder);
  const ending = w.squad.filter(p=>!p.loanIn && p.ctr.y<=1).length, prod = w.squad.filter(p=>p.ctr && p.ctr.type==='prod').length;
  return { title:'Elenco', cls:'gridlist',
    html:`<div class="seg" id="sqt" style="margin-bottom:12px"><button data-t="jog">${icon('users')} <span>Jogadores</span></button><button data-t="ctr" class="sel">${icon('file-signature')} <span>Contratos</span></button></div>
      <div class="kpis card" style="margin-bottom:12px"><div><small>Folha/mês</small><b>${moneyM(w.squad.reduce((t,p)=>t+wageOf(p),0))}</b></div><div><small>Terminam em ${w.season}</small><b class="${ending?'neg':''}">${ending}</b></div><div><small>Produtividade</small><b>${prod}</b></div></div>
      ${list.map(p=>{ const c = p.ctr||{}, end = p.loanIn ? 'Emprestado' : `até ${ctrEnd(d, c)}`;
        return `<button class="prow crow" data-id="${p.id}">${posBadge(p.pos)}<div class="pi"><b>${esc(p.name)}${!p.loanIn && c.y<=1?`<span class="st endc">${p.leaving?'VAI SAIR':'TERMINA'}</span>`:''}</b>
          <small>${end} • ${c.type==='prod'?'Produtividade':'Fixo'} • ${roleName(c.role)}</small></div>
          <div class="cw"><b>${moneyM(wageOf(p))}</b><small>/mês</small></div></button>`; }).join('')}
      ${(w.precon||[]).length?`<div class="sec-title">Chegam em ${w.season+1}</div>${w.precon.map(p=>`<div class="prow">${posBadge(p.pos)}<div class="pi"><b>${esc(p.name)}</b><small>Pré-contrato • ${moneyM(wageOf(p))}/mês • ${roleName(p.ctr.role)}</small></div><div class="ovr">${p.ovr}</div></div>`).join('')}`:''}`,
    mount(){
      $$('#sqt [data-t]').forEach(b=>b.onclick=()=>{ d._sq = b.dataset.t; refresh(); });
      $$('.crow').forEach(b=>b.onclick=()=>contractSheet(d, pById(d, b.dataset.id)));
    } };
}
function contractSheet(d, p){
  const w = d.w, c = p.ctr || {}, ml = p.loanIn ? 0 : monthsLeft(d, p), fine = Math.round(wageOf(p)*ml*.5*1000)/1000;
  const row = (k, v) => `<div><small>${k}</small><b>${v}</b></div>`;
  sheet(`<div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">${posBadge(p.pos)}<div style="flex:1;min-width:0"><h3 style="margin:0">${esc(p.name)}</h3><div class="muted">${p.age} anos • geral ${p.ovr} • moral ${Math.round(p.mor??70)}</div></div></div>
    <div class="card cinfo">${row('Tipo', p.loanIn?'Empréstimo':c.type==='prod'?'Produtividade':'Fixo')}${row('Válido', p.loanIn?`até o fim de ${w.season}`:`até ${ctrEnd(d, c)}`)}${row(c.type==='prod'?'Base/mês':'Salário/mês', moneyM(wageOf(p)))}
      ${row('Função', roleName(c.role))}${row('Por jogo', c.bApp?moneyM(c.bApp):'—')}${row(bonusOf(p, c).n, c.bGoal?moneyM(c.bGoal):'—')}${row('Por título', c.bTitle?moneyM(c.bTitle):'—')}${row('Restam', p.loanIn?'—':`${ml} ${ml===1?'mês':'meses'}`)}${row('Multa rescisória', p.loanIn?'—':moneyM(fine))}</div>
    ${p.leaving?`<p class="banwarn">${icon('user-x')} Ele já avisou que sai no fim do contrato. Uma renovação ainda pode mudar isso.</p>`:''}
    ${p.loanIn ? `<p class="muted">Contrato com o ${esc(p.loanIn.from)}. Não pode ser renovado nem rescindido por você.</p><button class="btn-ghost" style="width:100%;margin-top:12px" data-close>Fechar</button>`
    : `<div class="pacts" style="margin-top:12px">
        <button class="pact" data-a="renew">${icon('file-signature')}<span>Renovar</span></button>
        <button class="pact" data-a="role">${icon('shirt')}<span>Mudar função</span></button>
        <button class="pact" data-a="list">${icon('tag')}<span>${p.listed?'Lista (editar)':'Pôr na lista'}</span></button>
        <button class="pact danger" data-a="cut">${icon('file-x')}<span>Rescindir</span></button></div>
      <button class="btn-ghost" style="width:100%;margin-top:10px" data-close>Fechar</button>`}`,
  (bg, close)=>{
    bg.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);
    bg.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{ close(); const a = b.dataset.a;
      if(a==='renew') negotiate(d, p, {renew:true, onDone:()=>{ delete p.leaving; news(d,'file-signature',`${p.name} renova até ${ctrEnd(d, p.ctr)}.`); save(); refresh(); toast('Contrato renovado'); }, onFail:()=>{ save(); refresh(); }});
      else if(a==='list') listSheet(d, p);
      else if(a==='role') sheet(`<h3>Função de ${esc(p.name.split(' ')[0])}</h3><p class="muted">Rebaixar a função de um jogador derruba a moral dele; promover anima.</p>
          <div class="pk-grid" style="margin-top:10px">${CROLES.map(r=>`<button class="pk-o ${c.role===r.id?'sel':''}" data-r="${r.id}"><span><b>${r.name}</b><br><small class="muted">${r.desc}</small></span></button>`).join('')}</div>`,
        (bg2, close2)=>bg2.querySelectorAll('[data-r]').forEach(x=>x.onclick=()=>{ close2(); const rk = id=>(CROLES.find(r=>r.id===id)||{rank:2}).rank, dr = rk(x.dataset.r) - rk(c.role);
          c.role = x.dataset.r; p.mor = clamp((p.mor??70) + (dr>0 ? 8 : dr<0 ? -12 : 0), 0, 100); save(); refresh(); toast(`Nova função: ${roleName(c.role)}`); }));
      else confirmSheet('RESCINDIR CONTRATO?', `${esc(p.name)} deixa o clube agora. O clube paga <b>${moneyM(fine)}</b> de multa (metade dos ${ml} meses de salário que faltam).`, 'Rescindir', ()=>{
        if(w.squad.length<=16){ toast('Elenco mínimo é de 16 jogadores'); return; }
        w.money -= fine; removeFromSquad(d, p);
        logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from:myTeam(d).name, to:'Sem clube', fee:0, kind:'rescisão'});
        news(d,'file-x',`${p.name} tem o contrato rescindido. Multa de ${moneyM(fine)}.`);
        w.meters.elenco = clamp(w.meters.elenco-1,0,100); save(); refresh(); toast('Contrato rescindido'); });
    });
  });
}

/* ---------- fichas de inscrição: campos, foto e assinaturas animadas ---------- */
const ff = (label, value, cls='') => `<div class="ff ${cls}"><small>${label}</small><b>${value}</b></div>`;
function fichaHead(title, sub){
  const prot = String(Date.now()).slice(-7);
  return `<div class="fi-head"><div class="fi-seal">${icon('shield-check')}</div><div class="fi-ht"><small>Confederação de Futebol • ${esc(sub)}</small><b>${esc(title)}</b></div><div class="fi-prot"><small>Protocolo</small><b>${prot}</b></div></div>`;
}
const sigRow = (a, b) => `<div class="fi-sigs"><div class="sig" data-sig="0"><div class="sig-in"></div><small>${a}</small></div><div class="sig" data-sig="1"><div class="sig-in"></div><small>${b}</small></div><div class="fi-stamp"></div></div>`;
function clubByName(d, name){ return (d.w.league.teams||[]).find(t=>t.name===name) || CLUBS.find(c=>c.name===name) || (d.w.est && d.w.est.teams.find(t=>t.name===name)) || null; }
function presidentOf(d, club){ let h = 0; for(const ch of club) h = (h*31 + ch.charCodeAt(0)) >>> 0; return `${STAFF_FIRST[h % STAFF_FIRST.length]} ${LAST_BR[(h>>>5) % LAST_BR.length]}`; }
/* dados estáveis do jogador (mesmo id = mesma aparência, perna e altura) */
function hashId(s){ let h = 2166136261; for(const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; }
function playerInfo(p){ const h = hashId(p.id); const foot = h % 100 < 70 ? 'Direita' : h % 100 < 93 ? 'Esquerda' : 'Ambas';
  const base = p.pos==='GOL' ? 188 : p.pos==='ZAG' ? 185 : ['PD','PE','MEI','LD','LE'].includes(p.pos) ? 174 : 179;
  return {foot, height: `${((base + (h>>>8)%11 - 5)/100).toFixed(2).replace('.',',')} m`}; }
function lookFor(p){ const h = hashId(p.id), afro = ['ng','ao','br','us','fr','gb'].includes((p.nat||'').toLowerCase());
  const skin = afro ? SKINS[2 + (h % 4)] : SKINS[h % 3];
  return {skin, hair: HAIRS[(h>>>3) % HAIRS.length][0], hairColor: HAIR_COLORS[(h>>>6) % 5], beard: BEARDS[(h>>>9) % BEARDS.length][0], outfit:'terno', glasses:'nao', number: 2 + (h>>>12) % 28}; }
/* miniatura do jogador (rosto e camisa do clube) para as telas de escalação */
const _miniCache = new Map();
function miniAv(p, club){ if(!p) return ''; const c = club || {}, k = p.id + '|' + (c.c1||'') + (c.c2||'');
  if(!_miniCache.has(k)){ const L = lookFor(p); L.number = ''; _miniCache.set(k, avatar(L, 'jogador', {c1: c.c1 || '#1d4ed8', c2: c.c2 || '#fff'})); }
  return _miniCache.get(k); }
/* assinatura "à mão": cada nome ganha um estilo de traço próprio (laçada, angulosa, inicial grande ou rubrica rápida) */
function sigPath(name, force){
  let seed = hashId(name); const r = ()=>((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
  const words = name.split(' ').filter(Boolean), style = force ?? (hashId(name+'s') % 4), f = v => v.toFixed(1);
  let d = '', w = 0;
  if(style===0){            // cursiva com laçadas
    d = 'M6 30'; w = 6;
    words.slice(0,2).forEach((wd, wi)=>{ d += ` c2 -24 14 -26 9 -2`; w += 9;
      for(const ch of wd.slice(1,7)){ const hh = 5+r()*9, wv = 4+r()*4; d += ` q${f(wv/2)} ${f(-hh)} ${f(wv)} 0`; w += wv; if(r()<.3){ d += ' c3 6 -3 6 1 0'; w += 1; } }
      if(wi===0){ d += ' q6 8 12 -2'; w += 12; } });
    d += ` q16 9 ${f(30+r()*14)} -9`; w += 44;
  } else if(style===1){     // angulosa, em ziguezague apertado, com traço por cima
    d = 'M6 30'; w = 6;
    words.slice(0,2).forEach((wd, wi)=>{ d += ` l4 -18 l3 22`; w += 7;
      for(const ch of wd.slice(1,6)){ const a = 3+r()*3, hh = 6+r()*10; d += ` l${f(a)} ${f(-hh)} l${f(a)} ${f(hh)}`; w += 2*a; }
      if(wi===0){ d += ' m8 0'; w += 8; } });
    d += ` M4 36 l${Math.round(w*.85)} -6`; w += 6;
  } else if(style===2){     // inicial enorme e o resto pequeno, com risco embaixo
    d = 'M10 34 c-6 -30 22 -36 14 -6 c-4 10 -14 8 -10 -2'; w = 26;
    const rest = words.map(x=>x[0]).join('') + (words[words.length-1]||'').slice(1,6);
    for(const ch of rest){ const hh = 3+r()*5, wv = 3+r()*2.5; d += ` q${f(wv/2)} ${f(-hh)} ${f(wv)} ${f(r()*2-1)}`; w += wv; }
    d += ` M8 40 q${Math.round(w*.5)} 6 ${Math.round(w)} -4`; w += 10;
  } else {                  // rubrica rápida e inclinada
    d = 'M8 34'; w = 8;
    for(let k=0;k<Math.min(8, name.length);k++){ const hh = 10+r()*14, wv = 6+r()*6; d += ` c${f(wv*.2)} ${f(-hh)} ${f(wv*.9)} ${f(-hh)} ${f(wv)} ${f(-hh*.1)} s${f(-wv*.6)} ${f(hh*.9)} ${f(wv*.2)} ${f(hh*.9)}`; w += wv*1.2; }
    d += ` c10 -4 ${f(w*.3)} -12 ${f(w*.25)} -16`; w += 12;
  }
  return {d, w};
}
function signInto(box, name, force){
  return new Promise(res=>{
    const {d, w} = sigPath(name, force);
    const ink = ['#1d3a8a','#14201a','#2b2f7a','#3a2a1a'][hashId(name) % 4];
    box.innerHTML = `<svg viewBox="-4 -2 ${Math.max(120, w)+8} 48" preserveAspectRatio="xMidYMid meet"><path d="${d}" pathLength="1" fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="stroke-dasharray:1;stroke-dashoffset:1"/></svg>`;
    const path = box.querySelector('path'); path.getBoundingClientRect();
    path.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.4,.1,.3,1)'; path.style.strokeDashoffset = '0';
    setTimeout(res, 1150);
  });
}
/* assina na ordem pedida e carimba no fim */
async function signFlow(bg, list, stamp){
  const sg = bg.querySelector('.fi-sigs'); if(sg){ sg.scrollIntoView({behavior:'smooth', block:'center'}); await new Promise(r=>setTimeout(r, 350)); }
  // duas assinaturas na mesma ficha nunca têm o mesmo estilo de traço
  let prev = null;
  for(const [k, name] of list){ const box = bg.querySelector(`.sig[data-sig="${k}"] .sig-in`); if(!box) continue;
    let st = hashId(name+'s') % 4; if(st===prev) st = (st + 1 + hashId(name) % 3) % 4; prev = st;
    box.parentElement.classList.add('on'); await signInto(box, name, st); }
  const st = bg.querySelector('.fi-stamp');
  if(st){ st.textContent = stamp; st.className = `fi-stamp show ${/recus/i.test(stamp)?'bad':''}`; }
  await new Promise(r=>setTimeout(r, 1100));
}

/* recusa sem assinatura: só o carimbo */
async function stampOnly(bg, stamp){
  const sg = bg.querySelector('.fi-sigs'); if(sg){ sg.scrollIntoView({behavior:'smooth', block:'center'}); await new Promise(r=>setTimeout(r, 300)); }
  const st = bg.querySelector('.fi-stamp'); if(st){ st.textContent = stamp; st.className = 'fi-stamp show bad'; }
  await new Promise(r=>setTimeout(r, 1200));
}
/* apresentação do reforço: o jogador da foto aparece com a camisa do clube, sob flashes */
function presentPlayer(d, p, o={}){
  const me = myTeam(d), L = lookFor(p), box = document.createElement('div'); box.className = 'pres';
  const flashes = Array.from({length:14},()=>`<i style="--x:${Math.round(Math.random()*100)}%;--y:${Math.round(10+Math.random()*50)}%;--d:${(Math.random()*2.4).toFixed(2)}s"></i>`).join('');
  box.innerHTML = `<div class="pr-lights"></div><div class="pr-flash">${flashes}</div>
    <div class="pr-in">
      <div class="pr-k">${crest(me,28)} ${o.pre ? `Pré-contrato • chega em ${d.w.season+1}` : o.loan ? 'Reforço por empréstimo' : 'Novo reforço'}</div>
      <div class="pr-av">${avatar(L,'jogador',me)}<span class="pr-num">${L.number}</span></div>
      <b class="pr-n">${esc(p.name)}</b>
      <div class="pr-meta">${posBadge(p.pos)}<span>${p.age} anos</span><span>${nation(p.nat)[2]} ${esc(nation(p.nat)[1])}</span><span>Geral ${p.ovr}</span></div>
      <p class="pr-s">Chega do ${esc(o.from||'mercado')} para vestir a camisa ${L.number} do ${esc(me.name)}.</p>
      <span class="ann-tap">Toque para continuar</span></div>`;
  $('#app').appendChild(box);
  let done = false; const close = ()=>{ if(done) return; done = true; box.classList.add('out'); setTimeout(()=>box.remove(), 300); };
  box.onclick = close; setTimeout(close, 6500);
}
