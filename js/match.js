/* =========================================================
   PARTIDAS (treinador e jogador) + FIM DE TEMPORADA
   ========================================================= */
let MATCH = null;

const SCORER_W = {ATA:6,SA:5,PD:4,PE:4,MEI:3.5,MD:2.5,ME:2.5,MC:2,VOL:1.2,LD:.8,LE:.8,ZAG:.7,GOL:0};
/* quem finaliza: a posição pesa, e quem finaliza melhor aparece mais */
function scorerPick(d, ids){
  const ps = ids.map(id=>pById(d,id)).filter(Boolean).map(p=>ensureAttrs(p));
  const w = p => (instrFx(d, p.id).sc||1) * SCORER_W[p.pos] * Math.pow(Math.max(20, Math.max(p.at.fin, p.at.chu*.9, p.at.cab*.85))/70, 1.5);
  const tot = ps.reduce((s,p)=>s+w(p),0); let r = Math.random()*tot;
  for(const p of ps){ r -= w(p); if(r<=0) return p; } return ps[0];
}
/* chance de o chute virar gol: finalização de quem chuta × goleiro adversário */
// relativo ao nível do time (a força do time já entra na chance; aqui pesa quem chuta e quem defende)
const finF = (at, lvl=70) => at ? clamp(Math.pow(Math.max(at.fin, at.chu*.92, at.cab*.88)/Math.max(40, lvl), 1.6), .55, 1.5) : 1;
const gkF = (at, lvl=70) => at ? clamp(1 - ((at.ref*.5 + at.ela*.25 + at.gpo*.25) - lvl)/90, .7, 1.3) : 1;
function oppStyleFor(min, oppGoals, myGoals){
  if(min>=70 && oppGoals<myGoals) return 'ofensivo';
  if(min>=75 && oppGoals>myGoals) return 'retranca';
  return null;
}

/* ---------------- TELA DA PARTIDA ---------------- */
SCREENS.match = () => {
  const d = draft, fx = curFixture(d), me = myTeam(d), isCoach = d.mode==='treinador';
  if(!MATCH || MATCH.evId!==d.w.ci || MATCH.season!==d.w.season) MATCH = newMatch(d);
  const M = MATCH;
  const H = fx.home ? me : fx.opp, A = fx.home ? fx.opp : me;
  const is2d = isCoach && M.started;
  if(is2d) return {
    title:'Ao vivo', noBack: !M.over, cls:'m3dscr', full:true, land: !fieldVert(),
    html:`<div class="m3d m2d ${fieldVert()?'vert':''}" id="m3d">
        <div class="hud"><div class="telao">
            <div class="tl-frame">
              <div class="tl-top">${esc(M.compName)} • ${esc(M.label)}${typeof weatherOf==='function' ? (o=>` • ${icon(o.ic)} ${o.temp}°`)(weatherOf(d, M)) : ''}</div>
              <div class="tl-t"><span class="tl-c">${crest(H, 26)}</span><b>${esc(H.short)}</b></div>
              <div class="tl-m"><div class="tl-sc" id="sc">${M.sc[0]} - ${M.sc[1]}</div><div class="tl-mn" id="mn">${minLabel(M)}'</div></div>
              <div class="tl-t"><span class="tl-c">${crest(A, 26)}</span><b>${esc(A.short)}</b></div>
              <div class="tl-alt" id="tlAlt"></div>
            </div>
          </div>
          </div>
        <div class="gban" id="gban"></div><div class="rpl" id="rpl">${icon('rotate-ccw')} REPLAY <small>toque para pular</small></div>
        <div class="ticker" id="feed"></div>
        <div id="tip" class="tipwrap"></div>
        <div class="oth" id="oth"></div>
      </div>`,
    footer:`<div class="mctl" id="mctl"></div>`,
    mount(){
      if(VIEW) VIEW.destroy();
      const me = myTeam(d), mySide = M.home?0:1;
      const myNames = M.slots.map(id=>{ const p=pById(d,id); return p?p.name:''; });
      const ost = teamStars(d, M.opp); let oi2 = 0;
      const oppNames = (d.level!=='base' && typeof realLineupNames==='function' && realLineupNames(M.opp.id, FORMATIONS[M.oppFormation].map(r=>r[0]))) || FORMATIONS[M.oppFormation].map(r=>['ATA','SA','PD','PE','MEI'].includes(r[0]) ? ost[oi2++ % 4] : genName(M.opp.cc||'br').name);
      M.oppNames = oppNames;
      const mine = {c1:me.c1, c2:me.c2, formation:M.formation, names:myNames, name:me.name, instr:M.slots.map((id,i)=>instrOf(d, id, FORMATIONS[M.formation][i][0])), attrs:M.slots.map(id=>{ const q = pById(d,id); return q ? ensureAttrs(q).at : null; }), forms:M.slots.map(id=>formOf(pById(d,id)))}, theirs = {c1:M.opp.c1, c2:M.opp.c2, formation:M.oppFormation, names:oppNames, name:M.opp.name, attrs:M.oppAt||[]};
      altTicker(M);
      try {
        VIEW = new View2D($('#m3d'), { mySide, styleOf: sd => (sd===mySide ? MATCH && MATCH.style : MATCH && MATCH.oppStyle) || 'posse', interact: isCoach && cfgOf(d).interact!==false, vert: fieldVert(), flip: M.resumed ? -1 : 1, home: M.home?mine:theirs, away: M.home?theirs:mine, heat:M.heat, weather: typeof weatherOf==='function' ? weatherOf(d, M) : null, title:`${M.compName} • ${M.label}`, crowd: crowdOf(d, M),
          idOf: p => p.side===mySide ? M.slots[p.idx] : null,
          onCarrier: p => {},
          onGoal: (side, name) => { const el=$('#gban'); if(!el) return; const mine = side===mySide;
            el.className = 'gban show '+(mine?'mine':'opp'); el.innerHTML = `<b>GOOOL!</b><span>${esc(name)} • ${esc(mine?me.name:M.opp.name)}</span>`;
            clearTimeout(el._t); el._t = setTimeout(()=>el.className='gban', 2600); },
          onReplay: on => { const el=$('#rpl'); if(el) el.classList.toggle('show', on); },
          onCorner: side => cornerFor(d, M, side===mySide ? 0 : 1),
          onHighlight: (kind, o) => showHighlight(d, M, kind, o, mySide),
          onVar: (stage, o) => showVar(d, M, stage, o, mySide) });
      } catch(e){ console.error(e); M.noGL = true; return; }
      M.view = VIEW; VIEW.timeScale = SPEEDS[M.speed].ts; VIEW.paused = M.paused;
      if(M.min===0 && !M.introDone){ M.introDone = true; VIEW.startIntro(); }
      drawFeed(); drawControls();
      if(M.over) return;
      if(M.paused && M.half && !M.resumed){ managePanel('Intervalo'); return; }
      if(M.paused && M.cmd){ managePanel(); return; }
      loop();
    }
  };
  return {
    title: M.started ? (M.over ? 'Fim de jogo' : 'Ao vivo') : 'Pré-jogo', noBack: M.started && !M.over, cls:'matchscr',
    html:`
      <div class="board">
        <div class="bt">${crest(H,46)}<b>${esc(H.short)}</b></div>
        <div class="bs"><div class="sc" id="sc">${M.sc[0]} - ${M.sc[1]}</div><div class="mn" id="mn">${M.started?minLabel(M)+"'":'00\''}</div></div>
        <div class="bt">${crest(A,46)}<b>${esc(A.short)}</b></div>
      </div>
      <div class="mstats" id="mst"></div>
      <div class="mcomp2">${icon(COMP_ICON[M.comp]||'shield')} ${esc(M.compName)} • ${esc(M.label)}</div>
      ${!M.started ? preMatchHTML(d, fx) : ''}
      <div id="tip"></div>
      <div class="feed" id="feed"></div>
      <div class="oth fixed" id="oth"></div>`,
    footer: !M.started ? `<button class="btn-next" id="kick" style="width:100%">${isCoach?'Apito inicial':'Entrar em campo'} ${icon('ball')}</button>`
                       : `<div class="mctl" id="mctl"></div>`,
    mount(){
      drawFeed(); drawStats();
      if(!M.started){
        // "Simular partida": vai direto ao resultado
        if(d._autoSim){ d._autoSim = false; M.started = true; M.skip = true; loop(); return; }
        $('#kick').onclick=()=>{
          // vale a escalação que está selecionada agora (inclusive a salva escolhida no pré-jogo, mesmo sem apertar em salvar)
          if(d.mode==='treinador' && !M.started && !M.view){ fixLineup(d); const L = d.w.lineup;
            M.style = L.style; M.slots = L.slots.slice(); M.formation = L.formation; M.played = new Set(M.slots); M.bench = (L.bench||[]).filter(Boolean);
            const ids = M.slots.filter(Boolean); M.myLvl = ids.length ? ids.reduce((t,id)=>t+(pById(d,id)||{ovr:60}).ovr,0)/ids.length : myTeam(d).str; }
          M.started=true; go('match',true); };
        const ti = $('#tgInt'); if(ti) ti.onclick = ()=>{ d.cfg = d.cfg || {}; d.cfg.interact = d.cfg.interact===false; save(); ti.classList.toggle('sel', d.cfg.interact); ti.innerHTML = `${icon('hand')} Pênaltis com você: ${d.cfg.interact ? 'ligado' : 'desligado'}`; };
        const adj = $('#adj'); if(adj) adj.onclick=()=>go('lineup');
        return;
      }
      drawControls();
      if(!M.over) loop();
    }
  };
};
function preMatchHTML(d, fx){
  if(d.mode==='treinador'){
    fixLineup(d);
    const r = Math.round(coachRating(d)), o = fx.opp.str;
    const aux = d.w.staff.aux;
    return `<div class="card pre">
      <div class="kpis"><div><small>Seu time</small><b>${r}</b></div><div><small>Adversário</small><b>${o}</b></div><div><small>Mando</small><b>${fx.home?'Casa':'Fora'}</b></div></div>
      ${(H=>H && H.stadium ? `<p class="pre-stad">${icon('map-pin')} ${esc(H.stadium)}${typeof weatherOf==='function' ? ' ' + wxChip(weatherOf(d, MATCH)) : ''}</p>` : '')(fx.home ? myTeam(d) : fx.opp)}
      ${d.mode==='treinador' ? `<button class="chip ${cfgOf(d).interact!==false ? 'sel' : ''}" id="tgInt">${icon('hand')} Pênaltis com você: ${cfgOf(d).interact!==false ? 'ligado' : 'desligado'}</button>` : ''}
      <p class="muted" style="margin:10px 0">${d.w.lineup.formation} • ${(COACH_STYLES.find(s=>s.id===d.w.lineup.style)||COACH_STYLES[0]).name}${aux?` • ${icon('brain')} ${esc(aux.name)} vai ler o jogo`:' • Sem auxiliar técnico (sem dicas)'}</p>
      <button class="mini" id="adj">${icon('layout-grid')} Ajustar escalação</button></div>`;
  }
  const st = meStatus(d);
  return `<div class="card pre"><div class="kpis"><div><small>Você</small><b>${meOvr(d)}</b></div><div><small>Situação</small><b>${st}</b></div><div><small>Mando</small><b>${fx.home?'Casa':'Fora'}</b></div></div>
    <p class="muted" style="margin-top:10px">${st==='Titular'?'Você começa jogando. Fique atento aos lances decisivos!':'Você começa no banco e deve entrar no 2º tempo.'}</p>
    <div class="legend"><span>${icon('pointer')} Toque no companheiro: passe rasteiro</span><span>${icon('mouse-pointer-click')} Dois toques: passe por cima</span><span>${icon('move-up-right')} Arraste no espaço vazio: enfiada</span><span>${icon('rainbow')} Desenhe um arco: lançamento</span><span>${icon('goal')} Arraste até o gol: chute</span></div></div>`;
}

function newMatch(d){
  const fx = curFixture(d), isCoach = d.mode==='treinador';
  const M = {goalLog:[], evId:d.w.ci, comp:fx.comp, compName:fx.compName, label:fx.label, cup:!!fx.cup, k:fx.k, i:fx.i, stI:fx.st, md:fx.md, gk:fx.gk, gi:fx.gi, penRule:fx.penRule, round:d.w.round, season:d.w.season, home:fx.home, opp:fx.opp, min:0, sc:[0,0], shots:[0,0], events:[], started:false, over:false,
    speed: SPEEDS[d.speed] ? d.speed : 1, oppE: randi(78,100), oppAt:null, paused:false, extra:randi(2,6), extra1:randi(1,3), ht1:0, oppFormation:pick(['4-4-2','4-3-3','4-2-3-1','4-5-1','4-1-4-1','4-4-1-1','4-3-1-2','3-5-2','3-4-3','5-3-2','4-2-2-2']), oppStyle:pick(COACH_STYLES).id, possSum:0, possN:0, tipBonus:0, ratings:{}, decisions:[], half:false};
  if(isCoach){
    fixLineup(d);
    M.oppAt = oppAttrs(fx.opp.str, M.oppFormation);   // atributos dos 11 adversários
    { const ids = d.w.lineup.slots.filter(Boolean); M.myLvl = ids.length ? ids.reduce((t,id)=>t+(pById(d,id)||{ovr:60}).ovr,0)/ids.length : myTeam(d).str; }
    M.style = d.w.lineup.style; M.slots = d.w.lineup.slots.slice(); M.formation = d.w.lineup.formation;
    M.E = {}; d.w.squad.forEach(p=>M.E[p.id]=p.energy);
    M.played = new Set(M.slots); M.subs = 0; M.goalsBy = {}; M.bench = (d.w.lineup.bench||[]).filter(Boolean);
    M.tips = [];   // dicas do auxiliar só no intervalo (painel do intervalo)
    M.pst = {}; M.heat = {};
  } else {
    M.style = 'posse'; M.status = meStatus(d);
    M.enter = M.status==='Titular' ? 0 : randi(56,68);
    const n = M.status==='Titular' ? randi(5,7) : randi(2,3);
    const from = Math.max(4, M.enter+2), set = new Set();
    while(set.size<n) set.add(randi(from, 88));
    M.moments = [...set].sort((a,b)=>a-b);
    M.delta = 0; M.goals = 0; M.assists = 0;
    M.mateFull = teamStars(d, myTeam(d)); M.mates = M.mateFull.map(n=>n.split(' ').slice(-1)[0]);
  }
  M.others = otherGames(d, fx);
  return M;
}
/* pênaltis: jogo único empatado ou volta com agregado igual (sem gol fora) */
function needPen(M, myG, opG){
  if(!M.cup || !M.penRule) return false;
  return myG + M.penRule.my === opG + M.penRule.opp;
}
/* fase do jogador: média das últimas notas (-1 = má fase, +1 = grande fase) */
const gaussR = () => { let u = 0, v = 0; while(!u) u = Math.random(); while(!v) v = Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
function formOf(p){ const h = p && p.fh; if(!h || !h.length) return 0; const m = h.reduce((a,b)=>a+b,0)/h.length; return clamp((m - 6.6)/1.1, -1, 1); }
/* o estilo combina com o elenco? posse pede passe, contra-ataque pede velocidade, ofensivo pede fôlego e finalização, retranca pede marcação */
function tacticFit(d, M){
  const ps = M.slots.map(id=>pById(d,id)).filter(p=>p && p.pos!=='GOL').map(p=>ensureAttrs(p)), avg = k => ps.reduce((s,p)=>s+(p.at[k]||60),0)/Math.max(1,ps.length);
  const all = (avg('pas') + avg('vel') + avg('des') + avg('fin'))/4, E = ps.reduce((s,p)=>s+(M.E[p.id]??100),0)/Math.max(1,ps.length);
  const k = {posse: avg('pas') - all, contra: avg('vel') - all, ofensivo: (avg('fin') - all)*.6 + (E - 85)*.15, retranca: avg('des') - all}[M.style] || 0;
  return clamp(k/3, -3, 3);
}
function myRatingNow(d, M){
  if(d.mode!=='treinador') return myTeam(d).str + (meOvr(d) - myTeam(d).str)*0.15;
  const f = FORMATIONS[M.formation]; const prep = staffLvl(d,'prep');
  let r = f.reduce((s,sl,i)=>{ const p = pById(d,M.slots[i]); if(!p) return s+30;
    const pen = p.pos===sl[0]?0:(sl[0]==='GOL'||p.pos==='GOL')?35:POS_RELATED[sl[0]].includes(p.pos)?4:12;
    const base = (typeof roleOvr==='function' ? roleOvr(p, sl[0]) : p.ovr) - (p.pos===sl[0] ? 0 : pen*.5);
    return s + base*energyFactor(M.E[p.id]) + formOf(p)*1.6 + ((p.mor ?? 70) - 70)/14; },0)/f.length;
  r += (d.w.meters.elenco-50)/12 + M.tipBonus + (M.day ? M.day[0] : 0) + (M.fit || 0);
  return r;
}
/* torcida: em casa, lota quando o técnico está bem com a torcida (e o clube é grande); fora, depende do adversário.
   Final, mata-mata e jogo grande de pontos corridos: casa cheia, bandeirão e sinalizadores. */
function crowdOf(d, M){
  const me = myTeam(d), H = M.home ? me : M.opp, A = M.home ? M.opp : me, mood = (d.w.meters && d.w.meters.torcida) ?? 55;
  let fill = M.home ? .18 + mood/100*.62 + (me.rep||3)*.04 : .42 + (M.opp.rep||3)*.08;
  const lab = String(M.label||''), final = /final/i.test(lab) && !/semi|oitavas|quartas|pré/i.test(lab);
  let ko = false; try { const c = M.cup && cupOf(d, M.comp); ko = !!(c && c.stages[M.stI] && c.stages[M.stI].type==='ko'); } catch(e){}
  let bigLeague = false;
  if(!M.cup && M.comp==='liga'){ try { const T = standings(d), pos = id => T.findIndex(r=>r.t.id===id) + 1; bigLeague = (pos(me.id) <= 4 && pos(M.opp.id) <= 6) || (d.w.round||0) >= (d.w.league.teams.length-1)*2 - 4; } catch(e){} }
  const big = final || ko || bigLeague || ((me.rep||0) >= 4 && (M.opp.rep||0) >= 4);
  if(big) fill += .28;
  if(d.level==='base') fill *= .35;
  const st = stadiumOf(H);
  return {fill: clamp(fill + rnd(-.05,.05), .1, 1), big, final, home:{c1:H.c1, c2:H.c2}, away:{c1:A.c1, c2:A.c2}, homeSide: 0,
    awayShare: final ? .4 : M.home ? .1 : .14, banner: big ? 'VAMOS ' + H.short : '', seed: (H.id||'').length*31 + (A.id||'').length,
    stadium: st, tifos: tifosOf(d, H, big, final), id: H.id, stadiumName: H.stadium || '', mosaic: big && (final || hashId(String(H.id)+d.w.season) % 3 === 0), short: H.short, name: H.name};
}
/* cada clube tem o seu estádio: arena moderna, estádio clássico de concreto, caldeirão ou campo pequeno */
function stadiumOf(T){
  const h = hashId('est|' + (T.id||T.name||'')), rep = T.rep || 3;
  const type = rep >= 4 ? ['arena','arena','caldeirao','classic'][h % 4] : rep === 3 ? ['classic','arena','caldeirao','classic'][h % 4] : ['small','small','classic'][h % 3];
  return {type, track: type==='classic' && (h>>>4) % 3 === 0, roof: type==='arena' || (type==='caldeirao' && (h>>>6) % 2 === 0), seed: h};
}
const TIFO_PHRASES = {
  br:['AQUI É {S}','EU ACREDITO','ATÉ O FIM','RAÇA, AMOR E PAIXÃO','NUNCA VOU TE ABANDONAR','O MAIOR É {S}','JUNTOS SOMOS MAIS FORTES','ESSA CAMISA É SAGRADA'],
  es:['VAMOS {S}','HASTA LA MUERTE','SIEMPRE CONTIGO','ESTA ES TU HINCHADA','EL ORGULLO DE LA CIUDAD'],
  it:['FORZA {S}','SEMPRE CON TE','FINO ALLA FINE','LA CURVA NON MOLLA'],
  en:['COME ON {S}','NEVER GIVE UP','WE ARE {S}','ONE CLUB, ONE CITY'],
  de:['AUF GEHT\'S {S}','IMMER WEITER','WIR SIND {S}'],
  fr:['ALLEZ {S}','ENSEMBLE','FIERS D\'ÊTRE {S}'],
  pt:['FORÇA {S}','ATÉ AO FIM','SEMPRE CONTIGO']
};
/* nome do clube no pano: inteiro, ou só a primeira palavra (nunca a sigla) */
function tifoName(T, h){
  const full = String(T.name || T.short || '').toUpperCase().trim();
  const words = full.split(/\s+/).filter(Boolean), skip = ['FC','CF','AC','SC','EC','CA','CR','SE','AFC','CD','SD','SL','SV','VFB','VFL','RC','US','AS','SS','CLUB','CLUBE','SPORT','ESPORTE','REAL','1.','FK','BSC','TSG','RB','OGC','CSD','CSYD'];
  const first = words.find(w=>!skip.includes(w.replace(/\./g,'') ) && w.length > 2) || words[0] || full;
  return full.length <= 16 && (h % 2 === 0) ? full : first;
}
function tifosOf(d, T, big, final){
  const cc = String(T.cc || T.nat || 'br').toLowerCase(), lang = ['ar','uy','es','co','cl','mx','py','pe','ec','bo','ve'].includes(cc) ? 'es' : cc==='it' ? 'it' : ['gb','us','en','sc'].includes(cc) ? 'en' : cc==='de' ? 'de' : cc==='fr' ? 'fr' : cc==='pt' ? 'pt' : 'br';
  const P = TIFO_PHRASES[lang], h = hashId('tifo|' + (T.id||T.name) + d.w.season), N = tifoName(T, h), NF = String(T.name||N).toUpperCase();
  const ph = k => P[(h + k*7) % P.length].replace('{S}', N);
  // ídolo: o artilheiro/craque do clube (seu elenco quando o mandante é você)
  let idol = '';
  if(T.id===d.clubId){ const q = (d.w.squad||[]).slice().sort((a,b)=>(b.goals||0)*3 + b.ovr - ((a.goals||0)*3 + a.ovr))[0]; if(q) idol = q.name; }
  else { try { const R = rosterOf(d, T) || []; const q = R.find(p=>p.pos==='ATA') || R[0]; if(q) idol = q.n || q.name || ''; } catch(e){} }
  const tit = T.id===d.clubId ? (d.w.trophies||[]).length : (h >>> 5) % 6;
  const go = lang==='br' ? 'VAMOS' : lang==='es' ? 'VAMOS' : lang==='it' ? 'FORZA' : lang==='en' ? 'COME ON' : lang==='de' ? 'AUF GEHT\'S' : lang==='fr' ? 'ALLEZ' : 'FORÇA';
  const champ = lang==='br' || lang==='pt' ? 'CAMPEÃO' : lang==='es' ? 'CAMPEÓN' : lang==='it' ? 'CAMPIONI' : lang==='de' ? 'MEISTER' : lang==='fr' ? 'CHAMPIONS' : 'CHAMPIONS';
  const sz = k => [1, .8, .62, .9, .7][(h >>> k) % 5];
  // cada pano tem tipo, texto e tamanho próprios
  const pool = [
    {t:'stripes', text:`${go} ${N}`, sz:1},
    {t:'name', text: NF.length <= 22 ? NF : N, sz: sz(3)},
    {t:'crest', text: N, sz: sz(5)},
    {t:'phrase', text: ph(1), sz: sz(7)},
    {t:'mascot', k: (h >>> 9) % 3, text: N, sz: sz(9)},
    {t:'trophy', n: tit, text: tit ? `${tit}× ${champ}` : champ, sz: sz(11)},
    {t:'stars', n: Math.max(1, Math.min(5, tit || 1 + (h>>>13)%4)), text: N, sz: sz(13)},
    {t:'phrase', text: ph(2), sz: sz(15)}
  ];
  if(idol) pool.push({t:'idol', text: idol.toUpperCase(), sz: sz(17)});
  if(final) pool.push({t:'trophy', n: tit, text: lang==='br' ? 'RUMO AO TÍTULO' : lang==='es' ? 'VAMOS POR LA COPA' : 'FINAL', sz:1});
  // jogo comum: 2 a 4 panos; jogo grande: todos, se revezando
  const L = [pool[h % 2 ? 0 : 3]];
  const rest = pool.filter(x=>x!==L[0]).sort((a,b)=>hashId(a.t+(a.text||'')+h) - hashId(b.t+(b.text||'')+h));
  return L.concat(rest.slice(0, big ? rest.length : 1 + h % 3));
}
function _unusedCrowd(){
  return 0;
}
/* lances da partida. Com o campo 2D na tela, o aviso do canto só aparece quando o lance acontece no campo;
   o que a simulação conta sem mostrar (QUIET_EV) vai só para a lista de lances. */
let QUIET_EV = false;
function addEv(M, icon, text, cls=''){ const e = {min:minLabel(M), icon, text, cls}; M.events.unshift(e); if(QUIET_EV){ e.quiet = true; return; } drawFeed(); }
const shortNm = n => { const p = String(n||'').split(' '); return p.length > 1 ? `${p[0][0]}. ${p[p.length-1]}` : n; };
/* destaque no meio do campo: cartão ou substituição (o jogo para ~2 s para dar tempo de ver) */
function showHighlight(d, M, kind, o, mySide){
  const host = $('#m3d'); if(!host) return;
  let el = $('#mhl'); if(!el){ el = document.createElement('div'); el.id = 'mhl'; host.appendChild(el); }
  let html = '', tone = '';
  if(kind==='card'){
    const p = o.p, mine = p.side===mySide, team = mine ? myTeam(d) : M.opp, red = o.card==='r' || o.card==='2y';
    tone = red ? ' red' : ' yel';
    html = `<div class="mhl-card ${red?'r':'y'}"><i></i>${o.card==='2y'?'<i class="y2"></i>':''}</div><div class="mhl-t"><small>${o.card==='2y'?'Segundo amarelo':red?'Cartão vermelho':'Cartão amarelo'}</small><b>${esc(p.name)}</b><span>${crest(team,18)} ${esc(team.short)}${red?' • expulso':''}</span></div>`;
  } else if(kind==='inj' || kind==='injok' || kind==='injout'){
    const p = o.p, team = p.side===mySide ? myTeam(d) : M.opp;
    const T = {inj:['Lesão • atendimento', 'bandage', 'Sente a pancada e sai para ser atendido'], injok:['Liberado pelo médico', 'user-check', 'Volta ao jogo'], injout:['Sem condições de jogo', 'user-x', o.sub ? 'Precisa ser substituído' : 'Sem substituições: o time fica com um a menos']}[kind];
    html = `<div class="mhl-sub ${kind}">${icon(T[1])}</div><div class="mhl-t"><small>${T[0]}</small><b>${esc(p.name)}</b><span>${crest(team,18)} ${esc(T[2])}</span></div>`;
  } else if(kind==='subs'){
    // trocas dos dois times no mesmo momento: um só destaque com os dois blocos
    const now = Date.now(), G = (el._subsUntil > now && el._subs) ? el._subs.filter(g=>g.team!==o.team) : [];
    G.push({team:o.team, list:o.list}); el._subs = G; el._subsUntil = now + (o.ms||2600);
    const n = G.reduce((a,g)=>a+g.list.length,0);
    if(G.every(g=>g.list.every(x=>!x.out))) tone = ' hi';   // volta do intervalo: o aviso sobe para não cobrir quem entra
    html = `<div class="mhl-sub">${icon('arrow-left-right')}</div><div class="mhl-t"><small>${G.every(g=>g.list.every(x=>!x.out)) ? (n>1 ? `Entram ${n} jogadores` : 'Entra em campo') : n>1 ? `${n} substituições` : 'Substituição'}${G.length===1 ? ' • '+esc(o.team) : ''}</small>
      ${G.map(g=>`${G.length>1 ? `<em class="mhl-team">${esc(g.team)}</em>` : ''}<div class="mhl-subs">${g.list.map(x=>`<div>${x.out ? `<b class="out">${icon('arrow-down')} ${esc(shortNm(x.out))}</b>` : ''}<b class="in">${icon('arrow-up')} ${esc(shortNm(x.inn))}</b></div>`).join('')}</div>`).join('')}</div>`;
  } else if(kind==='sub'){
    html = `<div class="mhl-sub">${icon('arrow-left-right')}</div><div class="mhl-t"><small>Substituição • ${esc(o.team)}</small><b class="in">${icon('arrow-up')} ${esc(o.inn)}</b><b class="out">${icon('arrow-down')} ${esc(o.out)}</b></div>`;
  }
  el.className = 'mhl'; el.innerHTML = html; void el.offsetWidth; el.style.animationDuration = o.ms ? (o.ms/1000)+'s' : ''; el.className = 'mhl show k-'+kind+tone;
  clearTimeout(el._t); el._t = setTimeout(()=>{ el.className = 'mhl'; }, o.ms || (kind==='card' ? 2000 : 1350));
}
/* o adversário também mexe no time: 3 a 5 trocas, a maioria entre 55' e 85' (às vezes já no intervalo).
   Perdendo, ele põe atacantes; ganhando, segura com defensores. Cada troca renova um pouco o fôlego deles. */
function planOppSubs(){
  const n = Math.random() < .55 ? 3 : Math.random() < .5 ? 4 : 5, mins = [];
  if(Math.random() < .3) mins.push(46);
  while(mins.length < n) mins.push(randi(55, 86));
  return mins.sort((a,b)=>a-b);
}
function oppSubMinute(d, M, ht){
  if(!M.oppNames || !M.oppFormation) return;
  M.oppSubPlan = M.oppSubPlan || planOppSubs(); M.oppSubs = M.oppSubs || 0; M.oppPlayed = M.oppPlayed || new Set();
  const due = M.oppSubPlan.filter(m=>m===(ht ? 46 : M.min)).length; if(ht) M.oppSubPlan = M.oppSubPlan.filter(m=>m!==46);
  if(!due || M.oppSubs >= 5) return;
  const f = FORMATIONS[M.oppFormation], my = M.home?M.sc[0]:M.sc[1], op = M.home?M.sc[1]:M.sc[0];
  const want = op < my ? ['ATA','SA','PD','PE','MEI'] : op > my && M.min > 70 ? ['ZAG','VOL','LD','LE','MC'] : null;
  const L = [];
  for(let k=0;k<due && M.oppSubs<5;k++){
    const cand = f.map((r,i)=>({i, r:r[0]})).filter(o=>o.r!=='GOL' && !(M.oppOff && M.oppOff.has(o.i)) && !M.oppPlayed.has(o.i) && !L.some(x=>x.idx===o.i));
    if(!cand.length) break;
    const w = cand.map(o=>(want && want.includes(o.r) ? 3 : 1) * (['ATA','SA','PD','PE','MEI','MD','ME'].includes(o.r) ? 1.4 : 1));
    let x = Math.random()*w.reduce((a,b)=>a+b,0), c = cand[0]; for(let j=0;j<cand.length;j++){ x -= w[j]; if(x<=0){ c = cand[j]; break; } }
    const out = M.oppNames[c.i], inn = genName(M.opp.cc||'br').name;
    M.oppNames[c.i] = inn; M.oppPlayed.add(c.i); M.oppSubs++;
    if(M.oppAt) M.oppAt[c.i] = genAttrs(c.r, clamp(Math.round(M.opp.str + rnd(-6, 2)), 40, 92));
    M.oppE = Math.min(100, (M.oppE ?? 100) + 3);
    L.push({out, inn, idx:c.i, team:M.opp.short, at:M.oppAt && M.oppAt[c.i]});
  }
  if(!L.length) return;
  if(ht){ L.forEach(o=>addEv(M,'arrow-left-right',`${esc(M.opp.short)}: sai ${esc(o.out)}, entra ${esc(o.inn)}.`,'muted')); return L; }   // no intervalo: quem entra aparece na volta
  const V = M.view && !M.view.dead && !M.skip ? M.view : null, os = M.home?1:0;
  const show = ()=>{
    if(V && !V.dead){ V.subCeremony(os, L.map(o=>({idx:o.idx, name:o.inn})), T=>{ L.forEach(o=>{ if(o.at) V.setAttrs(os, o.idx, o.at); });
      showHighlight(d, M, 'subs', {team: M.opp.short, list: L, ms: Math.max(2600, (T||3)*1000 - 600)}); }); }
    L.forEach(o=>addEv(M,'arrow-left-right',`${esc(M.opp.short)}: sai ${esc(o.out)}, entra ${esc(o.inn)}.`,'muted')); };
  if(V && (!(V.restart && !V.fadeDir && !(V.fade > 0) && !V.celebrate && !V.varCk) || V.subLate())){ const prev = V.onBallOut; V.onBallOut = ()=>{ if(prev) prev(); show(); }; if(V.restart && V.subLate()) V.deferSubs(); } else show();
}
/* trocas feitas no intervalo/comando aparecem uma a uma quando o jogo volta */
function flushSubBanners(d, M, now){
  const L = M.subBanners || []; M.subBanners = [];
  if(!L.length) return;
  const V = M.view && !M.view.dead && !M.skip ? M.view : null, ms = M.home?0:1;
  // com a bola parada: o reinício espera todas as trocas (uma por vez, com destaque)
  const show = ()=>{
    if(V && !V.dead){ V.subCeremony(ms, L.map(o=>({idx:o.idx, name:o.inn})), T=>{
      L.forEach(o=>{ const ip = pById(d, o.inId); if(ip){ V.setAttrs(ms, o.idx, ensureAttrs(ip).at); V.setForm(ms, o.idx, formOf(ip)); V.setInstr(ms, o.idx, instrOf(d, ip.id, FORMATIONS[M.formation][o.idx][0])); V.setEnergy(ms, o.idx, M.E[ip.id] ?? 100); } });
      showHighlight(d, M, 'subs', {team: myTeam(d).short, list: L, ms: Math.max(2600, (T||3)*1000 - 600)}); }); }
    L.forEach(o=>addEv(M,'arrow-left-right',`Sai ${esc(o.out)}, entra ${esc(o.inn)}.`,'tipev'));
  };
  // como na vida real: a troca só acontece quando a bola sai de jogo (no intervalo, na volta)
  // bola já parada (inclusive durante a troca do adversário): a troca entra na hora, junto
  if(V && ((!now && !(V.restart && !V.fadeDir && !(V.fade > 0) && !V.celebrate && !V.varCk)) || V.subLate())){ const prev = V.onBallOut; V.onBallOut = ()=>{ if(prev) prev(); show(); }; if(V.restart && V.subLate()) V.deferSubs(); } else show();
}
function drawFeed(){ const el=$('#feed'); if(!el||!MATCH) return;
  if(el.classList.contains('ticker')){
    const e = MATCH.events.find(x=>!x.quiet); if(!e){ el.innerHTML=''; return; }
    if(el._last === e) return; el._last = e;
    const big = /goal|bad|tipev/.test(e.cls) || e.icon==='square' || e.icon==='arrow-left-right';
    el.innerHTML = `<div class="ev ${e.cls} tk ${big?'hot':''}"><span class="em">${e.min}'</span><span class="eic">${icon(e.icon)}</span><p>${e.text}</p></div>`;
    // lances importantes ficam mais tempo, mesmo nas velocidades altas
    clearTimeout(el._t); el._t = setTimeout(()=>{ const x = el.firstElementChild; if(x) x.classList.add('out'); }, big ? 4200 : 3000 / Math.max(1, (MATCH.speed||1)/2));
    return; }
  el.innerHTML = MATCH.events.map(e=>`<div class="ev ${e.cls}"><span class="em">${e.min}'</span><span class="eic">${icon(e.icon)}</span><p>${e.text}</p></div>`).join(''); }
/* velocidades da partida (a última escolhida vale para os próximos jogos) */
const SPEEDS = {1:{ts:1, wait:1000, fast:260}, 2:{ts:1.7, wait:560, fast:120}, 4:{ts:3, wait:300, fast:70}, 6:{ts:4.3, wait:200, fast:45}};
function drawStats(){
  const el=$('#mst'); if(!el||!MATCH) return; const M=MATCH;
  const poss = M.possN ? Math.round(M.possSum/M.possN) : 50;
  const hp = M.home?poss:100-poss;
  el.innerHTML = `<div class="ms"><span>${hp}%</span><small>Posse</small><span>${100-hp}%</span></div><div class="possbar"><i style="width:${hp}%"></i></div>
    <div class="ms"><span>${M.home?M.shots[0]:M.shots[1]}</span><small>Finalizações</small><span>${M.home?M.shots[1]:M.shots[0]}</span></div>${M.st ? (()=>{ const L = k => M.home ? M.st[k][0] : M.st[k][1], R = k => M.home ? M.st[k][1] : M.st[k][0];
      const cards = f => `<i class="cy">${f('yc')}</i><i class="cr">${f('rc')}</i>`;
      return `<div class="ms"><span>${L('corners')}</span><small>Escanteios</small><span>${R('corners')}</span></div>
      <div class="ms"><span>${L('fouls')}</span><small>Faltas</small><span>${R('fouls')}</span></div>
      <div class="ms"><span class="cds">${cards(L)}</span><small>Cartões</small><span class="cds">${cards(R)}</span></div>`; })() : ''}`;
}
/* relógio com acréscimos: 45+2', 90+4' */
function minLabel(M){ if(!M) return ''; if(!M.half && M.min>=45 && M.ht1) return `45+${M.ht1}`; if(M.half && M.min>90) return `90+${M.min-90}`; return String(M.min); }
function setScore(){ const M=MATCH; $('#sc') && ($('#sc').textContent = `${M.sc[0]} - ${M.sc[1]}`); $('#mn') && ($('#mn').textContent = minLabel(M)+"'"); }
/* letreiros grandes do jogo: fim do 1º tempo, volta do 2º tempo, fim de jogo */
function matchBanner(d, M, kind, ms=2600){
  const host = $('#m3d'); if(!host) return;
  let el = $('#mban'); if(!el){ el = document.createElement('div'); el.id = 'mban'; host.appendChild(el); }
  const H = M.home ? myTeam(d) : M.opp, A = M.home ? M.opp : myTeam(d);
  const T = {ht:['Intervalo','FIM DO 1º TEMPO'], st:['Bola rolando','2º TEMPO'], ft:['Apita o árbitro','FIM DE JOGO']}[kind];
  el.innerHTML = `<div class="mban-in"><small>${T[0]}</small><b>${T[1]}</b><div class="mban-sc">${crest(H,22)}<span>${esc(H.short)}</span><em>${M.sc[0]} x ${M.sc[1]}</em><span>${esc(A.short)}</span>${crest(A,22)}</div></div>`;
  el.className = 'mban'; void el.offsetWidth; el.style.setProperty('--d', (ms/1000)+'s'); el.className = 'mban show k-'+kind;
  clearTimeout(el._t); el._t = setTimeout(()=>{ el.className = 'mban'; }, ms);
}
/* placa do quarto árbitro com os acréscimos */
function addedBoard(M, n){
  addEv(M,'clock',`Acréscimos: mais ${n} minuto${n>1?'s':''}.`,'muted');
  const host = $('#m3d'); if(!host || M.skip) return;
  let el = $('#mboard'); if(!el){ el = document.createElement('div'); el.id = 'mboard'; host.appendChild(el); }
  el.innerHTML = `<small>Acréscimos</small><b>+${n}</b>`; el.className = 'mboard'; void el.offsetWidth; el.className = 'mboard show';
  clearTimeout(el._t); el._t = setTimeout(()=>{ el.className = 'mboard'; }, 3600);
}
function drawControls(){
  const el = $('#mctl'); if(!el) return; const M = MATCH, d = draft;
  if(M.over){ el.innerHTML = `<button class="btn-next" id="fin" style="width:100%">Ver resumo ›</button>`; $('#fin').onclick=()=>showFullTime(d, M); return; }
  el.innerHTML = `${Object.keys(SPEEDS).map(k=>`<button class="ctl ${M.speed===+k?'sel':''}" data-s="${k}">${k}x</button>`).join('')}
    ${d.mode==='treinador'?`<button class="ctl wide" id="mng">${M.paused?icon('play')+' Voltar':icon('pause')+' Comandar'}</button>`:''}<button class="ctl" id="skip">${icon('skip-forward')}</button>`;
  $$('.ctl[data-s]').forEach(b=>b.onclick=()=>{ M.speed=+b.dataset.s; d.speed = M.speed; save(); if(M.view) M.view.timeScale = SPEEDS[M.speed].ts; drawControls(); });
  const mng = $('#mng'); if(mng) mng.onclick=()=>{ if(M.paused && !$('#htp')){ M.paused=false; if(M.view) M.view.paused=false; flushSubBanners(d, M); $('#tip').innerHTML=''; drawControls(); loop(); } else { drawControls(); managePanel(); } };
  $('#skip').onclick=()=>{ M.skip=true; if(M.view){ M.view.queueList.forEach(e=>e.apply&&e.apply()); M.view.queueList=[]; if(M.view.seq&&M.view.seq.stage<2){ M.view.seq.ev.apply&&M.view.seq.ev.apply(); } M.view.seq=null; M.view.paused=true; }
    if(M.paused){ M.paused=false; $('#tip').innerHTML=''; } clearTimeout(M.timer); loop(); };
}

/* volta do intervalo: letreiro do 2º tempo e só quem entra corre para o campo (quem saiu já ficou no vestiário) */
function secondHalfStart(d, M){
  const V = M.view, ms = M.home?0:1, os = 1-ms;
  M.resumed = true; V.flip = -1; V.kickoff(1);
  const mine = M.subBanners || []; M.subBanners = [];
  mine.forEach(o=>{ const ip = pById(d, o.inId); if(ip){ V.setAttrs(ms, o.idx, ensureAttrs(ip).at); V.setForm(ms, o.idx, formOf(ip)); V.setInstr(ms, o.idx, instrOf(d, ip.id, FORMATIONS[M.formation][o.idx][0])); V.setEnergy(ms, o.idx, M.E[ip.id] ?? 100); }
    addEv(M,'arrow-left-right',`Sai ${esc(o.out)}, entra ${esc(o.inn)}.`,'tipev'); });
  const opp = oppSubMinute(d, M, true) || [];
  opp.forEach(o=>{ if(o.at) V.setAttrs(os, o.idx, o.at); });
  const ent = [...mine.map(o=>({side:ms, idx:o.idx, name:o.inn})), ...opp.map(o=>({side:os, idx:o.idx, name:o.inn}))];
  matchBanner(d, M, 'st', 2300);
  V.paused = false;
  V.halfEnter(ent, 2.3, ()=>{ if(MATCH!==M || M.over) return; M.paused = false; drawControls(); loop(); });
  const inOnly = L => L.map(o=>({inn:o.inn, out:null}));
  if(mine.length) setTimeout(()=>{ if(MATCH===M) showHighlight(d, M, 'subs', {team: myTeam(d).short, list: inOnly(mine), ms: 2800}); }, 2350);
  if(opp.length) setTimeout(()=>{ if(MATCH===M) showHighlight(d, M, 'subs', {team: M.opp.short, list: inOnly(opp), ms: 2800}); }, 2350);
}
function endLive(d, M, V){
  V.paused = true; V.queueList = []; clearTimeout(M.timer);
  M.over = true; addEv(M,'flag','Fim de jogo!','muted');
  setScore(); drawStats(); drawControls(); matchBanner(d, M, 'ft', 2600);
  setTimeout(()=>{ if(MATCH===M) showFullTime(d, M); }, 2700);
}
/* laço principal */
function loop(){
  const M = MATCH, d = draft;
  clearTimeout(M.timer);
  if(M.paused || M.over || M.inMoment) return;
  const V = M.view && !M.view.dead ? M.view : null;
  if(V && !M.skip){ V.setPossession(M.possN ? (M.home ? M.possSum/M.possN : 100-M.possSum/M.possN)/100 : .5);
    if(V.busy){ M.busyT = M.busyT || Date.now(); if(Date.now() - M.busyT > 60000){ V.hold = 0; V.pfoul = null; V.ui = null; if(V.seq && !V.seq.applied){ try { V.applyEv(); } catch(e){} } V.seq = null; M.busyT = 0; } }   // nada segura o relógio por mais de um minuto
    else M.busyT = 0;
    if(V.busy){ M.timer = setTimeout(loop, 120); return; }
    // acréscimos esgotados: o árbitro apita na hora, com a bola onde estiver
    if(M.min >= 90+M.extra && M.half){ endLive(d, M, V); return; } }
  step(d, M);
  if(V && !M.skip && !M.over && M.half && M.min >= 90+M.extra){ endLive(d, M, V); return; }
  if(M.over){ setScore(); drawStats(); drawControls(); if(M.view) M.view.paused = true; setTimeout(()=>showFullTime(d, M), M.skip ? 0 : 900); return; }
  if(M.paused || M.inMoment) return;
  const wait = M.skip ? 0 : V ? SPEEDS[M.speed].wait : SPEEDS[M.speed].fast;
  if(M.skip){ loop(); return; }
  M.timer = setTimeout(loop, wait);
}
function step(d, M){
  if(!M.half && M.min>=45 && (M.ht1||0) < (M.extra1||0)) M.ht1 = (M.ht1||0) + 1;   // acréscimos do 1º tempo: o relógio mostra 45+1, 45+2…
  else M.min++;
  if(!M.skip && ((M.min===45 && !M.half && !M.ht1) || (M.min===90 && M.half))) addedBoard(M, M.min===45 ? (M.extra1||0) : M.extra);
  const isCoach = d.mode==='treinador';
  const myG = M.home?M.sc[0]:M.sc[1], opG = M.home?M.sc[1]:M.sc[0];
  const os = oppStyleFor(M.min, opG, myG); if(os && os!==M.oppStyle){ M.oppStyle = os; if(!M.skip) addEv(M,'repeat',`${esc(M.opp.short)} muda para ${COACH_STYLES.find(s=>s.id===os).name.toLowerCase()}.`,'muted'); }
  if(!M.st) initDiscipline(M);
  if(!M.day){ M.day = [gaussR()*2.2, gaussR()*2.2]; M.fit = isCoach ? tacticFit(d, M) : 0;   // dia bom ou ruim de cada time, e o encaixe do estilo
    if(isCoach && !M.skip && Math.abs(M.fit) >= 1.2) addEv(M,'clipboard-list', M.fit > 0 ? `O estilo ${COACH_STYLES.find(x=>x.id===M.style).name.toLowerCase()} combina com este elenco.` : `O estilo ${COACH_STYLES.find(x=>x.id===M.style).name.toLowerCase()} não combina muito com este elenco.`, 'tipev'); }
  if(isCoach && M.min % 10 === 0) M.fit = tacticFit(d, M);
  let myR = myRatingNow(d,M) + (M.home?2:0) + (isCoach ? staffLvl(d,'ana')*.5 : 0) - (isCoach ? 0 : 4.5*M.myRed), opR = M.opp.str*energyFactor(M.oppE) + (M.home?0:2) - 4.5*M.oppRed + (M.day ? M.day[1] : 0);
  if(isCoach){
    const prep = staffLvl(d,'prep');
    const FF = FORMATIONS[M.formation] || [];
    const wxT = typeof wxTire==='function' ? wxTire(weatherOf(d, M)) : 1;   // calor forte cansa mais; chuva e neve deixam o campo pesado
    M.slots.forEach((id,i)=>{ if(id) M.E[id] = Math.max(12, M.E[id] - (0.32*styleTire(M.style)*playerTire(pById(d,id)) + (M.E[id]<60 ? .06 : 0) + (instrFx(d, id, FF[i] && FF[i][0]).en||0))*(1-prep*0.07)*wxT); });
    M.oppE = Math.max(30, (M.oppE ?? 100) - 0.25*styleTire(M.oppStyle)*wxT);
    // em campo, o cansaço deixa o botão mais lento
    if(M.view && !M.view.dead && M.min % 3 === 0){ const ms = M.home?0:1; M.slots.forEach((id,i)=>{ if(id) M.view.setEnergy(ms, i, M.E[id]); }); M.view.setEnergy(1-ms, -1, M.oppE); }
  }
  const p = scoreDamp(chanceProbs(myR, opR, M.style, M.oppStyle), myG, opG);
  if(isCoach){ const IM = instrTeam(d, M.slots, M.formation); p.pA *= 1 + IM.att*1.3; p.pB *= 1 - IM.def*1.3; }   // instruções individuais
  if(!isCoach && M.status==='Titular') p.pA *= .8;
  // cansado ou em má fase erra mais: o erro vira chance para o adversário (e aparece no relato)
  if(isCoach){
    let worst = null, wv = 0;
    M.slots.forEach(id=>{ const q = pById(d,id); if(!q || q.pos==='GOL') return; const v = Math.max(0, 66 - (M.E[id]??100))/900 + Math.max(0, -formOf(q) - .3)*.012; if(v > wv){ wv = v; worst = q; } });
    if(worst && Math.random() < wv){ p.pB *= 1.8; M.errs = (M.errs||0) + 1;
      if(!M.skip) addEv(M,'alert-triangle', (M.E[worst.id]??100) < 60 ? `${esc(worst.name)}, cansado, erra o passe e entrega a bola.` : `${esc(worst.name)}, em má fase, erra um passe fácil.`, 'bad'); }
  }
  const poss = clamp(50 + (myR-opR)*0.8 + (M.style==='posse'?8:M.style==='contra'?-6:M.style==='retranca'?-8:0) - (M.oppStyle==='posse'?8:0) + rnd(-5,5), 25, 75);
  M.possSum += poss; M.possN++;
  if(isCoach) playerMinute(d, M, poss/100);
  if(isCoach) injuryMinute(d, M, M.view && !M.view.dead && !M.skip ? M.view : null, M.home?0:1);
  if(isCoach) oppSubMinute(d, M);
  otherGoalsAt(M);
  const mi = M.home?0:1, oi = M.home?1:0;
  const V3 = isCoach && M.view && !M.view.dead && !M.skip ? M.view : null;
  const mySide = M.home?0:1;
  const shotMine = (goal, origin='open', foul=null) => { M.shots[mi]++;
    if(isCoach){
      let s = scorerPick(d, M.slots);
      if(goal===null){ const ogk = (M.oppAt||[])[(FORMATIONS[M.oppFormation]||[]).findIndex(x=>x[0]==='GOL')]; goal = Math.random() < p.cA * finF(s.at, M.myLvl) * gkF(ogk, M.opp.str) * Math.pow(energyFactor(M.E[s.id]), 1.6) * (1 + formOf(s)*.18); }
      const apply = (kind, idx)=>{ if(idx!=null && M.slots[idx] && pById(d, M.slots[idx])) s = pById(d, M.slots[idx]);
        if(kind && kind!=='annul') goal = kind==='goal';   // o lance decidido em campo (inclusive pelo jogador) é o que vale
        if(kind==='annul'){ addEv(M,'monitor',`VAR anula o gol de ${esc(s.name)}: impedimento.`,'bad'); setScore(); drawStats(); return; }
        shotStat(d, M, s, goal, kind); if(goal){ M.sc[mi]++; M.goalsBy[s.id]=(M.goalsBy[s.id]||0)+1; M.goalLog.push({m:M.min, t:d.clubId, n:s.name}); addEv(M,'ball',`GOL! ${esc(s.name)} marca para o ${esc(myTeam(d).short)}${origin==='penalty'?' de pênalti':origin==='freekick'?' de falta':''}!`,'goal'); }
        else if(V3 || Math.random()<.35){ const n = esc(s.name);
          addEv(M, kind==='save'?'hand':'circle-dashed', ({save:`Defesaça! O goleiro para o ${origin==='penalty'?'pênalti':'chute'} de ${n}.`, post:`Na trave! ${n} quase marca.`, wide:`${n} chuta para fora.`, over:`${n} manda por cima do gol.`, block:`${n} tenta passar, mas perde a bola.`})[kind] || `${n} finaliza, mas não entra.`,'muted'); }
        setScore(); drawStats(); };
      const vr = V3 && goal && origin==='open' && Math.random() < .2;   // lance apertado: o VAR checa impedimento
      if(V3) V3.queue({side:mySide, goal, shooter:M.slots.indexOf(s.id), origin, foul, apply, var: vr, varOff: vr && Math.random() < .4}); else { if(foul) foul.apply(null); apply(); }
    } else {
      if(foul) foul.apply(null);
      if(goal){ const j = randi(0,3); M.sc[mi]++; M.goalLog.push({m:M.min, t:d.clubId, n:M.mateFull[j]}); addEv(M,'ball',`GOL do ${esc(myTeam(d).short)}! ${esc(M.mates[j])} balança a rede${origin==='penalty'?' de pênalti':''}.`,'goal'); }
      else if(!M.skip && (origin==='penalty' || Math.random()<.35)) addEv(M,'circle-dashed', origin==='penalty' ? `O goleiro defende o pênalti do ${esc(myTeam(d).short)}!` : `Chance do ${esc(myTeam(d).short)}, mas a bola passa perto.`,'muted');
    }
  };
  const shotOpp = (goal, origin='open', foul=null) => { M.shots[oi]++;
    const of = M.oppFormation ? FORMATIONS[M.oppFormation] : null;
    let si = -1;
    if(of){ const cand = of.map((x,k)=>({k, w: x[0]==='GOL' || (M.oppOff && M.oppOff.has(k)) ? 0 : SCORER_W[x[0]] * Math.pow(Math.max(20, ((M.oppAt||[])[k]||{fin:60}).fin)/70, 2.2)}));
      let r = Math.random()*cand.reduce((s,c)=>s+c.w,0); for(const c of cand){ r -= c.w; if(r<=0 && c.w>0){ si = c.k; break; } } }
    if(goal===null){ const myGk = isCoach ? pById(d, M.slots[FORMATIONS[M.formation].findIndex(x=>x[0]==='GOL')]) : null;
      goal = Math.random() < p.cB * finF((M.oppAt||[])[si], M.opp.str) * gkF(myGk && ensureAttrs(myGk).at, M.myLvl) * (1 - staffLvl(d,'gkc')*.025); }
    let who = M.oppNames && si>=0 ? M.oppNames[si] : pick(teamStars(d, M.opp));
    const apply = (kind, idx)=>{ if(idx!=null && M.oppNames && M.oppNames[idx]) who = M.oppNames[idx];
      if(kind && kind!=='annul') goal = kind==='goal';
      if(kind==='annul'){ addEv(M,'monitor',`VAR anula o gol do ${esc(M.opp.short)}${who?` (${esc(who)})`:''}: impedimento.`,'tipev'); setScore(); drawStats(); return; }
      if(isCoach) gkStat(d, M, goal, kind); if(goal){ M.sc[oi]++; M.goalLog.push({m:M.min, t:M.opp.id, n:who}); addEv(M,'ball',`Gol do ${esc(M.opp.name)}${who?` (${esc(who)}${origin==='penalty'?', de pênalti':origin==='freekick'?', de falta':''})`:''}.`,'bad'); }
      else if(V3 || Math.random()<.3) addEv(M,'hand', ({save:`Nosso goleiro faz grande defesa em ${origin==='penalty'?'pênalti':'chute'} de ${esc(who)}.`, post:`Na trave! ${esc(M.opp.short)} quase marca.`, wide:`${esc(who)} chuta para fora.`, over:`${esc(who)} isola a bola.`, block:`Desarme! Tiramos a bola de ${esc(who)}.`})[kind] || `${esc(M.opp.short)} assusta, mas a defesa segura.`,'muted');
      setScore(); drawStats(); };
    const vr = V3 && goal && origin==='open' && Math.random() < .2;
    if(V3) V3.queue({side:1-mySide, goal, shooter:si, origin, foul, apply, var: vr, varOff: vr && Math.random() < .4}); else { if(foul) foul.apply(null); apply(); }
  };
  const late = V3 && M.min >= 90+M.extra;   // (segurança)      // acréscimos esgotados: sem lances novos, só termina o que está em andamento
  if(!late && Math.random()<p.pA){ const o = shotOrigin(d, M, 0, V3); shotMine(isCoach ? null : Math.random()<p.cA, o.origin, o.foul); }
  if(!late && Math.random()<p.pB){ const o = shotOrigin(d, M, 1, V3); shotOpp(isCoach ? null : Math.random()<p.cB, o.origin, o.foul); }
  if(!late) minuteEvents(d, M, poss/100, V3, mySide, shotMine, shotOpp);
  if(!M.skip){ setScore(); drawStats(); }
  if(M.min===45 && !M.half && (M.ht1||0) >= (M.extra1||0)){ M.half=true; addEv(M,'pause','Fim do primeiro tempo.','muted');
    if(isCoach && !M.skip){ M.paused=true; if(M.view){ M.view.paused=true; M.view.queueList = []; } drawControls();
      if(M.view && !M.view.dead){ matchBanner(d, M, 'ht', 2400); setTimeout(()=>{ if(MATCH===M && !M.over) managePanel('Intervalo'); }, 2450); }
      else managePanel('Intervalo');
      return; } }
  if(!isCoach){
    if(M.enter && M.min===M.enter) addEv(M,'arrow-left-right',`Você entra em campo! Camisa ${d.look.number}.`,'me');
    if(M.moments.includes(M.min)){ M.moments = M.moments.filter(x=>x!==M.min); M.inMoment=true; setScore(); openMoment(d,M); return; }
  }
  // com o campo ao vivo, quem apita o fim é o laço (espera a bola chegar perto do meio)
  if(M.min>=90+M.extra && !V3){ M.over=true; addEv(M,'flag','Fim de jogo!','muted'); }
}

/* ---------- dicas do auxiliar ---------- */
function idealStyle(M){
  const my = M.home?M.sc[0]:M.sc[1], op = M.home?M.sc[1]:M.sc[0];
  if(my<op) return 'ofensivo';
  if(my>op && M.min>=55) return 'retranca';
  return Object.keys(STYLE_BEATS).find(s=>STYLE_BEATS[s]===M.oppStyle);
}
function showTip(d, M){
  const aux = d.w.staff.aux, ideal = idealStyle(M);
  const right = Math.random() < 0.45 + 0.1*aux.lvl;
  const tip = right ? ideal : pick(COACH_STYLES.filter(s=>s.id!==ideal)).id;
  const name = COACH_STYLES.find(s=>s.id===tip).name;
  const my = M.home?M.sc[0]:M.sc[1], op = M.home?M.sc[1]:M.sc[0];
  const read = my<op ? 'Estamos atrás no placar.' : my>op ? 'Estamos na frente.' : 'Jogo travado.';
  const oppS = COACH_STYLES.find(s=>s.id===M.oppStyle).name.toLowerCase();
  M.paused = true; if(M.view) M.view.paused = true; drawControls();
  if(tip===M.style){ addEv(M,'brain',`${esc(aux.name)}: "${read} Do jeito que está, mantém ${name.toLowerCase()}."`,'tipev'); if(right) M.tipBonus += 1; M.paused=false; if(M.view) M.view.paused=false; drawControls(); M.timer=setTimeout(loop,400); return; }
  $('#tip').innerHTML = `<div class="tipcard"><div class="th">${icon('brain')} ${esc(aux.name)} • <span class="stars">${stars(aux.lvl)}</span></div>
    <p>"${read} Eles estão no estilo ${oppS}. Sugiro mudarmos para <b>${name}</b>."</p>
    <div style="display:flex;gap:10px"><button class="btn-ghost" style="flex:1;height:54px" id="tno">Ignorar</button><button class="btn-next" style="flex:1;min-width:0;height:54px;font-size:22px" id="tyes">Seguir dica</button></div></div>`;
  const resume = ()=>{ $('#tip').innerHTML=''; M.paused=false; if(M.view) M.view.paused=false; drawControls(); loop(); };
  $('#tyes').onclick=()=>{ M.style = tip; M.tipBonus += right ? 2.5 : -1; addEv(M,'clipboard-list',`Mudança tática: ${name}.`,'tipev'); resume(); };
  $('#tno').onclick=resume;
}

/* ---------------- LANCE DECISIVO (MODO JOGADOR) ---------------- */
function genScene(d){
  const pos = d.profile.pos;
  const base = {ATA:[50,rnd(36,48)],SA:[rnd(40,60),rnd(42,52)],PD:[84,rnd(44,58)],PE:[16,rnd(44,58)],MEI:[rnd(38,62),rnd(52,62)],
    MD:[86,rnd(55,68)],ME:[14,rnd(55,68)],MC:[rnd(35,65),rnd(62,74)],VOL:[rnd(38,62),rnd(72,86)],LD:[90,rnd(70,88)],LE:[10,rnd(70,88)],
    ZAG:[rnd(32,68),rnd(96,108)],GOL:[50,134]}[pos] || [50,60];
  const me = {x:base[0]+rnd(-6,6), y:base[1]};
  const fwd = Math.max(16, me.y - rnd(18,32));
  const mates = [
    {x:rnd(38,62), y:fwd},
    {x:rnd(6,20), y:clamp(me.y - rnd(4,22),14,140)},
    {x:rnd(80,94), y:clamp(me.y - rnd(4,22),14,140)},
    {x:clamp(me.x + rnd(-22,22),8,92), y:Math.min(146, me.y + rnd(10,18))}
  ];
  const lineY = clamp(Math.min(...mates.map(m=>m.y)) + rnd(-3,5), 10, 110);
  const opps = [20,40,60,80].map(x=>({x:x+rnd(-6,6), y:lineY+rnd(-3,3)}));
  opps.push({x:clamp(me.x+rnd(-9,9),5,95), y:me.y-rnd(5,9)});
  opps.push({x:rnd(35,65), y:(lineY+me.y)/2 + rnd(-4,4)});
  const gk = {x:50+rnd(-3,3), y:3.5, gk:true};
  return {me, mates, opps, gk};
}
const dist = (a,b) => Math.hypot(a.x-b.x, a.y-b.y);
function segDist(p, a, b){
  const dx=b.x-a.x, dy=b.y-a.y, l2=dx*dx+dy*dy; if(!l2) return dist(p,a);
  const t = clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/l2, 0, 1); return Math.hypot(p.x-(a.x+t*dx), p.y-(a.y+t*dy));
}
function gauss(){ return (Math.random()+Math.random()+Math.random()-1.5)*1.4; }

function openMoment(d, M){
  const S = genScene(d), A = d.w.me.attrs, team = myTeam(d), opp = M.opp;
  const ov = document.createElement('div'); ov.className = 'moment';
  ov.innerHTML = `<div class="mh"><b>${icon('zap')} LANCE DECISIVO • ${M.min}'</b><div class="timer"><i id="tbar"></i></div></div>
    <canvas id="cv"></canvas>
    <div class="mlegend"><span>${icon('pointer')} passe</span><span>${icon('mouse-pointer-click')} por cima</span><span>${icon('move-up-right')} enfiada</span><span>${icon('rainbow')} lançamento</span><span>${icon('goal')} chute</span></div>
    <div class="mres" id="mres"></div>`;
  $('#app').appendChild(ov);
  const cv = ov.querySelector('#cv'), ctx = cv.getContext('2d');
  const top = -7, bottom = Math.min(150, Math.max(S.me.y + 22, 92));
  let W, H, DW, DH, sc, ox, oy, rot = false;
  /* na horizontal o campo é desenhado deitado: o gol adversário fica à direita */
  function size(){
    const r = ov.getBoundingClientRect(); rot = r.width > r.height; ov.classList.toggle('rot', rot);
    const ph = bottom-top;
    if(rot){ sc = Math.min((r.width-250)/ph, (r.height-24)/108); W = ph*sc; H = 108*sc; }
    else { sc = Math.min((r.width-16)/108, (r.height-120)/ph); W = 108*sc; H = ph*sc; }
    DW = 108*sc; DH = ph*sc;
    const dpr = window.devicePixelRatio||1; cv.width = W*dpr; cv.height = H*dpr; cv.style.width = W+'px'; cv.style.height = H+'px';
    if(rot) ctx.setTransform(0, dpr, -dpr, 0, W*dpr, 0); else ctx.setTransform(dpr,0,0,dpr,0,0);
    ox = 4*sc; oy = -top*sc;
  }
  const X = x => ox + x*sc, Y = y => oy + y*sc;
  const toPitch = (cx,cy) => rot ? {x:(cy-ox)/sc, y:(W-cx-oy)/sc} : {x:(cx-ox)/sc, y:(cy-oy)/sc};
  let trail = [], ball = {x:S.me.x+1.6, y:S.me.y-1.6, h:0}, done = false;
  function draw(){
    ctx.clearRect(0,0,DW,DH);
    for(let i=0;i<14;i++){ ctx.fillStyle = i%2?'#1f6b38':'#237541'; ctx.fillRect(0, Y(i*12-12), DW, 12*sc); }
    ctx.strokeStyle='rgba(255,255,255,.85)'; ctx.fillStyle='rgba(255,255,255,.85)'; ctx.lineWidth=Math.max(1.5,sc*.4);
    ctx.strokeRect(X(0),Y(0),100*sc,150*sc);
    ctx.strokeRect(X(20),Y(0),60*sc,24*sc); ctx.strokeRect(X(36),Y(0),28*sc,8*sc);
    ctx.beginPath(); ctx.arc(X(50),Y(17),0.6*sc,0,7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(X(0),Y(75)); ctx.lineTo(X(100),Y(75)); ctx.stroke();
    ctx.beginPath(); ctx.arc(X(50),Y(75),12*sc,0,7); ctx.stroke();
    ctx.beginPath(); ctx.arc(X(50),Y(24),9*sc,0.15*Math.PI,0.85*Math.PI); ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.9)'; ctx.fillRect(X(43),Y(-3.5),14*sc,3.5*sc);
    ctx.strokeStyle='#ccc'; ctx.lineWidth=1; for(let i=1;i<7;i++){ ctx.beginPath(); ctx.moveTo(X(43+i*2),Y(-3.5)); ctx.lineTo(X(43+i*2),Y(0)); ctx.stroke(); }
    const dot = (p,fill,stroke,r=2.4) => { ctx.fillStyle='rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(X(p.x),Y(p.y+1.2),r*sc,r*.6*sc,0,0,7); ctx.fill();
      ctx.fillStyle=fill; ctx.strokeStyle=stroke; ctx.lineWidth=Math.max(2,sc*.5); ctx.beginPath(); ctx.arc(X(p.x),Y(p.y),r*sc,0,7); ctx.fill(); ctx.stroke(); };
    S.opps.forEach(o=>dot(o, opp.c1, isLight(opp.c1)?'#333':'#fff'));
    dot(S.gk, '#d4af37', '#111');
    S.mates.forEach(m=>dot(m, team.c1, team.c2));
    ctx.strokeStyle='#d4af37'; ctx.lineWidth=Math.max(2.5,sc*.7); ctx.beginPath(); ctx.arc(X(S.me.x),Y(S.me.y),3.8*sc,0,7); ctx.stroke();
    dot(S.me, team.c1, team.c2);
    ctx.fillStyle = isLight(team.c1)?'#111':'#fff'; ctx.font=`800 ${Math.max(9,sc*2.4)}px Barlow`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(d.look.number, X(S.me.x), Y(S.me.y)+.5);
    if(trail.length>1){ ctx.strokeStyle='rgba(212,175,55,.9)'; ctx.lineWidth=Math.max(3,sc*.9); ctx.lineCap='round'; ctx.lineJoin='round'; ctx.beginPath(); trail.forEach((p,i)=>i?ctx.lineTo(X(p.x),Y(p.y)):ctx.moveTo(X(p.x),Y(p.y))); ctx.stroke(); ctx.setLineDash([]); }
    const br = 1.1 + ball.h*1.4;
    ctx.fillStyle='rgba(0,0,0,.3)'; ctx.beginPath(); ctx.arc(X(ball.x),Y(ball.y+ball.h*3),1.1*sc,0,7); ctx.fill();
    ctx.fillStyle='#fff'; ctx.strokeStyle='#111'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(X(ball.x),Y(ball.y),br*sc,0,7); ctx.fill(); ctx.stroke();
  }
  size(); draw();
  window.__moment = {S, cv, P:(x,y)=> rot ? [W-Y(y), X(x)] : [X(x), Y(y)]};
  const onResize = ()=>{ size(); draw(); }; window.addEventListener('resize', onResize);

  // cronômetro
  const T = 7000, t0 = performance.now(); let raf;
  const tick = now => { if(done) return; const k = 1-(now-t0)/T; ov.querySelector('#tbar').style.width = Math.max(0,k*100)+'%';
    if(k<=0){ resolve({kind:'timeout'}); return; } raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);

  // gestos
  let down = false, pendingTap = null, lastTap = null;
  const pt = e => { const r = cv.getBoundingClientRect(); return toPitch(e.clientX-r.left, e.clientY-r.top); };
  cv.onpointerdown = e => { if(done) return; cv.setPointerCapture(e.pointerId); down = true; trail = [pt(e)]; draw(); };
  cv.onpointermove = e => { if(!down||done) return; trail.push(pt(e)); draw(); };
  cv.onpointerup = e => {
    if(!down||done) return; down = false;
    const pts = trail; let len = 0; for(let i=1;i<pts.length;i++) len += dist(pts[i],pts[i-1]);
    const a = pts[0], b = pts[pts.length-1];
    if(len < 3){
      trail = []; draw();
      const mate = S.mates.map(m=>({m, dd:dist(m,a)})).filter(o=>o.dd<8).sort((x,y)=>x.dd-y.dd)[0];
      if(!mate){ flash('Toque num companheiro de time'); return; }
      const now = performance.now();
      if(lastTap && lastTap.m===mate.m && now-lastTap.t<330){ clearTimeout(pendingTap); lastTap=null; resolve({kind:'lob', mate:mate.m}); return; }
      lastTap = {m:mate.m, t:now};
      pendingTap = setTimeout(()=>{ if(!done) resolve({kind:'ground', mate:mate.m}); }, 300);
      return;
    }
    const chord = dist(a,b);
    let maxDev = 0; pts.forEach(p=>maxDev = Math.max(maxDev, segDist(p,a,b)));
    if(b.y <= 4 && b.x > 30 && b.x < 70 && b.y < S.me.y) resolve({kind:'shot', end:b});
    else if(chord > 10 && maxDev/chord > 0.18) resolve({kind:'launch', end:b});
    else resolve({kind:'through', end:b});
  };
  function flash(msg){ const r = ov.querySelector('#mres'); r.innerHTML = `<div class="mr small">${msg}</div>`; setTimeout(()=>{ if(!done) r.innerHTML=''; },900); }

  function anim(to, lob, ms, cb){
    const from = {x:ball.x, y:ball.y}, s = performance.now();
    const f = now => { const k = Math.min(1,(now-s)/ms);
      ball.x = from.x + (to.x-from.x)*k; ball.y = from.y + (to.y-from.y)*k; ball.h = lob ? Math.sin(k*Math.PI)*1.2 : 0;
      draw(); if(k<1) requestAnimationFrame(f); else cb && cb(); };
    requestAnimationFrame(f);
  }
  const all = () => S.opps.concat([S.gk]);
  function nearestOpp(p){ return all().reduce((m,o)=>{ const dd=dist(o,p); return dd<m.dd?{o,dd}:m; },{o:null,dd:1e9}); }
  function intercepted(a, b){
    for(const o of S.opps){ const dd = segDist(o,a,b); if(dd < 3.4 && Math.random() < 0.8 - A.passe/240 - dd/3.4*0.35) return o; } return null;
  }
  function followUp(r){
    const yy = r.y, kindBonus = {through:.12, launch:.06, lob:.04, ground:0}[res.kind]||0;
    const pg = yy<20 ? 0.24+kindBonus : yy<38 ? 0.09+kindBonus/2 : 0.025;
    return Math.random()<pg;
  }
  let res = null;
  function resolve(r){
    if(done) return; done = true; res = r; cancelAnimationFrame(raf); trail=[]; draw();
    const mi = M.home?0:1; let out = {ok:false, text:'', delta:0, sub:''};
    const name = i => M.mates[i] || 'Companheiro';
    if(r.kind==='timeout'){ out = {ok:false, text:'Perdeu a bola!', sub:'Você demorou para decidir.', delta:-0.5}; return finish(out, null); }
    if(r.kind==='ground' || r.kind==='lob'){
      const mi2 = S.mates.indexOf(r.mate), target = {x:r.mate.x, y:r.mate.y};
      if(r.kind==='ground'){
        const cut = intercepted(S.me, target) || (dist(S.me,target)>48 && Math.random()<.25 ? nearestOpp(target).o : null);
        if(cut){ out = {ok:false, text:'Interceptado!', sub:'O passe rasteiro foi cortado.', delta:-0.4}; return anim(cut,false,420,()=>finish(out)); }
        out = {ok:true, text:'Passe certo!', sub:`${name(mi2)} recebe.`, delta:0.25 + (target.y < S.me.y-10 ? .1 : 0)};
        return anim(target,false,450,()=>after(out, target, mi2));
      }
      const err = dist(S.me,target)*(0.16 - A.passe/900);
      const land = {x:target.x + gauss()*err, y:target.y + gauss()*err};
      const no = nearestOpp(land), md = dist(r.mate, land);
      if(md < no.dd*1.1 || Math.random()<.3){ out = {ok:true, text:'Passe por cima!', sub:`${name(mi2)} domina.`, delta:0.35}; return anim(land,true,650,()=>after(out, land, mi2)); }
      out = {ok:false, text:'Bola perdida', sub:'O passe por cima foi longo demais.', delta:-0.35}; return anim(land,true,650,()=>finish(out));
    }
    if(r.kind==='through' || r.kind==='launch'){
      const lob = r.kind==='launch';
      let target = {x:clamp(r.end.x,1,99), y:clamp(r.end.y,1,149)};
      if(lob){ const err = dist(S.me,target)*(0.2 - A.passe/700); target = {x:target.x+gauss()*err, y:target.y+gauss()*err}; }
      if(!lob){ const cut = intercepted(S.me, target); if(cut){ out = {ok:false, text:'Interceptado!', sub:'A enfiada foi lida pela defesa.', delta:-0.4}; return anim(cut,false,420,()=>finish(out)); } }
      const best = S.mates.map((m,i)=>({m,i,dd:dist(m,target)})).sort((x,y)=>x.dd-y.dd)[0];
      const no = nearestOpp(target); const gkFactor = (no.o && no.o.gk && target.y<18) ? .8 : 1;
      const ok = best.dd < (lob?24:28) && best.dd + rnd(-3,3) < no.dd*gkFactor + (lob?2:1);
      if(ok){ best.m.x = target.x; best.m.y = target.y;
        out = {ok:true, text: lob?'Lançamento perfeito!':'Que enfiada!', sub:`${name(best.i)} sai na cara do gol.`, delta: lob?0.45:0.5};
        return anim(target, lob, lob?750:500, ()=>after(out, target, best.i)); }
      out = {ok:false, text: lob?'Lançamento errado':'Enfiada sem destino', sub:'Ninguém alcançou a bola.', delta:-0.35};
      return anim(target, lob, lob?750:500, ()=>finish(out));
    }
    if(r.kind==='shot'){
      const me = S.me, dd = Math.hypot(me.x-50, me.y);
      let aimX = me.x + (r.end.x-me.x)*(me.y)/(me.y-r.end.y);
      aimX += gauss()*(1.2 + dd*0.05)*(1.25 - A.finalizacao/100);
      const off = Math.abs(aimX-50);
      M.shots[mi]++;
      if(off > 7.2){ out = {ok:false, text:'Pra fora!', sub: dd>35?'Chute de muito longe.':'Faltou pontaria.', delta: dd>35?-0.35:-0.25}; return anim({x:aimX, y:-6},false,450,()=>finish(out)); }
      const block = S.opps.find(o=>segDist(o, me, {x:aimX,y:0})<2.4 && Math.random()<.5);
      if(block){ out = {ok:false, text:'Bloqueado!', sub:'O zagueiro travou o chute.', delta:-0.2}; return anim(block,false,300,()=>finish(out)); }
      const pGoal = clamp(clamp(0.95 - dd*0.022, 0.03, 0.9) * (0.5 + A.finalizacao/105) * (0.5 + 0.7*off/7.2) * (1 + Math.abs(S.gk.x-aimX)*0.03), 0.02, 0.92);
      if(Math.random() < pGoal){ M.sc[mi]++; M.goals++; M.goalLog.push({m:M.min, t:d.clubId, n:d.profile.name});
        out = {ok:true, goal:true, text:'GOOOOL!', sub:'Que finalização!', delta:1.2};
        S.gk.x = clamp(aimX + (aimX>50?-4:4), 42, 58);
        return anim({x:aimX, y:-2.5},false,380,()=>finish(out)); }
      S.gk.x = aimX; out = {ok:false, text:'Defesaça!', sub:'O goleiro pegou.', delta:0.05};
      return anim({x:aimX, y:3.2},false,380,()=>finish(out));
    }
  }
  function after(out, at, mi2){
    const mi = M.home?0:1;
    if(followUp(at)){ M.sc[mi]++; M.assists++; M.goalLog.push({m:M.min, t:d.clubId, n:M.mateFull[mi2]||M.mateFull[0]}); out.delta += 1.0; out.sub = `${M.mates[mi2]} finaliza... GOL! Assistência sua!`; out.goal = true; out.assist = true; }
    finish(out);
  }
  function finish(out){
    M.delta += out.delta;
    M.decisions.push({kind:res.kind, ok:out.ok, text:out.text});
    const r = ov.querySelector('#mres');
    r.innerHTML = `<div class="mr ${out.goal?'goal':out.ok?'ok':'bad'}"><b>${out.text}</b><small>${out.sub||''}</small><span>${out.delta>=0?'+':''}${out.delta.toFixed(1).replace('.',',')} na nota</span></div>`;
    if(out.goal) addEv(M,'ball', out.assist ? `GOL do ${esc(myTeam(d).short)}! ${esc(M.mates[0])}... com assistência de ${esc(d.profile.name)}!` : `GOLAÇO de ${esc(d.profile.name)}!`, 'goal me');
    else addEv(M, out.ok?'circle-check':'circle-x', `${esc(d.profile.name)}: ${out.text.toLowerCase()}`, out.ok?'me':'muted');
    setTimeout(()=>{ window.removeEventListener('resize', onResize); ov.remove(); M.inMoment=false; setScore(); drawStats(); loop(); }, out.goal?2200:1500);
  }
}

/* ---------------- RESUMO DA PARTIDA ---------------- */
/* jogo do título: taça sobe com raios, confete e o nome da conquista */
function championParty(d, M, then){
  const me = myTeam(d), box = document.createElement('div'); box.className = 'champ';
  box.innerHTML = `<div class="ch-rays"></div><div class="confetti">${Array.from({length:70},(_,i)=>`<i style="--x:${Math.random()*100}%;--d:${(Math.random()*2.4).toFixed(2)}s;--r:${Math.round(Math.random()*360)}deg;--c:${['#d4af37','#e9cd6b','#fff6cf','#eef2ea',me.c1||'#4caf78'][i%5]}"></i>`).join('')}</div>
    <div class="ch-in">
      <svg class="ch-cup" viewBox="0 0 120 140"><defs><linearGradient id="chg" x1="0" x2="1"><stop offset="0" stop-color="#8a6a1d"/><stop offset=".35" stop-color="#f0d77e"/><stop offset=".6" stop-color="#d4af37"/><stop offset="1" stop-color="#7a5c17"/></linearGradient></defs>
        <path d="M30 10h60v30c0 22-13 38-30 40-17-2-30-18-30-40z" fill="url(#chg)" stroke="#3b2c0b" stroke-width="2"/>
        <path d="M30 18H14c0 18 8 28 20 30M90 18h16c0 18-8 28-20 30" fill="none" stroke="url(#chg)" stroke-width="7" stroke-linecap="round"/>
        <rect x="53" y="80" width="14" height="22" fill="url(#chg)" stroke="#3b2c0b" stroke-width="2"/>
        <path d="M36 102h48l6 14H30z" fill="url(#chg)" stroke="#3b2c0b" stroke-width="2"/><rect x="26" y="116" width="68" height="14" rx="2" fill="#1b1406" stroke="#d4af37"/>
        <path d="M44 22c-2 14 2 26 10 34" stroke="#fff6cf" stroke-width="4" stroke-linecap="round" fill="none" opacity=".7"/></svg>
      <small class="ch-k">${esc(me.name)} • ${d.w.season}</small>
      <b class="ch-t">CAMPEÃO!</b>
      <p class="ch-n">${esc(M.trophy)}</p>
      <span class="ann-tap">Toque para continuar</span></div>`;
  $('#app').appendChild(box);
  let done = false;
  const close = ()=>{ if(done) return; done = true; box.classList.add('out'); setTimeout(()=>{ box.remove(); then && then(); }, 300); };
  box.onclick = close; setTimeout(close, 7000);
}
SCREENS.matchEnd = () => {
  const d = draft, M = MATCH;
  if(VIEW){ VIEW.destroy(); VIEW = null; M.view = null; }
  if(!M.saved){ const n0 = (d.w.trophies||[]).length; commitMatch(d, M); const t = (d.w.trophies||[]).slice(n0); if(t.length) M.trophy = t[t.length-1].name; }
  const me = myTeam(d), fx = {home:M.home, opp:M.opp};
  const H = M.home?me:M.opp, A = M.home?M.opp:me;
  const myG = M.home?M.sc[0]:M.sc[1], opG = M.home?M.sc[1]:M.sc[0];
  const penWin = M.pen ? (M.home ? M.pen[0]>M.pen[1] : M.pen[1]>M.pen[0]) : null;
  const verdict = myG>opG?'VITÓRIA':myG<opG?'DERROTA':M.pen?(penWin?'CLASSIFICADO NOS PÊNALTIS':'ELIMINADO NOS PÊNALTIS'):'EMPATE';
  let body = '';
  if(d.mode==='treinador'){
    const rows = Object.entries(M.ratings).map(([id,r])=>({p:pById(d,id)||{name:'?',pos:'-',ovr:0},r})).sort((a,b)=>bySquadOrder(a.p,b.p));
    body = `<div class="sec-title">NOTAS DO TIME</div><p class="hint" style="margin:-4px 0 8px">Toque num jogador para ver os números dele no jogo.</p>${rows.map(x=>`<button class="prow rrow" data-rid="${x.p.id}">${posBadge(x.p.pos)}<div class="pi"><b>${esc(x.p.name)} ${M.goalsBy[x.p.id]?icon('ball','inj').repeat(M.goalsBy[x.p.id]):''}</b><small>${esc(playedRole(M, x.p))}${M.pst&&M.pst[x.p.id]?` • ${Math.round(M.pst[x.p.id].min)} min`:''}</small></div><div class="ovr ${x.r>=6.5?'hi':x.r<4.5?'lo':''}">${x.r.toFixed(1).replace('.',',')}</div></button>`).join('')}
      ${d.w.lastTicket?`<p class="hint">${icon('ticket')} Bilheteria: ${moneyM(d.w.lastTicket)}</p>`:''}`;
  } else {
    body = `<div class="card" style="text-align:center"><div class="muted" style="font-weight:800;letter-spacing:1px;font-size:13px">SUA NOTA</div><div class="nota">${M.nota.toFixed(1).replace('.',',')}</div>
      <div class="kpis"><div><small>Gols</small><b>${M.goals}</b></div><div><small>Assist.</small><b>${M.assists}</b></div><div><small>Pontos</small><b>+${M.ptsGained}</b></div></div></div>
      <div class="sec-title">SUAS DECISÕES</div>${M.decisions.length?M.decisions.map(x=>`<div class="ev ${x.ok?'me':'muted'}"><span class="eic">${icon(x.ok?'circle-check':'circle-x')}</span><p>${x.text}</p></div>`).join(''):'<p class="empty">Você não participou de lances decisivos.</p>'}`;
  }
  return {
    title:'Resumo', noBack:true, cls:'gridlist',
    html:`<div class="verdict ${myG>opG?'w':myG<opG?'l':'d'}">${verdict}</div>
      <div class="board"><div class="bt">${crest(H,46)}<b>${esc(H.short)}</b></div><div class="bs"><div class="sc">${M.sc[0]} - ${M.sc[1]}</div>${M.pen?`<div class="mn">Pênaltis ${M.pen[0]} x ${M.pen[1]}</div>`:''}</div><div class="bt">${crest(A,46)}<b>${esc(A.short)}</b></div></div>
      <div class="mcomp2">${icon(COMP_ICON[M.comp]||'shield')} ${esc(M.compName)} • ${esc(M.label)}</div>
      ${body}`,
    footer:`<button class="btn-next" id="ok" style="width:100%">Continuar ›</button>`,
    mount(){
      $$('.rrow').forEach(b=>b.onclick=()=>matchPlayerSheet(d, M, b.dataset.rid));
      if(M.trophy && !M.partied){ M.partied = true; championParty(d, M); }
      $('#ok').onclick=()=>{ LAST_M = M; MATCH=null; go('roundRes', true); };   // depois das notas: rodada e tabela
    }
  };
};
function commitMatch(d, M){
  M.saved = true;
  const myG = M.home?M.sc[0]:M.sc[1], opG = M.home?M.sc[1]:M.sc[0];
  const resAdj = myG>opG?0.5:myG<opG?-0.5:0;
  if(d.mode==='treinador'){
    M.played.forEach(id=>{ const p = pById(d,id); if(!p) return;
      const def = ['GOL','ZAG','LD','LE'].includes(p.pos) ? -0.25*opG + (opG===0?0.6:0) : 0;
      const live = M.pst && M.pst[id] && M.pst[id].min ? liveRating(M.pst[id], (M.roleOf&&M.roleOf[id]) || slotRole(M,id) || p.pos) : null;
      const r = live!=null ? clamp(live + resAdj*.6 - (M.sentOff && M.sentOff.has(id) ? 1.5 : 0), 1, 10)
        : clamp(BASE_RATING + resAdj + rnd(-.6,.9) + (M.goalsBy[id]||0)*1.0 + def - (M.sentOff && M.sentOff.has(id) ? 1.5 : 0), 1, 10);
      M.ratings[id] = Math.round(r*10)/10; p.apps++; p.rsum += r; p.goals += (M.goalsBy[id]||0);
      p.fh = (p.fh || []).concat(M.ratings[id]).slice(-5);   // fase: as últimas notas
      p.energy = M.E[id];
      if(M.E[id] < 60) M.ratings[id] = Math.round(clamp(M.ratings[id] - (60-M.E[id])/30, 1, 10)*10)/10;   // cansado rende menos
    });
    squadSeasonStats(d, M); pStatTick(d, M);
    const ex = {played:[...M.played], goals:M.goalLog, others:M.others};
    M.pen = needPen(M, myG, opG) ? (M.home ? penalties(myTeam(d).str+2, M.opp.str) : penalties(M.opp.str+2, myTeam(d).str)) : null;
    if(M.comp==='est') finishEst(d, M, M.sc.slice(), M.pen, ex);
    else if(M.cup) finishCupMatch(d, M, M.sc.slice(), M.pen, ex);
    else finishRound(d, M.sc.slice(), ex);
    applyDiscipline(d, M);
    payBonuses(d, M);
    checkFired(d);
    news(d, myG>opG?'circle-check':myG<opG?'circle-x':'circle-dashed', `${myTeam(d).name} ${myG} x ${opG} ${M.opp.name} (${M.compName}, ${M.label.toLowerCase()})${M.pen?` — pênaltis ${M.pen[0]} x ${M.pen[1]}`:''}.`);
  } else {
    const w = d.w, played = M.decisions.length>0 || M.enter===0;
    const nota = clamp(6.0 + M.delta + resAdj*0.6 + rnd(-.2,.2), 3, 10);
    M.nota = Math.round(nota*10)/10;
    M.ptsGained = (M.nota>=8.5?4:M.nota>=7.5?3:M.nota>=6.5?2:1) + M.goals;
    w.me.pts += M.ptsGained;
    if(played){ w.stats.j++; w.stats.g += M.goals; w.stats.a += M.assists; w.stats.ns += M.nota; }
    w.me.fame = clamp(w.me.fame + (M.nota-6)*1.2 + M.goals*1.5 + M.assists*0.8, 0, 100);
    w.me.trust = clamp(w.me.trust + (M.nota-6.4)*7, 0, 100);
    if(M.cup){ M.pen = needPen(M, myG, opG) ? penalties(50,50) : null; finishCupMatch(d, M, M.sc.slice(), M.pen, {goals:M.goalLog, others:M.others}); }
    else finishRound(d, M.sc.slice(), {goals:M.goalLog, others:M.others});
    const t = myTeam(d);
    news(d, myG>opG?'circle-check':myG<opG?'circle-x':'circle-dashed', `${t.name} ${myG} x ${opG} ${M.opp.name}. Nota de ${d.profile.name}: ${M.nota.toFixed(1).replace('.',',')}${M.goals?`, com ${M.goals} gol(s)`:''}.`);
    if(M.nota>=8.5) news(d,'flame',`Imprensa exalta ${d.profile.name}: "atuação de gala".`);
    if(M.goals>=2) news(d,'sparkles',`${d.profile.name} decide a partida com ${M.goals} gols!`);
    const st = meStatus(d); if(st!==w.lastStatus){ if(w.lastStatus) news(d, st==='Titular'?'arrow-up':'arrow-down', st==='Titular'?`${d.profile.name} ganha a vaga de titular!`:`${d.profile.name} perde espaço e vai para o banco.`); w.lastStatus = st; }
    save();
  }
}

/* ---------------- PRÊMIOS ---------------- */
function evalAwards(d){
  const w = d.w, s = w.stats, t = myTeam(d), rounds = w.league.fixtures.length;
  const avg = s.j ? s.ns/s.j : 0, pro = d.level==='principal', half = s.j >= Math.ceil(rounds*w.round/rounds/2) && s.j>=1;
  const enough = s.j >= Math.max(1, Math.floor(w.round/2));
  const score = avg*10 + s.g*1.2 + s.a*0.8 + w.me.fame*0.3 + t.rep*2;
  w.rivalTop = w.rivalTop || randi(Math.round(rounds*.45), Math.round(rounds*.85));
  const rivalGoals = Math.round(w.rivalTop * Math.max(w.round,1)/rounds);
  const R = (ok, thr, val, step) => ok ? {ok:true, rank:1} : {ok:false, rank: clamp(Math.round(2 + (thr-val)/step), 2, 50)};
  const out = {};
  out.liga = R(enough && avg>=7.3, 7.3, avg, .12);
  out.artilheiro = R(s.g > rivalGoals && s.g>0, rivalGoals+1, s.g, 1);
  out.revelacao = d.profile.age<=21 ? R(enough && avg>=7.0, 7.0, avg, .12) : {na:'Só até 21 anos'};
  out.prata = (pro && t.cc==='br') ? R(enough && avg>=7.2, 7.2, avg, .1) : {na:'Precisa jogar o Brasileirão profissional'};
  out.america = (pro && CC_REG[t.cc]==='am' || pro && t.cc==='br') ? R(score>=110, 110, score, 5) : {na:'Precisa jogar nas Américas (profissional)'};
  out.europa = (pro && CC_REG[t.cc]==='eu') ? R(score>=115, 115, score, 5) : {na:'Precisa jogar na Europa (profissional)'};
  out.mundo = pro ? R(score>=125 && w.me.fame>=60, 125, Math.min(score, w.me.fame>=60?score:score-15), 5) : {na:'Precisa estar no profissional'};
  return out;
}

/* ---------------- FIM DE TEMPORADA ---------------- */
SCREENS.seasonEnd = () => {
  const d = draft, w = d.w;
  if(!w.endDone) seasonWrap(d);
  const E = w.endInfo;
  let body = '';
  if(d.mode==='treinador'){
    body = `<div class="card" style="text-align:center"><div class="bigic">${icon(E.pos===1?'trophy':E.pos<=3?'medal':'clipboard-list')}</div>
      <div class="nota" style="font-size:72px">${E.pos}º</div><p class="muted">${esc(w.league.name)} • expectativa: ${E.exp}º</p></div>
      <div class="kpis card" style="margin-top:12px"><div><small>Premiação</small><b>${moneyM(E.prize)}</b></div><div><small>Bônus patroc.</small><b>${moneyM(E.bonus)}</b></div><div><small>Diretoria</small><b>${E.board>=0?'+':''}${E.board}</b></div></div>
      ${E.lines.map(l=>`<div class="news"><span class="ni">${icon(l[0])}</span><div><p>${l[1]}</p></div></div>`).join('')}`;
  } else {
    body = `<div class="kpis card"><div><small>Jogos</small><b>${E.j}</b></div><div><small>Gols</small><b>${E.g}</b></div><div><small>Assist.</small><b>${E.a}</b></div><div><small>Média</small><b>${E.avg}</b></div></div>
      <div class="sec-title">PRÊMIOS DA TEMPORADA</div>
      ${E.won.length?E.won.map(a=>`<div class="trophy">${icon(a.icon)}<b>${a.name}</b></div>`).join(''):'<p class="empty">Nenhum prêmio desta vez. Ano que vem é seu!</p>'}
      ${E.lines.map(l=>`<div class="news"><span class="ni">${icon(l[0])}</span><div><p>${l[1]}</p></div></div>`).join('')}
      ${w.offers.length?`<div class="sec-title">PROPOSTAS DE TRANSFERÊNCIA</div>${w.offers.map(o=>{ const c=club(o.club); return `<div class="card offer" style="margin-bottom:10px">${crest(c,44)}<div style="flex:1"><b>${esc(c.name)}</b><div class="muted">${c.league} • ${o.level==='base'?'Sub-20':'Profissional'}</div><div class="muted">Salário ${moneyK(o.salary)}/mês</div></div><button class="mini ok ${w.chosen===o.club?'sel':''}" data-of="${o.club}">${w.chosen===o.club?'Escolhido ✓':'Aceitar'}</button></div>`; }).join('')}
        <p class="hint">Se não aceitar nenhuma, você continua no ${esc(myTeam(d).name)}.</p>`:''}`;
  }
  return {
    title:`Temporada ${w.season}`, noBack:true, cls:'gridlist',
    html: `<div class="verdict d">FIM DE TEMPORADA</div>` + body,
    footer:`<button class="btn-next" id="ns" style="width:100%">Iniciar temporada ${w.season+1} ›</button>`,
    mount(){
      $$('[data-of]').forEach(b=>b.onclick=()=>{ w.chosen = w.chosen===b.dataset.of ? null : b.dataset.of; save(); refresh(); });
      $('#ns').onclick=()=>{
        if(d.mode==='treinador' && w.fired){ save(); resetTo(['home','modeMenu','fired']); return; }
        if(d.mode==='treinador' && w.nextClub){ switchClub(d, w.nextClub); save(); resetTo(['home','modeMenu','hub']); toast(`Bem-vindo ao ${myTeam(d).name}!`); return; }
        newSeason(d); save(); resetTo(['home','modeMenu','hub']); toast(`Temporada ${d.w.season} começou!`); };
    }
  };
};
function seasonWrap(d){
  const w = d.w; w.endDone = true; const lines = [];
  finishWorldSeason(d); recordChampions(d);
  if(d.mode==='treinador'){
    const pos = myPos(d), exp = expectedPos(d);
    const prize = (w.league.teams.length+1-pos)*myTeam(d).rep*0.22*(pos===1 ? 2.2 : pos===2 ? 1.5 : pos<=4 ? 1.2 : 1)*(d.level==='base'?.15:1);   // campeão e vice ganham bem mais
    let bonus = 0;
    w.sponsors.forEach(s=>{ const g = goalProgress(d,s.goal); if(g.ok){ bonus += s.goal.bonus; lines.push(['target',`Meta do ${s.brand} cumprida: +${moneyM(s.goal.bonus)}.`]); } else lines.push(['circle-dashed',`Meta do ${s.brand} não cumprida.`]); });
    let board = clamp((exp-pos)*3, -15, 15);
    w.money += prize + bonus; addTransfer(d, prize); w.prizeCarry = prize; w.meters.diretoria = clamp(w.meters.diretoria + board, 0, 100);
    lines.push(['coins', `Premiação da liga (${pos}º): ${moneyM(prize)} — vai para a verba de transferências.`]);
    board += careerSeasonEnd(d, lines);
    (w.trophies||[]).filter(x=>x.season===w.season).forEach(x=>lines.unshift(['trophy',`Título: ${x.name}`]));
    if(w.meters.diretoria<20 && !w.fired) lines.push(['circle-alert','A diretoria está muito insatisfeita. Melhore na próxima temporada.']);
    if(w.nextClub) lines.push(['briefcase',`Você assume o ${club(w.nextClub).name} na próxima temporada.`]);
    pSeasonClose(d);
    w.history.push({season:w.season, pos, league:w.league.name, club:d.clubId, level:d.level,
      copa: natCupOf(d) ? cupStage(d, natCupOf(d)) : '—', cont: contCupOf(d) ? `${contCupOf(d).name.replace('Copa ','')}: ${cupStage(d, contCupOf(d))}` : '—', league:w.league.name});
    w.endInfo = {pos, exp, prize, bonus, board, lines};
    news(d,'flag',`Fim da temporada ${w.season}: ${pos}º lugar.`);
  } else {
    const s = w.stats, avg = s.j ? s.ns/s.j : 0;
    if(!(w.awardsDone && w.awardsDone.awards && w.awardsDone.gala)){ const aw = evalAwards(d); Object.entries(aw).forEach(([id,r])=>{ if(r.ok) grantAward(d,id); }); }
    const won = w.awards.filter(a=>a.season===w.season).map(a=>AWARDS.find(x=>x.id===a.id));
    (w.trophies||[]).filter(x=>x.season===w.season).forEach(x=>lines.unshift(['trophy',`Título: ${x.name}`]));
    w.sponsors.forEach(sp=>{ const g = goalProgress(d,sp.goal); if(g.ok){ w.me.money += sp.goal.bonus; lines.push(['target',`Meta da ${sp.brand} cumprida: +${moneyK(sp.goal.bonus)}.`]); } });
    const pos = myPos(d);
    w.history.push({season:w.season, club:d.clubId, level:d.level, j:s.j, g:s.g, a:s.a, avg:Math.round(avg*10)/10, pos});
    // propostas
    const cur = myTeam(d); w.offers = []; w.chosen = null;
    const nOff = avg>=7.4||w.me.fame>=40 ? 3 : avg>=6.9||w.me.fame>=20 ? 2 : avg>=6.5 ? 1 : 0;
    const pool = shuffle(CLUBS.filter(c=>c.id!==d.clubId && c.rep >= Math.min(5, cur.rep - (d.level==='base'?2:0))));
    pool.slice(0,nOff).forEach(c=>{ const lvl = meOvr(d) >= 52+c.rep*6-8 || d.profile.age>=19 ? 'principal' : 'base';
      w.offers.push({club:c.id, level:lvl, salary: lvl==='base' ? 2+c.rep : 10 + c.rep*12 + Math.max(0,meOvr(d)-50)*1.5}); });
    if(d.level==='base' && (meOvr(d)>=58 || d.profile.age>=19)) lines.push(['arrow-up',`O ${cur.name} vai promover você ao time profissional!`]);
    w.endInfo = {j:s.j, g:s.g, a:s.a, avg: avg.toFixed(1).replace('.',','), won, lines};
  }
  save();
}
function newSeason(d){
  const w = d.w;
  d.profile.age++;
  w.sponsors.forEach(s=>s.seasons--);
  w.sponsors.filter(s=>s.seasons<=0).forEach(s=>news(d,'file-text',`Contrato com ${s.brand} chegou ao fim.`));
  w.sponsors = w.sponsors.filter(s=>s.seasons>0);
  let rebuild = false;
  if(d.mode==='treinador'){
    w.squad.forEach(p=>{ p.age++;
      if(p.age<=23) setOvr(p, Math.min(p.pot, p.ovr + randi(1,4)));
      else if(p.age>=29){ const drop = ageAttrs(p); if(drop>=3) news(d,'trending-down',`${p.name} (${p.age} anos) sente a idade: perdeu ${drop} de geral, principalmente no físico.`); }
      else setOvr(p, clamp(p.ovr + randi(-1,1), 35, p.pot));
      p.energy = 100; p.inj = 0; });
    const retire = w.squad.filter(p=>p.age>=35 && Math.random()<.6);
    retire.forEach(p=>news(d,'hand',`${p.name} se aposenta aos ${p.age} anos.`));
    w.squad = w.squad.filter(p=>!retire.includes(p));
    w.youth.forEach(p=>{ p.age++; setOvr(p, Math.min(p.pot, p.ovr + randi(2,6))); });
    w.youth.filter(p=>p.age>=19).forEach(p=>{ w.youth = w.youth.filter(x=>x!==p); if(w.squad.length<32){ delete p.potLo; delete p.potHi; w.squad.push(p); news(d,'sprout',`${p.name} sobe da base para o profissional.`); } });
    const cc = myTeam(d).cc||'br'; for(let i=0;i<3;i++) w.youth.push(genYouth(cc));
    w.press = {pending:false, ctx:'general'};
    careerNewSeason(d);
    fixLineup(d);
  } else {
    const cur = myTeam(d);
    if(w.chosen){
      const o = w.offers.find(x=>x.club===w.chosen); const c = club(o.club);
      news(d,'plane',`${d.profile.name} deixa o ${cur.name} e assina com o ${c.name}!`);
      d.clubId = c.id; d.level = o.level; w.me.salary = Math.round(o.salary); w.me.trust = 50; rebuild = true;
    } else if(d.level==='base' && (meOvr(d)>=58 || d.profile.age>=20)){
      d.level = 'principal'; w.me.salary = playerSalary(d); w.me.trust = 45; rebuild = true;
      news(d,'arrow-up',`${d.profile.name} é promovido ao profissional do ${cur.name}.`);
    }
    w.stats = {j:0,g:0,a:0,ns:0}; w.offers = []; w.chosen = null; w.rivalTop = null; w.lastStatus = null;
    refreshPlayerSponsorOffers(d);
  }
  const lvl0 = w.lvl || 'principal';
  worldNewSeason(d);
  w.season++; w.round = 0; w.endDone = false; w.endInfo = null;
  if(rebuild){
    const k = Object.keys(w.leagues).find(k=>w.leagues[k].teams.some(t=>t.id===d.clubId));
    if(k && d.level==='principal' && Object.keys(w.leagues).length>1) w.lk = k; else buildWorld(d);
  }
  w.lvl = d.level;
  setupSeason(d);
  if(d.mode==='treinador'){ refreshClubSponsorOffers(d); refreshMarket(d); }
  news(d,'calendar-days',`Começa a temporada ${w.season} da ${w.league.name}.`);
}
