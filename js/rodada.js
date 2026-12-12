let LAST_M = null;   // último jogo, para a tela da rodada (fora do save)
/* =========================================================
   DEPOIS DO JOGO: placares da rodada (toque para os detalhes)
   e a classificação ou o chaveamento da competição.
   ========================================================= */
function rrGame(d, H, A, sc, pen, mine, idx){
  return `<button class="rr-g ${mine ? 'me' : ''}" data-g="${idx}">
    <span class="rr-t h"><b>${esc(H.name)}</b>${crest(H, 22)}</span>
    <span class="rr-s"><span>${sc[0]} <i>x</i> ${sc[1]}</span>${pen ? `<small>pên. ${pen[0]}-${pen[1]}</small>` : ''}</span>
    <span class="rr-t a">${crest(A, 22)}<b>${esc(A.name)}</b></span></button>`;
}
function koBracketHTML(d, c){
  const ko = c.stages.filter(st=>st.type==='ko');
  return `<div class="bracket">${ko.map(st=>`<div class="brc"><small>${esc(st.name)}${st.legs===2?' (ida e volta)':''}</small>${st.pairs && st.pairs.length ? st.pairs.map((p,i)=>tieHTML(d, st, i)).join('') : '<div class="bm tbd">A definir</div>'}</div>`).join('')}</div>`;
}
/* posição de um time na tabela que vale para este jogo */
function rrTableOf(d, M){
  if(M.comp==='est') return {rows: estStandings(d), zone: p=>p<=2?{k:'up'}:null, legend:'<div class="legend2"><span><i class="z-up"></i>Vão à final</span></div>', title:'CLASSIFICAÇÃO'};
  if(!M.cup){ const L = d.w.league; return {rows: standings(d), zone: p=>zoneOf(L,p), legend: zoneLegend(defOf(L).zones||[]), title:'CLASSIFICAÇÃO'}; }
  const c = cupOf(d, M.comp), st = c && c.stages[M.stI]; if(!st) return null;
  if(st.type==='groups'){ const gi = st.groups.findIndex(g=>g.includes(d.clubId)); if(gi<0) return null;
    return {rows: groupTable(d, st, gi), zone: pos=> pos<=2 ? {k:'up'} : pos===3 && c.id==='lib' ? {k:'pre'} : null, legend:'', title:`GRUPO ${String.fromCharCode(65+gi)}`}; }
  if(st.type==='swiss') return {rows: swissTable(d, st), zone: pos=> pos<=8 ? {k:'lib'} : pos<=24 ? {k:'sula'} : null,
    legend:'<div class="legend2"><span><i class="z-lib"></i>Oitavas direto</span><span><i class="z-sula"></i>Playoffs</span></div>', title:'FASE DE LIGA'};
  return {ko: koBracketHTML(d, c), title:'MATA-MATA'};
}

SCREENS.roundRes = () => {
  const d = draft, M = LAST_M; if(!M) return SCREENS.hub();
  const me = myTeam(d), H0 = M.home ? me : M.opp, A0 = M.home ? M.opp : me;
  const games = [{H:H0, A:A0, sc:M.sc, pen:M.pen, goals:(M.goalLog||[]).map(g=>({min:g.m, n:g.n, s: g.t===H0.id ? 0 : 1})), mine:true}]
    .concat((M.others||[]).map(o=>({H:teamOf(d,o.pair[0]), A:teamOf(d,o.pair[1]), sc:o.final, pen:o.pen, goals:o.goals||[]}))).filter(g=>g.H && g.A);
  const T = rrTableOf(d, M);
  const tbl = !T ? '' : T.ko ? `<div class="sec-title">${T.title}</div>${T.ko}` : `<div class="sec-title">${T.title}</div>${tableHTML(d, T.rows, T.zone)}${T.legend||''}`;
  return {
    title: 'Rodada', noBack: true, cls: 'gridlist',
    html: `<div class="mcomp2">${icon(COMP_ICON[M.comp]||'shield')} ${esc(M.compName)} • ${esc(M.label)}</div>
      <div class="sec-title">RESULTADOS</div><p class="hint" style="margin:-4px 0 8px">Toque num jogo para ver os gols e como ficou na tabela.</p>
      <div class="rr-list">${games.map((g,i)=>rrGame(d, g.H, g.A, g.sc, g.pen, g.mine, i)).join('')}</div>
      ${tbl}`,
    footer: `<button class="btn-next" id="ok" style="width:100%">Continuar ›</button>`,
    mount(){
      $$('.rr-g').forEach(b=>b.onclick=()=>rrSheet(d, M, games[+b.dataset.g], T));
      $('#ok').onclick = ()=>{ LAST_M = null; resetTo(d.mode==='treinador' && d.w.fired ? ['home','modeMenu','fired'] : ['home','modeMenu','hub']); };
    }
  };
};
function rrSheet(d, M, g, T){
  const pos = id => { if(!T || !T.rows) return null; const i = T.rows.findIndex(r=>r.t.id===id); return i<0 ? null : {p:i+1, r:T.rows[i]}; };
  const side = s => g.goals.filter(x=>x.s===s);
  const gl = s => side(s).map(x=>`<div>${icon('ball')}<b>${esc((x.n||'Gol').split(' ').slice(-1)[0])}</b><small>${x.min}'</small></div>`).join('') || '<div class="none">—</div>';
  const tl = g.goals.slice().sort((a,b)=>a.min-b.min);
  let run = [0,0];
  const res = g.sc[0]>g.sc[1] ? 0 : g.sc[1]>g.sc[0] ? 1 : g.pen ? (g.pen[0]>g.pen[1] ? 0 : 1) : -1;
  const tab = [g.H, g.A].map(t=>{ const x = pos(t.id); return x ? `<div class="rr-pos">${crest(t,20)}<b>${esc(t.short)}</b><span>${x.p}º</span><small>${x.r.pts} pts • ${x.r.v}V ${x.r.e}E ${x.r.dr}D • saldo ${x.r.gp-x.r.gc}</small></div>` : ''; }).join('');
  sheet(`<div class="rr-sh">
      <div class="rr-top">
        <div class="rr-tm ${res===0?'win':''}">${crest(g.H, 46)}<b>${esc(g.H.name)}</b></div>
        <div class="rr-big"><span>${g.sc[0]} <i>x</i> ${g.sc[1]}</span>${g.pen ? `<small>Pênaltis ${g.pen[0]} x ${g.pen[1]}</small>` : ''}<em>${res<0 ? 'Empate' : `Vitória do ${esc((res===0?g.H:g.A).short)}`}</em></div>
        <div class="rr-tm ${res===1?'win':''}">${crest(g.A, 46)}<b>${esc(g.A.name)}</b></div>
      </div>
      <div class="rr-gl"><div class="h">${gl(0)}</div><div class="a">${gl(1)}</div></div>
      ${tl.length ? `<div class="sec-title">LINHA DO TEMPO</div><div class="rr-tl">${tl.map(x=>{ run[x.s]++; return `<div class="${x.s?'a':'h'}"><span>${x.min}'</span><b>${crest(x.s ? g.A : g.H, 16)} ${esc(x.n||'Gol')}</b><em>${run[0]} x ${run[1]}</em></div>`; }).join('')}</div>` : '<p class="hint">Jogo sem gols.</p>'}
      ${tab ? `<div class="sec-title">NA TABELA AGORA</div>${tab}` : ''}
    </div>`);
}
