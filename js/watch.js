/* =========================================================
   v0.39 — jogadores observados: salve quem interessa e acompanhe
   contrato, se está no mercado, se foi vendido ou se já é seu.
   ========================================================= */
const wkey = p => `${p.name}|${p.fromId || p.from || ''}`;
const watchList = d => d.w.watch = d.w.watch || [];
const isWatched = (d, p) => !!p && watchList(d).some(x=>x.key===wkey(p) || x.name===p.name && x.pos===p.pos && x.age===p.age);
function toggleWatch(d, p){
  const L = watchList(d), k = wkey(p), i = L.findIndex(x=>x.key===k || x.name===p.name && x.pos===p.pos && x.age===p.age);
  if(i >= 0){ L.splice(i, 1); toast(`${p.name} saiu da lista de observados`); }
  else { L.push({key:k, name:p.name, pos:p.pos, age:p.age, ovr:p.ovr, from:p.from, fromId:p.fromId, snap: JSON.parse(JSON.stringify(p)), s:d.w.season, date:d.w.date||0, seen:{}});
    toast(`${p.name} adicionado aos observados`); }
  save();
}
/* onde ele está agora: mercado, elenco de outro clube, seu elenco, pré-contrato */
function watchFind(d, x){
  const w = d.w, same = p => p && p.name===x.name && p.pos===x.pos;
  if(w.squad.some(same)) return {st:'mine', p: w.squad.find(same)};
  if((w.precon||[]).some(same)) return {st:'pre', p: w.precon.find(same)};
  const m = (w.market||[]).find(same); if(m) return {st:'market', p:m};
  const moved = (w.tlog||[]).find(t=>t.name===x.name && t.from===x.from && t.to!==myTeam(d).name && t.date >= x.date);
  if(moved) return {st:'moved', to: moved.to, fee: moved.fee, kind: moved.kind};
  const tm = x.fromId && teamOf(d, x.fromId);
  if(tm && w.tsq && w.tsq[tm.id]){ const q = w.tsq[tm.id].ps.find(same); if(q) return {st:'club', p:q}; }
  return {st:'club', p: x.snap};
}
function watchLive(d, key){ const x = watchList(d).find(o=>o.key===key); if(!x) return null; const f = watchFind(d, x); return f.p || x.snap; }
function watchListHTML(d){
  const L = watchList(d);
  if(!L.length) return `<p class="empty">${icon('star')} Nenhum jogador observado. Abra a ficha de qualquer jogador e toque em "Observar jogador" para acompanhá-lo aqui.</p>`;
  return `<p class="hint" style="margin:0 0 10px">Os observados avisam nas mensagens quando entram nos últimos 6 meses de contrato, quando aparecem no mercado e quando são vendidos.</p>` +
    L.map(x=>{ const f = watchFind(d, x), p = f.p || x.snap || x;
      const tag = f.st==='mine' ? `<span class="st ok">NO SEU ELENCO</span>` : f.st==='pre' ? `<span class="st ok">PRÉ-CONTRATO ASSINADO</span>`
        : f.st==='moved' ? `<span class="st moved">${esc(f.kind||'transferido').toUpperCase()} • ${esc(f.to)}</span>`
        : f.st==='market' ? `<span class="st mk">NO MERCADO${p.ask ? ' • ' + moneyM(p.ask) : ''}</span>` : '';
      const endc = f.st!=='moved' && f.st!=='mine' && f.st!=='pre' && preOk(d, p) ? `<span class="st endc">FIM DE CONTRATO</span>` : '';
      return `<button class="prow" data-wk="${esc(x.key)}" ${f.st==='moved' || f.st==='mine' ? 'data-dead="1"' : ''}>${posBadge(x.pos)}
        <div class="pi"><b>${esc(x.name)}${endc}</b><small>${nation(p.nat||'BR')[2]} ${p.age||x.age} anos • ${esc(f.st==='moved' ? f.to : p.from || x.from || '')}</small><small>${tag}</small></div>
        <div class="ovr">${p.ovr||x.ovr}</div></button>`; }).join('');
}
/* avisos: últimos 6 meses de contrato, apareceu no mercado, foi vendido */
function watchCheck(d){
  const w = d.w, L = watchList(d); if(!L.length) return;
  L.forEach(x=>{ if(x.s !== w.season && x.snap){ x.snap.cy = Math.max(1, (x.snap.cy||2) - (w.season - x.s)); x.snap.age = (x.snap.age||x.age) + (w.season - x.s); x.s = w.season; }
    const f = watchFind(d, x), p = f.p || x.snap, seen = x.seen = x.seen || {};
    if(f.st==='moved' && !seen.moved){ seen.moved = 1;
      addMsg(d,{kind:'info', icon:'star', from:'Departamento de scout', tag:'Observado negociado', text:`${x.name}, que estava na sua lista de observados, foi ${f.kind==='empréstimo' ? 'emprestado' : 'negociado'} com o ${f.to}${f.fee ? ` por ${moneyM(f.fee)}` : ''}.`, opts:[]}); }
    if(f.st!=='moved' && f.st!=='mine' && f.st!=='pre' && p && preOk(d, p) && seen.endc !== w.season){ seen.endc = w.season;
      addMsg(d,{kind:'info', icon:'file-signature', from:'Departamento de scout', tag:'Fim de contrato', text:`Fim de contrato: ${x.name} (${x.pos}, ${p.ovr}) tem menos de 6 meses de vínculo com o ${p.from || x.from}. Abra a ficha em Transferências • Observados para comprar agora (com a janela aberta) ou fazer um pré-contrato para ${w.season+1}.`, opts:[]}); }
    if(f.st==='market' && seen.mk !== w.season + '|' + (w.window ? 1 : 0)){ seen.mk = w.season + '|' + (w.window ? 1 : 0);
      if(w.window) addMsg(d,{kind:'info', icon:'star', from:'Departamento de scout', tag:'Observado disponível', text:`${x.name} está no mercado${p.ask ? `, pedida de ${moneyM(p.ask)}` : ''}. A janela está aberta.`, opts:[]}); }
  });
}
{ const _adv = advance; advance = function(d){ const r = _adv(d); try { watchCheck(d); } catch(e){} return r; }; }
