/* =========================================================
   MODO JOGADOR
   ========================================================= */
function attrBars(d, pending){
  const a = d.w.me.attrs;
  return ATTRS.map(([k,v])=>{ const val = a[k] + (pending?pending[k]:0);
    return `<div class="bar"><span>${v}</span><div class="t"><i style="width:${val}%"></i></div><b>${val}</b></div>`; }).join('');
}
function playerHub(){
  const d = draft, w = d.w, c = myTeam(d), n = nation(d.profile.nat);
  const st = meStatus(d), s = w.stats, avg = s.j ? (s.ns/s.j).toFixed(1).replace('.',',') : '-';
  return {
    title:'Carreira • Jogador', cls:'hubscr pl',
    html:`
      ${calCarousel(d)}
      <div class="hubgrid"><div class="hubside"><div class="card">
        <div class="profile">
          <div class="av">${avatar(d.look,d.mode,c)}</div>
          <div style="flex:1;min-width:0"><h2>${esc(d.profile.name)}</h2>
            <div class="s">${n[2]} ${d.profile.age} anos • ${d.profile.pos} • ${(PLAYER_STYLES.find(x=>x.id===d.profile.style)||{}).name||''}</div>
            <div class="s">${esc(c.name)} • ${d.level==='base'?'Sub-20':'Profissional'}</div></div>
          <div>${crest(c,52)}</div>
        </div>
        <div class="kpis">
          <div><small>Geral</small><b>${meOvr(d)}</b></div>
          <div><small>Situação</small><b class="${st==='Titular'?'okc':''}">${st}</b></div>
          <div><small>Fama</small><b>${Math.round(w.me.fame)}</b></div>
          <div><small>Conta</small><b>${moneyK(w.me.money)}</b></div>
        </div>
        <div class="bars">${attrBars(d)}</div>
        <div class="kpis" style="margin-top:12px"><div><small>Jogos</small><b>${s.j}</b></div><div><small>Gols</small><b>${s.g}</b></div><div><small>Assist.</small><b>${s.a}</b></div><div><small>Média</small><b>${avg}</b></div></div>
      </div>
      </div>
      <div class="tiles">
        ${hubTiles([
          ['skills','star','Pontos de habilidade', w.me.pts?`${w.me.pts} pontos para distribuir`:'Distribua seus pontos', w.me.pts||''],
          ['psponsors','handshake','Patrocinadores', `${w.sponsors.length} contrato(s)`, w.sponsorOffers.length?w.sponsorOffers.length+' nova(s)':''],
          ['awards','trophy','Prêmios', `${w.awards.length} conquistado(s)`],
          ['career','trending-up','Carreira','Estatísticas e histórico'],
          ['calendar','calendar-days','Calendário','Agenda do ano'],
          ['comps','trophy','Competições','Tabelas e estatísticas'],
          ['awardsHist','medal','Premiações','Vencedores ano a ano'],
          ['news','newspaper','Notícias', w.news[0]?esc(w.news[0].text).slice(0,40)+'…':'']
        ])}
      </div>
      <button class="link-danger" id="del">Apagar esta carreira</button></div>`,
    mount(){ bindHub(d); bindDelete(d); }
  };
}

/* ---------------- PONTOS DE HABILIDADE ---------------- */
const attrCost = v => v>=85?3:v>=70?2:1;
SCREENS.skills = () => {
  const d = draft, me = d.w.me;
  d._pend = d._pend || {velocidade:0,passe:0,finalizacao:0,resistencia:0,defesa:0};
  const P = d._pend;
  const spent = ATTRS.reduce((s,[k])=>{ let c=0; for(let i=0;i<P[k];i++) c+=attrCost(me.attrs[k]+i); return s+c; },0);
  const left = me.pts - spent;
  const tmp = JSON.parse(JSON.stringify(d)); ATTRS.forEach(([k])=>tmp.w.me.attrs[k]+=P[k]);
  return {
    title:'Habilidades', cls:'gridlist', right:`<span class="rate">${left}</span>`,
    html:`
      <div class="card" style="text-align:center;margin-bottom:14px"><div class="muted" style="font-weight:800;font-size:13px;letter-spacing:1px">PONTOS DISPONÍVEIS</div><div class="nota" style="font-size:72px">${left}</div>
        <p class="muted">Geral: <b style="color:var(--text)">${meOvr(d)}</b>${spent?` → <b style="color:var(--accent)">${meOvr(tmp)}</b>`:''}</p></div>
      ${ATTRS.map(([k,v])=>{ const cur = me.attrs[k]+P[k], cost = attrCost(cur);
        return `<div class="skill">
          <div class="sk1"><b>${v}</b><small class="muted">${cur>=99?'Máximo':`custo ${cost} pt`}</small></div>
          <div class="sk2"><div class="t"><i style="width:${me.attrs[k]}%"></i><i class="add" style="left:${me.attrs[k]}%;width:${P[k]}%"></i></div></div>
          <div class="sk3"><button data-m="${k}" ${P[k]?'':'disabled'}>−</button><span>${cur}</span><button data-p="${k}" ${left>=cost&&cur<99?'':'disabled'}>+</button></div>
        </div>`; }).join('')}
      <p class="hint">Você ganha pontos a cada partida conforme sua nota (e mais 1 por gol). Acima de 70 cada ponto custa 2, acima de 85 custa 3.</p>`,
    footer:`<button class="btn-ghost" id="rs">Limpar</button><button class="btn-next" id="ok" ${spent?'':'disabled'}>Confirmar ›</button>`,
    mount(){
      $$('[data-p]').forEach(b=>b.onclick=()=>{ P[b.dataset.p]++; refresh(); });
      $$('[data-m]').forEach(b=>b.onclick=()=>{ P[b.dataset.m]--; refresh(); });
      $('#rs').onclick=()=>{ d._pend=null; refresh(); };
      $('#ok').onclick=()=>{ ATTRS.forEach(([k])=>me.attrs[k]+=P[k]); me.pts = left; d._pend=null; d.w.me.salary = Math.max(d.w.me.salary, 0); save(); refresh(); toast('Evolução confirmada!'); };
    }
  };
};

/* ---------------- PATROCINADORES PESSOAIS ---------------- */
SCREENS.psponsors = () => {
  const d = draft, w = d.w, cat = id => PLAYER_BRAND_CATS.find(c=>c.id===id);
  return {
    title:'Patrocinadores', cls:'gridlist', right:`<span class="rate small">${moneyK(w.me.money)}</span>`,
    html:`
      <div class="card" style="margin-bottom:12px"><b>${icon('star')} Fama ${Math.round(w.me.fame)}/100</b><p class="muted" style="margin-top:4px">Quanto mais famoso, mais marcas te procuram e maiores os valores. Novas propostas chegam todo mês.</p></div>
      <div class="sec-title">SEUS CONTRATOS</div>
      ${w.sponsors.length?w.sponsors.map(s=>{ const g = goalProgress(d,s.goal);
        return `<div class="card spon"><div class="sh"><b>${brandLogoSVG(s.brand, 20)} ${esc(s.brand)}</b><span class="pill">${cat(s.cat).name}</span></div>
          <div class="kpis"><div><small>Por mês</small><b>${moneyK(s.monthly)}</b></div><div><small>Restam</small><b>${s.seasons} temp.</b></div><div><small>Bônus</small><b>${moneyK(s.goal.bonus)}</b></div></div>
          <div class="goal ${g.ok?'ok':''}">${icon('target')} ${goalText(s.goal)} • atual: ${g.cur}</div><button class="mini" data-cut="${s.id}">Rescindir</button></div>`; }).join('')
        :'<p class="empty">Nenhum contrato ainda.</p>'}
      <div class="sec-title">PROPOSTAS</div>
      ${w.sponsorOffers.length?w.sponsorOffers.map(s=>`<div class="card spon"><div class="sh"><b>${brandLogoSVG(s.brand, 20)} ${esc(s.brand)}</b><span class="pill">${cat(s.cat).name}</span></div>
          <div class="kpis"><div><small>Por mês</small><b>${moneyK(s.monthly)}</b></div><div><small>Duração</small><b>${s.seasons} temp.</b></div><div><small>Bônus</small><b>${moneyK(s.goal.bonus)}</b></div></div>
          <div class="goal">${icon('target')} Meta: ${goalText(s.goal)}</div><button class="mini ok" data-sign="${s.id}">Assinar</button></div>`).join('')
        :'<p class="empty">Nenhuma proposta no momento.</p>'}
      <div class="card soonc"><b>${icon('sparkles')} Campanhas publicitárias</b><span class="soon">EM BREVE</span><p class="muted">Grave comerciais com suas marcas para ganhar fama e dinheiro extra.</p></div>`,
    mount(){
      $$('[data-sign]').forEach(b=>b.onclick=()=>{
        const s = w.sponsorOffers.find(x=>x.id===b.dataset.sign);
        w.sponsors.push(s); w.sponsorOffers = w.sponsorOffers.filter(x=>x.cat!==s.cat);
        news(d,'handshake',`${d.profile.name} fecha patrocínio com a ${s.brand}.`); save(); refresh(); toast('Contrato assinado!');
      });
      $$('[data-cut]').forEach(b=>b.onclick=()=>{
        const s = w.sponsors.find(x=>x.id===b.dataset.cut), fine = s.monthly*2;
        confirmSheet('RESCINDIR?',`A multa por quebrar o contrato com a ${esc(s.brand)} é de ${moneyK(fine)}.`,'Rescindir',()=>{
          w.me.money -= fine; w.sponsors = w.sponsors.filter(x=>x!==s); save(); refresh();
        });
      });
    }
  };
};

/* ---------------- PRÊMIOS ---------------- */
SCREENS.awards = () => {
  const d = draft, w = d.w, race = evalAwards(d);
  const count = id => w.awards.filter(a=>a.id===id).length;
  return {
    title:'Prêmios', cls:'gridlist',
    html:`
      <div class="sec-title" style="margin-top:4px">GALERIA DE TROFÉUS</div>
      <div class="cabinet">${AWARDS.map(a=>`<div class="cup ${count(a.id)?'won':''}"><span>${icon(a.icon)}</span><b>${count(a.id)}×</b><small>${a.name}</small></div>`).join('')}</div>
      <div class="sec-title">CORRIDA DA TEMPORADA ${w.season}</div>
      <p class="hint" style="margin:-4px 0 10px">Projeção com base nos seus números até agora.</p>
      ${AWARDS.map(a=>{ const r = race[a.id];
        return `<div class="race"><span class="ri">${icon(a.icon)}</span><div style="flex:1"><b>${a.name}</b><small class="muted">${r.na||a.req}</small></div>
          <span class="rk ${r.ok?'ok':''}">${r.na?'—':r.ok?'1º':r.rank+'º'}</span></div>`; }).join('')}
      <div class="sec-title">CANDIDATOS AO MELHOR DO MUNDO</div>
      ${shuffle(RIVAL_STARS).slice(0,4).map((n,i)=>`<div class="race"><span class="ri">${i+1}º</span><div style="flex:1"><b>${n}</b></div></div>`).join('')}`
  };
};

/* ---------------- CARREIRA ---------------- */
SCREENS.career = () => {
  const d = draft, w = d.w, s = w.stats;
  const H = w.history.concat(s.j?[{season:w.season, club:d.clubId, level:d.level, j:s.j, g:s.g, a:s.a, avg: Math.round(s.ns/s.j*10)/10, cur:true}]:[]);
  const tot = H.reduce((t,h)=>({j:t.j+h.j, g:t.g+h.g, a:t.a+h.a}),{j:0,g:0,a:0});
  return {
    title:'Carreira',
    html:`
      <div class="kpis card"><div><small>Jogos</small><b>${tot.j}</b></div><div><small>Gols</small><b>${tot.g}</b></div><div><small>Assist.</small><b>${tot.a}</b></div><div><small>Títulos</small><b>${w.history.filter(h=>h.pos===1).length}</b></div></div>
      <div class="kpis card" style="margin-top:10px"><div><small>Prêmios</small><b>${w.awards.length}</b></div><div><small>Fama</small><b>${Math.round(w.me.fame)}</b></div><div><small>Salário</small><b>${moneyK(w.me.salary)}</b></div></div>
      <div class="sec-title">TEMPORADA A TEMPORADA</div>
      ${H.length?`<div class="tbl"><div class="th c5"><span>Ano</span><span>Clube</span><span>J</span><span>G</span><span>Nota</span></div>
        ${H.map(h=>{ const c = club(h.club); return `<div class="tr c5 ${h.cur?'me':''}"><span>${h.season}</span><span class="tn">${crest(c,18)} ${esc(c.short)}${h.level==='base'?' Sub-20':''}</span><span>${h.j}</span><span>${h.g}</span><span>${String(h.avg).replace('.',',')}</span></div>`; }).join('')}</div>`
        :'<p class="empty">Sua história começa no próximo jogo.</p>'}`
  };
};
