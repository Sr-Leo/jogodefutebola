/* =========================================================
   NÚCLEO: estado, save, utilitários, desenhos, navegação
   ========================================================= */
const SAVE_KEY = 'futebol_carreira_saves_v1';
const loadSaves = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch(e){ return {}; } };
const APP_VERSION = '0.48.0';
/* carreira vinda do app antigo (APK com o jogo dentro): o app novo entrega o save uma única vez */
(function importLegacy(){
  try {
    if(!window.AndroidApp || !AndroidApp.getLegacy || localStorage.getItem('fc_legacy_imported')) return;
    const cur = localStorage.getItem(SAVE_KEY), old = AndroidApp.getLegacy();
    if(old && old.length > 2 && (!cur || cur.length <= 2)){ localStorage.setItem(SAVE_KEY, old); window.__legacyImported = true; }
    localStorage.setItem('fc_legacy_imported', '1');
  } catch(e){}
})();
let saves = loadSaves();
/* backup: exporta e importa todas as carreiras como um código de texto */
function exportCode(){ try { return 'FC1:' + btoa(unescape(encodeURIComponent(localStorage.getItem(SAVE_KEY) || '{}'))); } catch(e){ return ''; } }
function importCode(code){
  code = (code||'').trim(); if(code.startsWith('FC1:')) code = code.slice(4);
  let obj; try { obj = JSON.parse(decodeURIComponent(escape(atob(code)))); } catch(e){ try { obj = JSON.parse(code); } catch(e2){ return false; } }
  if(!obj || typeof obj!=='object' || !(obj.treinador || obj.jogador)) return false;
  Object.keys(obj).forEach(k=>{ saves[k] = migrateSave(obj[k]); }); localStorage.setItem(SAVE_KEY, JSON.stringify(saves)); return true;
}
function backupSheet(){
  const code = exportCode(), n = Object.keys(saves).filter(k=>saves[k] && saves[k].w).length;
  sheet(`<h3>${icon('save')} BACKUP DA CARREIRA</h3>
    <p class="muted" style="margin:-4px 0 10px">${n ? `${n} carreira(s) salva(s) neste aparelho.` : 'Nenhuma carreira salva ainda.'} Copie o código para guardar ou levar para outro aparelho; cole um código para trazer uma carreira.</p>
    <textarea id="bkc" class="bkc" readonly>${code}</textarea>
    <div class="row2"><button class="btn-next" id="bkcopy">${icon('copy')} Copiar código</button><button class="btn-ghost" id="bkpaste">${icon('download')} Importar código</button></div>
    <textarea id="bki" class="bkc" placeholder="Cole aqui o código da carreira" hidden></textarea>
    <button class="btn-next" id="bkgo" style="width:100%;margin-top:8px" hidden>Carregar carreira</button>`,
    (bg, close)=>{
      const ta = $('#bkc', bg);
      $('#bkcopy', bg).onclick = ()=>{ ta.removeAttribute('readonly'); ta.select(); ta.setSelectionRange(0, ta.value.length);
        let ok = false; try { ok = document.execCommand('copy'); } catch(e){}
        if(!ok && navigator.clipboard) navigator.clipboard.writeText(ta.value).then(()=>toast('Código copiado'), ()=>toast('Selecione e copie o código'));
        else toast(ok ? 'Código copiado' : 'Selecione e copie o código'); ta.setAttribute('readonly',''); };
      $('#bkpaste', bg).onclick = ()=>{ $('#bki', bg).hidden = false; $('#bkgo', bg).hidden = false; $('#bki', bg).focus(); };
      $('#bkgo', bg).onclick = ()=>{ if(importCode($('#bki', bg).value)){ close(); toast('Carreira importada'); resetTo(['home']); } else toast('Código inválido'); };
    });
}
function migratePos(p, i){ const m = OLD_POS[p]; return m ? m[i % m.length] : p; }
function migrateSave(d){
  if(!d) return d;
  const r = migrateSave0(d); migrateWorld(r); return r;
}
/* saves de antes do formato real: o mundo é montado e a temporada atual recomeça no formato novo */
function migrateWorld(d){
  if(!d || !d.w) return;
  // atributos e posições secundárias para jogadores de saves antigos
  ['squad','youth','market','precon'].forEach(k=>(d.w[k]||[]).forEach(p=>ensureAttrs(p)));
  (d.w.loanedOut||[]).forEach(x=>x.p && ensureAttrs(x.p));
  if(d.w.leagues){ wireWorld(d); try { migrateRealComps(d); } catch(e){ console.warn(e); } return; }
  const w = d.w; delete w.league;
  buildWorld(d); w.round = 0; w.lvl = d.level;
  if(d.mode==='treinador' && w.squad) w.squad.forEach(p=>{ p.energy = Math.max(p.energy||100, 80); });
  setupSeason(d);
  news(d,'calendar-days',`Competições no formato real: a temporada ${w.season} recomeça com ${w.league.teams.length} clubes na ${w.league.name.replace("Brasileirão ","")} e as copas de verdade.`);
}
function migrateSave0(d){
  if(!d) return d;
  if(d.v>=2){ if(d.w && !d.w.cal){ initCareerStats(d); migrateCalendar(d); } d.v = 3; migrateCareer(d); return d; }
  if(d.profile) d.profile.pos = migratePos(d.profile.pos, 0);
  if(d.w){
    ['squad','youth','market'].forEach(k=>(d.w[k]||[]).forEach((p,i)=>p.pos = migratePos(p.pos,i)));
    if(d.w.lineup){ d.w.lineup.slots = autoLineup(d, d.w.lineup.formation); }
    (d.w.news||[]).forEach(n=>{ if(EMO_OLD[n.icon]) n.icon = EMO_OLD[n.icon]; });
  }
  if(d.w){ initCareerStats(d); migrateCalendar(d); }
  d.v = 3; migrateCareer(d); return d;
}
/* carreiras antigas: configurações padrão (sem regras novas), contratos e objetivos */
function migrateCareer(d){
  if(d.mode!=='treinador' || !d.w) return;
  if(!d.cfg) d.cfg = {cur:'EUR', diff:'normal', ban:false, nt:false, est:false};
  if(d.w.squad) initContracts(d);
  if(!d.w.autoPre && d.w.presets){ const i = d.w.presets.findIndex(Boolean); d.w.autoPre = {on:true, i: i<0 ? null : i}; }
  if(!d.w.goals) makeObjectives(d);
  // salários antigos da comissão técnica eram irreais: ajusta para o mercado
  if(d.w.staff && !d.w.staffSalV2){ const rep = (myTeam(d)||{rep:2}).rep; Object.values(d.w.staff).forEach(s=>{ if(s && s.sal > staffFair(s.lvl, rep)*1.6) s.sal = Math.round(staffFair(s.lvl, rep)*1000)/1000; }); d.w.staffSalV2 = true; }
}
function save(){ if(draft && draft.w){ saves[draft.mode] = draft; } try { localStorage.setItem(SAVE_KEY, JSON.stringify(saves)); } catch(e){} }

let draft = null;   // carreira atual
let stack = [];
let dir = 'in';
let uid = Date.now() % 100000;
const nid = () => 'p' + (uid++).toString(36);

/* ---------- utilitários ---------- */
const $  = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd = (a,b) => a + Math.random()*(b-a);
const randi = (a,b) => Math.floor(rnd(a,b+1));
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const pick = a => a[Math.floor(Math.random()*a.length)];
const shuffle = a => { a = a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const nation = code => NATIONS.find(n=>n[0]===code) || (typeof REAL_NATIONS!=='undefined' && REAL_NATIONS.find(n=>n[0]===code)) || NATIONS[0];
const club = id => CLUBS.find(c=>c.id===id) || LEGACY_CLUBS.find(c=>c.id===id);
const stars = n => '★'.repeat(n) + '☆'.repeat(5-n);
/* moedas: valores adaptados à realidade de cada mercado, não câmbio direto.
   O real usa ~2,4 por euro interno, para que salários, caixa e preços fiquem na escala
   do futebol brasileiro (um titular de time grande custa dezenas de milhões de reais). */
const CURRENCIES = {BRL:{sym:'R$', rate:2.4, name:'Real (R$)'}, EUR:{sym:'€', rate:1, name:'Euro (€)'}, USD:{sym:'US$', rate:1.1, name:'Dólar (US$)'}, GBP:{sym:'£', rate:.86, name:'Libra (£)'}};
const curOf = () => CURRENCIES[(draft && draft.cfg && draft.cfg.cur) || 'EUR'] || CURRENCIES.EUR;
/* campo de valor digitável: mostra o valor inteiro na moeda escolhida (R$ 1.250.000) e
   formata enquanto digita; os botões − e + continuam ajustando aos poucos */
const toCurUnits = vM => Math.round(vM*curOf().rate*1e6);
const fromCurUnits = n => n/curOf().rate/1e6;
const fmtInt = n => String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function moneyInput(key, vM, small){
  return `<div class="mfield ${small?'sm':''}" data-key="${key}"><button type="button" data-mstep="-1" aria-label="Diminuir">−</button><label><span>${curOf().sym}</span><input type="text" inputmode="numeric" autocomplete="off" value="${fmtInt(toCurUnits(vM))}"></label><button type="button" data-mstep="1" aria-label="Aumentar">+</button></div>`;
}
function bindMoneyInputs(root, set, step){
  root.querySelectorAll('.mfield').forEach(f=>{
    const k = f.dataset.key, inp = f.querySelector('input');
    // o valor vale enquanto digita (no celular tocar num botão nem sempre tira o foco do campo)
    inp.oninput = ()=>{ const dg = inp.value.replace(/\D/g,'').replace(/^0+(?=\d)/,'').slice(0,13); inp.value = dg ? fmtInt(+dg) : ''; if(dg) set(k, fromCurUnits(+dg), true); };
    inp.onfocus = ()=>setTimeout(()=>{ try { inp.select(); } catch(e){} }, 0);
    inp.onkeydown = e=>{ if(e.key==='Enter') inp.blur(); };
    inp.onchange = ()=>{ const dg = inp.value.replace(/\D/g,''); set(k, dg ? fromCurUnits(+dg) : null); };
    f.querySelectorAll('[data-mstep]').forEach(b=>{ b.onmousedown = e=>e.preventDefault(); b.onclick = ()=>step(k, +b.dataset.mstep); });
  });
}
/* dinheiro do clube: valor interno em € milhões, exibido na moeda escolhida */
const moneyM = v => { const c = curOf(); v *= c.rate; const s = v<0?'-':''; v=Math.abs(v);
  if(v>=1000) return `${s}${c.sym} ${(v/1000).toFixed(2).replace('.',',')} bi`;
  return v>=1 ? `${s}${c.sym} ${v.toFixed(v>=100?0:1).replace('.',',')} mi` : `${s}${c.sym} ${Math.round(v*1000)} mil`; };
/* dinheiro pessoal em € mil */
const moneyK = v => { const c = curOf(); v *= c.rate; return v>=1000 ? `${c.sym} ${(v/1000).toFixed(2).replace('.',',')} mi` : `${c.sym} ${Math.round(v)} mil`; };

function toast(msg, ms){ const t=document.createElement('div'); t.className='toast'; t.textContent=msg; $('#app').appendChild(t); setTimeout(()=>t.remove(),ms||2700); }

/* Folha inferior (bottom sheet) genérica */
function sheet(html, onMount, cls=''){
  const bg = document.createElement('div'); bg.className='sheet-bg';
  if(!cls && html.includes('class="ficha"')) cls = 'fsheet';   // fichas: folha alta e compacta, sem precisar rolar
  bg.innerHTML = `<div class="sheet ${cls}">${html}</div>`;
  bg.onclick = e=>{ if(e.target===bg) bg.remove(); };
  $('#app').appendChild(bg);
  const close = ()=>bg.remove();
  onMount && onMount(bg, close);
  return close;
}
function confirmSheet(title, text, okLabel, onOk, danger=true){
  sheet(`<h3>${title}</h3><p class="muted" style="margin-bottom:16px">${text}</p>
    <div style="display:flex;gap:12px"><button class="btn-ghost" style="flex:1" data-no>Cancelar</button>
    <button class="btn-next ${danger?'danger':''}" style="flex:1;min-width:0" data-yes>${okLabel}</button></div>`,
    (bg,close)=>{ bg.querySelector('[data-no]').onclick=close; bg.querySelector('[data-yes]').onclick=()=>{ close(); onOk(); }; });
}

function bindChips(sel, fn){
  $$(sel+' .chip').forEach(b=>b.onclick=()=>{ $$(sel+' .chip').forEach(x=>x.classList.toggle('sel',x===b)); fn(b.dataset.v); });
}

/* ---------- seletores ----------
   Toda fileira de opções (.chips) vira um botão com a opção escolhida;
   ao tocar, abre uma tabela com todas as opções. A fileira original fica
   escondida e continua recebendo o clique, então as telas não mudam.
   Use class="chips keep" para manter os botões à mostra. */
function pickerTitle(ch){
  if(ch.dataset.title) return ch.dataset.title;
  const f = ch.closest('.field'); if(f && f.querySelector('label')) return f.querySelector('label').textContent;
  const r = ch.closest('.nrow'); if(r && r.querySelector('span')) return r.querySelector('span').childNodes[0].textContent.trim();
  let p = ch.previousElementSibling; while(p && !p.matches('.sec-title,.sec,label,h3')) p = p.previousElementSibling;
  return p ? p.textContent.trim() : 'Escolher';
}
function pickerize(root){
  root.querySelectorAll('.chips:not([data-pk]):not(.keep)').forEach(ch=>{
    const opts = [...ch.children].filter(x=>x.matches('.chip,.sw'));
    if(opts.length < 2) return;
    ch.dataset.pk = '1';
    const isSw = opts[0].classList.contains('sw'), title = pickerTitle(ch);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'picker';
    const face = o => o.classList.contains('sw') ? `<i class="pk-sw" style="background:${o.style.background}"></i>` : o.innerHTML;
    const upd = ()=>{ const sel = opts.find(o=>o.classList.contains('sel'));
      btn.innerHTML = `<span class="pk-v">${sel ? face(sel) : 'Escolher…'}</span><span class="pk-c">${icon('chevron-down')}</span>`; };
    upd();
    ch.style.display = 'none'; ch.after(btn);
    btn.onclick = ()=> sheet(`<h3>${esc(title)}</h3><div class="pk-grid ${isSw?'swg':''}">${opts.map((o,i)=>`<button class="pk-o ${o.classList.contains('sel')?'sel':''} ${o.classList.contains('pos')?'pos':''}" data-i="${i}">${face(o)}</button>`).join('')}</div>`,
      (bg, close)=> bg.querySelectorAll('.pk-o').forEach(b=>b.onclick=()=>{ close(); opts[+b.dataset.i].click(); upd(); }));
  });
}
let pkQueued = false;
new MutationObserver(()=>{ if(pkQueued) return; pkQueued = true; queueMicrotask(()=>{ pkQueued = false; pickerize(document); }); })
  .observe(document.documentElement, {childList:true, subtree:true});

/* ---------- desenhos ---------- */
let crestN = 0;
function crest(c, size=64){
  const k = 'cl'+(crestN++);
  return `<svg width="${size}" height="${Math.round(size*1.15)}" viewBox="0 0 100 115" aria-hidden="true">
    <defs><clipPath id="${k}"><path d="M50 4 L94 18 L94 58 Q94 92 50 111 Q6 92 6 58 L6 18 Z"/></clipPath></defs>
    <g clip-path="url(#${k})">
      <rect width="100" height="115" fill="${c.c1}"/>
      <rect x="0" y="0" width="34" height="115" fill="${c.c2}"/><rect x="66" y="0" width="34" height="115" fill="${c.c2}" opacity=".9"/>
      <rect x="0" y="40" width="100" height="34" fill="rgba(0,0,0,.55)"/>
    </g>
    <path d="M50 4 L94 18 L94 58 Q94 92 50 111 Q6 92 6 58 L6 18 Z" fill="none" stroke="#fff" stroke-width="4"/>
    <text x="50" y="65" text-anchor="middle" font-family="'Barlow Condensed', sans-serif" font-size="26" fill="#fff">${esc(c.short)}</text>
  </svg>`;
}

/* logo de cada marca: forma, cores e símbolo saem do nome (sempre o mesmo logo para a mesma marca) */
const BRAND_GLYPH = [
  [/telecom|internet|onda|net/i, 'M-5 3 a7 7 0 0 1 10 0 M-8 0 a11 11 0 0 1 16 0 M-2 6 a3 3 0 0 1 4 0'],
  [/energia|solar|solaris|luz/i, 'M1 -9 L-5 1 L0 1 L-1 9 L5 -1 L0 -1 Z'],
  [/seguro|banco|bank|capital/i, 'M0 -8 L7 -5 L7 1 Q7 7 0 9 Q-7 7 -7 1 L-7 -5 Z'],
  [/bebida|brisa|água|agua/i, 'M0 -9 Q7 0 5 4 Q3 9 0 9 Q-3 9 -5 4 Q-7 0 0 -9 Z'],
  [/agro|pampa|trigo|alimento/i, 'M0 9 L0 -2 M0 -2 Q-6 -4 -6 -9 Q0 -8 0 -2 M0 -2 Q6 -4 6 -9 Q0 -8 0 -2 M0 4 Q-5 2 -6 -2 M0 4 Q5 2 6 -2'],
  [/cloud|nimbus|nuvem/i, 'M-7 5 Q-10 5 -10 1 Q-10 -3 -6 -3 Q-5 -8 0 -8 Q6 -8 6 -3 Q10 -3 10 1 Q10 5 7 5 Z'],
  [/log[íi]stica|rota|express/i, 'M-9 3 L3 3 L3 -4 L-9 -4 Z M3 -1 L7 -1 L9 2 L9 3 L3 3 M-6 6 a2 2 0 1 0 0.1 0 M5 6 a2 2 0 1 0 0.1 0'],
  [/motor|auto|ômega|omega/i, 'M0 -9 a9 9 0 1 0 0.1 0 M0 -4 a4 4 0 1 0 0.1 0 M0 -9 L0 -4 M8 3 L4 1 M-8 3 L-4 1'],
  [/turismo|mar|viagem/i, 'M-9 2 Q-5 -2 -1 2 Q3 6 7 2 L9 2 M-9 6 Q-5 2 -1 6 Q3 10 7 6 M-3 -6 a4 4 0 1 0 0.1 0'],
  [/saúde|saude|farol|vida/i, 'M-3 -9 L3 -9 L3 -3 L9 -3 L9 3 L3 3 L3 9 L-3 9 L-3 3 L-9 3 L-9 -3 L-3 -3 Z'],
  [/game|pixel|play/i, 'M-8 -3 L8 -3 L8 5 L-8 5 Z M-5 1 L-1 1 M-3 -1 L-3 3 M4 0 a1 1 0 1 0 .1 0 M6 2 a1 1 0 1 0 .1 0'],
];
const BRAND_COLS = [['#e63946','#fff'],['#1d4ed8','#fff'],['#f59e0b','#111'],['#16a34a','#fff'],['#7c3aed','#fff'],['#0ea5e9','#fff'],['#111827','#facc15'],['#db2777','#fff'],['#f97316','#fff'],['#0f766e','#fff']];
function brandHash(t){ let h = 7; for(const ch of String(t)) h = (h*31 + ch.charCodeAt(0)) >>> 0; return h; }
function brandLogo(brand, x, y, s){
  const h = brandHash(brand), [bg, fg] = BRAND_COLS[h % BRAND_COLS.length], shape = (h >> 4) % 4, k = s/24;
  const g = (BRAND_GLYPH.find(([re])=>re.test(brand)) || [])[1];
  const base = shape===0 ? `<circle r="11" fill="${bg}"/>` : shape===1 ? `<rect x="-11" y="-11" width="22" height="22" rx="6" fill="${bg}"/>`
    : shape===2 ? `<path d="M0 -12 L11 -6 L11 6 L0 12 L-11 6 L-11 -6 Z" fill="${bg}"/>` : `<path d="M0 -12 L12 0 L0 12 L-12 0 Z" fill="${bg}"/>`;
  const mark = g ? `<path d="${g}" fill="${/M-?\d+ -?\d+ a/.test(g) && !/Z/.test(g) ? 'none' : fg}" stroke="${fg}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" transform="scale(.82)"/>`
    : `<text y="1" text-anchor="middle" dominant-baseline="middle" font-family="'Barlow Condensed',sans-serif" font-weight="800" font-size="12" fill="${fg}">${esc(String(brand).split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase())}</text>`;
  return `<g transform="translate(${x} ${y}) scale(${k})">${base}${mark}</g>`;
}
const brandLogoSVG = (brand, s=22) => `<svg class="blogo" viewBox="-12 -12 24 24" width="${s}" height="${s}" aria-hidden="true">${brandLogo(brand, 0, 0, 24)}</svg>`;
/* Uniforme com patrocinadores estampados */
/* uniforme (frente e costas) com as marcas encaixadas em cada local.
   O tamanho da letra se ajusta ao espaço de cada área; sel destaca um local. */
const KIT_AREAS = {
  peito: {x:80,  y:92,  w:84, h:18, base:16},
  costas:{x:250, y:40,  w:80, h:14, base:12},
  manga: {x:21,  y:49,  w:30, h:9,  base:7.5, rot:-62},
  calcao:{x:62,  y:186, w:30, h:9,  base:7}
};
function kitSVG(c, spons, sel){
  const by = id => (spons||[]).find(s=>s.slot===id);
  const ink = isLight(c.c1) ? '#111' : '#fff', ink2 = isLight(c.c2) ? '#111' : '#fff';
  const brand = id => { const s = by(id), A = KIT_AREAS[id]; if(!s) return '';
    const t = s.brand.toUpperCase(), col = id==='manga'||id==='calcao' ? ink2 : ink, small = id==='manga' || id==='calcao';
    const ls = small ? A.h*1.25 : A.h*1.35, tw = A.w - ls - 3, fs = Math.min(A.base, tw / (t.length*0.5));
    const rot = A.rot ? `transform="rotate(${A.rot} ${A.x} ${A.y})"` : '';
    if(small) return `<g ${rot}>${brandLogo(s.brand, A.x, A.y, ls)}</g>`;          // manga e calção: só o logo
    const lx = A.x - A.w/2 + ls/2, txx = lx + ls/2 + 3 + tw/2;
    return `<g ${rot}>${brandLogo(s.brand, lx, A.y, ls)}<text x="${txx}" y="${A.y}" text-anchor="middle" dominant-baseline="middle" font-family="'Barlow Condensed', sans-serif" font-weight="700" font-size="${fs.toFixed(1)}" letter-spacing=".3" fill="${col}">${esc(t)}</text></g>`; };
  const mark = id => { if(sel!==id) return ''; const A = KIT_AREAS[id];
    return `<rect x="${A.x-A.w/2-3}" y="${A.y-A.h/2-3}" width="${A.w+6}" height="${A.h+6}" rx="3" fill="rgba(212,175,55,.18)" stroke="#d4af37" stroke-width="1.5" stroke-dasharray="4 3" ${A.rot?`transform="rotate(${A.rot} ${A.x} ${A.y})"`:''}/>`; };
  const front = `<g>
    <path d="M30 20 L60 8 Q80 18 100 8 L130 20 L150 60 L128 70 L124 52 L124 150 L36 150 L36 52 L32 70 L10 60Z" fill="${c.c1}" stroke="rgba(0,0,0,.3)" stroke-width="2"/>
    <path d="M10 60 L30 20 L36 52 L32 70Z" fill="${c.c2}"/><path d="M150 60 L130 20 L124 52 L128 70Z" fill="${c.c2}"/>
    <path d="M60 8 Q80 22 100 8" fill="none" stroke="${c.c2}" stroke-width="6"/>
    <path d="M44 156 L116 156 L120 196 L84 196 L80 182 L76 196 L40 196Z" fill="${c.c2}" stroke="rgba(0,0,0,.3)" stroke-width="2"/>
    ${mark('peito')}${mark('manga')}${mark('calcao')}${brand('peito')}${brand('manga')}${brand('calcao')}
  </g>`;
  const back = `<g>
    <path transform="translate(170 0)" d="M30 20 L60 8 Q80 14 100 8 L130 20 L150 60 L128 70 L124 52 L124 150 L36 150 L36 52 L32 70 L10 60Z" fill="${c.c1}" stroke="rgba(0,0,0,.3)" stroke-width="2"/>
    <path transform="translate(170 0)" d="M10 60 L30 20 L36 52 L32 70Z M150 60 L130 20 L124 52 L128 70Z" fill="${c.c2}"/>
    ${mark('costas')}${brand('costas')}
    <text x="250" y="110" text-anchor="middle" font-family="'Barlow Condensed', sans-serif" font-weight="700" font-size="54" fill="${ink}">10</text>
  </g>`;
  return `<svg viewBox="0 0 330 200" width="100%" aria-hidden="true">${front}${back}</svg>`;
}
function isLight(hex){ const h=hex.replace('#',''); const r=parseInt(h.substr(0,2),16),g=parseInt(h.substr(2,2),16),b=parseInt(h.substr(4,2),16); return (r*299+g*587+b*114)/1000 > 160; }

/* Avatar (busto) */
function avatar(look, mode, clubObj){
  const sk = look.skin, hc = look.hairColor, shade = 'rgba(0,0,0,.18)';
  let back = '', front = '', body = '', beard = '', extra = '';
  switch(look.hair){
    case 'curto':   front = `<path d="M65 84 Q62 44 100 42 Q138 44 135 84 Q130 62 100 60 Q72 62 65 84Z" fill="${hc}"/>`; break;
    case 'raspado': front = `<path d="M66 80 Q66 46 100 45 Q134 46 134 80 Q128 60 100 58 Q72 60 66 80Z" fill="${hc}" opacity=".45"/>`; break;
    case 'topete':  front = `<path d="M65 84 Q60 40 104 34 Q146 38 135 84 Q130 58 108 56 Q90 46 78 60 Q70 68 65 84Z" fill="${hc}"/><path d="M84 44 Q104 22 128 40 Q110 34 96 48Z" fill="${hc}"/>`; break;
    case 'blackpower': back = `<circle cx="100" cy="66" r="50" fill="${hc}"/>`; front = `<path d="M64 78 Q66 50 100 48 Q134 50 136 78 Q126 60 100 58 Q74 60 64 78Z" fill="${hc}"/>`; break;
    case 'moicano': front = `<path d="M66 80 Q66 46 100 45 Q134 46 134 80 Q128 60 100 58 Q72 60 66 80Z" fill="${hc}" opacity=".35"/><path d="M90 60 Q88 30 100 24 Q112 30 110 60Z" fill="${hc}"/>`; break;
    case 'longo':   back = `<path d="M60 80 Q56 40 100 38 Q144 40 140 80 L144 150 L56 150Z" fill="${hc}"/>`; front = `<path d="M65 86 Q62 44 100 42 Q138 44 135 86 Q128 58 100 56 Q72 58 65 86Z" fill="${hc}"/>`; break;
  }
  switch(look.beard){
    case 'bigode': beard = `<path d="M88 107 Q100 100 112 107 Q100 104 88 107Z" fill="${hc}" stroke="${hc}" stroke-width="3" stroke-linejoin="round"/>`; break;
    case 'cavanhaque': beard = `<path d="M90 106 Q100 101 110 106" stroke="${hc}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M92 116 Q100 132 108 116 Q100 121 92 116Z" fill="${hc}"/>`; break;
    case 'cheia': beard = `<path d="M66 92 Q68 132 100 134 Q132 132 134 92 Q130 120 112 118 Q100 112 88 118 Q70 120 66 92Z" fill="${hc}"/><path d="M88 106 Q100 100 112 106" stroke="${hc}" stroke-width="4" fill="none" stroke-linecap="round"/>`; break;
  }
  if(mode==='jogador'){
    const c1 = clubObj ? clubObj.c1 : '#f5c518', c2 = clubObj ? clubObj.c2 : '#111';
    body = `<path d="M24 210 Q26 156 70 144 L130 144 Q174 156 176 210Z" fill="${c1}"/>
      <path d="M24 210 Q26 156 70 144 L76 210Z" fill="${c2}" opacity=".85"/><path d="M176 210 Q174 156 130 144 L124 210Z" fill="${c2}" opacity=".85"/>
      <path d="M84 144 L100 162 L116 144" fill="none" stroke="${c2}" stroke-width="6" stroke-linejoin="round"/>
      <text x="100" y="196" text-anchor="middle" font-family="'Barlow Condensed', sans-serif" font-size="26" fill="${c2}" stroke="rgba(0,0,0,.25)" stroke-width=".6">${look.number}</text>`;
  } else {
    const kc = clubObj ? clubObj.c1 : '#1d4ed8';
    switch(look.outfit){
      case 'terno': body = `<path d="M24 210 Q26 156 70 144 L130 144 Q174 156 176 210Z" fill="#1f2937"/>
        <path d="M82 144 L100 200 L118 144Z" fill="#f8fafc"/><path d="M96 152 L104 152 L106 194 L100 202 L94 194Z" fill="${kc}"/>
        <path d="M70 144 L100 200 L84 210 L62 160Z" fill="#111827"/><path d="M130 144 L100 200 L116 210 L138 160Z" fill="#111827"/>`; break;
      case 'agasalho': body = `<path d="M24 210 Q26 156 70 144 L130 144 Q174 156 176 210Z" fill="${kc}"/>
        <path d="M84 140 L100 150 L116 140 L116 152 L100 160 L84 152Z" fill="${kc}" stroke="rgba(0,0,0,.3)" stroke-width="2"/>
        <line x1="100" y1="158" x2="100" y2="210" stroke="#ddd" stroke-width="3"/><path d="M30 196 L60 156" stroke="#fff" stroke-width="5" opacity=".6"/><path d="M170 196 L140 156" stroke="#fff" stroke-width="5" opacity=".6"/>`; break;
      case 'social': body = `<path d="M24 210 Q26 156 70 144 L130 144 Q174 156 176 210Z" fill="#e5e7eb"/>
        <path d="M84 142 L100 160 L116 142 L120 152 L100 168 L80 152Z" fill="#fff" stroke="#cbd5e1" stroke-width="2"/><line x1="100" y1="168" x2="100" y2="210" stroke="#cbd5e1" stroke-width="2"/>
        <circle cx="100" cy="180" r="2" fill="#94a3b8"/><circle cx="100" cy="196" r="2" fill="#94a3b8"/>`; break;
      default: body = `<path d="M24 210 Q26 156 70 144 L130 144 Q174 156 176 210Z" fill="${kc}"/>
        <path d="M84 144 L100 158 L116 144 L116 136 L84 136Z" fill="#fff"/><line x1="100" y1="158" x2="100" y2="176" stroke="#fff" stroke-width="3"/>`;
    }
    if(look.glasses==='sim') extra = `<g fill="none" stroke="#111" stroke-width="3"><rect x="76" y="82" width="20" height="15" rx="5"/><rect x="104" y="82" width="20" height="15" rx="5"/><line x1="96" y1="88" x2="104" y2="88"/></g>`;
    if(look.glasses==='escuro') extra = `<g stroke="#111" stroke-width="3"><rect x="75" y="81" width="22" height="16" rx="6" fill="#111"/><rect x="103" y="81" width="22" height="16" rx="6" fill="#111"/><line x1="97" y1="88" x2="103" y2="88"/></g>`;
  }
  return `<svg viewBox="0 0 200 210" width="100%" height="100%" aria-hidden="true">
    ${back}${body}
    <rect x="87" y="118" width="26" height="30" rx="8" fill="${sk}"/><rect x="87" y="128" width="26" height="10" fill="${shade}"/>
    <circle cx="66" cy="92" r="8" fill="${sk}"/><circle cx="134" cy="92" r="8" fill="${sk}"/>
    <ellipse cx="100" cy="88" rx="34" ry="42" fill="${sk}"/>
    ${front}
    <path d="M80 80 Q88 75 95 79" stroke="${hc}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <path d="M105 79 Q112 75 120 80" stroke="${hc}" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="87" cy="89" rx="4" ry="4.5" fill="#1b1b1b"/><ellipse cx="113" cy="89" rx="4" ry="4.5" fill="#1b1b1b"/>
    <circle cx="88.4" cy="87.6" r="1.3" fill="#fff"/><circle cx="114.4" cy="87.6" r="1.3" fill="#fff"/>
    <path d="M100 92 Q97 101 101 103" stroke="${shade}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M90 112 Q100 119 110 112" stroke="#5a2a1a" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${beard}${extra}
  </svg>`;
}

/* ---------- orientação ---------- */
/* campo da partida: em pé (padrão, de baixo para cima) ou deitado */
const fieldVert = () => { try { return localStorage.getItem('fc_field') !== 'h'; } catch(e){ return true; } };
const horiz = () => window.matchMedia('(orientation: landscape) and (min-width: 600px)').matches;
/* o app fica em pé; só a partida com o campo vira para a horizontal.
   No APK a ponte AndroidApp gira a tela; no navegador em pé, o app é girado por CSS. */
let curOrient = null;
function setOrient(o){
  document.body.classList.toggle('land', o==='landscape');
  if(o===curOrient) return; curOrient = o;
  try{ if(window.AndroidApp && AndroidApp.setOrientation) AndroidApp.setOrientation(o); }catch(e){}
}
let lastHoriz = null;
window.addEventListener('resize', ()=>{
  const h = horiz(); if(h===lastHoriz) return; lastHoriz = h;
  const cur = stack[stack.length-1];
  if(cur && cur!=='match' && !document.querySelector('.moment')) refresh();
});
function allowPortrait(){ document.body.classList.add('allow-portrait'); try{ localStorage.setItem('fc_portrait','1'); }catch(e){} }

/* ---------- navegação ---------- */
const SCREENS = {};
function go(name, replace=false){
  dir='in';
  if(replace) stack[stack.length-1]=name; else { stack.push(name); history.pushState({d:stack.length},''); }
  render();
}
function back(){ if(stack.length<=1) return; dir='back'; stack.pop(); render(); }
function resetTo(arr){ stack = arr.slice(); dir='in'; render(); }
window.addEventListener('popstate', ()=>{
  // gesto/botão de voltar com uma ficha, lista ou sorteio aberto: fecha o que está por cima e fica na mesma tela
  const tops = [...document.querySelectorAll('.sheet-bg, .dw-ov')];
  if(tops.length){ const t = tops[tops.length-1]; const ok = t.querySelector('#dwOk:not([disabled])'), skip = t.querySelector('#dwSkip');
    if(t.classList.contains('dw-ov')){ if(ok) ok.click(); else if(skip) skip.click(); } else t.remove();
    history.pushState({d:stack.length},''); return; }
  const s = SCREENS[stack[stack.length-1]] && SCREENS[stack[stack.length-1]]();
  if(stack.length>1 && !(s && s.noBack)) back(); else history.pushState({},'');
});
function render(){
  const name = stack[stack.length-1];
  if(render._last && name !== render._last) document.querySelectorAll('.sheet-bg').forEach(x=>x.remove());   // trocou de tela: nada fica sobrando por cima
  if(name==='market' && render._last && render._last !== 'market' && typeof draft!=='undefined' && draft){ draft._mfx = null; draft._mfgo = false; }   // mercado abre vazio: a busca começa pelos filtros
  render._last = name;
  if(name!=='match' && typeof VIEW!=='undefined' && VIEW){ VIEW.destroy(); VIEW = null; if(MATCH) MATCH.view = null; }
  const s = SCREENS[name]();
  setOrient(s.land ? 'landscape' : 'portrait');
  document.body.classList.toggle('vmatch', name==='match' && !!s.full && fieldVert());
  const ht = $('#htp'); if(ht && name!=='match') ht.remove();
  $('#app').classList.toggle('full', !!s.full);
  $('#title').textContent = s.title || ''; fitTitle();
  if(dir!=='none'){ const t = $('#title'); t.style.animation = 'none'; void t.offsetWidth; t.style.animation = ''; }
  $('#backBtn').classList.toggle('hide', !!(stack.length<=1 || s.noBack));
  $('#steps').innerHTML = s.step ? Array.from({length:s.step[1]},(_,i)=>`<i class="${i===s.step[0]-1?'on':''}"></i>`).join('') : (s.right || '');
  const el = $('#screen');
  // transição: a tela que sai desliza e some por cima enquanto a nova entra com os blocos em cascata
  const animate = dir!=='none' && !s.full && !s.land && el.childElementCount && !(typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  if(animate) screenGhost(el, dir);
  el.className = (dir==='back'?'anim-back':'anim-in') + (s.footer?' has-footer':'') + (s.cls?' '+s.cls:'');
  el.innerHTML = s.html;
  el.scrollTop = 0;
  $('#footer').innerHTML = s.footer || '';
  if(dir!=='none') staggerBlocks(el);
  s.mount && s.mount();
  if(name!=='match' && typeof draft!=='undefined' && draft && draft.w && draft.w.presetNote){ const n = draft.w.presetNote; delete draft.w.presetNote; setTimeout(()=>toast(n), 450); }
}
function screenGhost(el, way){
  const r = el.getBoundingClientRect(), app = $('#app').getBoundingClientRect();
  const g = el.cloneNode(true); g.removeAttribute('id'); g.className = el.className.replace(/anim-\S+/g,'') + ' ghost';
  g.style.cssText = `position:absolute;left:${r.left-app.left}px;top:${r.top-app.top}px;width:${r.width}px;height:${r.height}px;margin:0;pointer-events:none;z-index:5;overflow:hidden`;
  g.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
  const inner = document.createElement('div'); inner.style.transform = `translateY(${-el.scrollTop}px)`;
  while(g.firstChild) inner.appendChild(g.firstChild); g.appendChild(inner);
  $('#app').appendChild(g);
  // ida: a tela nova entra por cima, vinda da direita, e a antiga recua escurecendo.
  // volta: a tela atual sai para a direita por cima e revela a anterior.
  g.style.zIndex = way==='back' ? 6 : 1;
  const frames = way==='back'
    ? [{transform:'none', boxShadow:'-14px 0 30px rgba(0,0,0,.45)'},{transform:'translateX(100%)', boxShadow:'-14px 0 30px rgba(0,0,0,0)'}]
    : [{transform:'none', opacity:1, filter:'brightness(1)'},{transform:'translateX(-28%)', opacity:.35, filter:'brightness(.6)'}];
  const a = g.animate(frames, {duration:340, easing:'cubic-bezier(.3,.7,.2,1)', fill:'forwards'});
  a.onfinish = ()=>g.remove(); setTimeout(()=>g.remove(), 600);
}
/* blocos entram em cascata (só os primeiros, para não atrasar telas longas) */
function staggerBlocks(el){
  let i = 0;
  const pick = [...el.children].flatMap(c => c.matches('.cards,.hubgrid,.cnums,.kpis,.idf') ? [...c.children] : [c]);
  pick.forEach(c=>{ if(i>=14) return; c.style.setProperty('--si', i++); c.classList.add('blk-in'); c.addEventListener('animationend', ()=>c.classList.remove('blk-in'), {once:true}); });
}

/* ---------- anúncios no meio da tela ----------
   Placa animada para momentos da temporada (janela, competição nova, premiação).
   Fecha sozinha em ~3 s ou com um toque. */
function announce(o){
  return new Promise(res=>{
    const box = document.createElement('div'); box.className = `ann ${o.tone||''}`;
    const conf = o.confetti ? `<div class="confetti">${Array.from({length:40},(_,i)=>`<i style="--x:${Math.random()*100}%;--d:${(Math.random()*1.2).toFixed(2)}s;--r:${Math.round(Math.random()*360)}deg;--c:${['#d4af37','#e9cd6b','#eef2ea','#4caf78'][i%4]}"></i>`).join('')}</div>` : '';
    box.innerHTML = `${conf}<div class="ann-card"><div class="ann-ic">${icon(o.icon||'sparkles')}</div>
      ${o.kicker?`<small class="ann-k">${esc(o.kicker)}</small>`:''}<b class="ann-t">${esc(o.title)}</b>${o.sub?`<p class="ann-s">${o.sub}</p>`:''}
      <span class="ann-tap">Toque para continuar</span></div>`;
    $('#app').appendChild(box);
    let done = false;
    const close = ()=>{ if(done) return; done = true; box.classList.add('out'); setTimeout(()=>{ box.remove(); res(); }, 260); };
    box.onclick = close; setTimeout(close, o.ms || 3200);
  });
}
/* re-renderiza a tela atual sem animação, mantendo a rolagem */
/* o título encolhe até caber na barra (nunca corta) */
function fitTitle(){
  const t = $('#title'); if(!t) return; t.style.fontSize = '';
  let fs = parseFloat(getComputedStyle(t).fontSize) || 36;
  while(t.scrollWidth > t.clientWidth + 1 && fs > 20){ fs -= 1.5; t.style.fontSize = fs + 'px'; }
}
addEventListener('resize', ()=>fitTitle());
function refresh(){
  const el = $('#screen'), top = el.scrollTop; dir='none';
  render(); el.className = el.className.replace('anim-in','').replace('anim-back',''); el.scrollTop = top;
}
