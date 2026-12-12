/* =========================================================
   Paletas de cores e campo da partida (Visual)
   A paleta recolore o próprio style.css: verdes escuros do fundo e dourados
   ganham o tom da paleta; campos de jogo, cores de times e de campeonatos ficam iguais.
   ========================================================= */
const PALETTES = [
  {id:'gramado', n:'Gramado e Ouro', d:'O visual atual: verde escuro com dourado.'},
  {id:'noite',   n:'Noite Azul',     d:'Azul-marinho com laranja, cara de jogo noturno.', bg:[218, 1.05, 1.08], ac:[27, 1.12]},
  {id:'vinho',   n:'Vinho e Ouro',   d:'Bordô de clube tradicional com dourado.',         bg:[345, .95, 1.05], ac:[44, 1]},
  {id:'grafite', n:'Grafite e Lima', d:'Cinza escuro neutro com verde-limão.',            bg:[215, .2, 1.12],  ac:[78, 1.05]},
  {id:'oceano',  n:'Petróleo e Coral', d:'Azul-petróleo com coral.',                       bg:[190, 1, 1.05],   ac:[9, 1.08]},
  {id:'roxo',    n:'Roxo e Ouro',    d:'Roxo real com dourado, cara de final.',             bg:[272, .9, 1.1],   ac:[44, 1]},
  {id:'prata',   n:'Carbono e Prata', d:'Preto fosco com prata, bem sóbrio.',               bg:[220, .08, 1.15], ac:[220, .06, 1.12]},
  {id:'celeste', n:'Celeste e Amarelo', d:'Azul celeste escuro com amarelo-canário.',      bg:[203, .95, 1.15], ac:[52, 1.15, 1.05]},
  {id:'rubro',   n:'Rubro-Negro',    d:'Preto com vermelho vivo.',                         bg:[0, .25, .95],    ac:[356, 1.15, .95]},
  {id:'cafe',    n:'Café e Creme',   d:'Marrom café com creme, estilo retrô.',             bg:[26, .55, 1.12],  ac:[38, .55, 1.12]},
  {id:'menta',   n:'Menta e Rosa',   d:'Verde-água escuro com rosa choque.',                bg:[170, .85, 1.05], ac:[330, 1.05, 1.05]},
  {id:'tricolor',n:'Grená e Verde',  d:'Grená com verde-folha, clássico tricolor.',         bg:[350, .7, 1.05],  ac:[140, .9, .95]},
  {id:'safira',  n:'Safira e Gelo',  d:'Azul safira com branco gelo.',                     bg:[226, 1, 1.1],    ac:[200, .35, 1.25]},
];
function rgb2hsl(r,g,b){ r/=255; g/=255; b/=255; const mx = Math.max(r,g,b), mn = Math.min(r,g,b), l = (mx+mn)/2; if(mx===mn) return [0,0,l];
  const d = mx-mn, s = l>.5 ? d/(2-mx-mn) : d/(mx+mn); let h = mx===r ? (g-b)/d + (g<b?6:0) : mx===g ? (b-r)/d + 2 : (r-g)/d + 4; return [h*60, s, l]; }
function hsl2rgb(h,s,l){ h = ((h%360)+360)%360/360; if(!s){ const v = Math.round(l*255); return [v,v,v]; }
  const q = l<.5 ? l*(1+s) : l+s-l*s, p = 2*l-q, f = t=>{ t<0&&(t+=1); t>1&&(t-=1); return t<1/6 ? p+(q-p)*6*t : t<1/2 ? q : t<2/3 ? p+(q-p)*(2/3-t)*6 : p; };
  return [f(h+1/3), f(h), f(h-1/3)].map(v=>Math.round(v*255)); }
const cl01 = v => Math.max(0, Math.min(1, v));
function palRGB(r,g,b,P){
  if(!P || !P.bg) return [r,g,b];
  const [h,s,l] = rgb2hsl(r,g,b);
  if(h>=95 && h<=178 && s>=.1 && l<=.36) return hsl2rgb(P.bg[0] + (h-145)*.4, cl01(s*P.bg[1]), cl01(l*P.bg[2]));       // fundos e placas
  if(h>=95 && h<=178 && s<.36 && l>.36) return hsl2rgb(P.bg[0] + (h-145)*.4, cl01(s*Math.min(1,P.bg[1]+.1)), l);        // textos apagados esverdeados
  if(h>=28 && h<=62 && s>=.28) return hsl2rgb(P.ac[0] + (h-45)*.5, cl01(s*P.ac[1]), l < .3 ? l : cl01(l*(P.ac[2]||1)));       // dourados
  return [r,g,b];
}
const hx2 = v => v.toString(16).padStart(2,'0');
function palHex(hex, P = curPal()){
  let h = hex.replace('#',''); if(h.length===3) h = h.split('').map(c=>c+c).join('');
  const [r,g,b] = palRGB(parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16), P);
  return '#'+hx2(r)+hx2(g)+hx2(b);
}
function palCss(text, P){
  return text.replace(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g, m=>palHex(m, P))
    .replace(/rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)\s*(?:[,/]\s*([\d.]+%?))?\s*\)/g, (m,r,g,b,a)=>{ const [R,G,B] = palRGB(+r,+g,+b,P); return a!=null ? `rgba(${R}, ${G}, ${B}, ${a})` : `rgb(${R}, ${G}, ${B})`; });
}
const PAL_SKIP = /ficha|fi-|pitch|mhl|var|tl-|telao|dw-|m2d|pl-line|pl-box|pl-circle|htheat|--c-liga|\.c-liga|\.c-copa|\.ovr|crest/;
function ruleCss(r, P){
  if(r.cssRules && r.media) return `@media ${r.media.mediaText}{${[...r.cssRules].map(x=>ruleCss(x,P)).join('\n')}}`;
  if(r.cssRules && r.conditionText) return `@supports ${r.conditionText}{${[...r.cssRules].map(x=>ruleCss(x,P)).join('\n')}}`;
  const t = r.cssText; if(r.selectorText && PAL_SKIP.test(r.selectorText)) return t;
  return palCss(t, P);
}
const curPal = () => { let id = 'gramado'; try { id = localStorage.getItem('fc_pal') || 'gramado'; } catch(e){} return PALETTES.find(p=>p.id===id) || PALETTES[0]; };
function applyPalette(){
  const P = curPal(), link = [...document.querySelectorAll('link[rel="stylesheet"]')].find(l=>/style\.css/.test(l.href));
  let st = document.getElementById('palcss');
  document.body.dataset.pal = P.id;
  if(!P.bg){ if(st) st.remove(); if(link) link.disabled = false; return; }
  if(!link) return;
  let rules; try { link.disabled = false; rules = [...link.sheet.cssRules]; } catch(e){ return; }
  const css = rules.map(r=>ruleCss(r, P)).join('\n');
  if(!st){ st = document.createElement('style'); st.id = 'palcss'; document.head.appendChild(st); }
  st.textContent = css; link.disabled = true;
  const mt = document.querySelector('meta[name="theme-color"]'); if(mt) mt.content = palHex('#0a1d13', P);
}
function visualSheet(){
  const sw = P => ['#05110a','#1d4a2f','#2f5a42','#d4af37','#e6c55a'].map(c=>`<i style="background:${palHex(c,P)}"></i>`).join('');
  const cur = curPal().id, v = fieldVert();
  sheet(`<h3>${icon('sparkles')} VISUAL</h3>
    <div class="sec-title" style="margin-top:4px">CAMPO DA PARTIDA</div>
    <div class="fldg"><button class="palb ${v?'sel':''}" data-f="v">${icon('smartphone')}<span><b>Em pé</b><small>Jogo de baixo para cima</small></span></button>
      <button class="palb ${!v?'sel':''}" data-f="h">${icon('rotate-ccw')}<span><b>Deitado</b><small>Tela gira na partida</small></span></button></div>
    <div class="sec-title">PALETA DE CORES</div>
    <div class="palg">${PALETTES.map(P=>`<button class="palb pc ${cur===P.id?'sel':''}" data-p="${P.id}"><span class="sw">${sw(P)}</span><span><b>${P.n}</b><small>${P.d}</small></span></button>`).join('')}</div>
    <button class="btn-ghost" style="width:100%;margin-top:14px" data-close>Fechar</button>`,
  (bg, close)=>{
    bg.querySelector('[data-close]').onclick = close;
    bg.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{ try { localStorage.setItem('fc_pal', b.dataset.p); } catch(e){}
      applyPalette(); bg.querySelectorAll('[data-p]').forEach(x=>x.classList.toggle('sel', x===b)); toast(`Paleta: ${PALETTES.find(p=>p.id===b.dataset.p).n}`); });
    bg.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{ try { localStorage.setItem('fc_field', b.dataset.f); } catch(e){}
      bg.querySelectorAll('[data-f]').forEach(x=>x.classList.toggle('sel', x===b)); toast(b.dataset.f==='v' ? 'Partida com o campo em pé' : 'Partida com o campo deitado'); });
  });
}
