/* =========================================================
   FICHAS DE NEGOCIAÇÃO (papel): venda, anúncio, empréstimo de saída
   e contrato do técnico com as metas da diretoria por ano.
   ========================================================= */
const r3 = v => Math.round(v*1e9)/1e9;   // valor exato (sem arredondar o que foi digitado)
const fichaBtns = (no, yes, extra='') => `<div class="fi-btns">${`<button class="btn-ghost" data-close>${no}</button>`}${extra}<button class="btn-next" data-send>${yes}</button></div>`;
function athleteRows(d, p){
  return `<div class="fi-row">${ff('Atleta', esc(p.name), 'wide')}${ff('Posição', posBadge(p.pos))}</div>
    <div class="fi-row f4">${ff('Idade', p.age)}${ff('Geral', p.ovr)}${ff('Jogos', p.apps||0)}${ff('Gols', p.goals||0)}</div>
    <div class="fi-row">${ff('Valor de mercado', moneyM(pValue(p)))}${ff('Salário', `${moneyM(wageOf(p))}/mês`)}</div>`;
}
const clubBox = (c, label, name) => `<div class="fi-club">${c ? crest(c,34) : ''}<div><small>${label}</small><b>${esc(name || (c && c.name) || '—')}</b></div></div>`;

/* ---------- proposta recebida: negociamos como quem vende ---------- */
function sellSheet(d, p, buyerName, amount, o={}){
  const w = d.w, me = myTeam(d), bc = clubByName(d, buyerName);
  if(!w.squad.includes(p)){ toast('Ele não está mais no elenco'); return; }
  // quanto o comprador topa pagar no máximo (fica igual para esta proposta)
  const top = r3(amount * (1.06 + (hashId(p.id + buyerName) % 30)/100));
  let offer = r3(amount), ask = r3(Math.max(amount*1.15, p.listed || 0)), reply = '', tone = '';
  const draw = bg => {
    bg.querySelector('.svx').innerHTML = `
      <div class="fi-sec">Oferta do ${esc(buyerName)}</div>
      <div class="fi-big"><small>Eles pagam à vista</small><b>${moneyM(offer)}</b><em class="${offer >= pValue(p) ? 'up' : 'down'}">${Math.round(offer/pValue(p)*100)}% do valor de mercado</em></div>
      <div class="fi-sec">Sua pedida (contraproposta)</div>
      ${moneyInput('ask', ask)}
      ${p.sellOn ? `<p class="hint">${icon('percent')} O ${esc(p.sellOn.club)} fica com ${Math.round(p.sellOn.pct*100)}% desta venda (cláusula de revenda).</p>` : ''}
      `;
    bindMoneyInputs(bg.querySelector('.svx'), (k, vM, live)=>{ if(vM!=null) ask = r3(live ? vM : Math.max(offer, vM)); if(!live) draw(bg); }, (k, dir)=>{ ask = r3(Math.max(offer, ask + dir*Math.max(.05, pValue(p)*.05))); draw(bg); });
  };
  sheet(`<div class="ficha">
      ${fichaHead('Proposta de compra recebida', 'Registro de negociação entre clubes')}
      <div class="fi-clubs">${clubBox(me, 'Clube cedente (você)')}${icon('arrow-right')}${clubBox(bc, 'Clube interessado', buyerName)}</div>
      ${athleteRows(d, p)}
      ${!w.window ? `<p class="fi-warn">${icon('clock')} Janela fechada: a venda só pode ser concluída com ela aberta.</p>` : ''}
      <div class="svx"></div>
      ${negSceneHTML(d, {av: negSuit(d.look || lookFor({id:'eu'}), me), name: d.profile.name}, {av: negSuit(lookFor({id:'pres|' + buyerName}), bc || {}), name: presidentOf(d, buyerName)}, 'do clube')}
      ${sigRow(`Pelo ${esc(me.name)}`, `Pelo ${esc(buyerName)}`)}
    </div>
    <div class="fi-btns three"><button class="btn-ghost" data-close>Recusar</button><button class="btn-ghost dark" data-counter>Contrapropor</button><button class="btn-next" data-send>Aceitar</button></div>`,
  (bg, close)=>{
    draw(bg); const N = {irr:0};
    negSceneSay(bg, '', pick([`"Queremos o ${esc(p.name.split(' ').slice(-1)[0])}. Oferecemos ${moneyM(offer)}."`, `"Temos uma proposta de ${moneyM(offer)} pelo jogador."`]), '', 0);
    const lock = ()=>bg.querySelectorAll('.fi-btns button').forEach(b=>b.disabled = true);
    const finish = fee => {
      const bc = clubByName(d, buyerName) || {name:buyerName, rep:2}, nope = playerRefusesMove(d, p, bc, myTeam(d));
      if(nope){ lock(); toast(nope.replace(/"/g,''), 4200); if(o.msg){ o.msg.done = `${p.name} recusou a transferência.`; } p.mor = clamp((p.mor ?? 70) - 3, 0, 100); news(d,'user-x',`Negócio desfeito: ${p.name} recusou se transferir para o ${buyerName}.`); save(); setTimeout(()=>{ close(); refresh(); }, 1400); return; }
      lock();
      signFlow(bg, [[0, d.profile.name], [1, presidentOf(d, buyerName)]], 'Vendido').then(()=>{ close();
        const cut = p.sellOn ? r3(fee*p.sellOn.pct) : 0, net = r3(fee - cut);
        w.money += net; addTransfer(d, net); removeFromSquad(d, p); delete p.sellOn;
        logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from:me.name, to:buyerName, fee, kind:'venda'});
        news(d,'arrow-left-right',`${p.name} vendido ao ${buyerName} por ${moneyM(fee)}.`);
        if(o.msg){ o.msg.done = `Vendido por ${moneyM(fee)}.`; } save(); refresh(); toast('Venda concluída'); }); };
    bg.querySelector('[data-close]').onclick = ()=>{ if(o.msg){ o.msg.done = 'Proposta recusada.'; save(); } close(); refresh(); };
    bg.querySelector('[data-send]').onclick = ()=>{
      if(!w.window){ toast('A janela está fechada: a venda só pode ser feita com ela aberta'); return; }
      if(w.squad.length <= 16){ toast('Elenco mínimo é de 16 jogadores'); return; }
      finish(offer); };
    bg.querySelector('[data-counter]').onclick = ()=>{
      if(ask <= offer + .0005){ toast('Digite uma pedida maior que a oferta'); return; }
      tone = ''; const mine = `Queremos ${moneyM(ask)} pelo ${esc(p.name.split(' ').slice(-1)[0])}.`;
      // pedir muito acima do que eles podem (ou repetir a pedida) irrita; cheia, eles desistem da compra
      const same = N.lastAsk != null && Math.abs(ask - N.lastAsk) < .0005, far = ask > top*1.15; N.lastAsk = ask;
      const say = (txt, tn) => { reply = txt; tone = tn || ''; draw(bg); negSceneSay(bg, mine, txt, tn, N.irr); };
      if(ask <= top){ offer = ask; N.irr = Math.max(0, N.irr - 10); return say(`"Fechado: ${moneyM(ask)}." Toque em Aceitar para assinar.`, 'good'); }
      N.irr = clamp(N.irr + (same ? 30 : far ? 22 : 12), 0, 100);
      if(N.irr >= 100){ lock(); if(o.msg){ o.msg.done = `O ${buyerName} desistiu da compra.`; } news(d,'user-x',`O ${buyerName} desiste de contratar ${p.name} depois de muita insistência.`); save();
        negSceneSay(bg, mine, pick(['"Assim não dá. Desistimos da compra."', '"Vocês estão pedindo demais. Vamos procurar outro jogador."']), 'bad', 100); setTimeout(()=>{ close(); refresh(); }, 2200); return; }
      offer = floorShown(offer);
      if(offer >= top - .0005) return say(pick(['"Não temos como subir mais."','"Esse é o nosso limite. Aceita ou fica com o jogador."']), 'bad');
      if(same) return say(pick(['"Vocês repetiram a pedida. Nossa oferta continua a mesma."', '"Já respondemos esse valor."']), 'bad');
      const up = r3(Math.min(top, offer + (Math.min(ask, top*1.3) - offer)*rnd(.3,.55)));
      const small = up - offer < pValue(p)*.02; offer = up;
      say(small ? pick(['"Melhoramos um pouco, mas estamos chegando no limite."','"Dá para subir só um pouco."']) : pick([`"Esse valor é alto para nós. Subimos para ${moneyM(up)}."`, `"Vamos fazer um esforço: ${moneyM(up)}."`])); };
  });
}

/* ---------- anúncio na lista de transferências ---------- */
function listSheet(d, p){
  let pct = p.listed ? Math.round(p.listed/pValue(p)*100) : 110;
  const me = myTeam(d);
  sheet(`<div class="ficha">
      ${fichaHead('Anúncio de transferência', 'Lista de atletas disponíveis')}
      <div class="fi-clubs single">${clubBox(me, 'Clube cedente')}</div>
      ${athleteRows(d, p)}
      <div class="fi-sec">Preço pedido</div>
      <div id="lvw"></div><p class="hint" id="lh"></p>
      <p class="hint">Enquanto a janela estiver aberta, clubes interessados mandam propostas para as suas mensagens; você negocia cada uma na ficha.</p>
    </div>
    <div class="fi-btns">${p.listed ? '<button class="btn-ghost" data-off>Tirar da lista</button>' : '<button class="btn-ghost" data-close>Cancelar</button>'}<button class="btn-next" data-send>Anunciar</button></div>`,
  (bg,close)=>{
    const upd = ()=>{ bg.querySelector('#lvw').innerHTML = moneyInput('price', pValue(p)*pct/100);
      bg.querySelector('#lh').innerHTML = `<b>${Math.round(pct)}%</b> do valor de mercado • ${pct<=100?'propostas rápidas':pct<=125?'algumas propostas':'poucos interessados'}`;
      bindMoneyInputs(bg.querySelector('#lvw'), (k, vM, live)=>{ if(vM!=null) pct = clamp(vM/pValue(p)*100, 60, 200); if(!live) upd(); }, (k, dir)=>{ pct = clamp(Math.round(pct/5)*5 + dir*5, 60, 200); upd(); }); };
    upd();
    const c = bg.querySelector('[data-close]'); if(c) c.onclick = close;
    const off = bg.querySelector('[data-off]'); if(off) off.onclick = ()=>{ delete p.listed; close(); save(); refresh(); toast('Retirado da lista'); };
    bg.querySelector('[data-send]').onclick = ()=>{ p.listed = Math.round(pValue(p)*pct)/100; close(); news(d,'tag',`${p.name} está na lista de transferências por ${moneyM(p.listed)}.`); save(); refresh(); toast('Jogador anunciado'); };
  });
}

/* ---------- emprestar um jogador nosso: taxa e divisão do salário ---------- */
function loanOutSheet(d, p, o={}){
  let type = 'simple', fee = 0, share = o.msg && o.msg.share || 100, len = 2;   // share = quanto do salário o outro clube paga
  const me = myTeam(d), to = (o.club && [...(d.w.league ? d.w.league.teams : []), ...CLUBS].find(c=>c.name===o.club)) || buyerClub(d, p), wage = wageOf(p);
  const buy = () => Math.round(pValue(p)*({simple:0,opt:1.1,mand:.95})[type]*100)/100;
  const feeMax = () => r3(pValue(p)*.08*loanFeeF(len));
  const chance = () => clamp(({simple:.8, opt:.65, mand:.45})[type] + (o.club ? .15 : 0) - fee/Math.max(.01, feeMax())*.35 - (100-share)/100*.15 + (share<100 ? 0 : 0), .05, .95);
  const draw = bg => {
    bg.querySelector('.lox').innerHTML = `
      <div class="fi-sec">Tipo de empréstimo</div>
      <div class="chips" id="lt" data-title="Tipo de empréstimo">${[['simple','Simples'],['opt','Com opção de compra'],['mand','Com obrigação de compra']].map(([k,v])=>`<button class="chip ${type===k?'sel':''}" data-v="${k}">${v}</button>`).join('')}</div>
      <div class="fi-row">${ff('Compra no fim', type==='simple' ? '—' : moneyM(buy()))}${ff('Volta', loanUntilTxt(d, len))}</div>
      <div class="nrow"><span>Duração</span><div class="chips keep seg3" id="llen">${LOAN_LENS.map(([h,n])=>`<button class="chip ${len===h?'sel':''}" data-v="${h}">${n}</button>`).join('')}</div></div>
      <div class="fi-sec">Taxa que você cobra</div>
      ${moneyInput('fee', fee)}
      <div class="fi-sec">Divisão do salário (${moneyM(wage)}/mês)</div>
      <div class="nrow"><span>O ${esc(to.short || to.name)} paga</span><div class="stepper sm"><button data-sh="-10">−</button><div class="val">${share}%</div><button data-sh="10">+</button></div></div>
      <div class="fi-row">${ff(`${esc(to.short || to.name)} paga`, `${moneyM(wage*share/100)}/mês`)}${ff(`${esc(me.short || me.name)} paga`, `${moneyM(wage*(100-share)/100)}/mês`)}</div>`;
    bg.querySelectorAll('#lt .chip').forEach(b=>b.onclick=()=>{ type = b.dataset.v; draw(bg); });
    bg.querySelectorAll('#llen .chip').forEach(b=>b.onclick=()=>{ len = +b.dataset.v; draw(bg); });
    bg.querySelectorAll('[data-sh]').forEach(b=>b.onclick=()=>{ share = clamp(share + +b.dataset.sh, 0, 100); draw(bg); });
    bindMoneyInputs(bg.querySelector('.lox'), (k, vM, live)=>{ fee = vM==null ? 0 : clamp(r3(vM), 0, feeMax()*2); if(!live) draw(bg); }, (k, dir)=>{ fee = clamp(r3(fee + dir*Math.max(.01, feeMax()/8)), 0, feeMax()*2); draw(bg); });
  };
  sheet(`<div class="ficha">
      ${fichaHead('Oferta de empréstimo', 'Registro de negociação entre clubes')}
      <div class="fi-clubs">${clubBox(me, 'Clube cedente (você)')}${icon('arrow-right')}${clubBox(to, 'Clube interessado')}</div>
      ${athleteRows(d, p)}
      <div class="lox"></div>
      ${sigRow(`Pelo ${esc(me.name)}`, `Pelo ${esc(to.name)}`)}
    </div>
    ${fichaBtns('Cancelar', 'Oferecer')}`,
  (bg,close)=>{ draw(bg);
    bg.querySelector('[data-close]').onclick = close;
    bg.querySelector('[data-send]').onclick = ()=>{
      const w = d.w;
      if(!w.window){ toast('A janela de transferências está fechada'); return; }
      if(w.squad.length<=16){ toast('Elenco mínimo é de 16 jogadores'); return; }
      if(p.loanIn){ toast('Ele já está emprestado ao seu clube'); return; }
      bg.querySelectorAll('.fi-btns button').forEach(b=>b.disabled = true);
      if(Math.random() > chance()){ stampOnly(bg, 'Recusado').then(()=>{ close(); toast(`O ${to.name} não topou esse empréstimo`); }); return; }
      signFlow(bg, [[0, d.profile.name], [1, presidentOf(d, to.name)]], 'Emprestado').then(()=>{ close();
        removeFromSquad(d, p); delete p.listed; delete p.loanListed; if(o.msg){ o.msg.done = `Emprestado ao ${to.name}.`; }
        (w.loanedOut = w.loanedOut || []).push({p, to:to.name, type, buy:buy(), share, len, halves:len});
        if(fee > .0005){ w.money += fee; addTransfer(d, fee); }
        logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from:me.name, to:to.name, fee, kind:'empréstimo'});
        news(d,'repeat',`${p.name} foi emprestado ao ${to.name} por ${loanLenName(len)} (${loanUntilTxt(d, len)})${fee>.0005?` (taxa de ${moneyM(fee)})`:''}; eles pagam ${share}% do salário.`); save(); refresh(); toast('Empréstimo fechado'); });
    };
  });
}
/* parte do salário dos emprestados que continua com a gente */
const loanedOutWages = d => (d.w.loanedOut||[]).reduce((s,x)=>s + (x.p ? wageOf(x.p)*(100 - (x.share ?? 100))/100 : 0), 0);

/* =========================================================
   CONTRATO DO TÉCNICO: salário, duração e metas da diretoria por ano
   ========================================================= */
const coachWage = c => r3((0.012 + 0.02*(c.rep||2)*(c.rep||2)) * (draft && draft.level==='base' ? .15 : 1));
const leagueKeyOfClub = (d, id) => { const L = Object.values(d.w.leagues||{}).find(L=>L.teams.some(t=>t.id===id)); return L ? L.key : leagueKeyOfTag((club(id)||{}).league); };
const CTR_GOALS = {
  safe:  ()=>'Ficar fora do rebaixamento',
  half:  ()=>'Terminar na metade de cima da tabela',
  top:   e=>`Terminar entre os ${e.n} primeiros da liga`,
  up:    ()=>'Conquistar o acesso',
  title: ()=>'Conquistar um título',
  league:()=>'Ser campeão da liga',
};
/* o que a diretoria espera em cada ano do contrato, pelo tamanho do clube e pela divisão */
function coachExpect(d, clubId, years){
  const c = teamOf(d, clubId) || club(clubId) || {rep:2}, r = c.rep || 2, D = LEAGUE_DEFS[leagueKeyOfClub(d, clubId)] || {};
  let seq;
  if(D.up) seq = r >= 3 ? ['up','up','up','up'] : ['half','up','up','up'];
  else seq = r <= 2 ? ['safe','half',{t:'top',n:8},'top8'] : r === 3 ? ['half',{t:'top',n:6},'title','title'] : r === 4 ? [{t:'top',n:6},'title',{t:'top',n:3},'league'] : ['title','league','title','league'];
  return Array.from({length:years}, (_,i)=>{ let s = seq[Math.min(i, seq.length-1)]; if(s==='top8') s = {t:'top',n:8};
    const e = typeof s==='string' ? {t:s} : {...s}; e.text = CTR_GOALS[e.t](e); return e; });
}
function ensureCoachCtr(d){
  const w = d.w; if(d.mode!=='treinador' || !w) return null;
  if(!w.cctr || w.cctr.club !== d.clubId){
    const c = myTeam(d); w.cctr = {club:d.clubId, wage: coachWage(c), y:2, start:w.season, exp: coachExpect(d, d.clubId, 2)};
  }
  if(w.cctr.start == null) w.cctr.start = w.season;
  return w.cctr;
}
const ctrYear = d => { const C = d.w.cctr; return C ? d.w.season - C.start : -1; };
const ctrUntil = C => C.start + C.y - 1;
function ctrStatus(d, e){
  const w = d.w, n = w.league.teams.length, p = w.round ? myPos(d) : null, zs = defOf(w.league).zones || [];
  const down = zs.find(z=>z.k==='down'), up = zs.find(z=>z.k==='up'||z.k==='quad');
  if(e.t==='title'){ const k = (w.trophies||[]).filter(t=>t.season===w.season && t.comp!=='award' && (t.club==null || t.club===d.clubId)).length; return {cur: k ? `${k} título(s)` : 'nenhum', ok: k>0}; }
  if(p==null) return {cur:'—', ok:false};
  const lim = e.t==='safe' ? (down ? down.from-1 : n-2) : e.t==='half' ? Math.ceil(n/2) : e.t==='top' ? e.n : e.t==='up' ? (up ? up.to : 4) : 1;
  return {cur: p+'º', ok: p <= lim};
}

/* ficha: proposta de um clube (ou renovação com o seu) */
function coachContractSheet(d, clubId, o={}){
  const w = d.w, c = teamOf(d, clubId) || club(clubId), C = w.coach || {j:0,v:0,e:0,dr:0};
  if(!c){ toast('Clube não encontrado'); return; }
  const base = r3(coachWage(c) * (1 + Math.min(.4, Math.max(0, coachRep(d)-5)*.04)));
  const top = r3(base * (1.12 + (hashId(clubId + w.season) % 25)/100));
  let wage = base, years = o.renew ? 2 : (c.rep >= 4 ? 2 : 3), reply = '', agreed = false, lim = top;
  const ap = C.j ? Math.round((C.v*3 + C.e)/(C.j*3)*100) : 0, tit = (w.trophies||[]).filter(t=>t.comp!=='award').length;
  const startSeason = o.renew ? w.season + 1 : w.season + 1;
  const draw = bg => {
    const exp = coachExpect(d, clubId, years);
    bg.querySelector('.ccx').innerHTML = `
      <div class="fi-sec">Cláusulas</div>
      <div class="nrow"><span>Salário/mês</span>${moneyInput('wage', wage, true)}</div>
      <div class="nrow"><span>Duração</span><div class="stepper sm"><button data-y="-1">−</button><div class="val">${years} ${years===1?'ano':'anos'}</div><button data-y="1">+</button></div></div>
      <div class="fi-sec">Expectativas da diretoria</div>
      <div class="fi-goals">${exp.map((e,i)=>`<div class="fg"><span class="fy">${i+1}º ano<small>${startSeason + i}</small></span><b>${e.text}</b></div>`).join('')}</div>
      <p class="hint">Cada meta vira o objetivo principal da diretoria naquela temporada. Não cumprir derruba a confiança.</p>
      ${reply ? `<div class="fi-reply">${icon('message-square')}<p>${reply}</p></div>` : ''}`;
    bg.querySelectorAll('[data-y]').forEach(b=>b.onclick=()=>{ years = clamp(years + +b.dataset.y, 1, 4); agreed = false; draw(bg); });
    bindMoneyInputs(bg.querySelector('.ccx'), (k, vM, live)=>{ if(vM!=null) wage = r3(clamp(vM, base*.5, base*3)); agreed = false; if(!live) draw(bg); }, (k, dir)=>{ wage = r3(clamp(wage + dir*base*.05, base*.5, base*3)); agreed = false; draw(bg); });
  };
  sheet(`<div class="ficha">
      ${fichaHead(o.renew ? 'Renovação do técnico' : 'Contrato de técnico', 'Ficha de contratação da comissão técnica')}
      <div class="fi-top">
        <div class="fi-photo">${avatar(d.look, 'treinador', c)}<small>Foto 3×4</small></div>
        <div class="fi-data">
          ${ff('Nome completo', esc(d.profile.name), 'wide')}
          <div class="fi-row">${ff('Idade', `${d.profile.age} anos`)}${ff('Nacionalidade', `${nation(d.profile.nat)[2]} ${esc(nation(d.profile.nat)[1])}`)}</div>
          <div class="fi-row">${ff('Jogos', C.j)}${ff('Aproveit.', ap+'%')}${ff('Títulos', tit)}</div>
        </div>
      </div>
      <div class="fi-clubs single">${clubBox(c, o.renew ? 'Seu clube' : 'Clube contratante')}</div>
      <div class="fi-row f3">${ff('Liga', esc((LEAGUE_DEFS[leagueKeyOfClub(d, clubId)]||{}).tag || c.league || '—'))}${ff('Tamanho', stars(c.rep||2))}${ff('Início', startSeason)}</div>
      <div class="ccx"></div>
      ${sigRow('Assinatura do técnico', `Pelo ${esc(c.name)}`)}
    </div>
    ${fichaBtns('Recusar', 'Propor')}`,
  (bg, close)=>{
    draw(bg);
    bg.querySelector('[data-close]').onclick = ()=>{ if(o.msg){ o.msg.done = 'Proposta recusada.'; save(); } close(); refresh(); };
    bg.querySelector('[data-send]').onclick = ()=>{
      const ok = wage <= lim + .0005 && !(years === 4 && c.rep >= 4 && coachRep(d) < 7);
      if(!ok){
        if(wage > lim){ const cnt = floorShown(Math.min(lim, (wage + base)/2)); lim = Math.max(cnt, base, lim - (lim-base)*.1);
          reply = wage > top*1.4 ? pick(['"Esse salário está fora da nossa realidade."','"Não conseguimos pagar isso."']) : pick([`"Podemos chegar a ${moneyM(cnt)} por mês."`, `"Que tal ${moneyM(cnt)}? É o que cabe no orçamento."`, '"Ainda está acima do que podemos pagar."']); }
        else reply = '"Quatro anos é muito para começar. Topamos até três."';
        draw(bg); return;
      }
      bg.querySelectorAll('.fi-btns button').forEach(b=>b.disabled = true);
      signFlow(bg, [[0, d.profile.name], [1, presidentOf(d, c.name)]], 'Contratado').then(()=>{ close();
        const ctr = {club:clubId, wage, y:years, exp: coachExpect(d, clubId, years)};
        if(o.renew){ w.cctr = {...ctr, start: startSeason}; w.cctrRenewed = w.season; news(d,'file-signature',`${d.profile.name} renova com o ${c.name} até ${startSeason + years - 1}.`); if(o.msg) o.msg.done = `Renovado até ${startSeason + years - 1}.`; }
        else { w.nextClub = clubId; w.nextCtr = {...ctr, start:null}; news(d,'briefcase',`${d.profile.name} acerta com o ${c.name} para a próxima temporada (${years} ${years===1?'ano':'anos'}).`); if(o.msg) o.msg.done = `Combinado: você assume o ${c.name} na próxima temporada.`; }
        save(); refresh(); toast('Contrato assinado'); });
    };
  });
}
/* renovação: no último ano, com a diretoria satisfeita, o clube chama para conversar */
function coachRenewCheck(d){
  const w = d.w, C = ensureCoachCtr(d); if(!C || w.nextClub || w.cctrRenewed === w.season) return;
  if(ctrUntil(C) !== w.season || (w.date||0) < dayIdx(8,1) || w.meters.diretoria < 45) return;
  if(inbox(d).some(m=>m.kind==='cjob' && !m.done)) return;
  addMsg(d, {kind:'cjob', club:d.clubId, icon:'file-signature', from:`Diretoria • ${myTeam(d).name}`, tag:'Renovação',
    text:`Seu contrato termina no fim de ${w.season}. A diretoria quer renovar. Abra a ficha para negociar salário, duração e as metas de cada ano.`, opts:['Abrir ficha','Deixar acabar']});
}
