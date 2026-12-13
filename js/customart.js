/* =========================================================
   Imagens escolhidas pelo usuário: escudo de qualquer clube,
   logo e taça de qualquer competição (ficam salvas no aparelho)
   ========================================================= */
const ART_KEY = 'fc_art';
function artDB(){ try { const a = JSON.parse(localStorage.getItem(ART_KEY) || '{}'); a.crest = a.crest || {}; a.comp = a.comp || {}; a.tro = a.tro || {}; return a; } catch(e){ return {crest:{}, comp:{}, tro:{}}; } }
let ART = artDB();
function artSave(){ try { localStorage.setItem(ART_KEY, JSON.stringify(ART)); } catch(e){ toast('Sem espaço para salvar a imagem'); } }
const artImg = (url, w, h, cls) => `<img class="artimg ${cls||''}" src="${url}" width="${w}" height="${h}" alt="" style="width:${w}px;height:${h}px;object-fit:contain">`;
{ const _cr = crest; crest = function(c, size=64){ const u = c && ART.crest[c.id]; return u ? artImg(u, size, Math.round(size*1.15), 'acrest') : _cr(c, size); }; }
{ const _ts = trophySVG; trophySVG = function(comp, size=54, name){ const u = name && ART.tro[name]; return u ? artImg(u, Math.round(size*1.1), Math.round(size*1.4), 'atro') : _ts(comp, size, name); }; }
const compLogo = (name, size=40) => ART.comp[name] ? artImg(ART.comp[name], size, size, 'alogo') : '';
/* escolhe uma imagem do aparelho, reduz e guarda */
function pickArt(kind, key, done){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = ()=>{ const f = inp.files && inp.files[0]; if(!f) return;
    const rd = new FileReader(); rd.onload = ()=>{ const im = new Image(); im.onload = ()=>{
        const M = kind==='tro' ? 220 : 160, k = Math.min(1, M/Math.max(im.width, im.height)), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(im.width*k)); cv.height = Math.max(1, Math.round(im.height*k)); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        ART[kind][key] = cv.toDataURL('image/png'); artSave(); done && done(); toast('Imagem salva'); };
      im.src = rd.result; }; rd.readAsDataURL(f); };
  inp.click();
}
function artReset(kind, key, done){ delete ART[kind][key]; artSave(); done && done(); toast('Imagem original restaurada'); }
document.addEventListener('click', e=>{
  const b = e.target.closest('[data-art]'); if(!b) return;
  e.preventDefault(); e.stopPropagation();
  const [act, kind, ...rest] = b.dataset.art.split('|'), key = rest.join('|'), after = ()=>{ try { refresh(); } catch(x){} };
  if(act==='set') pickArt(kind, key, after); else artReset(kind, key, after);
}, true);
const artBtns = (kind, key, label) => `<div class="artbtns"><button class="mini" data-art="set|${kind}|${esc(key)}">${icon('pen-line')} ${label}</button>${ART[kind][key] ? `<button class="mini ghost" data-art="reset|${kind}|${esc(key)}">Restaurar</button>` : ''}</div>`;
/* sala do clube: trocar o escudo */
{ const _cr = clubRoomHTML; clubRoomHTML = function(d, id){ return _cr(d, id).replace('<div class="sec-title">SALA DE TROFÉUS DO CLUBE</div>', artBtns('crest', id, 'Trocar escudo') + '<div class="sec-title">SALA DE TROFÉUS DO CLUBE</div>'); }; }
/* competições: trocar logo e taça da competição aberta */
{ const _sc = SCREENS.comps; SCREENS.comps = () => { const r = _sc(), d = draft, w = d.w;
    const nm = d._cp==='liga' ? w.league.name : d._cp==='est' ? (w.est && w.est.name) : d._cp==='mundo' ? null : ((cupOf(d, d._cp)||{}).name);
    if(nm){ r.html = r.html.replace(/(<div class="seg scroll" id="cp">[\s\S]*?<\/div>)/, `$1<div class="card artcomp">${compLogo(nm, 44) || `<span class="artph">${icon('trophy')}</span>`}<div><b>${esc(nm)}</b><small>Logo e taça podem ser imagens suas</small></div></div>${artBtns('comp', nm, 'Trocar logo')}${artBtns('tro', nm, 'Trocar taça')}`); }
    return r; }; }
