/* =========================================================================
   Mercado mundial: a busca do Mercado olha todos os jogadores de todos os
   clubes do jogo (nada aparece antes de escolher um filtro).
   - "À venda": o clube colocou o jogador na lista de transferências.
   - "Para empréstimo": o clube aceita emprestar.
   Estar fora dessas listas não impede proposta: só fica mais difícil.
   ========================================================================= */
let WPOOL = null;
function seeded(seed){ let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function withSeed(seed, fn){ const r = Math.random; Math.random = seeded(seed); try { return fn(); } finally { Math.random = r; } }
/* listas do clube: estáveis na temporada (mesmo jogador, mesma situação) */
function listFlags(d, p, rank){
  const h = hashId(p.name + '|' + d.w.season) % 100, h2 = hashId(p.name + '|L|' + d.w.season) % 100;
  const sale = (d.w.market||[]).some(q=>q.name===p.name) || h < (rank > 16 ? 16 : rank > 10 ? 9 : rank > 3 ? 4 : 0) || (p.cy===1 && rank > 3 && h < 22);
  const loan = (p.age <= 23 && rank > 11 && h2 < 45) || (rank > 15 && h2 < 25);
  return {sale, loan};
}
function worldPool(d){
  const w = d.w, key = [w.season, Object.keys(w.rmv||{}).length, Math.floor((w.date||0)/7), d.clubId, d.level, (w.market||[]).length].join('|');
  if(WPOOL && WPOOL.key===key) return WPOOL.list;
  const t0 = performance.now(), mine = new Set((w.squad||[]).map(p=>p.name)), out = [], seen = new Set();
  const add = (p, t, rank) => { if(!p || mine.has(p.name) || seen.has(p.name)) return; seen.add(p.name);
    p.from = p.from || t.name; p.fromId = p.fromId || t.id; if(p.cy==null) p.cy = hashId(p.name+'cy'+w.season)%5===0 ? 1 : 2 + hashId(p.name+'c2')%3;
    if(p.ask==null) p.ask = Math.round(pValue(p)*(1.15 + (hashId(p.name+'ask')%30)/100)*(p.cy===1?.8:1)*100)/100;
    const f = listFlags(d, p, rank); p.forSale = f.sale; p.loanList = f.loan; out.push(p); };
  (w.market||[]).forEach(p=>{ const t = (p.fromId && teamOf(d, p.fromId)) || clubByName(d, p.from) || {name:p.from, id:p.fromId}; add(p, t, 20); });
  [...teamIndex(d).values()].forEach(t=>{
    if(!t || t.id===d.clubId) return;
    const cached = w.tsq && w.tsq[t.id] && w.tsq[t.id].s===w.season ? w.tsq[t.id].ps : null;
    const ps = cached || withSeed(hashId(t.id + '|' + w.season), ()=>{
      const R = typeof realRows==='function' && realRows(t.id) && d.level!=='base' ? realSquad(t.id, 30, d) : null;
      if(R && R.length) return R.map(p=>Object.assign(p, {from:t.name, fromId:t.id}));
      const s = makeSquad(teamStr(d, t), t.cc||'br', d.level), used = new Set();
      rosterOf(d, t).forEach(r=>{ const q = s.find(x=>x.pos===r.pos && !used.has(x)); if(q){ used.add(q); q.name = r.n; q.age = r.age; } });
      return s;
    });
    ps.slice().sort((a,b)=>b.ovr-a.ovr).forEach((p,i)=>add(p, t, i+1));
  });
  WPOOL = {key, list: out, ms: Math.round(performance.now() - t0)};
  return out;
}
const wpFind = (d, id) => (WPOOL && WPOOL.list.find(p=>String(p.id)===String(id))) || (d.w.market||[]).find(p=>String(p.id)===String(id));

/* o clube que pôs o jogador à venda pede menos; quem está na lista de empréstimo é liberado */
{ const _cn = clubNeg;
  clubNeg = function(d, p){
    const fresh = !p.neg || !p.neg.club || p.neg.club.s !== d.w.season, N = _cn(d, p);
    if(fresh){
      if(p.forSale){ N.unsell = false; N.R = r3(pValue(p)*rnd(.84, 1.02)*(p.cy===1 ? .72 : 1)); N.A = r3(N.R*rnd(1.06, 1.18)); }
      if(p.loanList){ N.loanOk = true; }
      const c = (d.w.negc||{})[p.name]; if(c && c > (d.w.date||0)) N.closed = c;   // conversa encerrada vale para o jogador, não para a ficha
    }
    return N;
  };
}
