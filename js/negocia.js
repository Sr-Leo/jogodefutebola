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

/* estado da conversa com o clube dono do jogador (fica salvo: sair e voltar não zera) */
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
  let mode = 'buy', cash = r3(V), pay = 'vista', sellOn = false, swaps = [], loanType = 'opt', loanFee = 0, share = 100, reply = '', tone = '';
  const payF = () => pay==='vista' ? 1 : pay==='mensal' ? .96 : .97;
  const total = () => r3(cash * (pay==='mensal' ? 1.05 : pay==='tri' ? 1.04 : 1));
  const swapEff = () => swaps.reduce((s,id)=>{ const q = pById(d,id); return s + (q ? swapValue(d, q, owner) : 0); }, 0);
  const effOf = (c=cash, pv=pay, so=sellOn, sw=swapEff()) => c*(pv==='vista'?1:pv==='mensal'?.96:.97) + sw + (so ? V*.1 : 0);
  const loanBuy = () => r3(V*({simple:0, opt:1.05, mand:.95})[loanType]);
  const loanReq = () => N.loanFree ? 0 : r3(V*N.loanRate*({simple:1.3, opt:1, mand:.6})[loanType]);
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
      <div class="nrow"><span>Taxa oferecida</span>${moneyInput('lfee', loanFee, true)}</div>
      <div class="nrow"><span>Seu clube paga do salário</span><div class="stepper sm"><button data-sh="-10">−</button><div class="val">${share}%</div><button data-sh="10">+</button></div></div>`;
    const rb = bg.querySelector('.fi-reply.cl'); rb.hidden = !reply; rb.className = `fi-reply cl ${tone}`; rb.querySelector('p').innerHTML = reply;
    bindMoneyInputs(bg.querySelector('.bsx'), (k, vM)=>{ if(k==='cash'){ cash = vM==null ? cash : r3(Math.max(0, vM)); } else { loanFee = vM==null ? 0 : r3(Math.max(0, vM)); } draw(bg); },
      (k, dir)=>{ if(k==='cash') cash = r3(Math.max(0, cash + dir*Math.max(.05, V*.025))); else loanFee = r3(Math.max(0, loanFee + dir*Math.max(.01, V*.005))); draw(bg); });
    bg.querySelectorAll('#pay .chip').forEach(b=>b.onclick=()=>{ pay = b.dataset.v; draw(bg); });
    bg.querySelectorAll('#lt .chip').forEach(b=>b.onclick=()=>{ loanType = b.dataset.v; draw(bg); });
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
      const c = r3(Math.max(0, (newA - swapEff() - (sellOn ? V*.1 : 0)) / payF()));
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
  sheet(`<div class="ficha">
      ${fichaHead('Pedido de transferência', 'Negociação entre clubes')}
      <div class="fi-clubs">${clubBox(owner, 'Clube cedente', p.from)}${icon('arrow-right')}${clubBox(me, 'Clube de destino')}</div>
      <div class="fi-row f4">${ff('Atleta', esc(p.name.split(' ').slice(-1)[0]))}${ff('Posição', posBadge(p.pos))}${ff('Idade', p.age)}${ff('Geral', p.ovr)}</div>
      <div class="fi-row f3">${ff('Valor de mercado', moneyM(V))}${ff('Contrato até', p.cy ? w.season + p.cy - 1 : '—')}${ff('Verba', moneyM(bud(d).tr))}</div>
      ${banned(d)?`<p class="fi-warn">${icon('ban')} Transferban: caixa negativo.</p>`:''}
      <div class="seg fseg"><button data-mode="buy">${icon('coins')} Compra</button><button data-mode="loan">${icon('repeat')} Empréstimo</button></div>
      <div class="bsx"></div>
      <div class="fi-reply cl" hidden>${icon('message-square')}<p></p></div>
      ${sigRow(`Pelo ${esc(me.name)}`, `Pelo ${esc(p.from)}`)}
    </div>
    ${fichaBtns('Fechar', 'Enviar')}`,
  (bg, close)=>{
    draw(bg);
    bg.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{ mode = b.dataset.mode; reply = ''; draw(bg); });
    bg.querySelector('[data-close]').onclick = close;
    bg.querySelector('[data-send]').onclick = ()=>{
      if(!w.window){ toast('A janela de transferências está fechada'); return; }
      if(banned(d)){ toast('Transferban: o clube não pode contratar com caixa negativo'); return; }
      if(w.squad.length - swaps.length >= 32){ toast('Elenco cheio (máx. 32)'); return; }
      const upfront = mode==='loan' ? loanFee : pay==='vista' ? cash : pay==='mensal' ? total()/6 : total()/4;
      if(upfront > w.money + .0005){ toast('Caixa insuficiente'); return; }
      if(!fitsTransfer(d, mode==='loan' ? loanFee : total())) return;
      const r = mode==='loan' ? answerLoan() : answerBuy();
      if(!r.ok){ reply = r.say; tone = r.tone || ''; save(); draw(bg); bg.querySelector('.fi-reply.cl').scrollIntoView({block:'nearest'}); return; }
      if(bg._signing) return; bg._signing = true; bg.querySelectorAll('.fi-btns button,[data-mode]').forEach(b=>b.disabled = true);
      reply = ''; draw(bg);
      signFlow(bg, [[0, d.profile.name], [1, presidentOf(d, p.from)]], 'Aprovado').then(()=>{ close();
        N.A = mode==='loan' ? N.A : r3(effOf());   // o acordo com o clube fica valendo
        const freed = swaps.reduce((s,id)=>s + wageOf(pById(d,id)||{ctr:{wage:0}}), 0);
        negotiate(d, p, {loan: mode==='loan', share, freed, onDone: ()=>{
          const from = p.from;
          if(mode==='loan'){ w.money -= loanFee; spendTransfer(d, loanFee); p.loanIn = {from, buy:loanBuy(), type:loanType, share}; }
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
          delete p.ask; delete p.from; delete p.cy; delete p.neg;
          w.squad.push(p); dropFromSources(d, p); delete p.fromId;
          logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from, to:me.name, fee: mode==='loan' ? loanFee : cash, kind: mode==='loan' ? 'empréstimo' : swaps.length ? 'troca' : 'compra'});
          news(d, mode==='loan'?'repeat':'pen-line', mode==='loan'
            ? `${p.name} chega emprestado pelo ${from} (pagamos ${share}% do salário)${loanType==='opt'?' com opção de compra':loanType==='mand'?' com obrigação de compra':''}.`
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
    P = p.neg[key] = {s:w.season, D:r3(D), I, refuse, exp, said:0};
  }
  return P;
}
function negotiate(d, p, opts){
  const w = d.w, P = plyNeg(d, p, opts), exp = P.exp, demand = () => P.D;
  const curWage = p.ctr && p.ctr.wage ? p.ctr.wage : pWage(p);
  const attacker = ['ATA','SA','PD','PE','MEI'].includes(p.pos);
  const st = {type: p.ctr && p.ctr.type==='prod' ? 'prod' : 'fixo', y: opts.loan ? 0 : (p.age>=31 ? 1 : 3), wage: r3(curWage), luvas:0, role:exp, bGoal:false, bTitle:false, base: r3(curWage*.55), game: r3(curWage*.13*1.2), goal: r3(curWage*.2*(attacker?1:.6))};
  let reply = opts.renew && P.I < .3 ? `"${esc(p.name.split(' ')[0])} anda insatisfeito. Vai ser difícil convencê-lo."` : '', tone = '';
  const luvasOpts = [[0,'Sem luvas'],[3,'3 salários'],[6,'6 salários'],[12,'12 salários']];
  const playShare = {imp:.95, tit:.8, rod:.55, res:.3, jov:.4};
  const gpm = attacker ? 1.6 : ['MC','MD','ME','VOL'].includes(p.pos) ? .6 : .2;
  const estProd = () => st.base + st.game*4*playShare[st.role] + st.goal*gpm*playShare[st.role];
  const monthly = () => st.type==='prod' ? st.base : st.wage;
  const luv = () => monthly()*st.luvas;
  const rk = id => (CROLES.find(r=>r.id===id)||{rank:2}).rank;
  // pontuação da proposta (≥ 0 = ele assina). Sem sorte: igualar o que ele pediu é suficiente.
  const score = (o=st) => {
    const offer = o.type==='prod' ? (o.base + o.game*4*playShare[o.role] + o.goal*gpm*playShare[o.role]) : o.wage;
    let s = (offer/demand() - 1)*2.4 + [0,.14,.28,.48][[0,3,6,12].indexOf(o.luvas)];
    if(o.type==='fixo') s += (o.bGoal ? (attacker ? .07 : .03) : 0) + (o.bTitle ? .05 : 0);
    else { s += (p.age<=24 ? .05 : p.age>=30 ? -.1 : 0) + (playShare[o.role] - .6)*.25 - (o.base < offer*.4 ? .1 : 0); }
    const dr = rk(o.role) - rk(exp); s += dr >= 0 ? Math.min(dr,1)*.12 : dr*.32;
    if(!opts.loan) s += p.age>=30 ? (o.y>=2 ? .08 : -.12) : p.age<=23 ? (o.y>=4 ? -.06 : .04) : 0;
    if(opts.pre) s += o.luvas >= 6 ? .05 : o.luvas >= 3 ? -.04 : -.14;
    return s;
  };
  const tog = (k, title, sub) => `<button class="tog sm ${st[k]?'on':''}" data-b="${k}"><span class="tt"><b>${title}</b><small>${sub}</small></span><span class="tsw"><i></i></span></button>`;
  const draw = bg => {
    bg.querySelector('.neg').innerHTML = `
      <div class="seg fseg"><button data-t="fixo" class="${st.type==='fixo'?'sel':''}">${icon('file-signature')} Fixo</button><button data-t="prod" class="${st.type==='prod'?'sel':''}">${icon('trending-up')} Produtividade</button></div>
      ${st.type==='fixo' ? `<div class="nrow"><span>Salário/mês</span>${moneyInput('wage', st.wage, true)}</div>`
        : `<div class="nrow"><span>Base/mês</span>${moneyInput('base', st.base, true)}</div>
           <div class="nrow"><span>Por jogo</span>${moneyInput('game', st.game, true)}</div>
           <div class="nrow"><span>Por gol</span>${moneyInput('goal', st.goal, true)}</div>`}
      ${opts.loan ? '' : `<div class="nrow"><span>Duração</span><div class="stepper sm"><button data-y="-1">−</button><div class="val">${st.y} ${st.y===1?'ano':'anos'}</div><button data-y="1">+</button></div></div>`}
      <div class="fgrid2">
        ${opts.loan ? '' : `<div><small class="flab">Luvas ${st.luvas ? `(${moneyM(luv())})` : ''}</small><div class="chips" id="luv" data-title="Luvas na assinatura">${luvasOpts.map(([k,v])=>`<button class="chip ${st.luvas===k?'sel':''}" data-v="${k}">${v}</button>`).join('')}</div></div>`}
        <div><small class="flab">Função no elenco</small><div class="chips" id="rol" data-title="Função no elenco">${CROLES.map(r=>`<button class="chip ${st.role===r.id?'sel':''}" data-v="${r.id}">${r.name}</button>`).join('')}</div></div>
      </div>
      ${st.type==='fixo' ? `<div class="fgrid2">${tog('bGoal','Bônus por gol', moneyM(st.wage*.12))}${tog('bTitle','Bônus por título', moneyM(st.wage*2))}</div>` : ''}`;
    const rb = bg.querySelector('.fi-reply.cl'); rb.hidden = !reply; rb.className = `fi-reply cl ${tone}`; rb.querySelector('p').innerHTML = reply;
    bg.querySelectorAll('.neg [data-t]').forEach(b=>b.onclick=()=>{ st.type = b.dataset.t; draw(bg); });
    bg.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>{ st.y = clamp(st.y + +b.dataset.y, 1, 5); draw(bg); });
    bindMoneyInputs(bg.querySelector('.neg'), (k, vM)=>{ if(vM!=null) st[k] = r3(Math.max(0, vM)); draw(bg); },
      (k, dir)=>{ const u = k==='wage'||k==='base' ? Math.max(.002, curWage*.05) : Math.max(.001, curWage*.02); st[k] = r3(Math.max(0, st[k] + dir*u)); draw(bg); });
    bg.querySelectorAll('#luv .chip').forEach(b=>b.onclick=()=>{ st.luvas = +b.dataset.v; draw(bg); });
    bg.querySelectorAll('#rol .chip').forEach(b=>b.onclick=()=>{ st.role = b.dataset.v; draw(bg); });
    bg.querySelectorAll('[data-b]').forEach(b=>b.onclick=()=>{ st[b.dataset.b] = !st[b.dataset.b]; draw(bg); });
  };
  // resposta do jogador (variada; nunca pede mais do que já pediu)
  const answer = () => {
    const s = score();
    if(s >= -.0001) return {ok:true};
    const nm = esc(p.name.split(' ')[0]);
    if(P.refuse && s < -.5) return {say: pick([`"${nm} agradece, mas não pretende jogar no ${esc(myTeam(d).name)}."`, `"Ele quer continuar onde está. Só uma proposta muito acima mudaria isso."`]), tone:'bad'};
    P.D = r3(Math.max(P.D*.9, P.D - (P.D*.012)));   // cada rodada ele cede um pouquinho
    if(rk(st.role) < rk(exp) && Math.random() < .7) return {say:`"${nm} só vem se for ${roleName(exp).toLowerCase()} no elenco."`};
    if(!opts.loan && p.age>=30 && st.y < 2 && Math.random() < .6) return {say:`"Na idade dele, quer pelo menos 2 anos de contrato."`};
    if(!opts.loan && st.luvas < 6 && score({...st, luvas:6}) >= 0 && Math.random() < .45) return {say:`"Com luvas de 6 salários ele assina hoje."`};
    if(st.type==='fixo' && !st.bGoal && attacker && score({...st, bGoal:true}) >= 0 && Math.random() < .5) return {say:`"Coloca um bônus por gol e ele assina."`};
    if(s > -.1) return {say: pick([`"Estamos perto. Um pequeno ajuste e ${nm} assina."`, `"Quase lá. Ele quer só mais um detalhe."`])};
    // quanto de salário fixo faria ele assinar com o resto como está
    if(st.type==='fixo' && Math.random() < .6){ const need = r3(st.wage + (-s)/2.4*demand() + .0005); return {say:`"${nm} assina por ${moneyM(need)} por mês."`}; }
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
      <div class="fi-reply cl" hidden>${icon('message-square')}<p></p></div>
      ${sigRow('Assinatura do atleta', 'Pelo clube')}
    </div>
    ${fichaBtns('Desistir', 'Propor')}`,
  (bg, close)=>{
    draw(bg);
    bg.querySelector('[data-close]').onclick = ()=>{ close(); save(); opts.onCancel && opts.onCancel(); opts.onFail && opts.onFail(); };
    bg.querySelector('[data-send]').onclick = ()=>{
      if(luv() > w.money + .0001){ toast('Caixa insuficiente para as luvas'); return; }
      { const share = opts.loan ? (opts.share ?? 100)/100 : 1, now = w.squad.includes(p) ? wageOf(p) : 0;
        if(!fitsWage(d, monthly()*share - now - (opts.freed||0))) return; }
      const r = answer();
      if(!r.ok){ reply = r.say; tone = r.tone || ''; save(); draw(bg); return; }
      if(bg._signing) return; bg._signing = true; bg.querySelectorAll('.fi-btns button').forEach(b=>b.disabled = true);
      reply = ''; draw(bg);
      signFlow(bg, [[0, p.name], [1, d.profile.name]], 'Registrado').then(()=>{
        close(); w.money -= luv(); if(p.neg) delete p.neg[opts.renew ? 'renew' : 'ply'];
        p.ctr = st.type==='prod'
          ? {type:'prod', y: opts.loan ? 1 : st.y, wage:r3(st.base), role:st.role, bApp:r3(st.game), bGoal:r3(st.goal), bTitle:0}
          : {type:'fixo', y: opts.loan ? 1 : st.y, wage:r3(st.wage), role:st.role, bApp:0, bGoal: st.bGoal ? r3(st.wage*.12) : 0, bTitle: st.bTitle ? r3(st.wage*2) : 0};
        p.mor = clamp((p.mor??70) + (st.role===exp ? 6 : rk(st.role)>rk(exp) ? 10 : -6), 0, 100);
        opts.onDone && opts.onDone();
      });
    };
  }, 'fsheet');
}
