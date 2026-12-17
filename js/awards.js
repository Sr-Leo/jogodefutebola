/* =========================================================
   PRÊMIOS
   • Cada clube tem um elenco de destaques (goleiro, defensores, meias e atacantes)
     com números da temporada: jogos, nota média, gols, assistências, jogos sem sofrer gol,
     desarmes, defesas e passes. Seu time usa os números reais das partidas.
   • Prêmios pela função: cada posição pesa o que importa para ela + a nota média.
   • Histórico de vencedores ano a ano e cerimônia animada com o jogador e o troféu.
   ========================================================= */
const ROSTER_POS = ['GOL','ZAG','LD','VOL','MC','MEI','PE','ATA'];
function rosterOf(d, t){
  const w = d.w; w.roster = w.roster || {};
  if(!w.roster[t.id]){
    const st = teamStars(d, t);   // os 4 nomes que já marcam gols: atacante, meia, ponta e meio-campo
    const mk = (pos, n) => ({n: n || genName(t.cc||'br').name, pos, age: randi(18, 33)});
    w.roster[t.id] = [mk('GOL'), mk('ZAG'), mk('LD'), mk('VOL'), mk('MC', st[3]), mk('MEI', st[1]), mk('PE', st[2]), mk('ATA', st[0])];
  }
  return w.roster[t.id];
}
const NS0 = () => ({j:0, g:0, a:0, rs:0, cs:0, tk:0, sv:0, pc:0});
function nsOf(d, key, tid, n){ const w = d.w; w.ns = w.ns || {}; const L = w.ns[key] = w.ns[key] || {}; return L[tid+'|'+n] = L[tid+'|'+n] || NS0(); }
/* números sintéticos de uma partida de liga para os destaques de um clube */
function rosterMatch(d, key, t, gf, ga, scorers){
  if(!t) return;
  if(d.mode==='treinador' && t.id===d.clubId) return;          // seu time usa os números reais
  const R = rosterOf(d, t), str = teamStr(d, t), res = gf>ga ? .45 : gf<ga ? -.4 : 0;
  const gl = {}; (scorers||[]).forEach(n=>gl[n] = (gl[n]||0) + 1);
  R.forEach(p=>{ const s = nsOf(d, key, t.id, p.n), def = ['GOL','ZAG','LD'].includes(p.pos), g = gl[p.n] || 0;
    s.j++; s.g += g;
    let r = 6.1 + (str-62)/28 + res + rnd(-.7,.7) + g*.85;
    if(def){ if(ga===0){ s.cs++; r += p.pos==='GOL' ? .6 : .35; } else r -= ga*(p.pos==='GOL' ? .25 : .12); }
    if(p.pos==='GOL'){ const sv = randi(1,5); s.sv += sv; r += sv*.08; }
    if(['ZAG','LD','VOL'].includes(p.pos)) s.tk += randi(1,5);
    if(['VOL','MC','MEI'].includes(p.pos)) s.pc += randi(25,65);
    s.rs += clamp(r, 3.5, 10); });
  // assistências para quem serve
  for(let i=0;i<gf;i++) if(Math.random()<.7){ const c = pick(R.filter(p=>['MEI','MC','PE','LD','ATA'].includes(p.pos))); nsOf(d, key, t.id, c.n).a++; }
}
/* números reais do seu elenco na liga (modo treinador) */
function squadSeasonStats(d, M){
  if(d.mode!=='treinador' || M.comp!=='liga' || !M.pst) return;
  const key = 'L:'+d.w.lk, ga = M.home ? M.sc[1] : M.sc[0];
  M.played.forEach(id=>{ const p = pById(d,id), st = M.pst[id]; if(!p || !st || !st.min) return;
    const s = nsOf(d, key, d.clubId, p.name); s.pid = p.id; s.pos = p.pos; s.age = p.age;
    s.j++; s.g += st.g; s.a += st.as; s.rs += M.ratings[id] || 5; s.tk += st.tk; s.sv += st.sv; s.pc += st.pc;
    if(ga===0 && ['GOL','ZAG','LD','LE'].includes(slotRole(M,id) || p.pos) && st.min>=60) s.cs++; });
}

/* ---------- candidatos ---------- */
const POS_GROUP_AW = {GOL:'gol', ZAG:'def', LD:'def', LE:'def', VOL:'mei', MC:'mei', MD:'mei', ME:'mei', MEI:'mei', PD:'ata', PE:'ata', SA:'ata', ATA:'ata'};
function candidatesOf(d, key){
  const w = d.w, L = w.leagues[key]; if(!L) return [];
  const out = [], S = (w.ns||{})['L:'+key] || {};
  L.teams.forEach(t=>{
    if(d.mode==='treinador' && t.id===d.clubId){
      w.squad.forEach(p=>{ const s = S[t.id+'|'+p.name]; if(s && s.j) out.push({n:p.name, t:t.id, pos:p.pos, age:p.age, s, pid:p.id, me:false, mine:true}); });
    } else rosterOf(d, t).forEach(p=>{ const s = S[t.id+'|'+p.n]; if(s && s.j) out.push({n:p.n, t:t.id, pos:p.pos, age:p.age, s}); });
  });
  // modo jogador: você entra com seus números
  if(d.mode==='jogador' && key===w.lk && w.stats && w.stats.j) out.push({n:d.profile.name, t:d.clubId, pos:d.profile.pos, age:d.profile.age, s:{j:w.stats.j, g:w.stats.g, a:w.stats.a, rs:w.stats.ns, cs:0, tk:0, sv:0, pc:0}, me:true});
  return out;
}
const avgOf = c => c.s.j ? c.s.rs/c.s.j : 0;
/* nota da função: média + o que pesa na posição */
function roleScore(c){
  const s = c.s, j = Math.max(1, s.j), a = avgOf(c), g = POS_GROUP_AW[c.pos] || 'mei';
  if(g==='gol') return a + s.cs/j*1.2 + s.sv/j*.06;
  if(g==='def') return a + s.cs/j*.7 + s.tk/j*.05 + s.g*.04;
  if(g==='mei') return a + s.a/j*.9 + s.pc/j*.004 + s.tk/j*.03 + s.g/j*.6;
  return a + s.g/j*1.1 + s.a/j*.5;
}
const fmt1 = x => x.toFixed(2).replace('.',',');
function statLine(c){
  const s = c.s, g = POS_GROUP_AW[c.pos] || 'mei', m = `média ${fmt1(avgOf(c))}`;
  if(g==='gol') return `${s.j} jogos • ${s.cs} sem sofrer gol • ${m}`;
  if(g==='def') return `${s.j} jogos • ${s.tk} desarmes • ${m}`;
  if(g==='mei') return `${s.j} jogos • ${s.a} assist. • ${s.g} gols • ${m}`;
  return `${s.j} jogos • ${s.g} gols • ${s.a} assist. • ${m}`;
}
function bestBy(list, f){ return list.slice().sort((a,b)=>f(b)-f(a))[0] || null; }

/* ---------- prêmios do campeonato ---------- */
function leagueAwards(d, key){
  const w = d.w, L = w.leagues[key], rounds = L.fixtures.length, minJ = Math.ceil(rounds*.5);
  const all = candidatesOf(d, key), reg = all.filter(c=>c.s.j >= minJ), pool = reg.length ? reg : all;
  const br = key==='br-a', items = [];
  const add = (id, label, ic, c, val) => { if(c) items.push({id, label, icon:ic, n:c.n, t:c.t, pos:c.pos, val: val || statLine(c), me:!!c.me, pid:c.pid, mine:!!c.mine}); };
  // artilheiro (desempate: menos jogos)
  const top = all.slice().sort((a,b)=>b.s.g-a.s.g || a.s.j-b.s.j)[0];
  add('artilheiro', 'Artilheiro', 'ball', top, top ? `${top.s.g} gols em ${top.s.j} jogos` : '');
  add('craque', br ? 'Bola de Ouro • Craque do Brasileirão' : 'Craque do campeonato', 'star', bestBy(pool, c=>roleScore(c) + (POS_GROUP_AW[c.pos]==='gol' ? -.4 : 0)));
  add('goleiro', br ? 'Bola de Prata • Goleiro' : 'Melhor goleiro', 'hand', bestBy(pool.filter(c=>POS_GROUP_AW[c.pos]==='gol'), roleScore));
  add('defensor', br ? 'Bola de Prata • Defensor' : 'Melhor defensor', 'shield', bestBy(pool.filter(c=>POS_GROUP_AW[c.pos]==='def'), roleScore));
  add('meia', br ? 'Bola de Prata • Meio-campista' : 'Melhor meio-campista', 'repeat', bestBy(pool.filter(c=>POS_GROUP_AW[c.pos]==='mei'), roleScore));
  add('atacante', br ? 'Bola de Prata • Atacante' : 'Melhor atacante', 'flame', bestBy(pool.filter(c=>POS_GROUP_AW[c.pos]==='ata'), roleScore));
  const cq = items.find(x=>x.id==='craque');
  add('revelacao', 'Revelação', 'sparkles', bestBy(pool.filter(c=>c.age<=21 && (!cq || c.n!==cq.n)), roleScore));
  return items;
}
/* ---------- gala: melhores do mundo (todas as ligas) ---------- */
const GS_COEF = {'es-1':2,'gb-1':2,'it-1':2,'de-1':2,'fr-1':2,'pt-1':1.5,'br-a':1.5,'ar-1':1.5};
function galaAwards(d){
  const w = d.w, items = [], all = [];
  Object.keys(w.leagues).forEach(k=>{ const L = w.leagues[k], minJ = Math.ceil(L.fixtures.length*.5);
    candidatesOf(d, k).forEach(c=>{ if(c.s.j < minJ) return; const t = teamOf(d,c.t); c.k = k;
      // títulos e o peso da liga contam
      const titles = ['lib','sula','ucl','uel','cdb','natcup'].reduce((s,id)=>{ const cc = cupOf(d,id); return s + (cc && cc.champion===c.t ? (id==='ucl'||id==='lib' ? .6 : .25) : 0); }, 0)
        + (standingsOf(L)[0].t.id===c.t ? .35 : 0);
      c.ws = roleScore(c) + (teamStr(d,t)-65)/40 + titles + (GS_COEF[k]||1)*.15; all.push(c); }); });
  const add = (id, label, ic, c, val) => { if(c) items.push({id, label, icon:ic, n:c.n, t:c.t, pos:c.pos, val: val || statLine(c), me:!!c.me, pid:c.pid, mine:!!c.mine}); };
  // só os dois prêmios principais mostram a lista de indicados
  const noms = list => list.slice().sort((a,b)=>b.ws-a.ws).slice(0, 6).map(c=>({n:c.n, t:c.t, pos:c.pos, me:!!c.me, mine:!!c.mine, pid:c.pid}));
  const wl = all.filter(c=>POS_GROUP_AW[c.pos]!=='gol'), el = all.filter(c=>CC_REG[(teamOf(d,c.t)||{}).cc]==='eu' && POS_GROUP_AW[c.pos]!=='gol');
  add('mundo', 'Melhor jogador do mundo', 'globe', bestBy(wl, c=>c.ws)); if(items.length) items[items.length-1].noms = noms(wl);
  const ne = items.length; add('europa', 'Melhor da Europa', 'star', bestBy(el, c=>c.ws)); if(items.length > ne) items[items.length-1].noms = noms(el);
  add('america', 'Rei da América', 'crown', bestBy(all.filter(c=>CC_REG[(teamOf(d,c.t)||{}).cc]!=='eu' && POS_GROUP_AW[c.pos]!=='gol'), c=>c.ws));
  const gs = bestBy(all, c=>c.s.g*(GS_COEF[c.k]||1));
  add('chuteira', 'Chuteira de Ouro', 'ball', gs, gs ? `${gs.s.g} gols na liga • ${(gs.s.g*(GS_COEF[gs.k]||1)).toFixed(0)} pontos` : '');
  add('goleiro_mundo', 'Melhor goleiro do mundo', 'hand', bestBy(all.filter(c=>POS_GROUP_AW[c.pos]==='gol'), c=>c.ws));
  const top = items.find(x=>x.id==='mundo');
  add('revelacao_mundo', 'Revelação do ano', 'sparkles', bestBy(all.filter(c=>c.age<=21 && (!top || c.n!==top.n)), c=>c.ws));
  return items;
}

/* ---------- cerimônia (resultado + histórico) ---------- */
function ceremony(d, type){
  const w = d.w; w.awardHist = w.awardHist || [];
  let items, title;
  if(type==='awards'){
    items = leagueAwards(d, w.lk); title = w.league.name;
    if(d.mode==='treinador'){
      const pos = myPos(d), exp = expectedPos(d), mine = pos===1 || exp-pos>=4;
      if(mine) addCoachAward(d, 'Treinador do campeonato');
      items.push({id:'treinador', label:'Treinador do campeonato', icon:'id-card', n: mine ? d.profile.name : coachNameOf(d, standings(d)[0].t), t: mine ? d.clubId : standings(d)[0].t.id, val: mine ? `${pos}º lugar (expectativa: ${exp}º)` : 'Campeão da liga', coach:true, me:mine});
    }
    // modo jogador: os prêmios da sua carreira
    if(d.mode==='jogador') items.forEach(it=>{ if(!it.me) return; const map = {craque:'liga', artilheiro:'artilheiro', revelacao:'revelacao'}; if(map[it.id]) grantAward(d, map[it.id]); if(w.lk==='br-a' && ['goleiro','defensor','meia','atacante','craque'].includes(it.id)) grantAward(d, 'prata'); });
    if(d.mode==='treinador') items.forEach(it=>{ if(it.mine){ const p = pById(d, it.pid); if(p){ p.awards = (p.awards||[]).concat([{name:it.label, season:w.season}]); p.mor = clamp((p.mor??70)+8, 0, 100); news(d,'medal',`${p.name} ganha o prêmio ${it.label} ${w.season}!`); } } });
    // copas da temporada: o craque do time campeão
    (w.cups||[]).filter(c=>c.champion && (c.kind==='copa' || c.kind==='cont')).forEach(c=>{
      const L = Object.values(w.leagues).find(L=>L.teams.some(t=>t.id===c.champion));
      const best = L ? bestBy(candidatesOf(d, L.key || Object.keys(w.leagues).find(k=>w.leagues[k]===L)).filter(x=>x.t===c.champion), roleScore) : null;
      const fb = best || (()=>{ const r = (rosterOf(d, teamOf(d, c.champion)) || [])[0]; return r ? {n:r.n, t:c.champion, pos:r.pos, s:{j:0}} : null; })();
      if(fb) items.push({id:'cup_'+c.id, comp:c.id, label:`Craque da ${c.name}`, icon:'award', n:fb.n, t:c.champion, pos:fb.pos, val:`Campeão com o ${(teamOf(d,c.champion)||{}).name||''}`, me:!!fb.me, mine:!!fb.mine, pid:fb.pid});
    });
    items.forEach(it=>{ if(!it.comp) it.comp = w.lk; });
    w.awardsDone.awards = true;
  } else {
    items = galaAwards(d); title = `Gala ${w.season}`;
    if(d.mode==='treinador'){
      const won = (w.trophies||[]).filter(x=>x.season===w.season && x.comp!=='award');
      const mine = won.length>=2 || won.some(x=>x.comp==='cont');
      if(mine) addCoachAward(d, 'Treinador do Ano');
      const ch = cupOf(d,'ucl') && cupOf(d,'ucl').champion;
      items.push({id:'treinador_ano', label:'Treinador do Ano', icon:'id-card', n: mine ? d.profile.name : coachNameOf(d, teamOf(d, ch) || myTeam(d)), t: mine ? d.clubId : ch, val: mine ? `${won.length} título(s) na temporada` : 'Campeão da Champions', coach:true, me:mine});
    }
    if(d.mode==='jogador') items.forEach(it=>{ if(it.me && ['mundo','europa','america'].includes(it.id)) grantAward(d, it.id); });
    if(d.mode==='treinador') items.forEach(it=>{ if(it.mine){ const p = pById(d, it.pid); if(p){ p.awards = (p.awards||[]).concat([{name:it.label, season:w.season}]); news(d,'medal',`${p.name} é eleito ${it.label} ${w.season}!`); } } });
    items.forEach(it=>{ it.comp = 'gala'; });
    w.awardsDone.gala = true;
  }
  const rec = {season:w.season, type, title, items:items.map(x=>({label:x.label, icon:x.icon, n:x.n, t:x.t, val:x.val, me:x.me||x.mine, coach:!!x.coach}))};
  w.awardHist = w.awardHist.filter(h=>!(h.season===rec.season && h.type===type)).concat([rec]);
  return {type, title, items};
}
function coachNameOf(d, t){ const w = d.w; w.coaches = w.coaches || {}; if(!t) return '—'; return w.coaches[t.id] = w.coaches[t.id] || (pick(STAFF_FIRST)+' '+pick(t.cc==='br'?LAST_BR:LAST_INT)); }
/* campeões da temporada (para o histórico) */
function recordChampions(d){
  const w = d.w; w.champHist = w.champHist || [];
  if(w.champHist.some(h=>h.season===w.season)) return;
  const items = [];
  Object.values(w.leagues).forEach(L=>{ const c = cupOf(d,'quad'); const champ = L.key==='br-c' && c && c.champion ? c.champion : standingsOf(L)[0].t.id; items.push({comp:L.name, t:champ, kind:'liga'}); });
  (w.cups||[]).forEach(c=>{ if(c.champion && c.kind!=='quad') items.push({comp:c.name, t:c.champion, kind:c.kind}); });
  if(w.est && w.est.champion) items.push({comp:w.est.name, t:w.est.champion, kind:'est'});
  w.champHist.push({season:w.season, items: items.map(x=>({...x, tn:(teamOf(d,x.t)||{}).name}))});
}

/* ---------- animação: o jogador sobe ao palco com o troféu ---------- */
function awardAvatar(d, it){
  if(it.me && !it.coach) return avatar(d.look, d.mode==='jogador' ? 'jogador' : 'treinador', myTeam(d));
  if(it.coach && it.me) return avatar(d.look, 'treinador', myTeam(d));
  const L = lookFor({id: it.n + (it.t||''), nat: (teamOf(d,it.t)||{}).cc});
  if(it.coach){ L.outfit = 'terno'; return avatar(L, 'treinador', teamOf(d,it.t)); }
  return avatar(L, 'jogador', teamOf(d,it.t) || myTeam(d));
}
function awardTrophy(it){
  const k = /chuteira|artilheiro/.test(it.id) ? 'boot' : /goleiro/.test(it.id) ? 'glove' : /prata/i.test(it.label) ? 'silver' : 'award';
  if(k==='boot') return `<svg viewBox="0 0 64 64" width="70" height="70"><path d="M12 30c8 0 12-8 14-16h10c0 8 4 12 10 14l8 3c4 1 6 4 6 8v5H10c-3 0-4-2-4-5 0-6 3-9 6-9z" fill="#e7c25a" stroke="#8a6a1d" stroke-width="2"/><path d="M8 50h52v4H8z" fill="#8a6a1d"/><path d="M28 24h6M27 28h6" stroke="#8a6a1d" stroke-width="2"/></svg>`;
  if(k==='glove') return `<svg viewBox="0 0 64 64" width="70" height="70"><path d="M20 56V34l-6-10c-2-3 2-6 4-3l6 8V12c0-4 6-4 6 0v14-18c0-4 6-4 6 0v18-14c0-4 6-4 6 0v16-10c0-4 6-4 6 0v22c0 10-6 16-12 16z" fill="#e7c25a" stroke="#8a6a1d" stroke-width="2"/></svg>`;
  return trophySVG(k==='silver' ? 'copa' : 'award', 70);
}
/* ---------- cerimônia de gala: palco, apresentador, indicados e o vencedor ----------
   Cada competição tem as suas cores. Só "Melhor do mundo" e "Melhor da Europa" mostram os indicados;
   os outros prêmios vão direto para o envelope e o vencedor. */
const AW_THEME = {
  gala:{c:'#2a1c05', a:'#f2c94c', n:'Gala anual'}, 'br-a':{c:'#0a4d2a', a:'#f2c94c'}, 'br-b':{c:'#0d3b5c', a:'#f2c94c'}, 'br-c':{c:'#3b1d5c', a:'#f2c94c'},
  'gb-1':{c:'#38003c', a:'#00ff85'}, 'es-1':{c:'#5c0b14', a:'#f2c94c'}, 'it-1':{c:'#082a6b', a:'#9fd3ff'}, 'de-1':{c:'#4a0006', a:'#f2f2f2'},
  'fr-1':{c:'#0b1f4d', a:'#dbe7ff'}, 'pt-1':{c:'#063d24', a:'#f2c94c'}, 'ar-1':{c:'#0f3d66', a:'#8fd0ff'},
  ucl:{c:'#06103a', a:'#cdd8ee'}, uel:{c:'#3a1a05', a:'#ff8a2a'}, lib:{c:'#1a1408', a:'#e5b73b'}, sula:{c:'#0b2a5c', a:'#e5b73b'}, cdb:{c:'#06331a', a:'#f2c94c'}
};
function awTheme(d, it){ const k = it.comp || 'gala', T = AW_THEME[k] || {c:'#14261b', a:'#f2c94c'};
  const name = k==='gala' ? `Gala ${d.w.season}` : (d.w.leagues[k] ? d.w.leagues[k].name : (cupOf(d,k)||{}).name) || '';
  return {...T, name, logo: typeof compLogo==='function' ? compLogo(name, 46) : ''}; }
function awTrophyBig(it, size){
  if(typeof ART!=='undefined' && ART.tro && ART.tro[it.label]) return artImg(ART.tro[it.label], size, Math.round(size*1.25), 'atro');
  const k = /chuteira|artilheiro/.test(it.id) ? 'boot' : /goleiro/.test(it.id) ? 'glove' : /prata/i.test(it.label) ? 'silver' : /treinador/.test(it.id) ? 'cup' : 'ball';
  if(k==='boot' || k==='glove') return awardTrophy(it).replace(/width="70" height="70"/, `width="${size}" height="${size}"`);
  if(k==='cup') return trophySVG('liga', size);
  const g = k==='silver' ? ['#f4f6f8','#b8c0c8','#7d8790'] : ['#fff3c4','#f2c94c','#a8781e'];
  // bola em pedestal (desenho próprio)
  return `<svg viewBox="0 0 64 80" width="${size}" height="${Math.round(size*1.25)}" aria-hidden="true"><defs><radialGradient id="gb${k}" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="${g[0]}"/><stop offset=".45" stop-color="${g[1]}"/><stop offset="1" stop-color="${g[2]}"/></radialGradient></defs>
    <ellipse cx="32" cy="76" rx="17" ry="3.5" fill="rgba(0,0,0,.35)"/><path d="M20 74h24l-3-10H23z" fill="${g[2]}"/><rect x="26" y="52" width="12" height="13" rx="2" fill="${g[1]}"/><path d="M22 54h20l-4-6H26z" fill="${g[2]}"/>
    <circle cx="32" cy="27" r="22" fill="url(#gb${k})" stroke="${g[2]}" stroke-width="1.5"/>
    <path d="M32 13l7 5-3 8h-8l-3-8zM18 22l7-4M46 22l-7-4M24 34l4 8M40 34l-4 8M13 30l9 3M51 30l-9 3" stroke="${g[2]}" stroke-width="1.6" fill="none" opacity=".75"/></svg>`;
}
function awHost(d){ const L = lookFor({id:'apresentador|' + d.w.season}); L.outfit = 'terno'; return avatar(L, 'treinador', {c1:'#151515', c2:'#151515'}); }
function awardShow(d, res){
  if(!res || !res.items || !res.items.length) return;
  const box = document.createElement('div'); box.className = 'gala';
  let i = 0, phase = 'win', tmr = [];
  const clear = () => { tmr.forEach(clearTimeout); tmr = []; };
  const later = (f, ms) => tmr.push(setTimeout(f, ms));
  const conf = () => Array.from({length:30},()=>`<i style="--x:${Math.round(Math.random()*100)}%;--d:${(Math.random()*1.8).toFixed(2)}s;--c:${pick(['#f2c94c','#fff1b8','#e8b23a','#ffffff'])}"></i>`).join('');
  const crowd = `<div class="g-crowd">${Array.from({length:22},(_,k)=>`<i style="--k:${k}"></i>`).join('')}</div>`;
  const head = (it, T) => `<div class="g-head"><div class="g-tro">${awTrophyBig(it, 64)}</div><div class="g-ttl">${T.logo ? `<span class="g-logo">${T.logo}</span>` : ''}<small>${esc(T.name)}</small><b>${esc(it.label)}</b><em>Temporada ${d.w.season}</em></div></div>`;
  const card = (c, k) => { const t = teamOf(d, c.t) || {}; return `<div class="g-card ${c.me||c.mine?'me':''}" style="--k:${k};--c1:${t.c1||'#333'};--c2:${t.c2||'#fff'}"><div class="g-cav">${awardAvatar(d, c)}</div><div class="g-cn"><b>${esc(c.n.split(' ').slice(-1)[0])}</b><small>${esc(t.name||'')}</small></div></div>`; };
  const show = () => {
    clear();
    if(i >= res.items.length){ box.className = 'gala sum';
      box.innerHTML = `<div class="g-beams"></div><div class="awd-sum card"><h3>${icon('medal')} ${esc(res.title.toUpperCase())}</h3>
        ${res.items.map(it=>{ const t = teamOf(d,it.t); return `<div class="cer ${it.me||it.mine?'me':''}">${icon(it.icon)}<div><small>${esc(it.label)}</small><b>${esc(it.n)}</b><em>${t?esc(t.short):''} • ${esc(it.val||'')}</em></div></div>`; }).join('')}
        <button class="btn-next" id="awx" style="width:100%;margin-top:12px">Fechar</button></div>`;
      $('#awx', box).onclick = ()=>{ box.classList.add('out'); setTimeout(()=>box.remove(), 300); };
      return; }
    const it = res.items[i], T = awTheme(d, it), t = teamOf(d, it.t) || {};
    box.style.setProperty('--gc', T.c); box.style.setProperty('--ga', T.a);
    const btns = `<div class="g-btns"><button class="btn-ghost" id="aws">Pular</button><button class="btn-next" id="awn">${phase==='noms' ? 'Revelar' : i===res.items.length-1 ? 'Ver todos' : 'Próximo'} ›</button></div><div class="awd-dots">${res.items.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>`;
    if(phase==='noms'){
      box.className = 'gala noms';
      box.innerHTML = `<div class="g-beams"></div><div class="g-sweep"></div>${head(it, T)}
        <div class="g-grid">${it.noms.map(card).join('')}</div>
        <div class="g-pod"><div class="g-host">${awHost(d)}</div><div class="g-desk"><span>${awTrophyBig(it, 30)}</span></div></div>
        <div class="g-cap" id="gcap">E os indicados ao <b>${esc(it.label)}</b> são...</div>${crowd}${btns}`;
      later(()=>{ const c = $('#gcap', box); if(c){ c.innerHTML = 'E o vencedor é...'; c.classList.add('pulse'); } box.classList.add('env'); }, 4200);
      later(()=>{ phase = 'win'; show(); }, 6200);
    } else {
      box.className = 'gala win';
      box.innerHTML = `<div class="g-beams"></div><div class="g-sweep"></div><div class="awd-conf">${conf()}</div>${head(it, T)}
        <div class="g-stage"><div class="g-host g-hbig">${awHost(d)}<div class="g-env"><span>${awTrophyBig(it, 22)}</span></div></div>
          <div class="g-winc ${it.me||it.mine?'me':''}" style="--c1:${t.c1||'#333'};--c2:${t.c2||'#fff'}"><div class="g-cav">${awardAvatar(d, it)}</div><div class="g-cn"><b>${esc(it.n)}</b></div></div></div>
        <div class="g-ban"><span class="g-bcr">${t.id ? crest(t, 40) : ''}</span><div><small>Vencedor do prêmio ${esc(it.label)}</small><b>${esc(it.n)}</b><em>${esc(t.name||'')}${it.me||it.mine?` • ${it.mine?'seu jogador':'você'}`:''}${it.val?' • '+esc(it.val):''}</em></div><span class="g-btr">${awTrophyBig(it, 40)}</span></div>
        ${crowd}${btns}`;
    }
    $('#awn', box).onclick = ()=>{ if(phase==='noms'){ phase = 'win'; show(); return; } i++; phase = res.items[i] && res.items[i].noms ? 'noms' : 'win'; show(); };
    $('#aws', box).onclick = ()=>{ i = res.items.length; show(); };
  };
  phase = res.items[0].noms ? 'noms' : 'win';
  $('#app').appendChild(box); show();
}

/* ---------- tela: histórico de premiações e campeões ---------- */
SCREENS.awardsHist = () => {
  const d = draft, w = d.w, hist = (w.awardHist||[]), champs = (w.champHist||[]);
  const years = [...new Set(hist.map(h=>h.season).concat(champs.map(h=>h.season)))].sort((a,b)=>b-a);
  d._ay = years.includes(d._ay) ? d._ay : years[0];
  const yearSel = years.length ? `<div class="chips yrs" id="ay" data-title="Escolher ano">${years.map(y=>`<button class="chip ${d._ay===y?'sel':''}" data-v="${y}">${y}</button>`).join('')}</div>` : '';
  const H = hist.filter(h=>h.season===d._ay), C = champs.find(h=>h.season===d._ay);
  const row = it => { const t = teamOf(d,it.t); return `<div class="cer ${it.me?'me':''}">${icon(it.icon||'medal')}<div><small>${esc(it.label)}</small><b>${esc(it.n)}</b><em>${t?crest(t,16)+' '+esc(t.short):''}${it.val?' • '+esc(it.val):''}</em></div></div>`; };
  const left = H.length ? H.map(h=>`<div class="sec-title">${esc((h.type==='gala' ? 'Gala anual' : h.title).toUpperCase())}</div>${h.items.map(row).join('')}`).join('') : '<p class="empty">Nenhuma premiação neste ano ainda.</p>';
  const right = C ? `<div class="sec-title">CAMPEÕES ${d._ay}</div>${C.items.map(x=>{ const t = teamOf(d,x.t); return `<div class="cer ${x.t===d.clubId?'me':''}">${icon(x.kind==='liga'?'shield':x.kind==='cont'?'globe':x.kind==='super'?'star':'award')}<div><small>${esc(x.comp)}</small><b>${esc(t?t.name:x.tn||'—')}</b></div>${t?crest(t,26):''}</div>`; }).join('')}` : '<p class="empty">Os campeões aparecem aqui no fim da temporada.</p>';
  return { title:'Premiações', cls:'compscr',
    html: (years.length ? yearSel : '<p class="empty">A primeira premiação acontece em dezembro.</p>') + `<div class="cgrid"><div>${left}</div><div>${right}</div></div>`,
    mount(){ bindChips('#ay', v=>{ d._ay = +v; refresh(); }); } };
};
