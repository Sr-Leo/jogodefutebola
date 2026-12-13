/* =========================================================
   DADOS FIXOS DO JOGO
   ========================================================= */
const NATIONS = [
  ['BR','Brasil','🇧🇷'],['AR','Argentina','🇦🇷'],['PT','Portugal','🇵🇹'],['UY','Uruguai','🇺🇾'],
  ['CO','Colômbia','🇨🇴'],['ES','Espanha','🇪🇸'],['IT','Itália','🇮🇹'],['FR','França','🇫🇷'],
  ['DE','Alemanha','🇩🇪'],['GB','Inglaterra','🇬🇧'],['NL','Holanda','🇳🇱'],['MX','México','🇲🇽'],
  ['US','Estados Unidos','🇺🇸'],['JP','Japão','🇯🇵'],['NG','Nigéria','🇳🇬'],['AO','Angola','🇦🇴']
];
const COACH_STYLES = [
  {id:'retranca',name:'Retranca',icon:'shield',tire:.85,tl:'baixo',desc:'Linhas baixas, defesa sólida e poucos espaços.'},
  {id:'ofensivo',name:'Ofensivo',icon:'zap',tire:1.3,tl:'alto',desc:'Pressão alta e muita gente no ataque.'},
  {id:'posse',name:'Posse de bola',icon:'repeat',tire:.95,tl:'médio',desc:'Toques curtos e controle do ritmo.'},
  {id:'contra',name:'Contra-ataque',icon:'fast-forward',tire:1.12,tl:'médio',desc:'Recupera e sai em velocidade.'}
];
/* quem leva vantagem sobre quem (pedra-papel-tesoura tático) */
/* desgaste por estilo: pressão alta cansa mais, linhas baixas poupam */
const styleTire = id => (COACH_STYLES.find(s=>s.id===id) || {tire:1}).tire;
const STYLE_BEATS = {contra:'ofensivo', ofensivo:'retranca', retranca:'posse', posse:'contra'};
const STYLE_MULT  = {ofensivo:{att:1.25,def:1.2}, retranca:{att:.75,def:.7}, posse:{att:1.0,def:.85}, contra:{att:.95,def:.95}};

const PLAYER_STYLES = [
  {id:'velocista',name:'Velocista',icon:'wind',desc:'Arranque e corrida nas costas da zaga.',attr:'velocidade'},
  {id:'armador',name:'Armador',icon:'crosshair',desc:'Visão de jogo e passes decisivos.',attr:'passe'},
  {id:'finalizador',name:'Finalizador',icon:'goal',desc:'Faro de gol dentro da área.',attr:'finalizacao'},
  {id:'muralha',name:'Muralha',icon:'brick-wall',desc:'Desarmes, força e marcação.',attr:'defesa'}
];
const POSITIONS = [['GOL','Goleiro'],['ZAG','Zagueiro'],['LD','Lateral direito'],['LE','Lateral esquerdo'],['VOL','Volante'],['MC','Meio-campo'],
  ['MD','Meia direita'],['ME','Meia esquerda'],['MEI','Meia atacante'],['PD','Ponta direita'],['PE','Ponta esquerda'],['SA','Segundo atacante'],['ATA','Centroavante']];
const POS_ORDER = Object.fromEntries(POSITIONS.map((p,i)=>[p[0],i]));
const POS_GROUP = {GOL:'gk',ZAG:'def',LD:'def',LE:'def',VOL:'mid',MC:'mid',MD:'mid',ME:'mid',MEI:'mid',PD:'att',PE:'att',SA:'att',ATA:'att'};
const FEET = ['Direito','Esquerdo','Ambidestro'];
const ATTRS = [['velocidade','Velocidade'],['passe','Passe'],['finalizacao','Finalização'],['resistencia','Resistência'],['defesa','Defesa']];
const OVR_WEIGHTS = {
  ATA:{finalizacao:.45,velocidade:.2,resistencia:.15,passe:.1,defesa:.1},
  SA: {finalizacao:.35,passe:.25,velocidade:.2,resistencia:.1,defesa:.1},
  PD: {velocidade:.35,finalizacao:.25,passe:.2,resistencia:.1,defesa:.1},
  PE: {velocidade:.35,finalizacao:.25,passe:.2,resistencia:.1,defesa:.1},
  MEI:{passe:.4,finalizacao:.25,velocidade:.15,resistencia:.1,defesa:.1},
  MD: {velocidade:.3,passe:.3,finalizacao:.15,resistencia:.15,defesa:.1},
  ME: {velocidade:.3,passe:.3,finalizacao:.15,resistencia:.15,defesa:.1},
  MC: {passe:.35,resistencia:.2,defesa:.15,velocidade:.15,finalizacao:.15},
  VOL:{defesa:.3,passe:.3,resistencia:.2,velocidade:.1,finalizacao:.1},
  LD: {velocidade:.3,defesa:.3,resistencia:.2,passe:.15,finalizacao:.05},
  LE: {velocidade:.3,defesa:.3,resistencia:.2,passe:.15,finalizacao:.05},
  ZAG:{defesa:.5,resistencia:.2,velocidade:.15,passe:.1,finalizacao:.05},
  GOL:{defesa:.6,resistencia:.2,passe:.1,velocidade:.1,finalizacao:0}
};

/* Clubes fictícios (nomes e escudos originais). cc = país */
/* clubes fictícios das versões antigas (carreiras salvas antes dos dados reais continuam funcionando) */
const LEGACY_CLUBS = [
  {id:'gua',name:'Guanabara FC',short:'GUA',flag:'🇧🇷',cc:'br',reg:'br',league:'Brasil • Série A',c1:'#c8102e',c2:'#111111',rep:5,budget:180},
  {id:'pau',name:'Paulistânia',short:'PAU',flag:'🇧🇷',cc:'br',reg:'br',league:'Brasil • Série A',c1:'#f2f2f2',c2:'#111111',rep:4,budget:150},
  {id:'pam',name:'Pampa Porto',short:'PAM',flag:'🇧🇷',cc:'br',reg:'br',league:'Brasil • Série A',c1:'#1e5bc6',c2:'#0a0a0a',rep:4,budget:120},
  {id:'mir',name:'Minas Real',short:'MIR',flag:'🇧🇷',cc:'br',reg:'br',league:'Brasil • Série A',c1:'#1a3f9c',c2:'#ffffff',rep:4,budget:110},
  {id:'bat',name:'Baía Tricolor',short:'BAT',flag:'🇧🇷',cc:'br',reg:'br',league:'Brasil • Série B',c1:'#0b4ea2',c2:'#e63946',rep:3,budget:50},
  {id:'ldn',name:'Leões do Norte',short:'LDN',flag:'🇧🇷',cc:'br',reg:'br',league:'Brasil • Série B',c1:'#d62828',c2:'#f7c600',rep:2,budget:35},
  {id:'sec',name:'Sertão EC',short:'SEC',flag:'🇧🇷',cc:'br',reg:'br',league:'Brasil • Série C',c1:'#2a9d8f',c2:'#ffffff',rep:1,budget:8},
  {id:'plj',name:'Plata Juniors',short:'PLJ',flag:'🇦🇷',cc:'ar',reg:'am',league:'Argentina • Primera',c1:'#0d47a1',c2:'#ffd200',rep:4,budget:90},
  {id:'cmo',name:'Celeste Montevidéu',short:'CMO',flag:'🇺🇾',cc:'uy',reg:'am',league:'Uruguai • Primera',c1:'#6cace4',c2:'#ffffff',rep:3,budget:30},
  {id:'lat',name:'Lisboa Atlântico',short:'LAT',flag:'🇵🇹',cc:'pt',reg:'eu',league:'Portugal • Liga',c1:'#0f7a3a',c2:'#ffffff',rep:4,budget:140},
  {id:'rme',name:'Real Meseta',short:'RME',flag:'🇪🇸',cc:'es',reg:'eu',league:'Espanha • Primera',c1:'#ffffff',c2:'#6b2fa0',rep:5,budget:420},
  {id:'thu',name:'Thames United',short:'THU',flag:'🇬🇧',cc:'gb',reg:'eu',league:'Inglaterra • Premier',c1:'#7a1f3d',c2:'#7fc4e8',rep:5,budget:380},
  {id:'mne',name:'Milano Nebbia',short:'MNE',flag:'🇮🇹',cc:'it',reg:'eu',league:'Itália • Serie A',c1:'#1b1b1b',c2:'#2b7bd1',rep:4,budget:260},
  {id:'rkr',name:'Rhein Kraft',short:'RKR',flag:'🇩🇪',cc:'de',reg:'eu',league:'Alemanha • Bundesliga',c1:'#e10600',c2:'#ffffff',rep:4,budget:240},
  {id:'plu',name:'Paris Lumière',short:'PLU',flag:'🇫🇷',cc:'fr',reg:'eu',league:'França • Ligue 1',c1:'#13294b',c2:'#e8c547',rep:4,budget:300}
];
/* clubes reais (js/realdata.js); sem o arquivo, volta aos fictícios */
const CLUBS = (typeof REAL_TEAMS!=='undefined' && REAL_TEAMS.length) ? REAL_TEAMS : LEGACY_CLUBS;
const CC_FLAG = {br:'🇧🇷',ar:'🇦🇷',uy:'🇺🇾',pt:'🇵🇹',es:'🇪🇸',gb:'🏴󠁧󠁢󠁥󠁮󠁧󠁿',it:'🇮🇹',de:'🇩🇪',fr:'🇫🇷'};
const CC_REG  = {br:'br',ar:'am',uy:'am',pt:'eu',es:'eu',gb:'eu',it:'eu',de:'eu',fr:'eu'};

/* Clubes complementares das ligas (gerados) */
const FILLER_PLACES = {
  br:['Cerrado','Litoral','Pantanal','Vale Verde','Serra Azul','Ribeira','Planalto','Tocantins','Missões','Chapada','Agreste','Maré Alta'],
  ar:['Pampa Sur','Río Seco','Cuyo','Altiplano','Patagonia','Del Valle','Quebrada','Laguna'],
  uy:['Costa Este','Rambla','Colinas','Puerto Viejo','Arroyo','Del Plata','Las Piedras Altas','Barra'],
  pt:['Douro','Minho','Algarve','Tejo','Serra da Estrela','Alentejo','Ribatejo','Beira Mar'],
  es:['Castilla Norte','Ribera','Sierra','Costa Dorada','Meseta Sur','Albaicín','Pirineo','Llanura'],
  gb:['Kentmoor','Ashbury','Redfield','Northgate','Wexley','Stonebridge','Harrowdale','Millbrook'],
  it:['Lago Verde','Collina','Adriatica','Valle Alta','Riviera','Pianura','Etrusca','Dolomiti'],
  de:['Waldheim','Elbtal','Alpenfeld','Nordhafen','Bergstadt','Rheinau','Seeburg','Talwerk'],
  fr:['Loire','Provence','Normandie','Côte Bleue','Alsacienne','Bretagne Nord','Vallée','Garonne']
};
const FILLER_PATTERNS = {
  br:['EC {c}','{c} FC','Atlético {c}','União {c}','Sport {c}','Real {c}'],
  ar:['Club {c}','Atlético {c}','Sportivo {c}','Deportivo {c}'],
  uy:['Club {c}','Atlético {c}','Deportivo {c}'],
  pt:['FC {c}','Sporting {c}','União {c}','Desportivo {c}'],
  es:['CD {c}','Atlético {c}','Real {c}','UD {c}'],
  gb:['{c} Town','{c} Rovers','{c} City','{c} Athletic'],
  it:['AC {c}','US {c}','Sporting {c}','Virtus {c}'],
  de:['FC {c}','SV {c}','{c} 04','Union {c}'],
  fr:['FC {c}','Olympique {c}','Stade {c}','AS {c}']
};
const TEAM_COLORS = ['#c8102e','#1e5bc6','#0f7a3a','#f7c600','#111111','#ffffff','#6b2fa0','#e86a10','#13294b','#7a1f3d','#2a9d8f','#6cace4'];

const LEAGUE_NAMES = {
  'Brasil • Série A':'Brasileirão Série A','Brasil • Série B':'Brasileirão Série B','Brasil • Série C':'Brasileirão Série C',
  'Argentina • Primera':'Liga Argentina','Uruguai • Primera':'Liga Uruguaia','Portugal • Liga':'Liga Portuguesa',
  'Espanha • Primera':'Liga Espanhola','Inglaterra • Premier':'Liga Inglesa','Itália • Serie A':'Liga Italiana',
  'Alemanha • Bundesliga':'Liga Alemã','França • Ligue 1':'Liga Francesa'
};

/* Nomes de jogadores */
const FIRST_BR = ['Lucas','Gabriel','Matheus','Pedro','João','Rafael','Gustavo','Felipe','Bruno','Thiago','Vinícius','Rodrigo','Diego','André','Caio','Igor','Renan','Murilo','Leandro','Wesley','Everton','Danilo','Douglas','Fabrício','Henrique','Arthur','Davi','Enzo','Kauã','Ryan','Luan','Jefferson','Marcelo','Alisson','Yuri'];
const LAST_BR  = ['Silva','Santos','Oliveira','Souza','Lima','Pereira','Costa','Ferreira','Rodrigues','Almeida','Nascimento','Carvalho','Gomes','Ribeiro','Martins','Rocha','Barbosa','Moura','Teixeira','Cardoso','Batista','Freitas','Moreira','Mendes','Campos','Pires','Araújo','Vieira'];
const FIRST_INT = ['Mateo','Santiago','Tomás','Nicolás','Luca','Marco','Hugo','Pablo','Jonas','Lukas','Leon','Noah','Oliver','Jack','Kai','Théo','Louis','Rúben','Diogo','Kenji','Emeka','Samuel','Álvaro','Iker','Federico','Niklas','Finn','Rayan','Ethan','Joaquín'];
const LAST_INT  = ['García','Fernández','López','Rossi','Bianchi','Müller','Schmidt','Walker','Dubois','Martin','Moreau','Fonseca','Tanaka','Okafor','Jansen','Navarro','Romero','Ricci','Weber','Clarke','Laurent','Herrera','Esposito','Becker','Hughes','Girard','Acosta','Vidal'];
const CC_NAT = {br:'BR',ar:'AR',uy:'UY',pt:'PT',es:'ES',gb:'GB',it:'IT',de:'DE',fr:'FR'};

/* Formações: x 0–100 (esq→dir do time), y 0–100 (ataque em cima) */
const FORMATIONS = {
  '4-4-2':    [['GOL',50,92],['LE',12,72],['ZAG',37,77],['ZAG',63,77],['LD',88,72],['ME',12,46],['MC',37,54],['MC',63,54],['MD',88,46],['ATA',37,20],['SA',63,24]],
  '4-3-3':    [['GOL',50,92],['LE',12,72],['ZAG',37,77],['ZAG',63,77],['LD',88,72],['VOL',50,60],['MC',28,46],['MEI',72,44],['PE',15,24],['ATA',50,18],['PD',85,24]],
  '4-2-3-1':  [['GOL',50,92],['LE',12,72],['ZAG',37,77],['ZAG',63,77],['LD',88,72],['VOL',36,60],['VOL',64,60],['PE',15,36],['MEI',50,40],['PD',85,36],['ATA',50,16]],
  '4-1-2-1-2':[['GOL',50,92],['LE',12,72],['ZAG',37,77],['ZAG',63,77],['LD',88,72],['VOL',50,62],['MC',28,50],['MC',72,50],['MEI',50,38],['SA',36,20],['ATA',64,18]],
  '4-5-1':    [['GOL',50,92],['LE',12,72],['ZAG',37,77],['ZAG',63,77],['LD',88,72],['ME',12,42],['MC',31,48],['VOL',50,58],['MC',69,48],['MD',88,42],['ATA',50,18]],
  '3-5-2':    [['GOL',50,92],['ZAG',25,76],['ZAG',50,79],['ZAG',75,76],['ME',10,50],['VOL',35,58],['MEI',50,42],['VOL',65,58],['MD',90,50],['ATA',37,18],['SA',63,22]],
  '5-3-2':    [['GOL',50,92],['LE',8,64],['ZAG',27,75],['ZAG',50,78],['ZAG',73,75],['LD',92,64],['MC',28,48],['VOL',50,58],['MC',72,48],['ATA',37,18],['SA',63,22]],
  '4-1-4-1':  [['GOL',50,92],['LE',12,72],['ZAG',37,77],['ZAG',63,77],['LD',88,72],['VOL',50,61],['ME',12,42],['MC',35,46],['MC',65,46],['MD',88,42],['ATA',50,17]],
  '4-4-1-1':  [['GOL',50,92],['LE',12,72],['ZAG',37,77],['ZAG',63,77],['LD',88,72],['ME',12,48],['MC',37,56],['MC',63,56],['MD',88,48],['SA',50,34],['ATA',50,16]],
  '4-3-2-1':  [['GOL',50,92],['LE',12,72],['ZAG',37,77],['ZAG',63,77],['LD',88,72],['MC',22,54],['VOL',50,60],['MC',78,54],['MEI',33,36],['MEI',67,36],['ATA',50,16]],
  '4-2-2-2':  [['GOL',50,92],['LE',12,72],['ZAG',37,77],['ZAG',63,77],['LD',88,72],['VOL',34,60],['VOL',66,60],['MEI',22,40],['MEI',78,40],['ATA',36,18],['SA',64,22]],
  '4-3-1-2':  [['GOL',50,92],['LE',12,72],['ZAG',37,77],['ZAG',63,77],['LD',88,72],['MC',22,54],['VOL',50,60],['MC',78,54],['MEI',50,38],['ATA',36,18],['SA',64,20]],
  '4-2-4':    [['GOL',50,92],['LE',12,72],['ZAG',37,77],['ZAG',63,77],['LD',88,72],['MC',34,54],['MC',66,54],['PE',13,26],['ATA',37,18],['SA',63,20],['PD',87,26]],
  '3-4-3':    [['GOL',50,92],['ZAG',25,76],['ZAG',50,79],['ZAG',75,76],['ME',10,50],['MC',36,56],['MC',64,56],['MD',90,50],['PE',15,24],['ATA',50,17],['PD',85,24]],
  '3-4-2-1':  [['GOL',50,92],['ZAG',25,76],['ZAG',50,79],['ZAG',75,76],['ME',10,52],['VOL',36,58],['VOL',64,58],['MD',90,52],['MEI',33,36],['MEI',67,36],['ATA',50,16]],
  '3-4-1-2':  [['GOL',50,92],['ZAG',25,76],['ZAG',50,79],['ZAG',75,76],['ME',10,52],['MC',36,58],['MC',64,58],['MD',90,52],['MEI',50,38],['ATA',36,18],['SA',64,20]],
  '5-4-1':    [['GOL',50,92],['LE',8,64],['ZAG',27,75],['ZAG',50,78],['ZAG',73,75],['LD',92,64],['ME',12,44],['MC',37,52],['MC',63,52],['MD',88,44],['ATA',50,18]]
};
const POS_RELATED = {GOL:[],ZAG:['VOL','LD','LE'],LD:['LE','MD','ZAG','PD'],LE:['LD','ME','ZAG','PE'],VOL:['MC','ZAG'],MC:['VOL','MEI','MD','ME'],
  MD:['ME','PD','MC','LD'],ME:['MD','PE','MC','LE'],MEI:['MC','SA','MD','ME'],PD:['PE','MD','SA'],PE:['PD','ME','SA'],SA:['ATA','MEI','PD','PE'],ATA:['SA']};
/* converte posições da versão anterior */
const OLD_POS = {LAT:['LD','LE'],PON:['PD','PE'],MEI:['MC']};

/* Comissão técnica */
const STAFF_ROLES = [
  {id:'prep', name:'Preparador físico', icon:'dumbbell', effect:'Reduz o cansaço nos jogos e entre as rodadas.'},
  {id:'aux',  name:'Auxiliar técnico',  icon:'brain', effect:'Lê o jogo e dá dicas durante a partida. Quanto melhor, mais certeiras.'},
  {id:'nutri',name:'Nutricionista',     icon:'apple', effect:'Acelera a recuperação e diminui lesões.'},
  {id:'med',  name:'Médico',            icon:'bandage', effect:'Lesões mais raras e recuperação mais rápida.'},
  {id:'gkc',  name:'Preparador de goleiros', icon:'hand', effect:'Goleiros defendem mais e treinam mais rápido.'},
  {id:'ana',  name:'Analista de desempenho', icon:'target', effect:'Estuda o adversário: o time entra em campo mais preparado.'},
  {id:'psi',  name:'Psicólogo',         icon:'smile', effect:'Segura a moral do elenco e diminui a insatisfação de quem não joga.'},
  {id:'olh',  name:'Olheiro',           icon:'telescope', effect:'Traz jogadores melhores ao mercado e revela o potencial exato.'}
];

/* Patrocinadores (marcas fictícias) */
const CLUB_BRANDS = ['Vértice Telecom','Aurora Energia','Caravela Seguros','Brisa Bebidas','Pampa Agro','Nimbus Cloud','Rota Logística','Solaris Bank','Ômega Motors','Mar Azul Turismo','Farol Saúde','Pixelar Games','Trigo Alimentos','Onda Internet'];
const SPONSOR_SLOTS = [
  {id:'peito', name:'Peito (master)', mult:1},
  {id:'costas',name:'Costas',         mult:.45},
  {id:'manga', name:'Manga',          mult:.3},
  {id:'calcao',name:'Calção',         mult:.2}
];
const PLAYER_BRAND_CATS = [
  {id:'chuteira',name:'Chuteiras',icon:'footprints',brands:['Tração','Velox Boots','Arco Sport','Fênix Calçados']},
  {id:'bebida',  name:'Bebida esportiva',icon:'cup-soda',brands:['Hidra+','Isotônix','Fôlego Drink','Gelo Vivo']},
  {id:'relogio', name:'Relógios',icon:'watch',brands:['Ponteiro','Kronos Lab','Marés Watch']},
  {id:'games',   name:'Games',icon:'gamepad-2',brands:['Pixelar Games','Joystick Pro','Arena Play']},
  {id:'moda',    name:'Moda',icon:'shirt',brands:['Urbano Wear','Linha Fina','Calçada Co.']},
  {id:'telefone',name:'Telefonia',icon:'smartphone',brands:['Vértice Telecom','Onda Móvel','Sinal Forte']}
];

/* Prêmios do modo jogador */
const AWARDS = [
  {id:'mundo',  name:'Melhor do Mundo',  icon:'globe', req:'Clube profissional. Exige temporada de elite e fama alta.'},
  {id:'europa', name:'Melhor da Europa', icon:'star', req:'Jogar num clube europeu (profissional).'},
  {id:'america',name:'Rei da América',   icon:'crown', req:'Jogar num clube das Américas (profissional).'},
  {id:'prata',  name:'Bola de Prata',    icon:'medal', req:'Jogar o Brasileirão (profissional) com média alta.'},
  {id:'liga',   name:'Melhor do campeonato', icon:'award', req:'Melhor média de notas da sua liga.'},
  {id:'artilheiro',name:'Artilheiro',    icon:'ball', req:'Mais gols na sua liga.'},
  {id:'revelacao',name:'Revelação',      icon:'sparkles', req:'Até 21 anos, com média alta.'}
];
const RIVAL_STARS = ['M. Okonkwo','L. Ferreyra','K. Andersen','D. Valverde','T. Hoshino','R. Almeida','A. Kovač','J. Mbatha','S. Lindqvist','P. Castellano','E. Duarte','N. Haddad'];

/* Coletivas */
const PRESS = {
  win:[
    {q:'Vitória importante hoje. O que fez a diferença?',a:[['Mérito total dos jogadores, eles foram gigantes.',{elenco:5}],['A estratégia funcionou exatamente como planejamos.',{diretoria:4,elenco:-1}],['Ganhamos, mas ainda temos muito a melhorar.',{diretoria:3,torcida:-2}]]},
    {q:'A torcida já fala em título. Dá para sonhar?',a:[['Sonhar é de graça. Vamos brigar por tudo!',{torcida:6,diretoria:-2}],['Pé no chão, jogo a jogo.',{diretoria:3,elenco:2}],['Ainda é cedo para esse papo.',{elenco:1}]]}
  ],
  loss:[
    {q:'Derrota dura. Quem é o responsável?',a:[['Eu assumo a responsabilidade.',{elenco:5,diretoria:-2}],['Faltou empenho de alguns jogadores.',{elenco:-6,torcida:3}],['A arbitragem decidiu o jogo.',{torcida:3,diretoria:-4}]]},
    {q:'Seu cargo está ameaçado?',a:[['Tenho total confiança da diretoria.',{diretoria:-2,elenco:2}],['Vou trabalhar ainda mais para virar a chave.',{diretoria:4}],['Isso não me preocupa.',{torcida:-3}]]}
  ],
  draw:[
    {q:'Empate com gosto de quê?',a:[['Gosto de ponto conquistado fora/difícil.',{elenco:3}],['Deixamos escapar dois pontos.',{torcida:3,elenco:-2}],['Foi justo pelo que as equipes fizeram.',{diretoria:2}]]}
  ],
  general:[
    {q:'Vai reforçar o elenco na próxima janela?',a:[['Sim, já estamos no mercado.',{torcida:4,diretoria:-2}],['Confio plenamente nesse grupo.',{elenco:5,torcida:-1}],['Depende do orçamento da diretoria.',{diretoria:4,torcida:-1}]]},
    {q:'Como estão os garotos da base?',a:[['Vem muito talento por aí, vão ter chance.',{torcida:3,elenco:-1}],['Precisam de tempo, sem pressa.',{diretoria:2,elenco:2}],['Hoje o foco é o time principal.',{elenco:2,torcida:-2}]]},
    {q:'O que espera do próximo adversário?',a:[['Respeito, mas jogamos para vencer.',{torcida:3,elenco:2}],['Um jogo muito difícil, vamos com cautela.',{diretoria:2}],['Somos favoritos, sem dúvida.',{torcida:4,elenco:-2,diretoria:-1}]]}
  ]
};

/* Visual do personagem */
const SKINS = ['#f6d3b3','#e8b48a','#c98d5f','#a0673f','#7a4a2a','#4e2e1a'];
const HAIR_COLORS = ['#1a1a1a','#4a2c17','#8b5a2b','#d9a441','#b5321b','#9e9e9e','#eeeeee'];
const HAIRS = [['curto','Curto'],['raspado','Raspado'],['topete','Topete'],['blackpower','Black power'],['moicano','Moicano'],['longo','Longo'],['careca','Careca']];
const BEARDS = [['nenhuma','Nenhuma'],['bigode','Bigode'],['cavanhaque','Cavanhaque'],['cheia','Cheia']];
const OUTFITS = [['terno','Terno'],['agasalho','Agasalho'],['social','Camisa social'],['polo','Polo do clube']];
const GLASSES = [['nao','Sem óculos'],['sim','Com óculos'],['escuro','Óculos escuros']];

/* ---------- países das copas continentais (clubes gerados) ---------- */
Object.assign(CC_FLAG, {cl:'🇨🇱',co:'🇨🇴',py:'🇵🇾',pe:'🇵🇪',ec:'🇪🇨',bo:'🇧🇴',ve:'🇻🇪',
  nl:'🇳🇱',be:'🇧🇪',tr:'🇹🇷',sc:'🏴',at:'🇦🇹',ch:'🇨🇭',gr:'🇬🇷',cz:'🇨🇿',hr:'🇭🇷',dk:'🇩🇰',ua:'🇺🇦',rs:'🇷🇸'});
['cl','co','py','pe','ec','bo','ve'].forEach(c=>CC_REG[c]='am');
['nl','be','tr','sc','at','ch','gr','cz','hr','dk','ua','rs'].forEach(c=>CC_REG[c]='eu');
Object.assign(CC_NAT, {cl:'CL',co:'CO',py:'PY',pe:'PE',ec:'EC',bo:'BO',ve:'VE',nl:'NL',be:'BE',tr:'TR',sc:'GB',at:'AT',ch:'CH',gr:'GR',cz:'CZ',hr:'HR',dk:'DK',ua:'UA',rs:'RS'});
Object.assign(FILLER_PLACES, {
  cl:['Cordillera','Valle Central','Pacífico','Atacama','Bío-Bío','Austral'], co:['Andino','Caribe','Cafetero','Magdalena','Llanos','Pacífico Norte'],
  py:['Guaraní','Chaco','Asunción Sur','Itapúa','Cordillera Alta','Paraná'], pe:['Inca','Rímac','Arequipa Sur','Cusqueño','Costa Verde','Selva'],
  ec:['Guayas','Andes Norte','Pichincha','Litoral','Cotopaxi','Amazonia'], bo:['Altiplano Sur','Illimani','Oriente','Valle Alto','Potosí Norte','Yungas'],
  ve:['Caribe Sur','Orinoco','Ávila','Lara','Zulia','Andes Merideños'],
  nl:['Maasdal','Noordzee','Polder','Utrechtse','Delta','Veluwe'], be:['Schelde','Ardennes','Brabant','Kempen','Liège Sud','Flandria'],
  tr:['Boğaz','Anadolu','Ege','Karadeniz','Kapadokya','Marmara'], sc:['Highland','Clydeside','Lothian','Fife','Borders','Tayside'],
  at:['Donau','Tirol','Steirer','Salzach','Wiener Wald','Kärnten'], ch:['Léman','Alpen','Rhone','Bernese','Ticino','Zürichsee'],
  gr:['Olympos','Aegean','Attica','Macedonia','Thessaly','Kreta'], cz:['Vltava','Morava','Bohemia','Krkonoše','Ostrava Sud','Plzeň Nord'],
  hr:['Jadran','Dalmacija','Slavonija','Istra','Zagorje','Kvarner'], dk:['Øresund','Jylland','Fyn','Sjælland','Nordhavn','Limfjord'],
  ua:['Dnipro','Karpaty','Donets','Polissia','Chornomor','Desna'], rs:['Dunav','Sava','Šumadija','Vojvodina','Morava Sud','Zlatibor']});
Object.assign(FILLER_PATTERNS, {
  cl:['Club {c}','Deportes {c}','Unión {c}'], co:['Atlético {c}','Deportivo {c}','Independiente {c}'], py:['Club {c}','Sportivo {c}','Atlético {c}'],
  pe:['Club {c}','Sport {c}','Deportivo {c}'], ec:['Club {c}','Deportivo {c}','Liga {c}'], bo:['Club {c}','Real {c}','Always {c}'], ve:['Deportivo {c}','Caracas {c}','Atlético {c}'],
  nl:['FC {c}','SC {c}','{c} Vitesse'], be:['KV {c}','Royal {c}','Sporting {c}'], tr:['{c} Spor','{c} SK','{c} FK'], sc:['{c} FC','{c} Rangers','{c} Athletic'],
  at:['SK {c}','FC {c}','Austria {c}'], ch:['FC {c}','Young {c}','Servette {c}'], gr:['Panathinaikos {c}','AEK {c}','PAOK {c}'], cz:['FK {c}','Slavia {c}','Baník {c}'],
  hr:['NK {c}','HNK {c}','Dinamo {c}'], dk:['FC {c}','{c} BK','{c} IF'], ua:['FC {c}','Shakhtar {c}','Metalist {c}'], rs:['FK {c}','Crvena {c}','Partizan {c}']});
