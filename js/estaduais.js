/* =========================================================
   ESTADUAIS REAIS (participantes e fórmulas de 2026)
   e clubes reais no lugar dos "convidados" das copas
   ========================================================= */

/* estado de cada clube brasileiro do jogo */
const BR_UF = {
  'br-flamengo':'RJ','br-palmeiras':'SP','br-cruzeiro':'MG','br-mirassol':'SP','br-fluminense':'RJ','br-botafogo':'RJ','br-bahia':'BA','br-sao-paulo':'SP',
  'br-gremio':'RS','br-red-bull-bragantino':'SP','br-atletico-mineiro':'MG','br-santos':'SP','br-corinthians':'SP','br-vasco-da-gama':'RJ','br-vitoria':'BA',
  'br-internacional':'RS','br-coritiba':'PR','br-athletico-paranaense':'PR','br-chapecoense':'SC','br-remo':'PA','br-ceara':'CE','br-fortaleza':'CE',
  'br-juventude':'RS','br-sport':'PE','br-goias':'GO','br-criciuma':'SC','br-novorizontino':'SP','br-crb':'AL','br-cuiaba':'MT','br-atletico-goianiense':'GO',
  'br-avai':'SC','br-vila-nova':'GO','br-operario-ferroviario':'PR','br-america-mineiro':'MG','br-botafogo-sp':'SP','br-athletic-club':'MG','br-ponte-preta':'SP',
  'br-londrina':'PR','br-sao-bernardo':'SP','br-nautico':'PE','br-paysandu':'PA','br-amazonas':'AM','br-volta-redonda':'RJ','br-ferroviaria':'SP','br-brusque':'SC',
  'br-ituano':'SP','br-figueirense':'SC','br-guarani':'SP','br-caxias':'RS','br-ypiranga':'RS','br-floresta':'CE','br-botafogo-pb':'PB','br-confianca':'SE',
  'br-maringa':'PR','br-itabaiana':'SE','br-anapolis':'GO','br-santa-cruz':'PE','br-barra':'SC','br-inter-de-limeira':'SP','br-maranhao':'MA','br-abc':'RN',
  'br-america-rn':'RN','br-sampaio-correa':'MA','br-treze':'PB','br-campinense':'PB','br-ferroviario':'CE','br-juazeirense':'BA','br-jacuipense':'BA','br-asa':'AL',
  'br-altos':'PI','br-manaus':'AM','br-portuguesa':'SP','br-xv-de-piracicaba':'SP','br-agua-santa':'SP','br-joinville':'SC','br-marcilio-dias':'SC',
  'br-brasil-de-pelotas':'RS','br-sao-jose-rs':'RS','br-aparecidense':'GO','br-tocantinopolis':'TO'
};

/* clubes de estaduais que não estão nas Séries A–D do jogo: nome | sigla | cor 1 | cor 2 | força (1–2) */
const BRX = {};
`Velo Clube|VEL|#c8102e|#ffffff|1
Capivariano|CAP|#c8102e|#ffffff|1
Noroeste|NOR|#c8102e|#ffffff|1
Primavera|PRI|#6b2fa0|#ffffff|1
Bangu|BAN|#c8102e|#ffffff|1
Portuguesa-RJ|POR|#c8102e|#0f7a3a|1
Sampaio Corrêa-RJ|SCR|#1e5bc6|#ffffff|1
Boavista|BOA|#0f7a3a|#ffffff|1
Madureira|MAD|#f7c600|#1e5bc6|1
Maricá|MAR|#1e5bc6|#f7c600|1
Nova Iguaçu|NIG|#f7c600|#0f7a3a|1
URT|URT|#c8102e|#ffffff|1
Uberlândia|UBE|#0f7a3a|#ffffff|1
Democrata-GV|DEM|#111111|#ffffff|1
Pouso Alegre|PAL|#1e5bc6|#ffffff|1
Tombense|TOM|#c8102e|#ffffff|2
Betim|BET|#f7c600|#111111|1
North|NTH|#1e5bc6|#c8102e|1
Itabirito|ITB|#c8102e|#ffffff|1
Avenida|AVE|#0f7a3a|#ffffff|1
Guarany de Bagé|GBA|#c8102e|#ffffff|1
Inter-SM|ISM|#c8102e|#ffffff|1
Monsoon|MON|#1e5bc6|#ffffff|1
Novo Hamburgo|NHA|#1e5bc6|#ffffff|1
São Luiz|SLZ|#c8102e|#ffffff|1
Andraus|AND|#111111|#ffffff|1
Azuriz|AZU|#1e5bc6|#ffffff|1
Cianorte|CIA|#1e5bc6|#ffffff|1
FC Cascavel|CAS|#f7c600|#111111|1
Foz do Iguaçu|FOZ|#1e5bc6|#ffffff|1
Galo Maringá|GMA|#111111|#ffffff|1
São Joseense|SJO|#1e5bc6|#f7c600|1
Camboriú|CAM|#1e5bc6|#ffffff|1
Concórdia|CON|#c8102e|#ffffff|1
Carlos Renaux|REN|#c8102e|#ffffff|1
Santa Catarina|STC|#0f7a3a|#ffffff|1
Atlético de Alagoinhas|ATA|#c8102e|#f7c600|1
Porto|POT|#1e5bc6|#ffffff|1
Jequié|JEQ|#1e5bc6|#ffffff|1
Bahia de Feira|BAF|#1e5bc6|#c8102e|1
Barcelona de Ilhéus|BAR|#1e5bc6|#c8102e|1
Galícia|GAL|#1e5bc6|#ffffff|1
Retrô|RET|#f7c600|#111111|2
Maguary|MAG|#1e5bc6|#f7c600|1
Decisão|DEC|#c8102e|#111111|1
Jaguar|JAG|#111111|#f7c600|1
Vitória-PE|VPE|#c8102e|#ffffff|1
Iguatu|IGU|#0f7a3a|#ffffff|1
Maracanã|MRC|#1e5bc6|#ffffff|1
Tirol|TIR|#13294b|#ffffff|1
Horizonte|HOR|#1e5bc6|#ffffff|1
Maranguape|MGP|#c8102e|#ffffff|1
Quixadá|QUI|#f7c600|#111111|1
Crac|CRA|#1e5bc6|#ffffff|1
Inhumas|INH|#0f7a3a|#f7c600|1
Goiatuba|GTB|#0f7a3a|#ffffff|1
Jataiense|JAT|#1e5bc6|#ffffff|1
Abecat|ABE|#e86a10|#111111|1
Centro-Oeste|COE|#f7c600|#0f7a3a|1
Anapolina|ANA|#c8102e|#ffffff|1
Tuna Luso|TUN|#0f7a3a|#c8102e|1
Cametá|CMT|#1e5bc6|#ffffff|1
Capitão Poço|CPO|#c8102e|#ffffff|1
São Raimundo-PA|SRA|#c8102e|#ffffff|1
Santa Rosa|SRO|#1e5bc6|#ffffff|1
Águia de Marabá|AGU|#1e5bc6|#ffffff|1
Amazônia Independente|AMZ|#0f7a3a|#ffffff|1
Bragantino-PA|BRG|#111111|#ffffff|1
Castanhal|CTL|#f7c600|#111111|1
São Francisco-PA|SFR|#1e5bc6|#ffffff|1
CSA|CSA|#1e5bc6|#ffffff|2
Coruripe|COR|#f7c600|#1e5bc6|1
CSE|CSE|#c8102e|#ffffff|1
Penedense|PEN|#c8102e|#ffffff|1
Cruzeiro-AL|CRZ|#1e5bc6|#ffffff|1
Murici|MUR|#1e5bc6|#f7c600|1
Luverdense|LUV|#0f7a3a|#ffffff|1
Mixto|MIX|#111111|#ffffff|1
Operário-VG|OPE|#111111|#ffffff|1
União Rondonópolis|URO|#c8102e|#ffffff|1
Primavera-MT|PRM|#0f7a3a|#ffffff|1
Nova Mutum|NMU|#0f7a3a|#ffffff|1
Sport Sinop|SIN|#c8102e|#111111|1
Academia|ACA|#c8102e|#111111|1
Ação|ACO|#1e5bc6|#ffffff|1
Nacional-AM|NAC|#1e5bc6|#ffffff|1
São Raimundo-AM|SRM|#1e5bc6|#ffffff|1
Manauara|MNR|#1e5bc6|#c8102e|1
Parintins|PAR|#c8102e|#1e5bc6|1
Princesa do Solimões|PSO|#c8102e|#ffffff|1
Itacoatiara|ITA|#1e5bc6|#ffffff|1
Atlético-PB|ATP|#c8102e|#111111|1
Confiança-PB|CPB|#0f7a3a|#ffffff|1
Esporte de Patos|ESP|#c8102e|#ffffff|1
Nacional de Patos|NPA|#1e5bc6|#ffffff|1
Pombal|POM|#1e5bc6|#ffffff|1
Serra Branca|SBR|#0f7a3a|#ffffff|1
Sousa|SOU|#f7c600|#0f7a3a|1
Sergipe|SER|#c8102e|#ffffff|1
América-SE|AMS|#c8102e|#ffffff|1
Atlético Gloriense|GLO|#c8102e|#111111|1
Dorense|DOR|#1e5bc6|#ffffff|1
Falcon|FAL|#111111|#f7c600|1
Guarany-SE|GSE|#0f7a3a|#ffffff|1
Desportiva Aracaju|DAR|#1e5bc6|#ffffff|1
Lagarto|LAG|#1e5bc6|#ffffff|1
Imperatriz|IMP|#1e5bc6|#ffffff|1
Moto Club|MOT|#c8102e|#111111|1
IAPE|IAP|#0f7a3a|#ffffff|1
Luminense|LUM|#1e5bc6|#ffffff|1
ITZ Sport|ITZ|#e86a10|#111111|1
Tuntum|TUT|#1e5bc6|#ffffff|1
Globo|GLB|#0f7a3a|#ffffff|1
Laguna|LGN|#1e5bc6|#ffffff|1
Potiguar de Mossoró|POT|#c8102e|#ffffff|1
Santa Cruz-RN|SCN|#c8102e|#ffffff|1
QFC|QFC|#111111|#f7c600|1
Assu|ASU|#1e5bc6|#ffffff|1
Fluminense-PI|FPI|#c8102e|#0f7a3a|1
Parnahyba|PHB|#c8102e|#ffffff|1
Oeirense|OEI|#1e5bc6|#ffffff|1
Corisabbá|CRS|#f7c600|#111111|1
Atlético-PI|API|#c8102e|#111111|1
Piauí|PIA|#c8102e|#ffffff|1
Tiradentes-PI|TIP|#1e5bc6|#ffffff|1
Araguaína|ARA|#c8102e|#ffffff|1
União Carmolandense|UCA|#0f7a3a|#ffffff|1
Gurupi|GUR|#f7c600|#111111|1
Palmas|PLM|#1e5bc6|#ffffff|1
Capital-TO|CTO|#111111|#ffffff|1
Interporto|INT|#1e5bc6|#ffffff|1
Tocantins EC|TOC|#1e5bc6|#f7c600|1`.split('\n').forEach(l=>{ const [n,s,c1,c2,r] = l.split('|'); BRX[n] = {short:s, c1, c2, rep:+r}; });

/* fórmulas: rr = turno único; cross = grupos que enfrentam os outros grupos.
   q = quem vai ao mata-mata: top8/top4 (geral), g4/g2 (por grupo), mg (líderes + melhor 2º), pe (1º e 2º direto na semi, 3º–6º jogam a 2ª fase) */
const EST_DEF = {
  SP:{name:'Campeonato Paulista', fmt:'rr', rounds:8, q:'top8', ko:[['Quartas de final',1],['Semifinal',1],['Final',2]],
    clubs:['@br-corinthians','@br-sao-paulo','@br-palmeiras','@br-santos','@br-red-bull-bragantino','@br-ponte-preta','Velo Clube','@br-botafogo-sp','Capivariano','Noroeste','@br-novorizontino','@br-guarani','@br-mirassol','@br-portuguesa','@br-sao-bernardo','Primavera']},
  RJ:{name:'Campeonato Carioca', fmt:'cross', q:'g4', ko:[['Quartas de final',1],['Semifinal',1],['Final',1]],
    groups:[['Bangu','@br-fluminense','Portuguesa-RJ','Sampaio Corrêa-RJ','@br-vasco-da-gama','@br-volta-redonda'],['Boavista','@br-botafogo','@br-flamengo','Madureira','Maricá','Nova Iguaçu']]},
  MG:{name:'Campeonato Mineiro', fmt:'cross', q:'mg', ko:[['Semifinal',2],['Final',1]],
    groups:[['@br-atletico-mineiro','URT','Uberlândia','Democrata-GV'],['@br-america-mineiro','Pouso Alegre','Tombense','Betim'],['@br-cruzeiro','North','Itabirito','@br-athletic-club']]},
  RS:{name:'Campeonato Gaúcho', fmt:'cross', split:2, q:'g4', ko:[['Quartas de final',1],['Semifinal',2],['Final',2]],
    clubs:['Avenida','@br-caxias','@br-gremio','Guarany de Bagé','@br-internacional','Inter-SM','@br-juventude','Monsoon','Novo Hamburgo','@br-sao-jose-rs','São Luiz','@br-ypiranga']},
  PR:{name:'Campeonato Paranaense', fmt:'cross', split:2, q:'g4', ko:[['Quartas de final',2],['Semifinal',2],['Final',2]],
    clubs:['Andraus','@br-athletico-paranaense','Azuriz','Cianorte','@br-coritiba','FC Cascavel','Foz do Iguaçu','Galo Maringá','@br-londrina','@br-maringa','@br-operario-ferroviario','São Joseense']},
  SC:{name:'Campeonato Catarinense', fmt:'cross', q:'g4', ko:[['Quartas de final',2],['Semifinal',2],['Final',2]],
    groups:[['@br-avai','Camboriú','Concórdia','@br-marcilio-dias','@br-joinville','@br-brusque'],['@br-chapecoense','Carlos Renaux','@br-barra','@br-figueirense','@br-criciuma','Santa Catarina']]},
  BA:{name:'Campeonato Baiano', fmt:'rr', q:'top4', ko:[['Semifinal',1],['Final',1]],
    clubs:['@br-vitoria','Atlético de Alagoinhas','Porto','@br-jacuipense','@br-bahia','Jequié','@br-juazeirense','Bahia de Feira','Barcelona de Ilhéus','Galícia']},
  PE:{name:'Campeonato Pernambucano', fmt:'rr', q:'pe', ko:[['Segunda fase',2],['Semifinal',2],['Final',2]],
    clubs:['@br-sport','Retrô','@br-santa-cruz','Maguary','@br-nautico','Decisão','Jaguar','Vitória-PE']},
  CE:{name:'Campeonato Cearense', fmt:'cross', q:'g2', ko:[['Semifinal',2],['Final',2]],
    groups:[['@br-fortaleza','@br-ferroviario','Iguatu','Tirol','Maranguape'],['@br-ceara','@br-floresta','Maracanã','Horizonte','Quixadá']]},
  GO:{name:'Campeonato Goiano', fmt:'cross', q:'top8', ko:[['Quartas de final',2],['Semifinal',2],['Final',2]],
    groups:[['@br-vila-nova','Crac','Inhumas','Goiatuba'],['@br-anapolis','@br-goias','Jataiense','@br-aparecidense'],['@br-atletico-goianiense','Abecat','Centro-Oeste','Anapolina']]},
  PA:{name:'Campeonato Paraense', fmt:'cross', q:'top8', ko:[['Quartas de final',1],['Semifinal',1],['Final',2]],
    groups:[['@br-remo','Tuna Luso','Cametá','Capitão Poço','São Raimundo-PA','Santa Rosa'],['@br-paysandu','Águia de Marabá','Amazônia Independente','Bragantino-PA','Castanhal','São Francisco-PA']]},
  AL:{name:'Campeonato Alagoano', fmt:'rr', q:'top4', ko:[['Semifinal',2],['Final',2]],
    clubs:['@br-crb','@br-asa','CSA','Coruripe','CSE','Penedense','Cruzeiro-AL','Murici']},
  MT:{name:'Campeonato Mato-Grossense', fmt:'rr', q:'top4', ko:[['Semifinal',2],['Final',2]],
    clubs:['@br-cuiaba','Luverdense','Mixto','Operário-VG','União Rondonópolis','Primavera-MT','Nova Mutum','Sport Sinop','Academia','Ação']},
  AM:{name:'Campeonato Amazonense', fmt:'rr', q:'top4', ko:[['Semifinal',2],['Final',2]],
    clubs:['@br-amazonas','@br-manaus','Nacional-AM','São Raimundo-AM','Manauara','Parintins','Princesa do Solimões','Itacoatiara']},
  PB:{name:'Campeonato Paraibano', fmt:'rr', q:'top4', ko:[['Semifinal',2],['Final',2]],
    clubs:['Atlético-PB','@br-botafogo-pb','@br-campinense','Confiança-PB','Esporte de Patos','Nacional de Patos','Pombal','Serra Branca','Sousa','@br-treze']},
  SE:{name:'Campeonato Sergipano', fmt:'rr', q:'top4', ko:[['Semifinal',2],['Final',2]],
    clubs:['@br-confianca','@br-itabaiana','Sergipe','América-SE','Atlético Gloriense','Dorense','Falcon','Guarany-SE','Desportiva Aracaju','Lagarto']},
  MA:{name:'Campeonato Maranhense', fmt:'rr', q:'top4', ko:[['Semifinal',1],['Final',2]],
    clubs:['@br-maranhao','Imperatriz','@br-sampaio-correa','Moto Club','IAPE','Luminense','ITZ Sport','Tuntum']},
  RN:{name:'Campeonato Potiguar', fmt:'rr', q:'top4', ko:[['Semifinal',2],['Final',2]],
    clubs:['@br-abc','@br-america-rn','Globo','Laguna','Potiguar de Mossoró','Santa Cruz-RN','QFC','Assu']},
  PI:{name:'Campeonato Piauiense', fmt:'rr', q:'top4', ko:[['Semifinal',2],['Final',2]],
    clubs:['@br-altos','Fluminense-PI','Parnahyba','Oeirense','Corisabbá','Atlético-PI','Piauí','Tiradentes-PI']},
  TO:{name:'Campeonato Tocantinense', fmt:'rr', q:'top4', ko:[['Semifinal',1],['Final',1]],
    clubs:['@br-tocantinopolis','Araguaína','União Carmolandense','Gurupi','Palmas','Capital-TO','Interporto','Tocantins EC']},
};

const slugOf = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
/* clube de estadual fora das Séries A–D (o mesmo objeto serve à Copa do Brasil e ao estadual) */
function brxTeam(d, name){
  const id = 'bx-'+slugOf(name);
  const have = ((d.w && d.w.cups) || []).flatMap(c=>c.extra||[]).find(t=>t.id===id);
  if(have) return have;
  const x = BRX[name] || {short:slugOf(name).replace(/-/g,'').slice(0,3).toUpperCase(), c1:'#1e5bc6', c2:'#ffffff', rep:1};
  const t = {id, name, short:x.short, flag:CC_FLAG.br, cc:'br', reg:'br', c1:x.c1, c2:x.c2, rep:x.rep, real:true};
  t.str = baseStr(t.rep, d.level==='base' ? 'base' : 'principal') + (d.mode==='treinador' && typeof diffOf==='function' && diffOf(d) ? diffOf(d).rival : 0);
  return t;
}

/* 1-fatoração: rodadas em que cada time joga uma vez, só entre quem "pode" se enfrentar */
function estFactor(ids, can, nR){
  const key = (a,b) => a<b ? a+'|'+b : b+'|'+a;
  for(let tries=0; tries<300; tries++){
    const used = new Set(), rounds = []; let ok = true;
    for(let r=0; r<nR && ok; r++){
      let steps = 0;
      const rec = rest => { if(!rest.length) return []; if(++steps > 4000) return null; const a = rest[0];
        for(const b of shuffle(rest.slice(1))) if(can(a,b) && !used.has(key(a,b))){ const sub = rec(rest.filter(x=>x!==a && x!==b)); if(sub) return [[a,b], ...sub]; }
        return null; };
      const m = rec(shuffle(ids.slice()));
      if(!m) ok = false; else { rounds.push(m); m.forEach(([a,b])=>used.add(key(a,b))); }
    }
    if(ok){ // mando equilibrado
      const home = {}; ids.forEach(id=>home[id]=0);
      return rounds.map(rd=>rd.map(([a,b])=>{ const h = home[a]<home[b] ? a : home[b]<home[a] ? b : (Math.random()<.5 ? a : b); home[h]++; return h===a ? [a,b] : [b,a]; }));
    }
  }
  return null;
}
/* chaveamento do mata-mata a partir da fórmula */
function estSpecs(q, n){
  if(q==='pe') return [[[3,6],[4,5]], [[1,'w1'],[2,'w0']], [['w0','w1']]].slice(-n);
  if(q==='top2') return [[[1,2]]];
  const s0 = (q==='top8' || q==='g4') ? [[1,8],[4,5],[2,7],[3,6]] : [[1,4],[2,3]];
  const out = [s0]; let m = s0.length;
  while(out.length < n){ m = Math.max(1, m/2); out.push(Array.from({length:m}, (_,i)=>['w'+(2*i), 'w'+(2*i+1)])); }
  return out;
}
function estDesc(E){
  const n = E.ids.length, G = E.groups;
  const f1 = E.fmt==='cross' ? `${G.length} grupos de ${G[0].length}, contra os times dos outros grupos (${E.fixtures.length} rodadas)` : `turno único (${E.fixtures.length} rodadas)`;
  const qq = {top8:'8 melhores', top4:'4 melhores', g4:'4 melhores de cada grupo', g2:'2 melhores de cada grupo', mg:'líderes dos grupos e o melhor 2º', pe:'1º e 2º direto na semi; 3º a 6º jogam a 2ª fase', top2:'2 melhores'}[E.q] || '';
  const k = E.ko.map(K=>`${K.name.toLowerCase()} ${K.legs===2 ? 'em ida e volta' : 'em jogo único'}`).join(', ');
  return `${n} clubes • ${f1} • avançam: ${qq} • ${k}`;
}
function makeEstadual(d){
  const D = EST_DEF[BR_UF[d.clubId]]; if(!D) return null;
  const teams = [];
  const idOf = x => { if(x[0]==='@') return x.slice(1); const t = brxTeam(d, x); teams.push(t); return t.id; };
  let groups = D.groups ? D.groups.map(g=>g.map(idOf)) : null;
  let ids = groups ? groups.flat() : D.clubs.map(idOf);
  // o seu clube fora da lista do ano (ex.: caiu no estadual anterior) entra na vaga do convidado mais fraco
  if(!ids.includes(d.clubId)){
    const cand = teams.slice().sort((a,b)=>a.rep-b.rep)[0];
    if(cand){ const swap = arr => arr.map(x=>x===cand.id ? d.clubId : x); ids = swap(ids); if(groups) groups = groups.map(swap); teams.splice(teams.indexOf(cand), 1); }
  }
  const strOf = id => { const t = teams.find(x=>x.id===id) || teamOf(d, id); return (t && (t.str || baseStr(t.rep||1,'principal'))) || 50; };
  if(D.split){   // grupos sorteados por potes (os mais fortes separados)
    const ord = ids.slice().sort((a,b)=>strOf(b)-strOf(a)); groups = Array.from({length:D.split}, ()=>[]);
    for(let i=0;i<ord.length;i+=D.split){ const pot = shuffle(ord.slice(i, i+D.split)); pot.forEach((id,k)=>groups[k].push(id)); }
  }
  let fixtures;
  if(D.fmt==='cross'){ const gOf = id => groups.findIndex(g=>g.includes(id)); fixtures = estFactor(ids, (a,b)=>gOf(a)!==gOf(b), ids.length - groups[0].length); }
  if(!fixtures){ const rr = roundRobin(shuffle(ids.slice())).slice(0, ids.length-1); fixtures = rr.slice(0, D.rounds || rr.length); }
  const specs = estSpecs(D.q, D.ko.length);
  const E = {v:2, id:'est', uf:BR_UF[d.clubId], name:D.name, fmt:D.fmt==='cross' && groups ? 'cross' : 'rr', groups: D.fmt==='cross' ? groups : null, ids, q:D.q, teams, fixtures, results:[],
    ko: D.ko.map((k,s)=>({name:k[0], legs:k[1], spec:specs[s], pairs:null, res:{}, pen:{}, win:{}})), seeds:null, champion:null};
  E.desc = estDesc(E);
  return E;
}

/* ---------- datas: de 11/jan a 8/mar, sem cair no dia de jogo da liga ---------- */
function estEvents(d, busy){
  const E = d.w.est, y = d.w.season, nP = E.fixtures.length, legs = E.ko.flatMap((K,s)=>Array.from({length:K.legs}, (_,leg)=>({s, leg})));
  const tot = nP + legs.length, a = dIdx(y,0,11), b = dIdx(y,2,8), step = (b-a)/Math.max(1, tot-1), B = new Set(busy||[]);
  const dayAt = i => { let x = Math.round(a + i*step); for(let k=0;k<2 && B.has(x);k++) x++; return x; };
  const ev = [];
  for(let r=0;r<nP;r++) ev.push({type:'match', comp:'est', r, day: dayAt(r)});
  legs.forEach((L,j)=>ev.push({type:'match', comp:'est', k:'ko', s:L.s, leg:L.leg, day: dayAt(nP+j)}));
  return ev;
}
const estEv = (E, e) => e.k==='f' ? {s:E.ko.length-1, leg:0} : {s:e.s, leg:e.leg||0};

/* ---------- tabelas ---------- */
function estRows(d, ids){
  const E = d.w.est, rows = {}, R = ids;
  R.forEach(id=>rows[id]={t:teamOf(d,id), j:0,v:0,e:0,dr:0,gp:0,gc:0,pts:0});
  E.results.forEach((res,r)=>res && res.forEach((sc,i)=>{ if(!sc) return; const [h,a] = E.fixtures[r][i], H=rows[h], A=rows[a];
    if(H){ H.j++; H.gp+=sc[0]; H.gc+=sc[1]; if(sc[0]>sc[1]){H.v++;H.pts+=3;} else if(sc[0]<sc[1]) H.dr++; else {H.e++;H.pts++;} }
    if(A){ A.j++; A.gp+=sc[1]; A.gc+=sc[0]; if(sc[1]>sc[0]){A.v++;A.pts+=3;} else if(sc[1]<sc[0]) A.dr++; else {A.e++;A.pts++;} } }));
  return Object.values(rows).filter(r=>r.t).sort((x,y)=>y.pts-x.pts || (y.gp-y.gc)-(x.gp-x.gc) || y.gp-x.gp || y.v-x.v);
}
function estIds(E){ return E.ids || [E.mine, ...(E.teams||[]).map(t=>t.id)].filter(Boolean); }
function estStandings(d){ return estRows(d, estIds(d.w.est)); }
function estGroupTable(d, gi){ return estRows(d, d.w.est.groups[gi]); }
function estPhaseDone(E){ return E.fixtures.every((_,r)=>E.results[r]); }
function estSeeds(d){
  const E = d.w.est; if(E.seeds) return E.seeds; if(!estPhaseDone(E)) return null;
  const all = estStandings(d).map(r=>r.t.id), byAll = (a,b)=>all.indexOf(a)-all.indexOf(b);
  let S = all;
  if((E.q==='g4' || E.q==='g2') && E.groups){ const k = E.q==='g4' ? 4 : 2, T = E.groups.map((g,gi)=>estGroupTable(d,gi).map(r=>r.t.id)); S = [];
    for(let p=0;p<k;p++) S.push(...T.map(t=>t[p]).filter(Boolean).sort(byAll)); }
  else if(E.q==='mg' && E.groups){ const T = E.groups.map((g,gi)=>estGroupTable(d,gi).map(r=>r.t.id)); S = [...T.map(t=>t[0]).sort(byAll), T.map(t=>t[1]).sort(byAll)[0]]; }
  E.seeds = S; return S;
}
/* confrontos de uma fase (o mais bem colocado é o primeiro: decide em casa) */
function estPairs(d, s){
  const E = d.w.est, K = E.ko[s]; if(!K) return null; if(K.pairs) return K.pairs;
  const S = estSeeds(d); if(!S) return null;
  const side = x => typeof x==='number' ? S[x-1] : (s>0 ? E.ko[s-1].win[+String(x).slice(1)] : null);
  const P = [];
  for(const [a,b] of K.spec){ const A = side(a), B = side(b); if(!A || !B) return null; P.push(S.indexOf(A) <= S.indexOf(B) ? [A,B] : [B,A]); }
  K.pairs = P; return P;
}
function estLegGame(K, p, leg){ return K.legs===2 && leg===0 ? [p[1], p[0]] : [p[0], p[1]]; }
/* placar agregado do confronto, do ponto de vista de p[0] */
function estTie(K, i){
  const p = K.pairs && K.pairs[i]; if(!p) return null; let a = 0, b = 0, n = 0;
  for(let l=0;l<K.legs;l++){ const r = K.res[i+'-'+l]; if(!r) continue; n++; const g = estLegGame(K, p, l); if(g[0]===p[0]){ a+=r[0]; b+=r[1]; } else { a+=r[1]; b+=r[0]; } }
  let pen = null; const pr = K.pen[i];
  if(pr){ const g = estLegGame(K, p, K.legs-1); pen = g[0]===p[0] ? pr : [pr[1], pr[0]]; }
  return {agg:[a,b], pen, done: n===K.legs, w: K.win[i] || null};
}
function estCloseLeg(d, s, leg){
  const E = d.w.est, K = E.ko[s], P = K.pairs; if(!P || leg !== K.legs-1) return;
  P.forEach((p,i)=>{ if(K.win[i]) return; const T = estTie(K, i); if(!T || !T.done) return;
    if(T.agg[0]===T.agg[1] && !K.pen[i]){ const g = estLegGame(K, p, leg); K.pen[i] = penalties(teamOf(d,g[0]).str, teamOf(d,g[1]).str); }
    const T2 = estTie(K, i); K.win[i] = T2.agg[0]>T2.agg[1] || (T2.agg[0]===T2.agg[1] && T2.pen && T2.pen[0]>T2.pen[1]) ? p[0] : p[1];
    if(p.includes(d.clubId) && K.win[i]!==d.clubId && s < E.ko.length-1) news(d,'circle-x',`${myTeam(d).name} é eliminado do ${E.name} (${K.name.toLowerCase()}).`); });
  if(s===E.ko.length-1 && K.win[0] && !E.champion){
    E.champion = K.win[0];
    if(E.champion===d.clubId) winTrophy(d,'est',E.name); else news(d,'trophy',`${teamOf(d,E.champion).name} é campeão do ${E.name}.`);
  }
}
function estSimLeg(d, s, leg, skipMine){
  const E = d.w.est, K = E.ko[s], P = estPairs(d, s); if(!P) return;
  P.forEach((p,i)=>{ if(K.res[i+'-'+leg] || (skipMine && p.includes(d.clubId))) return; const g = estLegGame(K, p, leg);
    const r = quickSim(teamOf(d,g[0]).str, teamOf(d,g[1]).str); K.res[i+'-'+leg] = r; creditMatch(d,'est',g,r); });
}

/* ---------- integração com calendário e partida ---------- */
function estMine(d, e){
  const E = d.w.est; if(!E) return false;
  if(e.k!=='ko' && e.k!=='f') return estIds(E).includes(d.clubId);
  const {s} = estEv(E, e), P = estPairs(d, s); return !!(P && P.some(p=>p.includes(d.clubId)));
}
function estFixture(d, e){
  const E = d.w.est;
  if(e.k==='ko' || e.k==='f'){
    const {s, leg} = estEv(E, e), K = E.ko[s], P = estPairs(d, s), i = P.findIndex(p=>p.includes(d.clubId)), p = P[i], g = estLegGame(K, p, leg), home = g[0]===d.clubId;
    let penRule = null;
    if(leg===K.legs-1){ if(K.legs===1) penRule = {my:0, opp:0};
      else { const r0 = K.res[i+'-0'], g0 = estLegGame(K, p, 0), mineH = g0[0]===d.clubId; penRule = r0 ? {my: mineH ? r0[0] : r0[1], opp: mineH ? r0[1] : r0[0]} : {my:0, opp:0}; } }
    return {home, opp:teamOf(d, home?g[1]:g[0]), comp:'est', compName:E.name, label: K.name + (K.legs===2 ? (leg ? ' • volta' : ' • ida') : ''), cup:true, est:true, k:'ko', s, leg, i, penRule};
  }
  const games = E.fixtures[e.r], i = games.findIndex(g=>g.includes(d.clubId)), g = games[i], home = g[0]===d.clubId;
  return {i, r:e.r, home, opp:teamOf(d, home?g[1]:g[0]), comp:'est', compName:E.name, label:`Rodada ${e.r+1}`, est:true};
}
function finishEst(d, M, score, pen, extra={}){
  const w = d.w, E = w.est, e = curEvent(d), pre = othersByIndex(extra.others);
  if(e.k==='ko' || e.k==='f'){
    const {s, leg} = estEv(E, e), K = E.ko[s], P = estPairs(d, s);
    P.forEach((p,i)=>{ const g = estLegGame(K, p, leg);
      if(p.includes(d.clubId)){ K.res[i+'-'+leg] = score; if(pen) K.pen[i] = pen; creditMatch(d,'est',g,score,extra.goals); }
      else if(pre[i]){ const o = pre[i]; K.res[i+'-'+leg] = o.final; creditMatch(d,'est',g,o.final,o.goals.map(x=>({t:g[x.s], n:x.n}))); } });
    estSimLeg(d, s, leg, true);
    estCloseLeg(d, s, leg);
  } else {
    E.results[e.r] = E.fixtures[e.r].map((g,i)=>{
      if(g.includes(d.clubId)) { creditMatch(d,'est',g,score,extra.goals); return score; }
      if(pre[i]){ const o = pre[i]; creditMatch(d,'est',g,o.final,o.goals.map(x=>({t:g[x.s], n:x.n}))); return o.final; }
      const r = quickSim(teamOf(d,g[0]).str, teamOf(d,g[1]).str); creditMatch(d,'est',g,r); return r; });
  }
  closeEvent(d); save();
}
/* rodada do estadual sem o seu time (fase eliminatória depois da sua queda) */
function simEstEvent(d, e){
  const E = d.w.est; if(!E) return '';
  if(e.k!=='ko' && e.k!=='f'){
    if(!E.results[e.r]) E.results[e.r] = E.fixtures[e.r].map(g=>{ const r = quickSim(teamOf(d,g[0]).str, teamOf(d,g[1]).str); creditMatch(d,'est',g,r); return r; });
    return '';
  }
  const {s, leg} = estEv(E, e), K = E.ko[s];
  if(!estPairs(d, s)) return '';
  estSimLeg(d, s, leg, false); estCloseLeg(d, s, leg);
  if(s < E.ko.length-1 || leg < K.legs-1 || !E.champion) return '';
  const p = K.pairs[0], T = estTie(K, 0);
  return `<h3>${icon('map-pin')} FINAL • ${esc(E.name).toUpperCase()}</h3><div class="pair"><span>${esc(teamOf(d,p[0]).name)}</span><i>${T.agg[0]} x ${T.agg[1]}${T.pen?` <small>(${T.pen[0]}-${T.pen[1]} pên.)</small>`:''}</i><span>${esc(teamOf(d,p[1]).name)}</span></div>
    <p class="muted" style="margin-top:10px">${icon('trophy')} Campeão: <b>${esc(teamOf(d,E.champion).name)}</b></p><button class="btn-next" style="width:100%;margin-top:14px" data-close>Continuar</button>`;
}
function estEvInfo(d, e){
  const E = d.w.est;
  if(e.k==='ko' || e.k==='f'){
    const {s, leg} = estEv(E, e), K = E.ko[s], P = estPairs(d, s), lab = K.name + (K.legs===2 ? (leg ? ' (volta)' : ' (ida)') : '');
    const i = P ? P.findIndex(p=>p.includes(d.clubId)) : -1;
    if(i<0) return {icon:'map-pin', comp:E.name, title:lab, text: P ? 'Sem o seu time' : 'A definir', mine:false};
    const g = estLegGame(K, P[i], leg), r = K.res[i+'-'+leg];
    return {icon:'map-pin', comp:E.name, title:lab, H:teamOf(d,g[0]), A:teamOf(d,g[1]), res: r ? (leg===K.legs-1 && K.pen[i] ? {g:r, pen:K.pen[i]} : r) : null, mine:true};
  }
  const fx = estFixture(d, e), H = fx.home?myTeam(d):fx.opp, A = fx.home?fx.opp:myTeam(d);
  return {icon:'map-pin', comp:E.name, title:`Rodada ${e.r+1}`, H, A, res: E.results[e.r] && E.results[e.r][fx.i], mine:true};
}
/* até onde o seu clube chegou: 5 campeão, 4 final, 3 semi, 2 quartas */
function estReach(d){
  const E = d.w.est; if(!E) return 0; if(E.champion===d.clubId) return 5;
  let r = 0; E.ko.forEach((K,s)=>{ if(K.pairs && K.pairs.some(p=>p.includes(d.clubId))) r = Math.max(r, 5 - (E.ko.length - s)); });
  return r;
}
function estZone(E, grouped){
  const n = {top8:8, top4:4, g4:4, g2:2, mg:1, pe:6, top2:2}[E.q] || 4;
  if(E.q==='pe') return p => p<=2 ? {k:'up'} : p<=6 ? {k:'pre'} : null;
  if(E.q==='mg') return p => p===1 ? {k:'up'} : p===2 ? {k:'pre'} : null;
  if((E.q==='g4' || E.q==='g2') && !grouped) return null;
  return p => p<=n ? {k:'up'} : null;
}
function estLegend(E){
  const t = {pe:'<span><i class="z-up"></i>Direto na semifinal</span><span><i class="z-pre"></i>2ª fase</span>', mg:'<span><i class="z-up"></i>Semifinal</span><span><i class="z-pre"></i>Melhor 2º vai à semi</span>'}[E.q] || '<span><i class="z-up"></i>Mata-mata</span>';
  return `<div class="legend2">${t}</div>`;
}
function estBracketHTML(d){
  const E = d.w.est;
  return `<div class="bracket">${E.ko.map((K,s)=>{ const P = estPairs(d, s);
    return `<div class="brc"><small>${esc(K.name)}${K.legs===2?' (ida e volta)':''}</small>${P ? P.map((p,i)=>{ const T = estTie(K, i), me = p.includes(d.clubId);
      const legs = []; for(let l=0;l<K.legs;l++){ const r = K.res[i+'-'+l]; if(r){ const g = estLegGame(K, p, l); legs.push(g[0]===p[0] ? `${r[0]}x${r[1]}` : `${r[1]}x${r[0]}`); } }
      const sc = T && legs.length ? `${T.agg[0]} x ${T.agg[1]}${T.pen?` <small>(${T.pen[0]}-${T.pen[1]} pên.)</small>`:''}` : 'x';
      return `<div class="bm ${me?'me':''}"><span class="${T&&T.w===p[0]?'win':''}">${esc(teamOf(d,p[0]).short)}</span><i>${sc}</i><span class="${T&&T.w===p[1]?'win':''}">${esc(teamOf(d,p[1]).short)}</span>${K.legs===2&&legs.length?`<small class="legs">${legs.join(' • ')}</small>`:''}</div>`; }).join('') : '<div class="bm tbd">A definir</div>'}</div>`; }).join('')}</div>`;
}
/* tela de competições: tabelas (por grupo quando a vaga é por grupo) + mata-mata */
function estBodyHTML(d){
  const E = d.w.est, grouped = E.groups && ['g4','g2','mg'].includes(E.q);
  let tables = '';
  if(grouped) tables = E.groups.map((g,gi)=>`<div class="sec-title">GRUPO ${String.fromCharCode(65+gi)}</div>${tableHTML(d, estGroupTable(d,gi), estZone(E,true))}`).join('') + estLegend(E);
  else tables = `<div class="sec-title">CLASSIFICAÇÃO${E.groups?' GERAL':''}</div>${tableHTML(d, estStandings(d), estZone(E,false))}${estLegend(E)}`
    + (E.groups ? `<p class="muted" style="font-size:12px;margin-top:6px">${E.groups.map((g,gi)=>`<b>Grupo ${String.fromCharCode(65+gi)}:</b> ${g.map(id=>esc(teamOf(d,id).short)).join(', ')}`).join(' • ')}</p>` : '');
  const left = `<div class="card mine"><div class="mh2">${icon('map-pin')}<div><b>${esc(E.name)}</b><small>${esc(E.desc||'')}</small></div>${E.champion?`<span class="pill">${E.champion===d.clubId?'Campeão':'Encerrado'}</span>`:''}</div>
      ${E.champion?`<p class="muted" style="margin-top:8px">${icon('trophy')} Campeão: <b style="color:var(--text)">${esc(teamOf(d,E.champion).name)}</b></p>`:''}</div>${tables}`;
  const right = `<div class="sec-title">MATA-MATA</div>${estBracketHTML(d)}<div class="sec-title">ARTILHARIA</div>${scorersHTML(d,'est')}`;
  return {left, right};
}
function estTableOf(d, M){
  const E = d.w.est;
  if(M.k==='ko') return {ko: estBracketHTML(d), title:'MATA-MATA'};
  const grouped = E.groups && ['g4','g2','mg'].includes(E.q);
  if(grouped){ const gi = E.groups.findIndex(g=>g.includes(d.clubId)); return {rows: estGroupTable(d, gi), zone: estZone(E,true), legend: estLegend(E), title:`GRUPO ${String.fromCharCode(65+gi)}`}; }
  return {rows: estStandings(d), zone: estZone(E,false), legend: estLegend(E), title:'CLASSIFICAÇÃO'};
}

/* ---------- clubes reais nas copas continentais (no lugar dos gerados) ---------- */
const POOL_FLAG = {cl:'🇨🇱', co:'🇨🇴', py:'🇵🇾', pe:'🇵🇪', ec:'🇪🇨', bo:'🇧🇴', ve:'🇻🇪', nl:'🇳🇱', be:'🇧🇪', tr:'🇹🇷', sc:'🏴󠁧󠁢󠁳󠁣󠁴󠁿', at:'🇦🇹', ch:'🇨🇭', gr:'🇬🇷', cz:'🇨🇿', hr:'🇭🇷', dk:'🇩🇰', ua:'🇺🇦', rs:'🇷🇸'};
const POOL_REAL = {
  cl:'Colo-Colo|COL|#ffffff|#111111|4;Universidad de Chile|UCH|#1e5bc6|#c8102e|3;Universidad Católica|UCA|#ffffff|#1e5bc6|3;Palestino|PAL|#0f7a3a|#c8102e|2;Coquimbo Unido|COQ|#f7c600|#111111|2;O\'Higgins|OHI|#6cace4|#ffffff|2',
  co:'Atlético Nacional|NAC|#0f7a3a|#ffffff|4;Millonarios|MIL|#1e5bc6|#ffffff|3;América de Cali|AME|#c8102e|#ffffff|3;Junior|JUN|#c8102e|#ffffff|3;Santa Fe|SFE|#c8102e|#ffffff|3;Deportes Tolima|TOL|#7a1f3d|#f7c600|2',
  py:'Olimpia|OLI|#ffffff|#111111|4;Cerro Porteño|CER|#c8102e|#1e5bc6|4;Libertad|LIB|#111111|#ffffff|3;Guaraní|GUA|#f7c600|#111111|2;Nacional-PAR|NAC|#ffffff|#1e5bc6|2;Sportivo Luqueño|LUQ|#f7c600|#1e5bc6|2',
  pe:'Universitario|UNI|#f2e6c9|#7a1f3d|3;Alianza Lima|ALI|#13294b|#ffffff|3;Sporting Cristal|CRI|#6cace4|#ffffff|3;Melgar|MEL|#c8102e|#111111|2;Cienciano|CIE|#c8102e|#ffffff|2;Cusco FC|CUS|#f7c600|#111111|2',
  ec:'LDU Quito|LDU|#ffffff|#1e5bc6|4;Independiente del Valle|IDV|#13294b|#111111|4;Barcelona SC|BSC|#f7c600|#111111|3;Emelec|EME|#1e5bc6|#ffffff|3;Aucas|AUC|#f7c600|#c8102e|2;Universidad Católica-EQU|UCE|#1e5bc6|#ffffff|2',
  bo:'Bolívar|BOL|#6cace4|#ffffff|3;The Strongest|STR|#f7c600|#111111|3;Always Ready|ARE|#c8102e|#ffffff|2;Blooming|BLO|#6cace4|#ffffff|2;Wilstermann|WIL|#c8102e|#1e5bc6|2;Oriente Petrolero|ORI|#0f7a3a|#ffffff|2',
  ve:'Caracas|CAR|#c8102e|#ffffff|2;Deportivo Táchira|TAC|#f7c600|#111111|2;Universidad Central|UCV|#f2e6c9|#13294b|2;Carabobo|CRB|#7a1f3d|#ffffff|2;Monagas|MNG|#1e5bc6|#ffffff|2;Academia Puerto Cabello|APC|#e86a10|#1e5bc6|2',
  nl:'Ajax|AJA|#ffffff|#c8102e|4;PSV|PSV|#c8102e|#ffffff|4;Feyenoord|FEY|#c8102e|#ffffff|4;AZ Alkmaar|AZ|#c8102e|#ffffff|3;Twente|TWE|#c8102e|#ffffff|3;Utrecht|UTR|#c8102e|#ffffff|3',
  be:'Club Brugge|BRU|#111111|#1e5bc6|4;Anderlecht|AND|#6b2fa0|#ffffff|3;Union Saint-Gilloise|USG|#f7c600|#1e5bc6|3;Genk|GNK|#1e5bc6|#ffffff|3;Gent|GNT|#1e5bc6|#ffffff|3;Standard Liège|STA|#c8102e|#ffffff|3',
  tr:'Galatasaray|GAL|#c8102e|#f7c600|4;Fenerbahçe|FEN|#13294b|#f7c600|4;Beşiktaş|BJK|#111111|#ffffff|4;Trabzonspor|TRA|#7a1f3d|#6cace4|3;Başakşehir|IBF|#e86a10|#13294b|3;Samsunspor|SAM|#c8102e|#ffffff|2',
  sc:'Celtic|CEL|#0f7a3a|#ffffff|4;Rangers|RAN|#1e5bc6|#ffffff|4;Hearts|HEA|#7a1f3d|#ffffff|2;Aberdeen|ABE|#c8102e|#ffffff|2;Hibernian|HIB|#0f7a3a|#ffffff|2;Motherwell|MOT|#f7c600|#7a1f3d|2',
  at:'Red Bull Salzburg|RBS|#ffffff|#c8102e|4;Sturm Graz|STU|#111111|#ffffff|3;Rapid Wien|RAP|#0f7a3a|#ffffff|3;LASK|LAS|#111111|#ffffff|3;Austria Wien|AUS|#6b2fa0|#ffffff|2;Wolfsberger AC|WAC|#111111|#ffffff|2',
  ch:'Young Boys|YB|#f7c600|#111111|3;Basel|BAS|#c8102e|#1e5bc6|3;Servette|SER|#7a1f3d|#ffffff|3;Lugano|LUG|#111111|#ffffff|2;Zürich|ZUR|#ffffff|#1e5bc6|2;St. Gallen|STG|#0f7a3a|#ffffff|2',
  gr:'Olympiacos|OLY|#c8102e|#ffffff|4;Panathinaikos|PAO|#0f7a3a|#ffffff|3;PAOK|PAO|#111111|#ffffff|3;AEK Atenas|AEK|#f7c600|#111111|3;Aris|ARI|#f7c600|#111111|2;Asteras Tripolis|AST|#f7c600|#1e5bc6|2',
  cz:'Sparta Praga|SPA|#7a1f3d|#ffffff|3;Slavia Praga|SLA|#c8102e|#ffffff|3;Viktoria Plzeň|PLZ|#c8102e|#1e5bc6|3;Baník Ostrava|BAN|#6cace4|#ffffff|2;Slovan Liberec|LIB|#ffffff|#1e5bc6|2;Mladá Boleslav|MLB|#1e5bc6|#ffffff|2',
  hr:'Dinamo Zagreb|DIN|#1e5bc6|#ffffff|3;Hajduk Split|HAJ|#ffffff|#1e5bc6|3;Rijeka|RIJ|#ffffff|#6cace4|3;Osijek|OSI|#1e5bc6|#ffffff|2;Lokomotiva|LOK|#1e5bc6|#ffffff|2;Varaždin|VAR|#e86a10|#111111|2',
  dk:'Copenhague|FCK|#ffffff|#1e5bc6|3;Midtjylland|FCM|#111111|#c8102e|3;Brøndby|BRO|#f7c600|#1e5bc6|3;AGF|AGF|#ffffff|#1e5bc6|2;Nordsjælland|FCN|#c8102e|#ffffff|2;Silkeborg|SIL|#c8102e|#ffffff|2',
  ua:'Shakhtar Donetsk|SHA|#e86a10|#111111|4;Dínamo de Kiev|DYN|#ffffff|#1e5bc6|3;Polissya Zhytomyr|POL|#0f7a3a|#f7c600|2;Kryvbas|KRY|#c8102e|#ffffff|2;Oleksandriya|OLE|#f7c600|#111111|2;Zorya Luhansk|ZOR|#111111|#ffffff|2',
  rs:'Estrela Vermelha|CZV|#c8102e|#ffffff|4;Partizan|PAR|#111111|#ffffff|3;TSC Bačka Topola|TSC|#1e5bc6|#ffffff|2;Vojvodina|VOJ|#c8102e|#ffffff|2;Čukarički|CUK|#111111|#f7c600|2;Radnički Niš|RAD|#c8102e|#1e5bc6|2',
};
function poolData(cc){ return (POOL_REAL[cc]||'').split(';').filter(Boolean).map(s=>{ const [name,short,c1,c2,rep] = s.split('|'); return {name, short, c1, c2, rep:+rep}; }); }
function realPool(d, cc){
  const reg = SA_CC.includes(cc) ? 'am' : 'eu';
  return poolData(cc).map(x=>{ const t = {id:'rp-'+cc+'-'+slugOf(x.name), ...x, flag:CC_FLAG[cc] || POOL_FLAG[cc] || '', cc, reg, real:true}; t.str = baseStr(t.rep, d.level); return t; });
}
/* convidados da Copa do Brasil: clubes reais dos estaduais */
function brCupGuests(d, n){
  return shuffle(Object.keys(BRX)).slice(0, n).map(name=>brxTeam(d, name));
}
/* copas nacionais: as vagas extras vão para clubes reais das divisões de baixo */
function realCupExtras(d, cc, have, n){
  const w = d.w, inLeagues = new Set(Object.values(w.leagues||{}).flatMap(L=>L.teams.map(t=>t.id)));
  const lower = shuffle(Object.values(w.leagues||{}).filter(L=>L.cc===cc && L.key!==w.lk).flatMap(L=>L.teams.map(t=>t.id))).filter(id=>!have.includes(id)).slice(0, n);
  const ids = lower.slice(), extra = [];
  if(ids.length < n){
    const pool = shuffle(CLUBS.filter(c=>c.cc===cc && !have.includes(c.id) && !inLeagues.has(c.id))).slice(0, n - ids.length);
    pool.forEach(c=>{ const t = {...c, str: baseStr(c.rep||2, d.level)}; extra.push(t); ids.push(t.id); });
  }
  if(ids.length < n){ const f = fillerTeams(d, cc, n - ids.length, 1, 3); extra.push(...f); ids.push(...f.map(t=>t.id)); }
  return {ids, extra};
}

/* ---------- saves antigos ---------- */
function sortCal(w){
  const ord = e => e.type==='draw' ? 0 : e.type==='match' ? (e.comp==='liga' ? 2 : 1) : 3;
  w.cal.sort((a,b)=>a.day-b.day || ord(a)-ord(b)); w.cal.forEach((e,i)=>e.id=i); w.ci = w.cal.findIndex(e=>!e.done);
}
function migrateRealComps(d){
  const w = d.w; if(!w) return;
  // pools continentais: troca nomes gerados pelos reais (os ids continuam, então nada se perde)
  Object.entries(w.pool||{}).forEach(([cc,arr])=>{ const R = poolData(cc); arr.forEach((t,i)=>{ const x = R[i]; if(!t.filler || !x) return;
    Object.assign(t, {name:x.name, short:x.short, c1:x.c1, c2:x.c2, flag:CC_FLAG[cc] || POOL_FLAG[cc] || t.flag, filler:false, real:true}); }); });
  // estadual no formato antigo
  const E = w.est;
  if(E && E.v!==2){
    const notStarted = !(E.results||[]).some(Boolean) && !(w.cal||[]).some(e=>e.comp==='est' && e.done) && (w.date||0) < dIdx(w.season,0,11);
    if(notStarted && EST_DEF[BR_UF[d.clubId]] && w.cal){
      w.est = makeEstadual(d); w.cal = w.cal.filter(e=>e.comp!=='est');
      if(w.est){ const busy = w.cal.filter(e=>e.type==='match' && e.comp==='liga').map(e=>e.day); w.cal.push(...estEvents(d, busy)); }
      sortCal(w); resetTeamIndex();
    } else {
    // já começou: mantém a fase de pontos e a final em jogo único entre os 2 primeiros
    E.v = 2; E.fmt = 'rr'; E.groups = null; E.q = 'top2'; E.ids = [d.clubId, ...(E.teams||[]).map(t=>t.id)];
    E.ko = [{name:'Final', legs:1, spec:[[1,2]], pairs: E.final && E.final.pair ? [E.final.pair] : null, res:{}, pen:{}, win:{}}];
    if(E.final && E.final.res){ E.ko[0].res['0-0'] = E.final.res.g; if(E.final.res.pen) E.ko[0].pen[0] = E.final.res.pen; if(E.champion) E.ko[0].win[0] = E.champion; }
    E.desc = `${E.ids.length} clubes • ${E.fixtures.length} rodadas e a final entre os 2 primeiros`;
  } }
  // convidados da Copa do Brasil
  const used = new Set(Object.values(w.leagues||{}).flatMap(L=>L.teams.map(t=>t.name)).concat(((w.est||{}).teams||[]).map(t=>t.name)));
  const free = shuffle(Object.keys(BRX).filter(n=>!used.has(n)));
  (w.cups||[]).forEach(c=>{ if(c.id!=='cdb') return; (c.extra||[]).forEach(t=>{ if(!t.filler || !free.length) return; const n = free.pop(), x = BRX[n];
    Object.assign(t, {name:n, short:x.short, c1:x.c1, c2:x.c2, filler:false, real:true}); }); });

}
