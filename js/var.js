/* =========================================================
   VAR: painel com o árbitro diante do monitor revendo o lance
   (impedimento no gol, ou cor do cartão) e depois a decisão.
   ========================================================= */
Object.assign(ICONS, {"monitor": "<rect width=\"20\" height=\"14\" x=\"2\" y=\"3\" rx=\"2\" /> <line x1=\"8\" x2=\"16\" y1=\"21\" y2=\"21\" /> <line x1=\"12\" x2=\"12\" y1=\"17\" y2=\"21\" />"});

/* replay no monitor: linhas de impedimento (gol) ou o choque em câmera lenta (cartão) */
function varScreenSVG(V, cA, cD){
  if(V.kind==='goal'){
    const off = V.off, ay = off ? 34 : 46, dy = 41;     // atacante à frente (y menor) = impedido
    return `<svg viewBox="0 0 120 80" class="var-svg">
      <rect width="120" height="80" fill="#1f6b38"/>${[0,1,2,3,4,5].map(i=>`<rect x="0" y="${i*16}" width="120" height="8" fill="#237541"/>`).join('')}
      <rect x="30" y="-1" width="60" height="22" fill="none" stroke="#fff" stroke-width="1"/><rect x="48" y="-1" width="24" height="8" fill="none" stroke="#fff" stroke-width="1"/>
      <g class="var-play">
        <circle cx="38" cy="${dy}" r="4.2" fill="${cD}" stroke="#0a1d13" stroke-width="1"/>
        <circle cx="72" cy="${dy+9}" r="4.2" fill="${cD}" stroke="#0a1d13" stroke-width="1"/>
        <circle cx="58" cy="${ay}" r="4.2" fill="${cA}" stroke="#fff" stroke-width="1.2"/>
        <circle cx="86" cy="62" r="4.2" fill="${cA}" stroke="#0a1d13" stroke-width="1"/>
        <line class="var-pass" x1="86" y1="62" x2="58" y2="${ay}" stroke="#fff" stroke-dasharray="2 2" stroke-width="1"/>
      </g>
      <line class="var-l d" x1="0" y1="${dy}" x2="120" y2="${dy}" stroke="#4fb3ff" stroke-width="1.6"/>
      <line class="var-l a" x1="0" y1="${ay}" x2="120" y2="${ay}" stroke="#ff5a4a" stroke-width="1.6"/>
      <rect class="var-scan" x="0" y="0" width="120" height="3" fill="rgba(159,212,255,.5)"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 120 80" class="var-svg">
    <rect width="120" height="80" fill="#1f6b38"/>${[0,1,2,3,4,5].map(i=>`<rect x="0" y="${i*16}" width="120" height="8" fill="#237541"/>`).join('')}
    <g class="var-clash"><circle class="v-a" cx="52" cy="40" r="7" fill="${cA}" stroke="#0a1d13" stroke-width="1.2"/>
      <circle class="v-b" cx="70" cy="44" r="7" fill="${cD}" stroke="#0a1d13" stroke-width="1.2"/>
      <g class="var-boom"><path d="M61 30 l3 6 l6 -2 l-4 5 l5 4 l-7 0 l-1 6 l-3 -6 l-6 2 l4 -5 l-5 -4 l7 0 z" fill="#ffe38a" stroke="#0a1d13" stroke-width=".8"/></g></g>
    <text x="6" y="12" font-size="8" fill="#ffe38a" font-family="Barlow Condensed" font-weight="700">CÂMERA LENTA • 0.25x</text>
    <rect class="var-scan" x="0" y="0" width="120" height="3" fill="rgba(159,212,255,.5)"/>
  </svg>`;
}
function showVar(d, M, stage, V, mySide){
  const host = $('#m3d'); if(!host) return;
  let el = $('#varbox');
  if(stage==='start'){
    if(!el){ el = document.createElement('div'); el.id = 'varbox'; host.appendChild(el); }
    const me = myTeam(d), atkSide = V.kind==='goal' ? V.side : 1 - V.side;   // quem atacou (gol) / quem sofreu a falta (cartão)
    const teamOfSide = s => s===mySide ? me : M.opp;
    const cA = teamOfSide(atkSide).c1, cD = teamOfSide(1-atkSide).c1;
    const what = V.kind==='goal' ? `Possível impedimento no gol do ${esc(teamOfSide(V.side).short)}` : V.from==='r' ? `Revisão do cartão vermelho para ${esc(V.F.name)}` : `Possível vermelho direto para ${esc(V.F.name)}`;
    el.className = 'varbox show';
    el.innerHTML = `<div class="var-h"><span class="var-tag">${icon('monitor')} VAR</span><div><small>Checagem em andamento</small><b>${what}</b></div></div>
      <div class="var-scene">
        <div class="var-mon"><div class="var-screen">${varScreenSVG(V, cA, cD)}</div><i class="var-stand"></i></div>
        <div class="var-ref"><svg viewBox="0 0 60 90"><circle cx="30" cy="14" r="9" fill="#e7b98f" stroke="#0a1d13" stroke-width="1.5"/>
          <path d="M16 30 q14 -8 28 0 l3 30 h-34 z" fill="#111" stroke="#0a1d13" stroke-width="1.5"/><rect x="25" y="30" width="10" height="5" fill="#f5c518"/>
          <g class="arm l"><path d="M18 33 l-8 22" stroke="#111" stroke-width="6" stroke-linecap="round"/></g><g class="arm r"><path d="M42 33 l8 22" stroke="#111" stroke-width="6" stroke-linecap="round"/></g>
          <path d="M20 60 v24 M40 60 v24" stroke="#1d2a22" stroke-width="7" stroke-linecap="round"/></svg><small>Árbitro no monitor</small></div>
      </div>
      <div class="var-dots"><i></i><i></i><i></i><span>analisando o lance</span></div>
      <div class="var-dec"></div>`;
    return;
  }
  if(stage==='decide' && el){
    let txt, cls, sub;
    if(V.kind==='goal'){ const ok = V.result==='goal'; cls = ok ? 'ok' : 'no'; txt = ok ? 'GOL CONFIRMADO' : 'GOL ANULADO'; sub = ok ? 'Posição legal no momento do passe' : 'Impedimento no início da jogada'; }
    else { const red = V.result==='r' || V.result==='2y', changed = (red ? 'r' : 'y') !== V.from;
      cls = red ? 'red' : 'yel'; txt = changed ? (red ? 'REVISADO: VERMELHO' : 'REVISADO: AMARELO') : (red ? 'VERMELHO MANTIDO' : 'AMARELO MANTIDO');
      sub = changed ? (red ? 'Entrada com força excessiva' : 'Sem intensidade para expulsão') : 'Decisão de campo confirmada'; }
    el.classList.add('decide');
    el.querySelector('.var-dots').innerHTML = `<span>decisão</span>`;
    el.querySelector('.var-dec').innerHTML = `<div class="var-stamp ${cls}"><b>${txt}</b><small>${sub}</small></div>`;
    clearTimeout(el._t); el._t = setTimeout(()=>{ el.classList.remove('show'); el.classList.add('out'); setTimeout(()=>el.remove(), 400); }, 2100);
  }
}
