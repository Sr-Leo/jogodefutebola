/* =========================================================
   v0.36 — tela inicial sem rolagem: calendário em carrossel,
   jornal esportivo (manchetes do mundo do jogo) e mensagens
   ========================================================= */

/* ---------- calendário em carrossel ---------- */
/* carrossel dia a dia: todos os dias aparecem, os dias com compromisso ganham cartão maior */
function calStripItems(d){
  const w = d.w, cal = w.cal || [], ev = new Map();
  for(let i = w.ci; i < cal.length; i++){ const e = cal[i]; if((e.type==='end' || (isStop(d, e) && calShown(d, e))) && !ev.has(e.day)) ev.set(e.day, e); if(ev.size > 3 && e.day > (w.date||0) + 30) break; }
  const next = [...ev.keys()].filter(x=>x >= (w.date||0)).sort((a,b)=>a-b)[0] ?? (w.date||0);
  const out = [], last = Math.max(next + 6, (w.date||0) + 10);
  for(let day = (w.date||0); day <= last && out.length < 34; day++) out.push({day, e: ev.get(day) || null});
  return out;
}
function calCard(d, it, k){
  const w = d.w, e = it.e, day = it.day, f = fmtDate(d, day);
  if(!e) return `<div class="cs-day ${k===0?'today':''}" data-day="${day}"><small>${f.wd}</small><b>${f.dd}</b><small>${f.mm}</small></div>`;
  const I = evInfo(d, e), days = day - (w.date||0);
  const when = days<=0 ? 'Hoje' : days===1 ? 'Amanhã' : `${f.wd} ${f.dd} ${f.mm}`;
  const body = I.H ? `<div class="cs-m">${crest(I.H, 22)}<b>${I.res ? resTxt(I.res) : 'x'}</b>${crest(I.A, 22)}</div>
      <div class="cs-n"><span>${esc(I.H.short)}</span><span>${esc(I.A.short)}</span></div>`
    : `<div class="cs-ic">${icon(I.icon)}</div><div class="cs-t">${esc(I.text||'')}</div>`;
  return `<div class="cs-card ${evCls(d,e)} ${k===0?'now':''}" data-day="${day}" data-ev="${e.id||''}">
    <div class="cs-w">${esc(when)}</div><div class="cs-c">${esc(I.comp)}</div><div class="cs-ti">${esc(I.title)}</div>${body}</div>`;
}
function calToday(d, day){
  const t = dateOf(d.w.season, day);
  return `<small>${WDAYS_FULL[t.getDay()].slice(0,3)}</small><b>${t.getDate()}</b><small>${MONTHS[t.getMonth()]}</small>`;
}
function calCarousel(d){
  const w = d.w, e = nextStop(d), L = calStripItems(d);
  const done = !e || e.type==='end', isMatch = e && e.type==='match' && eventMine(d, e);
  return `<div class="calstrip ${isMatch?'mday':''}">
    <div class="cs-row">
      <button class="cs-today" id="deskcal" aria-label="Abrir calendário"><span class="cs-dp" id="dpage">${calToday(d, w.date||0)}</span></button>
      <div class="cs-view" id="nextev"><div class="cs-track" id="cstrack">${L.length ? L.map((x,k)=>calCard(d, x, k)).join('') : '<div class="cs-card now"><div class="cs-ti">Temporada encerrada</div></div>'}</div></div>
    </div>
    ${isMatch ? `<div class="seg2"><button class="seguir play" id="seguir"><span>Jogar partida</span>${icon('ball')}</button><button class="seguir sim" id="simular"><span>Simular</span>${icon('fast-forward')}</button></div>`
      : `<button class="seguir" id="seguir"><span>${done?'Encerrar temporada':'Seguir'}</span>${icon('chevron-right')}</button>`}</div>`;
}
/* o carrossel desliza até o próximo compromisso e o dia de hoje conta até a nova data */
function flipDate(d, from, to){
  return new Promise(res=>{
    const tr = document.getElementById('cstrack'), dp = document.getElementById('dpage');
    if(!tr || to <= from) return res();
    // um dia de cada vez: a folha do calendário de mesa cai, o carrossel anda um cartão e o novo dia acende
    const n = to - from, step = clamp(5200/n, 150, 420), base = (tr.querySelector(`[data-day="${from}"]`) || tr.children[0]).offsetLeft;
    tr.style.transition = `transform ${Math.round(step*.85)}ms cubic-bezier(.35,0,.25,1)`;
    let k = 0;
    const tick = ()=>{
      k++; const day = from + k, card = tr.querySelector(`[data-day="${day}"]`);
      if(card) tr.style.transform = `translateX(${-(card.offsetLeft - base)}px)`;
      tr.querySelectorAll('.cs-day.today,.cs-card.now').forEach(c=>c.classList.remove('today','now'));
      if(card){ card.classList.add(card.classList.contains('cs-card') ? 'now' : 'today'); card.animate && card.animate([{transform:'scale(.86)'}, {transform:'scale(1.06)'}, {transform:'none'}], {duration: Math.min(320, step), easing:'ease-out'}); }
      if(dp){
        const old = dp.cloneNode(true); old.removeAttribute('id'); old.classList.add('flipold');
        dp.parentElement.appendChild(old); dp.innerHTML = calToday(d, day);
        if(old.animate){ const a = old.animate([{transform:'perspective(200px) rotateX(0deg)', opacity:1}, {transform:'perspective(200px) rotateX(-105deg)', opacity:.1}], {duration: Math.max(140, step*.8), easing:'cubic-bezier(.5,0,.9,.5)'}); a.onfinish = ()=>old.remove(); } else old.remove();
      }
      if(k < n) setTimeout(tick, step); else setTimeout(()=>{ tr.style.transition = ''; res(); }, step + 160);
    };
    setTimeout(tick, 80);
  });
}
/* ---------- jornal esportivo ---------- */
function wnews(d){ return d.w.wnews = d.w.wnews || []; }
function headline(d, h){
  const w = d.w, L = wnews(d);
  if(L.slice(0,6).some(x=>x.title===h.title)) return;
  L.unshift({id:nid(), s:w.season, date:w.date||0, r:w.round, ...h});
  w.wnews = L.slice(0, 60);
}
/* clubes citados num texto (o mais longo primeiro, para "Atlético Mineiro" vencer "Atlético") */
function clubsIn(d, text){
  const pool = [...(d.w.league ? d.w.league.teams : []), ...(d.w.leagues ? [...teamIndex(d).values()] : []), ...CLUBS], seen = new Set(), out = [];
  const names = pool.filter(c=>c && c.name && !seen.has(c.name) && seen.add(c.name)).sort((a,b)=>b.name.length-a.name.length);
  let t = text;
  for(const c of names){ const i = t.indexOf(c.name); if(i>=0){ out.push({c, i}); t = t.slice(0,i) + '#'.repeat(c.name.length) + t.slice(i+c.name.length); } if(out.length>=2) break; }
  return out.sort((a,b)=>a.i-b.i).map(x=>x.c);
}
const NEWS_KEEP = {trophy:'title', medal:'award', 'circle-check':'cup', 'circle-x':'cup', 'git-merge':'cup', dices:'cup', globe:'coach',
  flame:'club', sparkles:'club', plane:'transfer', 'arrow-up':'club', star:'award', crown:'title'};
/* o feed antigo continua; o que é notícia de verdade vira manchete */
function newsToHeadline(d, ic, text){
  if(!d || !d.w) return;
  const plain = String(text).replace(/<[^>]+>/g,'');
  if(['circle-check','circle-x','circle-dashed'].includes(ic)){
    const m = plain.match(/^(.+?) (\d+) x (\d+) (.+?) \((.+?)[,)]/);
    if(m){ if(/Brasileirão|Liga|Série|Premier|La Liga|Serie A|Bundesliga|Ligue/i.test(m[5]) && !/Copa|Libertadores|Sul-Americana|Champions|Estadual|Paulista|Carioca/i.test(m[5])) return;
      const cs = clubsIn(d, plain), me = myTeam(d), mg = +m[2], og = +m[3];
      const t = mg > og ? `${m[1]} vence o ${m[4]} pela ${m[5]}` : mg < og ? `${m[1]} perde para o ${m[4]} pela ${m[5]}` : `${m[1]} e ${m[4]} empatam pela ${m[5]}`;
      headline(d, {cat:'result', title: t + ` (${mg} a ${og})`, clubs: cs.map(c=>c.name), score:[mg, og], body:[plain]}); return; }
  }
  let cat = NEWS_KEEP[ic];
  if(!cat && ['arrow-left-right','pen-line','repeat'].includes(ic) && /contrata|vendido|cláusula|leva|compra|acerta|emprestado ao|empréstimo/i.test(plain) && !/janela/i.test(plain)) cat = 'transfer';
  if(!cat && ic==='briefcase' && !/luvas/.test(plain)) cat = 'coach';
  if(!cat && ic==='user-x' && /demite|demitido/.test(plain)) cat = 'coach';
  if(!cat && ic==='flag' && /temporada|fase/.test(plain)) cat = 'club';
  if(!cat && ic==='bandage'){ const m = plain.match(/por (\d+) jogo/); if(m && +m[1] >= 2) cat = 'injury'; }
  if(!cat) return;
  const cs = clubsIn(d, plain);
  headline(d, {cat, ic, title: plain, clubs: cs.map(c=>c.name), body: newsBody(d, cat, plain, cs)});
}
{ const _news = news; news = function(d, ic, text){ _news(d, ic, text); try { newsToHeadline(d, ic, text); } catch(e){} }; }

function posTxt(d, c){
  const w = d.w; if(!c) return '';
  const Ls = Object.values(w.leagues || {}), L = Ls.find(L=>L.teams.some(t=>t.id===c.id)) || (w.league.teams.some(t=>t.id===c.id) ? w.league : null);
  if(!L || !(L.results||[]).some(Boolean)) return '';
  const tb = standingsOf(L), i = tb.findIndex(r=>r.t.id===c.id); if(i<0) return '';
  return `O ${c.name} ocupa a ${i+1}ª posição ${(n=>(/^(Brasileirão|Campeonato)/.test(n)?'do ':'da ')+n)(L.name || 'liga')}, com ${tb[i].pts} pontos.`;
}
function newsBody(d, cat, plain, cs){
  const P = [plain];
  const ctx = {
    transfer: 'A negociação movimenta o mercado e muda o equilíbrio de forças para a sequência da temporada.',
    title: 'A conquista entra para a história do clube e a festa tomou conta da cidade.',
    award: 'O reconhecimento coroa uma temporada de destaque.',
    coach: 'A troca no comando técnico promete mudanças de estilo e de escalação nas próximas rodadas.',
    cup: 'O caminho na competição começa a ganhar forma, e cada detalhe pode decidir a vaga.',
    injury: 'O departamento médico trabalha para acelerar a recuperação, mas a comissão técnica terá de encontrar alternativas.',
    club: 'A torcida acompanha de perto o momento da equipe.'
  }[cat];
  if(ctx) P.push(ctx);
  cs.forEach(c=>{ const t = posTxt(d, c); if(t) P.push(t); });
  return P;
}
/* rodada de uma liga: mudança de líder e goleadas viram manchete */
function roundNews(d, L, r){
  try {
    if(!L || !L.results || !L.results[r]) return;
    const tb = standingsOf(L), lead = tb[0] && tb[0].t, name = L.name || (LEAGUE_DEFS[L.key]||{}).name || 'Liga', art = /^(Brasileirão|Campeonato|Torneio)/.test(name) ? 'do' : 'da';
    const done = L.results.filter(Boolean).length, total = L.fixtures.length;
    if(lead && done >= 3 && L._lead !== lead.id){
      const prev = L._lead && teamOf(d, L._lead);
      headline(d, {cat:'lead', title:`${lead.name} assume a liderança ${art} ${name}`, clubs:[lead.name],
        body:[`Com ${tb[0].pts} pontos em ${done} rodadas, o ${lead.name} chega ao topo da tabela${prev ? ` e desbanca o ${prev.name}` : ''}.`,
          tb[1] ? `O ${tb[1].t.name} vem logo atrás, com ${tb[1].pts} pontos.` : '', `Restam ${total - done} rodadas.`].filter(Boolean)});
    }
    if(lead) L._lead = lead.id;
    if(done === total && lead) headline(d, {cat:'title', title:`${lead.name} é campeão ${art} ${name}!`, clubs:[lead.name],
      body:[`O ${lead.name} confirma o título com ${tb[0].pts} pontos.`, tb[1] ? `O vice ficou com o ${tb[1].t.name}.` : '']});
    // a maior goleada da rodada (às vezes)
    let best = null; L.fixtures[r].forEach((g,i)=>{ const s = L.results[r][i]; if(!s) return; const sc = s.g || s, m = Math.abs(sc[0]-sc[1]);
      if(m >= 4 && (!best || m > best.m)) best = {g, sc, m}; });
    if(best && Math.random() < .55){ const H = teamOf(d, best.g[0]), A = teamOf(d, best.g[1]), wH = best.sc[0] > best.sc[1];
      headline(d, {cat:'result', title:`${wH ? H.name : A.name} atropela o ${wH ? A.name : H.name}: ${best.sc[0]} a ${best.sc[1]}`, clubs:[H.name, A.name], score: best.sc,
        body:[`Pela ${r+1}ª rodada ${art} ${name}, o placar de ${best.sc[0]} x ${best.sc[1]} foi o mais elástico da rodada.`, posTxt(d, wH ? H : A)].filter(Boolean)}); }
  } catch(e){}
}
/* imagem da manchete: composição com escudos e cores dos clubes */
const NIMG_IC = {transfer:'arrow-left-right', title:'trophy', lead:'trending-up', award:'medal', coach:'briefcase', cup:'git-merge', injury:'bandage', club:'shield', result:'ball'};
function newsImg(d, h, big){
  const cs = (h.clubs||[]).map(n=>clubByName(d, n) || (d.w.leagues ? [...teamIndex(d).values()].find(t=>t.name===n) : null)).filter(Boolean), c1 = cs[0] || myTeam(d), c2 = cs[1];
  const bg = `--n1:${c1.c1};--n2:${(c2||c1).c2 || c1.c1}`, sz = big ? 74 : 40;
  let mid = '';
  if(h.cat==='result' && c2) mid = `${crest(c1, sz)}<b class="ni-sc">${h.score ? h.score[0]+'–'+h.score[1] : 'x'}</b>${crest(c2, sz)}`;
  else if(h.cat==='transfer' && c2) mid = `${crest(c1, sz*.85)}<span class="ni-arr">${icon('arrow-right')}</span>${crest(c2, sz)}`;
  else if(h.cat==='title' || h.cat==='lead') mid = `<span class="ni-tro">${icon(h.cat==='title'?'trophy':'trending-up')}</span>${crest(c1, sz)}`;
  else mid = `${crest(c1, sz)}<span class="ni-ic">${icon(h.ic || NIMG_IC[h.cat] || 'newspaper')}</span>${c2 ? crest(c2, sz*.8) : ''}`;
  const conf = (h.cat==='title') ? `<i class="ni-conf"></i>` : '';
  return `<div class="nimg c-${h.cat} ${big?'big':''}" style="${bg}"><i class="ni-rays"></i><i class="ni-grass"></i>${conf}<div class="ni-mid">${mid}</div><span class="ni-tag">${({transfer:'Mercado', title:'Título', lead:'Tabela', award:'Prêmio', coach:'Técnicos', cup:'Copas', injury:'Departamento médico', club:'Clubes', result:'Rodada'})[h.cat]||'Notícia'}</span></div>`;
}
function newsTicker(d){
  const L = wnews(d).slice(0, 8);
  if(!L.length) return `<div class="ntick empty" id="ntick"><div class="nt-h">${icon('newspaper')}<b>Jornal da Bola</b></div><p>As manchetes do futebol aparecem aqui ao longo da temporada.</p></div>`;
  return `<div class="ntick" id="ntick"><div class="nt-h">${icon('newspaper')}<b>Jornal da Bola</b><button class="nt-all" data-go="news">Ver todas</button></div>
    <div class="nt-view"><div class="nt-track">${L.map((h,i)=>`<button class="nt-item" data-n="${h.id}">${newsImg(d, h)}<span class="nt-txt"><small>${(f=>`${f.dd} ${f.mm}`)(fmtDate(d, h.date))}</small><b>${esc(h.title)}</b></span></button>`).join('')}</div></div>
    <div class="nt-dots">${L.map((_,i)=>`<i class="${i?'':'on'}"></i>`).join('')}</div></div>`;
}
function bindTicker(d){
  const el = document.getElementById('ntick'); if(!el) return;
  const tr = el.querySelector('.nt-track'), dots = el.querySelectorAll('.nt-dots i');
  el.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{ const h = wnews(d).find(x=>x.id===b.dataset.n); if(h) newsSheet(d, h); });
  const all = el.querySelector('.nt-all'); if(all) all.onclick = e=>{ e.stopPropagation(); go('news'); };
  if(!tr) return;
  const n = tr.children.length; let i = 0, sx = null;
  const show = k=>{ i = (k + n) % n; tr.style.transform = `translateX(${-i*100}%)`; dots.forEach((x,j)=>x.classList.toggle('on', j===i)); };
  clearInterval(window._ntT); window._ntT = setInterval(()=>{ if(!document.body.contains(tr)){ clearInterval(window._ntT); return; } show(i+1); }, 5200);
  tr.addEventListener('touchstart', e=>{ sx = e.touches[0].clientX; }, {passive:true});
  tr.addEventListener('touchend', e=>{ if(sx==null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if(Math.abs(dx) > 40){ show(i + (dx<0?1:-1)); clearInterval(window._ntT); } }, {passive:true});
}
function newsSheet(d, h){
  const f = fmtDate(d, h.date);
  sheet(`<div class="nsheet">${newsImg(d, h, true)}
      <div class="ns-meta">${icon('newspaper')} Jornal da Bola • ${f.dd} ${f.mm} ${h.s}</div>
      <h3 class="ns-t">${esc(h.title)}</h3>
      ${(h.body||[h.title]).map(p=>`<p>${esc(p)}</p>`).join('')}
      <button class="btn-ghost" style="width:100%;margin-top:12px" data-close>Fechar</button></div>`,
    (bg, close)=>{ bg.querySelector('[data-close]').onclick = close; });
}
/* arquivo de notícias: só as manchetes */
SCREENS.news = () => {
  const d = draft, L = wnews(d);
  return { title:'Jornal da Bola', cls:'gridlist',
    html: L.length ? `<div class="narch">${L.map(h=>`<button class="na-it" data-n="${h.id}">${newsImg(d, h)}<span><small>${(f=>`${f.dd} ${f.mm} ${h.s}`)(fmtDate(d, h.date))}</small><b>${esc(h.title)}</b></span></button>`).join('')}</div>`
      : '<p class="empty">Ainda não há manchetes nesta temporada.</p>',
    mount(){ $$('[data-n]').forEach(b=>b.onclick=()=>{ const h = L.find(x=>x.id===b.dataset.n); if(h) newsSheet(d, h); }); } };
};

/* ---------- tela inicial do treinador: tudo à vista ---------- */
function coachHub(){
  const d = draft, c = myTeam(d), w = d.w;
  if(w.fired) return SCREENS.fired();
  const pos = w.round ? myPos(d)+'º' : '—', injured = w.squad.filter(p=>p.inj || p.susp).length;
  const F = (w.form||[]).slice(-5), C = w.coach||{};
  const tiles = [
    ['squad','users','Elenco', injured ? String(injured) : ''],
    ['lineup','layout-grid','Escalação', ''],
    ['market', banned(d)?'ban':'arrow-left-right','Mercado', w.window ? '•' : ''],
    ['inbox','mail','Mensagens', unread(d) ? String(unread(d)) : ''],
    ['training','dumbbell','Treinos', ''],
    ['comps','trophy','Competições', ''],
    ['board','landmark','Diretoria', ''],
    ['finance','piggy-bank','Finanças', ''],
    ['youth','graduation-cap','Base', ''],
    ['staff','briefcase','Comissão', ''],
    ['sponsors','handshake','Patrocínio', ''],
    ['coach','id-card','Treinador', ''],
    ...(w.nt ? [['nt','globe','Seleção','']] : []),
    ['awardsHist','medal','Prêmios', ''],
    ['calendar','calendar-days','Agenda', ''],
    ['news','newspaper','Jornal', ''],
    ['visual','sparkles','Visual', '']
  ].slice(0, 16);
  const holes = lineupHoles(d).length;
  return {
    title:'Carreira • Treinador', cls:'hubscr v36',
    html:`
      ${calCarousel(d)}
      <div class="h36-st">
        <button class="h36-club" data-go="club">${crest(c,34)}<span><b>${esc(c.name)}</b><small>${esc(w.league.name)} • ${pos}</small></span></button>
        <div class="h36-form"><span class="fdots">${F.length ? F.map(v=>`<i class="${v===3?'w':v===1?'e':'l'}">${v===3?'V':v===1?'E':'D'}</i>`).join('') : '<em>sem jogos</em>'}</span><small>${C.j ? Math.round((C.v*3+(C.e||0))/(C.j*3)*100)+'% aproveit.' : 'início de temporada'}</small></div>
        <div class="h36-mt">${miniMeter('',w.meters.elenco,'smile')}${miniMeter('',w.meters.torcida,'megaphone')}${miniMeter('',w.meters.diretoria,'landmark')}</div>
      </div>
      ${newsTicker(d)}
      <div class="h36-grid">${tiles.map(([id,ic,t,b])=>`<button class="h36-t ${id==='lineup'&&holes?'alert':''}" data-go="${id}">${(id==='lineup'&&holes) ? `<span class="badge red">${holes}</span>` : b ? `<span class="badge">${b}</span>` : ''}<span class="h36-i">${icon(ic)}</span><b>${t}</b></button>`).join('')}</div>`,
    mount(){ bindHub(d); bindTicker(d); }
  };
}
/* o modo jogador também ganha o jornal e o calendário novo */
{ const _ph = playerHub; playerHub = function(){ const r = _ph(); r.html = r.html.replace('<div class="hubgrid">', newsTicker(draft) + '<div class="hubgrid">'); const m = r.mount; r.mount = function(){ m && m(); bindTicker(draft); }; return r; }; }

/* ---------- mensagens: caixa de entrada e carta completa ---------- */
const MSG_CAT = {offer:['Proposta','c-copa'], loanOffer:['Empréstimo','c-copa'], job:['Emprego','c-cont'], cjob:['Contrato','c-cont'], ntjob:['Seleção','c-nt'],
  staffRaise:['Comissão','c-super'], staffOffer:['Comissão','c-super'], minutes:['Elenco','c-liga'], position:['Elenco','c-liga'], sale:['Elenco','c-liga'], loanReq:['Elenco','c-liga'],
  renew:['Contrato','c-cont'], loanopt:['Empréstimo','c-copa'], info:['Aviso','c-window']};
function msgSender(d, m){
  const p = m.pid ? (pById(d, m.pid) || (d.w.market||[]).find(x=>x.id===m.pid)) : null;
  const cl = m.club ? (typeof m.club==='string' ? (club(m.club) || clubByName(d, m.club)) : null) : clubByName(d, m.from||'');
  if(p && !/offer|loanOffer/.test(m.kind)) return {html:`<span class="mav">${avatar(lookFor(p),'jogador',myTeam(d))}</span>`, role:`${p.pos} • ${p.age} anos`, p, cl};
  if(cl) return {html:`<span class="mav crest">${crest(cl, 34)}</span>`, role:`${cl.league||'Clube'}`, p, cl};
  return {html:`<span class="mav ic">${icon(m.icon||'mail')}</span>`, role: m.tag || '', p, cl};
}
function msgExtra(d, m, S){
  const p = S.p, cl = S.cl, w = d.w, rows = [];
  if(p){ rows.push(['Jogador', esc(p.name)], ['Posição', `${p.pos} • ${p.ovr} de geral`], ['Idade', `${p.age} anos`], ['Valor de mercado', moneyM(pValue(p))]);
    if(p.ctr) rows.push(['Contrato até', ctrEnd(d, p.ctr)], ['Salário', `${moneyM(p.ctr.wage)}/mês`]);
    if(p.apps!=null) rows.push(['Jogos na temporada', String(p.apps||0)]); }
  if(m.amount && /offer|staff/.test(m.kind)) rows.push([m.kind==='offer' ? 'Valor oferecido' : 'Valor pedido', `<b>${moneyM(m.amount)}${/staff/.test(m.kind) ? '/mês' : ''}</b>`]);
  if(m.share) rows.push(['Salário pago por eles', `${m.share}%`]);
  if(m.kind==='job' && cl) rows.push(['Clube', esc(cl.name)], ['Liga', esc(cl.league||'')], ['Tamanho', stars(cl.rep)], ['Estilo de jogo', esc((COACH_STYLES.find(s=>s.id===clubStyle(cl.id))||{}).name||'')]);
  if(/staff/.test(m.kind)){ const s = (w.staff||{})[m.role]; if(s) rows.push(['Funcionário', esc(s.name)], ['Nível', '★'.repeat(s.lvl)], ['Salário atual', `${moneyM(s.sal)}/mês`]); }
  return rows.length ? `<div class="mx-card">${rows.map(([k,v])=>`<div><small>${k}</small><span>${v}</span></div>`).join('')}</div>` : '';
}
function msgGreeting(d, m){ const nm = (d.profile.name||'').split(' ')[0];
  return /minutes|position|sale|loanReq/.test(m.kind) ? `Professor ${esc(nm)},` : /offer|loanOffer|job|ntjob/.test(m.kind) ? `Prezado ${esc(d.profile.name)},` : `Olá, ${esc(nm)},`; }
function msgSign(d, m, S){
  if(S.p && !/offer|loanOffer/.test(m.kind)) return `${esc(S.p.name)}<small>${S.p.pos} • ${esc(myTeam(d).name)}</small>`;
  if(S.cl) return `${esc(presidentOf(d, S.cl.name))}<small>Presidente • ${esc(S.cl.name)}</small>`;
  return `${esc(m.from||'')}<small>${esc(m.tag||'')}</small>`;
}
const MSG_MORE = {
  minutes: ['Tenho me dedicado nos treinos e acredito que posso ajudar o time dentro de campo. Fico no aguardo de uma resposta sua.', 'Sei que a concorrência é grande, mas preciso de ritmo de jogo para manter meu nível. Conto com a sua compreensão.'],
  position: ['Na minha posição de origem eu rendo bem mais, e acho que o time também ganharia com isso.', 'Estou à disposição, mas gostaria de conversar sobre a minha função na equipe.'],
  sale: ['Agradeço tudo o que o clube fez por mim, mas sinto que é hora de buscar um novo desafio. Peço que considere a minha saída.', 'Não é nada pessoal. Só acredito que um recomeço em outro lugar faria bem para a minha carreira.'],
  loanReq: ['Um empréstimo me daria minutos e experiência. Volto mais preparado para ajudar o clube.', 'Já conversei com meu empresário e há clubes interessados em me dar oportunidade.'],
  offer: ['Acreditamos que a proposta é justa para ambas as partes e ficamos à disposição para negociar os detalhes.', 'Nossa diretoria acompanha o atleta há algum tempo e tem pressa para fechar o negócio.'],
  loanOffer: ['O atleta teria sequência de jogos conosco e voltaria valorizado ao seu clube.', 'Podemos discutir duração, taxa e uma eventual opção de compra.'],
  job: ['Gostaríamos de marcar uma conversa para apresentar o projeto e as condições contratuais.', 'Acreditamos que o seu trabalho combina com a filosofia do nosso clube.'],
  staffRaise: ['Tenho orgulho do trabalho que fazemos aqui e quero continuar. Só peço que o meu salário reflita a minha contribuição.'],
  staffOffer: ['Gosto muito de trabalhar aqui, mas preciso pensar no meu futuro. A decisão está nas suas mãos.']
};
function msgSheet(d, m){
  const S = msgSender(d, m), f = fmtDate(d, m.date), cat = MSG_CAT[m.kind] || ['Mensagem','c-window'];
  const more = MSG_MORE[m.kind] ? MSG_MORE[m.kind][hashId(String(m.id)) % MSG_MORE[m.kind].length] : '';
  const body = String(m.text||'').split(/\n+/).map(x=>`<p>${x}</p>`).join('') + (more ? `<p>${more}</p>` : '');
  sheet(`<div class="mletter ${cat[1]}">
      <div class="ml-h">${S.html}<div class="ml-from"><b>${esc(m.from||'')}</b><small>${esc(S.role)}</small></div><span class="ml-d">${f.dd} ${f.mm}<br>${m.s}</span></div>
      <div class="ml-subj"><span class="ml-cat">${cat[0]}</span><b>${esc(m.tag||'Mensagem')}</b></div>
      <div class="ml-body"><p class="ml-gr">${msgGreeting(d, m)}</p>${body}${msgExtra(d, m, S)}<p class="ml-sig">Atenciosamente,<br><b>${msgSign(d, m, S)}</b></p></div>
      ${m.done ? `<div class="ml-done">${icon('check')} ${esc(m.done)}</div>` : (m.opts||[]).length ? `<div class="ml-opts">${m.opts.map((o,i)=>`<button class="${i===0?'btn-next':'btn-ghost'}" data-o="${i}">${esc(o)}</button>`).join('')}</div>` : ''}
      <button class="btn-ghost ml-close" data-close>Fechar</button></div>`,
    (bg, close)=>{ bg.querySelector('[data-close]').onclick = close;
      bg.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{ close(); answerMsg(d, m, +b.dataset.o); }); }, 'msheet');
}
SCREENS.inbox = () => {
  const d = draft, list = inbox(d);
  const row = m => { const S = msgSender(d, m), f = fmtDate(d, m.date), cat = MSG_CAT[m.kind] || ['Mensagem','c-window'];
    const pv = String(m.text||'').replace(/<[^>]+>/g,'').slice(0, 90);
    return `<button class="mrow ${cat[1]} ${m.read?'':'unread'} ${m.done?'done':''} ${(!m.done && (m.opts||[]).length)?'act':''}" data-m="${m.id}">${S.html}
      <span class="mr-t"><span class="mr-top"><b>${esc(m.from||'')}</b><small>${f.dd} ${f.mm}</small></span><span class="mr-s"><i class="ml-cat">${cat[0]}</i>${esc(m.tag||'')}</span><small class="mr-p">${esc(pv)}${pv.length>=90?'…':''}</small></span>
      ${(!m.done && (m.opts||[]).length) ? `<span class="mr-dot">${icon('chevron-right')}</span>` : ''}</button>`; };
  const open = list.filter(m=>!m.done && (m.opts||[]).length), rest = list.filter(m=>!open.includes(m));
  return { title:'Mensagens', cls:'gridlist',
    html: list.length ? `${open.length ? `<div class="mgrp">Aguardando sua resposta (${open.length})</div>${open.map(row).join('')}` : ''}${rest.length ? `<div class="mgrp">Caixa de entrada</div>${rest.map(row).join('')}` : ''}`
      : '<p class="empty">Nenhuma mensagem por enquanto.</p>',
    mount(){ $$('[data-m]').forEach(b=>b.onclick=()=>{ const m = list.find(x=>x.id===b.dataset.m); if(!m) return; m.read = true; b.classList.remove('unread'); save(); msgSheet(d, m); }); } };
};
