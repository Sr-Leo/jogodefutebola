/* =========================================================
   ESCALAÇÃO NO ARRASTO: campo + banco na mesma tela.
   • campo → campo: os dois trocam de posição
   • banco → campo: entra no lugar (quem estava vai para o banco)
   • campo → banco: troca com aquele reserva
   Toque simples continua abrindo a lista / instruções.
   ========================================================= */
Object.assign(ICONS, {"armchair": "<path d=\"M19 9V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v3\" /> <path d=\"M3 16a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-4 0v1.5a.5.5 0 0 1-.5.5h-9a.5.5 0 0 1-.5-.5V11a2 2 0 0 0-4 0z\" /> <path d=\"M5 18v2\" /> <path d=\"M19 18v2\" />", "move": "<path d=\"M12 2v20\" /> <path d=\"m15 19-3 3-3-3\" /> <path d=\"m19 9 3 3-3 3\" /> <path d=\"M2 12h20\" /> <path d=\"m5 9-3 3 3 3\" /> <path d=\"m9 5 3-3 3 3\" />"});

const BENCH_N = 9;
/* escalação: espalha as linhas no campo inteiro para os nomes não se encostarem */
const tokYL = y => Math.round((9 + (clamp(y,14,94) - 16)*82/76)*10)/10;
/* banco: os 9 que podem entrar durante o jogo (goleiro + um de cada setor, depois os melhores) */
function autoBench(d){
  const L = d.w.lineup, pool = d.w.squad.filter(p=>!L.slots.includes(p.id) && !p.inj && !p.susp).sort((a,b)=>formOvr(b,b.pos)-formOvr(a,a.pos));
  const out = [], take = f => { const p = pool.find(q=>!out.includes(q.id) && f(q)); if(p) out.push(p.id); };
  take(p=>p.pos==='GOL'); ['ZAG','LD|LE','VOL|MC','MEI|MD|ME','ATA|SA|PD|PE'].forEach(g=>take(p=>g.split('|').includes(p.pos)));
  pool.forEach(p=>{ if(out.length < BENCH_N && !out.includes(p.id) && !(p.pos==='GOL' && out.some(id=>pById(d,id).pos==='GOL'))) out.push(p.id); });
  pool.forEach(p=>{ if(out.length < BENCH_N && !out.includes(p.id)) out.push(p.id); });
  L.bench = Array.from({length:BENCH_N}, (_,k)=>out[k] || null);
}
function fixBench(d){
  const L = d.w.lineup; if(!L) return;
  if(!Array.isArray(L.bench)){ autoBench(d); return; }
  L.bench = Array.from({length:BENCH_N}, (_,k)=>{ const id = L.bench[k], p = id && pById(d, id);
    return p && d.w.squad.includes(p) && !L.slots.includes(id) && !p.inj && !p.susp && L.bench.indexOf(id)===k ? id : null; });
}
const SECT = pos => pos==='GOL' ? 'g' : ['ZAG','LD','LE'].includes(pos) ? 'df' : ['VOL','MC','MEI','MD','ME'].includes(pos) ? 'md' : 'at';
function pCard(p, attr){
  const out = p.inj || p.susp, e = Math.round(p.energy ?? 100), ec = e>=75 ? '#4caf78' : e>=50 ? '#e2b33c' : '#e0564a';
  return `<button class="pc s-${SECT(p.pos)} ${out ? 'out' : ''}" ${attr}>
    <span class="pc-o pc-av">${miniAv(p, myTeam(draft))}<b class="pc-ov">${p.ovr}</b>${out ? `<i class="pc-x">${p.inj ? icon('bandage') : 'S'}</i>` : ''}</span>
    <span class="pc-n"><em>${esc(p.name.split(' ').slice(-1)[0])}</em><i class="pc-p">${p.pos}</i></span>
    <span class="pc-e"><i style="width:${out ? 0 : e}%;background:${ec}"></i></span></button>`;
}
function benchStrip(d){
  const L = d.w.lineup; fixBench(d);
  const pool = d.w.squad.filter(p=>!L.slots.includes(p.id) && !L.bench.includes(p.id)).sort(bySquadOrder);
  const n = L.bench.filter(Boolean).length, gk = L.bench.some(id=>id && pById(d,id).pos==='GOL');
  return `<div class="lu-below">
    <div class="dug"><div class="dug-h"><b>${icon('armchair')} Banco de reservas</b><small>${n}/${BENCH_N}${n && !gk ? ' • sem goleiro' : ''} • só eles entram no jogo</small></div>
      <div class="dug-row">${L.bench.map((id,j)=>{ const p = id && pById(d, id);
        return p ? pCard(p, `data-bj="${j}"`) : `<button class="pc empty" data-bj="${j}"><span class="pc-o">+</span><span class="pc-p">&nbsp;</span><span class="pc-n">vago</span><span class="pc-e"></span></button>`; }).join('')}</div></div>
    <div class="pool"><div class="dug-h"><b>${icon('users')} Elenco</b><small>${pool.length ? `${pool.length} fora da lista do jogo` : 'todos relacionados'}</small></div>
      <div class="pool-grid">${pool.map(p=>pCard(p, `data-bid="${p.id}"`)).join('') || '<p class="muted pool-empty">Arraste alguém do banco para cá para tirar da lista.</p>'}</div></div>
  </div>`;
}

function lineupDnD(d){
  const L = d.w.lineup, scr = $('#screen');
  let drag = null, justDragged = false;
  const unavailable = id => { const p = pById(d, id); return !p || p.inj || p.susp; };
  const locOf = el => el.dataset.i != null ? {kind:'slot', i:+el.dataset.i} : el.dataset.bj != null ? {kind:'bench', j:+el.dataset.bj} : el.dataset.bid ? {kind:'pool', id:el.dataset.bid} : {kind:'area'};
  const idAt = l => l.kind==='slot' ? L.slots[l.i] : l.kind==='bench' ? L.bench[l.j] : l.kind==='pool' ? l.id : null;
  const setAt = (l, id) => { if(l.kind==='slot') L.slots[l.i] = id; else if(l.kind==='bench') L.bench[l.j] = id; };
  const SEL = '.pitch .tok, .dug .pc, .pool .pc, .pool';
  const targetAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest(SEL); };
  function validDrop(a, b){
    if(!a || !b) return false;
    const ia = idAt(a), ib = idAt(b);
    if(a.kind==='pool' && (b.kind==='pool' || b.kind==='area')) return false;
    if(b.kind==='area') return a.kind==='bench';                         // tirar do banco
    if((b.kind==='slot' || b.kind==='bench') && unavailable(ia)) return false;
    if(a.kind!=='pool' && ib && unavailable(ib)) return false;
    return true;
  }
  function start(st, e){
    const r = st.el.getBoundingClientRect();
    const g = st.el.cloneNode(true); g.className += ' dnd-ghost'; g.removeAttribute('style');
    g.style.width = r.width + 'px'; document.body.appendChild(g);
    drag = {...st, g, dx: r.width/2, dy: r.height/2, over: null};
    st.el.classList.add('dnd-src'); document.body.classList.add('dragging');
    if(navigator.vibrate) try{ navigator.vibrate(12); }catch(_){}
    move(e);
  }
  const clearOver = () => { if(drag && drag.over) drag.over.classList.remove('dnd-over','dnd-no'); };
  function move(e){
    if(!drag) return;
    drag.g.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px) scale(1.1)`;
    const t = targetAt(e.clientX, e.clientY);
    if(drag.over && drag.over!==t) clearOver();
    if(t && t!==drag.el){ t.classList.add(validDrop(drag.src, locOf(t)) ? 'dnd-over' : 'dnd-no'); drag.over = t; } else drag.over = null;
    const R = scr.getBoundingClientRect();
    if(e.clientY < R.top + 40) scr.scrollTop -= 10; else if(e.clientY > R.bottom - 40) scr.scrollTop += 10;
  }
  function stop(){ if(!drag) return; drag.g.remove(); drag.el.classList.remove('dnd-src'); clearOver(); document.body.classList.remove('dragging'); drag = null; }
  function drop(e){
    const t = targetAt(e.clientX, e.clientY), a = drag.src, b = t && t!==drag.el ? locOf(t) : null; stop();
    if(!b) return;
    if(!validDrop(a, b)){ toast(b.kind==='area' ? 'Solte em cima de um jogador do elenco para trocar' : 'Lesionado ou suspenso não pode ser relacionado'); return; }
    const nm = id => { const p = pById(d, id); return p ? p.name.split(' ').slice(-1)[0] : ''; };
    const ia = idAt(a), ib = idAt(b);
    setAt(b, ia); setAt(a, ib);                                            // troca as duas posições (o elenco é o que sobra)
    const lab = l => l.kind==='slot' ? 'o time' : l.kind==='bench' ? 'o banco' : 'o elenco';
    const msg = !ib ? `${nm(ia)} vai para ${b.kind==='area' ? 'o elenco' : lab(b)}` : `${nm(ia)} ⇄ ${nm(ib)}`;
    if(L.out){ if(a.kind==='slot') delete L.out[a.i]; if(b.kind==='slot') delete L.out[b.i]; }
    const y = scr.scrollTop; save(); refresh(); scr.scrollTop = y; toast(msg);
  }

  $$('.pitch .tok, .dug .pc, .pool .pc').forEach(el=>{
    el.addEventListener('pointerdown', e=>{
      if(e.button && e.button!==0) return;
      const src = locOf(el), id = idAt(src);
      if(!id || (src.kind==='pool' && unavailable(id))) return;
      const st = {el, src, x: e.clientX, y: e.clientY, id: e.pointerId};
      const mv = ev => {
        if(ev.pointerId!==st.id) return;
        if(drag){ ev.preventDefault(); move(ev); return; }
        if(Math.hypot(ev.clientX - st.x, ev.clientY - st.y) < 7) return;
        start(st, ev); try{ el.setPointerCapture(st.id); }catch(_){}
      };
      const up = ev => { if(ev.pointerId!==st.id) return; if(drag){ justDragged = true; setTimeout(()=>justDragged = false, 60); drop(ev); } cleanup(); };
      const cancel = () => { stop(); cleanup(); };
      const cleanup = () => { removeEventListener('pointermove', mv, {passive:false}); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); };
      addEventListener('pointermove', mv, {passive:false}); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
    });
    el.addEventListener('click', e=>{
      if(justDragged){ e.preventDefault(); return; }
      const l = locOf(el), id = idAt(l);
      if(!id){ toast(l.kind==='bench' ? 'Arraste um jogador do elenco para o banco' : 'Arraste um jogador do banco ou do elenco para esta vaga'); return; }
      playerQuick(d, pById(d, id), l.kind==='slot' ? FORMATIONS[L.formation][l.i][0] : null);
    });
    el.addEventListener('contextmenu', e=>e.preventDefault());
  });
}

/* campo do tamanho que sobra: campo + banco cabem juntos na tela */
function fitLineup(){
  const pitch = $('#screen.lineupgrid > .pitch'), bench = $('#screen .lu-below'); if(!pitch || !bench) return;
  if(innerWidth > innerHeight && innerWidth >= 600){ pitch.style.height = ''; pitch.style.width = ''; return; }
  const scr = $('#screen'), top = pitch.getBoundingClientRect().top - scr.getBoundingClientRect().top + scr.scrollTop;
  const foot = ($('#footer') && $('#footer').offsetHeight) || 0;
  const avail = scr.clientHeight - top - bench.offsetHeight - foot - 12;
  const maxH = (scr.clientWidth - 24) * 4/3, h = Math.max(260, Math.min(maxH, avail));
  pitch.style.height = h + 'px'; pitch.style.width = (h*3/4) + 'px';
  pitch.classList.toggle('sm', h*3/4 < 330);
}
addEventListener('resize', ()=>{ if($('#screen.lineupgrid')) fitLineup(); });

/* toque num jogador: o que importa para escalar */
function playerQuick(d, p, role){
  if(!p) return; ensureAttrs(p);
  const w = d.w, onField = !!role, r = role || p.pos, gk = r==='GOL', s = pSS(p);
  const W = ROLE_W[r] || {}, keys = Object.keys(W).sort((a,b)=>W[b]-W[a]).slice(0,6);
  const e = Math.round(p.energy ?? 100), m = Math.round(p.mor ?? 70);
  const bar = (v, c) => `<span class="pq-bar"><i style="width:${v}%;background:${c}"></i></span>`;
  const ec = e>=75 ? '#4caf78' : e>=50 ? '#e2b33c' : '#e0564a', mc = m>=60 ? '#4caf78' : m>=40 ? '#e2b33c' : '#e0564a';
  const here = Math.round(effOvr(p, r)), nat = p.ovr;
  const status = p.inj ? `${icon('bandage')} Lesionado: ${p.inj} jogo(s)` : p.susp ? `${icon('ban')} Suspenso: ${p.susp} jogo(s)` : e < 60 ? `${icon('battery-low')} Cansado: rende menos` : '';
  sheet(`<div class="pq">
      <div class="pq-top">
        <div class="pq-ph">${avatar(lookFor(p), 'jogador', myTeam(d))}</div>
        <div class="pq-id"><b>${esc(p.name)}</b><span>${posBadge(p.pos)}${pos2Tags(p)} <small>${p.age} anos • ${p.ctr ? roleName(p.ctr.role) : 'Emprestado'}</small></span></div>
        <div class="pq-ovr"><b>${here}</b><small>${onField ? (r===p.pos ? 'na posição' : `como ${r}`) : 'geral'}</small>${onField && r!==p.pos ? `<em>${nat} como ${p.pos}</em>` : ''}</div>
      </div>
      ${status ? `<div class="pq-warn">${status}</div>` : ''}
      <div class="pq-bars"><div><small>Energia</small>${bar(e, ec)}<b>${e}%</b></div><div><small>Moral</small>${bar(m, mc)}<b>${m}</b></div></div>
      <div class="pq-k">${[['Jogos', s.j], ...(gk ? [['S/ sofrer', s.cs]] : [['Gols', s.g], ['Assist.', s.a]]), ['Nota', s.j ? (s.rs/s.j).toFixed(1).replace('.', ',') : '-']].map(([l,v])=>`<div><small>${l}</small><b>${v}</b></div>`).join('')}</div>
      <div class="pq-at"><small>Atributos que pesam ${onField ? `como ${r}` : `na posição`}</small>${keys.map(k=>`<div class="arow"><span>${attrName(k)}</span>${attrBar(p.at[k])}</div>`).join('')}</div>
      ${onField ? instrChips(d, p, r) : ''}
      <button class="btn-ghost" style="width:100%;margin-top:10px" data-full>${icon('id-card')} Ficha completa</button>
    </div>`,
  (bg, close)=>{
    bg.querySelector('[data-full]').onclick = ()=>{ close(); setTimeout(()=>playerSheet(d, p), 200); };
    bg.querySelectorAll('[data-ins]').forEach(b=>b.onclick=()=>{ setInstr(d, p.id, b.dataset.ins); save();
      bg.querySelectorAll('[data-ins]').forEach(x=>x.classList.toggle('sel', x===b)); refresh(); toast(`${p.name.split(' ').slice(-1)[0]}: ${INSTR[b.dataset.ins].n.toLowerCase()}`); });
  });
}

/* ---------- kit de arrasto genérico (usado na partida) ---------- */
function dragKit(o){
  // o: {els, sel (alvos), loc(el), canStart(loc), valid(a,b), drop(a,b), tap(el), scroller}
  let drag = null, justDragged = false;
  const targetAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest(o.sel); };
  const clearOver = () => { if(drag && drag.over) drag.over.classList.remove('dnd-over','dnd-no'); };
  const stop = () => { if(!drag) return; drag.g.remove(); drag.el.classList.remove('dnd-src'); clearOver(); document.body.classList.remove('dragging'); drag = null; };
  function start(st, e){
    const r = st.el.getBoundingClientRect(), g = st.el.cloneNode(true);
    g.className += ' dnd-ghost'; g.removeAttribute('style'); g.style.width = r.width + 'px'; document.body.appendChild(g);
    drag = {...st, g, dx: r.width/2, dy: r.height/2, over: null};
    st.el.classList.add('dnd-src'); document.body.classList.add('dragging');
    if(navigator.vibrate) try{ navigator.vibrate(12); }catch(_){}
    move(e);
  }
  function move(e){
    drag.g.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px) scale(1.1)`;
    const t = targetAt(e.clientX, e.clientY);
    if(drag.over && drag.over!==t) clearOver();
    if(t && t!==drag.el){ t.classList.add(o.valid(drag.src, o.loc(t)) ? 'dnd-over' : 'dnd-no'); drag.over = t; } else drag.over = null;
    const S = o.scroller; if(S){ const R = S.getBoundingClientRect(); if(e.clientY < R.top + 40) S.scrollTop -= 10; else if(e.clientY > R.bottom - 40) S.scrollTop += 10; }
  }
  o.els.forEach(el=>{
    el.addEventListener('pointerdown', e=>{
      if(e.button && e.button!==0) return;
      const src = o.loc(el); if(!o.canStart(src)) return;
      const st = {el, src, x: e.clientX, y: e.clientY, id: e.pointerId};
      const mv = ev => { if(ev.pointerId!==st.id) return;
        if(drag){ ev.preventDefault(); move(ev); return; }
        if(Math.hypot(ev.clientX - st.x, ev.clientY - st.y) < 7) return;
        start(st, ev); try{ el.setPointerCapture(st.id); }catch(_){} };
      const up = ev => { if(ev.pointerId!==st.id) return;
        if(drag){ justDragged = true; setTimeout(()=>justDragged = false, 60);
          const t = targetAt(ev.clientX, ev.clientY), a = drag.src, b = t && t!==drag.el ? o.loc(t) : null; stop();
          if(b) o.drop(a, b); }
        cleanup(); };
      const cancel = () => { stop(); cleanup(); };
      const cleanup = () => { removeEventListener('pointermove', mv, {passive:false}); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); };
      addEventListener('pointermove', mv, {passive:false}); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
    });
    el.addEventListener('click', e=>{ if(justDragged){ e.preventDefault(); return; } o.tap && o.tap(el); });
    el.addEventListener('contextmenu', e=>e.preventDefault());
  });
}

/* ---------- banco na partida ---------- */
function matchBench(d, M){
  const list = (M.bench || d.w.squad.filter(p=>!M.slots.includes(p.id) || M.played.has(p.id)).map(p=>p.id).slice(0, 9)).map(id=>pById(d, id)).filter(Boolean);
  const avail = p => !M.slots.includes(p.id) && !M.played.has(p.id) && !p.inj && !p.susp;
  const left = 5 - M.subs;
  return `<div class="dug htbn"><div class="dug-h"><b>${icon('armchair')} Banco</b><small>${left>0 ? `${left} troca${left>1?'s':''} restante${left>1?'s':''} • arraste sobre quem sai` : 'Sem trocas restantes'}</small></div>
    <div class="dug-row">${list.map(p=>{ const ok = avail(p), inField = M.slots.includes(p.id);
      const card = pCard(Object.assign(Object.create(p), {energy: M.E[p.id] ?? p.energy}), `data-hin="${p.id}"`);
      return ok ? card : card.replace('class="pc ', `class="pc used ${inField ? 'infield' : ''} `).replace('<span class="pc-n">', `<span class="pc-tag">${inField ? 'entrou' : 'saiu'}</span><span class="pc-n">`); }).join('')}
      ${Array.from({length: Math.max(0, 9 - list.length)}, ()=>`<span class="pc empty"><span class="pc-o">–</span><span class="pc-p">&nbsp;</span><span class="pc-n">vago</span><span class="pc-e"></span></span>`).join('')}</div></div>`;
}
function matchDnD(d, M, box, title){
  const f = FORMATIONS[M.formation], ms = M.home ? 0 : 1;
  const loc = el => el.dataset.i != null ? {kind:'slot', i:+el.dataset.i, id: M.slots[+el.dataset.i]} : {kind:'bench', id: el.dataset.hin};
  const benchOk = id => { const p = pById(d, id); return p && !M.slots.includes(id) && !M.played.has(id) && !p.inj && !p.susp; };
  const sync = i => { const V = M.view && !M.view.dead ? M.view : null; const p = pById(d, M.slots[i]); if(!V || !p) return;
    V.setName(ms, i, p.name); V.setAttrs(ms, i, ensureAttrs(p).at); V.setForm && V.setForm(ms, i, typeof formOf==='function' ? formOf(p) : 0); V.setInstr(ms, i, instrOf(d, p.id, f[i][0])); };
  dragKit({
    els: [...box.querySelectorAll('.htpitch .tok, .htbn .pc[data-hin]')],
    sel: '.htpitch .tok, .htbn .pc[data-hin]', loc, scroller: box,
    canStart: a => a.kind==='slot' ? !!a.id : benchOk(a.id),
    valid: (a, b) => a.kind==='bench' ? b.kind==='slot' && M.subs < 5 : b.kind==='slot' || (b.kind==='bench' && benchOk(b.id) && M.subs < 5),
    drop: (a, b) => {
      if(a.kind==='slot' && b.kind==='slot'){
        [M.slots[a.i], M.slots[b.i]] = [M.slots[b.i], M.slots[a.i]]; sync(a.i); sync(b.i);
        const na = pById(d, M.slots[b.i]), nb = pById(d, M.slots[a.i]);
        addEv(M,'shuffle',`${esc(na.name.split(' ').slice(-1)[0])} vai para ${f[b.i][0]} e ${esc(nb.name.split(' ').slice(-1)[0])} para ${f[a.i][0]}.`,'tipev');
        toast(`${na.name.split(' ').slice(-1)[0]} ⇄ ${nb.name.split(' ').slice(-1)[0]}`); managePanel(title); return; }
      const slot = a.kind==='slot' ? a : b, inn = pById(d, a.kind==='bench' ? a.id : b.id);
      if(M.subs >= 5){ toast('Você já fez as 5 substituições'); return; }
      if(!benchOk(inn.id)){ toast('Esse reserva não pode entrar'); return; }
      const out = pById(d, M.slots[slot.i]);
      (M.roleOf = M.roleOf || {})[out.id] = f[slot.i][0];
      (M.subBanners = M.subBanners || []).push({out: out.name, inn: inn.name, inId: inn.id, team: myTeam(d).short, idx: slot.i});
      M.slots[slot.i] = inn.id; M.played.add(inn.id); M.subs++;
      if(M.forceSub===out.id) M.forceSub = null;
      M.htSel = null; toast(`Sai ${out.name.split(' ').slice(-1)[0]}, entra ${inn.name.split(' ').slice(-1)[0]}`); managePanel(title);
    },
    tap: el => { const a = loc(el);
      if(a.kind==='slot'){ M.htSel = M.htSel===a.id ? null : a.id; managePanel(title); }
      else playerQuick(d, pById(d, a.id)); }
  });
}
