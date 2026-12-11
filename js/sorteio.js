/* =========================================================
   SORTEIO ANIMADO: um telão onde cada bola sorteada revela
   o clube e ele vai para o seu grupo (ou para o confronto).
   Fases que seguem o chaveamento não passam por aqui.
   ========================================================= */
function drawPlan(d, c, si){
  const st = c.stages[si], me = d.clubId, L = String.fromCharCode;
  const T = id => teamOf(d, id);
  if(st.type==='groups'){
    const G = st.groups;
    const board = `<div class="dw-groups ${G.length>4 ? 'many' : ''}">${G.map((g,gi)=>`<div class="dw-g" data-g="${gi}"><b>Grupo ${L(65+gi)}</b>${g.map((_,p)=>`<div class="dw-slot" id="dws-${gi}-${p}"><i>${p+1}</i></div>`).join('')}</div>`).join('')}</div>`;
    const steps = []; for(let p=0;p<4;p++) G.forEach((g,gi)=>steps.push({id: g[p], slot:`dws-${gi}-${p}`, pot:`Pote ${p+1}`, to:`Grupo ${L(65+gi)}`}));
    const gi = G.findIndex(g=>g.includes(me));
    return {board, steps, sum: gi>=0 ? `${myTeam(d).name} está no Grupo ${L(65+gi)}` : ''};
  }
  if(st.type==='ko'){
    const pots = st.pots && st.pots[0] && st.pots[0].length && st.pots[1] && st.pots[1].length;
    const board = `<div class="dw-ko">${st.pairs.map((p,i)=>`<div class="dw-pair" data-i="${i}"><span class="n">${i+1}</span><div class="dw-slot" id="dws-${i}-0"></div><em>x</em><div class="dw-slot" id="dws-${i}-1"></div></div>`).join('')}</div>`;
    const steps = []; st.pairs.forEach((p,i)=>{ steps.push({id:p[0], slot:`dws-${i}-0`, pot: pots ? 'Pote 1' : `Jogo ${i+1}`, to:`Jogo ${i+1} • mandante`}); steps.push({id:p[1], slot:`dws-${i}-1`, pot: pots ? 'Pote 2' : `Jogo ${i+1}`, to:`Jogo ${i+1} • adversário`}); });
    const g = st.pairs.find(p=>p.includes(me)), o = g && T(g[0]===me ? g[1] : g[0]);
    return {board, steps, sum: o ? `${myTeam(d).name} enfrenta o ${o.name}` : ''};
  }
  // fase de liga: revela os 8 adversários do seu time
  const mine = []; st.md.forEach((m,k)=>m.forEach(x=>{ if(x.includes(me)) mine.push({k, x}); }));
  const board = `<div class="dw-ko">${mine.map((o,j)=>`<div class="dw-pair"><span class="n">${o.k+1}ª</span><div class="dw-slot ${o.x[0]===me?'fix':''}" id="dws-${j}-0">${o.x[0]===me ? dwChip(d, me) : ''}</div><em>x</em><div class="dw-slot ${o.x[1]===me?'fix':''}" id="dws-${j}-1">${o.x[1]===me ? dwChip(d, me) : ''}</div></div>`).join('')}</div>`;
  const steps = mine.map((o,j)=>{ const opp = o.x[0]===me ? o.x[1] : o.x[0]; return {id: opp, slot:`dws-${j}-${o.x[0]===me ? 1 : 0}`, pot:`${o.k+1}ª rodada`, to: o.x[0]===me ? 'em casa' : 'fora'}; });
  return {board, steps, sum: `${mine.length} adversários definidos na fase de liga`};
}
function dwChip(d, id){ const t = teamOf(d, id); return `<span class="dw-chip ${id===d.clubId ? 'me' : ''}">${crest(t, 18)}<span>${esc(t.name)}</span></span>`; }

function drawShow(d, c, si){
  const st = c.stages[si]; if(!st || !st.drawn) return;
  const P = drawPlan(d, c, si), me = d.clubId;
  const ov = document.createElement('div'); ov.className = 'dw-ov';
  ov.innerHTML = `<div class="dw-scr">
      <div class="dw-top">${icon('dices')}<span><small>Sorteio oficial</small><b>${esc(c.name)}</b></span><em>${esc(st.name)}</em></div>
      <div class="dw-stage"><div class="dw-pot"></div><div class="dw-ball"><div class="dw-bi"></div></div><div class="dw-to"></div></div>
      <div class="dw-board">${P.board}</div>
      <div class="dw-sum"></div>
      <div class="dw-btns"><button class="btn-ghost" id="dwSkip">${icon('skip-forward')} Pular</button><button class="btn-next" id="dwOk" disabled>Continuar</button></div>
    </div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(()=>ov.classList.add('on'));
  const ball = ov.querySelector('.dw-ball'), bi = ov.querySelector('.dw-bi'), pot = ov.querySelector('.dw-pot'), to = ov.querySelector('.dw-to'), board = ov.querySelector('.dw-board');
  let k = 0, timer = null, done = false;
  const place = s => { const el = ov.querySelector('#'+s.slot); if(!el) return; el.innerHTML = dwChip(d, s.id); el.classList.add('in'); if(s.id===me) el.classList.add('me');
    const pr = el.closest('.dw-g, .dw-pair'); if(pr && s.id===me) pr.classList.add('me'); };
  const finish = () => {
    if(done) return; done = true; clearTimeout(timer);
    P.steps.slice(k).forEach(place); k = P.steps.length;
    pot.textContent = 'Sorteio concluído'; to.textContent = '';
    bi.innerHTML = `${icon('check')}`; ball.className = 'dw-ball end';
    ov.querySelector('.dw-sum').innerHTML = P.sum ? `${icon('flag')} ${esc(P.sum)}` : '';
    const m = ov.querySelector('.dw-slot.me'); if(m) m.scrollIntoView({block:'center', behavior:'smooth'});
    ov.querySelector('#dwSkip').style.visibility = 'hidden'; ov.querySelector('#dwOk').disabled = false;
  };
  const next = () => {
    if(done) return; if(k >= P.steps.length){ finish(); return; }
    const s = P.steps[k], t = teamOf(d, s.id), mine = s.id===me;
    pot.textContent = s.pot;
    bi.innerHTML = `${crest(t, 46)}<b>${esc(t.name)}</b>`;
    ball.className = 'dw-ball'; void ball.offsetWidth; ball.className = 'dw-ball pop' + (mine ? ' me' : '');
    to.textContent = '';
    const hold = mine ? 1300 : 560;
    timer = setTimeout(()=>{ if(done) return; to.textContent = `→ ${s.to}`; place(s);
      const el = ov.querySelector('#'+s.slot); if(el){ const r = el.getBoundingClientRect(), R = board.getBoundingClientRect(); if(r.top < R.top || r.bottom > R.bottom) el.scrollIntoView({block:'nearest', behavior:'smooth'}); }
      k++; timer = setTimeout(next, mine ? 700 : 260); }, hold);
  };
  timer = setTimeout(next, 650);
  ov.querySelector('#dwSkip').onclick = finish;
  ov.querySelector('#dwOk').onclick = () => { ov.classList.remove('on'); setTimeout(()=>ov.remove(), 250); refresh(); };
}
