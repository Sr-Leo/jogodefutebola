/* =========================================================
   NEGOCIAÇÃO (v0.25)
   • Clube: tem um piso escondido (o mínimo que aceita) e um pedido que só DESCE.
     Sem limite de rodadas. Alguns clubes não vendem; alguns não emprestam.
     Respostas variadas: aceita, contraproposta em dinheiro, à vista, revenda,
     incluir um jogador na troca, "está perto", "está longe", "nem vamos considerar".
   • Troca: jogadores do seu elenco entram na proposta junto com o dinheiro.
   • Jogador: tem interesse (ou não) em vir; pede salário, função, duração, luvas.
     Se você igualar o que ele pediu, ele assina. Sem limite de rodadas.
   • Nada de dicas de quanto o outro lado quer: só a ficha e as respostas.
   ========================================================= */
const NEG_SELLON = .2;   // cláusula de revenda oferecida (20% de uma venda futura)
/* valores ditos numa conversa batem com o que aparece na tela: quem pede arredonda para cima, quem oferece para baixo */
function shownStep(v){ const R = Math.abs(v)*curOf().rate; return (R >= 1000 ? 10 : R >= 100 ? 1 : R >= 1 ? .1 : .001)/curOf().rate; }
const ceilShown = v => { const s = shownStep(v); return Math.ceil(v/s - 1e-9)*s; };
const floorShown = v => { const s = shownStep(v); return Math.floor(v/s + 1e-9)*s; };

/* estado da conversa com o clube dono do jogador (fica salvo: sair e voltar não zera) */
/* o jogador topa a mudança? pesa tamanho do clube, liga, se é titular e o momento dele */
function playerRefusesMove(d, p, to, from){
  if(!p || !to) return null;
  const rTo = to.rep || 2, rFrom = (from && from.rep) || 2, big = p.ovr >= (to.str || 70) + 4;
  let ch = .04 + Math.max(0, rFrom - rTo)*.16 + (big ? .12 : 0) + (p.age <= 22 && rTo < rFrom ? .08 : 0) - (p.cy===1 ? .05 : 0) - ((p.mor ?? 70) < 45 ? .1 : 0);
  if(Math.random() >= clamp(ch, 0, .6)) return null;
  const nm = esc(p.name.split(' ').slice(-1)[0]);
  return pick([`"Os clubes se acertaram, mas ${nm} não quer se transferir para o ${esc(to.name)}."`, `"${nm} recusou a proposta: prefere ficar no ${esc((from && from.name) || p.from || 'clube')}."`, `"O empresário avisou: ${nm} não tem interesse no projeto do ${esc(to.name)}."`]);
}
function clubNeg(d, p){
  const w = d.w; p.neg = p.neg || {};
  let N = p.neg.club;
  if(!N || N.s !== w.season){
    const V = pValue(p), owner = p.fromId ? teamOf(d, p.fromId) : clubByName(d, p.from);
    const star = owner && p.ovr >= teamStr(d, owner) + 3, listed = (w.market||[]).includes(p);
    const unsell = p.cy !== 1 && Math.random() < (listed ? .05 : .12 + (star ? .3 : 0));
    const R = V * (unsell ? rnd(1.7, 2.3) : listed ? rnd(.84, 1.02) : rnd(.98, 1.22)) * (p.cy===1 ? .72 : 1);
    const lp = hashId(p.id+'loan') % 100;
    N = p.neg.club = {s:w.season, R:r3(R), A:r3(R*rnd(1.1, 1.28)), unsell, last:0,
      loanOk: !unsell && Math.random() < (p.age <= 23 || !star ? .75 : .3), loanFree: lp < 35, loanRate: .02 + (lp % 7)*.006, shareMin: [40,50,60,70,80,100][lp % 6]};
  }
  return N;
}
/* quanto o clube dá de valor a um jogador nosso numa troca */
function swapValue(d, q, owner){
  const lvl = owner ? teamStr(d, owner) : 65;
  const fit = q.ovr >= lvl - 4 ? 1 : q.ovr >= lvl - 10 ? .8 : .5;
  const age = q.age <= 23 ? 1.08 : q.age >= 31 ? .7 : q.age >= 29 ? .85 : 1;
  return r3(pValue(q) * fit * age * .92);
}

/* ---------- ficha de compra / empréstimo ---------- */
function buySheet(d, p){
  const w = d.w, me = myTeam(d), owner = p.fromId ? teamOf(d, p.fromId) : clubByName(d, p.from);
  const N = clubNeg(d, p), V = pValue(p), wNow = pWage(p)*1.15;
  let mode = 'buy', cash = r3(V), pay = 'vista', sellOn = false, swaps = [], loanType = 'opt', loanLen = 2, loanFee = 0, share = 100, reply = '', tone = '';
  const payF = () => pay==='vista' ? 1 : pay==='mensal' ? .96 : .97;
  const total = () => r3(cash * (pay==='mensal' ? 1.05 : pay==='tri' ? 1.04 : 1));
  const swapEff = () => swaps.reduce((s,id)=>{ const q = pById(d,id); return s + (q ? swapValue(d, q, owner) : 0); }, 0);
  const effOf = (c=cash, pv=pay, so=sellOn, sw=swapEff()) => c*(pv==='vista'?1:pv==='mensal'?.96:.97) + sw + (so ? V*.1 : 0);
  const loanBuy = () => r3(V*({simple:0, opt:1.05, mand:.95})[loanType]);
  const loanReq = () => N.loanFree ? 0 : r3(V*N.loanRate*({simple:1.3, opt:1, mand:.6})[loanType]*loanFeeF(loanLen));
  const swapChips = () => `<div class="swl">${swaps.map(id=>{ const q = pById(d,id); return q ? `<span class="swc">${posBadge(q.pos)}<b>${esc(q.name.split(' ').slice(-1)[0])}</b><small>${q.ovr}</small><button data-unswap="${id}" aria-label="Tirar">${icon('x')}</button></span>` : ''; }).join('')}${swaps.length < 3 ? `<button class="swadd" data-addswap>${icon('circle-plus')} Incluir jogador</button>` : ''}</div>`;
  const draw = bg => {
    bg.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('sel', b.dataset.mode===mode));
    bg.querySelector('.bsx').innerHTML = mode==='buy' ? `
      <div class="fi-sec">Proposta</div>
      ${moneyInput('cash', cash)}
      <div class="fgrid2">
        <div><small class="flab">Pagamento</small><div class="chips" id="pay" data-title="Forma de pagamento">
          <button class="chip ${pay==='vista'?'sel':''}" data-v="vista">À vista</button>
          <button class="chip ${pay==='mensal'?'sel':''}" data-v="mensal">6x mensal</button>
          <button class="chip ${pay==='tri'?'sel':''}" data-v="tri">4x trimestral</button></div></div>
        <button class="tog sm ${sellOn?'on':''}" data-sellon><span class="tt"><b>Revenda ${Math.round(NEG_SELLON*100)}%</b><small>para eles numa venda futura</small></span><span class="tsw"><i></i></span></button>
      </div>
      <div class="fi-sec">Jogadores na troca</div>
      ${swapChips()}`
    : `
      <div class="fi-sec">Empréstimo</div>
      <div class="fgrid2">
        <div><small class="flab">Tipo</small><div class="chips" id="lt" data-title="Tipo de empréstimo">
          <button class="chip ${loanType==='simple'?'sel':''}" data-v="simple">Simples</button>
          <button class="chip ${loanType==='opt'?'sel':''}" data-v="opt">Opção de compra</button>
          <button class="chip ${loanType==='mand'?'sel':''}" data-v="mand">Obrigação de compra</button></div></div>
        ${ff('Compra no fim', loanType==='simple' ? '—' : moneyM(loanBuy()))}
      </div>
      <div class="nrow"><span>Duração</span><div class="chips keep seg3" id="llen">${LOAN_LENS.map(([h,n])=>`<button class="chip ${loanLen===h?'sel':''}" data-v="${h}">${n}</button>`).join('')}</div></div>
      <div class="nrow"><span>Taxa oferecida</span>${moneyInput('lfee', loanFee, true)}</div>
      <div class="nrow"><span>Seu clube paga do salário</span><div class="stepper sm"><button data-sh="-10">−</button><div class="val">${share}%</div><button data-sh="10">+</button></div></div>`;
    const rb = bg.querySelector('.fi-reply.cl'); rb.hidden = true;
    bindMoneyInputs(bg.querySelector('.bsx'), (k, vM, live)=>{ if(k==='cash'){ cash = vM==null ? cash : r3(Math.max(0, vM)); } else { loanFee = vM==null ? 0 : r3(Math.max(0, vM)); } if(!live) draw(bg); },
      (k, dir)=>{ if(k==='cash') cash = r3(Math.max(0, cash + dir*Math.max(.05, V*.025))); else loanFee = r3(Math.max(0, loanFee + dir*Math.max(.01, V*.005))); draw(bg); });
    bg.querySelectorAll('#pay .chip').forEach(b=>b.onclick=()=>{ pay = b.dataset.v; draw(bg); });
    bg.querySelectorAll('#lt .chip').forEach(b=>b.onclick=()=>{ loanType = b.dataset.v; draw(bg); });
    bg.querySelectorAll('#llen .chip').forEach(b=>b.onclick=()=>{ loanLen = +b.dataset.v; draw(bg); });
    const so = bg.querySelector('[data-sellon]'); if(so) so.onclick = ()=>{ sellOn = !sellOn; draw(bg); };
    bg.querySelectorAll('[data-sh]').forEach(b=>b.onclick=()=>{ share = clamp(share + +b.dataset.sh, 0, 100); draw(bg); });
    bg.querySelectorAll('[data-unswap]').forEach(b=>b.onclick=()=>{ swaps = swaps.filter(x=>x!==b.dataset.unswap); draw(bg); });
    const add = bg.querySelector('[data-addswap]'); if(add) add.onclick = ()=>pickSwap(d, swaps, id=>{ swaps.push(id); draw(bg); });
  };
  // resposta do clube a uma compra
  const answerBuy = () => {
    const E = effOf();
    if(N.unsell && E < N.R){ return {say: pick(['"Ele não está à venda."','"O presidente foi claro: esse jogador não sai."','"Não temos interesse em negociar o atleta."']), tone:'bad'}; }
    if(N.unsell) N.unsell = false;   // proposta irrecusável: a diretoria aceita conversar
    if(E >= N.A - .0005) return {ok:true};
    if(E >= N.R){
      const newA = r3(Math.max(N.R, N.A - (N.A - E)*rnd(.35, .65)));
      N.A = newA;
      if(pay !== 'vista' && effOf(cash, 'vista') >= newA) return {say:'"Se o pagamento for à vista, a gente fecha."'};
      if(!sellOn && effOf(cash, pay, true) >= newA && Math.random() < .5) return {say:`"Com ${Math.round(NEG_SELLON*100)}% de uma venda futura para nós, fechamos."`};
      const pool = w.squad.filter(q=>!swaps.includes(q.id) && !q.loanIn && q.id!==p.id && !w.lineup.slots.slice(0,11).includes(q.id));
      const need = newA - E, cand = pool.map(q=>({q, v:swapValue(d, q, owner)})).filter(o=>o.v >= need && o.v <= need*2.2).sort((a,b)=>a.v-b.v)[0];
      if(cand && Math.random() < .45) return {say:`"Topamos se o ${esc(cand.q.name)} (${cand.q.pos}, ${cand.q.ovr}) entrar no negócio."`};
      if(E >= newA*.95) return {say: pick(['"Está perto. Melhore um pouco e a gente fecha."','"Falta pouco. Uma última melhora e assinamos."'])};
      const c = ceilShown(Math.max(0, (newA - swapEff() - (sellOn ? V*.1 : 0)) / payF()));
      return {say:`"Por ${moneyM(c)}${pay!=='vista'?' nessas parcelas':''}${swaps.length?' com esses jogadores':''}, fechamos."`};
    }
    N.A = r3(Math.max(N.R, N.A - (N.A - N.R)*.12));   // insistência: eles cedem um pouco, mas nunca sobem
    if(E < N.R*.55) return {say: pick(['"Essa proposta nem será levada à diretoria."','"Com todo respeito, não vamos considerar esse valor."']), tone:'bad'};
    return {say: pick(['"Ainda está longe do que o jogador vale para nós."','"Não é o suficiente. Precisa melhorar bastante."','"A diretoria recusou. O valor está abaixo do esperado."']), tone:'bad'};
  };
  const answerLoan = () => {
    if(!N.loanOk) return {say: pick(['"Não emprestamos o jogador."','"Ele está nos nossos planos. Empréstimo, não."']), tone:'bad'};
    if(share < N.shareMin) return {say: pick(['"Vocês precisam pagar uma parte maior do salário."','"Com essa divisão de salário não dá."'])};
    const need = loanReq() * Math.max(.5, 1 - (share - N.shareMin)/100);
    if(loanFee + .0005 < need) return {say: need > 0 && loanFee < .001 ? '"Sem taxa não emprestamos."' : '"A taxa ainda está baixa."'};
    return {ok:true};
  };
  if(N.closed && N.closed > (w.date||0)){ toast(`O ${p.from} encerrou as conversas por ${p.name}. Tente de novo em ${N.closed - (w.date||0)} dias.`, 3600); return; }
  sheet(`<div class="ficha">
      ${fichaHead('Pedido de transferência', 'Negociação entre clubes')}
      <div class="fi-clubs">${clubBox(owner, 'Clube cedente', p.from)}${icon('arrow-right')}${clubBox(me, 'Clube de destino')}</div>
      <div class="fi-row f4">${ff('Atleta', esc(p.name.split(' ').slice(-1)[0]))}${ff('Posição', posBadge(p.pos))}${ff('Idade', p.age)}${ff('Geral', p.ovr)}</div>
      <div class="fi-row f3">${ff('Valor de mercado', moneyM(V))}${ff('Contrato até', p.cy ? w.season + p.cy - 1 : '—')}${ff('Verba', moneyM(bud(d).tr))}</div>
      ${banned(d)?`<p class="fi-warn">${icon('ban')} Transferban: caixa negativo.</p>`:''}
      <div class="seg fseg"><button data-mode="buy">${icon('coins')} Compra</button><button data-mode="loan">${icon('repeat')} Empréstimo</button></div>
      <div class="bsx"></div>
      ${negSceneHTML(d, {av: negSuit(d.look || lookFor({id:'eu'}), me), name: d.profile.name}, {av: negSuit(lookFor({id:'pres|' + p.from}), owner), name: presidentOf(d, p.from)}, 'do clube')}
      <div class="fi-reply cl" hidden>${icon('message-square')}<p></p></div>
      ${sigRow(`Pelo ${esc(me.name)}`, `Pelo ${esc(p.from)}`)}
    </div>
    ${fichaBtns('Fechar', 'Enviar')}`,
  (bg, close)=>{
    draw(bg); negSceneSay(bg, '', N.irr >= 45 ? '"De novo vocês? Espero que agora a proposta seja séria."' : pick(['"Pode falar. O que vocês têm para nós?"', '"Estamos ouvindo. Qual é a proposta?"', `"O ${esc(p.name.split(' ').slice(-1)[0])} é importante para nós. Faça sua oferta."`]), '', N.irr || 0);
    bg.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{ mode = b.dataset.mode; reply = ''; draw(bg); });
    bg.querySelector('[data-close]').onclick = close;
    bg.querySelector('[data-send]').onclick = ()=>{
      if(!w.window){ toast('A janela de transferências está fechada'); return; }
      if(banned(d)){ toast('Transferban: o clube não pode contratar com caixa negativo'); return; }
      if(w.squad.length - swaps.length >= 32){ toast('Elenco cheio (máx. 32)'); return; }
      const upfront = mode==='loan' ? loanFee : pay==='vista' ? cash : pay==='mensal' ? total()/6 : total()/4;
      if(!fitsCash(d, upfront)) return;
      if(!fitsTransfer(d, mode==='loan' ? loanFee : total())) return;
      // a sua fala na mesa
      const mine = mode==='loan' ? `Empréstimo ${loanType==='simple' ? 'simples' : loanType==='opt' ? 'com opção' : 'com obrigação'}, taxa de ${moneyM(loanFee)} e ${share}% do salário.` : `Oferecemos ${moneyM(cash)}${pay==='vista' ? ' à vista' : pay==='mensal' ? ' em 6x' : ' em 4x'}${swaps.length ? ` + ${swaps.length} jogador${swaps.length>1?'es':''}` : ''}${sellOn ? ' e revenda' : ''}.`;
      const IR = negIrr(N, mode==='loan' ? loanFee + share/1000 : effOf());
      if(IR.same && N.lastV != null){   // mandou de novo a mesma proposta: nada muda, só irrita
        const irr = IR.bump(true);
        reply = irr >= 100 ? '' : pick(['"Vocês mandaram a mesma proposta. A resposta continua não."', '"Já recusamos esse valor."', '"Mandar de novo não muda nada."']); tone = 'bad';
        if(irr < 100){ save(); negSceneSay(bg, mine, reply, tone, irr); return; } }
      const r = IR.same && N.lastV != null ? {say:'', tone:'bad'} : (mode==='loan' ? answerLoan() : answerBuy());
      if(!r.ok){
        // cada recusa irrita; cheia, o clube encerra a conversa por um tempo
        const irr = N.irr >= 100 ? 100 : IR.bump(r.tone==='bad');
        if(irr >= 100){ N.closed = (w.date||0) + 30; N.irr = 0; N.lastV = null; (w.negc = w.negc || {})[p.name] = N.closed;
          reply = pick([`"Já falamos que não. Encerramos as negociações por ${esc(p.name)}."`, `"Não vamos mais perder tempo com isso. Assunto encerrado."`, `"A diretoria decidiu não negociar mais esse jogador com vocês."`]); tone = 'bad';
          bg.querySelectorAll('[data-send]').forEach(b=>b.disabled = true); }
        else { reply = r.say; tone = r.tone || ''; }
        save(); draw(bg); negSceneSay(bg, mine, reply, tone, irr >= 100 ? 100 : N.irr); return; }
      // o clube aceitou, mas o jogador também precisa querer vir
      const nope = playerRefusesMove(d, p, me, owner);
      if(nope){ reply = nope; tone = 'bad'; N.closed = (w.date||0) + 45; (w.negc = w.negc || {})[p.name] = N.closed; save(); draw(bg); bg.querySelectorAll('[data-send]').forEach(b=>b.disabled = true); negSceneSay(bg, mine, nope, 'bad', N.irr||0); return; }
      if(bg._signing) return; bg._signing = true; bg.querySelectorAll('.fi-btns button,[data-mode]').forEach(b=>b.disabled = true);
      reply = ''; draw(bg); negSceneSay(bg, mine, pick(['"Negócio fechado!"','"Temos um acordo."','"Fechado. Vamos assinar."']), 'good', 0); N.irr = 0; N.lastV = null;
      signFlow(bg, [[0, d.profile.name], [1, presidentOf(d, p.from)]], 'Aprovado').then(()=>{ close();
        N.A = mode==='loan' ? N.A : r3(effOf());   // o acordo com o clube fica valendo
        const freed = swaps.reduce((s,id)=>s + wageOf(pById(d,id)||{ctr:{wage:0}}), 0);
        negotiate(d, p, {loan: mode==='loan', share, freed, onDone: ()=>{
          const from = p.from;
          if(mode==='loan'){ w.money -= loanFee; spendTransfer(d, loanFee); p.loanIn = {from, buy:loanBuy(), type:loanType, share, len:loanLen, halves:loanLen}; }
          else {
            spendTransfer(d, total());
            if(pay==='vista') w.money -= cash;
            else { const n = pay==='mensal' ? 6 : 4, every = pay==='mensal' ? 1 : 3, part = total()/n;
              w.money -= part; (w.pay = w.pay || []).push({id:nid(), label:`${p.name} (${from})`, amount:part, every, left:n-1, next:every}); }
            if(sellOn) p.sellOn = {club:from, pct:NEG_SELLON};
            swaps.forEach(id=>{ const q = pById(d, id); if(!q) return; removeFromSquad(d, q);
              logTransfer(d, {name:q.name, pos:q.pos, ovr:q.ovr, from:me.name, to:from, fee:0, kind:'troca'});
              if(owner && w.tsq && w.tsq[owner.id]){ q.from = from; q.fromId = owner.id; q.cy = 3; q.ask = pValue(q); w.tsq[owner.id].ps.push(q); } });
          }
          joinHist(d, p, from); delete p.ask; delete p.from; delete p.cy; delete p.neg;
          w.squad.push(p); dropFromSources(d, p); delete p.fromId;
          logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from, to:me.name, fee: mode==='loan' ? loanFee : cash, kind: mode==='loan' ? 'empréstimo' : swaps.length ? 'troca' : 'compra'});
          news(d, mode==='loan'?'repeat':'pen-line', mode==='loan'
            ? `${p.name} chega emprestado pelo ${from} por ${loanLenName(loanLen)} (pagamos ${share}% do salário)${loanType==='opt'?' com opção de compra':loanType==='mand'?' com obrigação de compra':''}.`
            : `Reforço: ${p.name} (${p.pos}, ${p.ovr}) chega do ${from} por ${moneyM(cash)}${swaps.length?` + ${swaps.length} jogador(es) na troca`:''}${pay!=='vista'?' parcelado':''}${sellOn?', com 20% de revenda':''}.`);
          save(); refresh(); presentPlayer(d, p, {from, loan: mode==='loan'});
        }, onFail: ()=>{ save(); refresh(); }});
      });
    };
  }, 'fsheet');
}
/* escolher um jogador do elenco para entrar na troca */
function pickSwap(d, taken, onPick){
  const list = d.w.squad.filter(q=>!taken.includes(q.id) && !q.loanIn).sort(bySquadOrder);
  sheet(`<h3>INCLUIR NA TROCA</h3><p class="muted" style="margin:-6px 0 10px">Ele vai para o outro clube se o negócio fechar.</p>
    ${list.map(q=>`<button class="row prow-s" data-q="${q.id}">${posBadge(q.pos)}<span style="flex:1;text-align:left">${esc(q.name)}<small class="muted"> • ${q.age} anos • ${moneyM(pValue(q))}</small></span><b>${q.ovr}</b></button>`).join('')}`,
    (bg, close)=>bg.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{ close(); onPick(b.dataset.q); }));
}

/* =========================================================
   CONTRATO COM O JOGADOR (contratação, pré-contrato, empréstimo, renovação)
   ========================================================= */
function plyNeg(d, p, opts){
  const w = d.w; p.neg = p.neg || {};
  const key = opts.renew ? 'renew' : 'ply';
  let P = p.neg[key];
  if(!P || P.s !== w.season){
    const curWage = p.ctr && p.ctr.wage ? p.ctr.wage : pWage(p);
    const exp = opts.renew && p.ctr ? (p.ovr >= startersAvg(d)+3 ? 'imp' : p.ctr.role) : expectedRole(d, p);
    const from = p.fromId ? teamOf(d, p.fromId) : clubByName(d, p.from || (p.loanIn && p.loanIn.from) || '');
    const myRep = myTeam(d).rep || 2, hisRep = from ? (from.rep || 2) : myRep;
    const roleAdj = {imp:.15, tit:.05, rod:-.08, res:-.25, jov:.05}[exp] || 0;
    let I = opts.renew ? clamp(((p.mor ?? 70) - 30)/60, 0, 1) : clamp(.55 + (myRep - hisRep)*.14 + roleAdj + rnd(-.15, .15), 0, 1);
    const refuse = !opts.renew && !opts.loan && I < .18;
    const D = curWage * (opts.renew ? 1.1 : opts.pre ? 1.15 : 1.2) * (p.age<=21 ? .95 : 1) * (1 + (.5 - I)*.35) * (refuse ? 1.6 : 1);
    P = p.neg[key] = {s:w.season, D:r3(D), I, refuse, exp, said:0, pf: playerProfile(d, p, exp, myRep, hisRep)};
  }
  if(!P.pf) P.pf = playerProfile(d, p, P.exp, myTeam(d).rep||2, myTeam(d).rep||2);
  return P;
}
/* o que ESTE jogador valoriza (cada um é de um jeito): idade, nível, momento e personalidade */
const PERSONAS = {
  merc:{n:'mercenário', money:1.4, luvas:1.6, play:.8, sec:.8, amb:.6, bonus:1},
  amb: {n:'ambicioso',  money:1,   luvas:.9,  play:1.1, sec:.7, amb:1.6, bonus:1.1},
  est: {n:'família',    money:.9,  luvas:.8,  play:1,   sec:1.5, amb:.7, bonus:.8},
  comp:{n:'competidor', money:.9,  luvas:.7,  play:1.6, sec:.9, amb:1.1, bonus:1.4},
};
function playerProfile(d, p, exp, myRep, hisRep){
  const h = hashId(p.id+'pf'), keys = Object.keys(PERSONAS), P = {...PERSONAS[keys[h % keys.length]]};
  if(p.age <= 23){ P.play *= 1.25; P.sec *= .8; P.luvas *= .8; }
  if(p.age >= 30){ P.sec *= 1.35; P.luvas *= 1.25; P.amb *= .85; }
  if(['imp','tit'].includes(exp)) P.amb *= 1.15;
  P.desY = p.age >= 31 ? 3 : p.age >= 28 ? 4 : p.age <= 21 ? 4 : P.n==='ambicioso' ? 2 : 3;
  if(P.n==='família') P.desY = Math.min(5, P.desY + 1);
  P.rel = P.amb >= 1.3 || (p.ovr >= startersAvg(d) + 4 && myRep < 4);     // quer cláusula de saída para um clube maior
  P.tit = P.amb >= 1.2 || (myRep < hisRep);                               // quer ouvir que o time vai brigar por títulos
  return P;
}
const PROMS = [['','Nenhuma'],['tit','Brigar por títulos'],['cont','Vaga continental'],['start','Ser titular'],['proj','Projeto de longo prazo']];
const PROM_TXT = {tit:'brigar por títulos', cont:'disputar vaga em competição continental', start:'ser titular', proj:'fazer parte de um projeto de longo prazo'};
const PF_TXT = {money:'salário alto', luvas:'dinheiro na assinatura (luvas)', play:'garantia de jogar', amb:'um projeto para brigar por títulos', bonus:'bônus por desempenho'};
function profileTalk(P){
  const top = ['money','luvas','play','amb','bonus'].sort((a,b)=>P[b]-P[a]).slice(0,2).map(k=>PF_TXT[k]);
  const yrs = P.desY >= 4 ? 'contrato longo' : P.desY <= 2 ? 'contrato curto' : null;
  return `O empresário adianta: ele valoriza ${top.join(' e ')}${yrs && P.sec >= 1.1 ? `, e quer ${yrs}` : ''}${P.rel ? '. Pode pedir cláusula de saída' : ''}.`;
}
function negotiate(d, p, opts){
  const w = d.w, P = plyNeg(d, p, opts), exp = P.exp, demand = () => P.D;
  if(P.closed && P.closed > (w.date||0)){ toast(`${p.name} não quer conversar agora. Tente de novo em ${P.closed - (w.date||0)} dias.`, 3400); opts.onCancel && opts.onCancel(); opts.onFail && opts.onFail(); return; }
  const curWage = p.ctr && p.ctr.wage ? p.ctr.wage : pWage(p);
  const attacker = ['ATA','SA','PD','PE','MEI'].includes(p.pos), BK = bonusKind(p), BL = BONUS_KIND[BK];
  const pf = P.pf;
  const st = {type: p.ctr && p.ctr.type==='prod' ? 'prod' : 'fixo', y: opts.loan ? 0 : (p.age>=31 ? 1 : 3), wage: r3(curWage), luvas:0, role:exp, bGoal:false, bTitle:false, rel:false, pTit:false, prom:'', bGoalV: r3(curWage*.12), bTitleV: r3(curWage*2), relV: r3(pValue(p)*2), base: r3(curWage*.55), game: r3(curWage*.13*1.2), goal: r3(curWage*(BK==='g' ? .2 : BK==='a' ? .16 : .14))};
  let reply = opts.renew && P.I < .3 ? `"${esc(p.name.split(' ')[0])} anda insatisfeito. Vai ser difícil convencê-lo." ${profileTalk(pf)}` : profileTalk(pf), tone = 'info';
  const luvasOpts = [[0,'Sem luvas'],[3,'3 salários'],[6,'6 salários'],[12,'12 salários']];
  const playShare = {imp:.95, tit:.8, rod:.55, res:.3, jov:.4};
  const gpm = BK==='g' ? 1.6 : BK==='a' ? 1.1 : 1.2;   // quantas vezes por mês ele bate o objetivo da posição
  const estProd = () => st.base + st.game*4*playShare[st.role] + st.goal*gpm*playShare[st.role];
  const monthly = () => st.type==='prod' ? st.base : st.wage;
  const luv = () => monthly()*st.luvas;
  const rk = id => (CROLES.find(r=>r.id===id)||{rank:2}).rank;
  // pontuação da proposta (≥ 0 = ele assina). Sem sorte: igualar o que ele pediu é suficiente.
  // cada parte da proposta pesa conforme o perfil dele (salário, luvas, jogar, segurança, ambição, bônus)
  const parts = (o=st) => {
    const offer = o.type==='prod' ? (o.base + o.game*4*playShare[o.role] + o.goal*gpm*playShare[o.role]) : o.wage;
    const months = opts.loan ? 12 : Math.max(12, o.y*12), mon = o.type==='prod' ? o.base : o.wage;
    const x = {};
    x.money = (offer/demand() - 1)*2.4*pf.money;
    x.luvas = 2.4*pf.money*Math.pow(pf.luvas, 1.6)*.45*(opts.pre ? 1.4 : 1)*(o.luvas*mon)/(demand()*months);   // luvas valem conforme o gosto dele por dinheiro na mão
    const gk = clamp(o.bGoalV/Math.max(.0001, curWage*.12), 0, 3), tk = clamp(o.bTitleV/Math.max(.0001, curWage*2), 0, 3);
    x.bonus = o.type==='fixo' ? ((o.bGoal ? .05*Math.sqrt(gk) : 0) + (o.bTitle ? .03*Math.sqrt(tk) : 0))*pf.bonus
      : ((p.age<=24 ? .05 : p.age>=30 ? -.1 : 0) + (playShare[o.role] - .6)*.25 - (o.base < offer*.4 ? .1 : 0))*pf.bonus;
    const dr = rk(o.role) - rk(exp); x.play = (dr >= 0 ? Math.min(dr,1)*.08 : dr*.3)*pf.play;
    x.sec = opts.loan ? 0 : -Math.abs(o.y - pf.desY)*.07*pf.sec;
    // cláusula: quanto mais baixa, mais ele gosta (o valor de referência é 2× o valor de mercado)
    const rr = o.rel ? clamp(pValue(p)*2/Math.max(.001, o.relV), .25, 4) : 0;
    x.rel = o.rel ? (pf.rel ? .06 + .1*Math.log2(rr) : .02*Math.log2(rr))*pf.amb : pf.rel ? -.16*pf.amb : 0;
    o.pTit = o.prom==='tit' || o.prom==='cont';
    x.amb = o.prom==='tit' ? .05*pf.amb : o.prom==='cont' ? .03*pf.amb : pf.tit ? -.07*pf.amb : 0;
    if(o.prom==='start') x.play += .06*pf.play;
    if(o.prom==='proj') x.sec += (p.age <= 23 ? .05 : .02)*pf.sec;
    return x;
  };
  const score = (o=st) => Object.values(parts(o)).reduce((a,b)=>a+b, 0);
  const tog = (k, title, sub) => `<button class="tog sm ${st[k]?'on':''}" data-b="${k}"><span class="tt"><b>${title}</b><small>${sub}</small></span><span class="tsw"><i></i></span></button>`;
  const draw = bg => {
    bg.querySelector('.neg').innerHTML = `
      <div class="seg fseg"><button data-t="fixo" class="${st.type==='fixo'?'sel':''}">${icon('file-signature')} Fixo</button><button data-t="prod" class="${st.type==='prod'?'sel':''}">${icon('trending-up')} Produtividade</button></div>
      ${st.type==='fixo' ? `<div class="nrow"><span>Salário/mês</span>${moneyInput('wage', st.wage, true)}</div>`
        : `<div class="nrow"><span>Base/mês</span>${moneyInput('base', st.base, true)}</div>
           <div class="nrow"><span>Por jogo</span>${moneyInput('game', st.game, true)}</div>
           <div class="nrow"><span>${BL.n}</span>${moneyInput('goal', st.goal, true)}</div>`}
      ${opts.loan ? '' : `<div class="nrow"><span>Duração</span><div class="stepper sm"><button data-y="-1">−</button><div class="val">${yrsName(st.y)}</div><button data-y="1">+</button></div></div>`}
      <div class="fgrid2">
        ${opts.loan ? '' : `<div><small class="flab">Luvas ${st.luvas ? `(${moneyM(luv())})` : ''}</small><div class="chips" id="luv" data-title="Luvas na assinatura">${luvasOpts.map(([k,v])=>`<button class="chip ${st.luvas===k?'sel':''}" data-v="${k}">${v}</button>`).join('')}</div></div>`}
        <div><small class="flab">Função no elenco</small><div class="chips" id="rol" data-title="Função no elenco">${CROLES.map(r=>`<button class="chip ${st.role===r.id?'sel':''}" data-v="${r.id}">${r.name}</button>`).join('')}</div></div>
      </div>
      ${st.type==='fixo' ? `<div class="fgrid2">${tog('bGoal','Bônus '+BL.s, st.bGoal ? 'valor abaixo' : 'desligado')}${tog('bTitle','Bônus por título', st.bTitle ? 'valor abaixo' : 'desligado')}</div>
        ${st.bGoal ? `<div class="nrow"><span>${BL.n}</span>${moneyInput('bGoalV', st.bGoalV, true)}</div>` : ''}
        ${st.bTitle ? `<div class="nrow"><span>Por título</span>${moneyInput('bTitleV', st.bTitleV, true)}</div>` : ''}` : ''}
      ${opts.loan ? '' : `${tog('rel','Cláusula de saída', st.rel ? 'valor abaixo' : 'sem cláusula')}
        ${st.rel ? `<div class="nrow"><span>Multa de saída</span>${moneyInput('relV', st.relV, true)}</div>` : ''}
        <div class="nprom"><small class="flab">Promessa ao jogador</small><div class="chips" id="prom" data-title="Promessa">${PROMS.map(([k,v])=>`<button class="chip ${st.prom===k?'sel':''}" data-v="${k}">${v}</button>`).join('')}</div></div>`}`;
    const rb = bg.querySelector('.fi-reply.cl'); rb.hidden = true;
    bg.querySelectorAll('.neg [data-t]').forEach(b=>b.onclick=()=>{ st.type = b.dataset.t; draw(bg); });
    const YS = [.5,1,2,3,4,5];
    bg.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>{ st.y = YS[clamp(YS.indexOf(st.y) + +b.dataset.y, 0, YS.length-1)]; draw(bg); });
    bindMoneyInputs(bg.querySelector('.neg'), (k, vM, live)=>{ if(vM!=null) st[k] = r3(Math.max(0, vM)); if(!live) draw(bg); },
      (k, dir)=>{ const u = k==='relV' ? Math.max(.05, pValue(p)*.1) : k==='bTitleV' ? Math.max(.002, curWage*.25) : k==='wage'||k==='base' ? Math.max(.002, curWage*.05) : Math.max(.001, curWage*.02); st[k] = r3(Math.max(0, st[k] + dir*u)); draw(bg); });
    bg.querySelectorAll('#luv .chip').forEach(b=>b.onclick=()=>{ st.luvas = +b.dataset.v; draw(bg); });
    bg.querySelectorAll('#rol .chip').forEach(b=>b.onclick=()=>{ st.role = b.dataset.v; draw(bg); });
    bg.querySelectorAll('#prom .chip').forEach(b=>b.onclick=()=>{ st.prom = b.dataset.v; draw(bg); });
    bg.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{ st[b.dataset.b] = !st[b.dataset.b]; draw(bg); });
  };
  // resposta do jogador (variada; nunca pede mais do que já pediu)
  const answer = () => {
    const s = score();
    if(s >= -.0001) return {ok:true};
    const nm = esc(p.name.split(' ')[0]);
    if(P.refuse && s < -.5) return {say: pick([`"${nm} agradece, mas não pretende jogar no ${esc(myTeam(d).name)}."`, `"Ele quer continuar onde está. Só uma proposta muito acima mudaria isso."`]), tone:'bad'};
    if(P.lastV == null || s > P.lastV + Math.abs(P.lastV)*.03) P.D = r3(Math.max(P.D*.9, P.D - (P.D*.012)));   // ele cede um pouquinho só quando a proposta melhora
    // fala do que mais pesa PARA ELE e ainda não foi atendido
    const x = parts(), gaps = [];
    if(rk(st.role) < rk(exp)) gaps.push(['play', -x.play]);
    if(!opts.loan && Math.abs(st.y - pf.desY) >= 1) gaps.push(['sec', -x.sec]);
    if(pf.rel && !st.rel) gaps.push(['rel', .16*pf.amb]);
    if(pf.tit && !['tit','cont'].includes(st.prom)) gaps.push(['amb', .07*pf.amb]);
    if(pf.rel && st.rel && x.rel < 0) gaps.push(['relv', -x.rel]);
    if(!opts.loan && pf.luvas >= 1.1 && st.luvas < 12) gaps.push(['luvas', .05*pf.luvas]);
    if(st.type==='fixo' && !st.bGoal && pf.bonus >= 1.1) gaps.push(['bonus', .04*pf.bonus]);
    if(x.money < 0) gaps.push(['money', -x.money]);
    gaps.sort((a,b)=>b[1]-a[1]);
    const g = gaps[0] ? gaps[0][0] : 'money';
    if(s > -.06) return {say: pick([`"Estamos perto. Um pequeno ajuste e ${nm} assina."`, `"Quase lá. Ele quer só mais um detalhe."`])};
    if(g==='play') return {say:`"${nm} só vem se for ${roleName(exp).toLowerCase()} no elenco."`};
    if(g==='sec') return {say: st.y < pf.desY ? `"Ele quer mais segurança: contrato de ${pf.desY} anos."` : `"Ele não quer se prender tanto tempo. Prefere ${pf.desY} anos."`};
    if(g==='relv') return {say:`"A multa está alta demais. Ele quer uma cláusula mais baixa."`};
    if(g==='rel') return {say:`"Ele quer uma cláusula de saída caso um clube maior apareça."`};
    if(g==='amb') return {say:`"${nm} quer ouvir que o clube vai montar um time para brigar por títulos."`};
    if(g==='luvas'){ const L = [3,6,12].find(v=>v > st.luvas && score({...st, luvas:v}) >= 0); return {say: L ? `"Com luvas de ${L} salários ele assina hoje."` : `"Ele quer mais dinheiro na assinatura."`}; }
    if(g==='bonus') return {say:`"Ele quer ${BL.ask}."`};
    // salário: quanto de fixo faria ele assinar com o resto como está (linear no salário)
    if(st.type==='fixo'){ const s1 = score(), s2 = score({...st, wage: st.wage*1.1 + .001}), slope = (s2 - s1)/(st.wage*.1 + .001);
      if(slope > 0 && Math.random() < .7){ const need = ceilShown(st.wage + (-s1)/slope + .0002); return {say:`"${nm} assina por ${moneyM(need)} por mês."`}; } }
    return {say: pick([`"Está abaixo do que ${nm} espera."`, `"O empresário dele achou a proposta baixa."`, `"Ele quer uma proposta melhor para mudar de clube."`]), tone: s < -.5 ? 'bad' : ''};
  };
  const origin = p.from || (p.loanIn && p.loanIn.from) || (opts.renew ? myTeam(d).name : p.joinFrom) || '—';
  const oc = clubByName(d, origin) || myTeam(d), info = playerInfo(p);
  sheet(`<div class="ficha">
      ${fichaHead(opts.renew ? 'Renovação de contrato' : 'Contrato de trabalho', 'Ficha de inscrição do atleta')}
      <div class="fi-top sm">
        <div class="fi-photo">${avatar(lookFor(p),'jogador',oc)}</div>
        <div class="fi-data">
          ${ff('Nome', esc(p.name), 'wide')}
          <div class="fi-row f3">${ff('Idade', `${p.age} anos`)}${ff('Posição', posBadge(p.pos))}${ff('Perna', info.foot)}</div>
          <div class="fi-row f3">${ff('Geral', p.ovr)}${ff('Valor', moneyM(pValue(p)))}${ff(opts.renew ? 'Salário' : 'Ganha hoje', moneyM(curWage))}</div>
        </div>
      </div>
      <div class="neg"></div>
      ${negSceneHTML(d, {av: negSuit(d.look || lookFor({id:'eu'}), myTeam(d)), name: d.profile.name}, {av: negSuit(lookFor({id:'agente|' + p.id}), {}), name: `Empresário de ${p.name.split(' ').slice(-1)[0]}`}, 'do jogador')}
      <div class="fi-reply cl" hidden>${icon('message-square')}<p></p></div>
      ${sigRow('Assinatura do atleta', 'Pelo clube')}
    </div>
    ${fichaBtns('Desistir', 'Propor')}`,
  (bg, close)=>{
    draw(bg); negSceneSay(bg, '', reply, tone, P.irr || 0);
    bg.querySelector('[data-close]').onclick = ()=>{ close(); save(); opts.onCancel && opts.onCancel(); opts.onFail && opts.onFail(); };
    bg.querySelector('[data-send]').onclick = ()=>{
      if(!fitsCash(d, luv())) return;
      { const share = opts.loan ? (opts.share ?? 100)/100 : 1, now = w.squad.includes(p) ? wageOf(p) : 0;
        if(!fitsWage(d, monthly()*share - now - (opts.freed||0))) return; }
      const mine = `${st.type==='prod' ? `Produtividade: ${moneyM(st.base)} fixo + bônus` : `Salário de ${moneyM(st.wage)}`}${opts.loan ? '' : `, ${st.y < 1 ? '6 meses' : st.y + (st.y > 1 ? ' anos' : ' ano')}`}${st.luvas ? `, luvas de ${st.luvas} salários` : ''}.`;
      const IR = negIrr(P, score()), kTerms = JSON.stringify(st); IR.same = P.lastK === kTerms; P.lastK = kTerms;   // mesma proposta = mesmos termos
      let r = IR.same ? {say: pick(['"É a mesma proposta de antes. Assim ele não assina."', '"Vocês só repetiram a oferta."', '"Nada mudou. A resposta é a mesma."']), tone:'bad'} : answer();
      if(!r.ok){
        const irr = IR.bump(r.tone==='bad');
        if(irr >= 100){ P.irr = 0; P.lastV = null; P.lastK = null; P.closed = (w.date||0) + 20;
          negSceneSay(bg, mine, pick([`"Chega. ${esc(p.name.split(' ')[0])} não quer mais conversar com vocês."`, '"O jogador perdeu a paciência e encerrou a negociação."']), 'bad', 100);
          bg.querySelectorAll('[data-send]').forEach(b=>b.disabled = true); save(); return; }
        reply = r.say; tone = r.tone || ''; save(); draw(bg); negSceneSay(bg, mine, reply, tone, irr); return; }
      if(bg._signing) return; bg._signing = true; bg.querySelectorAll('.fi-btns button').forEach(b=>b.disabled = true);
      reply = ''; draw(bg); negSceneSay(bg, mine, pick(['"Fechado! Ele aceita."','"Temos um acordo."','"Ele vai assinar."']), 'good', 0); P.irr = 0; P.lastV = null; P.lastK = null;
      signFlow(bg, [[0, p.name], [1, d.profile.name]], 'Registrado').then(()=>{
        close(); w.money -= luv(); if(p.neg) delete p.neg[opts.renew ? 'renew' : 'ply'];
        p.ctr = st.type==='prod'
          ? {type:'prod', y: opts.loan ? 1 : st.y, endMid: !opts.loan && st.y < 1 && (w.date||0) < dayIdx(7,1), wage:r3(st.base), role:st.role, bApp:r3(st.game), bGoal:r3(st.goal), bKind:BK, bTitle:0}
          : {type:'fixo', y: opts.loan ? 1 : st.y, endMid: !opts.loan && st.y < 1 && (w.date||0) < dayIdx(7,1), wage:r3(st.wage), role:st.role, bApp:0, bGoal: st.bGoal ? r3(st.bGoalV) : 0, bKind:BK, bTitle: st.bTitle ? r3(st.bTitleV) : 0};
        if(st.rel) p.ctr.release = r3(st.relV);
        if(st.prom){ p.ctr.prom = st.prom; p.ctr.promTit = w.season + (opts.pre ? 1 : 0); }
        p.mor = clamp((p.mor??70) + (st.role===exp ? 6 : rk(st.role)>rk(exp) ? 10 : -6), 0, 100);
        opts.onDone && opts.onDone();
      });
    };
  }, 'fsheet');
}

/* =========================================================================
   Mesa de negociação: dois bonecos de terno conversando na mesma tela da proposta.
   A sua fala e a resposta aparecem em balões; no meio, a irritação do outro lado
   enche a cada recusa (mais ainda se a proposta for repetida) e, cheia, ele desiste.
   ========================================================================= */
function negSuit(look, club){ return avatar({...look, outfit:'terno', glasses: look.glasses || 'nao'}, 'treinador', club || {}); }
function negSceneHTML(d, left, right, who){
  return `<div class="ngs" data-ngs>
    <div class="ngs-p l"><div class="ngs-av">${left.av}</div><small>${esc(left.name)}</small><div class="ngs-b l" hidden></div></div>
    <div class="ngs-m"><small>Irritação ${esc(who)}</small><div class="ngs-bar"><i style="height:0%"></i></div><b>0%</b></div>
    <div class="ngs-p r"><div class="ngs-av">${right.av}</div><small>${esc(right.name)}</small><div class="ngs-b r" hidden></div></div>
  </div>`;
}
/* mostra a rodada: primeiro a sua fala, depois a resposta (com o boneco reagindo) */
function negSceneSay(bg, mine, reply, tone, irr){
  const S = bg.querySelector('[data-ngs]'); if(!S) return;
  const bl = S.querySelector('.ngs-b.l'), br = S.querySelector('.ngs-b.r'), pl = S.querySelector('.ngs-p.l'), pr = S.querySelector('.ngs-p.r');
  const bar = S.querySelector('.ngs-bar i'), pct = S.querySelector('.ngs-m b'), v = clamp(Math.round(irr||0), 0, 100);
  clearTimeout(S._t);
  if(mine){ bl.innerHTML = mine; bl.hidden = false; bl.classList.remove('pop'); void bl.offsetWidth; bl.classList.add('pop'); pl.classList.add('talk'); br.hidden = true; }
  const answer = ()=>{ pl.classList.remove('talk');
    if(reply){ br.innerHTML = reply; br.hidden = false; br.className = `ngs-b r pop ${tone||''}`; pr.classList.add('talk'); setTimeout(()=>pr.classList.remove('talk'), 900); }
    bar.style.height = v + '%'; bar.style.background = v >= 75 ? '#e0453a' : v >= 45 ? '#e8a33a' : '#4caf78'; pct.textContent = v + '%';
    pr.classList.toggle('mad', v >= 60); pr.classList.toggle('fury', v >= 90);
    if(tone==='bad' || v >= 60){ pr.classList.remove('shake'); void pr.offsetWidth; pr.classList.add('shake'); } };
  if(mine) S._t = setTimeout(answer, 650); else answer();
  S.scrollIntoView && S.scrollIntoView({block:'nearest'});
}
/* irritação: recusar irrita; repetir a mesma proposta (ou pior) irrita muito; melhorar bem acalma um pouco */
function negIrr(N, val){
  const last = N.lastV, same = last != null && val <= last + Math.abs(last)*.005 + 1e-6, better = last == null || val > last + Math.abs(last)*.03;
  return {same, better, bump: refusedBad => { N.irr = clamp((N.irr||0) + (same ? 30 : refusedBad ? 18 : 11) - (last != null && val > last + Math.abs(last)*.08 ? 7 : 0), 0, 100); N.lastV = last == null ? val : Math.max(last, val); return N.irr; }};
}
