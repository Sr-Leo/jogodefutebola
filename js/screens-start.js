/* =========================================================
   TELAS INICIAIS: modo, criação, visual, clube
   ========================================================= */
function newDraft(mode){
  return {
    mode,
    profile:{ name:'', nat:'BR', age: mode==='jogador'?17:38, style:null, pos: 'ATA', foot:'Direito' },
    cfg: mode==='treinador' ? {...DEFAULT_CFG} : undefined,
    look:{ skin:SKINS[2], hair:'curto', hairColor:HAIR_COLORS[0], beard: mode==='treinador'?'cavanhaque':'nenhuma',
           outfit:'terno', glasses:'nao', number:10 },
    level:'base', clubId:null, start:null, nota:null
  };
}


Object.assign(SCREENS, {

  /* 1. Escolha de modo */
  home(){
    return {
      title:'', noBack:true,
      html:`
        <div class="hero"><h1>FUTEBOL <br><span>CARREIRA</span></h1><p>Escolha como você quer viver o futebol</p></div>
        <div class="bigs">
          <button class="big coach" data-mode="treinador"><div class="ico">${icon('clipboard-list')}</div><div class="lbl">MODO<br>TREINADOR</div><div class="sub">Comande um clube, monte o elenco e faça história no banco.</div></button>
          <button class="big player" data-mode="jogador"><div class="ico">${icon('shirt')}</div><div class="lbl">MODO<br>JOGADOR</div><div class="sub">Crie seu craque aos 17 anos e chegue ao topo do mundo.</div></button>
        </div>
        <div class="bkrow"><button class="bkbtn" id="visbtn">${icon('sparkles')} Visual</button><button class="bkbtn" id="bkbtn">${icon('save')} Backup da carreira</button></div>
        <small class="ver">versão ${APP_VERSION}</small>`,
      mount(){
        document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{ draft=newDraft(b.dataset.mode); go('modeMenu'); });
        $('#bkbtn').onclick = backupSheet; $('#visbtn').onclick = visualSheet;
      }
    };
  },

  /* 2. Novo jogo / continuar */
  modeMenu(){
    const isCoach = draft.mode==='treinador';
    const sv = saves[draft.mode];
    const svInfo = sv ? `${esc(sv.profile.name)} • ${esc(club(sv.clubId).name)}` : 'Nenhuma carreira salva';
    return {
      title: isCoach ? 'Modo Treinador' : 'Modo Jogador',
      html:`
        <div class="bigs" style="margin-top:8px">
          <button class="big new" id="bNew"><div class="ico">${icon('circle-plus')}</div><div class="lbl">NOVO<br>JOGO</div><div class="sub">${isCoach?'Crie seu treinador e escolha seu primeiro clube.':'Crie seu jogador e comece a sua jornada.'}</div></button>
          <button class="big cont ${sv?'':'disabled'}" id="bCont"><div class="ico">${icon('save')}</div><div class="lbl">CONTINUAR<br>CARREIRA</div><div class="sub">${svInfo}</div></button>
        </div>`,
      mount(){
        $('#bNew').onclick = ()=>{ draft = newDraft(draft.mode); go('create'); };
        $('#bCont').onclick = ()=>{ if(!sv){ toast('Você ainda não tem carreira salva'); return; } draft = migrateSave(sv); if(!draft.w){ initWorld(draft); } draft.v = 3; save(); go('hub'); };
      }
    };
  },

  /* 3. Dados básicos */
  create(){
    const d = draft, p = d.profile, isCoach = d.mode==='treinador';
    const n = nation(p.nat);
    const styles = isCoach ? COACH_STYLES : PLAYER_STYLES;
    return {
      title: isCoach ? 'Seu treinador' : 'Seu jogador', cls:'formgrid',
      step:[1, 4],
      html:`
        <div class="field"><label>Nome</label>
          <input class="input" id="fName" maxlength="22" placeholder="${isCoach?'Ex.: Carlos Mendes':'Ex.: Lucas Silva'}" value="${esc(p.name)}" autocomplete="off"></div>
        <div class="field"><label>Nacionalidade</label>
          <button class="nat-btn" id="fNat"><span class="flag">${n[2]}</span>${n[1]}<span class="chev">▾</span></button></div>
        <div class="field"><label>Idade</label>
          ${isCoach
            ? `<div class="stepper"><button id="aMinus">−</button><div class="val" id="aVal">${p.age} anos</div><button id="aPlus">+</button></div>`
            : `<div class="stepper locked"><div class="val">${icon('lock')} 17 anos</div></div><div class="hint">Todo jogador começa a carreira aos 17 anos.</div>`}
        </div>
        ${!isCoach ? `
        <div class="field"><label>Posição</label>
          <div class="chips" id="fPos">${POSITIONS.map(([k,v])=>`<button class="chip pos ${p.pos===k?'sel':''}" data-v="${k}"><b>${k}</b><small>${v}</small></button>`).join('')}</div></div>
        <div class="field"><label>Pé preferido</label>
          <div class="chips" id="fFoot">${FEET.map(f=>`<button class="chip ${p.foot===f?'sel':''}" data-v="${f}">${f}</button>`).join('')}</div></div>` : ''}
        <div class="field"><label>Estilo de jogo</label>
          <div class="opts" id="fStyle">${styles.map(s=>`<button class="opt ${p.style===s.id?'sel':''}" data-v="${s.id}"><span class="oi">${icon(s.icon)}</span><b>${s.name}</b><small>${s.desc}</small></button>`).join('')}</div></div>`,
      footer:`<button class="btn-next" id="next" disabled>Próximo ›</button>`,
      mount(){
        const valid = ()=>{ $('#next').disabled = !(p.name.trim().length>=2 && p.style); };
        $('#fName').oninput = e=>{ p.name = e.target.value; valid(); };
        $('#fNat').onclick = ()=> openNationSheet();
        if(isCoach){
          const upd=()=>$('#aVal').textContent=p.age+' anos';
          $('#aMinus').onclick=()=>{ p.age=Math.max(28,p.age-1); upd(); };
          $('#aPlus').onclick=()=>{ p.age=Math.min(75,p.age+1); upd(); };
        } else {
          bindChips('#fPos', v=>p.pos=v);
          bindChips('#fFoot', v=>p.foot=v);
        }
        document.querySelectorAll('#fStyle .opt').forEach(b=>b.onclick=()=>{
          p.style=b.dataset.v; document.querySelectorAll('#fStyle .opt').forEach(x=>x.classList.toggle('sel',x===b)); valid();
        });
        $('#next').onclick = ()=> go('look');
        valid();
      }
    };
  },

  /* 4. Personalização */
  look(){
    const d = draft, L = d.look, isCoach = d.mode==='treinador';
    d._lt = d._lt || 'rosto';
    const swatches = (id, arr, cur) => `<div class="chips keep swrow" id="${id}">${arr.map(c=>`<button class="sw ${c===cur?'sel':''}" data-v="${c}" style="background:${c}"></button>`).join('')}</div>`;
    const opts = (id, arr, cur) => `<div class="chips keep optg" id="${id}">${arr.map(([k,v])=>`<button class="chip ${k===cur?'sel':''}" data-v="${k}">${v}</button>`).join('')}</div>`;
    const grp = (title, body) => `<div class="lkg"><div class="lkt">${title}</div>${body}</div>`;
    const tabs = [['rosto','smile','Rosto'],['cabelo','sparkles','Cabelo'],['roupa','shirt', isCoach ? 'Roupa' : 'Camisa']];
    return {
      title:'Visual', cls:'lookgrid lk2',
      step:[2, 4],
      html:`
        <div class="preview"><div class="stage" id="pv">${avatar(L,d.mode)}</div><button class="random" id="rnd" aria-label="Aleatório">${icon('dices')}</button></div>
        <div class="seg s3 lktabs" id="lkt">${tabs.map(([k,ic,n])=>`<button data-t="${k}" class="${d._lt===k?'sel':''}">${icon(ic)} <span>${n}</span></button>`).join('')}</div>
        <div class="lkp card" data-p="rosto" ${d._lt!=='rosto'?'hidden':''}>
          ${grp('Tom de pele', swatches('lSkin',SKINS,L.skin))}
          ${grp('Barba', opts('lBeard',BEARDS,L.beard))}
          ${isCoach ? grp('Óculos', opts('lGl',GLASSES,L.glasses)) : ''}
        </div>
        <div class="lkp card" data-p="cabelo" ${d._lt!=='cabelo'?'hidden':''}>
          ${grp('Estilo', opts('lHair',HAIRS,L.hair))}
          ${grp('Cor', swatches('lHc',HAIR_COLORS,L.hairColor))}
        </div>
        <div class="lkp card" data-p="roupa" ${d._lt!=='roupa'?'hidden':''}>
          ${isCoach ? grp('Roupa à beira do campo', opts('lOut',OUTFITS,L.outfit))
            : grp('Número da camisa', `<div class="stepper"><button id="nMinus">−</button><div class="val" id="nVal">${L.number}</div><button id="nPlus">+</button></div>`)}
        </div>`,
      footer:`<button class="btn-next" id="next">Próximo ›</button>`,
      mount(){
        const redraw = ()=> $('#pv').innerHTML = avatar(L,d.mode);
        $$('#lkt [data-t]').forEach(b=>b.onclick=()=>{ d._lt = b.dataset.t; $$('#lkt [data-t]').forEach(x=>x.classList.toggle('sel', x===b)); $$('.lkp').forEach(p=>p.hidden = p.dataset.p!==d._lt); });
        const bindSw = (id,key)=> document.querySelectorAll(id+' .sw').forEach(b=>b.onclick=()=>{ L[key]=b.dataset.v; document.querySelectorAll(id+' .sw').forEach(x=>x.classList.toggle('sel',x===b)); redraw(); });
        bindSw('#lSkin','skin'); bindSw('#lHc','hairColor');
        bindChips('#lHair', v=>{L.hair=v; redraw();});
        bindChips('#lBeard', v=>{L.beard=v; redraw();});
        if(isCoach){ bindChips('#lOut', v=>{L.outfit=v; redraw();}); bindChips('#lGl', v=>{L.glasses=v; redraw();}); }
        else {
          const upd=()=>{ $('#nVal').textContent=L.number; redraw(); };
          $('#nMinus').onclick=()=>{ L.number = L.number<=1?99:L.number-1; upd(); };
          $('#nPlus').onclick=()=>{ L.number = L.number>=99?1:L.number+1; upd(); };
        }
        $('#rnd').onclick = ()=>{
          L.skin=pick(SKINS); L.hair=pick(HAIRS)[0]; L.hairColor=pick(HAIR_COLORS); L.beard=pick(BEARDS)[0];
          if(isCoach){ L.outfit=pick(OUTFITS)[0]; L.glasses=pick(GLASSES)[0]; } else L.number=1+Math.floor(Math.random()*99);
          go('look', true);
        };
        $('#next').onclick = ()=> go(isCoach ? 'setup' : 'start');
      }
    };
  },

  /* 5 (jogador). Peneira ou escolha direta */
  start(){
    return {
      title:'Como começar?',
      step:[3,4],
      html:`
        <div class="bigs" style="margin-top:8px">
          <button class="big test" id="bTest"><span class="tag">RECOMENDADO</span><div class="ico">${icon('flag')}</div><div class="lbl">FAZER<br>PENEIRA</div><div class="sub">Mostre seu futebol num teste. Conforme sua nota, clubes vão te fazer propostas.</div></button>
          <button class="big pick" id="bPick"><div class="ico">${icon('handshake')}</div><div class="lbl">ESCOLHER<br>CLUBE</div><div class="sub">Vá direto para o clube que você quiser, na base ou no profissional.</div></button>
        </div>`,
      mount(){
        $('#bTest').onclick=()=>{ draft.start='peneira'; go('tryout'); };
        $('#bPick').onclick=()=>{ draft.start='direto'; go('clubs'); };
      }
    };
  },

  /* Peneira (simulada por enquanto) */
  tryout(){
    const d = draft;
    if(d.nota==null){
      return {
        title:'Peneira',
        step:[4,4],
        html:`
          <div class="card" style="text-align:center;padding:26px 18px">
            <div class="bigic">${icon('flag')}</div>
            <div class="sec-title" style="margin-top:6px">DIA DO TESTE</div>
            <p style="color:var(--muted);line-height:1.5">Aqui vai rodar a partida da peneira com a jogabilidade por toques e desenhos na tela.
            Enquanto ela não está pronta, o seu desempenho será <b style="color:var(--text)">simulado</b>.</p>
          </div>`,
        footer:`<button class="btn-next" id="go">Jogar teste ›</button>`,
        mount(){ $('#go').onclick=()=>{ d.nota = Math.round((5 + Math.random()*4.6)*10)/10; go('tryout', true); }; }
      };
    }
    const maxRep = d.nota>=9 ? 5 : d.nota>=8 ? 4 : d.nota>=7 ? 3 : 2;
    const pool = CLUBS.filter(c=>c.rep<=maxRep).sort(()=>Math.random()-.5).slice(0,3);
    d._offers = d._offers || pool.map(c=>c.id);
    const msg = d.nota>=8.5?'Atuação de gala! Os olheiros ficaram impressionados.':d.nota>=7?'Boa atuação! Alguns clubes se interessaram.':'Teste discreto, mas alguém viu potencial em você.';
    return {
      title:'Resultado',
      step:[4,4],
      html:`
        <div class="card" style="text-align:center"><div style="color:var(--muted);font-weight:800;letter-spacing:1px;font-size:13px">SUA NOTA</div>
          <div class="nota">${d.nota.toFixed(1)}</div><p style="color:var(--muted)">${msg}</p></div>
        <div class="sec-title">PROPOSTAS PARA A BASE</div>
        ${d._offers.map(id=>clubCard(club(id), d.clubId===id, 'Sub-20')).join('')}`,
      footer:`<button class="btn-next" id="next" ${d.clubId?'':'disabled'}>Assinar ›</button>`,
      mount(){
        bindClubCards(()=>{ $('#next').disabled=!draft.clubId; });
        $('#next').onclick = ()=>{ d.level='base'; finishCareer(); };
      }
    };
  },

  /* 5. Escolha do clube */
  clubs(){
    const d = draft, isCoach = d.mode==='treinador';
    d._reg = d._reg || 'br';
    const lks = Object.keys(LEAGUE_DEFS).filter(k=>d._reg==='all' || CC_REG[LEAGUE_DEFS[k].cc]===d._reg || (d._reg==='am' && ['ar','uy'].includes(LEAGUE_DEFS[k].cc)));
    if(!lks.includes(d._lg)) d._lg = lks[0];
    const list = CLUBS.filter(c=>c.league===(LEAGUE_DEFS[d._lg]||{}).tag).sort((a,b)=>b.rep-a.rep || a.name.localeCompare(b.name));
    const lvlLabel = d.level==='base' ? 'Sub-20' : 'Profissional';
    return {
      title:'Escolha o clube', cls:'gridlist',
      step: [4,4],
      html:`
        <div class="seg" id="seg">
          <button data-v="base" class="${d.level==='base'?'sel':''}">${icon('sprout')} Base (Sub-20)</button>
          <button data-v="principal" class="${d.level==='principal'?'sel':''}">${icon('trophy')} Principal</button>
        </div>
        <div class="chips" id="reg" style="margin-bottom:14px">
          ${[['br','Brasil'],['am','América do Sul'],['eu','Europa']].map(([k,v])=>`<button class="chip ${d._reg===k?'sel':''}" data-v="${k}">${v}</button>`).join('')}
        </div>
        <div class="chips" id="lgs" data-title="Escolher divisão" style="margin-bottom:12px">
          ${lks.map(k=>`<button class="chip ${d._lg===k?'sel':''}" data-v="${k}">${CC_FLAG[LEAGUE_DEFS[k].cc]||''} ${esc(LEAGUE_DEFS[k].name)}</button>`).join('')}
        </div>
        ${list.map(c=>clubCard(c, d.clubId===c.id, lvlLabel)).join('')}`,
      footer:`<button class="btn-next" id="next" ${d.clubId?'':'disabled'}>${isCoach?'Assinar':'Assinar'} ›</button>`,
      mount(){
        document.querySelectorAll('#seg button').forEach(b=>b.onclick=()=>{ d.level=b.dataset.v; go('clubs',true); });
        bindChips('#reg', v=>{ d._reg=v; d._lg=null; go('clubs',true); });
        bindChips('#lgs', v=>{ d._lg=v; go('clubs',true); });
        bindClubCards(()=>{ $('#next').disabled=!draft.clubId; });
        $('#next').onclick = finishCareer;
      }
    };
  }
});

/* =========================================================
   COMPONENTES COMPARTILHADOS
   ========================================================= */
function clubCard(c, sel, lvlLabel){
  const isCoach = draft.mode==='treinador';
  const extra = isCoach
    ? `<span class="pill">${icon('coins')} ${moneyM((draft.level==='base'?c.budget*0.08:c.budget)*diffOf(draft).money)}</span>`
    : `<span class="pill">${c.rep>=4?'Disputa difícil':c.rep===3?'Boa chance':'Titular provável'}</span>`;
  return `<button class="club ${sel?'sel':''}" data-id="${c.id}">
    ${crest(c,56)}
    <div class="info"><div class="nm">${c.flag} ${c.name}</div><div class="lg">${c.league} • ${lvlLabel}</div>
      <div class="meta"><span class="stars">${stars(c.rep)}</span>${extra}</div></div>
  </button>`;
}
function bindClubCards(after){
  document.querySelectorAll('.club').forEach(b=>b.onclick=()=>{
    draft.clubId=b.dataset.id; document.querySelectorAll('.club').forEach(x=>x.classList.toggle('sel',x===b)); after&&after();
  });
}
function openNationSheet(){
  const bg = document.createElement('div'); bg.className='sheet-bg';
  bg.innerHTML = `<div class="sheet"><h3>NACIONALIDADE</h3>${NATIONS.map(([k,v,f])=>`<button class="row ${draft.profile.nat===k?'sel':''}" data-v="${k}"><span class="flag">${f}</span>${v}</button>`).join('')}</div>`;
  bg.onclick = e=>{ if(e.target===bg) bg.remove(); };
  bg.querySelectorAll('.row').forEach(r=>r.onclick=()=>{
    draft.profile.nat=r.dataset.v; bg.remove();
    const n=nation(r.dataset.v); $('#fNat').innerHTML=`<span class="flag">${n[2]}</span>${n[1]}<span class="chev">▾</span>`;
  });
  $('#app').appendChild(bg);
}
function finishCareer(){
  const d = draft;
  delete d._reg; delete d._offers;
  d.createdAt = Date.now(); d.v = 3;
  initWorld(d);
  saves[d.mode] = d; save();
  stack = ['home','modeMenu','hub'];
  dir='in'; render();
  toast(`Contrato assinado com ${club(d.clubId).name}!`);
}
