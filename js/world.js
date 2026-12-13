/* =========================================================
   MUNDO: ligas, elencos, calendário, finanças, temporadas
   ========================================================= */

/* ---------- times ---------- */
function teamOf(d, id){
  if(d.w && d.w.leagues){ const t = teamIndex(d).get(id); if(t) return t; resetTeamIndex(); const t2 = teamIndex(d).get(id); if(t2) return t2; }
  return club(id);
}
function myTeam(d){ return teamOf(d, d.clubId); }
function baseStr(rep, level){ return Math.round(level==='base' ? 40+rep*4+rnd(-2,2) : 52+rep*6+rnd(-3,3)); }

function makeFiller(cc, rep, used){
  let name, tries=0;
  do { name = pick(FILLER_PATTERNS[cc]).replace('{c}', pick(FILLER_PLACES[cc])); } while(used.has(name) && ++tries<50);
  used.add(name);
  const core = name.split(' ').filter(w=>!/^(EC|FC|CD|UD|AC|US|SV|AS|Club|Real|Atlético|União|Sport|Sporting|Desportivo|Deportivo|Sportivo|Olympique|Stade|Virtus|Union|Town|Rovers|City|Athletic|04|da|del|de)$/.test(w)).join('');
  const short = (core || name).normalize('NFD').replace(/[^A-Za-z]/g,'').toUpperCase().slice(0,3);
  const cols = shuffle(TEAM_COLORS);
  return {id:'f'+(uid++).toString(36)+Math.random().toString(36).slice(2,5), name, short, flag:CC_FLAG[cc], cc, reg:CC_REG[cc], c1:cols[0], c2:cols[1], rep, filler:true};
}

/* turno e returno (método do círculo) */
function roundRobin(ids){
  const n = ids.length, arr = ids.slice(), rounds = [];
  for(let r=0;r<n-1;r++){
    const games=[];
    for(let i=0;i<n/2;i++){ const a=arr[i], b=arr[n-1-i]; games.push(r%2===0 ? [a,b] : [b,a]); }
    rounds.push(games);
    arr.splice(1,0,arr.pop());
  }
  return rounds.concat(rounds.map(g=>g.map(([a,b])=>[b,a])));
}
function myFixture(d, r = d.w.round){
  const games = d.w.league.fixtures[r]; if(!games) return null;
  const i = games.findIndex(g=>g.includes(d.clubId));
  const g = games[i]; const home = g[0]===d.clubId;
  return {i, home, opp: teamOf(d, home?g[1]:g[0]), g};
}
function standings(d){ return standingsOf(d.w.league); }
const myPos = d => standings(d).findIndex(r=>r.t.id===d.clubId)+1;
function expectedPos(d){ return [...d.w.league.teams].sort((a,b)=>b.str-a.str).findIndex(t=>t.id===d.clubId)+1; }

/* ---------- motor de partida (probabilidades) ---------- */
/* placar elástico é raro: quem já abriu vantagem relaxa e quem perde fecha a casinha; jogo com muitos gols esfria */
function scoreDamp(p, a, b){
  const lead = a - b, tot = a + b;
  if(lead >= 2) p.cA *= Math.pow(.58, lead - 1); else if(lead <= -2) p.cB *= Math.pow(.58, -lead - 1);
  if(tot >= 4){ const k = Math.pow(.72, tot - 3); p.cA *= k; p.cB *= k; }
  return p;
}
function chanceProbs(rA, rB, sA='posse', sB='posse'){
  const diff = 2.6*Math.tanh((rA - rB)/26);      // diferença de força conta, mas com teto (nada de 14 x 0)
  let pA = 0.075*Math.exp(diff*0.3)*STYLE_MULT[sA].att*STYLE_MULT[sB].def;
  let pB = 0.075*Math.exp(-diff*0.3)*STYLE_MULT[sB].att*STYLE_MULT[sA].def;
  if(STYLE_BEATS[sA]===sB){ pA*=1.15; pB*=.9; }
  if(STYLE_BEATS[sB]===sA){ pB*=1.15; pA*=.9; }
  return {pA, pB, cA:clamp(.2*Math.exp(diff*.15),.08,.4), cB:clamp(.2*Math.exp(-diff*.15),.08,.4)};
}
function quickSim(rA, rB, sA, sB){
  const p = chanceProbs(rA+2, rB, sA||pick(COACH_STYLES).id, sB||pick(COACH_STYLES).id); let a=0,b=0;
  for(let m=0;m<90;m++){ const q = scoreDamp({...p}, a, b); if(Math.random()<q.pA && Math.random()<q.cA) a++; if(Math.random()<q.pB && Math.random()<q.cB) b++; }
  return [a,b];
}

/* ---------- jogadores (modo treinador) ---------- */
function genName(cc){
  const br = cc==='br' ? Math.random()<.85 : Math.random()<.12;
  return {name:(br?pick(FIRST_BR):pick(FIRST_INT))+' '+(br?pick(LAST_BR):pick(LAST_INT)), nat: br?'BR':(Math.random()<.6?CC_NAT[cc]:pick(NATIONS)[0])};
}
function genPlayer(pos, base, cc, aMin=18, aMax=33){
  const n = genName(cc), age = randi(aMin,aMax);
  const ovr = clamp(Math.round(base + rnd(-5,5)), 30, 92);
  const pot = clamp(ovr + Math.max(0, Math.round((25-age)*rnd(.8,2.6))), ovr, 95);
  return ensureAttrs({id:nid(), name:n.name, nat:n.nat, pos, age, ovr, pot, energy:100, inj:0, goals:0, apps:0, rsum:0});
}
function pValue(p){
  const af = p.age<=21?1.4:p.age<=25?1.2:p.age<=29?1:p.age<=32?.7:.4;
  return Math.max(.02, 0.1*Math.exp((p.ovr-50)/6)*af + Math.max(0,p.pot-p.ovr)*0.015);
}
const pWage = p => pValue(p)*0.012 + 0.004;   // € mi por mês
const SQUAD_SHAPE = {GOL:2,ZAG:4,LD:2,LE:2,VOL:2,MC:3,MD:1,ME:1,MEI:2,PD:1,PE:1,SA:1,ATA:2};
function makeSquad(str, cc, level){
  const sq=[];
  Object.entries(SQUAD_SHAPE).forEach(([pos,n])=>{ for(let i=0;i<n;i++){
    const starter = i < (pos==='GOL'?1:Math.ceil(n/2));
    sq.push(level==='base' ? genPlayer(pos, str+(starter?1:-4), cc, 16, 19) : genPlayer(pos, str+(starter?1:-5), cc));
  }});
  return sq;
}
function genYouth(cc){
  const p = genPlayer(pick(Object.keys(SQUAD_SHAPE)), randi(40,52), cc, 15, 17);
  p.pot = clamp(p.ovr + randi(12,40), 55, 94);
  p.potLo = clamp(p.pot - randi(3,9), p.ovr, 94); p.potHi = clamp(p.pot + randi(2,7), p.potLo+2, 97);
  return p;
}
/* cansaço: até 70% quase não pesa; abaixo disso o rendimento cai cada vez mais rápido */
function energyFactor(E){ E = E ?? 100; return clamp(1 - .0025*(100-E) - .00012*Math.max(0, 70-E)**2, .5, 1); }
/* geral mostrado: só a média dos atributos na posição (quem não conhece a posição perde por falta de costume) */
function effOvr(p, role){ return p ? roleOvr(p, role) : 30; }
/* rendimento em campo: o geral pesa com cansaço e moral (usado na força do time e na escalação automática) */
function formOvr(p, role){
  if(!p) return 30;
  return roleOvr(p, role) * energyFactor(p.energy) + ((p.mor ?? 70) - 70)/11;   // insatisfeito rende menos
}
/* ordem do elenco em qualquer tela: goleiro → atacante, e o melhor primeiro */
const bySquadOrder = (a,b) => (POS_ORDER[a.pos]??99)-(POS_ORDER[b.pos]??99) || b.ovr-a.ovr || a.name.localeCompare(b.name);
const pById = (d,id) => d.w.squad.find(p=>p.id===id);
function autoLineup(d, formation){
  const slots = FORMATIONS[formation], used = new Set(), res = new Array(slots.length).fill(null);
  const order = slots.map((s,i)=>i).sort((a,b)=> (slots[a][0]==='GOL'?-1:0) - (slots[b][0]==='GOL'?-1:0));
  order.forEach(i=>{
    const role = slots[i][0];
    const best = d.w.squad.filter(p=>!used.has(p.id) && !p.inj && !p.susp).sort((a,b)=>formOvr(b,role)-formOvr(a,role))[0];
    if(best){ res[i]=best.id; used.add(best.id); }
  });
  return res;
}
/* tira da escalação quem não pode jogar (lesão, suspensão, vendido, emprestado).
   A vaga fica VAZIA: quem escolhe o substituto é o treinador. */
const unavailReason = p => !p ? 'saiu do clube' : p.inj ? `lesionado (${p.inj} jogo${p.inj>1?'s':''})` : p.susp ? `suspenso (${p.susp} jogo${p.susp>1?'s':''})` : p.loanOut ? 'emprestado' : null;
function fixLineup(d){
  const L = d.w.lineup, slots = FORMATIONS[L.formation]; let changed = false;
  L.slots = L.slots.slice(0, slots.length);
  while(L.slots.length < slots.length) L.slots.push(null);
  L.out = L.out || {};
  slots.forEach((s,i)=>{
    const id = L.slots[i]; if(!id) return;
    const p = pById(d, id), why = unavailReason(p);
    if(why){ L.out[i] = {id, name: p ? p.name : (L.names||{})[id] || 'Jogador', why, role:s[0]}; L.slots[i] = null; changed = true; }
  });
  if(d.mode==='treinador' && typeof fixBench==='function') fixBench(d);
  return changed;
}
/* vagas abertas na escalação (para o aviso e o bloco piscando) */
function lineupHoles(d){
  if(d.mode!=='treinador' || !d.w || !d.w.lineup) return [];
  fixLineup(d);
  const L = d.w.lineup; return FORMATIONS[L.formation].map((s,i)=>L.slots[i] ? null : {i, role:s[0], ...(L.out||{})[i]}).filter(Boolean);
}
/* aviso animado de jogador indisponível (uma vez por jogador e motivo) */
function warnUnavailable(d){
  const holes = lineupHoles(d); if(!holes.length) return Promise.resolve(false);
  const L = d.w.lineup; L.warned = L.warned || {};
  const fresh = holes.filter(h=>h.id && L.warned[h.id+h.why]!==true);
  if(!fresh.length) return Promise.resolve(false);
  fresh.forEach(h=>L.warned[h.id+h.why] = true); save();
  return announce({icon:'user-x', tone:'danger', kicker:'Escalação • jogador indisponível', title: fresh.length===1 ? fresh[0].name : `${fresh.length} jogadores fora`,
    sub: fresh.map(h=>`<b>${esc(h.name)}</b> (${h.role}) está ${esc(h.why)}.`).join('<br>') + '<br>Escolha quem entra no lugar na Escalação.', ms:4200}).then(()=>true);
}
function lineupRating(d, slots = d.w.lineup.slots, formation = d.w.lineup.formation){
  const f = FORMATIONS[formation];
  return f.reduce((s,sl,i)=>s+formOvr(pById(d,slots[i]), sl[0]),0)/f.length;
}
const staffLvl = (d, role) => (d.w.staff && d.w.staff[role]) ? d.w.staff[role].lvl : 0;
function coachRating(d){ return lineupRating(d) + (d.w.meters.elenco-50)/12; }

/* ---------- comissão técnica ---------- */
const STAFF_FIRST = ['Paulo','Ricardo','Sérgio','Marcos','Fernando','Cláudio','Renato','Adriana','Beatriz','Juliana','Carla','Eduardo','Roberto','Márcia'];
// salários de comissão técnica realistas: de ~R$ 15 mil (1★, clube pequeno) a ~R$ 180 mil/mês (5★, gigante)
const staffFair = (lvl, rep) => (0.004 + 0.0024*lvl*lvl)*(0.6+rep*0.15);
function genStaff(role, lvl, rep){
  return {id:nid(), role, name: pick(STAFF_FIRST)+' '+pick(LAST_BR), lvl, sal: Math.round(staffFair(lvl, rep)*rnd(.78, 1.28)*1000)/1000, mor:70, wk:0};
}
/* candidatos: lista nova toda semana (dá para esperar alguém mais barato ou com mais estrelas) */
const weekOf = d => Math.floor((d.w.date||0)/7);
function staffCandidates(d, role){
  const w = d.w, rep = myTeam(d).rep, wk = weekOf(d);
  if(!w.staffPool || w.staffPool.wk !== wk || w.staffPool.s !== w.season || w.staffPool.v !== 2) w.staffPool = {wk, s:w.season, by:{}, v:2};
  const P = w.staffPool.by;
  if(!P[role]){ const n = randi(3,4), top = clamp(2 + rep*.6 + rnd(-1, 1.2), 2, 5);
    P[role] = Array.from({length:n}, ()=>genStaff(role, clamp(Math.round(rnd(1, top+.4)), 1, 5), rep)).sort((a,b)=>a.lvl-b.lvl || a.sal-b.sal); }
  return P[role];
}
const staffDaysToNew = d => 7 - ((d.w.date||0) % 7);
/* semana da comissão: satisfação pelo desempenho do time e pelo salário; pedidos de aumento, propostas de outros clubes, demissões */
const STAFF_CLUBS = d => [...(d.w.league ? d.w.league.teams : []), ...CLUBS].filter(c=>c.id!==d.clubId);
function staffWeek(d){
  const w = d.w; if(d.mode!=='treinador' || !w.staff) return;
  const F = (w.form||[]).slice(-5), ppg = F.length ? F.reduce((a,b)=>a+b,0)/F.length : 1.4, rep = myTeam(d).rep;
  const psi = staffLvl(d,'psi'); if(psi) w.squad.forEach(p=>{ p.mor = clamp((p.mor??70) + (70-(p.mor??70))*.02*psi, 0, 100); });
  STAFF_ROLES.forEach(R=>{
    const s = w.staff[R.id]; if(!s) return;
    s.wk = (s.wk||0) + 1; s.mor = s.mor ?? 70;
    const pay = s.sal / staffFair(s.lvl, rep);
    s.mor = clamp(s.mor + (ppg - 1.35)*2.2 + (pay - 1)*3 + (65 - s.mor)*.03 + rnd(-1, 1), 0, 100);
    const pending = inbox(d).some(m=>!m.done && m.sid===s.id);
    if(pending) return;
    if(s.calmS == null) s.calmS = (s.hiredS ?? w.season - 1);
    const fresh = s.calmS === w.season;   // contratado, renovado ou com aumento nesta temporada: nada de pedidos nem propostas
    const title = R.name.toLowerCase();
    // insatisfeito demais: pede as contas
    if(s.mor < 18 && Math.random() < .5){
      w.staff[R.id] = null; news(d,'user-x',`${s.name} pede demissão do cargo de ${title}.`);
      addMsg(d, {kind:'info', icon:'user-x', from:s.name, tag:'Comissão técnica', text:`"Professor, não dá mais. Estou deixando o cargo de ${title}." O cargo está vago: veja os candidatos em Comissão técnica.`}); return;
    }
    // o time vai bem: os bons são cobiçados por outros clubes
    const poach = !fresh && s.wk >= 20 && s.offS !== w.season ? .0011*s.lvl*s.lvl*(ppg >= 1.8 ? 1.5 : ppg < 1 ? .5 : 1) : 0;   // no máximo uma proposta por temporada
    if(Math.random() < poach){
      s.offS = w.season; const c = pick(STAFF_CLUBS(d)), offer = Math.round(s.sal*rnd(1.25, 1.6)*1000)/1000;
      if(s.mor < 45){ w.staff[R.id] = null; news(d,'arrow-left-right',`${s.name} deixa o clube para ser ${title} do ${c.name}.`);
        addMsg(d, {kind:'info', icon:'arrow-left-right', from:s.name, tag:'Comissão técnica', text:`Recebi um convite do <b>${esc(c.name)}</b> e aceitei. Obrigado pela oportunidade. O cargo de ${title} está vago.`}); return; }
      addMsg(d, {kind:'staffOffer', sid:s.id, role:R.id, club:c.name, amount:offer, icon:'arrow-left-right', from:s.name, tag:'Proposta por funcionário',
        text:`O <b>${esc(c.name)}</b> quer levar ${esc(s.name)} (${title}, ${s.lvl}★) e oferece <b>${moneyM(offer)}/mês</b>. Ele fica se você cobrir o salário; se liberar, o clube recebe uma multa de ${moneyM(s.sal*3)}.`,
        opts:['Cobrir o salário','Liberar']}); return;
    }
    // pedido de aumento: quem rende bem num time que ganha, ou quem anda insatisfeito
    const okTime = !fresh && s.askS !== w.season && s.wk >= 16;   // no máximo um pedido por temporada, nunca na de chegada
    const raise = okTime ? (ppg >= 1.8 && s.lvl >= 3 ? .018 : s.mor < 40 ? .015 : .003) : 0;
    if(Math.random() < raise){
      const amt = Math.round(s.sal*rnd(1.15, 1.35)*1000)/1000; s.ask = w.date||0; s.askS = w.season;
      addMsg(d, {kind:'staffRaise', sid:s.id, role:R.id, amount:amt, icon:'coins', from:s.name, tag:'Pedido de aumento',
        text:`"${ppg >= 1.6 ? 'O time está voando e meu trabalho tem parte nisso' : 'Estou me sentindo desvalorizado aqui'}. Quero passar de ${moneyM(s.sal)} para <b>${moneyM(amt)}/mês</b>." — ${esc(s.name)}, ${title}.`,
        opts:['Dar o aumento','Recusar','Oferecer meio-termo']});
    }
  });
}

/* ---------- patrocínios ---------- */
function goalText(g){
  if(g.type==='pos') return `Terminar até ${g.n}º lugar`;
  if(g.type==='wins') return `Vencer ${g.n} jogos`;
  if(g.type==='goals') return `Marcar ${g.n} gols`;
  if(g.type==='pgoals') return `Marcar ${g.n} gols na temporada`;
  if(g.type==='avg') return `Média de nota ≥ ${g.n.toFixed(1).replace('.',',')}`;
  if(g.type==='apps') return `Jogar ${g.n} partidas`;
  return '';
}
function clubSponsorOffer(d, slot){
  const t = myTeam(d), used = new Set((d.w.sponsors||[]).map(s=>s.brand));
  const brand = pick(CLUB_BRANDS.filter(b=>!used.has(b)));
  const monthly = Math.round(t.rep*0.12*slot.mult*rnd(.7,1.3)*(d.level==='base'?.25:1)*1000)/1000;
  const exp = expectedPos(d);
  const goal = pick([
    {type:'pos', n: clamp(exp - randi(0,1), 1, 10)},
    {type:'wins', n: randi(7,12)},
    {type:'goals', n: randi(24,36)}
  ]);
  goal.bonus = Math.round(monthly*randi(3,6)*1000)/1000;
  return {id:nid(), brand, slot:slot.id, monthly, seasons:randi(1,3), goal};
}
function refreshClubSponsorOffers(d){
  const taken = new Set(d.w.sponsors.map(s=>s.slot));
  d.w.sponsorOffers = [];
  SPONSOR_SLOTS.filter(s=>!taken.has(s.id)).forEach(s=>{ for(let i=0;i<2;i++) d.w.sponsorOffers.push(clubSponsorOffer(d,s)); });
}
function playerSponsorOffer(d, cat){
  const me = d.w.me, used = new Set(d.w.sponsors.map(s=>s.brand));
  const brand = pick(cat.brands.filter(b=>!used.has(b))) || pick(cat.brands);
  const monthly = Math.round((2 + me.fame*0.9)*rnd(.7,1.3)*(d.level==='base'?.5:1));
  const goal = pick([{type:'pgoals', n: randi(4,12)}, {type:'avg', n: pick([6.8,7.0,7.2])}, {type:'apps', n: randi(10,16)}]);
  goal.bonus = monthly*randi(3,6);
  return {id:nid(), cat:cat.id, brand, monthly, seasons:randi(1,3), goal};
}
function refreshPlayerSponsorOffers(d){
  const taken = new Set(d.w.sponsors.map(s=>s.cat));
  const n = clamp(1 + Math.floor(d.w.me.fame/15), 1, 6);
  d.w.sponsorOffers = shuffle(PLAYER_BRAND_CATS.filter(c=>!taken.has(c.id))).slice(0,n).map(c=>playerSponsorOffer(d,c));
}

/* ---------- mercado ---------- */
function refreshMarket(d){
  const t = myTeam(d), others = d.w.league.teams.filter(x=>x.id!==d.clubId);
  const foreign = CLUBS.filter(c=>c.league!==t.league);
  d.w.market = Array.from({length:36},()=>{
    const from = Math.random()<.6 ? pick(others) : pick(foreign);
    const olh = staffLvl(d,'olh');   // bom olheiro encontra gente melhor
    const p = d.level==='base' ? genPlayer(pick(Object.keys(SQUAD_SHAPE)), t.str+rnd(-10,9)+olh, from.cc||'br', 16, 19)
                               : genPlayer(pick(Object.keys(SQUAD_SHAPE)), t.str+rnd(-13,6)+olh*1.2, from.cc||'br');
    p.from = from.name; p.cy = Math.random()<.22 ? 1 : randi(2,4);   // anos de contrato restantes no clube atual
    p.ask = Math.round(pValue(p)*rnd(1,1.3)*(p.cy===1?.75:1)*100)/100;
    return p;
  }).sort((a,b)=>b.ovr-a.ovr);
}

/* ---------- notícias ---------- */
function news(d, icon, text){ d.w.news.unshift({icon, text, s:d.w.season, r:d.w.round}); d.w.news = d.w.news.slice(0,60); }

/* ---------- jogador (modo jogador) ---------- */
function meOvr(d){
  const a = d.w.me.attrs, w = OVR_WEIGHTS[d.profile.pos];
  return Math.round(Object.keys(w).reduce((s,k)=>s+a[k]*w[k],0));
}
function meStatus(d){ return (meOvr(d) >= myTeam(d).str - 4 || d.w.me.trust >= 75) ? 'Titular' : 'Reserva'; }
function playerSalary(d){ const t=myTeam(d); return Math.round(d.level==='base' ? 2+t.rep : 10 + t.rep*12 + Math.max(0,meOvr(d)-50)*1.5); }

/* ---------- criação do mundo ---------- */
function initWorld(d){
  const c = club(d.clubId);
  d.w = { season:2027, round:0, news:[], sponsors:[], sponsorOffers:[], history:[] };
  buildWorld(d);
  const t = myTeam(d);
  if(d.mode==='treinador'){
    d.w.squad = makeSquad(t.str, c.cc, d.level, d.clubId);
    d.w.youth = Array.from({length:5},()=>genYouth(c.cc));
    const formation = d.profile.style==='retranca' ? '5-3-2' : d.profile.style==='ofensivo' ? '4-3-3' : d.profile.style==='posse' ? '4-2-3-1' : '4-4-2';
    d.w.lineup = {formation, style:d.profile.style, slots:[]};
    d.w.lineup.slots = autoLineup(d, formation);
    d.w.presets = [null,null,null]; d.w.autoPre = {on:true, i:null};
    d.w.staff = {prep:null, aux:null, nutri:null};
    d.w.meters = {elenco:60, torcida:55, diretoria:60};
    const wages = d.w.squad.reduce((s,p)=>s+pWage(p),0);
    d.w.tv = Math.round(wages*0.95*(diffOf(d).money>1?1.1:diffOf(d).money<1?.95:1)*1000)/1000;
    d.w.money = Math.round((d.level==='base' ? c.budget*0.08 : c.budget/6)*diffOf(d).money*10)/10;
    initContracts(d);
    d.w.press = {pending:false, ctx:'general'};
    refreshClubSponsorOffers(d); refreshMarket(d);
    news(d,'pen-line',`${d.profile.name} é o novo treinador do ${t.name}${d.level==='base'?' (Sub-20)':''}.`);
  } else {
    const attrs = {velocidade:40,passe:40,finalizacao:40,resistencia:45,defesa:40};
    const st = PLAYER_STYLES.find(s=>s.id===d.profile.style); if(st) attrs[st.attr]+=12;
    const posBonus = {GOL:'defesa',ZAG:'defesa',LD:'velocidade',LE:'velocidade',VOL:'resistencia',MC:'passe',MD:'passe',ME:'passe',MEI:'passe',PD:'velocidade',PE:'velocidade',SA:'finalizacao',ATA:'finalizacao'};
    attrs[posBonus[d.profile.pos]] += 5;
    d.w.me = {attrs, pts:0, fame:d.nota?Math.round(d.nota):2, trust:50, money:0};
    d.w.me.salary = playerSalary(d);
    d.w.stats = {j:0,g:0,a:0,ns:0};
    d.w.awards = []; d.w.offers = [];
    refreshPlayerSponsorOffers(d);
    news(d,'pen-line',`${d.profile.name}, ${d.profile.age} anos, assina com o ${t.name}${d.level==='base'?' para a base':''}.`);
    if(d.start==='peneira') news(d,'flag',`Aprovado na peneira com nota ${String(d.nota).replace('.',',')}.`);
  }
  initCareerStats(d);
  setupSeason(d);
}

/* ---------- fim de rodada ---------- */
function finishRound(d, myScore, extra={}){
  const w = d.w, r = w.round, fx = myFixture(d, r);
  const pre = othersByIndex(extra.others);
  const res = w.league.fixtures[r].map((g,i)=>{
    if(i===fx.i) return myScore;
    if(pre[i]){ const o = pre[i]; creditMatch(d, 'liga', g, o.final, o.goals.map(x=>({t:g[x.s], n:x.n}))); return o.final; }
    const r = quickSim(teamOf(d,g[0]).str, teamOf(d,g[1]).str); creditMatch(d, 'liga', g, r); return r;
  });
  creditMatch(d, 'liga', w.league.fixtures[r][fx.i], myScore, extra.goals);
  w.league.results[r] = res;
  const gf = fx.home?myScore[0]:myScore[1], ga = fx.home?myScore[1]:myScore[0];
  const outcome = gf>ga?'win':gf<ga?'loss':'draw';
  w.last = {r, opp:fx.opp.id, home:fx.home, gf, ga, outcome};
  if(typeof headline==='function'){ const me = myTeam(d), op = fx.opp, H = fx.home ? me : op, A = fx.home ? op : me;
    const t = outcome==='win' ? pick([`${me.name} vence o ${op.name} por ${gf} a ${ga}`, `Vitória do ${me.name}: ${gf} a ${ga} sobre o ${op.name}`]) : outcome==='loss' ? pick([`${me.name} perde para o ${op.name}: ${ga} a ${gf}`, `${op.name} derrota o ${me.name} por ${ga} a ${gf}`]) : `${me.name} e ${op.name} empatam em ${gf} a ${ga}`;
    headline(d, {cat:'result', title:t, clubs:[H.name, A.name], score: fx.home ? [gf, ga] : [ga, gf], body:[`Pela ${r+1}ª rodada do ${w.league.name}, ${fx.home ? 'em casa' : 'fora de casa'}.`, outcome==='win' ? 'O resultado anima a torcida para a sequência.' : outcome==='loss' ? 'A derrota liga o sinal de alerta no clube.' : 'O empate deixa a sensação de que dava para mais.', posTxt(d, me)].filter(Boolean)}); }
  if(typeof roundNews==='function') roundNews(d, w.league, r);
  postMatch(d, outcome, fx.home, extra, gf, ga);
  w.round++;
  syncLeagues(d);
  if(w.round === w.league.fixtures.length){
    const st = standings(d); w.lastPos = myPos(d);
    const z = zoneOf(w.league, w.lastPos);
    if(defOf(w.league).quad) news(d, 'flag', w.lastPos<=8 ? `${myTeam(d).name} termina a 1ª fase em ${w.lastPos}º e vai ao quadrangular de acesso.` : `${myTeam(d).name} termina a Série C em ${w.lastPos}º${z&&z.k==='down'?' e é rebaixado':''}.`);
    else if(st[0].t.id===d.clubId) winTrophy(d, 'liga', w.league.name);
    else news(d,'trophy',`${st[0].t.name} é campeão da ${w.league.name}. ${myTeam(d).name} termina em ${w.lastPos}º${z?` (${z.label.toLowerCase()})`:''}.`);
  }
  closeEvent(d);
  save();
}
/* escalação padrão: quando quem estava fora volta e todos da escalação salva estão disponíveis, ela reassume (com aviso) */
function presetAvail(d, pr){ return pr && pr.slots.every(id=>{ const p = id && pById(d, id); return p && !p.inj && !p.susp && d.w.squad.includes(p); }); }
function autoPreset(d, back){
  const w = d.w, A = w.autoPre; if(!A || !A.on || A.i==null) return;
  const pr = w.presets[A.i]; if(!presetAvail(d, pr)) return;
  if(!back.some(p=>pr.slots.includes(p.id))) return;
  const L = w.lineup; if(L.formation===pr.formation && L.slots.join()===pr.slots.join()) return;
  L.formation = pr.formation; L.style = pr.style; L.slots = pr.slots.slice(); if(pr.bench) L.bench = pr.bench.slice(); fixBench(d);
  const who = back.filter(p=>pr.slots.includes(p.id)).map(p=>p.name.split(' ').slice(-1)[0]).join(', ');
  news(d,'users',`Escalação padrão (${A.i+1}) de volta: ${who} ${back.filter(p=>pr.slots.includes(p.id)).length>1?'voltaram':'voltou'} e o time titular está completo.`);
  w.presetNote = `Escalação padrão ${A.i+1} de volta: ${who} à disposição.`;
}
/* efeitos comuns depois de qualquer partida nossa (liga ou copa) */
function postMatch(d, outcome, home, extra={}, gf, ga){
  const w = d.w;
  if(d.mode==='treinador'){
    const C = w.coach; if(C){ C.j++; if(outcome==='win') C.v++; else if(outcome==='loss') C.dr++; else C.e++; if(gf!=null){ C.gf+=gf; C.gc+=ga; } }
    const M = w.meters, dm = {win:[2,3,2], draw:[0,0,0], loss:[-2,-4,-3]}[outcome];
    M.elenco=clamp(M.elenco+dm[0],0,100); M.torcida=clamp(M.torcida+dm[1],0,100); M.diretoria=clamp(M.diretoria+dm[2],0,100);
    if(home){ const tk = (0.08+myTeam(d).rep*0.06)*(0.6+M.torcida/125)*(d.level==='base'?.15:1); w.money += tk; w.lastTicket = tk; } else w.lastTicket = 0;
    const prep = staffLvl(d,'prep'), nutri = staffLvl(d,'nutri');
    const played = new Set(extra.played || w.lineup.slots);
    const back = [];
    w.squad.forEach(p=>{
      if(p.inj){ p.inj--; if(!p.inj && d.mode==='treinador'){ back.push(p); news(d,'heart-pulse',`${p.name} está recuperado da lesão e volta a ficar à disposição.`); } }
      if(p.susp){ p.susp--; if(!p.susp && d.mode==='treinador') back.push(p); }
      if(played.has(p.id)){
        p.mApps = (p.mApps||0) + 1; p.mor = clamp((p.mor ?? 70) + 1.5 + (p.bench>=3 ? 3 : 0), 0, 100); p.bench = 0;
        if(d.mode==='treinador'){ if(p.injMatch){ p.inj = p.injMatch; delete p.injMatch; news(d,'bandage',`${p.name} se lesionou na partida e desfalca o time por ${p.inj} jogo(s).`); } }
        else if(Math.random() < 0.012*(1-nutri*0.12)*(1-staffLvl(d,'med')*.1)){ p.inj = Math.random() < .6 ? 1 : randi(2,3); news(d,'bandage',`${p.name} se lesionou e desfalca o time por ${p.inj} jogo(s).`); }
      }
    });
    if(back.length) autoPreset(d, back);
    // satisfação: quem tem status de titular/importante e não joga fica insatisfeito (pior a cada jogo seguido no banco)
    if(d.mode==='treinador') w.squad.forEach(p=>{
      if(played.has(p.id) || p.inj || p.susp || p.loanIn) return;
      const role = p.ctr ? p.ctr.role : 'rod'; p.bench = (p.bench||0) + 1;
      const base = {imp:3, tit:2.2, rod: p.bench>=4 ? .5 : 0, res:0, pro:0, jov:0}[role] ?? 0;
      const before = p.mor ?? 70; p.mor = clamp(before - base*Math.min(2, 1 + Math.max(0, p.bench-2)*.25)*(1 - staffLvl(d,'psi')*.12), 0, 100);
      if(before >= 40 && p.mor < 40 && ['imp','tit'].includes(role)) news(d,'frown',`${p.name} está insatisfeito: tem status de ${roleName(role).toLowerCase()}, mas está há ${p.bench} jogo(s) sem entrar.`);
    });
    w.press = {pending:false, ctx:outcome};   // coletivas desativadas por enquanto
    w.form = (w.form || []).concat(outcome==='win' ? 3 : outcome==='draw' ? 1 : 0).slice(-8);   // forma recente (pesa na comissão técnica)
    w.mGames = (w.mGames||0) + 1;
    const D = diffOf(d); if(outcome==='loss') M.diretoria = clamp(M.diretoria - 3*(1/D.board - 1), 0, 100);
  }
}
function monthTick(d){
  const w = d.w;
  if(d.mode==='treinador'){
    const wages = w.squad.reduce((s,p)=>s+wageOf(p),0) + loanedOutWages(d);
    const staff = Object.values(w.staff).filter(Boolean).reduce((s,x)=>s+x.sal,0);
    const spons = w.sponsors.reduce((s,x)=>s+x.monthly,0);
    const net = w.tv + spons - wages - staff;
    w.money += net;
    news(d,'coins',`Fechamento do mês: TV ${moneyM(w.tv)}, patrocínios ${moneyM(spons)}, salários ${moneyM(wages+staff)}. Saldo ${net>=0?'+':''}${moneyM(net)}.`);
    refreshClubSponsorOffers(d); refreshMarket(d);
    careerMonth(d);
  } else {
    const spons = w.sponsors.reduce((s,x)=>s+x.monthly,0);
    w.me.money += w.me.salary + spons;
    news(d,'coins',`Salário de ${moneyK(w.me.salary)}${spons?` + ${moneyK(spons)} em patrocínios`:''} caiu na conta.`);
    refreshPlayerSponsorOffers(d);
  }
}
const seasonOver = d => !curEvent(d) || curEvent(d).type==='end';

/* ---------- metas de patrocínio ---------- */
function goalProgress(d, g){
  if(d.mode==='treinador'){
    const row = standings(d).find(r=>r.t.id===d.clubId);
    if(g.type==='pos') return {cur: myPos(d)+'º', ok: myPos(d)<=g.n};
    if(g.type==='wins') return {cur: row.v, ok: row.v>=g.n};
    if(g.type==='goals') return {cur: row.gp, ok: row.gp>=g.n};
  } else {
    const s = d.w.stats, avg = s.j? s.ns/s.j : 0;
    if(g.type==='pgoals') return {cur: s.g, ok: s.g>=g.n};
    if(g.type==='avg') return {cur: avg.toFixed(1).replace('.',','), ok: s.j>=5 && avg>=g.n};
    if(g.type==='apps') return {cur: s.j, ok: s.j>=g.n};
  }
  return {cur:'-', ok:false};
}
