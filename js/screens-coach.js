/* =========================================================
   MODO TREINADOR + TELAS COMPARTILHADAS (calendário, notícias)
   ========================================================= */
SCREENS.hub = () => draft.mode==='treinador' ? coachHub() : playerHub();

function meterBar(label, v, ic){
  const col = v>=65?'var(--accent2)':v>=35?'#e0a526':'var(--accent)';
  return `<div class="bar"><span>${icon(ic)} ${label}</span><div class="t"><i style="width:${v}%;background:${col}"></i></div><b>${Math.round(v)}</b></div>`;
}
function hubCards(list){
  const holes = draft && draft.mode==='treinador' ? lineupHoles(draft).length : 0;
  return list.map(([id,i,t,s,badge])=>`<button class="hc ${id==='lineup' && holes ? 'alert' : ''}" data-go="${id}">${id==='lineup' && holes ? `<span class="badge red">${holes} vaga${holes>1?'s':''}</span>` : ''}${badge?`<span class="badge">${badge}</span>`:''}<span class="hci">${icon(i)}</span><b>${t}</b><small>${s}</small></button>`).join('');
}
function hubTiles(list){ return hubCards(list); }
function bindHub(d){
  $$('[data-go]').forEach(t=>t.onclick=()=> t.dataset.go==='visual' ? visualSheet() : go(t.dataset.go));
  bindCarousel(d);
  if(d.mode==='treinador') setTimeout(()=>{ if(stack[stack.length-1]==='hub') warnUnavailable(d).then(sh=>{ if(sh) refresh(); }); }, 450);
}
function miniMeter(label, v, ic){
  const col = v>=65?'var(--accent2)':v>=35?'#e0a526':'var(--accent)';
  return `<div class="mm"><span>${icon(ic)} ${label}</span><div class="t"><i style="width:${v}%;background:${col}"></i></div></div>`;
}

function coachHub(){
  const d = draft, c = myTeam(d), w = d.w;
  if(w.fired) return SCREENS.fired();
  const pos = w.round ? myPos(d)+'º' : '—';
  const injured = w.squad.filter(p=>p.inj).length;
  return {
    title:'Carreira • Treinador', cls:'hubscr',
    html:`
      ${calCarousel(d)}
      <div class="status">
        <button class="st-club" data-go="club">${crest(c,30)}<div><b>${esc(c.name)}</b><small>${esc(w.league.name)} • ${pos}</small></div></button>
        <div class="st-k"><small>Caixa</small><b>${moneyM(w.money)}</b></div>
        <div class="st-m">${miniMeter('Elenco',w.meters.elenco,'smile')}${miniMeter('Torcida',w.meters.torcida,'megaphone')}${miniMeter('Diretoria',w.meters.diretoria,'landmark')}</div>
      </div>
      <div class="cards">
        ${hubCards([
          ['coach','id-card','Treinador','Carteirinha e troféus'],
          ['squad','users','Elenco',`${w.squad.length} jogadores`, injured?icon('bandage')+' '+injured:''],
          ['lineup','layout-grid','Escalação',`${w.lineup.formation}`],
          ['market', banned(d)?'ban':'arrow-left-right','Transferências', banned(d)?'Transferban ativo':w.window?'Janela aberta':'Janela fechada'],
          ['inbox','mail','Mensagens', unread(d)?`${unread(d)} não lidas`:'Jogadores e propostas', unread(d)?String(unread(d)):''],
          ['board','landmark','Diretoria','Objetivos da temporada'],
          ['finance','piggy-bank','Finanças', (w.loans||[]).length?`Dívida ${moneyM(debtOf(d))}`:'Banco e parcelas'],
          ...(w.nt ? [['nt','globe','Seleção', nation(w.nt.code)[1]]] : []),
          ['youth','graduation-cap','Base',`${w.youth.length} promessas`],
          ['staff','briefcase','Comissão técnica', STAFF_ROLES.filter(r=>w.staff[r.id]).length+'/'+STAFF_ROLES.length+' contratados'],
          ['sponsors','handshake','Patrocinadores',`${w.sponsors.length}/4 no uniforme`],
          ['calendar','calendar-days','Calendário','Agenda do ano'],
          ['training','dumbbell','Treinos', (w.train||[]).length ? `${w.train.length} em treino` : 'Atributos e posições'],
          ['comps','trophy','Competições','Tabelas e estatísticas'],
          ['awardsHist','medal','Premiações','Vencedores ano a ano'],
          ['news','newspaper','Notícias', `${w.news.length} manchetes`],
          ['visual','sparkles','Visual','Cores e campo da partida']
        ])}
      </div>
      <button class="link-danger" id="del">Apagar esta carreira</button>`,
    mount(){ bindHub(d); bindDelete(d); }
  };
}
function bindDelete(d){
  $('#del').onclick=()=>confirmSheet('APAGAR CARREIRA?',`Todo o progresso de ${esc(d.profile.name)} será perdido.`,'Apagar',()=>{
    delete saves[d.mode]; draft=null; save(); resetTo(['home']); toast('Carreira apagada');
  });
}

/* ---------------- ELENCO ---------------- */
function posBadge(pos){ return `<span class="pb pb-${pos}">${pos}</span>`; }
/* posições que ele também joga (naturais ou aprendidas em treino) */
function pos2Tags(p){ return (p.pos2||[]).length ? `<span class="p2s">${p.pos2.map(r=>`<i class="pb pb-${r}">${r}</i>`).join('')}</span>` : ''; }
function energyBar(e){ return `<span class="en"><i style="width:${e}%;background:${e>70?'var(--accent2)':e>45?'var(--accent)':'#ef4444'}"></i></span>`; }
SCREENS.squad = () => {
  const d = draft, w = d.w; d._pf = d._pf || 'all';
  if(d.mode==='treinador' && d._sq==='ctr') return contractsScreen(d);
  const list = w.squad.filter(p=>d._pf==='all'||p.pos===d._pf).sort(bySquadOrder);
  const starters = new Set(w.lineup.slots);
  const avg = Math.round(w.squad.reduce((s,p)=>s+p.ovr,0)/w.squad.length);
  return {
    title:'Elenco', cls:'gridlist',
    html:`
      <div class="kpis card" style="margin-bottom:12px"><div><small>Jogadores</small><b>${w.squad.length}</b></div><div><small>Média</small><b>${avg}</b></div><div><small>Folha/mês</small><b>${moneyM(w.squad.reduce((s,p)=>s+wageOf(p),0))}</b></div></div>
      ${d.mode==='treinador'?`<div class="seg" id="sqt" style="margin-bottom:12px"><button data-t="jog" class="sel">${icon('users')} <span>Jogadores</span></button><button data-t="ctr">${icon('file-signature')} <span>Contratos</span></button></div>`:''}
      <div class="chips" id="pf" style="margin-bottom:12px">${[['all','Todos'],...POSITIONS].map(([k,v])=>`<button class="chip ${d._pf===k?'sel':''}" data-v="${k}">${k==='all'?v:k}</button>`).join('')}</div>
      ${list.map(p=>`<button class="prow" data-id="${p.id}">
        ${posBadge(p.pos)}
        <div class="pi"><b>${esc(p.name)} ${pos2Tags(p)}${p.inj?icon('bandage','inj'):''}${p.susp?'<span class="susp">SUSP</span>':''}${starters.has(p.id)?'<span class="st">TIT</span>':''}${(p.mor??70)<40?`<span class="st sad">${icon('frown')} INSATISFEITO</span>`:(p.mor??70)>=85?`<span class="st happy">${icon('smile')}</span>`:''}</b>
          <small>${nation(p.nat)[2]} ${p.age} anos • ${moneyM(pValue(p))}</small>${energyBar(p.energy)}</div>
        <div class="ovr">${p.ovr}</div></button>`).join('')}`,
    mount(){
      bindChips('#pf', v=>{ d._pf=v; refresh(); });
      $$('#sqt [data-t]').forEach(b=>b.onclick=()=>{ d._sq = b.dataset.t; refresh(); });
      $$('.prow').forEach(b=>b.onclick=()=>playerSheet(d, pById(d,b.dataset.id)));
    }
  };
};
function playerSheet(d, p){
  const avg = p.apps ? (p.rsum/p.apps).toFixed(1).replace('.',',') : '-';
  const potTxt = p.age<=23 ? `${clamp(p.pot-randi(1,4),p.ovr,99)}–${clamp(p.pot+randi(1,4),p.ovr,99)}` : p.ovr;
  sheet(`
    <div style="display:flex;gap:14px;align-items:center;margin-bottom:12px">${posBadge(p.pos)}<div style="flex:1"><h3 style="margin:0">${esc(p.name)}</h3><div class="muted">${nation(p.nat)[2]} ${nation(p.nat)[1]} • ${p.age} anos</div></div><div class="ovr big">${p.ovr}</div></div>
    <div class="kpis card"><div><small>Potencial</small><b>${potTxt}</b></div><div><small>Valor</small><b>${moneyM(pValue(p))}</b></div><div><small>Salário/mês</small><b>${moneyM(wageOf(p))}</b></div></div>
    ${p.ctr?`<div class="kpis card" style="margin-top:10px"><div><small>${p.ctr.type==='prod'?'Produtividade':'Contrato'}</small><b>${p.loanIn?'Empréstimo':`até ${d.w.season+p.ctr.y-1}`}</b></div><div><small>Função</small><b>${roleName(p.ctr.role)}</b></div><div><small>Moral</small><b>${Math.round(p.mor??70)}</b></div></div>`:''}
    ${p.ctr && p.ctr.type==='prod' && !p.loanIn?`<p class="muted" style="margin:10px 0 0">${icon('trending-up')} Base ${moneyM(p.ctr.wage)} + ${moneyM(p.ctr.bApp)} por jogo + ${moneyM(p.ctr.bGoal)} por gol</p>`:''}
    ${p.listed?`<p class="muted" style="margin:10px 0 0">${icon('tag')} Na lista de transferências por ${moneyM(p.listed)}</p>`:''}${p.loanIn?`<p class="muted" style="margin:10px 0 0">${icon('repeat')} Emprestado pelo ${esc(p.loanIn.from)}</p>`:''}
    <div class="kpis card" style="margin-top:10px"><div><small>Jogos</small><b>${p.apps}</b></div><div><small>Gols</small><b>${p.goals}</b></div><div><small>Média</small><b>${avg}</b></div></div>
    <div class="bars" style="margin:14px 0">${meterBar('Energia',p.energy,'battery-medium')}</div>
    <div class="sec-title">POSIÇÕES</div>
    <div class="posrow">${posBadge(p.pos)}<small>principal</small>${(p.pos2||[]).map(r=>`${posBadge(r)}`).join('')}${(d.w.train||[]).filter(t=>t.pid===p.id).map(t=>`<span class="trn">${icon('dumbbell')} treinando ${trainLabel(t)} • ${Math.round((1-t.left/t.total)*100)}%</span>`).join('')}</div>
    <div class="sec-title">ATRIBUTOS</div>${attrsHTML(p)}
    ${p.inj?`<p class="muted" style="margin-bottom:12px">${icon('bandage')} Lesionado por mais ${p.inj} rodada(s).</p>`:''}${p.susp?`<p class="muted" style="margin-bottom:12px"><span class="susp">SUSP</span> Suspenso por ${p.susp} jogo(s).</p>`:''}
    ${p.loanIn ? `<button class="btn-ghost" style="width:100%" data-close>Fechar</button>` : `<div class="pacts">
      <button class="pact" data-a="sell">${icon('coins')}<span>Vender já</span></button>
      <button class="pact" data-a="list">${icon('tag')}<span>${p.listed?'Lista (editar)':'Pôr na lista'}</span></button>
      <button class="pact" data-a="loan">${icon('repeat')}<span>Emprestar</span></button>
      <button class="pact" data-a="renew">${icon('file-signature')}<span>Renovar</span></button></div>
    <button class="btn-ghost" style="width:100%;margin-top:10px" data-a="train">${icon('dumbbell')} Treinar</button>
    <button class="btn-ghost" style="width:100%;margin-top:10px" data-close>Fechar</button>`}`,
  (bg,close)=>{
    bg.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);
    bg.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{ close(); const a = b.dataset.a;
      if(a==='train'){ trainSheet(d, p); return; }
      if(a==='sell') sellNow(d, p); else if(a==='list') listSheet(d, p); else if(a==='loan') loanOutSheet(d, p);
      else negotiate(d, p, {renew:true, onDone:()=>{ delete p.leaving; news(d,'file-signature',`${p.name} renova até ${d.w.season+p.ctr.y-1}.`); save(); refresh(); toast('Contrato renovado'); }, onFail:()=>{ save(); }}); });
  });
}

/* ---------------- ESCALAÇÃO ---------------- */
SCREENS.lineup = () => {
  const d = draft, w = d.w, L = w.lineup, f = FORMATIONS[L.formation];
  if(fixLineup(d)) save();
  const rating = Math.round(lineupRating(d));
  return {
    title:'Escalação', cls:'lineupgrid', right:`<span class="rate">${rating}</span>`,
    html:`${lineupHoles(d).length ? `<div class="holewarn">${icon('user-x')} ${lineupHoles(d).map(h=>h.name ? `<b>${esc(h.name)}</b> ${esc(h.why)}` : `vaga de <b>${h.role}</b> aberta`).join(' • ')}. Toque na vaga vermelha para escolher quem entra.</div>` : ''}
      <div class="chips" id="fm" style="margin-bottom:10px">${Object.keys(FORMATIONS).map(k=>`<button class="chip ${L.formation===k?'sel':''}" data-v="${k}">${k}</button>`).join('')}</div>
      <div class="pitch">
        <div class="pl-line"></div><div class="pl-circle"></div><div class="pl-box top"></div><div class="pl-box bot"></div>
        ${f.map(([role,x,y],i)=>{ const p = pById(d,L.slots[i]); const off = p && p.pos!==role;
          return `<button class="tok pr-${role} ${off?"off":""} ${p?'':'hole'}" data-i="${i}" style="left:${tokX(x)}%;top:${tokY(y)}%">
            <span class="tc">${p?Math.round(effOvr(p,role)):'!'}</span>${p && instrOf(d,p.id,role)!=='pad' ? `<span class="tins">${icon(INSTR[instrOf(d,p.id,role)].ic)}</span>` : ''}<span class="tn"><i class="trp">${role}</i>${p?esc(p.name.split(' ').slice(-1)[0]):'Escolher'}</span>${p ? `<span class="teb"><i style="width:${Math.round(p.energy??100)}%;background:${(p.energy??100)>=75?'#4caf78':(p.energy??100)>=50?'#e2b33c':'#e0564a'}"></i></span>` : ''}</button>`; }).join('')}
      </div>
      <p class="hint" style="margin:8px 0 0">Toque num jogador para trocar ou dar uma instrução (ir ao ataque, armar o jogo, marcar…). A barrinha mostra a energia.</p>
      <div class="sec-title">ESTILO DE JOGO</div>
      <div class="chips" id="sty">${COACH_STYLES.map(s=>`<button class="chip ${L.style===s.id?'sel':''}" data-v="${s.id}">${icon(s.icon)} ${s.name}</button>`).join('')}</div>
      <div class="sec-title">ESCALAÇÕES SALVAS</div>
      <div class="presets">${w.presets.map((p,i)=>`<button class="preset ${p?'':'empty'}" data-p="${i}"><b>${i+1}</b><small>${p?`${p.formation}<br>${COACH_STYLES.find(s=>s.id===p.style).name}`:'Vazia'}</small></button>`).join('')}</div>
      <p class="hint">Toque numa escalação salva para carregar na hora.</p>`,
    footer:`<button class="btn-ghost" id="auto">${icon('zap')} Auto</button><button class="btn-next" id="savep">Salvar ›</button>`,
    mount(){
      bindChips('#fm', v=>{ L.formation=v; L.slots = autoLineup(d, v); save(); refresh(); });
      bindChips('#sty', v=>{ L.style=v; save(); });
      $('#auto').onclick=()=>{ L.slots = autoLineup(d, L.formation); save(); refresh(); toast('Melhor escalação montada'); };
      $$('.tok').forEach(t=>t.onclick=()=>pickForSlot(d, +t.dataset.i));
      $$('.preset').forEach(b=>b.onclick=()=>{
        const p = w.presets[+b.dataset.p]; if(!p){ toast('Escalação vazia. Use “Salvar”.'); return; }
        L.formation=p.formation; L.style=p.style; L.slots=p.slots.slice(); fixLineup(d); save(); refresh(); toast(`Escalação ${+b.dataset.p+1} carregada`);
      });
      $('#savep').onclick=()=>sheet(`<h3>SALVAR EM QUAL ESPAÇO?</h3>${w.presets.map((p,i)=>`<button class="row" data-s="${i}"><b>${i+1}</b>&nbsp; ${p?`Substituir (${p.formation})`:'Espaço vazio'}</button>`).join('')}`,
        (bg,close)=>bg.querySelectorAll('[data-s]').forEach(r=>r.onclick=()=>{ w.presets[+r.dataset.s]={formation:L.formation,style:L.style,slots:L.slots.slice()}; save(); close(); refresh(); toast('Escalação salva'); }));
    }
  };
};
/* treino: escolhe entre melhorar um atributo ou aprender uma posição (goleiro só atributos) */
function trainSheet(d, p, tab){
  ensureAttrs(p);
  const gk = p.pos==='GOL', cur = trainOf(d, p), A = ageTrain(p.age);
  tab = gk ? 'attr' : (tab || 'attr');
  const wk = days => `${Math.max(1, Math.round(days/7))} sem.`;
  let body;
  if(cur) body = `<div class="holewarn" style="background:#173a26;color:var(--ink)">${icon('dumbbell')} Treinando ${trainLabel(cur)}: ${Math.round((1-cur.left/cur.total)*100)}% • faltam ~${Math.max(1,Math.ceil(cur.left/7))} semana(s)</div><button class="btn-ghost" style="width:100%" data-stop>Parar treino</button>`;
  else if(tab==='attr'){
    const list = gk ? GATTR.map(a=>a[0]) : PATTR.map(a=>a[0]);
    const W = ROLE_W[p.pos] || {};
    body = `<p class="muted" style="margin:0 0 8px;font-size:12.5px">${icon('star')} = importante para ${p.pos}. Quanto mais alto o atributo, mais tempo leva e menos sobe.</p>
      <div class="tatt">${list.slice().sort((a,b)=>(W[b]||0)-(W[a]||0)).map(k=>{ const P = attrPlan(p, k); if(!P) return '';
        return `<button class="tar" data-k="${k}"><span class="tan">${W[k]?icon('star'):''}${attrName(k)}</span><span class="tav">${P.cur}</span><span class="tag2">+${P.gain}</span><small>${wk(P.days)}</small></button>`; }).join('')}</div>`;
  } else {
    const opts = POSITIONS.map(([k])=>k).filter(k=>k!=='GOL' && !playsAt(p,k));
    body = `<p class="muted" style="margin:0 0 8px;font-size:12.5px">Parecida leva menos tempo; de outro setor, bem mais.</p>
      ${opts.map(k=>{ const days = trainDays(p,k), now = Math.round(roleOvr(p,k)), after = Math.round(attrOvr(p.at,k) - 1);
        return `<button class="row prow-s" data-r="${k}">${posBadge(k)}<span style="flex:1;text-align:left">${POSITIONS.find(x=>x[0]===k)[1]}<small class="muted"> • ${wk(days)}</small></span><small class="muted">${now} → </small><b>${after}</b></button>`; }).join('')}`;
  }
  sheet(`<h3>${icon('dumbbell')} TREINO • ${esc(p.name.toUpperCase())}</h3>
    <p class="muted" style="margin:-4px 0 10px">${p.age} anos${A.txt?` • ${A.txt}`:''}. Ele continua jogando normalmente durante o treino.</p>
    ${!cur && !gk ? `<div class="seg" id="trt" style="grid-template-columns:1fr 1fr;margin-bottom:10px"><button data-t="attr" class="${tab==='attr'?'sel':''}">${icon('trending-up')} <span>Atributo</span></button><button data-t="pos" class="${tab==='pos'?'sel':''}">${icon('shuffle')} <span>Posição</span></button></div>` : ''}
    ${body}`,
  (bg,close)=>{ const st = bg.querySelector('[data-stop]'); if(st) st.onclick = ()=>{ d.w.train = d.w.train.filter(t=>t.pid!==p.id); save(); close(); refresh(); toast('Treino interrompido'); };
    bg.querySelectorAll('#trt [data-t]').forEach(b=>b.onclick=()=>{ close(); setTimeout(()=>trainSheet(d, p, b.dataset.t), 240); });
    bg.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{ if(startAttrTraining(d, p, b.dataset.k)){ save(); close(); refresh(); toast(`Treino de ${attrName(b.dataset.k).toLowerCase()} iniciado`); } });
    bg.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{ if(startTraining(d, p, b.dataset.r)){ save(); close(); refresh(); toast(`Treino de ${b.dataset.r} iniciado`); } }); });
}
/* Treinos: escolhe o treino (atributo ou posição), marca os jogadores e manda todos de uma vez.
   Quem já está treinando mostra o progresso na própria linha. */
SCREENS.training = () => {
  const d = draft, w = d.w, T = w.train || [];
  const S = d._ts = d._ts || {kind:'attr', key:'fin', sel:[]};
  const list = w.squad.slice().sort(bySquadOrder);
  const attrOpts = [...PATTR.map(([k,n])=>[k,n]), ...GATTR.map(([k,n])=>[k,n+' (goleiro)'])];
  const posOpts = POSITIONS.map(([k,n])=>[k,`${k} • ${n}`]).filter(([k])=>k!=='GOL');
  if(S.kind==='attr' && !attrOpts.some(o=>o[0]===S.key)) S.key = 'fin';
  if(S.kind==='pos' && !posOpts.some(o=>o[0]===S.key)) S.key = 'MEI';
  // quem pode fazer o treino escolhido
  const why = p => { if(T.some(t=>t.pid===p.id)) return 'busy';
    if(S.kind==='attr'){ if(isGKAttr(S.key) !== (p.pos==='GOL')) return p.pos==='GOL' ? 'Goleiro treina só atributos de goleiro' : 'Só para goleiros'; return attrPlan(p, S.key) ? '' : 'Já está no máximo'; }
    if(p.pos==='GOL') return 'Goleiro não muda de posição'; return playsAt(p, S.key) ? `Já joga de ${S.key}` : ''; };
  const ok = list.filter(p=>!why(p));
  S.sel = S.sel.filter(id=>ok.some(p=>p.id===id));
  const W = S.kind==='attr' ? null : null;
  const row = p => {
    const t = T.find(x=>x.pid===p.id), r = why(p), on = S.sel.includes(p.id), A = ageTrain(p.age);
    if(t){ const pc = Math.round((1-t.left/t.total)*100);
      return `<div class="prow trn2">${posBadge(p.pos)}<div class="pi"><b>${esc(p.name)}</b><div class="tline">${icon('dumbbell')}<span>${trainLabel(t)}</span><div class="tbar"><i style="width:${pc}%"></i></div><small>${pc}% • ${Math.max(1,Math.ceil(t.left/7))} sem.</small></div></div><button class="mini" data-stop="${p.id}" aria-label="Parar">${icon('x')}</button></div>`; }
    if(r) return `<div class="prow trx">${posBadge(p.pos)}<div class="pi"><b>${esc(p.name)}</b><small>${r}</small></div><div class="ovr">${p.ovr}</div></div>`;
    let info;
    if(S.kind==='attr'){ const P = attrPlan(p, S.key); info = `<span class="tnow">${P.cur}</span><span class="tag2">+${P.gain}</span><small>${Math.max(1,Math.round(P.days/7))} sem.</small>`; }
    else { const days = trainDays(p, S.key); info = `<span class="tnow">${Math.round(roleOvr(p,S.key))}</span><span class="tag2">→ ${Math.round(attrOvr(p.at,S.key)-1)}</span><small>${Math.max(1,Math.round(days/7))} sem.</small>`; }
    return `<button class="prow tsel ${on?'on':''}" data-pick="${p.id}"><span class="tck">${on?icon('check'):''}</span>${posBadge(p.pos)}<div class="pi"><b>${esc(p.name)}</b><small>${p.age} anos${A.g<1?' • evolui menos':A.g>1?' • evolui rápido':''}</small></div><div class="tinf">${info}</div></button>`;
  };
  return { title:'Treinos', cls:'trscr',
    html:`<div class="card tpick">
        <div class="seg" id="tk" style="grid-template-columns:1fr 1fr;margin-bottom:10px"><button data-k="attr" class="${S.kind==='attr'?'sel':''}">${icon('trending-up')} <span>Atributo</span></button><button data-k="pos" class="${S.kind==='pos'?'sel':''}">${icon('shuffle')} <span>Posição</span></button></div>
        <div class="chips" id="tkey" data-title="${S.kind==='attr'?'Atributo para treinar':'Posição para aprender'}">${(S.kind==='attr'?attrOpts:posOpts).map(([k,n])=>`<button class="chip ${S.key===k?'sel':''}" data-v="${k}">${n}</button>`).join('')}</div>
        <div class="tacts"><small>${T.length ? `${T.length} em treino • ` : ''}${ok.length} pode(m) fazer este treino</small><button class="mini" id="tall">${S.sel.length===ok.length && ok.length ? 'Limpar' : 'Marcar todos'}</button></div>
      </div>
      ${list.map(row).join('')}`,
    footer:`<button class="btn-next" id="tgo" ${S.sel.length?'':'disabled'}>${icon('dumbbell')} Treinar ${S.sel.length ? `${S.sel.length} jogador${S.sel.length>1?'es':''}` : '(marque os jogadores)'}</button>`,
    mount(){
      $$('#tk [data-k]').forEach(b=>b.onclick=()=>{ if(S.kind===b.dataset.k) return; S.kind = b.dataset.k; S.key = S.kind==='attr' ? 'fin' : 'MEI'; S.sel = []; refresh(); });
      bindChips('#tkey', v=>{ S.key = v; refresh(); });
      $$('[data-pick]').forEach(b=>b.onclick=()=>{ const id = b.dataset.pick; S.sel = S.sel.includes(id) ? S.sel.filter(x=>x!==id) : S.sel.concat(id); refresh(); });
      $('#tall').onclick = ()=>{ S.sel = S.sel.length===ok.length ? [] : ok.map(p=>p.id); refresh(); };
      $$('[data-stop]').forEach(b=>b.onclick=()=>{ const p = pById(d, b.dataset.stop); confirmSheet('PARAR TREINO?', `${esc(p.name)} perde o progresso deste treino.`, 'Parar', ()=>{ w.train = w.train.filter(t=>t.pid!==p.id); save(); refresh(); }); });
      $('#tgo').onclick = ()=>{ if(!S.sel.length) return; let n = 0;
        QUIET_NEWS = true; S.sel.forEach(id=>{ const p = pById(d, id); if(!p) return; if(S.kind==='attr' ? startAttrTraining(d, p, S.key) : startTraining(d, p, S.key)) n++; }); QUIET_NEWS = false;
        if(n) news(d,'dumbbell',`${n} jogador(es) começam a treinar ${S.kind==='attr' ? attrName(S.key).toLowerCase() : 'como '+S.key}.`);
        S.sel = []; save(); refresh(); toast(`${n} jogador(es) em treino`); };
    } };
};
function pickForSlot(d, i, all){
  const L = d.w.lineup, role = FORMATIONS[L.formation][i][0];
  const fit = d.w.squad.filter(p=>playsAt(p, role)), others = d.w.squad.filter(p=>!playsAt(p, role));
  const list = (all ? others : fit).slice().sort((a,b)=>roleOvr(b,role)-roleOvr(a,role));
  const curP = pById(d, L.slots[i]);
  sheet(`${curP && !all ? instrChips(d, curP, role) : ''}<h3>ESCOLHER • ${role}</h3><p class="muted" style="margin:-6px 0 10px">${all ? 'Improvisando: jogadores de outras posições (rendem menos aqui).' : `Jogadores que atuam como ${role}.`}</p>
    ${!list.length ? `<p class="empty">Ninguém do elenco joga como ${role}. Treine alguém na posição ou improvise.</p>` : ''}${list.map(p=>{ const at = L.slots.indexOf(p.id);
      return `<button class="row prow-s" data-id="${p.id}" ${p.inj||p.susp?'disabled':''}>${posBadge(p.pos)}<span style="flex:1;text-align:left">${esc(p.name)} ${pos2Tags(p)}${p.inj?icon('bandage','inj'):''}${p.susp?'<span class="susp">SUSP</span>':''}<small class="muted"> ${at>=0?'• em campo':''}</small><span class="rowe"><i style="width:${Math.round(p.energy??100)}%"></i></span></span><b>${Math.round(effOvr(p,role))}</b></button>`; }).join('')}
    <button class="btn-ghost" style="width:100%;margin-top:10px" data-imp>${all ? `${icon('arrow-left')} Só quem joga de ${role}` : `${icon('shuffle')} Improvisar outro jogador`}</button>`,
    (bg,close)=>{ bg.querySelector('[data-imp]').onclick = ()=>{ close(); setTimeout(()=>pickForSlot(d, i, !all), 260); };
      bg.querySelectorAll('[data-ins]').forEach(b=>b.onclick=()=>{ setInstr(d, curP.id, b.dataset.ins); save(); bg.querySelectorAll('[data-ins]').forEach(x=>x.classList.toggle('sel', x===b)); refresh(); toast(`${curP.name.split(' ').slice(-1)[0]}: ${INSTR[b.dataset.ins].n.toLowerCase()}`); });
      bg.querySelectorAll('[data-id]').forEach(r=>r.onclick=()=>{
      const id = r.dataset.id, from = L.slots.indexOf(id);
      if(from>=0) L.slots[from] = L.slots[i];
      L.slots[i] = id; if(L.out) delete L.out[i]; save(); close(); refresh();
    }); });
}

/* ---------------- MERCADO ---------------- */
/* ---------------- TRANSFERÊNCIAS ----------------
   Abas: Mercado (busca com filtros) • Movimentações (quem trocou de clube) • Técnicos (trocas no comando) */
const MF_AGE = [['all','Todas as idades'],['u21','Até 21'],['22','22 a 27'],['28','28 a 31'],['32','32 ou mais']];
const MF_OVR = [['0','Qualquer geral'],['65','65 ou mais'],['70','70 ou mais'],['75','75 ou mais'],['80','80 ou mais'],['85','85 ou mais']];
const MF_PRICE = [['all','Qualquer valor'],['cash','Até a minha verba'],['half','Até metade da verba']];
const MF_CTR = [['all','Todos os contratos'],['end','Fim de contrato']];
const MF_SORT = [['ovr','Maior geral'],['cheap','Mais barato'],['young','Mais jovem']];
SCREENS.market = () => {
  const d = draft, w = d.w; d._tt = d._tt || 'mercado';
  const F = d._mfx = Object.assign({pos:'all', age:'all', ovr:'0', price:'all', ctr:'all', sort:'ovr', attr:'all', amin:'0'}, d._mfx||{});
  const aName = k => (PATTR.find(a=>a[0]===k) || GATTR.find(a=>a[0]===k) || [k,k])[1];
  const tabs = `<div class="seg s4" id="ttab" style="margin-bottom:12px">${[['mercado','search','Mercado'],['clubes','shield','Clubes'],['mov','arrow-left-right','Negócios'],['tec','user-x','Técnicos']].map(([k,ic,n])=>`<button data-t="${k}" class="${d._tt===k?'sel':''}">${icon(ic)} <span>${n}</span></button>`).join('')}</div>`;
  let body = '';
  if(d._tt==='mercado'){
    const ageOk = p => F.age==='all' || (F.age==='u21' ? p.age<=21 : F.age==='22' ? p.age>=22&&p.age<=27 : F.age==='28' ? p.age>=28&&p.age<=31 : p.age>=32);
    const priceOk = p => F.price==='all' || pValue(p) <= (F.price==='cash' ? bud(d).tr : bud(d).tr/2);
    const av = p => F.attr==='all' ? 0 : (ensureAttrs(p).at[F.attr] ?? -1);
    const attrOk = p => F.attr==='all' ? true : av(p) >= Math.max(1, +F.amin);
    const list = w.market.filter(p=>(F.pos==='all'||p.pos===F.pos) && ageOk(p) && p.ovr>=+F.ovr && priceOk(p) && (F.ctr==='all' || p.cy===1) && attrOk(p))
      .sort((a,b)=> F.sort==='cheap' ? pValue(a)-pValue(b) : F.sort==='young' ? a.age-b.age : F.sort==='attr' && F.attr!=='all' ? av(b)-av(a) : b.ovr-a.ovr);
    const ch = (id, title, arr, v) => `<div class="mfl"><small>${title}</small><div class="chips" id="${id}" data-title="${title}">${arr.map(([k,n])=>`<button class="chip ${v===k?'sel':''}" data-v="${k}">${n}</button>`).join('')}</div></div>`;
    const active = Object.entries(F).filter(([k,v])=>k!=='sort' && v!==({pos:'all',age:'all',ovr:'0',price:'all',ctr:'all',attr:'all',amin:'0'})[k]).length;
    body = `${banned(d)?`<p class="banwarn">${icon('ban')} Transferban: o clube está com caixa negativo e não pode contratar.</p>`:''}
      <p class="hint" style="margin:0 0 10px">${w.window?'Janela aberta':'Janela fechada (abre em jan e jul)'} • verba de transferência <b>${moneyM(bud(d).tr)}</b> • folha livre <b>${moneyM(Math.max(0,wageRoom(d)))}/mês</b></p>
      <div class="card mfilters"><div class="mfh">${icon('sliders-horizontal')} <b>Filtros</b>${active?`<span class="pill">${active} ativo${active>1?'s':''}</span><button class="mini" id="mfclr">Limpar</button>`:''}</div>
        <div class="mfg">${ch('mf_pos','Posição',[['all','Todas'],...POSITIONS.map(([k])=>[k,k])],F.pos)}${ch('mf_age','Idade',MF_AGE,F.age)}${ch('mf_ovr','Geral',MF_OVR,F.ovr)}${ch('mf_price','Preço',MF_PRICE,F.price)}${ch('mf_ctr','Contrato',MF_CTR,F.ctr)}${ch('mf_attr','Atributo',[['all','Qualquer'],...PATTR.map(([k,n])=>[k,n]),...GATTR.map(([k,n])=>[k,n+' (GOL)'])],F.attr)}${ch('mf_amin','Atributo mínimo',[['0','Qualquer'],['60','60+'],['70','70+'],['80','80+'],['85','85+']],F.amin)}${ch('mf_sort','Ordenar',[...MF_SORT,['attr','Maior no atributo']],F.sort)}</div></div>
      <div class="mfc">${list.length} ${list.length===1?'jogador encontrado':'jogadores encontrados'}</div>
      ${list.length?list.map(p=>`<button class="prow" data-id="${p.id}">${posBadge(p.pos)}
        <div class="pi"><b>${esc(p.name)}${p.cy===1?`<span class="st endc">${preOk(d,p)?'PRÉ-CONTRATO':'FIM DE CONTRATO'}</span>`:''}</b><small>${nation(p.nat)[2]} ${p.age} anos • ${esc(p.from)}</small><small class="price">Valor ${moneyM(pValue(p))}${F.attr!=='all'?` • ${aName(F.attr)} <b>${av(p)}</b>`:''}</small></div>
        <div class="ovr">${p.ovr}</div></button>`).join(''):'<p class="empty">Ninguém com esses filtros. Tente afrouxar a busca.</p>'}
      ${(w.precon||[]).length?`<div class="sec-title">Pré-contratos assinados</div>${w.precon.map(p=>`<div class="prow">${posBadge(p.pos)}<div class="pi"><b>${esc(p.name)}</b><small>Chega do ${esc(p.joinFrom)} em ${w.season+1}</small></div><div class="ovr">${p.ovr}</div></div>`).join('')}`:''}`;
  } else if(d._tt==='clubes'){
    const lks = Object.keys(w.leagues||{}); d._cl = lks.includes(d._cl) ? d._cl : w.lk;
    const ct = d._mct && teamOf(d, d._mct);
    if(ct && ct.id!==d.clubId){
      const ps = clubSquad(d, ct).slice().sort(bySquadOrder);
      body = `<button class="mini" id="clback">${icon('arrow-left')} Clubes</button>
        <div class="card" style="display:flex;gap:12px;align-items:center;margin:10px 0">${crest(ct,44)}<div style="flex:1"><b>${esc(ct.name)}</b><small class="muted" style="display:block">${esc((leagueOfTeam(d,ct.id)||{}).name||'')} • ${ps.length} jogadores</small></div><span class="rate small">${Math.round(teamStr(d,ct))}</span></div>
        <p class="hint" style="margin:0 0 10px">Toque num jogador para ver números e atributos. Nem todo clube quer vender, e nem todo jogador quer vir.</p>
        ${ps.map(p=>`<button class="prow" data-cid="${p.id}">${posBadge(p.pos)}<div class="pi"><b>${esc(p.name)}${p.cy===1?`<span class="st endc">${preOk(d,p)?'PRÉ-CONTRATO':'FIM DE CONTRATO'}</span>`:''}</b><small>${nation(p.nat)[2]} ${p.age} anos${(p.pos2||[]).length?' • também '+p.pos2.join(', '):''}</small><small class="price">Valor ${moneyM(pValue(p))}</small></div><div class="ovr">${p.ovr}</div></button>`).join('')}`;
    } else {
      const L = w.leagues[d._cl];
      body = `${banned(d)?`<p class="banwarn">${icon('ban')} Transferban: o clube está com caixa negativo e não pode contratar.</p>`:''}
        <p class="hint" style="margin:0 0 10px">Escolha um clube para ver o elenco inteiro e fazer proposta por qualquer jogador.</p>
        <div class="chips" id="cll" style="margin-bottom:10px">${lks.map(k=>`<button class="chip ${d._cl===k?'sel':''}" data-v="${k}">${esc((LEAGUE_DEFS[k]||{}).tag||w.leagues[k].name)}</button>`).join('')}</div>
        ${L.teams.filter(t=>t.id!==d.clubId).slice().sort((a,b)=>teamStr(d,b)-teamStr(d,a)).map(t=>`<button class="prow" data-tid="${t.id}">${crest(t,34)}<div class="pi"><b>${esc(t.name)}</b><small>Força ${Math.round(teamStr(d,t))}</small></div>${icon('chevron-right')}</button>`).join('')}`;
    }
  } else if(d._tt==='mov'){
    const L = (w.tlog||[]);
    const kindIc = {compra:'coins', venda:'hand-coins', 'empréstimo':'repeat', livre:'user', 'pré-contrato':'file-signature'};
    body = L.length ? L.map(t=>{ const f = fmtDate(d, t.date); const mine = t.from===myTeam(d).name || t.to===myTeam(d).name;
      return `<div class="trow ${mine?'me':''}">${posBadge(t.pos)}<div class="pi"><b>${esc(t.name)} <small class="muted">${t.ovr}</small></b>
        <small>${esc(t.from)} ${icon('arrow-right')} <b>${esc(t.to)}</b></small></div>
        <div class="tk"><span class="tkind">${icon(kindIc[t.kind]||'arrow-left-right')} ${t.kind}</span><b>${t.fee?moneyM(t.fee):t.kind==='compra'?'—':'sem custo'}</b><small>${f.dd} ${f.mm} ${t.s}</small></div></div>`; }).join('')
      : '<p class="empty">Nenhuma transferência ainda. Os negócios aparecem aqui quando a janela abre.</p>';
  } else {
    const L = (w.clog||[]);
    body = L.length ? L.map(c=>{ const f = fmtDate(d, c.date), t = c.team ? teamOf(d, c.team) || club(c.team) : null;
      return `<div class="trow ${c.me?'me':''}">${t?crest(t,34):icon('user-x')}<div class="pi"><b>${esc(c.club)}</b><small>${esc(c.why)}</small>
        <small>${c.out!=='—'?`<s>${esc(c.out)}</s> ${icon('arrow-right')} `:''}<b>${esc(c.inn)}</b></small></div><div class="tk"><small>${f.dd} ${f.mm} ${c.s}</small></div></div>`; }).join('')
      : '<p class="empty">Nenhuma troca de técnico até agora.</p>';
  }
  return {
    title:'Transferências', cls:'gridlist', right:`<span class="rate small">${moneyM(w.money)}</span>`,
    html: tabs + body,
    mount(){
      $$('#ttab [data-t]').forEach(b=>b.onclick=()=>{ d._tt = b.dataset.t; refresh(); });
      [['mf_pos','pos'],['mf_age','age'],['mf_ovr','ovr'],['mf_price','price'],['mf_ctr','ctr'],['mf_attr','attr'],['mf_amin','amin'],['mf_sort','sort']].forEach(([id,k])=>{ if($('#'+id)) bindChips('#'+id, v=>{ F[k]=v; refresh(); }); });
      const c = $('#mfclr'); if(c) c.onclick=()=>{ d._mfx = null; refresh(); };
      $$('.prow[data-id]').forEach(b=>b.onclick=()=>scoutSheet(d, w.market.find(p=>String(p.id)===b.dataset.id)));
      if($('#cll')) bindChips('#cll', v=>{ d._cl = v; refresh(); });
      $$('.prow[data-tid]').forEach(b=>b.onclick=()=>{ d._mct = b.dataset.tid; refresh(); });
      const cb = $('#clback'); if(cb) cb.onclick = ()=>{ d._mct = null; refresh(); };
      $$('.prow[data-cid]').forEach(b=>b.onclick=()=>{ const p = clubSquad(d, teamOf(d, d._mct)).find(x=>String(x.id)===b.dataset.cid); if(p) scoutSheet(d, p); });
    }
  };
};
/* ---------------- BASE ---------------- */
SCREENS.youth = () => {
  const d = draft, w = d.w, cost = d.level==='base'?0.03:0.2;
  const canScout = w.scoutMonth !== monthKey(d);
  return {
    title:'Categoria de base', cls:'gridlist',
    html:`
      <div class="card" style="margin-bottom:14px"><b>${icon('telescope')} Observar novos talentos</b><p class="muted" style="margin:6px 0 12px">Seus olheiros buscam 2 novas promessas. Uma vez por mês.</p>
        <button class="btn-next" style="width:100%" id="scout" ${canScout&&w.youth.length<10?'':'disabled'}>Observar • ${moneyM(cost)}</button></div>
      ${w.youth.length?w.youth.slice().sort(bySquadOrder).map(p=>`<div class="prow yrow">${posBadge(p.pos)}
        <div class="pi"><b>${esc(p.name)}</b><small>${nation(p.nat)[2]} ${p.age} anos • Atual ${p.ovr}</small>
          <div class="potbar"><i style="left:${p.potLo-40}%;width:${p.potHi-p.potLo}%"></i></div><small>Potencial ${p.potLo}–${p.potHi}</small></div>
        <div class="ya"><button class="mini ok" data-up="${p.id}">Promover</button><button class="mini" data-cut="${p.id}">Dispensar</button></div></div>`).join('')
      :'<p class="empty">Nenhuma promessa na base. Mande os olheiros!</p>'}`,
    mount(){
      $('#scout').onclick=()=>{
        if(w.money<cost){ toast('Caixa insuficiente'); return; }
        w.money-=cost; w.scoutMonth = monthKey(d);
        const cc = myTeam(d).cc||'br'; w.youth.push(genYouth(cc), genYouth(cc)); save(); refresh(); toast('2 novas promessas encontradas');
      };
      $$('[data-up]').forEach(b=>b.onclick=()=>{
        if(w.squad.length>=32){ toast('Elenco cheio (máx. 32)'); return; }
        const p = w.youth.find(x=>x.id===b.dataset.up); w.youth = w.youth.filter(x=>x!==p);
        delete p.potLo; delete p.potHi; w.squad.push(p); w.promoted = (w.promoted||0) + 1;
        p.ctr = {y:3, wage:Math.round(pWage(p)*1000)/1000, role:'jov', bGoal:0, bApp:0, bTitle:0}; p.mor = 75;
        news(d,'sprout',`${p.name}, ${p.age} anos, é promovido ao elenco principal.`); save(); refresh(); toast(`${p.name} promovido!`);
      });
      $$('[data-cut]').forEach(b=>b.onclick=()=>{ w.youth = w.youth.filter(x=>x.id!==b.dataset.cut); save(); refresh(); });
    }
  };
};

/* ---------------- COMISSÃO TÉCNICA ---------------- */
const STAFF_LUVAS = 3;   // luvas na contratação (em salários)
const staffMood = m => m >= 70 ? ['smile','Satisfeito','ok'] : m >= 45 ? ['circle-dashed','Normal',''] : m >= 25 ? ['frown','Insatisfeito','warn'] : ['frown','Quer sair','bad'];
SCREENS.staff = () => {
  const d = draft, w = d.w, total = STAFF_ROLES.reduce((a,r)=>a + (w.staff[r.id] ? w.staff[r.id].sal : 0), 0);
  return {
    title:'Comissão técnica', cls:'gridlist g3',
    html: `<div class="card stfh" style="grid-column:1/-1"><div class="mh2">${icon('briefcase')}<div><b>${STAFF_ROLES.filter(r=>w.staff[r.id]).length}/${STAFF_ROLES.length} cargos ocupados • ${moneyM(total)}/mês</b><small>Candidatos novos toda semana (próxima lista em ${staffDaysToNew(d)} dia(s)). Funcionários ficam mais satisfeitos com bons resultados e salário justo; os bons recebem propostas de outros clubes.</small></div></div></div>` +
    STAFF_ROLES.map(r=>{ const s = w.staff[r.id], md = s ? staffMood(s.mor ?? 70) : null;
      return `<div class="card staff">
        <div class="sh"><span class="si">${icon(r.icon)}</span><div style="flex:1"><b>${r.name}</b><small class="muted">${r.effect}</small></div></div>
        ${s?`<div class="sc"><div><b>${esc(s.name)}</b><div class="stars">${stars(s.lvl)}</div><small class="muted">${moneyM(s.sal)}/mês • ${s.wk||0} sem. no clube</small>
              <div class="smood ${md[2]}">${icon(md[0])} ${md[1]}<span class="smb"><i style="width:${Math.round(s.mor??70)}%"></i></span></div></div><button class="mini" data-fire="${r.id}">Demitir</button></div>`
           :`<div class="sc"><div class="muted">Cargo vago</div><button class="mini ok" data-hire="${r.id}">Contratar</button></div>`}
      </div>`; }).join(''),
    mount(){
      $$('[data-hire]').forEach(b=>b.onclick=()=>{
        const role = b.dataset.hire, cands = staffCandidates(d, role), rep = myTeam(d).rep; save();
        sheet(`<h3>CONTRATAR • ${STAFF_ROLES.find(r=>r.id===role).name.toUpperCase()}</h3>
          <p class="muted" style="margin:-4px 0 10px">Lista desta semana. Não gostou? Em ${staffDaysToNew(d)} dia(s) aparecem outros nomes, com outras estrelas e salários. Na assinatura o clube paga <b>luvas de ${STAFF_LUVAS} salários</b>, tiradas da verba de transferência (${moneyM(bud(d).tr)}); o salário sai todo mês do teto salarial (livre: ${moneyM(Math.max(0, wageRoom(d)))}/mês).</p>
          ${cands.map(c=>{ const fair = staffFair(c.lvl, rep), r = c.sal/fair;
            return `<button class="row" data-c="${c.id}" style="height:auto;padding:12px 14px"><span style="flex:1;text-align:left"><b>${esc(c.name)}</b><br><span class="stars">${stars(c.lvl)}</span> <small class="sfair ${r<.92?'ok':r>1.1?'bad':''}">${r<.92?'abaixo do mercado':r>1.1?'acima do mercado':'preço de mercado'}</small></span><span style="text-align:right"><b>${moneyM(c.sal)}/mês</b><br><small class="muted">luvas ${moneyM(c.sal*STAFF_LUVAS)}</small></span></button>`; }).join('')}`,
          (bg,close)=>bg.querySelectorAll('[data-c]').forEach(r=>r.onclick=()=>{
            const c = cands.find(x=>x.id===r.dataset.c), luvas = Math.round(c.sal*STAFF_LUVAS*1000)/1000;
            if(w.money < luvas){ toast(`Caixa insuficiente para as luvas (${moneyM(luvas)})`); return; }
            if(!fitsTransfer(d, luvas)) return;
            if(!fitsWage(d, c.sal)) return;
            w.money -= luvas; spendTransfer(d, luvas); w.staff[role] = {...c, mor:72, wk:0};
            w.staffPool.by[role] = cands.filter(x=>x!==c);
            news(d,'briefcase',`${c.name} é o novo ${STAFF_ROLES.find(x=>x.id===role).name.toLowerCase()} (luvas de ${moneyM(luvas)}).`); save(); close(); refresh(); toast(`Contratado! Luvas: ${moneyM(luvas)}`);
          }));
      });
      $$('[data-fire]').forEach(b=>b.onclick=()=>{
        const s = w.staff[b.dataset.fire], fine = s.sal*2;
        confirmSheet('DEMITIR?',`A multa rescisória de ${esc(s.name)} é de ${moneyM(fine)}.`,'Demitir',()=>{ w.money-=fine; w.staff[b.dataset.fire]=null; save(); refresh(); });
      });
    }
  };
};

/* ---------------- PATROCINADORES (CLUBE) ---------------- */
SCREENS.sponsors = () => {
  const d = draft, w = d.w, t = myTeam(d);
  const sel = d._sps = SPONSOR_SLOTS.some(x=>x.id===d._sps) ? d._sps : 'peito';
  const slot = SPONSOR_SLOTS.find(x=>x.id===sel), cur = w.sponsors.find(s=>s.slot===sel), offers = w.sponsorOffers.filter(s=>s.slot===sel);
  const total = w.sponsors.reduce((a,s)=>a+s.monthly,0);
  const spCard = (s, signed) => { const g = signed ? goalProgress(d,s.goal) : null;
    return `<div class="card spon ${signed?'on':''}"><div class="sh"><span class="brandplate">${esc(s.brand.toUpperCase())}</span>${signed?'<span class="pill">No uniforme</span>':''}</div>
      <div class="kpis"><div><small>Por mês</small><b>${moneyM(s.monthly)}</b></div><div><small>${signed?'Restam':'Duração'}</small><b>${s.seasons} temp.</b></div><div><small>Bônus</small><b>${moneyM(s.goal.bonus)}</b></div></div>
      <div class="goal ${g&&g.ok?'ok':''}">${icon('target')} ${signed?`${goalText(s.goal)} • atual: ${g.cur}`:`Meta: ${goalText(s.goal)}`}</div>
      ${signed ? `<button class="mini" data-cut="${s.id}">Rescindir</button>` : `<button class="mini ok" data-sign="${s.id}">Assinar</button>`}</div>`; };
  return {
    title:'Patrocinadores', cls:'gridlist',
    html:`
      <div class="card kit">${kitSVG(t, w.sponsors, sel)}<div class="kit-tot">${icon('coins')} ${moneyM(total)} por mês em patrocínios</div></div>
      <div class="slotgrid">${SPONSOR_SLOTS.map(x=>{ const c = w.sponsors.find(s=>s.slot===x.id), n = w.sponsorOffers.filter(s=>s.slot===x.id).length;
        return `<button class="slotb ${x.id===sel?'sel':''}" data-slot="${x.id}"><b>${x.name.replace(' (master)','')}</b><small>${c ? esc(c.brand) : n ? `${n} ${n>1?'propostas':'proposta'}` : 'Vazio'}</small>${c?`<i class="dot on"></i>`:n?`<i class="dot"></i>`:''}</button>`; }).join('')}</div>
      <div class="sec-title">${slot.name}</div>
      <p class="hint" style="margin:-4px 0 10px">${{peito:'O espaço mais valioso: a marca principal do clube, no centro da camisa.',costas:'Acima do número, nas costas da camisa.',manga:'Na manga esquerda da camisa.',calcao:'Na perna esquerda do calção.'}[sel]}</p>
      ${cur ? spCard(cur, true) : offers.length ? offers.map(s=>spCard(s,false)).join('') : '<p class="empty">Nenhuma proposta para este local agora. Novas chegam todo mês.</p>'}
      ${cur && offers.length ? `<p class="hint">Há ${offers.length} ${offers.length>1?'propostas':'proposta'} esperando este espaço ficar livre.</p>` : ''}
      <p class="hint">Metas cumpridas pagam bônus no fim da temporada.</p>`,
    mount(){
      $$('[data-slot]').forEach(b=>b.onclick=()=>{ d._sps = b.dataset.slot; refresh(); });
      $$('[data-sign]').forEach(b=>b.onclick=()=>{
        const s = w.sponsorOffers.find(x=>x.id===b.dataset.sign);
        w.sponsors.push(s); w.sponsorOffers = w.sponsorOffers.filter(x=>x.slot!==s.slot);
        news(d,'handshake',`${s.brand} estampa a marca no uniforme (${slot.name.toLowerCase()}).`); save(); refresh(); toast('Contrato assinado!');
      });
      $$('[data-cut]').forEach(b=>b.onclick=()=>{
        const s = w.sponsors.find(x=>x.id===b.dataset.cut), fine = s.monthly*3;
        confirmSheet('RESCINDIR?',`A multa por quebrar o contrato com ${esc(s.brand)} é de ${moneyM(fine)}.`,'Rescindir',()=>{
          w.money -= fine; w.sponsors = w.sponsors.filter(x=>x!==s); refreshClubSponsorOffers(d); save(); refresh();
        });
      });
    }
  };
};

/* ---------------- COLETIVA ---------------- */
SCREENS.press = () => {
  const d = draft, w = d.w, P = w.press;
  if(!P.pending) return { title:'Coletiva', html:`<div class="card" style="text-align:center;padding:30px 18px"><div class="bigic">${icon('mic')}</div><div class="sec-title">SALA DE IMPRENSA VAZIA</div><p class="muted">Depois de cada partida os jornalistas esperam por você aqui.</p></div>
      <div class="bars card" style="margin-top:14px">${meterBar('Elenco',w.meters.elenco,'smile')}${meterBar('Torcida',w.meters.torcida,'megaphone')}${meterBar('Diretoria',w.meters.diretoria,'landmark')}</div>` };
  if(!P.qs){ P.qs = P.facts ? postPressQuestions(d, P.facts) : [pick(PRESS[P.ctx]||PRESS.general), ...shuffle(PRESS.general).slice(0,2)]; P.i = 0; P.log = []; }
  const q = P.qs[P.i];
  const fmt = e => Object.entries(e).filter(([k,v])=>k!=='mor' && v).map(([k,v])=>`<span class="${v>0?'up':'dn'}">${icon({elenco:'smile',torcida:'megaphone',diretoria:'landmark'}[k])} ${v>0?'+':''}${v}</span>`).join(' ');
  return {
    title:'Coletiva', noBack: P.after==='matchEnd', right:`<span class="rate small">${P.i+1}/${P.qs.length}</span>`,
    html:`
      <div class="mic"><div class="reporter">${icon('newspaper')}</div><div class="bubble">${esc(q.q)}</div></div>
      <div class="answers">${q.a.map((a,i)=>`<button class="answer" data-a="${i}">${esc(a[0])}</button>`).join('')}</div>
      ${P.log.length?`<div class="sec-title">REAÇÕES</div>${P.log.map(l=>`<div class="react">${fmt(l)}</div>`).join('')}`:''}
      <div class="bars card" style="margin-top:14px">${meterBar('Elenco',w.meters.elenco,'smile')}${meterBar('Torcida',w.meters.torcida,'megaphone')}${meterBar('Diretoria',w.meters.diretoria,'landmark')}</div>`,
    mount(){
      $$('[data-a]').forEach(b=>b.onclick=()=>{
        const eff = q.a[+b.dataset.a][1];
        Object.entries(eff).forEach(([k,v])=>{ if(k==='mor'){ const pl = pById(d, v.id); if(pl) pl.mor = clamp((pl.mor??70)+v.v,0,100); } else w.meters[k]=clamp(w.meters[k]+v,0,100); });
        P.log.push(eff); P.i++;
        if(P.i>=P.qs.length){ const after = P.after; w.press = {pending:false, ctx:'general'}; news(d,'mic',`${d.profile.name} concedeu entrevista coletiva.`); save(); toast('Coletiva encerrada');
          if(after==='matchEnd' && MATCH) go('matchEnd', true); else back(); }
        else { save(); refresh(); }
      });
    }
  };
};

/* ---------------- NOTÍCIAS (compartilhado) ---------------- */
SCREENS.news = () => {
  const d = draft;
  return { title:'Notícias', cls:'gridlist',
    html: d.w.news.length ? d.w.news.map(n=>`<div class="news"><span class="ni">${icon(EMO_OLD[n.icon]||n.icon)}</span><div><p>${esc(n.text)}</p><small>${n.s} • ${n.r?`Rodada ${n.r}`:'Pré-temporada'}</small></div></div>`).join('') : '<p class="empty">Sem notícias por enquanto.</p>' };
};
