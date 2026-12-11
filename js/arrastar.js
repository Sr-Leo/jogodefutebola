/* =========================================================
   ESCALAÇÃO NO ARRASTO: campo + banco na mesma tela.
   • campo → campo: os dois trocam de posição
   • banco → campo: entra no lugar (quem estava vai para o banco)
   • campo → banco: troca com aquele reserva
   Toque simples continua abrindo a lista / instruções.
   ========================================================= */
Object.assign(ICONS, {"move": "<path d=\"M12 2v20\" /> <path d=\"m15 19-3 3-3-3\" /> <path d=\"m19 9 3 3-3 3\" /> <path d=\"M2 12h20\" /> <path d=\"m5 9-3 3 3 3\" /> <path d=\"m9 5 3-3 3 3\" />"});

function benchStrip(d){
  const L = d.w.lineup, res = d.w.squad.filter(p=>!L.slots.includes(p.id)).sort(bySquadOrder);
  const eCol = e => e>=75 ? '#4caf78' : e>=50 ? '#e2b33c' : '#e0564a';
  return `<div class="bench"><div class="bench-h"><b>${icon('users')} Banco e elenco</b><small>${res.length} fora do time • arraste para trocar</small></div>
    <div class="bench-grid">${res.map(p=>{ const out = p.inj || p.susp, e = Math.round(p.energy ?? 100);
      return `<button class="bcard ${out ? 'out' : ''}" data-bid="${p.id}">
        <span class="bc-o pr-${p.pos}">${p.ovr}${out ? `<i class="bc-x">${p.inj ? icon('bandage') : 'S'}</i>` : ''}</span>
        <span class="bc-n"><i class="trp">${p.pos}</i>${esc(p.name.split(' ').slice(-1)[0])}</span>
        <span class="teb"><i style="width:${out ? 0 : e}%;background:${eCol(e)}"></i></span>
      </button>`; }).join('') || '<p class="muted" style="margin:6px 4px;grid-column:1/-1">Todo o elenco está em campo.</p>'}</div></div>`;
}

function lineupDnD(d){
  const L = d.w.lineup, scr = $('#screen');
  let drag = null, justDragged = false;
  const unavailable = id => { const p = pById(d, id); return !p || p.inj || p.susp; };
  const srcOf = el => el.dataset.i != null ? {kind:'slot', i:+el.dataset.i, id:L.slots[+el.dataset.i]} : {kind:'bench', id:el.dataset.bid};
  const targetAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('.pitch .tok, .bench .bcard'); };

  function start(st, e){
    const r = st.el.getBoundingClientRect();
    const g = st.el.cloneNode(true); g.className += ' dnd-ghost'; g.removeAttribute('style');
    g.style.width = r.width + 'px'; document.body.appendChild(g);
    drag = {...st, g, dx: r.width/2, dy: r.height/2, over: null};
    st.el.classList.add('dnd-src'); document.body.classList.add('dragging');
    if(navigator.vibrate) try{ navigator.vibrate(12); }catch(_){}
    move(e);
  }
  function move(e){
    if(!drag) return;
    drag.g.style.transform = `translate(${e.clientX - drag.dx}px, ${e.clientY - drag.dy}px) scale(1.08)`;
    const t = targetAt(e.clientX, e.clientY), ok = t && t!==drag.el && validDrop(drag.src, srcOf(t));
    if(drag.over && drag.over!==t) drag.over.classList.remove('dnd-over','dnd-no');
    if(t && t!==drag.el){ t.classList.add(ok ? 'dnd-over' : 'dnd-no'); drag.over = t; } else drag.over = null;
    // rola a tela perto das bordas
    const R = scr.getBoundingClientRect();
    if(e.clientY < R.top + 50) scr.scrollTop -= 10; else if(e.clientY > R.bottom - 50) scr.scrollTop += 10;
  }
  function validDrop(a, b){
    if(!a || !b) return false;
    if(a.kind==='bench' && b.kind==='bench') return false;
    if(a.kind==='bench' && unavailable(a.id)) return false;
    if(b.kind==='bench' && unavailable(b.id)) return false;
    return true;
  }
  function drop(e){
    const t = targetAt(e.clientX, e.clientY), a = drag.src, b = t && t!==drag.el ? srcOf(t) : null;
    drag.g.remove(); drag.el.classList.remove('dnd-src'); if(drag.over) drag.over.classList.remove('dnd-over','dnd-no');
    document.body.classList.remove('dragging'); drag = null;
    if(!b) return;
    if(!validDrop(a, b)){ toast(b.kind==='bench' || a.kind==='bench' ? 'Jogador lesionado ou suspenso não pode entrar.' : 'Troca inválida'); return; }
    const nm = id => { const p = pById(d, id); return p ? p.name.split(' ').slice(-1)[0] : 'vaga'; };
    let msg;
    if(a.kind==='slot' && b.kind==='slot'){ [L.slots[a.i], L.slots[b.i]] = [L.slots[b.i], L.slots[a.i]]; msg = b.id ? `${nm(a.id)} ⇄ ${nm(b.id)}` : `${nm(a.id)} muda de posição`; }
    else if(a.kind==='bench' && b.kind==='slot'){ L.slots[b.i] = a.id; msg = b.id ? `Entra ${nm(a.id)}, sai ${nm(b.id)}` : `${nm(a.id)} entra no time`; }
    else if(a.kind==='slot' && b.kind==='bench'){ L.slots[a.i] = b.id; msg = a.id ? `Entra ${nm(b.id)}, sai ${nm(a.id)}` : `${nm(b.id)} entra no time`; }
    if(L.out){ delete L.out[a.i]; if(b.i!=null) delete L.out[b.i]; }
    const y = scr.scrollTop; save(); refresh(); scr.scrollTop = y; if(msg) toast(msg);
  }

  $$('.pitch .tok, .bench .bcard').forEach(el=>{
    const isBench = el.classList.contains('bcard');
    el.addEventListener('pointerdown', e=>{
      if(e.button && e.button!==0) return;
      const st = {el, src: srcOf(el), x: e.clientX, y: e.clientY, id: e.pointerId, t: Date.now()};
      if(!st.src.id && st.src.kind==='slot'){ }                // vaga vazia: só toque
      let timer = null;
      pending = st;
      const mv = ev => {
        if(ev.pointerId!==st.id) return;
        if(drag){ ev.preventDefault(); move(ev); return; }
        const dx = ev.clientX - st.x, dy = ev.clientY - st.y, dist = Math.hypot(dx, dy);
        if(dist < 7) return;
        if(!st.src.id){ cleanup(); return; }
        clearTimeout(timer); start(st, ev); try{ el.setPointerCapture(st.id); }catch(_){}
      };
      const up = ev => { if(ev.pointerId!==st.id) return; clearTimeout(timer);
        if(drag){ justDragged = true; setTimeout(()=>justDragged = false, 60); drop(ev); }
        cleanup(); };
      const cleanup = () => { clearTimeout(timer); pending = null; window.removeEventListener('pointermove', mv, {passive:false}); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', cancel); };
      const cancel = ev => { if(drag){ drag.g.remove(); drag.el.classList.remove('dnd-src'); if(drag.over) drag.over.classList.remove('dnd-over','dnd-no'); document.body.classList.remove('dragging'); drag = null; } cleanup(); };
      window.addEventListener('pointermove', mv, {passive:false}); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', cancel);
    });
    el.addEventListener('click', e=>{
      if(justDragged){ e.preventDefault(); return; }
      if(isBench){ playerQuick(d, pById(d, el.dataset.bid)); return; }
      const i = +el.dataset.i, p = pById(d, L.slots[i]);
      if(!p){ toast('Arraste um jogador do banco para esta vaga'); return; }
      playerQuick(d, p, FORMATIONS[L.formation][i][0]);
    });
    el.addEventListener('contextmenu', e=>e.preventDefault());
  });
  let pending = null;
}

/* campo do tamanho que sobra: campo + banco cabem juntos na tela */
function fitLineup(){
  const pitch = $('#screen.lineupgrid > .pitch'), bench = $('#screen .bench'); if(!pitch || !bench) return;
  if(innerWidth > innerHeight && innerWidth >= 600){ pitch.style.height = ''; pitch.style.width = ''; return; }
  const scr = $('#screen'), top = pitch.getBoundingClientRect().top - scr.getBoundingClientRect().top + scr.scrollTop;
  const foot = ($('#footer') && $('#footer').offsetHeight) || 0;
  const avail = scr.clientHeight - top - bench.offsetHeight - foot - 12;
  const maxH = (scr.clientWidth - 24) * 4/3, h = Math.max(260, Math.min(maxH, avail));
  pitch.style.height = h + 'px'; pitch.style.width = (h*3/4) + 'px';
  pitch.classList.toggle('sm', h*3/4 < 300);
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
