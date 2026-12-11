/* =========================================================
   ATRIBUTOS DOS JOGADORES
   • 13 atributos de linha e 6 de goleiro; o geral é a média ponderada pela posição.
   • Posições secundárias (naturais ou aprendidas em treino).
   • Os atributos mudam o desempenho: velocidade em campo, passe, drible, desarme,
     finalização, cabeceio, defesas do goleiro.
   ========================================================= */
const PATTR = [
  ['vel','Velocidade','fis'],['res','Resistência','fis'],['for','Força','fis'],
  ['dri','Drible','tec'],['pas','Passe','tec'],['vis','Visão de jogo','tec'],['cru','Cruzamento','tec'],
  ['fin','Finalização','ata'],['chu','Chute de longe','ata'],['cab','Cabeceio','ata'],
  ['mar','Marcação','def'],['des','Desarme','def'],['pos','Posicionamento','def']];
const GATTR = [['ref','Reflexos'],['ela','Elasticidade'],['mao','Pegada'],['sai','Saída do gol'],['gpo','Posicionamento'],['rep','Reposição']];
const ATTR_GROUPS = {fis:'Físico', tec:'Técnica', ata:'Ataque', def:'Defesa'};
/* peso de cada atributo no geral de cada posição */
const ROLE_W = {
  GOL:{ref:3, ela:2, mao:2.5, sai:1.5, gpo:2, rep:1},
  ZAG:{mar:3, des:3, cab:2.5, for:2.5, pos:2.5, vel:1, pas:1, res:1},
  LD:{vel:2.5, res:2, cru:2.5, des:2, mar:2, dri:1, pas:1.5, pos:1},
  LE:{vel:2.5, res:2, cru:2.5, des:2, mar:2, dri:1, pas:1.5, pos:1},
  VOL:{des:3, mar:2.5, pas:2, pos:2, res:2, for:1.5, vis:1},
  MC:{pas:3, vis:2.5, res:2, dri:1.5, des:1, chu:1, pos:1},
  MD:{cru:2.5, pas:2, vel:2, dri:2, res:2, vis:1},
  ME:{cru:2.5, pas:2, vel:2, dri:2, res:2, vis:1},
  MEI:{vis:3, pas:2.5, dri:2.5, chu:2, fin:1.5},
  PD:{vel:3, dri:3, cru:2, fin:1.5, res:1, chu:.5},
  PE:{vel:3, dri:3, cru:2, fin:1.5, res:1, chu:.5},
  SA:{fin:2.5, dri:2.5, vis:2, vel:1.5, chu:1.5, pas:1},
  ATA:{fin:3.5, cab:2.5, for:2, pos:2, vel:1.5, chu:1}
};
const isGKAttr = k => GATTR.some(a=>a[0]===k);
function attrOvr(at, role){
  const W = ROLE_W[role] || ROLE_W.MC; let s = 0, n = 0;
  for(const k in W){ s += (at[k] ?? 25) * W[k]; n += W[k]; }
  return s / n;
}
/* gera atributos com o geral pedido, com perfil próprio (cada jogador é diferente) */
function genAttrs(role, ovr){
  const gk = role==='GOL', at = {}, W = ROLE_W[role] || ROLE_W.MC, maxW = Math.max(...Object.values(W));
  PATTR.forEach(([k])=>{ const w = W[k] || 0; at[k] = gk ? randi(18, 42) : ovr - 20 + (w/maxW)*18 + rnd(-6,6); });   // especialista: forte no que a posição pede
  GATTR.forEach(([k])=>{ const w = W[k] || 0; at[k] = gk ? ovr - 6 + (w/maxW)*6 + rnd(-6,6) : randi(10, 28); });
  // perfil: dois pontos fortes e um ponto fraco
  const keys = Object.keys(W); const pk = shuffle(keys.slice());
  if(pk[0]) at[pk[0]] += rnd(5, 10); if(pk[1]) at[pk[1]] += rnd(3, 7); if(pk[2]) at[pk[2]] -= rnd(4, 9);
  if(!gk && Math.random() < .3) at.vel += rnd(4, 10);   // velocistas
  fitAttrs(at, role, ovr);
  return at;
}
/* ajusta os atributos para que o geral da posição dê exatamente o alvo */
function fitAttrs(at, role, target){
  const W = ROLE_W[role];
  for(let i=0;i<6;i++){
    const diff = target - attrOvr(at, role); if(Math.abs(diff) < .3) break;
    for(const k in W) at[k] = at[k] + diff;
  }
  Object.keys(at).forEach(k=>at[k] = clamp(Math.round(at[k]), 10, 99));
  return at;
}
function ensureAttrs(p){
  if(!p || p.at) return p;
  p.at = genAttrs(p.pos, p.ovr || 55);
  if(!p.pos2){ p.pos2 = []; if(p.pos!=='GOL' && Math.random() < .38){ const r = (POS_RELATED[p.pos]||[]).filter(x=>x!=='GOL'); if(r.length){ p.pos2.push(pick(r)); if(Math.random() < .22 && r.length > 1) p.pos2.push(pick(r.filter(x=>!p.pos2.includes(x)))); } } }
  p.ovr = Math.round(attrOvr(p.at, p.pos));
  return p;
}
const playsAt = (p, role) => p.pos===role || (p.pos2||[]).includes(role);
/* geral numa posição: pelos atributos; fora das posições que ele conhece, perde por falta de costume */
function roleOvr(p, role){
  ensureAttrs(p);
  const base = attrOvr(p.at, role);
  if(playsAt(p, role)) return base - (p.pos===role ? 0 : 1);
  return (POS_RELATED[p.pos]||[]).includes(role) ? base - 4 : POS_GROUP[p.pos]===POS_GROUP[role] ? base - 7 : base - 11;
}
/* evolução: muda o geral mexendo nos atributos (mais nos que pesam na posição) */
function setOvr(p, target){
  ensureAttrs(p); target = Math.round(target);
  const cur = attrOvr(p.at, p.pos), diff = target - cur; if(Math.abs(diff) < .3){ p.ovr = target; return; }
  const W = ROLE_W[p.pos], gk = p.pos==='GOL';
  Object.keys(p.at).forEach(k=>{ if(gk !== isGKAttr(k)) return; p.at[k] += diff * (W[k] ? 1 : .45) + rnd(-.8, .8); });
  fitAttrs(p.at, p.pos, target); p.ovr = Math.round(attrOvr(p.at, p.pos));
}
/* atributos do adversário (gerados pela força do time e pela posição) */
function oppAttrs(str, formation){ return FORMATIONS[formation].map(([role])=>genAttrs(role, clamp(str + rnd(-5,4), 35, 92))); }
/* barra de atributo */
function attrBar(v){ const c = v>=80 ? '#4caf78' : v>=65 ? '#d4af37' : v>=50 ? '#e0a526' : '#e0564a'; return `<div class="abar"><i style="width:${v}%;background:${c}"></i></div><b class="av" style="color:${c}">${v}</b>`; }
function attrsHTML(p){
  ensureAttrs(p);
  const gk = p.pos==='GOL';
  const rows = gk ? `<div class="agrp"><small>Goleiro</small>${GATTR.map(([k,n])=>`<div class="arow"><span>${n}</span>${attrBar(p.at[k])}</div>`).join('')}</div>`
    : Object.entries(ATTR_GROUPS).map(([g,gn])=>`<div class="agrp"><small>${gn}</small>${PATTR.filter(a=>a[2]===g).map(([k,n])=>`<div class="arow"><span>${n}</span>${attrBar(p.at[k])}</div>`).join('')}</div>`).join('');
  return `<div class="attrs">${rows}</div>`;
}

/* ---------- treino de posição ---------- */
function trainDays(p, role){
  if(p.pos==='GOL' || role==='GOL') return null;
  const rel = (POS_RELATED[p.pos]||[]).includes(role), same = POS_GROUP[p.pos]===POS_GROUP[role];
  const base = rel ? 21 : same ? 42 : 75;
  return Math.round(base * (p.age>=30 ? 1.35 : p.age<=21 ? .8 : 1));
}
const TRAIN_MAX = 3;
function startTraining(d, p, role){
  const w = d.w; w.train = w.train || [];
  if(w.train.some(t=>t.pid===p.id)){ toast(`${p.name.split(' ')[0]} já está em treino`); return false; }
  if(w.train.length >= TRAIN_MAX){ toast(`No máximo ${TRAIN_MAX} jogadores treinando posição ao mesmo tempo`); return false; }
  const days = trainDays(p, role); if(!days) return false;
  w.train.push({pid:p.id, role, total:days, left:days, start:w.date||0});
  news(d,'dumbbell',`${p.name} começa a treinar como ${role} (cerca de ${Math.round(days/7)} semanas).`);
  return true;
}
function stepTraining(d, days){
  const w = d.w; if(!w.train || !w.train.length || !days) return;
  const prep = staffLvl(d,'prep');
  w.train.forEach(t=>{ t.left -= days * (1 + prep*.05); });
  w.train.filter(t=>t.left <= 0).forEach(t=>{ const p = pById(d, t.pid); if(!p) return;
    p.pos2 = p.pos2 || []; if(!p.pos2.includes(t.role) && p.pos!==t.role) p.pos2.push(t.role);
    news(d,'graduation-cap',`${p.name} concluiu o treino e agora joga também como ${t.role}.`);
    (w.trainDone = w.trainDone || []).push({name:p.name, role:t.role}); });
  w.train = w.train.filter(t=>t.left > 0 && pById(d, t.pid));
}

/* ---------- instruções individuais em campo ----------
   fa/fd: quantos metros o jogador sobe (ou recua) com e sem a bola • pull: quanto ele cola na jogada
   att/def: peso no time (mais chances criadas / menos chances sofridas) • sc/as: chance de finalizar / dar assistência
   en: cansaço extra por minuto • pass: risco de errar passe • tk: força no desarme */
const INSTR = {
  pad:{n:'Padrão', ic:'circle-dashed', d:'Joga como pede a posição.'},
  seg:{n:'Segurar atrás', ic:'shield', fa:-9, fd:-3, att:-.02, def:.035, d:'Não sobe; protege a defesa.'},
  sai:{n:'Sair jogando', ic:'repeat', fa:4, att:.015, def:-.005, pass:.8, d:'Começa as jogadas com passe curto.'},
  apo:{n:'Apoiar o ataque', ic:'trending-up', fa:12, fd:2, att:.03, def:-.025, sc:1.6, as:1.4, en:.05, d:'Sobe pelo lado e chega para cruzar.'},
  mar:{n:'Focar em marcar', ic:'brick-wall', fa:-7, fd:-2, att:-.02, def:.035, pull:1.5, tk:1.15, d:'Cola no adversário e protege a zaga.'},
  arm:{n:'Armar o jogo', ic:'brain', fa:-2, att:.03, def:-.01, pass:.75, as:1.7, d:'Vem buscar a bola e distribui o jogo.'},
  che:{n:'Chegar na área', ic:'crosshair', fa:10, fd:1, att:.03, def:-.02, sc:1.8, en:.04, d:'Entra na área para finalizar.'},
  ata:{n:'Ir ao ataque', ic:'zap', fa:6, fd:8, att:.03, def:-.02, sc:1.4, en:.03, d:'Fica sempre à frente esperando a bola.'},
  rec:{n:'Voltar para marcar', ic:'arrow-down', fa:-3, fd:-10, att:-.015, def:.03, pull:1.3, tk:1.08, en:.05, d:'Ajuda a defesa quando o time perde a bola.'},
  pre:{n:'Pressionar a saída', ic:'flame', fd:9, att:.01, def:.015, pull:1.2, en:.09, d:'Aperta o zagueiro e o goleiro deles. Cansa mais.'},
};
const INSTR_BY = {GOL:[], ZAG:['seg','sai'], LD:['seg','apo'], LE:['seg','apo'], VOL:['mar','arm','che'], MC:['mar','arm','che'],
  MD:['arm','che','rec'], ME:['arm','che','rec'], MEI:['arm','che','rec'], PD:['ata','rec','pre'], PE:['ata','rec','pre'], SA:['ata','arm','pre'], ATA:['ata','rec','pre']};
function instrOf(d, pid, role){
  const k = ((d.w && d.w.lineup && d.w.lineup.instr) || {})[pid];
  if(!INSTR[k]) return 'pad';
  if(role && !(INSTR_BY[role]||[]).includes(k)) return 'pad';
  return k;
}
function setInstr(d, pid, k){ const L = d.w.lineup; L.instr = L.instr || {}; if(!k || k==='pad') delete L.instr[pid]; else L.instr[pid] = k; }
const instrFx = (d, pid, role) => INSTR[instrOf(d, pid, role)];
/* soma do time (limitada) */
function instrTeam(d, slots, formation){
  const f = FORMATIONS[formation] || []; let att = 0, def = 0;
  slots.forEach((id,i)=>{ if(!id || !f[i]) return; const x = instrFx(d, id, f[i][0]); att += x.att||0; def += x.def||0; });
  return {att: clamp(att, -.15, .18), def: clamp(def, -.15, .18)};
}
function instrChips(d, p, role){
  const opts = INSTR_BY[role] || []; if(!opts.length) return '';
  const cur = instrOf(d, p.id, role);
  return `<div class="ins"><small>INSTRUÇÃO PARA ${esc(p.name.split(' ').slice(-1)[0].toUpperCase())} (${role})</small>
    <div class="insg">${['pad', ...opts].map(k=>`<button class="insb ${cur===k?'sel':''}" data-ins="${k}">${icon(INSTR[k].ic)}<b>${INSTR[k].n}</b><small>${INSTR[k].d}</small></button>`).join('')}</div></div>`;
}
