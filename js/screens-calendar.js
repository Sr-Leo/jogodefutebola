/* =========================================================
   CALENDÁRIO COMPLETO • ESPAÇO DO TREINADOR • TROFÉUS
   ========================================================= */

/* ---------------- CALENDÁRIO COMPLETO ---------------- */
SCREENS.calendar = () => {
  const d = draft, w = d.w, L = w.league;
  d._cal = ['agenda','tabela','copas'].includes(d._cal) ? d._cal : 'agenda'; d._cf = d._cf || 'all';
  const tabs = `<div class="seg s3" id="cs">
    <button data-v="agenda" class="${d._cal==='agenda'?'sel':''}">${icon('calendar-days')} Agenda</button>
    <button data-v="tabela" class="${d._cal==='tabela'?'sel':''}">${icon('shield')} Classificação</button>
    <button data-v="copas" class="${d._cal==='copas'?'sel':''}">${icon('award')} Copas</button></div>`;
  let body = '';
  if(d._cal==='agenda'){
    const kindOf = e => e.comp==='liga' ? 'liga' : e.comp==='est' ? 'est' : e.comp ? (cupOf(d,e.comp)||{}).kind : null;
    const F = {all:()=>true, liga:e=>e.comp==='liga', copa:e=>kindOf(e)==='copa'||kindOf(e)==='super'||kindOf(e)==='quad', cont:e=>kindOf(e)==='cont', draw:e=>e.type==='draw', award:e=>e.type==='awards'||e.type==='gala'};
    const chips = [['all','Todos'],['liga','Liga'],['copa','Copas'],...(myComps(d).some(c=>c.kind==='cont')?[['cont','Continental']]:[]),['draw','Sorteios'],['award','Premiações']];
    let lastM = -1;
    const rows = w.cal.filter(e=>calShown(d,e)).filter(F[d._cf]||F.all).map(e=>{
      const f = fmtDate(d, e.day), I = evInfo(d, e); let head = '';
      if(f.m!==lastM){ lastM = f.m; head = `<div class="mhead">${MONTHS_FULL[f.m]} ${w.season}</div>`; }
      const right = I.H ? `<div class="agm">${crest(I.H,20)}<b>${esc(I.H.short)}</b><span>${I.res?resTxt(I.res):'x'}</span><b>${esc(I.A.short)}</b>${crest(I.A,20)}</div>`
                        : `<span class="agt">${esc(I.text||'')}</span>`;
      const st = e.done ? 'done' : e.id===w.ci ? 'next' : '';
      return head + `<button class="agrow ${st} ${evCls(d,e)}" data-e="${e.id}">
        <div class="agd"><b>${f.dd}</b><small>${f.wd}</small></div>
        <div class="agi">${icon(I.icon)}</div>
        <div class="agx"><small>${esc(I.comp)}</small><b>${esc(I.title)}</b></div>${right}</button>`;
    }).join('');
    if(d._cm==null) d._cm = dateOf(w.season, w.date||0).getMonth();
    body = monthGrid(d, d._cm) + `<div class="sec-title">Agenda</div><div class="chips" id="cf" data-title="Mostrar na agenda" style="margin-bottom:8px">${chips.map(([k,v])=>`<button class="chip ${d._cf===k?'sel':''}" data-v="${k}">${v}</button>`).join('')}</div>
      <div class="agenda">${rows || '<p class="empty">Nenhum evento.</p>'}</div>`;
  } else if(d._cal==='tabela'){
    const st = standings(d);
    body = `<div class="muted" style="margin-bottom:8px">${esc(L.name)} • ${w.season}</div>${tableHTML(d, st, p=>zoneOf(L,p))}${zoneLegend(defOf(L).zones||[])}`;
  } else {
    const cups = myComps(d);
    body = cups.map(c=>{ const B = compBodyHTML(d, c); return `<div class="cupc">${B.left}</div>`; }).join('') || '<p class="empty">Nenhuma copa nesta temporada.</p>';
  }
  return {
    title:'Calendário', cls:'calscr',
    html: tabs + body,
    footer: `<button class="btn-next" id="seg2">${seasonOver(d)?'Encerrar temporada':'Seguir'} ›</button>`,
    mount(){
      $$('#cs button').forEach(b=>b.onclick=()=>{ d._cal=b.dataset.v; refresh(); });
      bindChips('#cf', v=>{ d._cf=v; refresh(); });
      const mg = (k)=>{ d._cm = clamp(d._cm + k, 0, 11); refresh(); };
      if($('#mgp')){ $('#mgp').onclick=()=>mg(-1); $('#mgn').onclick=()=>mg(1); }
      $$('.mg-d[data-ev]').forEach(b=>b.onclick=()=>{ const r = $(`.agrow[data-e="${b.dataset.ev}"]`); if(r){ r.scrollIntoView({behavior:'smooth', block:'center'}); r.classList.add('ping'); setTimeout(()=>r.classList.remove('ping'), 1400); } });
      $('#seg2').onclick = ()=> doAdvance(d);
      $$('.agrow').forEach(b=>b.onclick=()=>{
        const e = w.cal[+b.dataset.e];
        if(e.type==='match' && e.comp==='liga'){ const res = L.results[e.r];
          sheet(`<h3>RODADA ${e.r+1}</h3>${L.fixtures[e.r].map((g,i)=>{ const H=teamOf(d,g[0]),A=teamOf(d,g[1]); return `<div class="pair ${g.includes(d.clubId)?'me':''}">${crest(H,22)}<span>${esc(H.name)}</span><i>${res&&res[i]?res[i].join(' x '):'x'}</i><span>${esc(A.name)}</span>${crest(A,22)}</div>`; }).join('')}`); }
        else if(e.comp && e.comp!=='est' && cupOf(d,e.comp) && cupOf(d,e.comp).stages[e.st].drawn) sheet(e.type==='draw' ? drawHTML(d,cupOf(d,e.comp),e.st) : cupRoundHTML(d,cupOf(d,e.comp),e.st,e.md), (bg,close)=>{ const x=bg.querySelector('[data-close]'); if(x) x.onclick=close; });
        else if(e.comp) toast('O sorteio ainda não aconteceu');
      });
    }
  };
};

/* ---------------- TROFÉUS (desenhos) ---------------- */
function trophySVG(comp, size=54){
  const cols = {liga:['#e7c25a','#a8812a'], copa:['#dfe3e8','#9aa3ad'], cont:['#7fb3ff','#c9a24a'], award:['#e7c25a','#a8812a']}[comp] || ['#e7c25a','#a8812a'];
  if(comp==='award') return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><path d="M22 4h8l6 18h-8z" fill="#3b82f6"/><path d="M42 4h-8l-6 18h8z" fill="#ef4444"/><circle cx="32" cy="40" r="17" fill="${cols[0]}" stroke="${cols[1]}" stroke-width="3"/><path d="M32 30l3 7 7 .5-5.5 4.5 2 7L32 45l-6.5 4 2-7L22 37.5l7-.5z" fill="${cols[1]}"/></svg>`;
  if(comp==='cont') return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="58" rx="15" ry="3.5" fill="#1f2937"/><rect x="22" y="48" width="20" height="9" rx="2" fill="#374151"/><path d="M27 48c0-7 2-10 5-12 3 2 5 5 5 12z" fill="${cols[1]}"/><circle cx="32" cy="22" r="15" fill="${cols[0]}" stroke="${cols[1]}" stroke-width="2.5"/><path d="M17 22h30M32 7c-6 5-6 25 0 30M32 7c6 5 6 25 0 30" stroke="${cols[1]}" stroke-width="1.6" fill="none"/></svg>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="58" rx="15" ry="3.5" fill="#1f2937"/><rect x="21" y="48" width="22" height="9" rx="2" fill="#374151"/>
    <path d="M28 48h8l-1-9h-6z" fill="${cols[1]}"/><path d="M16 8h32v8c0 13-7 22-16 23-9-1-16-10-16-23z" fill="${cols[0]}" stroke="${cols[1]}" stroke-width="2"/>
    <path d="M16 12H9c0 9 4 14 10 15M48 12h7c0 9-4 14-10 15" stroke="${cols[0]}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    ${comp==='liga'?`<path d="M32 15l2.4 5 5.4.6-4 3.6 1.1 5.4L32 27l-4.9 2.6 1.1-5.4-4-3.6 5.4-.6z" fill="${cols[1]}"/>`:`<rect x="26" y="16" width="12" height="10" rx="2" fill="${cols[1]}" opacity=".6"/>`}</svg>`;
}
const COMP_LABEL = {liga:'Ligas', copa:'Copas nacionais', cont:'Continentais', super:'Supercopas', est:'Estaduais', award:'Prêmios individuais'};

/* ---------------- ESPAÇO DO TREINADOR ---------------- */
function coachLicense(d){ const C = d.w.coach, t = (d.w.trophies||[]).length; return t>=3 || C.j>=100 ? 'PRO' : C.j>=40 || t>=1 ? 'A' : 'B'; }
SCREENS.coach = () => {
  const d = draft, w = d.w, C = w.coach, c = myTeam(d), n = nation(d.profile.nat);
  d._ct = ['carteira','historico','trofeus','clube'].includes(d._ct) ? d._ct : 'carteira';
  const tabs = `<div class="seg s4" id="ct">${[['carteira','id-card','Carteirinha'],['historico','calendar-clock','Histórico'],['trofeus','trophy','Troféus'],['clube','shield','Clube']].map(([k,i,t])=>`<button data-v="${k}" class="${d._ct===k?'sel':''}">${icon(i)} ${t}</button>`).join('')}</div>`;
  const tro = w.trophies || [];
  const ap = C.j ? Math.round((C.v*3+C.e)/(C.j*3)*100) : 0;
  let body = '';
  if(d._ct==='carteira'){
    const style = COACH_STYLES.find(s=>s.id===d.profile.style) || COACH_STYLES[0];
    const lic = coachLicense(d), titles = tro.filter(x=>x.comp!=='award').length, tot = Math.max(1, C.j);
    const fld = (ic, k, v) => `<div class="idfl">${icon(ic)}<div><small>${k}</small><b>${v}</b></div></div>`;
    body = `<div class="idwrap"><div class="idcard">
        <span class="tape a"></span><span class="tape b"></span>
        <div class="idh">${icon('shield-check')}<div class="idht"><b>Credencial de técnico</b><small>Federação de Futebol • Nº ${C.reg}</small></div><span class="lic"><small>Licença</small>${lic}</span></div>
        <div class="idb">
          <div class="idp">${avatar(d.look,'treinador',c)}</div>
          <div class="idn"><small>Nome</small><b class="idname">${esc(d.profile.name)}</b>
            <div class="idclub">${crest(c,34)}<div><small>Clube atual</small><b>${esc(c.name)}${d.level==='base'?' (Sub-20)':''}</b></div></div>
            ${w.nt?`<div class="idclub nt"><span class="flg">${nation(w.nt.code)[2]}</span><div><small>Seleção</small><b>${esc(nation(w.nt.code)[1])}</b></div></div>`:''}
          </div>
        </div>
        <div class="idf">${fld('flag','Nacionalidade',`${n[2]} ${n[1]}`)}${fld('calendar-days','Idade',`${d.profile.age} anos`)}${fld(style.icon||'target','Estilo',style.name)}${fld('clock','Desde',C.since)}</div>
        <div class="idfoot"><span class="bc">${'<i></i>'.repeat(30)}</span><small>${esc(d.profile.name.toUpperCase())} • ${C.reg}</small></div>
      </div></div>
      <div class="sec-title">Números da carreira</div>
      <div class="card cstats">
        <div class="ring" style="--p:${ap}"><b>${ap}%</b><small>aproveit.</small></div>
        <div class="cst">
          <div class="vedbar"><i class="v" style="flex:${C.v||0}"></i><i class="e" style="flex:${C.e||0}"></i><i class="d" style="flex:${C.dr||0}"></i>${C.j?'':'<span>Nenhum jogo ainda</span>'}</div>
          <div class="ced"><span><i class="v"></i>${C.v} vitórias</span><span><i class="e"></i>${C.e} empates</span><span><i class="d"></i>${C.dr} derrotas</span></div>
        </div>
      </div>
      <div class="cnums">
        <div><small>Jogos</small><b>${C.j}</b></div><div><small>Gols pró</small><b>${C.gf}</b></div><div><small>Gols contra</small><b>${C.gc}</b></div>
        <div><small>Saldo</small><b>${C.gf-C.gc>0?'+':''}${C.gf-C.gc}</b></div><div><small>Média de gols</small><b>${(C.gf/tot).toFixed(1).replace('.',',')}</b></div><div><small>Títulos</small><b>${titles}</b></div>
      </div>`;
  } else if(d._ct==='historico'){
    const H = w.history.concat([{season:w.season, club:d.clubId, level:d.level, pos: w.round?myPos(d):'—', copa: natCupOf(d) ? cupStage(d,natCupOf(d)) : '—', cont: contCupOf(d) ? `${contCupOf(d).name.replace('Copa ','')}: ${cupStage(d,contCupOf(d))}` : '—', cur:true}]);
    body = `<div class="tbl"><div class="th h6"><span>Ano</span><span>Clube</span><span>Liga</span><span>Copa</span><span>Contin.</span></div>
      ${H.map(h=>{ const cl = teamOf(d,h.club||d.clubId) || c; return `<div class="tr h6 ${h.cur?'me':''}"><span>${h.season}${h.cur?'*':''}</span><span class="tn">${crest(cl,18)} ${esc(cl.short)}${h.level==='base'?' Sub-20':''}</span><span>${h.pos}${typeof h.pos==='number'?'º':''}</span><span>${esc(h.copa||'—')}</span><span>${esc(h.cont||'—')}</span></div>`; }).join('')}</div>
      <p class="hint">* temporada em andamento</p>
      ${(C.awards||[]).length?`<div class="sec-title">PRÊMIOS INDIVIDUAIS</div>${C.awards.map(a=>`<div class="news"><span class="ni">${icon('medal')}</span><div><p><b>${esc(a.name)}</b> ${a.season}</p></div></div>`).join('')}`:''}`;
  } else if(d._ct==='trofeus'){
    // galeria por ano: escolha o ano e a estante mostra os troféus daquela temporada
    const years = []; for(let y=w.season; y>=(C.since||w.season); y--) years.push(y);
    tro.forEach(x=>{ if(!years.includes(x.season)) years.push(x.season); }); years.sort((a,b)=>b-a);
    const withT = years.filter(y=>tro.some(x=>x.season===y));
    d._ty = years.includes(d._ty) ? d._ty : (withT[0] || years[0]);
    const list = tro.filter(x=>x.season===d._ty), kinds = ['liga','copa','cont','super','est','award'];
    body = `<div class="card trysel"><div class="mh2">${icon('calendar-days')}<div><b>Galeria de troféus</b><small>${tro.filter(x=>x.comp!=='award').length} títulos e ${tro.filter(x=>x.comp==='award').length} prêmios na carreira</small></div></div>
        <div class="chips yrs" id="ty" data-title="Escolher ano">${years.map(y=>{ const n = tro.filter(x=>x.season===y).length; return `<button class="chip ${d._ty===y?'sel':''}" data-v="${y}">${y}${n?` <b class="cnt">${n}</b>`:''}</button>`; }).join('')}</div></div>
      <div class="sec-title">TEMPORADA ${d._ty}</div>
      ${list.length ? `<div class="shelf yearshelf"><div class="shi">${list.map(x=>{ const cl = teamOf(d,x.club)||club(x.club), k = kinds.includes(x.comp) ? x.comp : 'copa';
          return `<div class="tro pop">${trophySVG(k, undefined, x.name)}<b>${esc(x.name)}</b><small>${esc(COMP_LABEL[k]||'')} • ${esc(cl?cl.short:'')}</small></div>`; }).join('')}</div></div>`
        : `<div class="shelf"><div class="shi"><div class="tro empty">${trophySVG('liga',40)}<small>Nenhum troféu em ${d._ty}</small></div></div></div>`}
      <div class="sec-title">TOTAL NA CARREIRA</div>
      <div class="cnums">${kinds.map(k=>`<div><small>${COMP_LABEL[k]}</small><b>${tro.filter(x=>x.comp===k).length}</b></div>`).join('')}</div>`;
  } else {
    body = clubRoomHTML(d, d.clubId);
  }
  const quit = d.mode==='treinador' && !d.w.fired ? `<button class="btn-ghost danger" id="resign" style="width:100%;margin-top:16px">${icon('user-x')} Pedir demissão do ${esc(myTeam(d).name)}</button>` : '';
  return { title:'Treinador', cls:'coachscr', html: tabs + body + quit,
    mount(){ $$('#ct button').forEach(b=>b.onclick=()=>{ d._ct=b.dataset.v; refresh(); }); bindChips('#ty', v=>{ d._ty = +v; refresh(); }); const r = $('#resign'); if(r) r.onclick = ()=>resignJob(d); } };
};
function clubRoomHTML(d, id){
  const t = teamOf(d,id) || club(id), h = clubHistory(d, id), mine = ((d.w.clubTro||{})[id]||[]);
  const cnt = k => h[k] + mine.filter(x=>x.comp===k).length;
  return `<div class="clubroom">
    <div class="crh">${crest(t,64)}<div><h2>${esc(t.name)}</h2><small>${t.flag||''} ${esc(t.lk && LEAGUE_DEFS[t.lk] ? LEAGUE_DEFS[t.lk].name : t.league||d.w.league.name)} • ${stars(t.rep)}</small></div></div>
    <div class="sec-title">SALA DE TROFÉUS DO CLUBE</div>
    <div class="crg">${['liga','copa','cont'].map(k=>`<div class="crt">${trophySVG(k,60)}<b>${cnt(k)}×</b><small>${COMP_LABEL[k].replace(' nacionais','')}</small></div>`).join('')}</div>
    <div class="sec-title">CONQUISTAS NA SUA GESTÃO</div>
    ${mine.length ? mine.map(x=>`<div class="news"><span class="ni">${icon('trophy')}</span><div><p><b>${esc(x.name)}</b> ${x.season}</p></div></div>`).join('') : '<p class="empty">Ainda nenhuma. A primeira taça está por vir!</p>'}
  </div>`;
}
SCREENS.club = () => { draft._ct = 'clube'; const s = SCREENS.coach(); s.title = 'Clube'; return s; };

/* ---------------- COMPETIÇÕES: tabelas, grupos, chaves e estatísticas ---------------- */
function csMigrate(d){   // saves antigos: a artilharia da liga ficava em 'liga'; vai para a liga dos clubes que marcaram
  const w = d.w, C = w.cs || {}; if(!C.liga) return;
  const cnt = {}; Object.values(C.liga).forEach(s=>{ const k = Object.keys(w.leagues||{}).find(k=>w.leagues[k].teams.some(t=>t.id===s.t)); if(k) cnt[k] = (cnt[k]||0) + 1; });
  const k = Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0] || w.lk, dst = C['L:'+k] = C['L:'+k] || {};
  Object.entries(C.liga).forEach(([id, s])=>{ if(!dst[id]) dst[id] = s; }); delete C.liga;
}
function scorersOf(d, comp){ csMigrate(d); if(comp==='liga') comp = 'L:' + d.w.lk; return Object.values((d.w.cs||{})[comp]||{}).sort((a,b)=>b.g-a.g || a.n.localeCompare(b.n)); }
/* assistências e jogos sem sofrer gol (goleiros) da liga, a partir dos números da temporada */
function leagueStatList(d, key, stat){
  const w = d.w, NS = (w.ns||{})['L:'+key] || {}, out = [];
  Object.entries(NS).forEach(([k, s])=>{ const i = k.indexOf('|'), t = k.slice(0, i), n = k.slice(i+1);
    let pos = s.pos; if(!pos){ const r = (rosterOf(d, teamOf(d, t)) || []).find(p=>p.n===n); pos = r ? r.pos : ''; }
    if(stat==='cs' && pos!=='GOL') return; const v = s[stat==='cs' ? 'cs' : 'a'] || 0; if(v > 0) out.push({n, t, v, j:s.j}); });
  return out.sort((a,b)=>b.v-a.v || a.j-b.j).slice(0, 10);
}
function statTableHTML(d, key, stat){
  const list = leagueStatList(d, key, stat), lab = stat==='cs' ? 'Sem sofrer' : 'Assist.';
  if(!list.length) return `<p class="empty">${stat==='cs' ? 'Nenhum goleiro passou um jogo sem sofrer gol ainda.' : 'Nenhuma assistência ainda.'}</p>`;
  return `<div class="tbl"><div class="th sc4"><span>#</span><span>Jogador</span><span>Time</span><span>${lab}</span></div>
    ${list.map((s,i)=>{ const t = teamOf(d, s.t) || {short:'?'}; return `<div class="tr sc4 ${s.t===d.clubId?'me':''}"><span>${i+1}</span><span class="tn">${esc(s.n)}</span><span class="tn">${t.c1?crest(t,16):''} ${esc(t.short)}</span><span><b>${s.v}</b></span></div>`; }).join('')}</div>`;
}
const statTabs = (d, key) => `<div class="sec-title">ASSISTÊNCIAS</div>${statTableHTML(d, key, 'a')}<div class="sec-title">GOLEIROS • JOGOS SEM SOFRER GOL</div>${statTableHTML(d, key, 'cs')}`;
function leagueForm(d){
  const L = d.w.league, out = [];
  L.results.forEach((res,r)=>{ if(!res) return; const fx = myFixture(d,r), sc = res[fx.i]; if(!sc) return;
    const gf = fx.home?sc[0]:sc[1], ga = fx.home?sc[1]:sc[0]; out.push(gf>ga?'V':gf<ga?'D':'E'); });
  return out;
}
function scorersHTML(d, comp){
  const list = scorersOf(d, comp).slice(0, 10);
  if(!list.length) return '<p class="empty">Nenhum gol marcado ainda.</p>';
  return `<div class="tbl"><div class="th sc4"><span>#</span><span>Jogador</span><span>Time</span><span>Gols</span></div>
    ${list.map((s,i)=>{ const t = teamOf(d, s.t) || {short:'?'}; const me = s.t===d.clubId;
      return `<div class="tr sc4 ${me?'me':''}"><span>${i+1}</span><span class="tn">${esc(s.n)}</span><span class="tn">${t.c1?crest(t,16):''} ${esc(t.short)}</span><span><b>${s.g}</b></span></div>`; }).join('')}</div>`;
}
function highlightsHTML(d, rows, games, goals){
  const by = (f, best) => rows.slice().sort((a,b)=>best(f(a),f(b)))[0];
  const att = by(r=>r.gp, (a,b)=>b-a), def = by(r=>r.gc, (a,b)=>a-b), win = by(r=>r.v, (a,b)=>b-a);
  const box = (ic, label, r, val) => `<div class="hl">${icon(ic)}<div><small>${label}</small><b>${esc(r.t.name)}</b></div><span>${val}</span></div>`;
  return `<div class="hls">
    ${box('flame','Melhor ataque', att, att.gp+' gols')}
    ${box('shield','Melhor defesa', def, def.gc+' sofridos')}
    ${box('trophy','Mais vitórias', win, win.v+' vitórias')}
    <div class="hl">${icon('ball')}<div><small>Média de gols</small><b>${games?(goals/games).toFixed(2).replace('.',','):'0'} por jogo</b></div><span>${goals} gols</span></div>
  </div>`;
}
/* tabela com as zonas reais (Libertadores, Sul-Americana, acesso, rebaixamento) */
function tableHTML(d, rows, zoneFn, cols=9){
  return `<div class="tbl"><div class="th t9"><span>#</span><span>Time</span><span>P</span><span>J</span><span>V</span><span>E</span><span>D</span><span>GP</span><span>SG</span></div>
    ${rows.map((r,i)=>{ const z = zoneFn ? zoneFn(i+1) : null;
      return `<div class="tr t9 ${r.t.id===d.clubId?'me':''} ${z?ZONE_CLS[z.k]||'':''}"><span>${i+1}</span><span class="tn">${crest(r.t,18)} ${esc(r.t.name)}</span><span><b>${r.pts}</b></span><span>${r.j}</span><span>${r.v}</span><span>${r.e}</span><span>${r.dr}</span><span>${r.gp}</span><span>${r.gp-r.gc}</span></div>`; }).join('')}</div>`;
}
function zoneLegend(zones){ const seen = new Set(); return `<div class="legend2">${zones.filter(z=>{ const k = ZONE_CLS[z.k]+z.label; if(seen.has(k)) return false; seen.add(k); return true; }).map(z=>`<span><i class="${ZONE_CLS[z.k]}"></i>${esc(z.label)}</span>`).join('')}</div>`; }
function tieHTML(d, st, i){
  const p = st.pairs[i], T = tieOf(st, i), me = p.includes(d.clubId);
  const legs = []; for(let l=0;l<st.legs;l++){ const r = resOf(st, KEY(i,l)); legs.push(r ? (l===0 ? `${r[0]}x${r[1]}` : `${r[1]}x${r[0]}`) : '—'); }
  const sc = T ? `${T.agg[0]} x ${T.agg[1]}${T.pen?` <small>(${T.pen[0]}-${T.pen[1]} pên.)</small>`:''}` : legs.some(x=>x!=='—') ? legs.filter(x=>x!=='—').join(' / ') : 'x';
  return `<div class="bm ${me?'me':''}"><span class="${T&&T.w===p[0]?'win':''}">${esc(teamOf(d,p[0]).short)}</span><i>${sc}</i><span class="${T&&T.w===p[1]?'win':''}">${esc(teamOf(d,p[1]).short)}</span>${st.legs===2&&T?`<small class="legs">${legs.join(' • ')}</small>`:''}</div>`;
}
function compBodyHTML(d, c){
  let left = '', right = '';
  const mineG = [];
  c.stages.forEach((st,si)=>{ for(let md=0; md<stageMDs(st); md++){ const g = st.drawn ? myGame(d, c, si, md) : null; if(g) mineG.push({st, md, g, r:resOf(st,g.k)}); } });
  left = `<div class="card mine">
      <div class="mh2">${icon(compIcon(c))}<div><b>${esc(c.name)}</b><small>${esc(compSubtitle(c))}</small></div><span class="pill">${esc(compStageText(d,c))}</span></div>
      ${c.champion?`<p class="muted" style="margin-top:8px">${icon('trophy')} Campeão: <b style="color:var(--text)">${esc(teamOf(d,c.champion).name)}</b></p>`:''}
    </div>
    <div class="sec-title">SUA CAMPANHA</div>
    ${mineG.length ? mineG.map(x=>`<small class="rdn">${esc(stageLabel(x.st, x.md, x.g))}</small>${pairRow(d, x.g.h, x.g.a, x.r, true)}`).join('') : '<p class="empty">Seus jogos aparecem aqui depois do sorteio.</p>'}`;
  c.stages.forEach((st,si)=>{
    if(st.type==='groups' && st.drawn){
      right += `<div class="sec-title">${esc(st.name.toUpperCase())}</div>` + st.groups.map((g,gi)=>{ const rows = groupTable(d, st, gi);
        return `<small class="rdn">Grupo ${String.fromCharCode(65+gi)}</small>${tableHTML(d, rows, pos=> pos<=2 ? {k:'up'} : pos===3 && c.id==='lib' ? {k:'pre'} : null)}`; }).join('');
    } else if(st.type==='swiss' && st.drawn){
      right += `<div class="sec-title">${esc(st.name.toUpperCase())}</div>${tableHTML(d, swissTable(d, st), pos=> pos<=8 ? {k:'lib'} : pos<=24 ? {k:'sula'} : null)}
        <div class="legend2"><span><i class="z-lib"></i>Oitavas direto</span><span><i class="z-sula"></i>Playoffs</span></div>`;
    }
  });
  const ko = c.stages.filter(st=>st.type==='ko');
  if(ko.length) right += `<div class="sec-title">MATA-MATA</div><div class="bracket">${ko.map(st=>`<div class="brc"><small>${esc(st.name)}${st.legs===2?' (ida e volta)':''}</small>${st.pairs && st.pairs.length ? st.pairs.map((p,i)=>tieHTML(d, st, i)).join('') : '<div class="bm tbd">Aguardando sorteio</div>'}</div>`).join('')}</div>`;
  right += `<div class="sec-title">ARTILHARIA</div>${scorersHTML(d, c.id)}`;
  return {left, right};
}
function myComps(d){ return (d.w.cups||[]).filter(c=>inComp(d,c)); }
SCREENS.comps = () => {
  const d = draft, w = d.w, cups = myComps(d);
  const comps = [['liga', w.league.name]].concat(w.est ? [['est', w.est.name]] : [], cups.map(c=>[c.id, c.name]), [['mundo','Outras ligas']]);
  d._cp = comps.some(c=>c[0]===d._cp) ? d._cp : 'liga';
  const short = (k,n) => ({liga:'Liga', est:'Estadual', mundo:'Mundo'})[k] || n.replace('Copa ','').replace(' Sub-20','').replace('Série C • Quadrangulares de acesso','Quadrangular');
  const tabs = `<div class="seg scroll" id="cp">${comps.map(([k,n])=>`<button data-v="${k}" class="${d._cp===k?'sel':''}">${icon(k==='liga'?'shield':k==='est'?'map-pin':k==='mundo'?'globe-2':compIcon(cupOf(d,k)))} <span>${esc(short(k,n))}</span></button>`).join('')}</div>`;
  let left = '', right = '';
  if(d._cp==='liga'){
    const L = w.league, st = standings(d), me = st.find(r=>r.t.id===d.clubId), pos = st.indexOf(me)+1;
    const games = st.reduce((s,r)=>s+r.j,0)/2, goals = st.reduce((s,r)=>s+r.gp,0);
    const ap = me.j ? Math.round(me.pts/(me.j*3)*100) : 0, form = leagueForm(d).slice(-5), z = me.j ? zoneOf(L, pos) : null;
    left = `<div class="card mine">
        <div class="mh2">${crest(myTeam(d),40)}<div><b>${esc(myTeam(d).name)}</b><small>${esc(L.name)} • ${w.season}${z?` • ${esc(z.label)}`:''}</small></div><span class="bigpos">${me.j?pos+'º':'—'}</span></div>
        <div class="kpis"><div><small>Pontos</small><b>${me.pts}</b></div><div><small>Jogos</small><b>${me.j}</b></div><div><small>V-E-D</small><b>${me.v}-${me.e}-${me.dr}</b></div><div><small>Aprov.</small><b>${ap}%</b></div></div>
        <div class="kpis"><div><small>Gols pró</small><b>${me.gp}</b></div><div><small>Gols contra</small><b>${me.gc}</b></div><div><small>Saldo</small><b>${me.gp-me.gc}</b></div><div><small>Últimos 5</small><b class="form">${form.length?form.map(f=>`<i class="f${f}">${f}</i>`).join(''):'—'}</b></div></div>
      </div>
      <div class="sec-title">CLASSIFICAÇÃO</div>${tableHTML(d, st, p=>zoneOf(L,p))}${zoneLegend(defOf(L).zones||[])}`;
    right = `<div class="sec-title">ARTILHARIA</div>${scorersHTML(d,'liga')}${statTabs(d, w.lk)}<div class="sec-title">DESTAQUES</div>${highlightsHTML(d, st, games, goals)}`;
  } else if(d._cp==='est'){
    const B = estBodyHTML(d); left = B.left; right = B.right;
  } else if(d._cp==='mundo'){
    const keys = Object.keys(w.leagues).filter(k=>k!==w.lk);
    d._wl = keys.includes(d._wl) ? d._wl : keys[0];
    if(!keys.length){ left = '<p class="empty">Na base, só a sua liga é disputada.</p>'; }
    else { const L = w.leagues[d._wl], rows = standingsOf(L);
      left = `<div class="chips" id="wl" data-title="Escolher liga">${keys.map(k=>`<button class="chip ${d._wl===k?'sel':''}" data-v="${k}">${CC_FLAG[w.leagues[k].cc]||''} ${esc(w.leagues[k].name)}</button>`).join('')}</div>
        <div class="sec-title">${esc(L.name.toUpperCase())}</div>${tableHTML(d, rows, p=>zoneOf(L,p))}${zoneLegend(defOf(L).zones||[])}`;
      right = `<div class="sec-title">ARTILHARIA</div>${scorersHTML(d, 'L:'+L.key)}${statTabs(d, L.key)}`; }
  } else {
    const c = cupOf(d, d._cp), B = compBodyHTML(d, c); left = B.left; right = B.right;
  }
  return { title:'Competições', cls:'compscr',
    html: tabs + `<div class="cgrid"><div>${left}</div><div>${right}</div></div>`,
    mount(){ $$('#cp button').forEach(b=>b.onclick=()=>{ d._cp=b.dataset.v; refresh(); }); bindChips('#wl', v=>{ d._wl=v; refresh(); }); } };
};
