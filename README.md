# Futebol Carreira ⚽

Jogo de futebol mobile com **Modo Treinador** e **Modo Jogador**.

## O que já funciona

**Calendário e competições**
- Temporada com datas reais: liga (18 rodadas), **Copa Nacional** (mata-mata com 16) e **Taça Continental** (para clubes grandes do profissional ou top 3 da temporada anterior)
- **Sorteios** antes de cada fase das copas, **premiações** do campeonato e **gala anual**, janelas de transferência (jan e jul; o mercado só funciona com a janela aberta)
- Carrossel do calendário no topo do hub com botão **Seguir**, que avança evento a evento; tocar no carrossel abre o calendário completo (agenda por mês com filtros, classificação e chaveamento das copas)
- Empate em mata-mata vai para os pênaltis

**Competições**
- Card no hub com uma aba por campeonato: classificação completa (P, J, V, E, D, GP, SG), sua campanha, últimos 5 jogos, artilharia de todos os times e destaques (melhor ataque, melhor defesa, mais vitórias, média de gols); nas copas, campanha e chaveamento

**Espaço do Treinador**
- Carteirinha de técnico (credencial com licença B/A/PRO, registro e estatísticas)
- Histórico por temporada (liga, copa e continental), prêmios individuais
- Sala de troféus do técnico e sala de troféus de cada clube (títulos históricos + conquistas na sua gestão)

**Visual**

**Visual**
- Jogo na **horizontal** (paisagem), com menus em cards lado a lado e telas em colunas; aviso para girar o celular (dá para continuar na vertical)
- Ícones (Lucide) no lugar de emojis, centralizados com o texto abaixo
- **13 posições**: GOL, ZAG, LD, LE, VOL, MC, MD, ME, MEI (meia atacante), PD, PE, SA (segundo atacante), ATA (centroavante)

**Partida ao vivo (modo treinador)**
- Campo visto de cima com os 22 jogadores como botões nas cores dos times, seguindo a formação; passes, pressão, infiltrações, chutes, cruzamentos com cabeçada, defesas do goleiro e bola na trave sincronizados com a simulação
- Aviso de GOL, comemoração e replay em câmera lenta com zoom (toque para pular); placar compacto estilo TV e um aviso de lance por vez
- Velocidade 1x/2x, comandar (tática e substituições em tela cheia), pular para o fim

**Menus e criação**
- Escolha de modo, Novo Jogo / Continuar Carreira (save no aparelho), criação do personagem, visual com prévia ao vivo, escolha de clube (base ou principal) e peneira (simulada) no modo jogador

**Modo Treinador**
- **Elenco**: lista por posição com geral, energia, lesões e valor; ficha do jogador com venda (propostas de outros clubes)
- **Escalação**: 6 formações num campo interativo, troca de jogadores por toque, estilo de jogo (retranca, ofensivo, posse, contra-ataque), auto-escalar e **3 escalações salvas** para troca rápida
- **Mercado**: jogadores de outros clubes, proposta com valor ajustável (aceite depende da oferta); lista renovada todo mês
- **Base**: promessas com faixa de potencial, promover ou dispensar, olheiros 1x por mês
- **Comissão técnica**: preparador físico (cansaço), auxiliar técnico (dicas na partida) e nutricionista (recuperação e lesões); contratar e demitir com multa
- **Patrocinadores**: marcas estampadas no uniforme (peito, costas, manga, calção), pagamento mensal, metas com bônus, rescisão com multa
- **Coletiva**: perguntas conforme o resultado; respostas mexem no humor do elenco, torcida e diretoria
- **Partida ao vivo**: placar, posse, finalizações, dicas do auxiliar (seguir ou ignorar), mudanças táticas, 5 substituições, intervalo, notas dos jogadores, bilheteria
- **Calendário**: jogos da temporada e classificação; finanças mensais (TV, patrocínio, salários); fim de temporada com premiação, avaliação da diretoria, evolução/aposentadoria e nova safra da base

**Modo Jogador**
- **Lances decisivos** durante a partida: toque no companheiro (passe rasteiro), dois toques (por cima), arrastar no espaço vazio (enfiada), desenhar um arco (lançamento), arrastar até o gol (chute); 7 segundos para decidir; acertos e erros formam a nota
- **Pontos de habilidade** por partida (pela nota e gols) para distribuir em velocidade, passe, finalização, resistência e defesa
- **Titular ou reserva** conforme nível e confiança do técnico
- **Patrocinadores pessoais** por categoria (chuteiras, bebidas, relógios, games, moda, telefonia), com metas e bônus; ofertas crescem com a fama
- **Prêmios**: Melhor do Mundo, Melhor da Europa, Rei da América, Bola de Prata, Melhor do campeonato, Artilheiro e Revelação, com galeria e corrida da temporada
- **Carreira**: estatísticas por temporada; **propostas de transferência** e promoção da base ao profissional no fim da temporada
- **Notícias** e **calendário** compartilhados entre os modos

### Acréscimos, intervalo animado e fim do travamento (v0.49.0)
- **Travamento com um jogador andando:** o vigia agora olha só a bola. Se ela fica parada 9 s fora de uma pausa real (22 s quando há troca ou atendimento), o lance é destravado mesmo que algum jogador continue se mexendo; trocas que esperavam a bola parar entram em vez de se perder. Bola parada atrás da linha sem reinício também é recolocada em jogo.
- **Acréscimos:** o 1º tempo tem de 1 a 3 minutos e o 2º de 2 a 6. A placa do quarto árbitro mostra "+N", o relógio segue em 45+1', 90+3'… e o jogo acaba exatamente no último minuto dos acréscimos, com a bola onde estiver (antes o árbitro esperava a bola chegar ao meio-campo).
- **Intervalo animado:** letreiro "FIM DO 1º TEMPO" com o placar antes do painel e "2º TEMPO" na volta.
- **Trocas do intervalo:** na volta, só quem entra aparece correndo da lateral até a posição (as trocas do adversário no intervalo também); o aviso mostra apenas os nomes de quem entra.
- **Fim de jogo:** letreiro "FIM DE JOGO" com o placar antes do resumo.

### Correções e estaduais reais (v0.48.0)
- **Travamentos na partida:** vigia de "jogo parado" (bola e jogadores imóveis por 7 s fora de pausas reais devolvem a bola ao jogo), cobrador ausente é substituído pelo mais próximo e a espera por substituições tem limite.
- **Estatísticas por campeonato:** artilharia separada por liga (trocar de clube não mostra mais a tabela da liga antiga) e novas tabelas de **assistências** e de **goleiros com jogos sem sofrer gol**.
- **Escalação salva antes do jogo:** a formação escolhida na tela pré-jogo é a que entra em campo, mesmo sem tocar em salvar.
- **Propostas recebidas com animação:** a cena dos dois presidentes negociando também aparece quando um clube quer comprar um jogador seu, com irritação e desistência.
- **Estaduais reais 2026:** participantes reais e fórmulas aproximadas das edições de 2026 em todos os estados com clubes no jogo (Paulistão com 16 clubes em turno único, Carioca e Gaúcho com grupos cruzados, Mineiro e Goiano com 3 grupos de 4, Pernambucano com 2ª fase, etc.), com mata-mata de jogo único ou ida e volta conforme o campeonato.
- **Copas sem times inventados:** Copa do Brasil com convidados reais dos estaduais, copas nacionais completadas com clubes reais das divisões inferiores e clubes reais de Chile, Colômbia, Paraguai, Peru, Equador, Bolívia, Venezuela, Holanda, Bélgica, Turquia, Escócia, Áustria, Suíça, Grécia, Tchéquia, Croácia, Dinamarca, Ucrânia e Sérvia nas competições continentais. Saves antigos têm os nomes corrigidos ao abrir.

### Cerimônia de gala nas premiações (v0.47.0)
- **Palco de gala**: luzes douradas, plateia, apresentador de smoking no púlpito, envelope e o vencedor revelado com cartão, escudo do clube e troféu.
- **Indicados só nos prêmios principais**: Melhor jogador do mundo e Melhor da Europa mostram os 6 indicados, um a um, antes do "E o vencedor é...". Os outros prêmios vão direto ao vencedor.
- **Cores de cada competição**: cada liga e copa tem as suas cores (Brasileirão, Premier League, LaLiga, Serie A, Bundesliga, Ligue 1, Libertadores, Champions etc.). Se você trocou o logo ou a taça da competição, a imagem escolhida aparece na cerimônia.
- **Prêmios das copas**: o craque do campeão de cada copa nacional e continental também sobe ao palco na premiação de fim de ano.

### Simulação com cara de time, escalação com rosto e mesa de negociação (v0.46.0)
- **Fim de jogo garantido**: se algo segurar o lance nos acréscimos, o árbitro apita mesmo assim, e um erro no campo não trava mais a partida.
- **O time joga como o técnico mandou**: retranca fecha atrás, ofensivo sobe a linha e pressiona, contra-ataque recua e solta os da frente, posse aproxima as linhas e troca passes curtos. A escolha do passe também segue o estilo.
- **Mais que o geral**: a força do time usa os atributos na posição, o cansaço, a fase (últimas notas), a moral, o encaixe do estilo com o elenco e o "dia" de cada time. O geral ainda pesa, mas o mais forte não vence sempre.
- **Cansaço e má fase aparecem**: jogador cansado mostra gotas de suor, erra mais passes (a bola sai torta) e chuta mais para fora; quem está em má fase ganha uma seta vermelha. Os erros viram chances para o adversário e aparecem no relato.
- **Escalação**: cada jogador aparece com miniatura (rosto e camisa), o nome com a posição colada e o geral numa bolinha. Vale para o campo, o banco e o painel do intervalo.
- **Mesa de negociação**: dois bonecos de terno conversam na mesma tela da proposta, com balões para a sua fala e para a resposta. No meio fica a barra de irritação do clube ou do jogador: enche a cada recusa e muito mais se você repetir a mesma proposta. Cheia, eles encerram a conversa. Repetir a oferta não faz mais o outro lado ceder.

### Partida simulada com pênaltis nas suas mãos (v0.45.0)
- **Lances no campo desligados**: a partida volta a ser só simulação.
- **Pênaltis com você**: a cobrança e a defesa de pênaltis continuam. Cobrando, você toca onde quer chutar; defendendo, toca para onde o goleiro pula. Isso pode ser desligado nas Configurações ou na tela antes do jogo.
- Continuam valendo a correção das substituições e os atributos dos jogadores em campo.

### Lances no próprio campo, no estilo dos jogos de lances decisivos (v0.44.0)
- **Lances no campo**: o jogo congela em preto e branco, a câmera fecha no lance e um aviso no alto diz o que fazer. Embaixo ficam o cartão do jogador (VEL, PAS, CHU, DES e estrelas) e o botão para pular o lance.
- **Passe curto**: toque num companheiro. **Passe longo**: dois toques (lançamento ou cruzamento). **Passe avançado**: arraste a bola em profundidade para o espaço; a linha tracejada mostra o caminho.
- **Driblar**: quando há marcador na frente aparecem dois cones; toque entre eles para passar pelo adversário. Dá certo conforme o drible e a velocidade dele contra o marcador.
- **Chute e chute com curva**: arraste a bola até o gol. O goleiro sempre tenta: defende quando chega, ou se estica e não alcança.
- **Cabeçada**: toque quando o cursor estiver no verde para pular e depois deslize para o gol.
- **Desarme (novo, na defesa)**: com o adversário perto da sua área, deslize do seu jogador até ele para dar o carrinho.
- **Atributos em campo**: os atributos dos jogadores voltaram a valer durante a partida, por exemplo no passe.
- **Substituições**: depois que uma troca acontece numa parada, a próxima espera a bola parar de novo; o jogo recomeça normalmente.

### Peso da bola, jogadas de ataque e hino (v0.43.0)
- **Chute com peso**: chute reto sai forte (menos preciso); com curva sai mais fraco, porém mais bem colocado.
- **Goleiro justo**: ele lê a direção da bola a cada instante e anda até onde ela parece ir. Chute forte no canto costuma entrar; no meio, ele pega. A curva para o lado contrário de onde ele está engana.
- **Jogadas de ataque**: além das finalizações, aparecem lances de construção no campo de ataque para passe, lançamento ou bola enfiada. Depois do passe, o companheiro pode ganhar a chance de finalizar.
- **Tela de decisão maior**: o campo e o gol aparecem ainda mais perto, com as cores de camisa usadas no jogo.
- **Hino**: os times saem do túnel em duas colunas e formam uma linha só, paralela à lateral, de frente para a arquibancada principal, com o árbitro no meio. Ficam parados durante o hino e depois vão para as posições.

### Tela de decisão, chute com curva e trocas na parada (v0.42.0)
- **Tela de decisão própria**: nas chances de gol, a jogada abre numa tela ampliada com o gol grande no alto e os jogadores como botões. O retângulo amarelo saiu.
  - Arraste o dedo até o gol para chutar: a curva do dedo vira a curva da bola.
  - O goleiro (um botão) corre para alcançar a bola; quando não chega, é gol.
  - Toque no companheiro: passe. Dois toques: lançamento. Arraste para o espaço vazio: bola enfiada.
  - Na falta, um toque no gol também chuta. Pênaltis continuam com a cena dos jogadores desenhados.
- **Substituições**: trocas pedidas na mesma parada saem juntas. Se uma troca chega quando a outra já está acontecendo, ela espera a próxima bola parada e o jogo recomeça normalmente.
- **Contrato de produtividade**: o bônus muda com a posição. Atacante e ponta ganham por gol, meias por assistência, defensores e goleiros por jogo sem sofrer gol.

### Mercado mundial, câmera nos lances e bandeirões (v0.41.0)
- **Mercado mundial**: a busca olha todos os jogadores de todos os clubes do jogo. Nada aparece antes de escolher um filtro, e o resultado traz todos que se encaixam (40 por vez, com "Mostrar mais").
- **Novos filtros**: "À venda" (lista de transferências do clube) e "Para empréstimo". Jogadores fora dessas listas continuam negociáveis; quem está à venda sai mais barato e quem está na lista de empréstimo é liberado.
- **Lances de decisão**: a câmera fecha no jogador com a bola, olhando para o gol, e mostra quem está no campo de visão para receber.
- **Bandeirões**: vários ao mesmo tempo, com tamanhos diferentes, que se revezam ao longo do jogo. Tipos: nome do clube (inteiro ou a primeira palavra, nunca a sigla), escudo, mascote (águia, leão ou lobo), taça com número de títulos, estrelas, frases e ídolo.
- **Calendário**: a folha do calendário de mesa cai a cada dia, e o carrossel anda um dia de cada vez, também com o modo de animações reduzidas do celular ligado.

### Lances decisivos, clima no jogo e mercado vivo (v0.40.0)
- **Você decide os lances de gol**: em chances claras, cara a cara e faltas a favor, o jogo congela. Toque no gol para chutar naquele canto, toque num companheiro para passar rasteiro, ou dê dois toques para lançar por cima no espaço vazio (ele corre até a bola). Sem toque em 9 s, o time decide sozinho. Dá para desligar em Configurações ou na tela antes do jogo.
- **Pênaltis com os jogadores desenhados**: cena própria com cobrador e goleiro. Cobrando, toque onde quer chutar; defendendo, toque onde o goleiro vai pular.
- **Sem 3D**: a partida fica só no 2D.
- **Hino**: os times entram em fila e se perfilam lado a lado na linha do meio.
- **Clima no ritmo**: calor forte cansa mais rápido; chuva e temporal deixam a bola pesada; neve deixa o jogo mais lento. Neve só onde neva de verdade (nunca no Brasil, em Portugal, na Espanha ou na Argentina).
- **Calendário**: o carrossel anda um dia de cada vez.
- **Mercado**: começa vazio; os jogadores aparecem quando você escolhe os filtros (ou toca em "Ver todos").
- **Trocar de clube no meio do ano**: a temporada continua do mesmo dia, com a mesma tabela. Você também pode pedir demissão.
- **Transferências reais**: quem você compra sai do clube antigo. Os clubes da IA também compram e vendem entre si.
- **Negociações**: clubes encerram a conversa se você insistir em propostas sem sentido. Jogadores podem recusar a mudança, inclusive os que você vende.

### Clima, correções e mercado (v0.39.0)
- Clima dinâmico por país e época do ano: sol, nublado, chuva, temporal com relâmpagos, neblina e neve (bola laranja), no campo 2D e no 3D, na pré-partida e no telão.
- Correções: troca pedida durante a troca do adversário entra junto (o jogo não trava mais); cara a cara sempre termina em finalização; falta marcada no momento do contato e no lugar certo (dentro da área é pênalti); bandeirões e mosaico não ficam atrás do telão.
- Adversários com os nomes reais dos jogadores na partida.
- Calendário em carrossel passa por todos os dias até o próximo compromisso.
- Fim de contrato: a ficha mostra o aviso e oferece pré-contrato (chega de graça na próxima temporada) ou compra imediata com a janela aberta.
- Observados: salve jogadores e acompanhe contrato, mercado e vendas, com avisos nas mensagens.
- Finanças livres: compras e salários acima do orçamento só geram alerta (confirmando de novo, o negócio sai e as consequências vêm depois).

### Mundo real: clubes, estádios, jogadores e divisões (v0.38.0)
- 574 clubes reais em 29 divisões: Brasil (Séries A, B, C e D), Inglaterra (Premier, Championship, League One e League Two), Espanha, Itália, Alemanha, França, Portugal, Argentina e Uruguai com 3 divisões cada; acesso e rebaixamento entre todas elas.
- Nomes, cores e estádios reais; competições com os nomes reais (Premier League, LaLiga, FA Cup, Copa del Rey, DFB-Pokal, UEFA Champions League…).
- Elencos reais do EA SPORTS FC 26 (nome, idade, posições, atributos, valor, pé, altura, número) nas ligas licenciadas; Série A do Brasil com elencos reais escritos à parte; demais divisões com jogadores gerados.
- Mercado com jogadores reais de outros clubes; valor de mercado real que acompanha a evolução do jogador.
- Escudo de qualquer clube e logo/taça de qualquer competição podem ser trocados por imagens do celular.
- Ligas com mais rodadas que semanas ganham rodadas no meio de semana.

### Estádios, bandeirões e taças (v0.37.0)
- Quatro tipos de estádio conforme o mandante (arena com cobertura e placas de LED, estádio clássico com pista e torres de luz, caldeirão, campo pequeno).
- Vários bandeirões (listras, escudo gigante passeando, frases, ídolo) com pano ondulando; mosaico da torcida na entrada e nos gols; sinalizadores.
- Levantamento da taça pelo capitão no lugar do antigo "Campeão!"; troféus 3D girando na sala de troféus.

### Tela inicial, jornal e mensagens (v0.36.0)
- Tela inicial sem rolagem: calendário em carrossel animado, clube e forma, Jornal da Bola e atalhos em grade.
- Jornal da Bola: manchetes relevantes do mundo do jogo em carrossel automático, com imagem e matéria completa ao tocar.
- Mensagens como cartas: remetente com foto/escudo, assunto, ficha do jogador ou clube, assinatura e respostas.

### Correções, empréstimos e negociação sob medida (v0.35.0)
- Escanteio não trava mais a partida quando uma troca é pedida com a bola já parada.
- Substituições pedidas juntas (dos dois times) acontecem ao mesmo tempo, com um só aviso.
- Auxiliares não pedem aumento nem recebem propostas na temporada em que chegam (ou depois de um aumento); no máximo um pedido e uma proposta por temporada.
- Lista de empréstimos: jogadores podem pedir para sair emprestados; "Liberar por empréstimo" os coloca na lista e as propostas chegam nas mensagens.
- Menos desfalques: lesões mais raras e mais curtas, menos cartões.
- Contratos: valores exatos como digitados, multa de saída e bônus por gol/título definidos por você, promessa escolhida numa lista.

### Atendimento, regras, propostas realistas e premiação (v0.34.0)
- Atendimento médico: o jogo só recomeça quando o jogador sai do campo, no ritmo da substituição; depois volta à velocidade escolhida.
- Lesionado substituído: quem entra vai direto para a posição.
- Falta dentro da área é sempre pênalti, e falta fora da área é marcada fora dela.
- Cara a cara com o goleiro: o atacante segue para o gol e finaliza.
- Impedimento e falta aparecem antes das substituições; trocas dos dois times aparecem uma depois da outra.
- A velocidade só volta ao normal em cartões, substituições e VAR.
- Torcida desenhada torcedor a torcedor, bandeirão ondulando, sinalizadores com fumaça ao vento.
- Clubes têm estilo de jogo próprio; propostas só chegam depois de meia temporada de trabalho e consideram campanha e estilo.
- Premiação por posição na liga (bônus para campeão e vice) e vice de copas reforçam a verba de transferências.
- Tela inicial: o quadro de verba virou "Últimos jogos" com aproveitamento.

### Regras, jogo mais espaçado, torcida e carreira (v0.33.0)
- Regras: ninguém fica parado em impedimento; passe para quem está impedido é marcado pelo bandeirinha. No tiro de meta o adversário sai da área e o goleiro sai jogando com segurança.
- Lances: faltas só em quem conduz a bola com um adversário perto; desarme só de perto (a bola não pula para o defensor); quem entra na área com ângulo chuta; depois do gol há troca de passes antes de novo perigo.
- Jogo mais espaçado e cadenciado, com ultrapassagem do lateral, abertura pelos lados e o "facão" do ponta do lado oposto.
- Velocidade: rápidos correm nitidamente mais; o cansaço pesa bastante (quem acabou de entrar corre mais que um cansado).
- Substituições sem pressa e sempre na tela: todas aparecem num aviso só; um titular que saiu machucado pode ser reposto depois.
- Transição em cortina horizontal (sem tela preta presa); 2x/4x/6x só com a bola rolando — comemoração, VAR, cartões e trocas em velocidade normal.
- Arquibancadas com torcida: lotação pela moral com a torcida e o tamanho do jogo; em jogos grandes, bandeirão e sinalizadores.
- Placar elástico raro (goleadas de 5+ só em grandes diferenças, e com teto).
- Empréstimos de 6 meses, 1 ano ou 2 anos (nos dois sentidos) e contratos de 6 meses a 5 anos.
- Patrocinadores com logo no uniforme (peito, costas, manga e calção) e nos cartões.
- Gesto de voltar do celular fecha a ficha/lista aberta em vez de deixá-la por cima da tela anterior.
- Tela inicial do treinador mostra verba de transferências e folga de salários separadas.

### Substituição na lateral, bandeirinhas, quarto árbitro e VAR (v0.32.0)
- Substituição como na TV: o quarto árbitro levanta a placa (número de quem sai em vermelho, de quem entra em verde); quem entra espera na lateral, quem sai caminha até lá, os dois se cumprimentam e quem entra vai para a posição. Trocas simultâneas acontecem juntas, com os reservas lado a lado.
- Bandeirinhas nas laterais acompanhando a linha de impedimento, com a bandeira levantada nos impedimentos.
- VAR: alguns gols com impedimento duvidoso e alguns cartões (vermelhos e raros amarelos) são revisados. O árbitro vai ao monitor, o replay aparece com as linhas de impedimento ou o choque em câmera lenta, e a decisão é carimbada (gol confirmado/anulado, cartão mantido/alterado). O placar e as expulsões só valem depois da decisão.

### Cartões em bloco, substituição animada, fim de jogo e rodada (v0.31.0)
- Avisos de cartão em bloco sólido (amarelo ou vermelho, com fita adesiva no estilo bullet journal); lesões e trocas em papel creme.
- Substituição animada: quem sai caminha até a lateral e some; quem entra vem da lateral até a posição.
- Telão: o placar dos outros jogos fica alinhado ao placar principal (mandante à esquerda, placar no centro, visitante à direita).
- Ninguém aparece do nada: em faltas, o defensor corre até o lance; em bolas paradas, a cobrança espera o cobrador chegar.
- Fim de jogo realista: esgotados os acréscimos, o relógio para e o árbitro apita quando a bola está perto do meio-campo, sem lance perigoso em andamento.
- Depois das notas, nova tela da rodada: todos os resultados (toque para ver gols, linha do tempo e posição na tabela) e a classificação, o grupo ou o mata-mata da competição.

### Telão completo e nome de quem está com a bola (v0.30.3)
- O nome de quem está com a bola aparece numa plaquinha logo acima dele no campo.
- Telão: competição e rodada/fase no topo; placar e tempo no meio; embaixo, os placares dos outros jogos passando um por vez. Quando sai gol em outro jogo, a linha de baixo mostra "GOL", minuto, placar e autor.

### Gols dos outros jogos no telão (v0.30.2)
- Na partida ao vivo, os gols dos outros jogos passam na faixa de LED logo abaixo do telão (minuto, placar e autor), em vez de aparecer por cima do campo e dos nomes dos jogadores.

### Mais formações (v0.30.1)
- 10 esquemas novos: 4-1-4-1, 4-4-1-1, 4-3-2-1, 4-2-2-2, 4-3-1-2, 4-2-4, 3-4-3, 3-4-2-1, 3-4-1-2 e 5-4-1 (17 no total). Os adversários também variam mais de esquema.

### Substituição no arrasto e placar em telão (v0.30.0)
- Na partida (Comandar e intervalo), as substituições são no arrasto: o banco fica logo abaixo do campo; arraste um reserva sobre quem sai. Arrastar um jogador sobre outro troca as posições (não gasta substituição). Quem já entrou ou saiu aparece marcado no banco.
- Placar em telão de estádio: escudos, sigla, placar e cronômetro em LED, um pouco abaixo do topo para não ficar embaixo da câmera.
- Escalação: jogadores mais espaçados e enxutos no campo, sem nomes por cima de outros em nenhum esquema.

### Banco de reservas e elenco (v0.29.0)
- A escalação agora tem três partes na mesma tela: campo, banco de reservas (9 vagas) e elenco (quem fica fora da lista do jogo).
- Só os 9 do banco podem entrar durante a partida.
- Arraste entre campo, banco e elenco para trocar; arrastar do banco para a área do elenco libera a vaga.
- Cartões coloridos por setor (goleiro, defesa, meio, ataque), com geral, posição, nome e energia. "Auto" monta o time e o banco (com goleiro e um de cada setor). Escalações salvas guardam também o banco.

### Escalação numa tela só (v0.28.1)
- Trocas só pelo arrasto. O campo se ajusta ao tamanho da tela e o banco aparece inteiro em grade logo abaixo, sem rolar para o lado.
- Toque num jogador mostra o que importa: geral na posição, energia, moral, números da temporada, atributos que pesam na posição e a instrução (para quem está em campo), com atalho para a ficha completa.

### Escalação no arrasto (v0.28.0)
- Campo e banco na mesma tela: o banco (todo o elenco fora do time, com geral, posição e energia) fica logo abaixo do campo.
- Arraste para trocar: campo ⇄ campo troca as posições, banco → campo coloca o reserva no lugar (quem sai vai para o banco), campo → banco troca com aquele reserva.
- Lesionados e suspensos aparecem apagados no banco e não podem entrar.
- Toque continua abrindo a lista da posição e as instruções; tocar num reserva abre a ficha do atleta. No banco, deslizar para o lado rola a lista.

### Troca na escalação (v0.27.1)
- Ao tocar numa vaga para trocar, a lista mostra só quem não está em campo.

### Sorteio no telão, chaveamento, escalação padrão e idade (v0.27.0)
- Sorteios animados: um telão mostra cada bola sorteada e o clube vai para o seu grupo ou confronto. Dá para pular e ver o resultado na hora.
- Chaveamento: depois do primeiro mata-mata sem potes, as fases seguintes seguem a chave (vencedor do jogo 1 x vencedor do jogo 2) e não têm mais sorteio, inclusive a final.
- Aviso quando um jogador se recupera de lesão.
- Escalação padrão automática (pode ligar ou desligar): quando um titular volta de lesão ou suspensão e todos da escalação salva escolhida estão disponíveis, ela volta a ser a titular, com aviso.
- Cansaço individual: veteranos cansam mais rápido e recuperam mais devagar; resistência alta ajuda.
- Envelhecimento: a partir dos 29 anos os atributos caem todo ano. Os físicos (velocidade, resistência, força; reflexos e elasticidade no goleiro) caem rápido, os demais bem devagar, e o geral cai junto.

### Ficha do atleta, descanso e geral pelos atributos (v0.26.0)
- No elenco, tocar num jogador abre a ficha do atleta com foto e quatro abas: Resumo (contrato, números da temporada em todas as competições, energia e moral), Atributos, Carreira (temporada a temporada, clubes por onde passou e categoria de base) e Títulos (títulos coletivos e prêmios individuais).
- Os jogadores descansam nos dias sem jogo: cerca de 3 dias recuperam uma partida. O desgaste por jogo depende do estilo (Ofensivo cansa mais, Retranca menos), e o nutricionista acelera a recuperação.
- O geral mostrado é só a média dos atributos na posição; cansaço e moral pesam no rendimento em campo, não no número.
- Atributos de goleiro em duas listas: Defesas e Saída e jogo com os pés.
- Listas de escolha de jogador (inclusive ao improvisar) na ordem de sempre: goleiro → atacante.

### Cada jogador negocia do seu jeito (v0.25.1)
- **Perfil de cada jogador** (mercenário, ambicioso, família, competidor + idade e momento): pesa diferente salário, luvas, garantia de jogar, duração, bônus, cláusula de saída e projeto para títulos. O empresário adianta o que ele valoriza; as respostas falam do que falta para ELE.
- **Novas cláusulas**: cláusula de saída (um clube maior pode pagar e levar o jogador) e promessa de brigar por títulos (cobrada no fim da temporada: cumprida melhora a moral, quebrada derruba).
- **Correções**: o valor digitado vale na hora (no celular, mexer nas luvas logo depois de digitar o salário voltava o salário antigo); contrapropostas são ditas no mesmo arredondamento da tela, então digitar o valor mostrado sempre fecha.

### Negociação de verdade e trocas (v0.25.0)
- **Clubes negociam**: o pedido nunca sobe; sem limite de rodadas. Respostas variadas: aceitar, "por X fechamos", "à vista a gente fecha", "com 20% de revenda", "topamos se o fulano entrar no negócio", "está perto", "está longe", "nem vamos considerar". Insistir faz o clube ceder aos poucos; igualar a contraproposta fecha.
- **Clubes que não vendem** ("não está à venda", só uma proposta irrecusável abre conversa) e **clubes que não emprestam**; no empréstimo pedem taxa e uma parte mínima do salário.
- **Trocas**: inclua até 3 jogadores do seu elenco na proposta, junto com dinheiro; cada clube avalia o jogador pelo encaixe e pela idade. Cláusula de revenda: se você vender depois, o clube de origem recebe a parte combinada.
- **Jogadores** têm interesse (ou não) em vir: alguns recusam o seu clube; os outros pedem salário, função, duração, luvas ou bônus. Igualar o que pediram fecha; sem limite de rodadas. Vale também para pré-contrato, empréstimo e renovação.
- **Sem dicas de valor**: a ficha mostra só os dados (valor de mercado etc.); o mercado deixa de mostrar quanto o clube pede.
- **Fichas compactas**: compra, empréstimo, contrato, venda, anúncio, empréstimo de saída e contrato do técnico cabem na tela do celular sem rolar.

### Fichas de venda, contrato do técnico e comissão realista (v0.24.0)
- **Comissão técnica**: salários realistas (de ~R$ 15 mil a ~R$ 180 mil/mês, conforme estrelas e tamanho do clube); as luvas saem da verba de transferência e o salário do teto salarial. Saves antigos têm os salários ajustados.
- **Fichas revisadas** (compra, empréstimo, contrato, renovação): menus, contadores, interruptores e campos de valor claros sobre o papel, rótulos sem sobreposição, botões alinhados.
- **Propostas pelos seus jogadores** abrem a ficha "Proposta de compra recebida": aceitar, recusar ou contrapropor (até 3 rodadas; o comprador sobe a oferta ou desiste). Venda imediata também usa a ficha.
- **Anúncio na lista** e **empréstimo de saída** em ficha: no empréstimo você define a taxa e quanto do salário o outro clube paga.
- **Contrato do técnico**: propostas de emprego abrem uma ficha com foto, salário, duração (1 a 4 anos) e as expectativas da diretoria para cada ano (ex.: 1º ano fora do rebaixamento, 2º ano um título). A meta do ano vira objetivo da diretoria; a tela Diretoria mostra o contrato. No último ano o clube chama para renovar; contrato vencido sem renovação = procurar outro clube.

### Treinos em grupo, orçamento e empréstimos (v0.23.0)
- **Treinos em grupo**: escolha o atributo (ou a posição), marque os jogadores (ou "Marcar todos") e mande treinar de uma vez. Quem já treina mostra o progresso na própria linha, com botão para parar; quem não pode fazer aquele treino aparece apagado com o motivo.
- **Orçamento dividido** em Finanças: verba de transferência (só compras e empréstimos) e teto salarial (elenco, comissão técnica e novos contratados), com um controle deslizante para mudar a divisão. Vendas voltam para a verba; a diretoria refaz o orçamento a cada temporada. Contratações, renovações e aumentos que estouram o teto são bloqueados.
- **Comissão técnica com luvas**: contratar custa 3 salários na hora, e o salário entra no teto salarial.
- **Empréstimos**: cada clube decide se cobra taxa (bem menor que uma venda) ou empresta de graça; na ficha você define quanto do salário cada clube paga (quanto menos você pagar, mais difícil aceitarem).

### Treinos de atributo, comissão viva e instruções em campo (v0.22.0)
- **Mapa de calor** nasce em cima do jogador e esquenta onde ele mais jogou.
- **Adversário faz substituições** (3 a 5, às vezes já no intervalo): perdendo põe atacantes, ganhando segura com defensores; aparecem em campo com a bola parada.
- **Instruções visíveis**: pontas que voltam recuam de verdade, quem fica no ataque não volta, quem pressiona sobe em cima da saída de bola, lateral que apoia passa do meio, armador vem buscar a bola. Setinha no jogador mostra a instrução (para frente, para trás ou losango nas especiais).
- **Grade padrão de instruções**: em todas as posições, mesma ordem — Padrão, Ataque, Defesa, Especial (goleiro incluído: adiantado, embaixo das traves, reposição rápida; zagueiro: linha adiantada, segurar atrás, sair jogando).
- **Personalização** do técnico/jogador em abas (Rosto, Cabelo, Roupa) com cores em grade; seletores de cor corrigidos em todo o app.
- **13 paletas** no Visual (novas: Roxo e Ouro, Carbono e Prata, Celeste e Amarelo, Rubro-Negro, Café e Creme, Menta e Rosa, Grená e Verde, Safira e Gelo).
- **Treinos**: melhorar um atributo (todos, goleiros inclusive) ou aprender posição; sem limite de jogadores; um treino por jogador. Jovens evoluem mais e mais rápido; veteranos evoluem menos e demoram mais.
- **Comissão técnica** com 8 cargos (novos: Médico, Preparador de goleiros, Analista de desempenho, Psicólogo, Olheiro). Candidatos mudam toda semana (estrelas e salários diferentes). Funcionários têm satisfação (resultados + salário justo), pedem aumento, recebem propostas de outros clubes (cobrir o salário ou liberar com multa) e podem pedir demissão.

### Campo em pé, instruções e paletas (v0.21.0)
- **Partida com o campo em pé**: o jogo acontece de baixo para cima, com placar, lances e controles no mesmo lugar. Dá para voltar ao campo deitado em **Visual**.
- **Troca de lado no intervalo**: no 2º tempo os times atacam para o lado oposto.
- **Energia na escalação**: barrinha embaixo de cada jogador e na lista de troca.
- **Instruções individuais** (Escalação e intervalo/Comandar), conforme a posição: segurar atrás, sair jogando, apoiar o ataque, focar em marcar, armar o jogo, chegar na área, ir ao ataque, voltar para marcar, pressionar a saída. Mudam o posicionamento em campo, quem finaliza e dá assistência, as chances criadas e sofridas e o cansaço.
- **Visual** (tela inicial e hub): 5 paletas para testar — Gramado e Ouro (atual), Noite Azul, Vinho e Ouro, Grafite e Lima, Petróleo e Coral.

### Olheiro e compra de qualquer clube (v0.20.0)
- **Ficha antes da proposta**: no mercado, tocar num jogador abre a ficha com estatísticas da temporada (jogos, gols, assistências, nota média, desarmes; para goleiros, jogos sem sofrer gol e defesas), posições e atributos. Só ao tocar em "Fazer proposta" abre o pedido de transferência de sempre.
- **Filtro por atributo**: escolha um atributo (ex.: Finalização, Velocidade, Reflexos) e o mínimo (60+, 70+, 80+, 85+); dá para ordenar pelo maior valor nele.
- **Aba Clubes**: escolha a liga e o clube para ver o elenco inteiro e fazer proposta por qualquer jogador, não só os que estão à venda. Quem não está à venda custa mais. Os destaques de cada clube mostram os números reais da liga.

### Atributos, posições e treinos (v0.19.0)
- **Atributos**: 13 para jogadores de linha (Velocidade, Resistência, Força, Drible, Passe, Visão de jogo, Cruzamento, Finalização, Chute de longe, Cabeceio, Marcação, Desarme, Posicionamento) e 6 para goleiros (Reflexos, Elasticidade, Pegada, Saída do gol, Posicionamento, Reposição). O geral é a média ponderada pelo que cada posição pede; cada jogador tem pontos fortes e fracos próprios.
- **Desempenho pelos atributos**: velocidade do botão em campo, erro de passe e de cruzamento, duelo drible × desarme, quem finaliza mais e a chance de gol (finalização de quem chuta × goleiro), além das estatísticas de passe, desarme e drible na partida.
- **Mais de uma posição**: parte dos jogadores (nunca goleiros) já joga numa segunda posição parecida; aparece ao lado do nome. Fora das posições que conhece, o jogador rende pelos atributos e perde pela falta de costume.
- **Escolher substituto** (Escalação, intervalo e Comandar): aparecem só os jogadores daquela posição, com o botão "Improvisar outro jogador" para ver os demais.
- **Treinos**: novo bloco no hub. Escolha um jogador e a nova posição; parecida leva ~3 semanas, do mesmo setor ~6, de outro setor ~11 (mais para veteranos, menos com bom preparador físico). Até 3 ao mesmo tempo; goleiros não mudam de posição. A ficha do jogador mostra atributos, posições e o treino em andamento.

### Partida cadenciada, indisponíveis, satisfação e negociação digitável (v0.18.0)
- **Partida mais espaçada**: cada jogador cumpre a função da posição. Só quem está perto pressiona; a cobertura é de um meio-campista; a marcação é por zona (um marcador por atacante); os atacantes ficam adiantados esperando o contra-ataque; o time abre o campo com a bola; quem conduz segura um pouco mais antes de decidir.
- **Mais cansaço**: desgaste maior em campo e recuperação de ~3% por dia (mais com nutricionista). Jogos na quarta e no domingo derrubam a energia e pedem rodízio.
- **Jogador indisponível** (lesão, suspensão, venda, empréstimo): aviso animado em vermelho, a vaga fica vazia (não é preenchida sozinha) e o bloco Escalação pisca em vermelho até você escolher quem entra. O jogo não começa com vaga aberta.
- **Calendário**: borda de cada evento na cor do campeonato e, na grade do mês, o dia pintado com a cor (jogo seu = cor cheia; dois eventos = dia dividido). Cores bem diferentes para liga, copas, Libertadores, Sul-Americana, supercopas e estadual.
- **Pré-contrato direto com o jogador** quando o contrato dele termina em menos de 6 meses (sem negociar com o clube). Dá para escolher entre pré-contrato e contratar agora.
- **Satisfação**: quem tem status de importante ou titular e fica no banco perde satisfação a cada jogo (mais rápido com jogos seguidos). Insatisfeito rende menos, pede para sair e resiste a renovar. Selo INSATISFEITO no elenco.
- **Negociação digitável**: salário, base, por jogo, por gol, valor da proposta e preço na lista viram campos em que você escreve o valor (formatado enquanto digita, R$ 1.250.000); os botões − e + continuam funcionando.

### Atualizações automáticas e backup da carreira (v0.17.1)
- O jogo agora fica no GitHub Pages (https://sr-leo.github.io/jogodefutebola/). O APK virou uma "casca" que abre o site: cada versão nova chega sozinha quando o app abre com internet (aviso "Atualizado para a versão…").
- Funciona sem internet: o site guarda uma cópia no aparelho (service worker) e abre a última versão baixada.
- Ao abrir o APK novo pela primeira vez, a carreira salva no app antigo é trazida para o jogo online automaticamente.
- **Backup da carreira** na tela inicial: copiar um código com todas as carreiras e importar em outro aparelho.

### Competições no formato real, prêmios e cansaço (v0.17.0)
- **Ligas reais**: Brasileirão Série A, B e C com 20 clubes. A e B têm 38 rodadas (ida e volta); a C tem 19 rodadas e quadrangulares de acesso (1º, 4º, 5º, 8º × 2º, 3º, 6º, 7º), com os 2 primeiros de cada grupo subindo e final em ida e volta. Acesso e rebaixamento a cada temporada (4 sobem e 4 caem entre A e B e entre B e C; 2 caem da C). Argentina, Uruguai, Portugal, Espanha, Inglaterra, Itália, Alemanha e França com a 1ª divisão completa.
- **Vagas reais**: no Brasileirão, 1º a 4º vão à fase de grupos da Libertadores, o 5º à pré-Libertadores e do 6º ao 11º à Sul-Americana; o campeão da Copa do Brasil vai aos grupos e o vice à pré. Tabelas mostram as zonas (Libertadores, pré, Sul-Americana, acesso, rebaixamento).
- **Copa do Brasil 2026**: Séries B e C entram na 3ª fase e a Série A na 5ª; jogos únicos nas primeiras fases, ida e volta da 5ª fase à semifinal e final em jogo único.
- **Libertadores e Sul-Americana**: fase preliminar, 8 grupos de 4, oitavas a semifinal em ida e volta e final única; o 3º dos grupos da Libertadores vai aos playoffs da Sul-Americana. **Champions League e Liga Europa** com fase de liga (36 clubes, 8 jogos), playoffs do 9º ao 24º e mata-mata.
- **Supercopas**: Supercopa Rei (campeão brasileiro × campeão da Copa do Brasil), Recopa Sul-Americana, Supercopa da UEFA, Copa Intercontinental e as supercopas de cada país (a da Espanha e a da Itália com 4 clubes).
- Os jogos das copas em que você não está são disputados sozinhos; o Seguir só para no que envolve o seu time. A aba **Mundo** em Competições mostra as outras ligas.
- **Jogar partida / Simular partida**: em dia de jogo o Seguir vira Jogar partida, e Simular partida vai direto ao resultado.
- **Cansaço pesa de verdade**: abaixo de 70% de energia o rendimento cai cada vez mais rápido (força do time, nota do jogador e velocidade do botão em campo). A energia se recupera por dia entre os jogos (mais com nutricionista), então semanas com quarta e domingo pedem rodízio. O adversário também cansa.
- **Prêmios pela função e pela nota média**: artilheiro, craque (Bola de Ouro no Brasileirão), melhores por posição (Bola de Prata), revelação e treinador; na gala, melhor do mundo, da Europa, Rei da América, Chuteira de Ouro, melhor goleiro e revelação. Cerimônia animada com o jogador no palco segurando o troféu.
- **Premiações** (novo bloco no hub): vencedores e campeões de todas as competições, ano a ano.
- **Galeria de troféus do treinador por ano**: escolha o ano e a estante mostra os troféus daquela temporada.
- **Substituições só com a bola parada**, e o jogo só recomeça depois que todas as trocas aparecem.
- **Elenco sempre na mesma ordem** (goleiro → atacante, o melhor primeiro) em todas as telas.
- **Blocos em 3D chapado** como o botão Seguir: face sólida, contorno escuro e bloco de sombra.
- Coletivas desativadas por enquanto.
- Saves antigos: a temporada atual recomeça no formato novo (elenco, caixa e troféus são mantidos).

### Cartões com profundidade (v0.16.6)
- Cartões, placas, listas e opções ganharam o mesmo efeito 3D do botão Seguir: contorno escuro, filete dourado por dentro e uma borda de profundidade dourado-escura deslocada para baixo e para a direita. Ao tocar, o cartão afunda como o botão.

### Botões chapados na partida (v0.16.5)
- Os jogadores no campo viraram botões chapados no estilo do resto do jogo: cor sólida da camisa, contorno escuro, filete na segunda cor e sombra dura deslocada (sem brilho nem degradê). No cabeceio e no salto a sombra se afasta, dando profundidade.
- As fichas da escalação e do intervalo seguem o mesmo estilo (contorno escuro e sombra dura).

### Partida no estilo das placas (v0.16.4)
- Placar, competição, quem está com a bola, lances do canto, gols dos outros jogos, botões de velocidade/Comandar e os destaques de cartão, lesão e troca agora são placas verdes com filete dourado e sombra dura, como o resto do jogo.
- Destaques de cartão e lesão ficam menos tempo na tela (cerca de 1,3 s).
- Substituição como na vida real: feita durante o jogo, ela só acontece no campo (nome, aviso e destaque) quando a bola sai — lateral, escanteio, tiro de meta, falta ou gol. No intervalo, as trocas aparecem na volta.

### Lesões durante a partida (v0.16.3)
- O jogador do seu time pode se machucar no jogo (mais chance com pouca energia; o nutricionista reduz). Quem está mais cansado tem mais risco.
- O jogo para, aparece o destaque "Lesão • atendimento" e ele sai para a beira do campo com a cruz vermelha; o time joga com um a menos durante o atendimento.
- O médico decide: liberado (volta ao campo, com menos energia) ou sem condições. Sem condições: a tela de substituição abre sozinha com ele selecionado, e não dá para voltar ao jogo sem trocá-lo. Sem substituições disponíveis, o time fica com um a menos.
- Quem sai lesionado desfalca o time de 1 a 4 jogos (aviso nas notícias). Ao pular para o fim, o auxiliar faz a troca.

### Partida mais real e transições nos dois sentidos (v0.16.2)
- **Transições de tela**: ao abrir, a tela nova entra por cima vinda da direita; ao voltar, ela sai para a direita e revela a anterior
- **Faltas com disputa**: o defensor corre até quem conduz e só então dá o bote (linha de aviso e choque no contato)
- **Pênaltis dentro da área**: quem sofre conduz até a área antes da falta; se o lance não chegar lá, nada de "pênalti" no canto
- **Cartões e substituições em destaque**: painel no meio do campo com pausa curta; trocas do intervalo aparecem uma a uma na volta
- **Canto inferior esquerdo fiel ao campo**: escanteio só conta quando é cobrado; o nome de quem chuta é o de quem chutou no campo; lances importantes ficam mais tempo e maiores
- **Botões**: indicam para onde o jogador está virado, rastro de passe e chute, linhas do time mais organizadas
- **Mapa de calor**: só conta com a bola rolando (sem bolas paradas, comemorações e pausas)

### Negociação de verdade e apresentação do reforço (v0.16.1)
- Sem percentuais na tela: o jogador parte do salário que ganha hoje e responde com contraproposta ("quer pelo menos R$ X por mês, ou luvas maiores"). Luvas e bônus podem fazê-lo aceitar um salário menor. São 3 rodadas.
- O clube também responde: se recusar, diz por quanto negocia e a ficha continua aberta (3 rodadas); na última recusa, só o carimbo RECUSADO.
- Assinaturas só quando há acordo, e nunca iguais: cada nome tem um estilo de traço (laçada, angulosa, inicial grande ou rubrica) e cor de tinta.
- Contratação fechada: apresentação animada do reforço, o mesmo jogador da foto, com a camisa e o número do clube, sob flashes.

### Fichas de inscrição, patrocínio por local e partida mais rápida (v0.16.0)
- Pedido de transferência em forma de ficha (clube cedente e de destino, atleta, valores, modelo e pagamento). Ao enviar, você assina; se o clube aceitar, a assinatura dele é preenchida e a ficha recebe o carimbo APROVADO (ou RECUSADO).
- Contrato com o jogador também em ficha de inscrição: foto 3×4, nome, idade, nacionalidade, posição, perna boa, altura, geral, potencial, jogos, gols, clube de origem e valores, com as cláusulas embaixo. Se ele aceitar, atleta e clube assinam e a ficha é carimbada REGISTRADO.
- Patrocinadores separados por local do uniforme (peito, costas, manga e calção), com o local destacado na camisa e o nome da marca ajustado ao espaço.
- Cores das posições por setor: goleiro dourado, defesa azul, meio-campo verde e ataque vermelho.
- Partida: sem replay depois do gol; velocidades 1x, 2x, 4x e 6x, e o jogo começa na velocidade da última partida.
- Lances do canto inferior esquerdo só aparecem quando acontecem no campo (o que a simulação conta sem mostrar vai só para a súmula).
- Mapa de calor mais definido e alinhado aos botões dos jogadores.

### Escalação mais legível (v0.15.6)
- Sigla da posição ao lado do nome (na cor da posição) na escalação e no intervalo.
- Campinho da escalação mais alto e botões com margem nas bordas: o goleiro e os pontas não ficam mais cortados.

### Nota base e energia (v0.15.5)
- Todo jogador começa a partida com nota 5,0 (inclusive quem entra no segundo tempo) e ela sobe ou desce com o que ele faz; a nota final segue a mesma conta.
- Quem entra joga com a energia que tem (a do elenco), e não cheio.
- Barra de energia mais visível: maior, com contorno, em verde/amarelo/vermelho e com o percentual (campo do intervalo, ficha do jogador e lista de reservas).

### Ajustes de fim de jogo, intervalo e mapa de calor (v0.15.3)
- Fim de jogo: um bloco de números para cada time (posse, finalizações, escanteios, faltas, amarelos e vermelhos) com o placar no meio.
- Coletiva automática depois do apito (título → coletiva → resumo); o bloco Coletiva saiu do hub.
- Dicas do auxiliar só no intervalo, até 3 conforme o nível dele: estilo de jogo, jogador cansado, jogador mal na partida e defensor pendurado com amarelo. (v0.15.4) As dicas são só texto; seguir a de estilo é tocar no estilo sugerido. Os botões de estilo ficam sempre inteiros no fim do painel.
- Mapa de calor não conta mais a entrada dos times nem os cortes de cena (o goleiro não "vai" ao meio-campo).
- Novo ícone da Base.

### Números de cada jogador no resumo (v0.15.2)
- No resumo pós-jogo, tocar num jogador abre a ficha dele na partida: posição em que jogou, minutos, nota, gols, assistências, cartões e os números da posição (goleiro: defesas e gols sofridos; zagueiro: desarmes e interceptações; meia: passes e passes decisivos; atacante: finalizações, dribles etc.).

### Fim de jogo e valores em real (v0.15.1)
- Ao apito final aparece uma tela própria sobre o campo: placar, quem marcou e em que minuto, resultado, estatísticas comparadas (posse, finalizações, escanteios, faltas e cartões) e o destaque do time; Seguir leva ao resumo normal.
- Valores em real adaptados à realidade do futebol brasileiro (não é mais conversão direta do euro): preços, salários e caixa caíram para a escala brasileira.

### Transferências, contratos e animações (v0.15.0)
- Transições entre telas (a tela que sai desliza e a nova entra com os blocos em cascata).
- Anúncio animado no meio da tela: janela de transferências abre/fecha, início de cada competição e dias de premiação (com confete).
- Jogo do título: festa de campeão com a taça subindo, raios e confete.
- Mercado virou Transferências, com abas: Mercado (filtros de posição, idade, geral, preço, contrato e ordenação), Movimentações (quem trocou de clube, inclusive negócios entre outros clubes) e Técnicos (trocas no comando).
- Pré-contrato: jogador no último ano de contrato pode ser assinado a partir de 1º de julho, mesmo com a janela fechada; chega sem custo na temporada seguinte.
- Aba Contratos no Elenco: validade, tipo, salário, função, bônus e multa; renovar, mudar função, pôr na lista e rescindir (multa de metade dos salários restantes).
- Intervalo: troca de estilo corrigida; tocar num jogador em campo mostra só os reservas, do goleiro ao atacante; sem seleção, o painel mostra a leitura do auxiliar técnico (se houver) e os estilos de jogo.

### Visual de placas (v0.14.0)
- Estilo sóbrio em verde-escuro e dourado: blocos em placas com borda dourada fina; fonte Barlow e Barlow Condensed (embutidas). Mesmo layout de telas e blocos da v0.13.
- (v0.14.1) Botões chapados: cor sólida, contorno fino e sombra dura deslocada (profundidade no estilo Bullet Journal), sem brilho nem degradê; sem pregos nas placas.

### Organização das telas (v0.13.0)
- Calendário de mesa no hub: a folha do dia vira até a próxima data ao tocar em Seguir; no calendário completo, grade do mês com marcas por competição.
- Fileiras de opções (moeda, filtros, formação, estilo, cores, função etc.) viram um botão que abre uma tabela com as opções.
- Cada posição tem sua cor.
- Contrato de produtividade separado do contrato fixo: salário-base + valor por jogo + valor por gol.
- Mapa de calor com grade fina (~2,8 m) e cores mais claras.
- Carteirinha do técnico reorganizada, com números da carreira e aproveitamento.
- Textos que vazavam corrigidos; no APK o tamanho de fonte do sistema não estica mais o layout.

### Gestão da carreira do treinador (v0.12.0)
- Configurações antes de começar: moeda (real, euro, dólar, libra), nível (Fácil a Lendário), transferban por dívidas, treinar seleções e estaduais (Brasil).
- Contratos na contratação e na renovação: duração, salário, luvas, função (importante, titular, rodízio, reserva, promessa), bônus por gol e por título e contrato de produtividade.
- Mercado: vender na hora, lista de transferências com propostas, emprestar (simples, com opção ou obrigação de compra), comprar à vista, em 6x mensal ou 4x trimestral e pegar emprestado com opção ou obrigação.
- Finanças: empréstimo no banco com juros pelo nível, parcelas de compras e transferban com caixa negativo.
- Diretoria com objetivos conforme a força do time; demissão e propostas de outros clubes.
- Mensagens de jogadores (minutos, posição, querer sair, renovação) e propostas de clubes e seleções.
- Rivais trocam de técnico; coletiva pós-jogo com perguntas sobre a partida.
- Estaduais para clubes brasileiros (7 rodadas e final) e seleção nas datas Fifa, com a Copa das Nações em junho.

### Correções e cena de entrada (v0.11.0)
- Escanteio só quando a defesa toca por último (bola travada por um defensor ou espalmada pelo goleiro); chute para fora é tiro de meta.
- Impedimento só no campo adversário, com o atacante à frente do penúltimo defensor e da bola no momento do passe.
- Cena de entrada: os times saem do túnel, perfilam lado a lado com o nome do jogo e da competição, e correm para o pontapé inicial (toque para pular).

### Bola parada e disciplina (v0.10.0)
- Faltas (com barreira nas faltas perto da área), escanteios com jogadores na área, pênaltis com todos fora da área, laterais, tiros de meta e impedimentos, com aviso no campo.
- Cartões amarelos e vermelhos (inclusive segundo amarelo): o árbitro vai até o jogador, o expulso sai de campo e o time fica com um a menos (não dá para substituir). Vermelho suspende no próximo jogo (2 jogos se for direto); 3 amarelos também suspendem.
- Estatísticas da partida com escanteios, faltas e cartões; jogador do elenco mostra o selo SUSP.
- Jogadas mais naturais: troca de passes curtos, tabelas, poucos lançamentos; finalizações de dentro da área, da entrada da área e de longe, além de cabeçadas em escanteio, cobranças de falta e pênaltis.

### Visual e partida (v0.9.0)
- Paleta única verde-escuro e dourado; fonte Saira (texto) e Saira Condensed (títulos e placar), embutidas.
- Motor da partida refeito: cada jogador decide conforme a função e a fase do time — com a bola: apoios perto do portador, infiltração do atacante, ultrapassagem do lateral, troca de passes, lançamentos e fintas; sem a bola: pressão no portador, cobertura, marcação por zona e goleiro posicionado. Ninguém se teletransporta (aceleração e velocidade máxima por posição).
- Os chutes, defesas e gols sorteados pela simulação nascem da jogada em andamento: o time recupera a bola, constrói e o finalizador chega correndo à área.
- Velocidades 1x (cerca de 2 min por jogo) e 2x (cerca de 1 min); o relógio só para nos gols (comemoração e replay).
- Alertas de gols dos outros jogos aparecem um de cada vez, com minutos espaçados.

### Partida 2D e intervalo (v0.8.0)
- App em pé (retrato), com cards maiores; só a partida com o campo vira para a horizontal (no APK a tela gira sozinha; no navegador em pé o app é girado).
- Partida vista de cima com jogadores tipo botão (futebol de botão): mesma lógica de passes, chutes, cruzamentos, defesas, comemoração e replay com zoom.
- Escalação sempre de baixo para cima (gol embaixo).
- Intervalo (e botão Comandar) em tela cheia: campo com a escalação à esquerda, desempenho do jogador tocado no meio (nota, energia e números da posição: passes, desarmes, interceptações, cruzamentos, dribles, finalizações, defesas…) com mapa de calor no campo, reservas em cima à direita e estilos de jogo embaixo.
- Alertas de gols dos outros jogos da rodada no canto inferior direito; esses placares são os mesmos que entram na tabela.

## Estrutura

- `index.html` — casca do app
- `css/style.css` — visual
- `js/data.js` — dados fixos (clubes, formações, marcas, prêmios, coletivas)
- `js/core.js` — save, navegação, desenhos (avatar, escudo, uniforme)
- `js/world.js` — elencos, finanças, patrocínios, mercado
- `js/comps.js` — ligas reais, acesso e rebaixamento, vagas, copas (grupos, fase de liga, mata-mata) e supercopas
- `js/awards.js` — números da temporada por jogador, prêmios por função, cerimônia e histórico
- `js/calendar.js` — calendário de eventos, copas, sorteios, premiações e troféus
- `js/screens-calendar.js` — calendário completo, espaço do treinador e salas de troféus
- `js/screens-start.js` — telas iniciais
- `js/screens-coach.js` — modo treinador (+ calendário e notícias)
- `js/screens-player.js` — modo jogador
- `js/match.js` — partidas, lances por gestos e fim de temporada
- `js/match2d.js` — partida 2D vista de cima
- `js/match-extra.js` — estatísticas por jogador, mapa de calor, intervalo e gols dos outros jogos
- `js/career.js` — gestão do treinador: configurações, contratos, transferências, pré-contratos, finanças, diretoria, mensagens, seleções e estaduais
- `js/icons.js` — ícones

## App Android (APK)

A pasta `android/` tem o app que roda o jogo em tela cheia, em pé (a partida gira para a horizontal) e sem internet (fontes embutidas).
Para gerar o APK: `APKTOOL=apktool.jar SIGNER=signer.jar ./android/build-apk.sh` (precisa de Java; links das ferramentas no script).
O APK sai assinado com chave de depuração, bom para testes. Para publicar na Play Store será preciso uma chave própria.

## Como rodar

Online: https://sr-leo.github.io/jogodefutebola/ (também dá para "Adicionar à tela inicial").

Abra `index.html` no navegador (ou ative o GitHub Pages neste repositório e acesse pelo celular).
Dá para "Adicionar à tela inicial" e abrir como app.

## Próximas ideias

- Campanhas publicitárias do jogador
- Copas e competições continentais
- Lances defensivos no modo jogador (desarme, interceptação)
