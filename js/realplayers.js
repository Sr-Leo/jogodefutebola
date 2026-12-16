/* =========================================================
   v0.38 — jogadores reais (EA SPORTS FC 26) nos clubes reais:
   elenco do seu clube, elencos dos outros clubes, mercado,
   artilheiros/destaques e o valor de mercado de verdade.
   Clubes sem dados (divisões inferiores sem licença) continuam
   com jogadores gerados.
   ========================================================= */
const RP_ATTR = ['vel','res','for','dri','pas','vis','cru','fin','chu','cab','mar','des','pos'];
const RP_GK = ['ref','ela','mao','sai','gpo','rep'];
const realRows = id => (typeof REAL_PLAYERS!=='undefined' && REAL_PLAYERS[id]) || null;
function realPlayer(row, team){
  const [n, pos, p2, age, ovrFC, potFC, nat, foot, mv, wg, at, tags, num, h] = row;
  const p = {id:nid(), name:n, nat, pos, age, ovr:ovrFC, pot:potFC, energy:100, inj:0, goals:0, apps:0, rsum:0, real:true,
    foot: foot==='E' ? 'Esquerda' : 'Direita', tags: tags ? tags.split(',') : [], num: num || null, hcm: h || null};
  p.at = {};
  if(!at){ p.at = genAttrs(pos, ovrFC); }
  else if(pos==='GOL'){ RP_GK.forEach((k,i)=>p.at[k] = at[i]); RP_ATTR.forEach(k=>p.at[k] = clamp(Math.round(15 + Math.random()*20), 10, 45)); }
  else { RP_ATTR.forEach((k,i)=>p.at[k] = at[i]); RP_GK.forEach(k=>p.at[k] = randi(8, 16)); }
  p.pos2 = p2 ? p2.split('/').filter(r=>r && r!==pos) : [];
  p.ovr = Math.round(attrOvr(p.at, pos));
  p.pot = clamp(p.ovr + Math.max(0, potFC - ovrFC), p.ovr, 97);
  // valor e salário de mercado reais, que depois acompanham a evolução do jogador
  if(mv > 0){ p.mv0 = mv; p.mvO = p.ovr; p.mvA = age; }
  if(wg > 0) p.wg0 = wg;
  if(team){ p.from = team.name; p.fromId = team.id; }
  return p;
}
function realSquad(teamId, n){
  const R = realRows(teamId); if(!R) return null;
  const t = club(teamId);
  return R.slice(0, n || 30).map(r=>realPlayer(r, t));
}
/* valor: o real (EA FC) corrigido pela mudança de geral e de idade; sem dado real, a fórmula do jogo */
{ const _pv = pValue;
  const ageF = a => a<=21?1.4:a<=25?1.2:a<=29?1:a<=32?.7:.4;
  pValue = function(p){
    if(p && p.mv0){ return Math.max(.02, p.mv0 * Math.exp(((p.ovr||0) - (p.mvO||p.ovr||0))/6) * ageF(p.age)/ageF(p.mvA||p.age)); }
    return _pv(p);
  };
}
/* elenco inicial do seu clube: os jogadores reais (completa posições que faltarem) */
{ const _ms = makeSquad;
  makeSquad = function(str, cc, level, teamId){
    if(teamId && level!=='base'){ const R = realSquad(teamId, 30);
      if(R && R.length >= 16){
        R.forEach(p=>{ delete p.from; delete p.fromId; });
        const gen = _ms(str, cc, level), need = {...SQUAD_SHAPE};
        R.forEach(p=>{ if(need[p.pos]) need[p.pos]--; });
        Object.entries(need).forEach(([pos,k])=>{ for(let i=0;i<k && R.length < 28;i++){ const g = gen.find(x=>x.pos===pos && !x._u); if(g){ g._u = 1; R.push(g); } } });
        R.forEach(p=>delete p._u);
        return R;
      } }
    return _ms(str, cc, level);
  };
}
/* nomes dos destaques (artilharia, prêmios) e elenco completo de outro clube */
{ const _ro = rosterOf;
  rosterOf = function(d, t){
    const w = d.w; w.roster = w.roster || {};
    if(!w.roster[t.id] && t && realRows(t.id) && d.level!=='base'){
      const MV = d.w.rmv || {}, R = realRows(t.id).filter(r=>!(MV[r[0]] && MV[r[0]].to !== t.id)), pickPos = ps => R.find(r=>ps.includes(r[1]) && !used.has(r[0])), used = new Set(), out = [];
      [['GOL',['GOL']],['ZAG',['ZAG']],['LD',['LD','LE']],['VOL',['VOL','MC']],['MC',['MC','VOL','MEI']],['MEI',['MEI','MC','SA']],['PE',['PE','PD','ME','MD','SA']],['ATA',['ATA','SA','PD','PE']]].forEach(([g, ps])=>{
        const r = pickPos(ps) || R.find(x=>!used.has(x[0])); if(!r) return; used.add(r[0]); out.push({n:r[0], pos:g, age:r[3]}); });
      if(out.length >= 6) w.roster[t.id] = out;
    }
    return _ro(d, t);
  };
}
{ const _cs = clubSquad;
  clubSquad = function(d, t){
    const w = d.w; w.tsq = w.tsq || {};
    let c = w.tsq[t.id];
    if(realRows(t.id) && d.level!=='base' && (!c || c.s !== w.season)){
      const ps = realSquad(t.id, 30);
      ps.forEach(q=>{ q.cy = Math.random()<.2 ? 1 : randi(2,4); q.ask = Math.round(pValue(q)*rnd(1.15,1.45)*(q.cy===1?.8:1)*100)/100; });
      c = w.tsq[t.id] = {s:w.season, at:Date.now(), ps};
      const ks = Object.keys(w.tsq); if(ks.length > 10) delete w.tsq[ks.sort((a,b)=>w.tsq[a].at-w.tsq[b].at)[0]];
    }
    return _cs(d, t);
  };
}
/* mercado: boa parte dos nomes são jogadores reais de outros clubes, no nível do seu time */
{ const _rm = refreshMarket;
  refreshMarket = function(d){
    _rm(d);
    if(d.level==='base' || typeof REAL_PLAYERS==='undefined') return;
    const t = myTeam(d), mine = new Set((d.w.squad||[]).map(p=>p.name)), pool = [];
    Object.entries(REAL_PLAYERS).forEach(([id, R])=>{ if(id===d.clubId) return; const tm = teamOf(d, id) || club(id); if(!tm) return;
      R.forEach(r=>{ const ov = r[4]; if(Math.abs(ov - t.str) <= 9 && !mine.has(r[0]) && !(d.w.rmv && d.w.rmv[r[0]])) pool.push([r, tm]); }); });
    if(!pool.length) return;
    // gerados só para clubes sem elenco real, e no nível do clube de origem
    const byName = new Map(); [...teamIndex(d).values()].forEach(tm=>byName.set(tm.name, tm)); CLUBS.forEach(c=>{ if(!byName.has(c.name)) byName.set(c.name, c); });
    const okGen = p => { const tm = byName.get(p.from); return !p.real && !(tm && realRows(tm.id)) && !(tm && tm.str && p.ovr > tm.str + 7); };
    const keep0 = d.w.market.filter(okGen), n = Math.max(0, Math.min(pool.length, 36 - Math.min(keep0.length, 10))), picks = shuffle(pool).slice(0, n);
    const keep = keep0.slice(0, Math.max(0, 36 - picks.length));
    const reals = picks.map(([r, tm])=>{ const p = realPlayer(r, tm); p.cy = Math.random()<.22 ? 1 : randi(2,4); p.ask = Math.round(pValue(p)*rnd(1,1.3)*(p.cy===1?.75:1)*100)/100; return p; });
    d.w.market = keep.concat(reals).sort((a,b)=>b.ovr-a.ovr);
  };
}
/* pé e altura de verdade na ficha */
{ const _pi = playerInfo;
  playerInfo = function(p){ const r = _pi(p); if(p.foot) r.foot = p.foot; if(p.hcm) r.height = `${(p.hcm/100).toFixed(2).replace('.',',')} m`; return r; };
}
/* camisa real */
{ const _lf = lookFor;
  lookFor = function(p){ const L = _lf(p); if(p.num) L.number = p.num; const afro = ['NG','AO','CI','SN','GH','CM','ML','CD','CG','GN','GW','CV','GA','BF','ZA','ZM','ZW','MZ','KE','GM','SL','LR','TG','BJ','JM','HT','SR','CW','UG','ET','SD','GQ','BI','RW','TZ'].includes(String(p.nat||'').toUpperCase());
    if(afro){ const h = hashId(p.id); L.skin = SKINS[3 + (h % 3)] || L.skin; } return L; };
}
/* escalação do adversário com os nomes reais, posição por posição */
function realLineupNames(teamId, roles){
  const MV = (typeof draft!=='undefined' && draft && draft.w && draft.w.rmv) || {}, R0 = realRows(teamId); if(!R0) return null;
  const R = R0.filter(r=>!(MV[r[0]] && MV[r[0]].to !== teamId)).concat(Object.entries(MV).filter(([nm,mv])=>mv.to===teamId && !R0.some(r=>r[0]===nm)).map(([nm,mv])=>{ const h = realHome(nm), row = h && REAL_PLAYERS[h].find(x=>x[0]===nm); return row || (mv.snap ? [nm, mv.snap.pos, '', mv.snap.age, mv.snap.ovr] : null); }).filter(Boolean));
  const NEAR = {GOL:['GOL'], ZAG:['ZAG','VOL'], LD:['LD','MD','ZAG'], LE:['LE','ME','ZAG'], VOL:['VOL','MC','ZAG'], MC:['MC','VOL','MEI'], MEI:['MEI','MC','SA'],
    MD:['MD','PD','LD','MC'], ME:['ME','PE','LE','MC'], PD:['PD','MD','PE','SA','ATA'], PE:['PE','ME','PD','SA','ATA'], SA:['SA','ATA','MEI'], ATA:['ATA','SA','PD','PE']};
  const used = new Set();
  return roles.map(r=>{ const ps = NEAR[r] || [r];
    for(const q of ps){ const row = R.find(x=>!used.has(x[0]) && (x[1]===q || String(x[2]).split('/').includes(q))); if(row){ used.add(row[0]); return row[0]; } }
    const row = R.find(x=>!used.has(x[0]) && x[1]!=='GOL'); if(row){ used.add(row[0]); return row[0]; } return genName('br').name; });
}
/* ---------- transferências de jogadores reais: o jogador muda de clube de verdade ---------- */
const realMoves = d => d.w.rmv = d.w.rmv || {};
function teamIdByName(d, name){ if(name===myTeam(d).name) return d.clubId; for(const t of teamIndex(d).values()) if(t.name===name) return t.id; const c = CLUBS.find(c=>c.name===name); return c ? c.id : null; }
let REAL_NAME_IDX = null;
function realHome(name){   // clube de origem (dados) de um jogador real
  if(typeof REAL_PLAYERS==='undefined') return null;
  if(!REAL_NAME_IDX){ REAL_NAME_IDX = new Map(); Object.entries(REAL_PLAYERS).forEach(([id, R])=>R.forEach(r=>{ if(!REAL_NAME_IDX.has(r[0])) REAL_NAME_IDX.set(r[0], id); })); }
  return REAL_NAME_IDX.get(name) || null;
}
{ const _lt = logTransfer; logTransfer = function(d, t){
    _lt(d, t);
    try {
      const home = realHome(t.name), mine = myTeam(d).name;
      if(!home && t.from!==mine && t.to!==mine) return;
      const to = teamIdByName(d, t.to), from = teamIdByName(d, t.from), M = realMoves(d);
      const snap = t.from===mine ? (d.w.squad.find(p=>p.name===t.name) || d.w._lastSold) : null;
      M[t.name] = {to, from, s:d.w.season, kind:t.kind, snap: snap ? JSON.parse(JSON.stringify(snap)) : (M[t.name] && M[t.name].snap) || null}; d.w._lastSold = null;
      [to, from].forEach(id=>{ if(id && d.w.tsq) delete d.w.tsq[id]; if(id && d.w.roster) delete d.w.roster[id]; });
    } catch(e){}
  }; }
/* o elenco real de um clube já descontando quem saiu e somando quem chegou */
{ const _rs = realSquad; realSquad = function(teamId, n, d0){
    const d = d0 || (typeof draft!=='undefined' ? draft : null), M = d && d.w ? realMoves(d) : {};
    const R = realRows(teamId), t = club(teamId) || (d && teamOf(d, teamId));
    const out = [];
    (R||[]).forEach(r=>{ const mv = M[r[0]]; if(mv && mv.to !== teamId) return; out.push(realPlayer(r, t)); });
    Object.entries(M).forEach(([nm, mv])=>{ if(mv.to !== teamId || (R||[]).some(r=>r[0]===nm)) return;
      if(mv.snap){ const p = JSON.parse(JSON.stringify(mv.snap)); p.id = nid(); delete p.ctr; p.from = t && t.name; p.fromId = teamId; out.push(p); return; }
      const hid = realHome(nm), row = hid && REAL_PLAYERS[hid].find(x=>x[0]===nm); if(row) out.push(realPlayer(row, t)); });
    if(!R && !out.length) return null;
    return out.sort((a,b)=>b.ovr-a.ovr).slice(0, n || 30);
  }; }
/* clubes da IA também fazem negócios entre si, com jogadores reais, nas janelas */
{ const _ai = aiTransfers; aiTransfers = function(d){
    _ai(d);
    const w = d.w; if(!w.window || typeof REAL_PLAYERS==='undefined' || d.level==='base') return;
    const M = realMoves(d), ids = Object.keys(REAL_PLAYERS).filter(id=>id!==d.clubId && teamOf(d, id)), n = Math.random() < .6 ? randi(1, 3) : 0;
    for(let i=0;i<n;i++){
      const fromId = pick(ids), from = teamOf(d, fromId), sq = realSquad(fromId, 30, d) || []; if(!sq.length) continue;
      const p = pick(sq.slice(0, 18)); if(!p || M[p.name] && M[p.name].s===w.season) continue;
      // compra quem tem elenco melhor ou parecido e dinheiro para isso
      const fs = teamStr(d, from), buyers = [...teamIndex(d).values()].filter(t=>{ if(t.id===fromId || t.id===d.clubId || !realRows(t.id)) return false; const ts = teamStr(d, t); return ts >= fs - 3 && ts >= p.ovr - 6 && ts <= p.ovr + 9; });   // só clubes do mesmo nível (ou maiores) e com elenco real
      const to = pick(buyers); if(!to) continue;
      if(playerRefusesMove(d, p, to, from)){ if(p.ovr >= 80) news(d,'user-x',`${p.name} recusa proposta do ${to.name} e fica no ${from.name}.`); continue; }   // o jogador também pode dizer não
      const kind = p.age >= 33 && Math.random() < .3 ? 'livre' : Math.random() < .15 ? 'empréstimo' : 'compra';
      const fee = kind==='compra' ? Math.round(pValue(p)*rnd(.85, 1.3)*100)/100 : 0;
      logTransfer(d, {name:p.name, pos:p.pos, ovr:p.ovr, from:from.name, to:to.name, fee, kind});
      if(p.ovr >= 80 || fee >= 25) news(d,'arrow-left-right',`${to.name} contrata ${p.name} (${p.pos}, ${p.ovr}) do ${from.name}${fee ? ` por ${moneyM(fee)}` : ''}.`);
    }
  }; }
{ const _rf = removeFromSquad; removeFromSquad = function(d, p){ d.w._lastSold = p; return _rf(d, p); }; }
