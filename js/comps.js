/* =========================================================
   COMPETIÇÕES NO FORMATO REAL
   • Ligas: Brasileirão A/B/C (acesso e rebaixamento), elite dos outros países
   • Copa do Brasil (fases em jogo único, ida e volta da 5ª fase à semifinal, final única)
   • Libertadores, Sul-Americana (grupos + mata-mata), Champions e Liga Europa (fase de liga)
   • Supercopas: Supercopa Rei, Recopa, Supercopa da UEFA, Intercontinental e supercopas nacionais
   Todas as copas usam o mesmo motor de fases (grupos, fase de liga e mata-mata).
   ========================================================= */

/* ---------- ligas ---------- */
const Z = (from, to, k, label) => ({from, to, k, label});
const LEAGUE_DEFS = {
  'br-a':{cc:'br', tier:1, tag:'Brasil • Série A', name:'Brasileirão Série A', size:20, legs:2, start:[0,28], end:[11,2], down:'br-b', nDown:4,
    zones:[Z(1,4,'lib','Libertadores'),Z(5,6,'pre','Pré-Libertadores'),Z(7,12,'sula','Sul-Americana'),Z(17,20,'down','Rebaixamento')]},
  'br-b':{cc:'br', tier:2, tag:'Brasil • Série B', name:'Brasileirão Série B', size:20, legs:2, start:[2,21], end:[10,28], up:'br-a', nUp:4, down:'br-c', nDown:4,
    zones:[Z(1,4,'up','Acesso'),Z(17,20,'down','Rebaixamento')]},
  'br-c':{cc:'br', tier:3, tag:'Brasil • Série C', name:'Brasileirão Série C', size:20, legs:1, start:[3,5], end:[7,29], up:'br-b', nUp:4, down:'br-d', nDown:4, quad:true,
    zones:[Z(1,8,'quad','Quadrangular de acesso'),Z(17,20,'down','Rebaixamento')]},
  'br-d':{cc:'br', tier:4, tag:'Brasil • Série D', name:'Brasileirão Série D', size:20, legs:1, start:[3,12], end:[8,30], up:'br-c', nUp:4,
    zones:[Z(1,4,'up','Acesso')]},
  'ar-1':{cc:'ar', tier:1, tag:'Argentina • Primera', name:'Liga Profesional', size:30, legs:1, start:[0,25], end:[10,30], down:'ar-2', nDown:2,
    zones:[Z(1,4,'lib','Libertadores'),Z(5,6,'pre','Pré-Libertadores'),Z(7,12,'sula','Sul-Americana'),Z(29,30,'down','Rebaixamento')]},
  'ar-2':{cc:'ar', tier:2, tag:'Argentina • Primera Nacional', name:'Primera Nacional', size:20, legs:2, start:[1,7], end:[10,30], up:'ar-1', nUp:2, down:'ar-3', nDown:2,
    zones:[Z(1,2,'up','Acesso'),Z(19,20,'down','Rebaixamento')]},
  'ar-3':{cc:'ar', tier:3, tag:'Argentina • Primera B', name:'Primera B Metropolitana', size:20, legs:2, start:[1,14], end:[10,30], up:'ar-2', nUp:2,
    zones:[Z(1,2,'up','Acesso')]},
  'uy-1':{cc:'uy', tier:1, tag:'Uruguai • Primera', name:'Liga AUF Uruguaya', size:16, legs:2, start:[1,14], end:[10,29], down:'uy-2', nDown:2,
    zones:[Z(1,2,'lib','Libertadores'),Z(3,3,'pre','Pré-Libertadores'),Z(4,7,'sula','Sul-Americana'),Z(15,16,'down','Rebaixamento')]},
  'uy-2':{cc:'uy', tier:2, tag:'Uruguai • Segunda', name:'Segunda División Profesional', size:14, legs:2, start:[3,5], end:[10,29], up:'uy-1', nUp:2, down:'uy-3', nDown:2,
    zones:[Z(1,2,'up','Acesso'),Z(13,14,'down','Rebaixamento')]},
  'uy-3':{cc:'uy', tier:3, tag:'Uruguai • Primera Amateur', name:'Primera División Amateur', size:14, legs:2, start:[3,12], end:[10,29], up:'uy-2', nUp:2,
    zones:[Z(1,2,'up','Acesso')]},
  'pt-1':{cc:'pt', tier:1, tag:'Portugal • Liga', name:'Liga Portugal', size:18, legs:2, start:[1,7], end:[11,6], down:'pt-2', nDown:2, po:16,
    zones:[Z(1,2,'ucl','Champions League'),Z(3,4,'uel','Liga Europa'),Z(16,16,'po','Playoff de rebaixamento'),Z(17,18,'down','Rebaixamento')]},
  'pt-2':{cc:'pt', tier:2, tag:'Portugal • Liga 2', name:'Liga Portugal 2', size:18, legs:2, start:[1,7], end:[11,6], up:'pt-1', nUp:2, down:'pt-3', nDown:2,
    zones:[Z(1,2,'up','Acesso'),Z(17,18,'down','Rebaixamento')]},
  'pt-3':{cc:'pt', tier:3, tag:'Portugal • Liga 3', name:'Liga 3', size:20, legs:2, start:[1,14], end:[11,6], up:'pt-2', nUp:2,
    zones:[Z(1,2,'up','Acesso')]},
  'es-1':{cc:'es', tier:1, tag:'Espanha • Primera', name:'LaLiga', size:20, legs:2, start:[1,7], end:[11,6], down:'es-2', nDown:3,
    zones:[Z(1,4,'ucl','Champions League'),Z(5,6,'uel','Liga Europa'),Z(18,20,'down','Rebaixamento')]},
  'es-2':{cc:'es', tier:2, tag:'Espanha • Segunda', name:'LaLiga Hypermotion', size:22, legs:2, start:[1,7], end:[11,6], up:'es-1', nUp:3, down:'es-3', nDown:4,
    zones:[Z(1,3,'up','Acesso'),Z(19,22,'down','Rebaixamento')]},
  'es-3':{cc:'es', tier:3, tag:'Espanha • Primera Federación', name:'Primera Federación', size:20, legs:2, start:[1,14], end:[11,6], up:'es-2', nUp:4,
    zones:[Z(1,4,'up','Acesso')]},
  'gb-1':{cc:'gb', tier:1, tag:'Inglaterra • Premier', name:'Premier League', size:20, legs:2, start:[1,7], end:[11,6], down:'gb-2', nDown:3,
    zones:[Z(1,4,'ucl','Champions League'),Z(5,6,'uel','Liga Europa'),Z(18,20,'down','Rebaixamento')]},
  'gb-2':{cc:'gb', tier:2, tag:'Inglaterra • Championship', name:'EFL Championship', size:24, legs:2, start:[1,7], end:[11,6], up:'gb-1', nUp:3, down:'gb-3', nDown:3,
    zones:[Z(1,3,'up','Acesso'),Z(22,24,'down','Rebaixamento')]},
  'gb-3':{cc:'gb', tier:3, tag:'Inglaterra • League One', name:'EFL League One', size:24, legs:2, start:[1,7], end:[11,6], up:'gb-2', nUp:3, down:'gb-4', nDown:4,
    zones:[Z(1,3,'up','Acesso'),Z(21,24,'down','Rebaixamento')]},
  'gb-4':{cc:'gb', tier:4, tag:'Inglaterra • League Two', name:'EFL League Two', size:24, legs:2, start:[1,7], end:[11,6], up:'gb-3', nUp:4,
    zones:[Z(1,4,'up','Acesso')]},
  'it-1':{cc:'it', tier:1, tag:'Itália • Serie A', name:'Serie A', size:20, legs:2, start:[1,7], end:[11,6], down:'it-2', nDown:3,
    zones:[Z(1,4,'ucl','Champions League'),Z(5,6,'uel','Liga Europa'),Z(18,20,'down','Rebaixamento')]},
  'it-2':{cc:'it', tier:2, tag:'Itália • Serie B', name:'Serie B', size:20, legs:2, start:[1,7], end:[11,6], up:'it-1', nUp:3, down:'it-3', nDown:3,
    zones:[Z(1,3,'up','Acesso'),Z(18,20,'down','Rebaixamento')]},
  'it-3':{cc:'it', tier:3, tag:'Itália • Serie C', name:'Serie C', size:20, legs:2, start:[1,14], end:[11,6], up:'it-2', nUp:3,
    zones:[Z(1,3,'up','Acesso')]},
  'de-1':{cc:'de', tier:1, tag:'Alemanha • Bundesliga', name:'Bundesliga', size:18, legs:2, start:[1,7], end:[11,6], down:'de-2', nDown:2, po:16,
    zones:[Z(1,4,'ucl','Champions League'),Z(5,6,'uel','Liga Europa'),Z(16,16,'po','Playoff de rebaixamento'),Z(17,18,'down','Rebaixamento')]},
  'de-2':{cc:'de', tier:2, tag:'Alemanha • 2. Bundesliga', name:'2. Bundesliga', size:18, legs:2, start:[1,7], end:[11,6], up:'de-1', nUp:2, down:'de-3', nDown:2,
    zones:[Z(1,2,'up','Acesso'),Z(17,18,'down','Rebaixamento')]},
  'de-3':{cc:'de', tier:3, tag:'Alemanha • 3. Liga', name:'3. Liga', size:20, legs:2, start:[1,7], end:[11,6], up:'de-2', nUp:2,
    zones:[Z(1,2,'up','Acesso')]},
  'fr-1':{cc:'fr', tier:1, tag:'França • Ligue 1', name:'Ligue 1', size:18, legs:2, start:[1,7], end:[11,6], down:'fr-2', nDown:2, po:16,
    zones:[Z(1,3,'ucl','Champions League'),Z(4,5,'uel','Liga Europa'),Z(16,16,'po','Playoff de rebaixamento'),Z(17,18,'down','Rebaixamento')]},
  'fr-2':{cc:'fr', tier:2, tag:'França • Ligue 2', name:'Ligue 2', size:18, legs:2, start:[1,7], end:[11,6], up:'fr-1', nUp:2, down:'fr-3', nDown:2,
    zones:[Z(1,2,'up','Acesso'),Z(17,18,'down','Rebaixamento')]},
  'fr-3':{cc:'fr', tier:3, tag:'França • National', name:'National', size:18, legs:2, start:[1,14], end:[11,6], up:'fr-2', nUp:2,
    zones:[Z(1,2,'up','Acesso')]}
};
const ZONE_CLS = {lib:'z-lib', pre:'z-pre', sula:'z-sula', ucl:'z-lib', uel:'z-sula', up:'z-up', quad:'z-up', down:'z-down', po:'z-pre'};
const SA_CC = ['cl','co','py','pe','ec','bo','ve'], EU_CC = ['nl','be','tr','sc','at','ch','gr','cz','hr','dk','ua','rs'];
const leagueKeyOfTag = tag => Object.keys(LEAGUE_DEFS).find(k=>LEAGUE_DEFS[k].tag===tag) || 'br-a';
const defOf = L => LEAGUE_DEFS[L.key] || {zones:[], legs:2};

/* data (dia do ano) numa temporada */
const dIdx = (y, m, dd) => Math.round((Date.UTC(y, m, dd) - Date.UTC(y, 0, 1)) / 864e5);
function weekdayOn(y, m, dd, wd){ const t = new Date(Date.UTC(y, m, dd)); const add = (wd - t.getUTCDay() + 7) % 7; return dIdx(y, m, dd) + add; }
const wedOf = (y, m, dd) => weekdayOn(y, m, dd, 3);
const sunOf = (y, m, dd) => weekdayOn(y, m, dd, 0);

/* turno (e returno) pelo método do círculo */
function roundRobinN(ids, legs){
  const arr = ids.slice(); if(arr.length % 2) arr.push(null);
  const n = arr.length, rounds = [];
  for(let r=0;r<n-1;r++){ const g = [];
    for(let i=0;i<n/2;i++){ const a = arr[i], b = arr[n-1-i]; if(a && b) g.push(r%2===0 ? [a,b] : [b,a]); }
    rounds.push(g); arr.splice(1,0,arr.pop()); }
  return legs===2 ? rounds.concat(rounds.map(g=>g.map(([a,b])=>[b,a]))) : rounds;
}
function standingsOf(L, upTo){
  const rows = {};
  L.teams.forEach(t=>rows[t.id]={t, j:0,v:0,e:0,dr:0,gp:0,gc:0,pts:0});
  L.results.forEach((res,r)=>{ if(!res || (upTo!=null && r>=upTo)) return; res.forEach((sc,i)=>{
    if(!sc) return; const [h,a] = L.fixtures[r][i]; const H=rows[h], A=rows[a]; if(!H||!A) return;
    H.j++;A.j++;H.gp+=sc[0];H.gc+=sc[1];A.gp+=sc[1];A.gc+=sc[0];
    if(sc[0]>sc[1]){H.v++;A.dr++;H.pts+=3;} else if(sc[0]<sc[1]){A.v++;H.dr++;A.pts+=3;} else {H.e++;A.e++;H.pts++;A.pts++;} }); });
  return Object.values(rows).sort((x,y)=>y.pts-x.pts || y.v-x.v || (y.gp-y.gc)-(x.gp-x.gc) || y.gp-x.gp || x.t.name.localeCompare(y.t.name));
}
function zoneOf(L, pos){ return (defOf(L).zones||[]).find(z=>pos>=z.from && pos<=z.to) || null; }

function teamStr(d, t){ return t ? (t.str || baseStr(t.rep||2, d.level)) : 50; }
function makeLeagueTeams(d, key, mine){
  const D = LEAGUE_DEFS[key], real = CLUBS.filter(c=>c.league===D.tag), used = new Set(Object.values(d.w.leagues||{}).flatMap(L=>L.teams.map(t=>t.name)).concat(real.map(c=>c.name)));
  const tier = key==='br-b' ? 2 : key==='br-c' ? 3 : 1;
  const avg = key.startsWith('br-') ? [3, 2, 1.2][tier-1] : 3;
  const teams = real.map(c=>({...c}));
  while(teams.length < D.size){ const f = makeFiller(D.cc, clamp(Math.round(avg + rnd(-1.2,1.2)), 1, key.startsWith('br-') ? (tier===1?4:tier===2?3:2) : 4), used); teams.push(f); }
  teams.forEach(t=>{ t.lk = key; t.str = (t.str0 && d.level!=='base' ? Math.round(t.str0) : baseStr(t.rep, d.level)) + (t.id!==d.clubId && d.mode==='treinador' && diffOf(d) ? diffOf(d).rival : 0); });
  return teams;
}
function newLeague(d, key, teams){
  const D = LEAGUE_DEFS[key];
  return {key, cc:D.cc, name: D.name + (d.level==='base' ? ' Sub-20' : ''), teams, fixtures: roundRobinN(shuffle(teams.map(t=>t.id)), D.legs), results: []};
}
/* d.w.league aponta sempre para a liga do seu clube */
function wireWorld(d){
  const w = d.w; if(!w || !w.leagues) return;
  Object.defineProperty(w, 'league', {configurable:true, enumerable:false, get(){ return this.leagues[this.lk]; }, set(v){ this.leagues[this.lk] = v; }});
  resetTeamIndex(d);
}
let TEAM_IDX = null, TEAM_IDX_W = null;
function resetTeamIndex(){ TEAM_IDX = null; TEAM_IDX_W = null; }
function teamIndex(d){
  if(TEAM_IDX && TEAM_IDX_W===d.w) return TEAM_IDX;
  const m = new Map(), w = d.w;
  Object.values(w.leagues||{}).forEach(L=>L.teams.forEach(t=>m.set(t.id, t)));
  Object.values(w.pool||{}).forEach(arr=>arr.forEach(t=>{ if(!m.has(t.id)) m.set(t.id, t); }));
  (w.cups||[]).forEach(c=>(c.extra||[]).forEach(t=>{ if(!m.has(t.id)) m.set(t.id, t); }));
  if(w.est) w.est.teams.forEach(t=>{ if(!m.has(t.id)) m.set(t.id, t); });
  TEAM_IDX = m; TEAM_IDX_W = w; return m;
}

/* mundo completo (profissional) ou só a sua liga (base) */
function buildWorld(d){
  const w = d.w, c = club(d.clubId), myKey = leagueKeyOfTag(c.league);
  w.leagues = {};
  const keys = d.level==='base' ? [myKey] : Object.keys(LEAGUE_DEFS);
  keys.forEach(k=>{ w.leagues[k] = newLeague(d, k, makeLeagueTeams(d, k)); });
  w.lk = myKey;
  if(d.level!=='base'){
    w.pool = {};
    SA_CC.concat(EU_CC).forEach(cc=>{ const used = new Set(); w.pool[cc] = Array.from({length:6}, ()=>{ const f = makeFiller(cc, randi(2,4), used); f.str = baseStr(f.rep, d.level); return f; }); });
  }
  wireWorld(d);
  // "temporada anterior" inventada: tabelas pela força e campeões
  w.qual = d.level==='base' ? null : qualifyFrom(d, fakeTables(d), fakeCupResults(d));
}
function fakeTables(d){
  const out = {};
  Object.entries(d.w.leagues).forEach(([k,L])=>{ out[k] = L.teams.map(t=>({id:t.id, s:t.str + rnd(-6,6)})).sort((a,b)=>b.s-a.s).map(x=>x.id); });
  return out;
}
function fakeCupResults(d){
  const top = k => fakeTables(d)[k] || [];
  const A = top('br-a'), lib = pick(A.slice(0,4).concat(top('ar-1').slice(0,2))), sula = pick(A.slice(4,10).concat(top('ar-1').slice(2,6)));
  const ucl = pick(['es-1','gb-1','it-1','de-1'].map(k=>top(k)[0])), uel = pick(['es-1','gb-1','it-1','de-1','pt-1'].map(k=>top(k)[randi(1,4)]));
  return {brCopa:A[randi(0,7)], brCopaVice:A[randi(3,12)], lib, sula, ucl, uel, natCup:{}};
}

/* ---------- vagas a partir das tabelas finais (regras reais) ---------- */
function qualifyFrom(d, T, R){
  const taken = new Set(), take = (list, n, extra=[]) => { const out = []; for(const id of list){ if(out.length>=n) break; if(!id || taken.has(id)) continue; out.push(id); taken.add(id); } extra.forEach(x=>{}); return out; };
  const holders = [R.lib, R.sula].filter(Boolean);
  holders.forEach(id=>taken.add(id));
  const A = T['br-a'] || [];
  // Brasil: 4 primeiros + campeão da Copa do Brasil na fase de grupos; 5º e vice da Copa na pré; 6º a 11º (e quem sobrar) na Sul-Americana
  const brG = take([...A.slice(0,4), R.brCopa, ...A.slice(4)], 5);
  const brP = take([R.brCopaVice, ...A.slice(4)], 2);
  const brS = take(A.slice(5), 6);
  const ar = T['ar-1'] || [], uy = T['uy-1'] || [];
  const arG = take(ar, 4), arP = take(ar.slice(4), 1), arS = take(ar.slice(5), 6);
  const uyG = take(uy, 2), uyP = take(uy.slice(2), 1), uyS = take(uy.slice(3), 4);
  const pool = d.w.pool || {}, saFill = n => { const out = []; let i = 0; while(out.length<n && i<200){ const cc = SA_CC[i%SA_CC.length], t = (pool[cc]||[])[Math.floor(i/SA_CC.length)]; if(t && !taken.has(t.id)){ out.push(t.id); taken.add(t.id); } i++; } return out; };
  const libG = holders.concat(brG, arG, uyG); libG.push(...saFill(28 - libG.length));
  const libP = brP.concat(arP, uyP); libP.push(...saFill(8 - libP.length));
  const sula = brS.concat(arS, uyS); sula.push(...saFill(28 - sula.length));
  // Europa
  const eT = {}; ['es-1','gb-1','it-1','de-1','fr-1','pt-1'].forEach(k=>eT[k] = T[k] || []);
  const eTaken = new Set(), eTake = (list, n) => { const out = []; for(const id of list){ if(out.length>=n) break; if(!id || eTaken.has(id)) continue; out.push(id); eTaken.add(id); } return out; };
  const uclH = [R.ucl, R.uel].filter(Boolean); uclH.forEach(id=>eTaken.add(id));
  const ucl = uclH.concat(...['es-1','gb-1','it-1','de-1'].map(k=>eTake(eT[k],4)), eTake(eT['fr-1'],3), eTake(eT['pt-1'],2));
  const uel = [].concat(...['es-1','gb-1','it-1','de-1'].map(k=>eTake(eT[k],2)), eTake(eT['fr-1'],2), eTake(eT['pt-1'],2));
  const euFill = (list, n) => { let i = 0; while(list.length<n && i<300){ const cc = EU_CC[i%EU_CC.length], t = (pool[cc]||[])[Math.floor(i/EU_CC.length)]; if(t && !eTaken.has(t.id)){ list.push(t.id); eTaken.add(t.id); } i++; } };
  euFill(ucl, 36); euFill(uel, 36);
  const champ = k => (T[k]||[])[0];
  return {libG, libP, sula, ucl, uel, prev:{...R, brA:champ('br-a'), brAVice:(T['br-a']||[])[1], leagues:Object.fromEntries(Object.keys(T).map(k=>[k, T[k][0]])), vices:Object.fromEntries(Object.keys(T).map(k=>[k, T[k][1]]))}};
}

/* ---------- motor das copas ----------
   fase: {type:'ko'|'groups'|'swiss', name, legs, dates:[dia por rodada/jogo], drawDay,
          direct:[ids] (entram direto), feeds:[{c, s, take, pot}], pots, pairs/groups/md, res, done} */
const KEY = (...a) => a.join('_');
function stageMDs(st){ return st.type==='ko' ? st.legs : st.type==='groups' ? 6 : 8; }
function gamesOf(st, md){
  const out = [];
  if(st.type==='ko'){ (st.pairs||[]).forEach((p,i)=>{ if(md>=st.legs) return; out.push({k:KEY(i,md), h: md===0 ? p[0] : p[1], a: md===0 ? p[1] : p[0], i, leg:md}); }); }
  else if(st.type==='groups'){ (st.groups||[]).forEach((g,gi)=>{ const fx = st.gfx[gi][md] || []; fx.forEach((x,k)=>out.push({k:KEY(gi,md,k), h:x[0], a:x[1], g:gi})); }); }
  else (st.md && st.md[md] || []).forEach((x,k)=>out.push({k:KEY(md,k), h:x[0], a:x[1]}));
  return out;
}
const resOf = (st, k) => st.res && st.res[k];
function simScore(d, h, a){ return quickSim(teamStr(d, teamOf(d,h)) + 2, teamStr(d, teamOf(d,a))); }
function tieOf(st, i){
  const p = st.pairs[i], legs = [];
  for(let l=0;l<st.legs;l++){ const r = resOf(st, KEY(i,l)); if(!r) return null; legs.push(l===0 ? r : [r[1], r[0]]); }
  const agg = [legs.reduce((s,r)=>s+r[0],0), legs.reduce((s,r)=>s+r[1],0)], pen = st.pen && st.pen[i];
  const w = agg[0]!==agg[1] ? (agg[0]>agg[1]?p[0]:p[1]) : pen ? (pen[0]>pen[1]?p[0]:p[1]) : null;
  return {agg, pen, w, l: w ? (w===p[0]?p[1]:p[0]) : null, legs};
}
function groupTable(d, st, gi){
  const ids = st.groups[gi], rows = {}; ids.forEach(id=>rows[id] = {t:teamOf(d,id), j:0,v:0,e:0,dr:0,gp:0,gc:0,pts:0});
  for(let md=0; md<6; md++) (st.gfx[gi][md]||[]).forEach((x,k)=>{ const r = resOf(st, KEY(gi,md,k)); if(!r) return; const H = rows[x[0]], A = rows[x[1]];
    H.j++;A.j++;H.gp+=r[0];H.gc+=r[1];A.gp+=r[1];A.gc+=r[0];
    if(r[0]>r[1]){H.v++;A.dr++;H.pts+=3;} else if(r[0]<r[1]){A.v++;H.dr++;A.pts+=3;} else {H.e++;A.e++;H.pts++;A.pts++;} });
  return Object.values(rows).sort((x,y)=>y.pts-x.pts || (y.gp-y.gc)-(x.gp-x.gc) || y.gp-x.gp || y.v-x.v);
}
function swissTable(d, st){
  const rows = {}; st.teams.forEach(id=>rows[id] = {t:teamOf(d,id), j:0,v:0,e:0,dr:0,gp:0,gc:0,pts:0});
  for(let md=0; md<8; md++) (st.md[md]||[]).forEach((x,k)=>{ const r = resOf(st, KEY(md,k)); if(!r) return; const H = rows[x[0]], A = rows[x[1]];
    H.j++;A.j++;H.gp+=r[0];H.gc+=r[1];A.gp+=r[1];A.gc+=r[0];
    if(r[0]>r[1]){H.v++;A.dr++;H.pts+=3;} else if(r[0]<r[1]){A.v++;H.dr++;A.pts+=3;} else {H.e++;A.e++;H.pts++;A.pts++;} });
  return Object.values(rows).sort((x,y)=>y.pts-x.pts || (y.gp-y.gc)-(x.gp-x.gc) || y.gp-x.gp || y.v-x.v);
}
/* sorteio de uma fase */
function entrantsOf(st){ return (st.direct||[]).concat(...(st.fed||[])); }
/* chaveamento: fase de mata-mata que só recebe os vencedores da fase anterior (sem sorteio, segue a chave) */
function isBracket(c, si){
  const st = c.stages[si], pv = c.stages[si-1];
  return !!(st && pv && st.type==='ko' && pv.type==='ko' && !(st.direct||[]).length && (st.feeds||[]).length===1
    && st.feeds[0].take==='w' && st.feeds[0].c===c.id && st.feeds[0].s===si-1 && st.feeds[0].pot==null);
}
function drawStage(d, c, si){
  const st = c.stages[si]; if(st.drawn) return;
  if(isBracket(c, si) && !c.stages[si-1].done) return;      // a chave só se define quando a fase anterior termina
  st.drawn = true; st.res = st.res || {}; st.pen = st.pen || {};
  const strOf = id => teamStr(d, teamOf(d,id));
  if(st.type==='ko'){
    if(st.pairs && st.pairs.length) return;
    if(isBracket(c, si)){ const ids = entrantsOf(st); st.pairs = []; st.bracket = true;   // vencedor do jogo 1 x vencedor do jogo 2, e assim por diante
      for(let i=0;i+1<ids.length;i+=2) st.pairs.push([ids[i], ids[i+1]]); }
    else if(st.pots && st.pots[0].length && st.pots[1].length){
      const A = shuffle(st.pots[0].slice()), B = shuffle(st.pots[1].slice());
      st.pairs = A.map((s,i)=>[s, B[i]]);                       // o cabeça de chave (pote 1) decide em casa
    } else { const ids = shuffle(entrantsOf(st)); st.pairs = []; for(let i=0;i+1<ids.length;i+=2) st.pairs.push([ids[i], ids[i+1]]); }
  } else if(st.type==='groups'){
    const ids = entrantsOf(st).slice().sort((a,b)=>strOf(b)-strOf(a)), n = ids.length/4;
    for(let tries=0; tries<40; tries++){
      const pots = [0,1,2,3].map(p=>shuffle(ids.slice(p*n, p*n+n)));
      const groups = Array.from({length:n}, (_,g)=>pots.map(p=>p[g]));
      const clash = groups.some(g=>{ const cc = g.map(id=>(teamOf(d,id)||{}).cc); return new Set(cc).size < cc.length - 1; });
      st.groups = groups; if(!clash) break;
    }
    st.gfx = st.groups.map(g=>roundRobinN(g, 2));
  } else {
    const ids = entrantsOf(st).slice(); st.teams = ids; st.md = swissDraw(ids);
  }
}
/* fase de liga (36 clubes, 8 rivais diferentes cada) */
function swissDraw(ids){
  for(let attempt=0; attempt<60; attempt++){
    const met = new Map(ids.map(id=>[id, new Set()])), home = new Map(ids.map(id=>[id,0])), md = []; let ok = true;
    for(let r=0; r<8 && ok; r++){
      let pairs = null;
      for(let t=0; t<80 && !pairs; t++){
        const pool = shuffle(ids.slice()), out = []; let fail = false;
        while(pool.length){ const a = pool.shift(); const j = pool.findIndex(b=>!met.get(a).has(b)); if(j<0){ fail = true; break; } const b = pool.splice(j,1)[0]; out.push([a,b]); }
        if(!fail) pairs = out;
      }
      if(!pairs){ ok = false; break; }
      md.push(pairs.map(([a,b])=>{ met.get(a).add(b); met.get(b).add(a);
        const h = home.get(a) < home.get(b) || (home.get(a)===home.get(b) && Math.random()<.5) ? a : b, aw = h===a ? b : a;
        home.set(h, home.get(h)+1); return [h, aw]; }));
    }
    if(ok) return md;
  }
  return Array.from({length:8}, ()=>{ const p = shuffle(ids.slice()), out = []; for(let i=0;i+1<p.length;i+=2) out.push([p[i],p[i+1]]); return out; });
}
/* simula uma rodada/jogo da fase (o que ainda não tem resultado) */
function simStageMD(d, c, si, md, pre={}){
  const st = c.stages[si]; if(!st.drawn) drawStage(d, c, si);
  gamesOf(st, md).forEach(g=>{
    if(resOf(st, g.k)) return;
    const o = pre[g.k]; const sc = o ? o.final : simScore(d, g.h, g.a);
    st.res[g.k] = sc;
    creditMatch(d, c.id, [g.h, g.a], sc, o ? o.goals.map(x=>({t:x.s===0?g.h:g.a, n:x.n})) : null);
    // pênaltis no jogo único ou na volta com agregado empatado
    if(st.type==='ko' && md===st.legs-1){ const T = tieOf(st, g.i); if(T && T.agg[0]===T.agg[1] && !st.pen[g.i]){
      const p = st.pairs[g.i]; st.pen[g.i] = o && o.pen ? (md===0 ? o.pen : [o.pen[1], o.pen[0]]) : penalties(teamStr(d,teamOf(d,p[0])), teamStr(d,teamOf(d,p[1]))); } }
  });
  if(md === stageMDs(st)-1) closeStage(d, c, si);
}
function closeStage(d, c, si){
  const st = c.stages[si]; if(st.done) return; st.done = true;
  const out = {};
  if(st.type==='ko'){ const T = st.pairs.map((p,i)=>tieOf(st,i)); out.w = T.map(t=>t.w); out.l = T.map(t=>t.l); }
  else if(st.type==='groups'){ [1,2,3,4].forEach(p=>out['p'+p] = st.groups.map((g,gi)=>groupTable(d, st, gi)[p-1].t.id)); }
  else { const tb = swissTable(d, st).map(r=>r.t.id); out.top8 = tb.slice(0,8); out.s9 = tb.slice(8,16); out.s17 = tb.slice(16,24); out.rank = tb; }
  st.out = out;
  // eliminação do seu time
  const mine = d.clubId, wasIn = entrantsOf(st).includes(mine) || (st.teams||[]).includes(mine);
  const goesOn = (cc, s) => (cc.stages[s] ? true : false);
  // alimenta as próximas fases (desta e de outras copas)
  (d.w.cups||[]).forEach(cc=>cc.stages.forEach(s2=>(s2.feeds||[]).forEach((f,fi)=>{
    if(f.c!==c.id || f.s!==si) return;
    const ids = (f.take==='w' ? out.w : f.take==='l' ? out.l : out[f.take]) || [];
    s2.fed = s2.fed || []; s2.fed[fi] = ids.slice();
    if(f.pot!=null){ s2.pots = s2.pots || [[],[]]; s2.pots[f.pot] = s2.pots[f.pot].concat(ids); }
  })));
  // fase seguinte pelo chaveamento: já sai definida, sem sorteio
  if(isBracket(c, si+1)){ const nx = c.stages[si+1]; drawStage(d, c, si+1);
    const g = myGame(d, c, si+1, 0);
    if(g){ const o = teamOf(d, g.h===mine ? g.a : g.h); news(d,'git-merge',`Pelo chaveamento da ${c.name}, ${myTeam(d).name} pega o ${o.name} ${/^(oitavas|quartas|semis)/i.test(nx.name) ? 'nas' : 'na'} ${nx.name.toLowerCase()}.`); } }
  if(si === c.stages.length-1){
    const T = st.type==='ko' ? tieOf(st, 0) : null;
    c.champion = T ? T.w : (out.rank||[])[0]; c.runnerUp = T ? T.l : (out.rank||[])[1];
    if(c.champion===mine) winTrophy(d, c.kind==='super' ? 'super' : c.kind, c.name);
    else if(c.champion && (wasIn || c.followed)) news(d,'trophy',`${teamOf(d,c.champion).name} é campeão da ${c.name}.`);
    if(c.runnerUp===mine && d.mode==='treinador'){ const t = myTeam(d), vp = ({copa:t.rep*0.35, cont:t.rep*.9, est:t.rep*.12, super:t.rep*.15}[c.kind] || 0) * (d.level==='base'?.15:1);
      if(vp > 0){ d.w.money += vp; addTransfer(d, vp); news(d,'medal',`Vice da ${c.name}: premiação de ${moneyM(vp)} (caixa e verba de transferências).`); } }
    if(c.onEnd) COMP_HOOKS[c.onEnd] && COMP_HOOKS[c.onEnd](d, c);
  } else if(wasIn && st.type==='ko'){
    if(out.l.includes(mine)) news(d,'circle-x',`${myTeam(d).name} está eliminado da ${c.name} (${st.name.toLowerCase()}).`);
  } else if(wasIn && st.type!=='ko'){
    const nextIn = (d.w.cups||[]).some(cc=>cc.stages.some(s2=>(s2.feeds||[]).some((f,fi)=>f.c===c.id && f.s===si && (s2.fed||[])[fi] && s2.fed[fi].includes(mine))));
    if(nextIn) news(d,'circle-check',`${myTeam(d).name} se classifica na ${c.name}.`);
    else news(d,'circle-x',`${myTeam(d).name} está eliminado da ${c.name} (${st.name.toLowerCase()}).`);
  }
  resetTeamIndex();
}
const COMP_HOOKS = {};

/* ---------- participação do seu time ---------- */
function compTeams(c){ const s = new Set(); c.stages.forEach(st=>{ entrantsOf(st).forEach(id=>s.add(id)); (st.teams||[]).forEach(id=>s.add(id)); (st.pots||[]).forEach(p=>p.forEach(id=>s.add(id))); }); return s; }
function inComp(d, c){ return !!c && compTeams(c).has(d.clubId); }
function aliveIn(d, c){
  if(!inComp(d, c) || c.champion) return false;
  // ainda tem fase em que ele está (ou pode estar) e não foi eliminado
  for(let si=c.stages.length-1; si>=0; si--){ const st = c.stages[si];
    const has = entrantsOf(st).includes(d.clubId) || (st.teams||[]).includes(d.clubId) || (st.pots||[]).some(p=>p.includes(d.clubId));
    if(has){ if(!st.done) return true; const o = st.out; if(st.type==='ko') return !o.l.includes(d.clubId) && si < c.stages.length-1;
      return (d.w.cups||[]).some(cc=>cc.stages.some(s2=>(s2.feeds||[]).some((f,fi)=>f.c===c.id && f.s===si && (s2.fed||[])[fi] && s2.fed[fi].includes(d.clubId)))); } }
  return false;
}
function myGame(d, c, si, md){
  const st = c && c.stages[si]; if(!st || !st.drawn) return null;
  const g = gamesOf(st, md).find(x=>x.h===d.clubId || x.a===d.clubId);
  return g || null;
}
function stageLabel(st, md, g){
  if(st.type==='ko') return st.legs===2 ? `${st.name} • ${md===0?'Ida':'Volta'}` : st.name;
  if(st.type==='groups') return `${st.name} • ${md+1}ª rodada${g && g.g!=null ? ' • Grupo '+String.fromCharCode(65+g.g) : ''}`;
  return `${st.name} • ${md+1}ª rodada`;
}
function compStageText(d, c){
  if(!c) return '—';
  if(c.champion===d.clubId) return 'Campeão';
  if(c.runnerUp===d.clubId) return 'Vice';
  let last = null;
  c.stages.forEach(st=>{ if(entrantsOf(st).includes(d.clubId) || (st.teams||[]).includes(d.clubId) || (st.pots||[]).some(p=>p.includes(d.clubId))) last = st; });
  if(!last) return inComp(d,c) ? 'Em disputa' : '—';
  return aliveIn(d, c) ? `${last.name} (em disputa)` : last.name;
}
/* até onde chegou: 0 nada … 5 campeão (para os objetivos) */
function compReach(d, c){
  if(!c || !inComp(d,c)) return 0; if(c.champion===d.clubId) return 5; if(c.runnerUp===d.clubId) return 4;
  const ko = c.stages.filter(s=>s.type==='ko'), n = ko.length; let r = 0;
  ko.forEach((st,i)=>{ if(entrantsOf(st).includes(d.clubId) || (st.pots||[]).some(p=>p.includes(d.clubId)) || (st.pairs||[]).some(p=>p.includes(d.clubId))) r = Math.max(r, 4 - (n-1-i)); });
  return Math.max(0, r);
}

/* ---------- copas da temporada ---------- */
function natCupName(cc){ return {br:'Copa do Brasil', ar:'Copa Argentina', uy:'Copa AUF Uruguay', pt:'Taça de Portugal', es:'Copa del Rey', gb:'FA Cup', it:'Coppa Italia', de:'DFB-Pokal', fr:'Coupe de France'}[cc] || 'Copa Nacional'; }
function natSuperName(cc){ return {br:'Supercopa Rei', ar:'Supercopa Argentina', uy:'Supercopa Uruguaya', pt:'Supertaça Cândido de Oliveira', es:'Supercopa de España', gb:'Community Shield', it:'Supercoppa Italiana', de:'DFL-Supercup', fr:'Trophée des Champions'}[cc] || 'Supercopa'; }
function mkStage(type, name, o={}){ return Object.assign({type, name, legs:1, direct:[], feeds:[], res:{}, pen:{}, done:false, drawn:false}, o); }
function fillerTeams(d, cc, n, repLo, repHi){
  const used = new Set(), out = [];
  for(let i=0;i<n;i++){ const f = makeFiller(cc, randi(repLo, repHi), used); f.str = baseStr(f.rep, d.level); out.push(f); }
  return out;
}
function buildSeasonComps(d){
  const w = d.w, y = w.season, me = myTeam(d), cc = me.cc || 'br', base = d.level==='base', cups = [];
  const Lk = k => (w.leagues[k] ? w.leagues[k].teams.map(t=>t.id) : []);
  if(base){
    // Sub-20: copa nacional da categoria (mata-mata em jogo único)
    const teams = Lk(w.lk), extra = fillerTeams(d, cc, 32 - teams.length, 1, 3);
    const days = [wedOf(y,3,8), wedOf(y,5,10), wedOf(y,7,12), wedOf(y,8,16), wedOf(y,9,14)];
    cups.push({id:'copa', kind:'copa', name: natCupName(cc)+' Sub-20', extra, stages:[
      mkStage('ko','16 avos de final',{direct:teams.concat(extra.map(t=>t.id)), dates:[days[0]], drawDay:days[0]-8}),
      mkStage('ko','Oitavas de final',{feeds:[{c:'copa',s:0,take:'w'}], dates:[days[1]], drawDay:days[1]-8}),
      mkStage('ko','Quartas de final',{feeds:[{c:'copa',s:1,take:'w'}], dates:[days[2]], drawDay:days[2]-8}),
      mkStage('ko','Semifinal',{feeds:[{c:'copa',s:2,take:'w'}], dates:[days[3]], drawDay:days[3]-8}),
      mkStage('ko','Final',{feeds:[{c:'copa',s:3,take:'w'}], dates:[days[4]], drawDay:days[4]-8})]});
    w.cups = cups; resetTeamIndex(); return;
  }
  const Q = w.qual, P = Q.prev;
  /* Copa do Brasil: Série B e C (e convidados) da 3ª fase; Série A entra na 5ª; ida e volta da 5ª à semi; final única */
  const brX = fillerTeams(d, 'br', 8, 1, 2);
  const cdb = {id:'cdb', kind:'copa', name:'Copa do Brasil', extra:brX, followed:true, stages:[
    mkStage('ko','3ª fase',{direct:Lk('br-b').concat(Lk('br-c'), brX.map(t=>t.id)), dates:[wedOf(y,2,11)], drawDay:wedOf(y,2,11)-6}),
    mkStage('ko','4ª fase',{feeds:[{c:'cdb',s:0,take:'w'}], dates:[wedOf(y,2,18)], drawDay:wedOf(y,2,18)-4}),
    mkStage('ko','5ª fase',{legs:2, direct:Lk('br-a'), feeds:[{c:'cdb',s:1,take:'w'}], dates:[wedOf(y,3,22), wedOf(y,4,13)], drawDay:wedOf(y,3,10)}),
    mkStage('ko','Oitavas de final',{legs:2, feeds:[{c:'cdb',s:2,take:'w'}], dates:[wedOf(y,6,29), wedOf(y,7,5)], drawDay:wedOf(y,6,8)}),
    mkStage('ko','Quartas de final',{legs:2, feeds:[{c:'cdb',s:3,take:'w'}], dates:[wedOf(y,7,26), wedOf(y,8,9)], drawDay:wedOf(y,7,14)}),
    mkStage('ko','Semifinal',{legs:2, feeds:[{c:'cdb',s:4,take:'w'}], dates:[wedOf(y,9,28), wedOf(y,10,4)], drawDay:wedOf(y,9,14)}),
    mkStage('ko','Final',{feeds:[{c:'cdb',s:5,take:'w'}], dates:[sunOf(y,11,6)], drawDay:sunOf(y,11,6)-10})]};
  cups.push(cdb);
  /* Libertadores: pré (ida e volta) → 8 grupos de 4 → oitavas … final única; 3º dos grupos vai à Sul-Americana */
  const KOd = (m1,d1,m2,d2) => [wedOf(y,m1,d1), wedOf(y,m2,d2)];
  cups.push({id:'lib', kind:'cont', name:'Copa Libertadores', followed:true, stages:[
    mkStage('ko','Fase preliminar',{legs:2, direct:Q.libP, dates:KOd(1,4,1,11), drawDay:wedOf(y,1,4)-10}),
    mkStage('groups','Fase de grupos',{direct:Q.libG, feeds:[{c:'lib',s:0,take:'w'}], dates:[wedOf(y,3,1),wedOf(y,3,15),wedOf(y,3,29),wedOf(y,4,13),wedOf(y,4,20),wedOf(y,4,27)], drawDay:wedOf(y,2,18)+2}),
    mkStage('ko','Oitavas de final',{legs:2, feeds:[{c:'lib',s:1,take:'p2',pot:0},{c:'lib',s:1,take:'p1',pot:1}], dates:KOd(7,12,7,19), drawDay:wedOf(y,5,1)}),
    mkStage('ko','Quartas de final',{legs:2, feeds:[{c:'lib',s:2,take:'w'}], dates:KOd(8,16,8,23), drawDay:wedOf(y,7,26)}),
    mkStage('ko','Semifinal',{legs:2, feeds:[{c:'lib',s:3,take:'w'}], dates:KOd(9,21,9,28), drawDay:wedOf(y,9,1)}),
    mkStage('ko','Final',{feeds:[{c:'lib',s:4,take:'w'}], dates:[sunOf(y,10,22)], drawDay:sunOf(y,10,22)-14})]});
  cups.push({id:'sula', kind:'cont', name:'Copa Sul-Americana', followed:true, stages:[
    mkStage('groups','Fase de grupos',{direct:Q.sula, feeds:[{c:'lib',s:0,take:'l'}], dates:[wedOf(y,3,2),wedOf(y,3,16),wedOf(y,3,30),wedOf(y,4,14),wedOf(y,4,21),wedOf(y,4,28)].map(x=>x+1), drawDay:wedOf(y,2,18)+3}),
    mkStage('ko','Playoffs das oitavas',{legs:2, feeds:[{c:'lib',s:1,take:'p3',pot:0},{c:'sula',s:0,take:'p2',pot:1}], dates:KOd(6,15,6,22).map(x=>x+1), drawDay:wedOf(y,5,1)+1}),
    mkStage('ko','Oitavas de final',{legs:2, feeds:[{c:'sula',s:1,take:'w',pot:0},{c:'sula',s:0,take:'p1',pot:1}], dates:KOd(7,12,7,19).map(x=>x+1), drawDay:wedOf(y,6,22)+4}),
    mkStage('ko','Quartas de final',{legs:2, feeds:[{c:'sula',s:2,take:'w'}], dates:KOd(8,16,8,23).map(x=>x+1), drawDay:wedOf(y,7,26)+1}),
    mkStage('ko','Semifinal',{legs:2, feeds:[{c:'sula',s:3,take:'w'}], dates:KOd(9,21,9,28).map(x=>x+1), drawDay:wedOf(y,9,1)+1}),
    mkStage('ko','Final',{feeds:[{c:'sula',s:4,take:'w'}], dates:[weekdayOn(y,10,15,6)], drawDay:weekdayOn(y,10,15,6)-14})]});
  /* Champions e Liga Europa: fase de liga (36 clubes, 8 jogos) → playoffs (9º–24º) → oitavas … final única */
  const euro = (id, name, entrants, off, finalDay) => ({id, kind:'cont', name, followed:true, stages:[
    mkStage('swiss','Fase de liga',{direct:entrants, dates:[wedOf(y,1,17),wedOf(y,2,3),wedOf(y,2,17),wedOf(y,2,31),wedOf(y,3,14),wedOf(y,3,28),wedOf(y,4,12),wedOf(y,4,26)].map(x=>x+off), drawDay:wedOf(y,1,6)+off}),
    mkStage('ko','Playoffs',{legs:2, feeds:[{c:id,s:0,take:'s17',pot:0},{c:id,s:0,take:'s9',pot:1}], dates:KOd(5,16,5,23).map(x=>x+off), drawDay:wedOf(y,5,2)+off}),
    mkStage('ko','Oitavas de final',{legs:2, feeds:[{c:id,s:1,take:'w',pot:0},{c:id,s:0,take:'top8',pot:1}], dates:KOd(7,19,7,26).map(x=>x+off), drawDay:wedOf(y,6,28)+off}),
    mkStage('ko','Quartas de final',{legs:2, feeds:[{c:id,s:2,take:'w'}], dates:KOd(8,23,8,30).map(x=>x+off), drawDay:wedOf(y,8,2)+off}),
    mkStage('ko','Semifinal',{legs:2, feeds:[{c:id,s:3,take:'w'}], dates:KOd(9,21,9,28).map(x=>x+off), drawDay:wedOf(y,9,2)+off}),
    mkStage('ko','Final',{feeds:[{c:id,s:4,take:'w'}], dates:[finalDay], drawDay:finalDay-14})]});
  cups.push(euro('ucl','UEFA Champions League', Q.ucl, 0, weekdayOn(y,10,21,6)), euro('uel','UEFA Europa League', Q.uel, 1, wedOf(y,10,11)));
  /* supercopas (jogo único) */
  const sup = (id, name, a, b, day, followed) => a && b && a!==b ? {id, kind:'super', name, followed, stages:[mkStage('ko','Final',{pairs:[[a,b]], drawn:true, dates:[day]})]} : null;
  const rec = P.lib && P.sula && P.lib!==P.sula ? {id:'recopa', kind:'super', name:'Recopa Sul-Americana', stages:[mkStage('ko','Final',{legs:2, pairs:[[P.sula, P.lib]], drawn:true, dates:[wedOf(y,1,18), wedOf(y,1,25)]})]} : null;
  const brSup = sup('superbr', natSuperName('br'), P.brA, P.brCopa!==P.brA ? P.brCopa : P.brAVice, sunOf(y,1,1)-7);
  const uefa = sup('superuefa', 'Supercopa da UEFA', P.ucl, P.uel, wedOf(y,7,12));
  [brSup, rec, uefa].forEach(x=>x && cups.push(x));
  // copa e supercopa do seu país (fora do Brasil)
  if(cc!=='br' && w.leagues[w.lk]){
    const teams = Lk(w.lk), extra = fillerTeams(d, cc, 32 - teams.length, 1, 3), D = [wedOf(y,1,25), wedOf(y,3,8), wedOf(y,5,10), wedOf(y,8,13), wedOf(y,9,18)];
    cups.push({id:'natcup', kind:'copa', name:natCupName(cc), extra, stages:[
      mkStage('ko','16 avos de final',{direct:teams.concat(extra.map(t=>t.id)), dates:[D[0]], drawDay:D[0]-8}),
      mkStage('ko','Oitavas de final',{feeds:[{c:'natcup',s:0,take:'w'}], dates:[D[1]], drawDay:D[1]-8}),
      mkStage('ko','Quartas de final',{feeds:[{c:'natcup',s:1,take:'w'}], dates:[D[2]], drawDay:D[2]-8}),
      mkStage('ko','Semifinal',{legs: ['es','it'].includes(cc) ? 2 : 1, feeds:[{c:'natcup',s:2,take:'w'}], dates: ['es','it'].includes(cc) ? [D[3], D[3]+21] : [D[3]], drawDay:D[3]-8}),
      mkStage('ko','Final',{feeds:[{c:'natcup',s:3,take:'w'}], dates:[D[4]+28], drawDay:D[4]+14})]});
    const lc = P.leagues[w.lk], lv = P.vices[w.lk], cupC = (P.natCup||{})[cc] || lv;
    if(['es','it'].includes(cc)){
      const four = [lc, lv, cupC].filter((x,i,a)=>x && a.indexOf(x)===i); while(four.length<4){ const nx = (w.leagues[w.lk].teams.map(t=>t.id)).find(id=>!four.includes(id)); four.push(nx); }
      cups.push({id:'natsuper', kind:'super', name:natSuperName(cc), stages:[
        mkStage('ko','Semifinal',{pairs:[[four[0],four[3]],[four[1],four[2]]], drawn:true, dates:[wedOf(y,0,8)]}),
        mkStage('ko','Final',{feeds:[{c:'natsuper',s:0,take:'w'}], dates:[sunOf(y,0,12)], drawDay:sunOf(y,0,12)-3})]});
    } else { const s2 = sup('natsuper', natSuperName(cc), lc, cupC!==lc ? cupC : lv, sunOf(y,0,26)); if(s2) cups.push(s2); }
  }
  /* Série C: quadrangulares de acesso (1º,4º,5º,8º × 2º,3º,6º,7º) e final em ida e volta */
  if(w.leagues['br-c']){
    const qd = [wedOf(y,8,2)+4, wedOf(y,8,9)+4, wedOf(y,8,16)+4, wedOf(y,8,23)+4, wedOf(y,8,30)+4, wedOf(y,9,7)+4];
    cups.push({id:'quad', kind:'quad', name:'Série C • Quadrangulares de acesso', onEnd:'quad', stages:[
      mkStage('groups','Quadrangulares',{fromLeague:'br-c', dates:qd, drawDay:qd[0]-5}),
      mkStage('ko','Final',{legs:2, feeds:[{c:'quad',s:0,take:'p1'}], dates:[qd[5]+7, qd[5]+14], drawDay:qd[5]+2})]});
  }
  /* Intercontinental: campeões da Libertadores e da Champions */
  cups.push({id:'inter', kind:'super', name:'Copa Intercontinental', followed:true, stages:[mkStage('ko','Final',{feeds:[{c:'lib',s:5,take:'w'},{c:'ucl',s:5,take:'w'}], dates:[sunOf(y,11,6)+7], drawDay:sunOf(y,11,6)+2})]});
  // nenhuma fase é sorteada antes de a fase que a alimenta terminar
  for(let pass=0; pass<3; pass++) cups.forEach(c=>c.stages.forEach(st=>(st.feeds||[]).forEach(f=>{
    const src = (cups.find(x=>x.id===f.c)||{stages:[]}).stages[f.s]; if(!src || !src.dates) return;
    const last = Math.max(...src.dates);
    if(st.drawDay!=null && st.drawDay <= last) st.drawDay = last + 1;
    if(st.dates && st.dates[0] <= (st.drawDay ?? last)) st.dates = st.dates.map((x,i)=>Math.max(x, (st.drawDay ?? last) + 2 + i*7));
  })));
  w.cups = cups; resetTeamIndex();
}
/* entra na fase os times da tabela (quadrangular da Série C) */
function prepStageFromLeague(d, c, si){
  const st = c.stages[si]; if(!st.fromLeague || st.drawn) return;
  const L = d.w.leagues[st.fromLeague]; syncLeague(d, L, 1);
  const tb = standingsOf(L).map(r=>r.t.id);
  st.groups = [[tb[0],tb[3],tb[4],tb[7]], [tb[1],tb[2],tb[5],tb[6]]]; st.direct = st.groups.flat();
  st.gfx = st.groups.map(g=>roundRobinN(g, 2)); st.drawn = true; st.res = st.res || {}; st.pen = st.pen || {};
}

/* ---------- ligas no ritmo do calendário ---------- */
function leagueDays(d, L){
  const D = defOf(L), y = d.w.season, s = sunOf(y, D.start[0], D.start[1]), e = sunOf(y, D.end[0], D.end[1]), n = L.fixtures.length;
  if(n - 1 <= Math.floor((e-s)/7)) return L.fixtures.map((_,r)=> n>1 ? s + Math.round((e-s)*r/(n-1)/7)*7 : s);
  // calendário apertado: rodadas também às quartas-feiras (domingo / quarta), sempre com pelo menos 3 dias entre elas
  const out = []; let last = -99;
  for(let r=0;r<n;r++){ let x = s + Math.round((e-s)*r/(n-1)); const wd = (x - s) % 7; x += wd <= 1 ? -wd : wd <= 4 ? 3 - wd : 7 - wd; if(x < last + 3) x = last + 3 + ((last + 3 - s) % 7 === 0 || (last + 3 - s) % 7 === 3 ? 0 : 0); out.push(x); last = x; }
  return out;
}
function syncLeague(d, L, frac){
  const target = Math.min(L.fixtures.length, Math.floor(frac * L.fixtures.length + 1e-6));
  for(let r=0; r<target; r++){ if(L.results[r]) continue;
    L.results[r] = L.fixtures[r].map(g=>{ const sc = simScore(d, g[0], g[1]); creditMatch(d, 'L:'+L.key, g, sc); return sc; });
    if(typeof roundNews==='function' && !d.w.worldDone) roundNews(d, L, r); }
}
function syncLeagues(d){
  const w = d.w, day = w.date || 0;
  Object.values(w.leagues||{}).forEach(L=>{ if(L.key===w.lk) return;
    const days = leagueDays(d, L); let n = 0; days.forEach(x=>{ if(x <= day) n++; });
    syncLeague(d, L, n / L.fixtures.length); });
}

/* ---------- fim de temporada: acesso, rebaixamento e vagas ---------- */
COMP_HOOKS.quad = (d, c) => { d.w.quadDone = true; };
function finishWorldSeason(d){
  const w = d.w; if(w.worldDone) return; w.worldDone = true;
  Object.values(w.leagues).forEach(L=>syncLeague(d, L, 1));
  // copas que ficaram para trás (se algum evento não foi processado)
  (w.cal||[]).forEach(e=>{ if(e.done) return; if(e.type==='match' && e.comp && e.comp!=='liga' && e.comp!=='est'){ const c = cupOf(d,e.comp); if(c){ simStageMD(d, c, e.st, e.md); } e.done = true; }
    else if(e.type==='draw' && e.comp){ const c = cupOf(d,e.comp); if(c){ prepStageFromLeague(d,c,e.st); drawStage(d,c,e.st); } e.done = true; } });
}
function worldNewSeason(d){
  const w = d.w; finishWorldSeason(d);
  const T = {}; Object.entries(w.leagues).forEach(([k,L])=>T[k] = standingsOf(L).map(r=>r.t.id));
  const champOf = id => { const c = cupOf(d,id); return c ? c.champion : null; };
  if(d.level!=='base'){
    const cdb = cupOf(d,'cdb'), nat = cupOf(d,'natcup'), natCup = {}; if(nat) natCup[myTeam(d).cc] = nat.champion;
    w.qual = qualifyFrom(d, T, {brCopa:cdb&&cdb.champion, brCopaVice:cdb&&cdb.runnerUp, lib:champOf('lib'), sula:champOf('sula'), ucl:champOf('ucl'), uel:champOf('uel'), natCup});
    // acesso e rebaixamento em todas as divisões de cada país (Série C: os 2 primeiros de cada quadrangular sobem)
    const q = cupOf(d,'quad'); let upC = T['br-c'] ? T['br-c'].slice(0,4) : [];
    if(q && q.stages[0].done){ upC = []; [0,1].forEach(gi=>groupTable(d, q.stages[0], gi).slice(0,2).forEach(r=>upC.push(r.t.id))); }
    const move = (ids, from, to) => ids.forEach(id=>{ const i = from.teams.findIndex(t=>t.id===id); if(i<0) return; const t = from.teams.splice(i,1)[0]; t.lk = to.key; to.teams.push(t); });
    const moves = [];
    Object.keys(w.leagues).forEach(k=>{ const D = LEAGUE_DEFS[k]; if(!D || !D.down || !w.leagues[D.down] || !T[k] || !T[D.down]) return;
      const n = Math.min(D.nDown || 0, (LEAGUE_DEFS[D.down]||{}).nUp || D.nDown || 0); if(!n) return;
      const down = T[k].slice(-n), up = (D.down==='br-c' ? upC : T[D.down]).slice(0, n);
      moves.push([down, w.leagues[k], w.leagues[D.down]], [up, w.leagues[D.down], w.leagues[k]]); });
    moves.forEach(([ids, a, b])=>move(ids, a, b));
    // ligas antigas (antes das divisões reais): completa com clubes gerados se faltar alguém
    const usedNames = new Set(Object.values(w.leagues).flatMap(L=>L.teams.map(t=>t.name)));
    Object.entries(w.leagues).forEach(([k,L])=>{ const D = LEAGUE_DEFS[k]; if(!D) return;
      while(L.teams.length < D.size){ const f = makeFiller(D.cc, randi(1,2), usedNames); f.lk = k; f.str = baseStr(f.rep, d.level); L.teams.push(f); }
      while(L.teams.length > D.size + 2){ const tb = standingsOf(L).map(r=>r.t.id).reverse(); const id = tb.find(x=>x!==d.clubId && L.teams.find(t=>t.id===x && t.filler)); if(!id) break; L.teams.splice(L.teams.findIndex(t=>t.id===id), 1); } });
    // notícias do seu clube
    const me = d.clubId, myK = Object.keys(w.leagues).find(k=>w.leagues[k].teams.some(t=>t.id===me));
    if(myK && myK!==w.lk){
      const up = (LEAGUE_DEFS[myK]||{tier:9}).tier < (LEAGUE_DEFS[w.lk]||{tier:9}).tier;
      news(d, up?'arrow-up':'arrow-down', `${myTeam(d).name} ${up?'conquista o acesso à':'é rebaixado para a'} ${LEAGUE_DEFS[myK].name}.`);
      w.moved = up ? 'up' : 'down'; w.lk = myK;
    } else w.moved = null;
  }
  // força dos times muda um pouco e novas tabelas
  Object.values(w.leagues).forEach(L=>{ L.teams.forEach(t=>{ if(t.id!==d.clubId) t.str = clamp(t.str + randi(-2,2), 38, 92); });
    L.fixtures = roundRobinN(shuffle(L.teams.map(t=>t.id)), defOf(L).legs); L.results = []; L.name = LEAGUE_DEFS[L.key].name + (d.level==='base'?' Sub-20':''); });
  w.worldDone = false; w.quadDone = false; resetTeamIndex();
}

/* ---------- calendário ---------- */
function compEvents(d){
  const ev = [];
  (d.w.cups||[]).forEach(c=>c.stages.forEach((st,si)=>{
    if(!st.drawn && st.drawDay!=null && !isBracket(c, si)) ev.push({type:'draw', comp:c.id, st:si, day:st.drawDay});
    for(let md=0; md<stageMDs(st); md++) ev.push({type:'match', comp:c.id, st:si, md, day:st.dates[md]});
  }));
  return ev;
}
/* evento que para o "Seguir" (os outros são processados sozinhos) */
function isStop(d, e){
  if(!e) return true;
  if(e.type==='match'){ if(e.comp==='liga' || e.comp==='est') return true; return eventMine(d, e); }
  if(e.type==='draw'){ const c = cupOf(d,e.comp); if(!c || isBracket(c, e.st)) return false; const st = c.stages[e.st];
    return entrantsOf(st).includes(d.clubId) || (st.pots||[]).some(p=>p.includes(d.clubId)); }
  return true;
}
function runSilent(d, e){
  const c = cupOf(d, e.comp);
  if(e.type==='draw'){ if(c){ prepStageFromLeague(d, c, e.st); drawStage(d, c, e.st); } }
  else if(e.type==='match' && c){ simStageMD(d, c, e.st, e.md); }
  e.done = true;
}
