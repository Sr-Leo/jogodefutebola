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
  return `<div class="bench"><div class="bench-h"><b>${icon('users')} Banco e elenco</b><small>${res.length} fora do time</small></div>
    <div class="bench-row">${res.map(p=>{ const out = p.inj || p.susp, e = Math.round(p.energy ?? 100);
      return `<button class="bcard ${out ? 'out' : ''}" data-bid="${p.id}">
        <span class="bc-o">${p.ovr}</span>${posBadge(p.pos)}
        <span class="bc-n">${esc(p.name.split(' ').slice(-1)[0])}</span>
        ${out ? `<span class="bc-x">${p.inj ? icon('bandage') + ' lesão' : 'suspenso'}</span>` : `<span class="teb"><i style="width:${e}%;background:${eCol(e)}"></i></span>`}
      </button>`; }).join('') || '<p class="muted" style="margin:6px 4px">Todo o elenco está em campo.</p>'}</div></div>`;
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
    const y = scr.scrollTop, bx = ($('.bench-row')||{}).scrollLeft || 0;
    save(); refresh(); scr.scrollTop = y; const br = $('.bench-row'); if(br) br.scrollLeft = bx; if(msg) toast(msg);
  }

  $$('.pitch .tok, .bench .bcard').forEach(el=>{
    const isBench = el.classList.contains('bcard');
    el.addEventListener('pointerdown', e=>{
      if(e.button && e.button!==0) return;
      const st = {el, src: srcOf(el), x: e.clientX, y: e.clientY, id: e.pointerId, t: Date.now()};
      if(!st.src.id && st.src.kind==='slot'){ }                // vaga vazia: só toque
      let timer = isBench ? setTimeout(()=>{ if(!drag && pending===st){ start(st, {clientX:st.x, clientY:st.y}); try{ el.setPointerCapture(st.id); }catch(_){} } }, 320) : null;
      pending = st;
      const mv = ev => {
        if(ev.pointerId!==st.id) return;
        if(drag){ ev.preventDefault(); move(ev); return; }
        const dx = ev.clientX - st.x, dy = ev.clientY - st.y, dist = Math.hypot(dx, dy);
        if(dist < 7) return;
        if(!st.src.id){ cleanup(); return; }
        if(isBench && Math.abs(dx) > Math.abs(dy)){ cleanup(); return; }       // gesto de rolar o banco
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
      if(isBench) playerSheet(d, pById(d, el.dataset.bid)); else pickForSlot(d, +el.dataset.i);
    });
    el.addEventListener('contextmenu', e=>e.preventDefault());
  });
  let pending = null;
}
