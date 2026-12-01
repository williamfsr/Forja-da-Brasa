// v21: campanha reescrita — horror gótico no espírito de Curse of Strahd e dos contos dos Domínios do Pavor (Guia de Van Richten).
// Textos originais. A disciplina do herói (treino, estudo, vigília) continua sendo a defesa contra a Névoa, mas é o pano de fundo:
// as missões são investigações, escolhas e masmorras. "nv" é a DIFICULDADE RECOMENDADA, não um bloqueio.
// Passos do tipo { k: 'flag' } são cumpridos conversando com pessoas do Vale (tópicos em TOPICOS_MISSAO, às vezes com teste de perícia).

export const QUESTS_21 = [
  // ===================== PRINCIPAIS =====================
  { id: 'p1', tipo: 'principal', ato: 1, nv: 1, titulo: 'O Que Resta de Nós', npc: 'brasa', req: {},
    resumo: 'A forja de Forjaluz se apagou na mesma noite em que doze pessoas não acordaram. Mestra Brasa diz que o fogo só volta se alguém jurar não parar — e que o porão, a antiga Casa do Repouso, está respirando.',
    passos: [
      { txt: 'Faça o Juramento da Arena: registre sua primeira série', obj: { k: 'series', n: 1 }, fala: 'Mestre Ferrão não aplaude. "Todo mundo jura. O difícil é o segundo dia."' },
      { txt: 'Pergunte a Mestra Brasa o que ela ouviu no porão', obj: { k: 'flag', f: 'p1_brasa' }, fala: 'Brasa acende uma vela com a mão trêmula: "Ouvi alguém contando. De trás para frente. Como quem conta os dias de um condenado."' },
      { txt: 'Desça à Casa do Repouso (Cap. 1)', obj: { k: 'capitulo', n: 1 }, fala: 'Entre catres apodrecidos, doze nomes riscados na parede — e um décimo terceiro ainda em branco. Embaixo, um caderno meio queimado assinado com a letra N.' }],
    rec: { ouroK: 3, lore: ['pg1'], flag: 'casa_repouso' } },
  { id: 'p2', tipo: 'principal', ato: 1, nv: 2, titulo: 'A Patrulha Que Voltou Errada', npc: 'lucia', req: { quest: 'p1' },
    resumo: 'Seis guardas saíram para a Neblina. Seis voltaram. A Capitã Lúcia jura que um deles não é quem diz ser — ele não pisca, não come e chama a mulher pelo nome da primeira esposa.',
    passos: [
      { txt: 'Ouça o relato da Capitã Lúcia', obj: { k: 'flag', f: 'p2_lucia' }, fala: 'Lúcia: "Eu enterrei o pai dele. Ontem ele me perguntou como o pai está."' },
      { txt: 'Refaça o caminho da patrulha (20 min de aeróbico)', obj: { k: 'aero', n: 20 }, fala: 'Na Neblina, as pegadas da patrulha seguem em frente — e voltam em sete pares.' },
      { txt: 'Siga os rastros até o fim (Cap. 2)', obj: { k: 'capitulo', n: 2 }, fala: 'No fim da trilha, um uniforme dobrado com cuidado sobre uma pedra. O guarda verdadeiro nunca voltou.' }],
    rec: { ouroK: 3, lore: ['pg2'], moral: 3, flag: 'p2_feita' } },
  { id: 'p3', tipo: 'principal', ato: 1, nv: 3, titulo: 'A Corredora Que Não Envelhece', npc: 'ilara', req: { quest: 'p2' },
    resumo: 'Ilara Venn corre na Trilha desde antes de os avós de Forjaluz nascerem. Ela tem o mesmo rosto da estátua no templo — e diz que, se parar, alguém a alcança.',
    passos: [
      { txt: 'Pergunte a Ilara de quem ela foge', obj: { k: 'flag', f: 'p3_ilara' }, fala: 'Ilara, sem fôlego: "Ele não corre. Ele espera. É pior."' },
      { txt: 'Acompanhe o ritmo dela (30 min de aeróbico)', obj: { k: 'aero', n: 30 }, fala: 'Ao seu lado, por um instante, Ilara sorri. Depois olha para trás e acelera.' },
      { txt: 'Entre na Biblioteca Esquecida atrás do nome dela (Cap. 3)', obj: { k: 'capitulo', n: 3 }, fala: 'Num registro de batismo de três séculos atrás: "Ilara Venn". Ao lado, em outra tinta: "devolvida".' }],
    rec: { ouroK: 5, lore: ['pg3'], flag: 'ilara_amiga', moral: 4 } },
  { id: 'p4', tipo: 'principal', ato: 1, nv: 4, titulo: 'O Livro Que Lê de Volta', npc: 'eruvim', req: { quest: 'p3' },
    resumo: 'Eruvim encontrou o Diário de Nhor — o primeiro campeão, o homem que virou Rei. Mas o livro só se deixa ler por quem não desiste dele, e às vezes as páginas descrevem o leitor.',
    passos: [
      { txt: 'Estude o Diário (60 min de estudo)', obj: { k: 'estudo', n: 60 }, fala: 'Uma linha nova aparece enquanto você lê: "Ele também começou assim."' },
      { txt: 'Convença Eruvim a abrir a seção proibida (teste)', obj: { k: 'flag', f: 'p4_proibida' }, fala: 'Eruvim destranca a grade sem olhar para você. "Se ouvir seu nome lá dentro, não responda."' },
      { txt: 'Mantenha três vigílias completas (3 dias perfeitos)', obj: { k: 'perfeitos', n: 3 }, fala: 'Na terceira noite, o Diário amanhece com uma página a mais, escrita com a sua letra.' }],
    rec: { ouroK: 6, lore: ['pg4'], leitura: true } },
  { id: 'p5', tipo: 'principal', ato: 2, nv: 5, titulo: 'O Sol de Vidro', npc: 'aurora', req: { quest: 'p4' },
    resumo: 'O Diário fala de um sol que Nhor guardou num vidro antes de se sentar no trono, para que alguém pudesse acordá-lo um dia. Irmã Aurora acha que sabe onde ele foi enterrado — e tem medo de estar certa.',
    passos: [
      { txt: 'Fortaleça o braço que vai carregá-lo (30 séries)', obj: { k: 'series', n: 30 }, fala: 'Aurora: "Quem segura o sol queima as mãos. Que ao menos sejam mãos fortes."' },
      { txt: 'Recupere o Sol de Vidro', obj: { k: 'capRel', rel: 'sol' }, fala: 'O vidro está quente como uma pele. Dentro, a luz pulsa no ritmo do seu coração.' }],
    rec: { ouroK: 8, reliquia: 'sol' } },
  { id: 'p6', tipo: 'principal', ato: 2, nv: 7, titulo: 'O Símbolo Que Não Reza', npc: 'aurora', req: { quest: 'p5' },
    resumo: 'O símbolo sagrado da antiga ordem foi roubado da igreja de Alvorada. O padre diz que foi vendido. Os fiéis dizem que o padre o vendeu. Ninguém em Alvorada sonha há meses.',
    passos: [
      { txt: 'Pergunte ao Padre de Alvorada para quem vendeu o símbolo (teste)', obj: { k: 'flag', f: 'p6_padre' }, fala: 'O padre desaba: "Eu vendi para que eles dormissem. Dormir sem sonhar é melhor do que sonhar com Ele."' },
      { txt: 'Percorra as estradas atrás do comprador (150 min de aeróbico)', obj: { k: 'aero', n: 150 }, fala: 'Em cada vila, alguém lembra de um homem sem sombra que pagou em moedas frias.' },
      { txt: 'Recupere o Símbolo Sagrado', obj: { k: 'capRel', rel: 'simbolo' }, fala: 'O símbolo está gelado. Quando você o segura, Alvorada inteira sonha — e acorda gritando. É um começo.' }],
    rec: { ouroK: 10, reliquia: 'simbolo' } },
  { id: 'p7', tipo: 'principal', ato: 3, nv: 9, titulo: 'As Páginas Arrancadas', npc: 'eruvim', req: { quest: 'p6' },
    resumo: 'Faltam páginas no Diário: as que contam o que Nhor fez na noite em que parou. Eruvim acha que o próprio Rei as arrancou. Ele quer saber por que um rei teria vergonha.',
    passos: [
      { txt: 'Estude as entrelinhas (240 min de estudo)', obj: { k: 'estudo', n: 240 }, fala: 'Nas margens, quase apagado: "Ela me pediu para parar. Eu parei. Ela não acordou."' },
      { txt: 'Recupere as páginas do Diário', obj: { k: 'capRel', rel: 'diario' }, fala: 'Nas páginas recuperadas, a história que o Rei esconde: ele não parou por cansaço. Parou por luto — e fez o Vale inteiro parar com ele.' }],
    rec: { ouroK: 12, reliquia: 'diario', lore: ['pg14'] } },
  { id: 'p8', tipo: 'principal', ato: 3, nv: 11, titulo: 'O Aliado Esquecido', npc: 'hornfel', req: { quest: 'p7' },
    resumo: 'Alguém lutou ao lado de Nhor até o fim e foi apagado da história. O General Hornfel lembra de um nome — e do juramento que todos quebraram, menos esse.',
    passos: [
      { txt: 'Supere seus próprios limites duas vezes (2 PRs)', obj: { k: 'prs', n: 2 }, fala: 'Hornfel: "Foi assim que ele treinava. Contra o homem que era ontem."' },
      { txt: 'Encontre o Aliado', obj: { k: 'capRel', rel: 'aliado' }, fala: 'O Aliado está vivo, se é que se pode chamar assim. Ele não dorme há três séculos. "Você demorou."' }],
    rec: { ouroK: 14, aliado: true } },
  { id: 'p9', tipo: 'principal', ato: 4, nv: 15, titulo: 'A Escolha de Ilara', npc: 'ilara', req: { quest: 'p8' },
    resumo: 'O Rei mandou um convite: Ilara pode parar de correr. Ele promete que ela vai dormir em paz, para sempre, ao lado de quem ela perdeu. Ela está pensando em aceitar.',
    passos: [
      { txt: 'Mostre a ela que vale continuar (5 dias perfeitos)', obj: { k: 'perfeitos', n: 5 }, fala: 'Ilara relê as cartas que nunca enviou. "Você continua. Por quê?"' },
      { txt: 'Invada a Corte dos Sussurros antes que ela vá (Cap. 16)', obj: { k: 'capitulo', n: 16 }, fala: 'Na Corte, cem cortesãos adormecidos sussurram a mesma frase: "Pare. Pare. Pare." Ilara tapa os ouvidos e fica ao seu lado.' }],
    rec: { ouroK: 16, lore: ['pg16'], flag: 'ilara_escolheu' } },
  { id: 'p10', tipo: 'principal', ato: 5, nv: 18, titulo: 'O Trono Imóvel', npc: 'brasa', req: { quest: 'p9' },
    resumo: 'O Rei da Inércia espera. Não com um exército — com uma cadeira vazia ao lado da dele, do seu tamanho.',
    passos: [{ txt: 'Suba ao Trono Imóvel (Cap. 20)', obj: { k: 'capitulo', n: 20 }, fala: 'O Rei se levanta pela primeira vez em trezentos anos. As pernas dele não sabem mais como.' }],
    rec: { ouroK: 30, lore: ['pg20'], flag: 'rei_vencido' } },

  // ===================== SECUNDÁRIAS =====================
  { id: 's1', tipo: 'secundaria', ato: 1, nv: 2, titulo: 'O Pão Que Faz Esquecer', npc: 'vovo', req: { quest: 'p1' },
    resumo: 'No Moinho dos Doces Sonhos, a Vovó vende um pão que tira a fome, o medo e os sonhos. As famílias que compram ficam mais calmas. E mais lentas. E então param de aparecer na feira.',
    passos: [
      { txt: 'Pergunte à Vovó do que é feito o pão (teste)', obj: { k: 'flag', f: 's1_vovo' }, fala: 'A Vovó sorri sem dentes: "Farinha, mel e um pouquinho de quem já não precisa acordar."' },
      { txt: 'Coma comida honesta por três dias (3 banquetes)', obj: { k: 'banquetes', n: 3 }, fala: 'O cheiro do pão da Vovó, que antes chamava você, agora embrulha o estômago.' },
      { txt: 'Desça ao porão do moinho (1 masmorra)', obj: { k: 'masmorras', n: 1 }, fala: 'No porão, prateleiras de pessoas adormecidas, enfileiradas como sacos de farinha. Algumas ainda respiram.' }],
    rec: { ouroK: 6, item: 'i_restorative_ointment', moral: 4, lore: ['pg5'] } },
  { id: 's2', tipo: 'secundaria', ato: 2, nv: 6, titulo: 'Os Juramentados de Prata', npc: 'hornfel', req: { quest: 'p2' },
    resumo: 'Na Fortaleza Dracoprata, os cavaleiros mortos da Chama Prateada ainda montam guarda. O General Hornfel diz que eles só vão descansar quando alguém vivo honrar o juramento que eles fizeram.',
    passos: [
      { txt: 'Ouça o juramento do General Hornfel', obj: { k: 'flag', f: 's2_juramento' }, fala: 'Hornfel: "Prometemos não ceder enquanto houvesse alguém para proteger. Ainda há."' },
      { txt: 'Treine com os juramentados (50 séries)', obj: { k: 'series', n: 50 }, fala: 'Os fantasmas repetem os seus movimentos, um segundo atrasados, como um eco de aço.' },
      { txt: 'Liberte a Estalagem do Meio da Noite (Cap. 8)', obj: { k: 'capitulo', n: 8 }, fala: 'Um a um, os cavaleiros baixam as espadas. Hornfel fica. "Ainda não. Não enquanto você estiver na estrada."' }],
    rec: { ouroK: 8, item: 'i_arrow_catching_shield', lore: ['pg12'], flag: 'hornfel_jurou' } },
  { id: 's3', tipo: 'secundaria', ato: 2, nv: 5, titulo: 'O Sino Que Toca Para Dentro', npc: 'padre', req: { quest: 'p2' },
    resumo: 'O sino de Alvorada toca toda noite à meia-noite, mas ninguém o ouve do lado de fora — só quem está dentro das casas. Quem ouve as treze badaladas amanhece mais velho.',
    passos: [
      { txt: 'Estude os registros do campanário (120 min de estudo)', obj: { k: 'estudo', n: 120 }, fala: 'O sino foi fundido com o metal das correntes de um condenado. O nome dele está raspado em todos os livros.' },
      { txt: 'Descubra com o Padre quem foi o condenado (teste)', obj: { k: 'flag', f: 's3_condenado' }, fala: 'O padre sussurra: "Ele só pedia para sair da cela e andar. Negaram. Ele ainda anda — dentro do sino."' },
      { txt: 'Desça às criptas sob o campanário (1 masmorra)', obj: { k: 'masmorras', n: 1 }, fala: 'Você quebra as correntes. Naquela noite o sino toca uma última vez — para fora.' }],
    rec: { ouroK: 8, item: 'pocao3', moral: 6 } },
  { id: 's4', tipo: 'secundaria', ato: 2, nv: 6, titulo: 'A Ponte dos Enforcados', npc: 'lucia', req: { quest: 'p2' },
    resumo: 'Na Garganta do Vento, a velha ponte caiu e restou uma corda, onde balançam os que tentaram atravessar. Do outro lado ficou uma aldeia inteira, sem comida, olhando.',
    passos: [
      { txt: 'Prepare os braços para a travessia (20 séries de barra)', obj: { k: 'lift', id: 'barra', n: 20 }, fala: 'Mão sobre mão, sobre o abismo. Os enforcados viram a cabeça para acompanhar você.' },
      { txt: 'Pergunte à Capitã Lúcia por que a guarda nunca reconstruiu a ponte', obj: { k: 'flag', f: 's4_lucia' }, fala: 'Lúcia desvia o olhar: "Ordem do prefeito de Marcha-Lenta. Quem não atravessa não foge."' }],
    rec: { ouroK: 6, item: 'i_boots_of_striding_and_springing' } },
  { id: 's5', tipo: 'secundaria', ato: 2, nv: 7, titulo: 'O Vinho de Sangue Lento', npc: 'brindival', req: { quest: 'p4' },
    resumo: 'O Vinhedo do Brinde Eterno serve um vinho que faz o tempo passar devagar. Os convidados brindam há dias. Alguns há anos. Ninguém lembra de ter chegado.',
    passos: [
      { txt: 'Recuse a taça e interrogue Brindival (teste)', obj: { k: 'flag', f: 's5_brindival' }, fala: 'Brindival ri até tossir: "Um brinde a quem recusa! São tão raros que eu guardo os ossos."' },
      { txt: 'Fique sóbrio e firme por três dias (3 dias perfeitos)', obj: { k: 'perfeitos', n: 3 }, fala: 'Na terceira manhã, os convidados piscam. Uma mulher pergunta pelo filho. O filho tem cabelos brancos.' }],
    rec: { ouroK: 10, item: 'i_cloak_of_protection' } },
  { id: 's6', tipo: 'secundaria', ato: 2, nv: 6, titulo: 'As Três Comadres do Brejo', npc: 'barqueiro', req: { quest: 'p3' },
    resumo: 'No Brejo de Berez, três velhas trocam favores por nomes. Quem dá o nome esquece quem é. O barqueiro deu o dele há tanto tempo que só responde por "barqueiro".',
    passos: [
      { txt: 'Pergunte ao Barqueiro o que ele trocou', obj: { k: 'flag', f: 's6_barqueiro' }, fala: 'O barqueiro: "Pedi que minha filha voltasse do rio. Ela voltou. Não era ela."' },
      { txt: 'Decifre a adivinha das comadres (60 min de estudo)', obj: { k: 'estudo', n: 60 }, fala: '"O que se perde ao ser dito?" Você sabe a resposta. Elas também. É o silêncio — e o nome.' },
      { txt: 'Atravesse o Pântano Silente (Cap. 6)', obj: { k: 'capitulo', n: 6 }, fala: 'No caldeirão das comadres, nomes boiam como folhas. Você devolve o do barqueiro. Ele chora pela filha pela primeira vez.' }],
    rec: { ouroK: 7, item: 'i_ioun_stone_of_protection', lore: ['pg7'] } },
  { id: 's7', tipo: 'secundaria', ato: 1, nv: 4, titulo: 'O Rosto no Espelho da Tavi', npc: 'tavi', req: { quest: 'p2' },
    resumo: 'O espelho da taverna mostra os clientes um segundo atrasados. Ontem, mostrou a Tavi sorrindo enquanto a Tavi real chorava. Hoje o reflexo não está mais lá.',
    passos: [
      { txt: 'Pergunte à Tavi o que o reflexo sussurrou', obj: { k: 'flag', f: 's7_tavi' }, fala: 'Tavi esfrega as mãos no avental: "Disse que podia ficar no meu lugar. Que eu podia descansar."' },
      { txt: 'Seja mais forte do que ontem (1 PR)', obj: { k: 'prs', n: 1 }, fala: 'Na sala dos espelhos da taverna, o reflexo tenta acompanhar o seu movimento — e não consegue.' }],
    rec: { ouroK: 12, item: 'i_flask_of_holy_water', lore: ['pg15'] } },
  { id: 's8', tipo: 'secundaria', ato: 3, nv: 10, titulo: 'O Arquivo Âmbar', npc: 'eruvim', req: { quest: 'p4' },
    resumo: 'Sob o Templo Âmbar há uma biblioteca de pecados: cada livro é uma pessoa que pediu para ser esquecida. Eruvim quer saber por que o livro dele está lá.',
    passos: [
      { txt: 'Leia o que ninguém deveria ler (200 min de estudo)', obj: { k: 'estudo', n: 200 }, fala: 'O livro de Eruvim tem uma única frase, repetida até o fim: "Eu poderia ter impedido."' },
      { txt: 'Conte a Eruvim o que leu (teste)', obj: { k: 'flag', f: 's8_eruvim' }, fala: 'Eruvim fecha os olhos: "Então eu me esqueci de propósito. Que covarde eu fui." E não se esquece mais.' }],
    rec: { ouroK: 10, item: 'i_ioun_stone_of_regeneration', lore: ['pg13'], insp: 1 } },
  { id: 's9', tipo: 'secundaria', ato: 2, nv: 7, titulo: 'A Cidade Que Esqueceu o Próprio Nome', npc: 'estalajadeira', req: { quest: 'p3' },
    resumo: 'Em Marcha-Lenta, ninguém lembra do nome da cidade, do prefeito ou dos próprios filhos depois do pôr do sol. A estalajadeira anota tudo num livro e relê de manhã, chorando.',
    passos: [
      { txt: 'Leia o livro da estalajadeira', obj: { k: 'flag', f: 's9_livro' }, fala: 'Na última página, com a letra dela: "Não confie no homem de cinza que anota por nós."' },
      { txt: 'Faça a ronda pelas ruas ao entardecer (120 min de aeróbico)', obj: { k: 'aero', n: 120 }, fala: 'O homem de cinza recolhe as memórias das janelas como quem colhe roupa do varal.' }],
    rec: { ouroK: 6, moral: 6, item: 'i_brooch_of_shielding' } },
  { id: 's10', tipo: 'secundaria', ato: 2, nv: 5, titulo: 'O Círculo Cinzento', npc: 'druida', req: { quest: 'p2' },
    resumo: 'Os druidas da Colina acreditam que o mundo deveria parar de crescer e envelhecer em paz. Eles queimam pomares jovens e oferecem sementes ao Rei.',
    passos: [
      { txt: 'Ouça o druida do Círculo', obj: { k: 'flag', f: 's10_druida' }, fala: 'O druida: "Tudo o que cresce sofre. Tudo o que para, descansa. Por que você insiste em sofrer?"' },
      { txt: 'Expulse as feras do Círculo (15 criaturas)', obj: { k: 'abates', n: 15 }, fala: 'As feras do Círculo morrem devagar. Os druidas ajoelham e agradecem por elas pararem.' },
      { txt: 'Replante o pomar queimado (20 séries)', obj: { k: 'series', n: 20 }, fala: 'Mestra Brasa leva mudas de Forjaluz. "Fogo e horta. Quem diria."' }],
    rec: { ouroK: 4, item: 'i_belt_of_hill_giant_strength', moral: 4 } },
  { id: 's11', tipo: 'secundaria', ato: 3, nv: 9, titulo: 'Cartas Para Aélis', npc: 'ilara', req: { quest: 'p3' },
    resumo: 'Ilara escreve cartas para uma mulher chamada Aélis, que morreu há trezentos anos. Ela não lembra de tê-la conhecido. Só lembra de ter prometido voltar.',
    passos: [
      { txt: 'Junte 8 páginas do Diário de Nhor', obj: { k: 'paginas', n: 8 }, fala: 'Aélis era a esposa de Nhor. A que pediu para ele parar. Ilara era a filha dos dois.' },
      { txt: 'Conte a verdade a Ilara (teste)', obj: { k: 'flag', f: 's11_verdade' }, fala: 'Ilara para de correr pela primeira vez em três séculos. Senta. E chora pelo pai que ela não lembrava de odiar.' }],
    rec: { ouroK: 8, lore: ['pg10'], item: 'i_cloak_of_displacement', flag: 'ilara_salva' } },
  { id: 's12', tipo: 'secundaria', ato: 3, nv: 9, titulo: 'O Que Senta no Peito do Menino', npc: 'aurora', req: { quest: 'p4' },
    resumo: 'Um menino de Forjaluz não sai da cama há semanas. Ele diz que, toda noite, uma velha senta no peito dele e conta os batimentos. Ela está quase terminando de contar.',
    passos: [
      { txt: 'Pergunte a Irmã Aurora o que ela viu à noite', obj: { k: 'flag', f: 's12_aurora' }, fala: 'Aurora: "Uma sombra sentada na cama, com os joelhos dobrados como um sapo. Ela olhou para mim e pôs o dedo nos lábios."' },
      { txt: 'Fique ativo por 7 dias para que ele veja que dá', obj: { k: 'dias', n: 7 }, fala: 'Na sétima noite, a sombra se levanta do peito dele — e senta na beira da sua cama.' },
      { txt: 'Expulse a velha da casa (1 masmorra)', obj: { k: 'masmorras', n: 1 }, fala: 'O menino abre a porta. Está pálido e magro. "Posso andar com você até a esquina?"' }],
    rec: { ouroK: 14, moral: 10, lore: ['pg17'] } },
  // ---- contos novos (domínios do pavor) ----
  { id: 's13', tipo: 'secundaria', ato: 2, nv: 6, titulo: 'A Casa das Lamentações', npc: 'ordalia', req: { quest: 'p3' },
    resumo: 'Na estrada de Marcha-Lenta, a Casa Vesperina está à venda há cem anos. Cada família que a comprou morreu do mesmo jeito: em silêncio, sentada à mesa, com a comida intocada. Dona Ordália quer conversar com quem ainda mora lá.',
    passos: [
      { txt: 'Faça a sessão com Dona Ordália (teste de Sabedoria)', obj: { k: 'flag', f: 's13_sessao' }, fala: 'A prancha se move sozinha: M-E-S-A. E depois, mais rápido: E-L-E N-Ã-O D-E-I-X-A L-E-V-A-N-T-A-R.' },
      { txt: 'Leia os diários das cinco famílias (90 min de estudo)', obj: { k: 'estudo', n: 90 }, fala: 'Todos descrevem o mesmo convidado à cabeceira, de costas, que nunca toca no prato e espera que todos terminem.' },
      { txt: 'Desça ao porão da casa (1 masmorra)', obj: { k: 'masmorras', n: 1 }, fala: 'Atrás da parede, a cadeira da cabeceira, pregada ao chão. Você a quebra. Lá em cima, cinco pratos caem ao mesmo tempo.' }],
    rec: { ouroK: 8, item: 'i_flask_of_holy_water', moral: 5 } },
  { id: 's14', tipo: 'secundaria', ato: 3, nv: 10, titulo: 'O Anatomista do Gelo', npc: 'alquimista', req: { quest: 'p4' },
    resumo: 'Corpos de adormecidos estão sumindo do cemitério de Forjaluz. O alquimista reconhece as incisões: um antigo colega dele quer costurar um homem que nunca se canse. Ele já tem as pernas.',
    passos: [
      { txt: 'Pergunte ao alquimista quem era o colega', obj: { k: 'flag', f: 's14_colega' }, fala: '"Doutor Veisz. Ele dizia que o cansaço é um defeito de fábrica. Que ele podia consertar Deus."' },
      { txt: 'Siga o rastro das carroças (10 criaturas no caminho)', obj: { k: 'abates', n: 10 }, fala: 'As carroças de Veisz são puxadas por cavalos costurados, que não param nem quando caem.' },
      { txt: 'Invada a Torre do Mago Cinzento, onde ele trabalha (Cap. 10)', obj: { k: 'capitulo', n: 10 }, fala: 'Na mesa de Veisz, a criatura abre os olhos. Ela não tem pálpebras. Ela nunca vai dormir — e implora para que você a deixe.' }],
    rec: { ouroK: 10, item: 'i_ioun_stone_of_protection', moral: 6 } },
  { id: 's15', tipo: 'secundaria', ato: 3, nv: 11, titulo: 'O Baile das Máscaras Paradas', npc: 'quinzinho', req: { quest: 'p5' },
    resumo: 'Quinzinho recebeu um convite dourado para o baile da Corte dos Sussurros. Os nobres de lá usam máscaras sorridentes há tanto tempo que ninguém sabe se ainda há rostos embaixo.',
    passos: [
      { txt: 'Descubra com Brindival quem envia os convites', obj: { k: 'flag', f: 's15_convite' }, fala: 'Brindival, sério pela primeira vez: "O anfitrião é o Rei. O baile é para escolher o próximo convidado da cadeira vazia."' },
      { txt: 'Não ceda durante as noites do baile (2 dias perfeitos)', obj: { k: 'perfeitos', n: 2 }, fala: 'As máscaras viram para você em uníssono. Uma delas tem o seu rosto, sorrindo.' },
      { txt: 'Desmascare a Corte (Cap. 16)', obj: { k: 'capitulo', n: 16 }, fala: 'Debaixo das máscaras, rostos adormecidos — calmos, felizes, vazios. Alguns agradecem quando você os acorda. A maioria não.' }],
    rec: { ouroK: 12, item: 'i_cloak_of_protection', moral: 6 } },
  { id: 's16', tipo: 'secundaria', ato: 3, nv: 12, titulo: 'A Rainha de Sal', npc: 'eruvim', req: { quest: 'p6' },
    resumo: 'O Cemitério dos Gigantes guarda uma rainha embalsamada em sal que jurou nunca descansar até recuperar o reino. Alguém abriu o túmulo. Agora a sede se espalha pelo Vale: quem bebe a água do poço seca por dentro.',
    passos: [
      { txt: 'Traduza as inscrições do túmulo (120 min de estudo)', obj: { k: 'estudo', n: 120 }, fala: 'A Rainha não quer vingança. Quer o próprio coração, guardado num vaso que alguém vendeu na feira de Andarilhos.' },
      { txt: 'Encontre o vaso com Dona Ordália (teste de Inteligência)', obj: { k: 'flag', f: 's16_vaso' }, fala: 'Ordália empalidece: "Eu usei como floreira. As flores nunca murcharam."' },
      { txt: 'Devolva o coração no Cemitério dos Gigantes (Cap. 11)', obj: { k: 'capitulo', n: 11 }, fala: 'A Rainha aperta o vaso contra o peito de sal e, pela primeira vez em mil anos, se deita.' }],
    rec: { ouroK: 12, item: 'i_ioun_stone_of_regeneration', moral: 5 } },
  { id: 's17', tipo: 'secundaria', ato: 1, nv: 4, titulo: 'A Caçada', npc: 'ferrao', req: { quest: 'p2' },
    resumo: 'Toda lua nova, um senhor de terras do Vale solta um prisioneiro na floresta e o caça com cães e convidados. Desta vez, o prisioneiro é o sobrinho de Mestre Ferrão.',
    passos: [
      { txt: 'Ouça o plano de Mestre Ferrão', obj: { k: 'flag', f: 's17_ferrao' }, fala: 'Ferrão: "Eu não sei correr. Você sabe. Corra na frente; eu cuido de quem vier atrás."' },
      { txt: 'Fuja da matilha pela mata (90 min de aeróbico)', obj: { k: 'aero', n: 90 }, fala: 'Os cães param de latir quando você para. Eles ouvem o seu coração.' },
      { txt: 'Enfrente o Lobo da Estrada (Cap. 4)', obj: { k: 'capitulo', n: 4 }, fala: 'O sobrinho de Ferrão está vivo, preso numa jaula de troféus. Ao lado, outras jaulas, com etiquetas e datas.' }],
    rec: { ouroK: 8, item: 'pocao3', moral: 5 } },
  { id: 's18', tipo: 'secundaria', ato: 2, nv: 7, titulo: 'Os Ratos de Debaixo da Ponte', npc: 'tavi', req: { quest: 'p3' },
    resumo: 'A taverna perde mantimentos toda noite, e os bêbados que dormem no beco somem. A Tavi ouviu, no porão, ratos conversando com voz de gente sobre o preço de cada um.',
    passos: [
      { txt: 'Pergunte ao Barqueiro quem vive embaixo da ponte (teste de Carisma)', obj: { k: 'flag', f: 's18_ponte' }, fala: 'O barqueiro cospe na água: "Uma família inteira. De dia, gente. De noite, pele e dente. E eles cobram pedágio."' },
      { txt: 'Limpe os esgotos e as tocas (2 masmorras)', obj: { k: 'masmorras', n: 2 }, fala: 'Na toca maior, um registro contábil com nomes de Forjaluz — e quanto cada um vale em ouro para o Rei.' }],
    rec: { ouroK: 9, item: 'i_arrow_catching_shield', moral: 4 } },
  { id: 's19', tipo: 'secundaria', ato: 2, nv: 8, titulo: 'O Relógio Que Bate Treze', npc: 'gaudencio', req: { quest: 'p4' },
    resumo: 'Na Estalagem do Meio da Noite, o relógio do saguão bate treze vezes. Na décima terceira, os hóspedes revivem o pior dia da vida. Alguns se hospedam de propósito.',
    passos: [
      { txt: 'Estude o mecanismo do relógio (60 min de estudo)', obj: { k: 'estudo', n: 60 }, fala: 'Entre as engrenagens, dentes humanos fazem as vezes de catraca.' },
      { txt: 'Pergunte a Gaudêncio por que ele nunca vai embora', obj: { k: 'flag', f: 's19_gaudencio' }, fala: 'Gaudêncio: "No meu pior dia, minha filha ainda estava viva. Treze badaladas por noite. Você me julga?"' },
      { txt: 'Pare o relógio (Cap. 8)', obj: { k: 'capitulo', n: 8 }, fala: 'O relógio para. Gaudêncio chora a filha pela primeira vez como quem perdeu — e não como quem espera.' }],
    rec: { ouroK: 9, item: 'i_brooch_of_shielding', moral: 5 } },
  { id: 's20', tipo: 'secundaria', ato: 3, nv: 10, titulo: 'Carne da Minha Carne', npc: 'alquimista', req: { quest: 'p5' },
    resumo: 'Duas irmãs gêmeas dirigem as Minas de Ferrugem. Uma envenena os mineiros para que trabalhem sem parar; a outra os envenena para que parem para sempre. Cada uma acusa a outra. As duas podem estar certas.',
    passos: [
      { txt: 'Peça a Irmã Aurora que identifique o veneno (teste de Sabedoria)', obj: { k: 'flag', f: 's20_veneno' }, fala: 'Aurora: "Dois venenos. Um faz o corpo esquecer o cansaço. O outro faz esquecer de acordar. Os dois matam."' },
      { txt: 'Seja mais forte do que ontem (1 PR)', obj: { k: 'prs', n: 1 }, fala: 'Os mineiros veem você erguer o que eles carregam a contragosto. Alguns largam as picaretas.' },
      { txt: 'Desça às Minas de Ferrugem (Cap. 7)', obj: { k: 'capitulo', n: 7 }, fala: 'Na câmara mais funda, as irmãs dividem a mesma cadeira, costuradas pelo pulso. Elas pedem que você escolha qual delas solta.' }],
    rec: { ouroK: 10, item: 'i_restorative_ointment', moral: 6 } },
];

// lugares do mapa para cada missão (setas no mapa do Vale)
export const QLUG_21 = { p1: ['vila'], p2: ['vila'], p3: ['vila', 'alvorada'], p4: ['vila'], p5: ['andarilhos'], p6: ['alvorada'], p7: ['vila'], p8: ['fortaleza'], p9: ['cidadela'], p10: ['cidadela'],
  s1: ['moinho'], s2: ['fortaleza'], s3: ['alvorada'], s4: ['garganta'], s5: ['vinhedo'], s6: ['brejo'], s7: ['vila'], s8: ['ambar'], s9: ['marcha'], s10: ['colina'], s11: ['vila'], s12: ['vila'],
  s13: ['andarilhos', 'marcha'], s14: ['vila'], s15: ['vinhedo'], s16: ['andarilhos'], s17: ['vila'], s18: ['vila', 'brejo'], s19: ['marcha'], s20: ['vila'] };

// Tópicos de investigação: aparecem na conversa com o NPC enquanto o passo da missão está ativo.
// teste: { atr, dc } — falhar não encerra a missão: dá para tentar de novo outro dia (ou subir o atributo).
const naEtapa = (q, i) => (c) => { const e = c.s.campanha.q[q]; return !!e && e.est === 'ativa' && (e.passo || 0) === i; };
export const TOPICOS_MISSAO = {
  brasa: [{ id: 'm_p1', req: naEtapa('p1', 1), rot: 'O que a senhora ouviu no porão?', npc: ['Ela demora para responder. Mexe nas brasas apagadas como quem procura um pulso.', 'Ouvi alguém contando. De trás para frente. Doze, onze, dez… Parou no um. E depois disse o seu nome, que eu ainda nem sabia.'], ef: { flag: 'p1_brasa' } }],
  lucia: [
    { id: 'm_p2', req: naEtapa('p2', 0), rot: 'Conte o que aconteceu com a patrulha.', npc: ['Lúcia fecha a porta da guarita antes de falar.', 'Seis saíram. Seis voltaram. Mas o Tomas me perguntou do pai. Eu enterrei o pai dele com estas mãos, e ele estava lá, chorando no caixão.', 'Ele não pisca. Não come. Dorme de olhos abertos virado para a parede. E ontem ele sorriu para a minha filha.'], ef: { flag: 'p2_lucia' } },
    { id: 'm_s4', req: naEtapa('s4', 1), rot: 'Por que ninguém reconstruiu a ponte?', npc: ['Ela demora. Quando fala, é baixo.', 'Ordem do prefeito de Marcha-Lenta. Quem não atravessa não foge. E quem não foge… trabalha, paga e para quando mandam.', 'Eu cumpri a ordem. Fui eu que mandei cortar as cordas. Ainda ouço elas estalando.'], ef: { flag: 's4_lucia', moral: 2 } }],
  ilara: [
    { id: 'm_p3', req: naEtapa('p3', 0), rot: 'De quem você foge?', npc: ['Ilara corre no lugar enquanto fala, sem parar nunca.', 'Dele. Do que fica parado no fim de todas as estradas. Eu era pequena quando ele me pegou no colo pela última vez. Ele chorava. E depois parou de chorar, de andar, de tudo.', 'Se eu parar, ele me alcança. Ele não corre. Ele espera. É pior.'], ef: { flag: 'p3_ilara' } },
    { id: 'm_s11', req: naEtapa('s11', 1), rot: 'Ilara… Aélis era sua mãe. Nhor é seu pai.', teste: { atr: 'CAR', dc: 13 }, ok: ['Ela tropeça. Pela primeira vez em três séculos, as pernas dela param.', 'Então era isso. Eu não fugia de um monstro. Fugia de um pai que desistiu e quis me levar junto.', 'Ela senta na beira da trilha e chora — e, quando levanta, anda. Só anda.'], falha: ['Ilara ri, nervosa, e acelera. "Não brinca com isso." Talvez seja preciso escolher melhor as palavras.'], ef: { flag: 's11_verdade' } }],
  eruvim: [
    { id: 'm_p4', req: naEtapa('p4', 1), rot: 'Preciso entrar na seção proibida.', teste: { atr: 'INT', dc: 12 }, ok: ['Você cita de memória uma passagem do Diário que ele mesmo não tinha lido. Eruvim empalidece.', 'Está bem. Mas há livros lá dentro que sabem ler. Se ouvir seu nome, não responda.'], falha: ['Eruvim balança a cabeça: "Você não está pronto. Leia mais. Volte quando o Diário falar com você."'], ef: { flag: 'p4_proibida' } },
    { id: 'm_s8', req: naEtapa('s8', 1), rot: 'Eu li o seu livro no Arquivo Âmbar.', teste: { atr: 'SAB', dc: 14 }, ok: ['Você conta com cuidado, sem acusar. Ele escuta até o fim, sem tirar os olhos da janela.', 'Eu poderia ter impedido. Eu era o bibliotecário de Nhor. Ele me pediu um livro sobre como fazer o tempo parar. Eu entreguei. E depois pedi para esquecer.'], falha: ['Eruvim levanta a voz, algo que nunca faz: "Saia." Talvez seja preciso outra abordagem.'], ef: { flag: 's8_eruvim', moral: 3 } }],
  padre: [
    { id: 'm_p6', req: naEtapa('p6', 0), rot: 'Para quem o senhor vendeu o símbolo?', teste: { atr: 'CAR', dc: 13 }, ok: ['O padre desaba no banco da igreja.', 'Para um homem sem sombra. Ele prometeu que meu rebanho dormiria sem sonhar. Eles sonhavam com Ele, filho. Toda noite. Com uma cadeira vazia.', 'Eu vendi Deus para que eles descansassem. E eles descansaram. Alguns para sempre.'], falha: ['"Não sei do que está falando." Ele treme. Está mentindo — e com medo.'], ef: { flag: 'p6_padre' } },
    { id: 'm_s3', req: naEtapa('s3', 1), rot: 'Quem foi o condenado das correntes do sino?', teste: { atr: 'SAB', dc: 12 }, ok: ['Ele olha para o teto como se o sino pudesse ouvir.', 'Um rapaz que só queria andar. Prenderam-no por vadiagem — porque se recusava a ficar quieto. Pediu para sair da cela uma hora por dia. Negaram por vinte anos.', 'Quando morreu, fundiram as correntes no sino. Ele ainda anda. Dentro.'], falha: ['"Isso foi antes de mim." Ele desconversa. Talvez outro dia.'], ef: { flag: 's3_condenado' } }],
  vovo: [{ id: 'm_s1', req: naEtapa('s1', 0), rot: 'Do que é feito o seu pão, Vovó?', teste: { atr: 'SAB', dc: 12 }, ok: ['Você percebe o tremor nas mãos dela, o olhar para a porta do porão.', 'Farinha, mel e um pouquinho de quem já não precisa acordar, meu bem. Eles não sentem nada. Eu juro que não sentem nada.', 'Ele me prometeu que meus netos voltariam se eu alimentasse o Vale. Já faz trinta anos.'], falha: ['"Amor, meu bem. Só amor." Ela sorri demais.'], ef: { flag: 's1_vovo' } }],
  hornfel: [{ id: 'm_s2', req: naEtapa('s2', 0), rot: 'Que juramento os prende aqui?', npc: ['O general ergue a viseira. Não há rosto atrás, só uma luz fria.', 'Prometemos não ceder enquanto houvesse alguém para proteger. Morremos cumprindo. E, como ainda há alguém, não podemos descansar.', 'Se um vivo jurar em nosso lugar, eles partem. Eu fico. Alguém precisa lembrar como era.'], ef: { flag: 's2_juramento' } }],
  brindival: [
    { id: 'm_s5', req: naEtapa('s5', 0), rot: 'Não vou beber. Quanto tempo eles estão aqui?', teste: { atr: 'CON', dc: 13 }, ok: ['O cheiro do vinho quase dobra seus joelhos. Você resiste.', 'Brindival ri até tossir: "Tempo? O vinho é feito das horas deles. Quanto mais ficam, mais doce fica a safra. Um brinde a quem recusa! São tão raros que eu guardo os ossos."'], falha: ['Você aceita um gole sem perceber. Perde a tarde inteira sorrindo. Melhor voltar amanhã.'], ef: { flag: 's5_brindival' } },
    { id: 'm_s15', req: naEtapa('s15', 0), rot: 'Quem manda os convites dourados do baile?', npc: ['Brindival larga a taça. Fica sério pela primeira vez.', 'O anfitrião é o Rei. Todo ano ele escolhe um convidado para a cadeira vazia ao lado do trono. O baile é a entrevista.', 'Se for, não tire a máscara. E, se alguém tirar a sua, não olhe.'], ef: { flag: 's15_convite' } }],
  barqueiro: [
    { id: 'm_s6', req: naEtapa('s6', 0), rot: 'O que você trocou com as comadres?', npc: ['Ele rema sem sair do lugar.', 'O meu nome. Pedi que minha filha voltasse do rio. Ela voltou. Andava, comia, me chamava de pai. Não era ela.', 'Eu deixei ela entrar no rio de novo. Com as minhas mãos. Não me pergunte mais nada.'], ef: { flag: 's6_barqueiro' } },
    { id: 'm_s18', req: naEtapa('s18', 0), rot: 'Quem vive embaixo da ponte?', teste: { atr: 'CAR', dc: 13 }, ok: ['Você paga a passagem duas vezes. Ele entende o recado.', 'Uma família inteira. De dia, gente — vendem peixe, sorriem. De noite, pele e dente. Cobram pedágio em gente para um tal de Rei.'], falha: ['Ele cospe na água e não responde. Talvez mais moedas, ou mais jeito.'], ef: { flag: 's18_ponte' } }],
  tavi: [{ id: 'm_s7', req: naEtapa('s7', 0), rot: 'O que o seu reflexo disse?', npc: ['Tavi esfrega as mãos no avental até a pele ficar vermelha.', 'Disse que podia ficar no meu lugar. Servir as mesas, varrer, sorrir. Que eu podia descansar no espelho, onde nada dói.', 'E eu… eu quase disse sim.'], ef: { flag: 's7_tavi' } }],
  estalajadeira: [{ id: 'm_s9', req: naEtapa('s9', 0), rot: 'Posso ler o seu livro?', npc: ['Ela hesita e então entrega, como quem entrega um filho.', 'Nas páginas, a mesma lista todas as manhãs: meu nome, o nome da cidade, os nomes dos meus filhos. Toda noite eu esqueço. Toda manhã eu leio e choro.', 'Na última página, com a minha letra, mas que eu não lembro de ter escrito: "Não confie no homem de cinza que anota por nós."'], ef: { flag: 's9_livro' } }],
  druida: [{ id: 'm_s10', req: naEtapa('s10', 0), rot: 'Por que o Círculo quer que tudo pare?', npc: ['O druida acaricia uma árvore morta como se fosse um cão.', 'Tudo o que cresce sofre. Tudo o que envelhece apodrece. O Rei nos mostrou: a semente que não brota nunca morre.', 'Por que você insiste em sofrer? Fique. Descanse. A terra é macia.'], ef: { flag: 's10_druida' } }],
  aurora: [
    { id: 'm_s12', req: naEtapa('s12', 0), rot: 'O que a senhora viu no quarto do menino?', npc: ['Aurora segura o símbolo sagrado com força.', 'Uma sombra sentada no peito dele, com os joelhos dobrados como um sapo. Contando. Ela olhou para mim e pôs o dedo nos lábios.', 'Eu rezei a noite inteira. Ela não saiu. Só parou de contar enquanto eu rezava — e recomeçou quando eu dormi.'], ef: { flag: 's12_aurora' } },
    { id: 'm_s20', req: naEtapa('s20', 0), rot: 'Pode identificar o veneno das minas?', teste: { atr: 'SAB', dc: 13 }, ok: ['Ela cheira o frasco, prova uma gota na ponta da língua e cospe.', 'Dois venenos. Um faz o corpo esquecer o cansaço até o coração estourar. O outro faz esquecer de acordar. Os dois matam. Só muda a velocidade.'], falha: ['"Não reconheço." Talvez seja preciso trazer uma amostra mais fresca.'], ef: { flag: 's20_veneno' } }],
  alquimista: [{ id: 'm_s14', req: naEtapa('s14', 0), rot: 'Quem faz essas incisões nos corpos?', npc: ['O alquimista fecha a loja antes de responder.', 'Doutor Veisz. Estudamos juntos. Ele dizia que o cansaço é um defeito de fábrica, e que podia consertar Deus com linha e agulha.', 'Se ele está costurando um homem que nunca se cansa, é porque o Rei encomendou. Um servo perfeito para um mundo parado.'], ef: { flag: 's14_colega' } }],
  ordalia: [
    { id: 'm_s13', req: naEtapa('s13', 0), rot: 'Vamos falar com quem mora na Casa Vesperina.', teste: { atr: 'SAB', dc: 13 }, ok: ['As velas se apagam de uma vez. A prancha se move sob os seus dedos.', 'M-E-S-A. E depois, cada vez mais rápido: E-L-E N-Ã-O D-E-I-X-A L-E-V-A-N-T-A-R.', 'Dona Ordália está pálida: "São as crianças da primeira família. Elas ainda estão sentadas."'], falha: ['A prancha soletra só o seu nome, de novo e de novo. Ordália encerra a sessão: "Hoje não. Algo está prestando atenção em você."'], ef: { flag: 's13_sessao' } },
    { id: 'm_s16', req: naEtapa('s16', 1), rot: 'A senhora comprou um vaso antigo de sal?', teste: { atr: 'INT', dc: 12 }, ok: ['Você descreve as inscrições. Ordália empalidece e vai até os fundos da tenda.', 'Eu usei como floreira. As flores nunca murcharam. Nunca. Eu achei que era sorte.'], falha: ['"Vendo e compro tanta coisa, querido." Talvez uma descrição melhor ajude.'], ef: { flag: 's16_vaso' } }],
  ferrao: [{ id: 'm_s17', req: naEtapa('s17', 0), rot: 'Como vamos tirar seu sobrinho da caçada?', npc: ['Ferrão aperta a grade da arena até o ferro gemer.', 'Eu não sei correr. Nunca soube. Sei ficar e apanhar. Você sabe correr.', 'Corra na frente, puxe os cães. Eu fico no caminho de quem vier atrás. É o que eu sei fazer.'], ef: { flag: 's17_ferrao' } }],
  gaudencio: [{ id: 'm_s19', req: naEtapa('s19', 1), rot: 'Por que o senhor nunca vai embora da estalagem?', npc: ['Gaudêncio serve duas xícaras de chá. Uma fica intocada, do outro lado da mesa.', 'No meu pior dia, minha filha ainda estava viva. Doente, com febre, mas viva. Treze badaladas por noite, e eu seguro a mão dela de novo.', 'Você me julga? Você também voltaria, se pudesse.'], ef: { flag: 's19_gaudencio' } }],
};

// Falas dos NPCs sobre cada missão (substituem as antigas)
export const QFALAS_21 = {
  p1: ['Ninguém mais acende a forja. Dizem que é falta de carvão. É falta de gente que acredite que amanhã vale o esforço.', 'Doze não acordaram. Eu conhecia todos. Um deles era meu irmão.'],
  p2: ['Eu já enterrei muita gente. Nunca precisei enterrar alguém que ainda estava andando pela cidade.'],
  p3: ['Ilara é bonita, rápida e triste. Quem corre tanto assim está fugindo de alguma coisa — ou de alguém.'],
  p4: ['O Diário é velho, mas a tinta de algumas páginas ainda está molhada.'],
  p5: ['A luz não é santa por si só. Santa é a mão que a carrega sem soltar.'],
  p6: ['Alvorada parou de sonhar. Parece descanso. É anestesia.'],
  p7: ['Um rei que arranca páginas do próprio diário tem medo de ser lido. E quem tem medo ainda pode ser vencido.'],
  p8: ['Toda grande queda tem uma testemunha que ninguém quis ouvir.'],
  p9: ['Ela está cansada. Trezentos anos cansada. Não a culpe se ela quiser parar.'],
  p10: ['A cadeira ao lado dele tem o seu tamanho. Eu vi. Ele mandou fazer.'],
};

// ===================== O REI DA INÉRCIA — visitas (manipulação crescente) =====================
// Cada visita é uma conversa em rodadas. As falas usam dados reais do jogador (nome, dias parados, companheiros, nível).
// tom: 'ceder' (ele ganha terreno: +inércia, às vezes um "presente"), 'firme' (moral), 'duvida' (nada muda, ele insiste)
export const VISITAS_21 = [
  { quando: (c) => c.inercia >= 7, rodadas: [
    { txt: (c) => [`Ele não está ali, e então está — sentado na beira da sua cama, como um pai que veio ver se você dormiu.`, `"${c.nome}. Que nome bonito. Sua mãe escolheu com cuidado, não foi? Ela queria que você descansasse um pouco mais do que ela pôde."`, '"Eu não vim brigar. Vim só ver se você está bem. Você parece tão cansado."'],
      op: [{ id: 'a', rot: 'Estou cansado mesmo.', tom: 'ceder', resp: ['"Eu sei. Eu sei." Ele ajeita o seu cobertor. "Ninguém nunca disse a você que tudo bem parar, não é? Eu digo. Tudo bem."'] },
        { id: 'b', rot: 'Saia da minha casa.', tom: 'firme', resp: ['Ele levanta as mãos, ofendido como quem é mal interpretado. "Casa? Tudo isto é meu, criança. Eu só vim de visita porque você parecia sozinho."'] },
        { id: 'c', rot: 'Quem é você?', tom: 'duvida', resp: ['"Alguém que já foi como você. Que acordava cedo, treinava, prometia. Olhe onde isso me trouxe: a um trono. Você não quer um trono?"'] }] },
    { txt: () => ['"Me diga uma coisa, com sinceridade. Para quem você está fazendo tudo isso? Eles nem percebem. Ninguém aplaude quem acorda cedo."'],
      op: [{ id: 'a', rot: 'Para mim.', tom: 'firme', resp: ['Um silêncio longo. Pela primeira vez, ele parece não ter resposta pronta. "Para você." Ele repete, provando a palavra. "Que solitário."'] },
        { id: 'b', rot: 'Talvez para ninguém.', tom: 'ceder', resp: ['"Então pode parar. Ninguém vai sentir falta." Ele sorri, gentil como uma lâmina.'] }] }] },
  { quando: (c) => c.diasParado >= 2, rodadas: [
    { txt: (c) => [`"${c.diasParado} dias." Ele diz como quem lê uma conta. "Foi tão fácil, não foi? Ninguém morreu. O mundo não acabou."`, '"Você descobriu o segredo que eu levei trezentos anos para aceitar: parar não dói. O que dói é recomeçar."'],
      op: [{ id: 'a', rot: 'Amanhã eu volto.', tom: 'duvida', resp: ['"Amanhã." Ele ri baixo. "Eu disse amanhã por três séculos. Que palavra acolhedora. Fique com ela."'] },
        { id: 'b', rot: 'Hoje. Eu volto hoje.', tom: 'firme', resp: ['O sorriso dele não se mexe, mas a vela ao lado apaga sozinha.'] },
        { id: 'c', rot: 'Não faz diferença.', tom: 'ceder', resp: ['"Não faz. Nunca fez." Ele toca a sua testa, e você sente um sono doce e pesado. "Viu? Assim é melhor."'] }] }] },
  { quando: (c) => c.companheiro, rodadas: [
    { txt: (c) => [`"${c.companheiro} confia em você. Que tocante." Ele aparece encostado na parede, de braços cruzados.`, `"Você sabe o que acontece com quem segue alguém que vai cair? Cai junto. Você vai cansar, ${c.nome}. Todos cansam. E ${c.companheiro} vai estar no seu caminho quando você cair."`, '"Seria mais gentil mandá-lo para casa agora. Antes que ele aprenda a depender de você."'],
      op: [{ id: 'a', rot: 'Ele escolheu vir.', tom: 'firme', resp: ['"Escolheu. Como minha esposa escolheu ficar ao meu lado." A voz dele quebra, só por um instante. "Ela também escolheu."'] },
        { id: 'b', rot: 'Talvez você tenha razão.', tom: 'ceder', resp: ['"Eu sempre tenho. É o meu fardo." Ele se inclina: "Comece devagar. Falte a um treino. Veja se ele ainda olha para você do mesmo jeito."'] }] }] },
  { quando: (c) => c.nivel >= 5, rodadas: [
    { txt: (c) => ['Ele está sentado na sua cadeira favorita, com um prato de comida quente que você não preparou.', `"Nível ${c.nivel}. Eu acompanhei cada passo. Tenho orgulho de você, sabia? Ninguém mais tem."`, '"Por isso vou te fazer uma proposta, de igual para igual. Uma semana. Só uma. Descanse uma semana e eu tiro a Névoa de Forjaluz. Inteira. As crianças vão ver o sol. Você pode ser o herói que salvou a cidade… dormindo."'],
      op: [{ id: 'a', rot: 'Você está mentindo.', tom: 'firme', resp: ['"Estou?" Ele estala os dedos. Pela janela, por um instante, você vê sol em Forjaluz. E então a Névoa volta, mais espessa. "Ofertas expiram, querido."'] },
        { id: 'b', rot: 'Só uma semana…', tom: 'ceder', resp: ['"Só uma." Ele estende a mão fria. "Viu como é fácil fazer o bem?"'] },
        { id: 'c', rot: 'Por que você precisa que eu pare?', tom: 'duvida', resp: ['Ele sorri, mas os olhos não. "Eu não preciso de nada. Eu tenho tudo. Eu só… não gosto de ver gente sofrendo à toa."'] }] },
    { txt: () => ['"Pense em quantos dormem por sua causa. Cada dia que você treina, um deles acorda — e sente frio, fome, medo. Você está tirando o descanso deles. Você é o vilão desta história, e nem percebeu."'],
      op: [{ id: 'a', rot: 'Acordar dói. Mas é viver.', tom: 'firme', resp: ['Ele fica em silêncio. Depois, quase num sussurro: "Foi exatamente o que ela disse." E some.'] },
        { id: 'b', rot: 'Eu… não tinha pensado nisso.', tom: 'ceder', resp: ['"Ninguém pensa. É por isso que existo." Ele beija a sua testa como um pai, e vai embora satisfeito.'] }] }] },
  { quando: (c) => c.nivel >= 9, rodadas: [
    { txt: (c) => ['A sala está escura. Ele está chorando — ou fingindo, você não sabe dizer.', '"Eu fui como você. Acordava antes do sol. Corria até o fim do Vale. Ela me esperava na porta com pão quente."', '"Um dia, ela me pediu: fique. Só hoje. E eu não fiquei. Eu sempre tinha mais um treino, mais uma estrada, mais uma promessa. Quando voltei, ela tinha deitado para descansar e não acordou mais."', `"Entende agora, ${c.nome}? Eu parei o mundo para que ninguém mais perdesse quem ama por estar ocupado demais. Você me chama de vilão. Eu sou o único que aprendeu."`],
      op: [{ id: 'a', rot: 'Eu sinto muito por ela.', tom: 'duvida', resp: ['Ele levanta os olhos, surpreso. Por um segundo, é só um homem velho. Depois a máscara volta: "Não sinta. Fique. É a mesma coisa."'] },
        { id: 'b', rot: 'Você não salvou ninguém. Fez todos perderem tudo.', tom: 'firme', resp: ['Os móveis rangem como se o quarto respirasse. "Cuidado, criança." A voz dele não é mais gentil. "Até a minha paciência tem fim."'] },
        { id: 'c', rot: 'Talvez você esteja certo.', tom: 'ceder', resp: ['"Eu sei que estou." Ele enxuga o rosto com calma demais. "Sempre estive."'] }] }] },
  { quando: (c) => c.nivel >= 13 && c.inercia >= 4, rodadas: [
    { txt: (c) => ['Você acorda e ele está ali — mas não como Rei. Tem o rosto de alguém que você amou e perdeu.', '"Oi. Senti tanta saudade." A voz é perfeita. O jeito de rir também.', `"Ele me deixou voltar, ${c.nome}. Só preciso que você fique comigo. Aqui, quieto, sem estrada, sem sangue. Não é isso que você sempre quis?"`],
      op: [{ id: 'a', rot: 'Você não é real.', tom: 'firme', resp: ['O rosto se desfaz devagar, como cera, e por baixo dele o Rei sorri: "Não. Mas era quase. E você hesitou." Ele anota algo num caderno. "Bom saber."'] },
        { id: 'b', rot: 'Fique. Só um pouco.', tom: 'ceder', resp: ['Você dorme abraçado a uma lembrança. Ao acordar, o lado da cama está frio — e você perdeu um dia inteiro.'] }] }] },
  { quando: (c) => c.nivel >= 16, rodadas: [
    { txt: (c) => ['Ele não sorri mais. Está de pé, enorme, a coroa enferrujada colada à testa.', `"Chega de jogos. Eu ofereci conforto, ofereci a cidade, ofereci quem você amava. Você recusou tudo."`, `"Então vou dizer a verdade. Você não vai vencer. Daqui a um ano, ou dez, você vai estar cansado, doente, velho. E vai parar. Todos param. Eu só estou pedindo que você pare agora, com dignidade, antes que o corpo decida por você."`],
      op: [{ id: 'a', rot: 'Então vou parar andando.', tom: 'firme', resp: ['Pela primeira vez, ele recua um passo. "Ela disse isso também." A coroa range. "Eu te espero no trono."'] },
        { id: 'b', rot: 'Talvez seja melhor agora.', tom: 'ceder', resp: ['"Bom." Ele não comemora. Parece só cansado. "Durma. Eu cuido do resto."'] }] }] },
];
