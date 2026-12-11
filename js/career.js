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
const DEFAULT_CFG = {cur:'BRL', diff:'normal', ban:true, nt:true, est:true};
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
      </div>`,
    footer:`<button class="btn-next" id="next">Próximo ›</button>`,
    mount(){
      bindChips('#cCur', v=>C.cur=v);
      $$('#cDiff .opt').forEach(b=>b.onclick=()=>{ C.diff=b.dataset.v; $$('#cDiff .opt').forEach(x=>x.classList.toggle('sel',x===b)); });
      $$('.tog').forEach(b=>b.onclick=()=>{ C[b.dataset.t] = !C[b.dataset.t]; b.classList.toggle('on', C[b.dataset.t]); });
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
const payroll = d => d.w.squad.reduce((s,p)=>s+wageOf(p),0) + STAFF_ROLES.reduce((s,r)=>s+(d.w.staff[r.id] ? d.w.staff[r.id].sal : 0),0);
function budgetFor(d){
  const w = d.w, pay = payroll(d), cash = Math.max(0, w.money);
  return {tr: Math.round(cash*.6*1000)/1000, sal: Math.round(Math.max(pay*1.05, pay + cash*.4/12)*1000)/1000, s: w.season};
}
function bud(d){ const w = d.w; if(!w.bud || w.bud.s !== w.season) w.bud = budgetFor(d); return w.bud; }
const wageRoom = d => bud(d).sal - payroll(d);
/* cabe na folha? (extra = aumento mensal que a contratação/renovação traz) */
function fitsWage(d, extra){ if(extra <= .0005) return true; const r = wageRoom(d);
  if(extra > r + .0005){ toast(`Estoura o teto salarial: sobra ${moneyM(Math.max(0,r))}/mês e isso pede ${moneyM(extra)}/mês. Ajuste o orçamento em Finanças.`); return false; } return true; }
function fitsTransfer(d, amount){ const b = bud(d);
  if(amount > b.tr + .0005){ toast(`Verba de transferência insuficiente: ${moneyM(Math.max(0,b.tr))} disponíveis. Ajuste o orçamento em Finanças.`); return false; } return true; }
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
function negotiate(d, p, opts){
  // o jogador parte do salário que ganha hoje e pede um aumento (escondido); luvas e bônus podem compensar um salário menor
  const curWage = p.ctr && p.ctr.wage ? p.ctr.wage : pWage(p);
  const demand = curWage * (opts.renew ? 1.1 : opts.pre ? 1.15 : 1.2) * (p.age<=21 ? .95 : 1) * (0.95 + (hashId(p.id+'w') % 100)/1000);
  const exp = opts.renew && p.ctr ? (p.ovr >= startersAvg(d)+3 ? 'imp' : p.ctr.role) : expectedRole(d, p);
  const attacker = ['ATA','SA','PD','PE','MEI'].includes(p.pos);
  const st = {type: p.ctr && p.ctr.type==='prod' ? 'prod' : 'fixo', y: opts.loan ? 0 : (p.age>=31 ? 1 : 3), pct: Math.round(curWage/demand*20)*5, luvas:0, role:exp, reply:'', bGoal:false, bTitle:false,
              base:55, game:120, goal: attacker ? 100 : 60, tries:0};
  const luvasOpts = [[0,'Sem luvas'],[3,'3 salários'],[6,'6 salários'],[12,'12 salários']];
  const playShare = {imp:.95, tit:.8, rod:.55, res:.3, jov:.4};
  const gpm = attacker ? 1.6 : ['MC','MD','ME','VOL'].includes(p.pos) ? .6 : .2;            // gols por mês esperados
  const wageFix = () => demand * st.pct/100;
  const base = () => demand * st.base/100;
  const perGame = () => demand * .13 * st.game/100;
  const perGoal = () => demand * .2 * st.goal/100;
  const estProd = () => base() + perGame()*4*playShare[st.role] + perGoal()*gpm*playShare[st.role];
  const monthly = () => st.type==='prod' ? base() : wageFix();
  const luv = () => monthly()*st.luvas;
  const tog = (k, title, sub) => `<button class="tog sm ${st[k]?'on':''}" data-b="${k}"><span class="tt"><b>${title}</b><small>${sub}</small></span><span class="tsw"><i></i></span></button>`;
  const step = (k, v) => moneyInput(k, v, true);
  const unitOf = k => ({pct:demand, base:demand, game:demand*.13, goal:demand*.2})[k];
  const LIM = {pct:[60,180], base:[25,90], game:[0,300], goal:[0,300]};
  const draw = bg => {
    bg.querySelector('.neg').innerHTML = `
      <div class="seg" style="margin-bottom:12px"><button data-t="fixo" class="${st.type==='fixo'?'sel':''}">${icon('file-signature')} Fixo</button><button data-t="prod" class="${st.type==='prod'?'sel':''}">${icon('trending-up')} Produtividade</button></div>
      <p class="hint" style="margin:-4px 0 12px">${st.type==='fixo' ? 'Salário igual todo mês, jogando ou não.' : 'Salário-base menor; o resto ele ganha por jogo disputado e por gol marcado.'}</p>
      ${opts.loan ? '' : `<div class="nrow"><span>Duração</span><div class="stepper sm"><button data-y="-1">−</button><div class="val">${st.y} ${st.y===1?'ano':'anos'}</div><button data-y="1">+</button></div></div>`}
      ${st.type==='fixo' ? `
        <div class="nrow"><span>Salário/mês</span>${step('pct', wageFix())}</div>
        `
      : `
        <div class="nrow"><span>Base/mês</span>${step('base', base())}</div>
        <div class="nrow"><span>Por jogo</span>${step('game', perGame())}</div>
        <div class="nrow"><span>Por gol</span>${step('goal', perGoal())}</div>
        <p class="hint" style="margin:-4px 0 10px">Ganho estimado no mês, jogando a função combinada: <b>${moneyM(estProd())}</b></p>`}
      ${opts.loan ? '' : `<div class="nrow col"><span>Luvas</span><div class="chips" data-title="Luvas na assinatura">${luvasOpts.map(([k,v])=>`<button class="chip ${st.luvas===k?'sel':''}" data-l="${k}">${v}</button>`).join('')}</div></div>`}
      <div class="nrow col"><span>Função no elenco <small class="muted">(ele espera: ${roleName(exp)})</small></span><div class="chips" data-title="Função no elenco">${CROLES.map(r=>`<button class="chip ${st.role===r.id?'sel':''}" data-r="${r.id}">${r.name}</button>`).join('')}</div></div>
      ${st.type==='fixo' ? `<div class="nrow col"><span>Bônus por metas</span>
        ${tog('bGoal','Bônus por gol', `${moneyM(wageFix()*.12)} a cada gol`)}${tog('bTitle','Bônus por título', `${moneyM(wageFix()*2)} por taça`)}</div>` : ''}
      <div class="kpis card"><div><small>${st.type==='prod'?'Base/mês':'Salário'}</small><b>${moneyM(monthly())}</b></div><div><small>Luvas agora</small><b>${moneyM(luv())}</b></div><div><small>Rodadas</small><b>${3-st.tries}</b></div></div>
      ${st.reply ? `<div class="fi-reply">${icon('message-square')}<p>${st.reply}</p></div>` : ''}`;
    bg.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{ st.type = b.dataset.t; draw(bg); });
    bg.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>{ st.y = clamp(st.y + +b.dataset.y, 1, 5); draw(bg); });
    // valor digitado vira a cláusula (dentro dos limites que o jogador aceita discutir)
    bindMoneyInputs(bg.querySelector('.neg'), (k, vM)=>{ if(vM!=null){ const raw = vM/unitOf(k)*100; st[k] = clamp(raw, LIM[k][0], LIM[k][1]); if(raw < LIM[k][0] || raw > LIM[k][1]) toast(raw < LIM[k][0] ? 'Valor muito baixo: ele nem discute' : 'Valor acima do teto da negociação'); } draw(bg); },
      (k, dir)=>{ st[k] = clamp(Math.round(st[k]/5)*5 + dir*5*(k==='game'||k==='goal' ? 2 : 1), LIM[k][0], LIM[k][1]); draw(bg); });
    bg.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{ st.luvas = +b.dataset.l; draw(bg); });
    bg.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{ st.role = b.dataset.r; draw(bg); });
    bg.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{ st[b.dataset.b] = !st[b.dataset.b]; draw(bg); });
  };
  const origin = p.from || (p.loanIn && p.loanIn.from) || (opts.renew ? myTeam(d).name : p.joinFrom) || '—';
  const oc = clubByName(d, origin) || myTeam(d), info = playerInfo(p);
  sheet(`<div class="ficha">
      ${fichaHead(opts.renew ? 'Renovação de contrato' : 'Contrato de trabalho desportivo', 'Ficha de inscrição do atleta')}
      <div class="fi-top">
        <div class="fi-photo">${avatar(lookFor(p),'jogador',oc)}<small>Foto 3×4</small></div>
        <div class="fi-data">
          ${ff('Nome completo', esc(p.name), 'wide')}
          <div class="fi-row">${ff('Idade', `${p.age} anos`)}${ff('Nacionalidade', `${nation(p.nat)[2]} ${esc(nation(p.nat)[1])}`)}</div>
          <div class="fi-row">${ff('Posição', posBadge(p.pos))}${ff('Perna boa', info.foot)}${ff('Altura', info.height)}</div>
        </div>
      </div>
      <div class="fi-row f4">${ff('Geral', p.ovr)}${ff('Potencial', p.pot>p.ovr+2 ? `${p.ovr+1}–${p.pot}` : p.pot)}${ff('Jogos', p.apps||0)}${ff('Gols', p.goals||0)}</div>
      <div class="fi-row">${ff('Clube de origem', esc(origin))}${ff('Clube contratante', esc(myTeam(d).name))}</div>
      <div class="fi-row">${ff('Valor de mercado', moneyM(pValue(p)))}${ff(opts.renew ? 'Salário atual' : 'Salário atual no clube', moneyM(curWage))}</div>
      <div class="fi-sec">Cláusulas do contrato</div>
      <div class="neg"></div>
      ${sigRow('Assinatura do atleta', 'Pelo clube contratante')}
    </div>
    <div style="display:flex;gap:12px;margin-top:14px"><button class="btn-ghost" style="flex:1" data-close>Desistir</button><button class="btn-next" style="flex:1;min-width:0" data-send>Propor</button></div>`,
  (bg, close)=>{
    draw(bg);
    bg.querySelector('[data-close]').onclick = ()=>{ close(); opts.onCancel && opts.onCancel(); };
    bg.querySelector('[data-send]').onclick = ()=>{
      if(luv() > d.w.money + .0001){ toast('Caixa insuficiente para as luvas'); return; }
      { const share = opts.loan ? (opts.share ?? 100)/100 : 1, now = d.w.squad.includes(p) ? wageOf(p) : 0;
        if(!fitsWage(d, monthly()*share - now)) return; }
      const rk = id => (CROLES.find(r=>r.id===id)||{rank:2}).rank;
      const offer = st.type==='prod' ? estProd() : wageFix();
      let s = (offer/demand - 1)*2.4 + [0,.14,.28,.48][[0,3,6,12].indexOf(st.luvas)];
      if(st.type==='fixo') s += (st.bGoal ? (attacker ? .07 : .03) : 0) + (st.bTitle ? .05 : 0);
      else {   // produtividade: quem joga sempre e é jovem topa o risco; veteranos e reservas preferem o fixo
        s += (p.age<=24 ? .05 : p.age>=30 ? -.1 : 0) + (playShare[st.role] - .6)*.25 - (st.base < 40 ? .1 : 0);
      }
      const dr = rk(st.role) - rk(exp); s += dr >= 0 ? Math.min(dr,1)*.12 : dr*.32;
      if(!opts.loan) s += p.age>=30 ? (st.y>=2 ? .08 : -.12) : p.age<=23 ? (st.y>=4 ? -.06 : .04) : 0;
      if(opts.renew) s += ((p.mor??70)-60)/110;   // insatisfeito não quer renovar
      if(opts.pre) s += st.luvas >= 6 ? .05 : st.luvas >= 3 ? -.04 : -.14;   // livre no mercado: quer luvas
      if(s + rnd(-.12,.12) >= 0){
        if(bg._signing) return; bg._signing = true;
        bg.querySelectorAll('[data-send],[data-close]').forEach(b=>b.disabled = true);
        signFlow(bg, [[0, p.name], [1, d.profile.name]], 'Registrado').then(()=>finish());
        return;
      }
      st.tries++;
      if(st.tries >= 3){ close(); toast(`${p.name.split(' ')[0]} encerrou a negociação`); opts.onFail && opts.onFail(); return; }
      // contraproposta do jogador: quanto precisaria subir o salário (ou compensar com luvas)
      const need = Math.max(0, -s) / 2.4 * demand, ask = (st.type==='prod' ? estProd() : wageFix()) + need;
      const nm = esc(p.name.split(' ')[0]);
      st.reply = -s < .12 ? `"Estamos perto. Com ${moneyM(ask)} por mês, ou umas luvas melhores, eu assino."`
        : -s < .35 ? `"${nm} quer pelo menos ${moneyM(ask)} por mês${st.luvas<6?', ou luvas maiores para compensar':''}."`
        : `"Assim não dá. Hoje ${nm} ganha ${moneyM(curWage)} e só sai por bem mais que isso."`;
      draw(bg);
      function finish(){
        const rk = id => (CROLES.find(r=>r.id===id)||{rank:2}).rank;
        close(); d.w.money -= luv();
        const r3 = v => Math.round(v*1000)/1000;
        p.ctr = st.type==='prod'
          ? {type:'prod', y: opts.loan ? 1 : st.y, wage:r3(base()), role:st.role, bApp:r3(perGame()), bGoal:r3(perGoal()), bTitle:0}
          : {type:'fixo', y: opts.loan ? 1 : st.y, wage:r3(wageFix()), role:st.role, bApp:0, bGoal: st.bGoal ? r3(wageFix()*.12) : 0, bTitle: st.bTitle ? r3(wageFix()*2) : 0};
        p.mor = clamp((p.mor??70) + (st.role===exp ? 6 : rk(st.role)>rk(exp) ? 10 : -6), 0, 100);
        opts.onDone && opts.onDone();
      }
    };
  });
}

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
  if(Math.random() < .2 - diffOf(d).market){ p.cy = 0; refresh(); toast(`${p.name.split(' ')[0]} preferiu ouvir outras propostas.`); return; }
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
  sheet(`<h3>${icon('file-signature')} ${esc(p.name.toUpperCase())}</h3>
    <p class="muted" style="margin:-4px 0 12px">O contrato com o ${esc(p.from)} termina em menos de 6 meses. Você pode acertar direto com ele, sem negociar com o clube.</p>
    <button class="opt" data-k="pre"><b>${icon('file-signature')} Pré-contrato</b><small>Negocia só com o jogador • chega sem custo de transferência em ${d.w.season+1}</small></button>
    <button class="opt" data-k="buy" style="margin-top:8px"><b>${icon('coins')} Contratar agora</b><small>Negocia com o ${esc(p.from)} (compra ou empréstimo)</small></button>`,
    (bg, close)=>{ bg.querySelector('[data-k="pre"]').onclick = ()=>{ close(); setTimeout(()=>preSign(d, p), 280); };
      bg.querySelector('[data-k="buy"]').onclick = ()=>{ close(); setTimeout(()=>buySheet(d, p, true), 280); }; });
}
function buySheet(d, p, noPre){
  let pct = 100, pay = 'vista', mode = 'buy', loanType = 'opt', tries = 0, share = 100;
  const fee = () => Math.round(p.ask*pct)/100;
  // cada clube decide se cobra pelo empréstimo (e quanto): bem menos que uma venda
  const lp = hashId(p.id+'loan') % 100, loanFree = lp < 35, loanRate = .02 + (lp % 7)*.006;
  const loanFee = () => loanFree ? 0 : Math.round(p.ask*loanRate*({simple:1.3, opt:1, mand:.6})[loanType]*1000)/1000;
  const wNow = pWage(p)*1.15;
  const loanBuy = () => p.ask*({simple:0, opt:1.05, mand:.95})[loanType];
  const total = () => fee()*(pay==='mensal'?1.05:pay==='tri'?1.04:1);
  const draw = bg => {
    bg.querySelector('.bsx').innerHTML = mode==='pre' ? `
      <div class="precard">${icon('file-signature')}<div><b>Pré-contrato</b><p>O contrato de ${esc(p.name.split(' ')[0])} com o ${esc(p.from)} termina no fim da temporada. Assine agora e ele chega <b>sem custo de transferência</b> na temporada ${d.w.season+1}. Você paga só as luvas que combinar com ele.</p></div></div>
      <p class="hint">Pode ser assinado mesmo com a janela fechada.</p>`
    : mode==='buy' ? `
      <div class="fi-sec">Valor da proposta</div>
      ${moneyInput('fee', fee())}

      <div class="fi-sec">Forma de pagamento</div>
      <div class="chips" id="pay" data-title="Forma de pagamento">
        <button class="chip ${pay==='vista'?'sel':''}" data-v="vista">À vista</button>
        <button class="chip ${pay==='mensal'?'sel':''}" data-v="mensal">6x mensal (+5%)</button>
        <button class="chip ${pay==='tri'?'sel':''}" data-v="tri">4x trimestral (+4%)</button></div>
      <p class="hint">${pay==='vista' ? `Sai do caixa agora: ${moneyM(fee())}` : pay==='mensal' ? `6 parcelas de ${moneyM(total()/6)} (a 1ª agora)` : `4 parcelas de ${moneyM(total()/4)}, a cada 3 meses (a 1ª agora)`}</p>`
    : `
      <div class="fi-sec">Tipo de empréstimo</div>
      <div class="chips" id="lt" data-title="Tipo de empréstimo">
        <button class="chip ${loanType==='simple'?'sel':''}" data-v="simple">Simples</button>
        <button class="chip ${loanType==='opt'?'sel':''}" data-v="opt">Com opção de compra</button>
        <button class="chip ${loanType==='mand'?'sel':''}" data-v="mand">Com obrigação de compra</button></div>
      <div class="fi-row f3">${ff('Taxa do empréstimo', loanFree ? 'Sem taxa' : moneyM(loanFee()))}${ff('Compra no fim', loanType==='simple'?'—':moneyM(loanBuy()))}${ff('Duração', '1 temporada')}</div>
      <p class="hint">${loanFree ? `O ${esc(p.from)} empresta sem cobrar taxa.` : `O ${esc(p.from)} cobra taxa para emprestar.`} ${loanType==='simple'?'Ele volta ao clube de origem no fim da temporada.':loanType==='opt'?'No fim da temporada você decide se compra.':'A compra é automática no fim da temporada.'}</p>
      <div class="fi-sec">Divisão do salário</div>
      <div class="nrow"><span>Seu clube paga</span><div class="stepper sm"><button data-sh="-10">−</button><div class="val">${share}%</div><button data-sh="10">+</button></div></div>
      <div class="fi-row">${ff(`${esc(me.short||me.name)} paga`, `${moneyM(wNow*share/100)}/mês`)}${ff(`${esc(p.from)} paga`, `${moneyM(wNow*(100-share)/100)}/mês`)}</div>
      <p class="hint">Salário estimado ${moneyM(wNow)}/mês (o valor final sai na conversa com o jogador). Quanto menos você pagar, mais difícil o clube aceitar.</p>`;
    bg.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('sel', b.dataset.mode===mode));
    bindMoneyInputs(bg.querySelector('.bsx'), (k, vM)=>{ if(vM!=null){ const raw = vM/p.ask*100; pct = clamp(raw, 60, 140); if(raw<60) toast('Proposta muito baixa: o clube nem responde'); } draw(bg); },
      (k, dir)=>{ pct = clamp(Math.round(pct/5)*5 + dir*5, 60, 140); draw(bg); });
    bg.querySelectorAll('#pay .chip').forEach(b=>b.onclick=()=>{ pay=b.dataset.v; draw(bg); });
    bg.querySelectorAll('#lt .chip').forEach(b=>b.onclick=()=>{ loanType=b.dataset.v; draw(bg); });
    bg.querySelectorAll('[data-sh]').forEach(b=>b.onclick=()=>{ share = clamp(share + +b.dataset.sh, 0, 100); draw(bg); });
  };
  const fc = clubByName(d, p.from), me = myTeam(d);
  sheet(`<div class="ficha">
      ${fichaHead('Pedido de transferência', 'Registro de negociação entre clubes')}
      <div class="fi-clubs"><div class="fi-club">${fc?crest(fc,34):''}<div><small>Clube cedente</small><b>${esc(p.from)}</b></div></div>${icon('arrow-right')}<div class="fi-club">${crest(me,34)}<div><small>Clube de destino</small><b>${esc(me.name)}</b></div></div></div>
      <div class="fi-row">${ff('Atleta', esc(p.name), 'wide')}${ff('Posição', posBadge(p.pos))}</div>
      <div class="fi-row f4">${ff('Idade', p.age)}${ff('Geral', p.ovr)}${ff('Contrato até', p.cy ? d.w.season + p.cy - 1 : '—')}${ff('Valor pedido', moneyM(p.ask))}</div>
      <div class="fi-row">${ff('Salário pretendido', moneyM(pWage(p)*1.15))}${ff('Verba de transferência', moneyM(bud(d).tr))}</div>
      ${banned(d)?`<p class="fi-warn">${icon('ban')} Transferban: caixa negativo. Equilibre as contas para contratar.</p>`:''}
      ${p.cy===1?`<p class="fi-note">${icon('clock')} Contrato termina no fim da temporada${preOk(d,p)?' • pré-contrato direto com o jogador':' • pré-contrato a partir de 1º de julho'}</p>`:''}
      <div class="fi-sec">Modelo de transferência</div>
      <div class="seg"><button data-mode="buy">${icon('coins')} Compra</button><button data-mode="loan">${icon('repeat')} Empréstimo</button></div>
      <div class="bsx"></div>
      <div class="fi-reply cl" hidden>${icon('message-square')}<p></p></div>
      ${sigRow(`Pelo ${esc(me.name)}`, `Pelo ${esc(p.from)}`)}
    </div>
    <div style="display:flex;gap:12px;margin-top:14px"><button class="btn-ghost" style="flex:1" data-close>Fechar</button><button class="btn-next" style="flex:1;min-width:0" data-send>Enviar</button></div>`,
  (bg,close)=>{
    draw(bg);
    bg.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{ mode=b.dataset.mode; draw(bg); });
    bg.querySelector('[data-close]').onclick=close;
    bg.querySelector('[data-send]').onclick=()=>{
      const w = d.w;
      if(mode==='pre'){
        if(banned(d)){ toast('Transferban: o clube não pode registrar jogadores com caixa negativo'); return; }
        if((w.precon||[]).length >= 5){ toast('Limite de 5 pré-contratos por temporada'); return; }
        close();
        if(Math.random() < .25 - diffOf(d).market){ p.cy = 0; refresh(); toast(`${p.name.split(' ')[0]} preferiu ouvir outras propostas.`); return; }   // ele nem senta para conversar
        negotiate(d, p, {pre:true, onDone: ()=>{
          const from = p.from; delete p.ask; p.joinFrom = from; delete p.from;
          (w.precon = w.precon || []).push(p); dropFromSources(d, p); delete p.fromId;
          logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from, to:myTeam(d).name, fee:0, kind:'pré-contrato'});
          news(d,'file-signature',`Pré-contrato assinado: ${p.name} (${p.pos}, ${p.ovr}) chega do ${from} na próxima temporada.`);
          save(); refresh(); presentPlayer(d, p, {from, pre:true});
        }, onFail: ()=>{ save(); refresh(); }});
        return;
      }
      if(!w.window){ toast('A janela de transferências está fechada'); return; }
      if(banned(d)){ toast('Transferban: o clube não pode contratar com caixa negativo'); return; }
      if(w.squad.length>=32){ toast('Elenco cheio (máx. 32)'); return; }
      const upfront = mode==='loan' ? loanFee() : pay==='vista' ? fee() : pay==='mensal' ? total()/6 : total()/4;
      if(upfront > w.money){ toast('Caixa insuficiente'); return; }
      if(!fitsTransfer(d, mode==='loan' ? loanFee() : total())) return;
      if(bg._signing) return;
      const D = diffOf(d);
      const ok = mode==='loan' ? Math.random() < ({simple:.5, opt:.62, mand:.8})[loanType] + D.market + (share-100)/100*.7
                               : Math.random() < clamp((pct-72)/40 + D.market + (pay==='vista'?0:-.06), 0, 1);
      const rep = bg.querySelector('.fi-reply.cl');
      if(!ok){
        tries++;
        if(mode==='loan' || tries >= 3){
          bg._signing = true; bg.querySelectorAll('[data-send],[data-close],[data-mode]').forEach(b=>b.disabled = true);
          stampOnly(bg, 'Recusado').then(()=>{ close(); if(mode==='buy') p.ask = Math.round(p.ask*1.08*100)/100; save(); refresh();
            toast(mode==='loan' ? `${p.from} não quer emprestar agora.` : `${p.from} encerrou a negociação.`); });
          return;
        }
        // contraproposta do clube: sobem a pedida e mantêm a conversa aberta
        const offer = fee(); p.ask = Math.round(Math.max(p.ask, offer*rnd(1.08,1.2))*100)/100; pct = Math.round(offer/p.ask*100);
        rep.hidden = false; rep.querySelector('p').innerHTML = `"${esc(p.from)} recusou ${moneyM(offer)}. Por menos de ${moneyM(p.ask)} não negociamos." <small>(${3-tries} ${3-tries===1?'rodada restante':'rodadas restantes'})</small>`;
        const vp = bg.querySelector('.fi-row.f4 .ff:last-child b'); if(vp) vp.textContent = moneyM(p.ask);
        draw(bg); save(); return;
      }
      bg._signing = true; bg.querySelectorAll('[data-send],[data-close],[data-mode]').forEach(b=>b.disabled = true);
      rep.hidden = true;
      signFlow(bg, [[0, d.profile.name], [1, presidentOf(d, p.from)]], 'Aprovado').then(()=>{
      close();
      negotiate(d, p, {loan: mode==='loan', share, onDone: ()=>{
        if(mode==='loan'){ w.money -= loanFee(); spendTransfer(d, loanFee()); p.loanIn = {from:p.from, buy:loanBuy(), type:loanType, share}; }
        else { spendTransfer(d, total()); }
        if(mode==='loan'){}
        else if(pay==='vista') w.money -= fee();
        else { const n = pay==='mensal' ? 6 : 4, every = pay==='mensal' ? 1 : 3, part = total()/n;
          w.money -= part; (w.pay = w.pay || []).push({id:nid(), label:`${p.name} (${p.from})`, amount:part, every, left:n-1, next:every}); }
        const from = p.from; delete p.ask; delete p.from; delete p.cy;
        w.squad.push(p); dropFromSources(d, p); delete p.fromId;
        logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from, to:myTeam(d).name, fee: mode==='loan' ? loanFee() : fee(), kind: mode==='loan' ? 'empréstimo' : 'compra'});
        news(d, mode==='loan'?'repeat':'pen-line', mode==='loan' ? `${p.name} chega emprestado pelo ${from} (pagamos ${share}% do salário)${loanType==='opt'?' com opção de compra':loanType==='mand'?' com obrigação de compra':''}.`
          : `Reforço: ${p.name} (${p.pos}, ${p.ovr}) chega do ${from} por ${moneyM(fee())}${pay!=='vista'?' parcelado':''}.`);
        save(); refresh(); presentPlayer(d, p, {from, loan: mode==='loan'});
      }, onFail: ()=>{ save(); refresh(); }});
      });
    };
  });
}

/* ---------- vender, lista de transferências, emprestar ---------- */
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
  confirmSheet('VENDA IMEDIATA',`${crest(buyer,40)}<br><b>${esc(buyer.name)}</b> paga <b>${moneyM(offer)}</b> agora por ${esc(p.name)} (valor de mercado ${moneyM(pValue(p))}).<br><small class="muted">Na lista de transferências você pode receber propostas melhores.</small>`,'Vender',()=>{
    d.w.money += offer; addTransfer(d, offer); removeFromSquad(d, p); logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from:myTeam(d).name, to:buyer.name, fee:offer, kind:'venda'});
    news(d,'arrow-left-right',`${p.name} foi vendido ao ${buyer.name} por ${moneyM(offer)}.`); save(); refresh(); toast('Venda concluída');
  }, false);
}
function listSheet(d, p){
  let pct = p.listed ? Math.round(p.listed/pValue(p)*100) : 110;
  sheet(`<h3>LISTA DE TRANSFERÊNCIAS</h3><p class="muted">Defina o preço de ${esc(p.name)}. Clubes interessados mandam propostas para suas mensagens enquanto a janela estiver aberta.</p>
    <div id="lvw" style="margin-top:12px"></div><p class="hint" id="lh"></p>
    <div style="display:flex;gap:12px;margin-top:14px">${p.listed?'<button class="btn-ghost" style="flex:1" data-off>Tirar da lista</button>':'<button class="btn-ghost" style="flex:1" data-close>Cancelar</button>'}<button class="btn-next" style="flex:1;min-width:0" data-ok>Anunciar</button></div>`,
  (bg,close)=>{
    const upd=()=>{ bg.querySelector('#lvw').innerHTML = moneyInput('price', pValue(p)*pct/100); bg.querySelector('#lh').textContent = `${Math.round(pct)}% do valor de mercado • ${pct<=100?'propostas rápidas':pct<=125?'algumas propostas':'poucos interessados'}`;
      bindMoneyInputs(bg.querySelector('#lvw'), (k, vM)=>{ if(vM!=null) pct = clamp(vM/pValue(p)*100, 60, 200); upd(); }, (k, dir)=>{ pct = clamp(Math.round(pct/5)*5 + dir*5, 60, 200); upd(); }); };
    upd();
    const c = bg.querySelector('[data-close]'); if(c) c.onclick=close;
    const off = bg.querySelector('[data-off]'); if(off) off.onclick=()=>{ delete p.listed; close(); save(); refresh(); toast('Retirado da lista'); };
    bg.querySelector('[data-ok]').onclick=()=>{ p.listed = Math.round(pValue(p)*pct)/100; close(); news(d,'tag',`${p.name} está na lista de transferências por ${moneyM(p.listed)}.`); save(); refresh(); toast('Jogador anunciado'); };
  });
}
function loanOutSheet(d, p){
  let type = 'simple';
  const buy = () => Math.round(pValue(p)*({simple:0,opt:1.1,mand:.95})[type]*100)/100;
  const draw = bg => { bg.querySelector('#lo').innerHTML = `<div class="chips">${[['simple','Simples'],['opt','Com opção de compra'],['mand','Com obrigação de compra']].map(([k,v])=>`<button class="chip ${type===k?'sel':''}" data-v="${k}">${v}</button>`).join('')}</div>
      <p class="hint">${type==='simple'?'Volta no fim da temporada.':type==='opt'?`O clube pode comprar por ${moneyM(buy())} no fim da temporada.`:`O clube compra por ${moneyM(buy())} no fim da temporada.`} O clube que recebe paga o salário.</p>`;
    bg.querySelectorAll('#lo .chip').forEach(b=>b.onclick=()=>{ type=b.dataset.v; draw(bg); }); };
  sheet(`<h3>EMPRESTAR • ${esc(p.name)}</h3><div id="lo"></div>
    <div style="display:flex;gap:12px;margin-top:14px"><button class="btn-ghost" style="flex:1" data-close>Cancelar</button><button class="btn-next" style="flex:1;min-width:0" data-ok>Oferecer</button></div>`,
  (bg,close)=>{ draw(bg);
    bg.querySelector('[data-close]').onclick=close;
    bg.querySelector('[data-ok]').onclick=()=>{
      close(); const w = d.w;
      if(!w.window){ toast('A janela de transferências está fechada'); return; }
      if(w.squad.length<=16){ toast('Elenco mínimo é de 16 jogadores'); return; }
      if(p.loanIn){ toast('Ele já está emprestado ao seu clube'); return; }
      if(Math.random() > ({simple:.75, opt:.6, mand:.42})[type]){ toast('Nenhum clube topou esse empréstimo agora'); return; }
      const to = buyerClub(d, p); removeFromSquad(d, p); delete p.listed;
      (w.loanedOut = w.loanedOut || []).push({p, to:to.name, type, buy:buy()});
      logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from:myTeam(d).name, to:to.name, fee:0, kind:'empréstimo'});
      news(d,'repeat',`${p.name} foi emprestado ao ${to.name} até o fim da temporada${type==='opt'?' (com opção de compra)':type==='mand'?' (com obrigação de compra)':''}.`); save(); refresh(); toast('Empréstimo fechado');
    };
  });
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
      else { p.listed = Math.round(pValue(p)*100)/100; mor(5); done('Ele entrou na lista de transferências.'); }
      break;
    case 'position':
      if(i===0){ mor(8); p.promisePos = true; done(`Você vai usá-lo como ${p.pos}.`); } else { mor(-6); done('Ele vai continuar na função atual.'); }
      break;
    case 'sale':
      if(i===0){ p.listed = Math.round(pValue(p)*100)/100; mor(10); done('Ele foi colocado na lista.'); }
      else { mor(-12); w.meters.elenco = clamp(w.meters.elenco-3,0,100); done('Você segurou o jogador.'); }
      break;
    case 'offer': {
      if(!p || !w.squad.includes(p)){ done('O jogador não está mais no elenco.'); break; }
      if(i===0){
        if(!w.window){ toast('A janela está fechada: a venda só pode ser feita com ela aberta'); return; }
        w.money += m.amount; addTransfer(d, m.amount); removeFromSquad(d, p); logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from:myTeam(d).name, to:m.club, fee:m.amount, kind:'venda'}); news(d,'arrow-left-right',`${p.name} vendido ao ${m.club} por ${moneyM(m.amount)}.`); done(`Vendido por ${moneyM(m.amount)}.`); toast('Venda concluída');
      } else if(i===1) done('Proposta recusada.');
      else { const ok = Math.random() < .5; if(ok){ m.amount = Math.round(m.amount*1.15*100)/100; m.text = m.text.replace(/<b>[^<]*<\/b>(?=[^<]*$)/, `<b>${moneyM(m.amount)}</b>`); m.opts = ['Aceitar','Recusar']; m.tag = 'Contraproposta aceita'; save(); refresh(); toast(`${m.club} topou ${moneyM(m.amount)}!`); }
        else done('Eles recusaram a contraproposta.'); }
      break; }
    case 'job':
      if(i===0){ w.nextClub = m.club; done(`Combinado: você assume o ${club(m.club).name} na próxima temporada.`); news(d,'briefcase',`${d.profile.name} acerta com o ${club(m.club).name} para a próxima temporada.`); }
      else done('Proposta recusada.');
      break;
    case 'ntjob':
      if(i===0){ takeNationalTeam(d, m.nat); done(`Você agora comanda a seleção ${nation(m.nat)[1]}.`); }
      else done('Convite recusado.');
      break;
    case 'loanopt':
      if(i===0){ if(w.money < p.loanIn.buy){ toast('Caixa insuficiente'); return; } if(!fitsTransfer(d, p.loanIn.buy)) return; spendTransfer(d, p.loanIn.buy); w.money -= p.loanIn.buy; news(d,'pen-line',`${p.name} é comprado em definitivo por ${moneyM(p.loanIn.buy)}.`); delete p.loanIn; p.ctr.y = 3; done('Compra efetivada.'); }
      else { p.loanIn.back = true; done('Ele volta ao clube de origem no fim da temporada.'); }
      break;
    case 'renew':
      if(i===0){ negotiate(d, p, {renew:true, onDone: ()=>{ news(d,'file-signature',`${p.name} renova contrato por ${p.ctr.y} ${p.ctr.y===1?'ano':'anos'}.`); done(`Renovado até ${w.season + p.ctr.y}.`); }}); return; }
      else { p.leaving = true; done('Ele sai de graça no fim do contrato.'); }
      break;
    case 'staffRaise': case 'staffOffer': {
      const s = w.staff[m.role];
      if(!s || s.id!==m.sid){ done('Ele já não está mais no clube.'); break; }
      const title = STAFF_ROLES.find(r=>r.id===m.role).name.toLowerCase();
      if(m.kind==='staffOffer'){
        if(i===0){ if(!fitsWage(d, m.amount - s.sal)) return; s.sal = m.amount; s.mor = clamp(s.mor + 15, 0, 100); news(d,'handshake',`${s.name} fica no clube com salário de ${moneyM(m.amount)}.`); done(`Você cobriu a oferta: ${moneyM(m.amount)}/mês.`); }
        else { const fine = s.sal*3; w.money += fine; w.staff[m.role] = null; news(d,'arrow-left-right',`${s.name} sai para ser ${title} do ${m.club}. O clube recebe ${moneyM(fine)}.`); done(`Liberado. O clube recebeu ${moneyM(fine)}.`); }
        break; }
      if(i===0){ if(!fitsWage(d, m.amount - s.sal)) return; s.sal = m.amount; s.mor = clamp(s.mor + 20, 0, 100); done(`Aumento dado: ${moneyM(m.amount)}/mês.`); }
      else if(i===1){ s.mor = clamp(s.mor - 18, 0, 100); done('Você recusou. Ele ficou chateado.'); }
      else { const mid = Math.round((s.sal + m.amount)/2*1000)/1000;
        if(!fitsWage(d, mid - s.sal)) return;
        if(Math.random() < .55 + (s.mor-50)/200){ s.sal = mid; s.mor = clamp(s.mor + 8, 0, 100); done(`Ele aceitou o meio-termo: ${moneyM(mid)}/mês.`); }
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
  const wages = w.squad.reduce((s,p)=>s+wageOf(p),0), staff = Object.values(w.staff).filter(Boolean).reduce((s,x)=>s+x.sal,0);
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
        text:`Professor, meu contrato diz que sou <b>${roleName(role).toLowerCase()}</b>, mas joguei só ${apps} de ${games} partidas. Preciso de mais minutos.`, opts:['Você vai ter chances','Continue treinando','Pode procurar outro clube']});
    } else if(at>=0 && f[at][0]!==p.pos && !POS_RELATED[f[at][0]].includes(p.pos) && !p.promisePos && Math.random() < .45){
      p.lastMsg = today; addMsg(d,{kind:'position', pid:p.id, icon:'message-square', from:p.name, tag:'Posição',
        text:`Estou jogando como <b>${f[at][0]}</b>, mas rendo mais como <b>${p.pos}</b>. Posso voltar para a minha posição?`, opts:[`Vou te usar de ${p.pos}`,'Preciso de você aí']});
    } else if((p.mor??70) < 40 && Math.random() < .65){
      p.lastMsg = today; addMsg(d,{kind:'sale', pid:p.id, icon:'frown', from:p.name, tag:'Quer sair',
        text:'Não estou feliz no clube. Gostaria de ser negociado na próxima janela.', opts:['Vou te colocar na lista','Você fica']});
    }
    p.mApps = 0;
  });
  w.mGames = 0;
}
/* propostas pelos jogadores da lista (e às vezes pelos craques) durante a janela */
function transferOffers(d){
  const w = d.w; if(!w.window) return;
  aiTransfers(d);
  w.squad.forEach(p=>{
    const open = inbox(d).some(m=>m.kind==='offer' && m.pid===p.id && !m.done);
    if(open) return;
    const listed = p.listed, chance = listed ? .32*clamp(1.6 - listed/pValue(p), .2, 1.2) : (p.ovr >= startersAvg(d)+4 ? .03 : 0);
    if(Math.random() >= chance) return;
    const c = buyerClub(d, p), amount = Math.round((listed || pValue(p)*rnd(1.05,1.35))*rnd(.82,1.08)*100)/100;
    addMsg(d,{kind:'offer', pid:p.id, club:c.name, amount, icon:'hand-coins', from:c.name, tag:listed?'Lista':'Sondagem',
      text:`O ${esc(c.name)} oferece <b>${moneyM(amount)}</b> por ${esc(p.name)} (${p.pos}, ${p.ovr}).`, opts:['Aceitar','Recusar','Contraproposta (+15%)']});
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
  w.goals = list; w.promoted = 0;
}
function objText(d, o){
  const n = d.w.league.teams.length;
  if(o.type==='pos') return o.label ? o.label : o.safe ? `Escapar do rebaixamento (não terminar nos ${n-o.n} últimos)` : o.n===1 ? 'Ser campeão da liga' : `Terminar a liga entre os ${o.n} primeiros`;
  if(o.type==='cup') return `${(cupOf(d,o.comp)||{name:'Copa'}).name}: chegar ${o.n>=4?'à final':o.n===3?'à semifinal':o.n===2?'às quartas':'às oitavas'}`;
  if(o.type==='est') return o.n>=5 ? `Vencer o ${d.w.est ? d.w.est.name : 'estadual'}` : `Chegar à final do ${d.w.est ? d.w.est.name : 'estadual'}`;
  if(o.type==='money') return 'Terminar a temporada com caixa positivo';
  if(o.type==='youth') return 'Promover pelo menos 1 jovem da base';
  return '';
}
function objStatus(d, o){
  const w = d.w;
  if(o.type==='pos'){ const p = w.round ? myPos(d) : null; return {cur: p ? p+'º' : '—', ok: p!=null && p<=o.n}; }
  if(o.type==='cup'){ const r = cupReach(d, cupOf(d,o.comp)); return {cur: REACH[r], ok: r >= o.n}; }
  if(o.type==='est'){ const E = w.est; const r = !E ? 0 : E.champion===d.clubId ? 5 : E.final && E.final.pair && E.final.pair.includes(d.clubId) ? 4 : 0; return {cur: r===5?'Campeão':r===4?'Finalista':'—', ok: r >= o.n}; }
  if(o.type==='money') return {cur: moneyM(w.money), ok: w.money >= 0};
  if(o.type==='youth') return {cur: String(w.promoted||0), ok: (w.promoted||0) >= o.n};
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
  if(!t.filler && club(t.id) && t.rep >= myTeam(d).rep && coachRep(d) > 5 && Math.random() < .5) offerJob(d, t.id);
}
function offerJob(d, id){
  const c = club(id); if(!c || id===d.clubId || d.w.nextClub || inbox(d).some(m=>m.kind==='job' && m.club===id && !m.done)) return;
  addMsg(d,{kind:'job', club:id, icon:'briefcase', from:c.name, tag:'Proposta de emprego',
    text:`O ${esc(c.name)} (${c.league}, ${stars(c.rep)}) quer você como técnico a partir da próxima temporada. Orçamento: ${moneyM(c.budget/6*diffOf(d).money)}.`, opts:['Aceitar','Recusar']});
}
function jobOffers(d){
  const w = d.w, rep = coachRep(d), cur = myTeam(d).rep;
  if(Math.random() < .03 + Math.max(0, rep-5)*.015){
    const pool = CLUBS.filter(c=>c.id!==d.clubId && c.rep >= cur && c.rep <= cur + (rep>8?2:1));
    if(pool.length) offerJob(d, pick(pool).id);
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
    html:`<div class="verdict l">DEMITIDO</div>
      <div class="card" style="text-align:center"><p>A diretoria do <b>${esc(cur.name)}</b> decidiu encerrar o seu trabalho.</p><p class="muted">Sua carreira continua: estes clubes querem você para começar uma nova temporada.</p></div>
      <div class="sec-title">PROPOSTAS</div>
      ${w.firedOffers.map(id=>{ const c = club(id); return `<button class="club" data-id="${id}">${crest(c,56)}<div class="info"><div class="nm">${c.flag} ${c.name}</div><div class="lg">${c.league}</div><div class="meta"><span class="stars">${stars(c.rep)}</span></div></div></button>`; }).join('')}`,
    mount(){ $$('.club').forEach(b=>b.onclick=()=>confirmSheet('ASSINAR?',`Você assume o <b>${esc(club(b.dataset.id).name)}</b> e começa uma nova temporada.`,'Assinar',()=>{ switchClub(d, b.dataset.id, true); save(); resetTo(['home','modeMenu','hub']); toast(`Bem-vindo ao ${club(b.dataset.id).name}!`); }, false)); } };
};
/* troca de clube: monta elenco, liga e calendário novos, mantendo a história do técnico */
function switchClub(d, id, now){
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
  news(d,'briefcase',`${d.profile.name} deixa o ${old} e assume o ${club(id).name}.`);
  logCoach(d, {club:club(id).name, team:id, out:'—', inn:d.profile.name, why:'Novo técnico (você)', me:true});
  setupSeason(d);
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

/* bônus de contrato: por jogo (produtividade) e por gol */
function payBonuses(d, M){
  let tot = 0;
  M.played.forEach(id=>{ const p = pById(d,id); if(!p || !p.ctr) return; tot += (p.ctr.bApp||0) + (p.ctr.bGoal||0)*(M.goalsBy[id]||0); });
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
  if(w.meters.diretoria < 15 && !w.nextClub){ w.fired = true; lines.push(['user-x','A diretoria decidiu não renovar com você. Hora de procurar outro clube.']); }
  w.squad.filter(p=>p.ctr && !p.loanIn && p.ctr.y<=1 && p.leaving).forEach(p=>lines.push(['file-signature',`${p.name} sai de graça: contrato encerrado.`]));
  return ob;
}
/* contratos, empréstimos de ida e volta */
function careerNewSeason(d){
  const w = d.w;
  // empréstimos que chegaram
  w.squad.slice().forEach(p=>{ if(!p.loanIn) return; const L = p.loanIn;
    if(L.type==='mand' || (L.type==='opt' && L.bought)){ w.money -= L.buy; spendTransfer(d, L.buy); delete L.share; news(d,'pen-line',`${p.name} fica em definitivo: ${moneyM(L.buy)} pagos ao ${L.from}.`); delete p.loanIn; p.ctr.y = 3; }
    else { removeFromSquad(d, p); news(d,'repeat',`${p.name} volta ao ${L.from} após o empréstimo.`); } });
  // emprestados que voltam (ou são comprados)
  (w.loanedOut||[]).forEach(x=>{ const bought = x.type==='mand' || (x.type==='opt' && Math.random() < .5);
    if(bought){ w.money += x.buy; news(d,'coins',`${x.to} compra ${x.p.name} em definitivo por ${moneyM(x.buy)}.`); }
    else { x.p.age++; x.p.energy = 100; if(x.p.age<=23) setOvr(x.p, Math.min(x.p.pot, x.p.ovr + randi(1,4))); w.squad.push(x.p); news(d,'repeat',`${x.p.name} volta do empréstimo ao ${x.to}.`); } });
  w.loanedOut = [];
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
  const w = d.w; (w.precon||[]).forEach(p=>{ const from = p.joinFrom; delete p.joinFrom; delete p.cy; p.age++; w.squad.push(p); news(d,'file-signature',`${p.name} se apresenta: chega do ${from} pelo pré-contrato.`); });
  w.precon = [];
}

/* ---------- aba de contratos do elenco ---------- */
function monthsLeft(d, p){ const m = dateOf(d.w.season, d.w.date||0).getMonth(); return Math.max(1, (p.ctr.y-1)*12 + (12-m)); }
function contractsScreen(d){
  const w = d.w, list = w.squad.slice().sort(bySquadOrder);
  const ending = w.squad.filter(p=>!p.loanIn && p.ctr.y<=1).length, prod = w.squad.filter(p=>p.ctr && p.ctr.type==='prod').length;
  return { title:'Elenco', cls:'gridlist',
    html:`<div class="seg" id="sqt" style="margin-bottom:12px"><button data-t="jog">${icon('users')} <span>Jogadores</span></button><button data-t="ctr" class="sel">${icon('file-signature')} <span>Contratos</span></button></div>
      <div class="kpis card" style="margin-bottom:12px"><div><small>Folha/mês</small><b>${moneyM(w.squad.reduce((t,p)=>t+wageOf(p),0))}</b></div><div><small>Terminam em ${w.season}</small><b class="${ending?'neg':''}">${ending}</b></div><div><small>Produtividade</small><b>${prod}</b></div></div>
      ${list.map(p=>{ const c = p.ctr||{}, end = p.loanIn ? 'Emprestado' : `até ${w.season + c.y - 1}`;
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
    <div class="card cinfo">${row('Tipo', p.loanIn?'Empréstimo':c.type==='prod'?'Produtividade':'Fixo')}${row('Válido', p.loanIn?`até o fim de ${w.season}`:`até ${w.season+c.y-1}`)}${row(c.type==='prod'?'Base/mês':'Salário/mês', moneyM(wageOf(p)))}
      ${row('Função', roleName(c.role))}${row('Por jogo', c.bApp?moneyM(c.bApp):'—')}${row('Por gol', c.bGoal?moneyM(c.bGoal):'—')}${row('Por título', c.bTitle?moneyM(c.bTitle):'—')}${row('Restam', p.loanIn?'—':`${ml} ${ml===1?'mês':'meses'}`)}${row('Multa rescisória', p.loanIn?'—':moneyM(fine))}</div>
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
      if(a==='renew') negotiate(d, p, {renew:true, onDone:()=>{ delete p.leaving; news(d,'file-signature',`${p.name} renova até ${w.season+p.ctr.y-1}.`); save(); refresh(); toast('Contrato renovado'); }, onFail:()=>{ save(); refresh(); }});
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
function presidentOf(d, club){ let h = 0; for(const ch of club) h = (h*31 + ch.charCodeAt(0)) >>> 0; return `${STAFF_FIRST[h % STAFF_FIRST.length]} ${LAST_BR[(h>>5) % LAST_BR.length]}`; }
/* dados estáveis do jogador (mesmo id = mesma aparência, perna e altura) */
function hashId(s){ let h = 2166136261; for(const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h; }
function playerInfo(p){ const h = hashId(p.id); const foot = h % 100 < 70 ? 'Direita' : h % 100 < 93 ? 'Esquerda' : 'Ambas';
  const base = p.pos==='GOL' ? 188 : p.pos==='ZAG' ? 185 : ['PD','PE','MEI','LD','LE'].includes(p.pos) ? 174 : 179;
  return {foot, height: `${((base + (h>>>8)%11 - 5)/100).toFixed(2).replace('.',',')} m`}; }
function lookFor(p){ const h = hashId(p.id), afro = ['ng','ao','br','us','fr','gb'].includes((p.nat||'').toLowerCase());
  const skin = afro ? SKINS[2 + (h % 4)] : SKINS[h % 3];
  return {skin, hair: HAIRS[(h>>>3) % HAIRS.length][0], hairColor: HAIR_COLORS[(h>>>6) % 5], beard: BEARDS[(h>>>9) % BEARDS.length][0], outfit:'terno', glasses:'nao', number: 2 + (h>>>12) % 28}; }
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
