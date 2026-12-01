# 🔥 Forja da Brasa

Aventura 2D em **32 bits** de D&D (SRD 5.1) em que **o que você faz na vida real é o que fortalece o personagem**:
treino de força, aeróbico, estudo e alimentação viram XP, ouro, tochas, espaços de magia e recursos de classe.
Vila fixa com lojas, mapa-múndi, **masmorras procedurais** e uma campanha do **nível 1 ao 20** com decisões e consequências.
Combate **tático por turnos no próprio mapa**, herói **totalmente personalizável** e NPCs e inimigos com personalidade.

Funciona 100% offline, sem conta, sem servidor. O progresso fica no seu aparelho (com exportar/importar).

## Como publicar no GitHub Pages (2 minutos)

1. Crie um repositório (ex.: `forja-da-brasa`) e envie **todos** estes arquivos para a branch `main`.
2. No GitHub: **Settings → Pages → Build and deployment → Source: _GitHub Actions_**.
3. Aguarde o workflow **"Publicar no GitHub Pages"** (aba *Actions*). O endereço será
   `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

Alternativa sem Actions: Source = *Deploy from a branch* → `main` / `(root)`; antes, rode `node tools/build.mjs`
para gerar o `sw.js` (o repositório já vem com um `sw.js` gerado).

## Como instalar no celular / PC

- **Android (Chrome):** abra o endereço → menu ⋮ → *Instalar app* / *Adicionar à tela inicial*.
- **iPhone (Safari):** abra o endereço → Compartilhar → *Adicionar à Tela de Início*.
- **PC (Chrome/Edge):** ícone de instalar na barra de endereço.

Depois da primeira abertura o jogo roda sem internet.

## Como se joga

- **Mover:** setas/WASD ou direcional na tela · **A/Enter/Z:** interagir · **B/Esc/X:** voltar · **M/Tab:** menu.
- Na **vila** ficam os prédios: Arena (treino), Trilha (aeróbico), Biblioteca (estudo), Taverna (comida),
  Forja/Alquimista/Mercador (lojas), Templo, Casa (ficha, equipamentos, configurações) e o **Portal** (campanha e Catacumbas Sem Fim).
- **Placas** na praça: missões do dia e Livro da Aventura.
- Cada **andar de masmorra custa 1 Tocha**. Tochas vêm do que você faz na vida real. Sem tocha, sem aventura.

### Personalização do herói

- Na criação (e depois em **Casa → Aparência**): **9 raças do SRD** (humano, elfo, meio-elfo, anão, halfling, gnomo, meio-orc, draconato, tiefling), cada uma com bônus de atributo e traços que valem no jogo
  (visão no escuro nas masmorras, resistências, Sopro do Draconato com a cor da linhagem, Resistência Implacável etc.).
- Corpo, altura (7 níveis), formato do rosto, olhos, sobrancelhas, nariz, boca, marcas, **24 cabelos, 12 barbas, 8 roupas, 10 acessórios, capas**, chifres do tiefling.
- **Armaduras próprias por classe** (leve/média/pesada/vestes, 3 estilos, ornamento que cresce com nível e armadura equipada) e cores livres (paleta + seletor de cor).
- Mais de 10^18 combinações de estilo × cores livres. Botões **Sortear** e **Padrão**.

### Combate tático (estilo D&D)

- Iniciativa, **movimento por casas** (8 direções), ataques de oportunidade, flanco, linha de visão, alcance de armas e magias.
- **Dano em área** com pré-visualização: bola de fogo, cones, linhas, correntes e fogo amigo. Toque no inimigo (ou no **centro da área**) para mirar; o painel mostra quem será atingido e o botão **✦ Lançar** confirma. Tocar fora do alcance não cancela a magia.
- Companheiros convertidos lutam ao seu lado. Arraste o mapa para olhar ao redor; ⌖ recentraliza.
- **Magias do SRD 5.1 — todas as 283 das listas de classe** (20 truques + círculos 1–9), com efeito mecânico no combate:
  dano e salvaguarda, **controle** (Imobilizar, Teia, Lentidão, Sono, Palavra de Poder, Aprisionamento…), **buffs** de verdade (CA, vantagem, resistências, PV temporários, Imagem Espelhada, Escudo de Fogo, Proteção contra a Morte, Aceleração, Voo…), **invocações** (Conjurar Animais/Elementais/Celestiais, Espírito Guardião, Arma Espiritual — entram na iniciativa e lutam por você), **muros** (Fogo, Gelo, Espinhos), **teletransporte** (Passo Nebuloso, Porta Dimensional), **dissipar/banir**, **ressurreição** de aliados caídos na mesma batalha, **Desejo** e a rede de magias sociais.
- **Concentração** como no SRD: uma por vez; ao tomar dano há teste de CON (CD 10 ou metade do dano). Condições novas: maldito, enfraquecido, confuso, silenciado, banido.
- **Grimório** (menu da vila): lista todas as magias da sua classe por círculo, mostra os espaços do dia e deixa conjurar fora de combate — **Alarme, Detectar Magia, Luz, Augúrio, Banquete de Heróis…** dão efeito de exploração ou ficam **prontas** (Armadura Arcana, Turvar, Proteção…) e entram em ação no começo da próxima batalha. No combate, o menu de magias tem filtro por círculo.
- **Magias não dão XP**: o XP vem só de treino, estudo, aeróbico e alimentação. O custo é um espaço de magia, que volta conforme a alimentação do dia.
- **Maestrias de arma (SRD 5.2.1):** Guerreiro, Bárbaro, Ladino e Paladino usam a maestria da arma equipada — **Fender, Esfolar, Entalhar, Empurrar, Minar, Desacelerar, Derrubar e Afligir**. A maestria aparece na descrição de cada arma.

### Inimigos e NPCs com personalidade

- Cada inimigo tem temperamento e uma **frase de abertura**. Os **racionais** abrem diálogo: **Persuadir, Intimidar, Subornar** ou magias (**Enfeitiçar Pessoa, Acalmar Emoções, Medo, Dominar**).
  Feras podem ser **domadas**. Quem é convencido se rende, foge ou passa a lutar com você (e pode virar companheiro).
- Os NPCs da vila têm raça, aparência e voz próprias, falam do seu dia na vida real e criam **afinidade** (+1 por dia de conversa) com recompensas.

### Vida real → jogo

| Na vida real | No jogo |
|---|---|
| Supino, terra, agachamento, barra/puxada, remada, desenvolvimento lateral | Únicos que pontuam de verdade. XP por **PR (1RM estimado)**, patentes por carga ÷ peso corporal, atributos de FOR/CON/DES |
| Outros exercícios | Podem ser registrados, mas não pontuam |
| Aeróbico (14 atividades) | XP **por minuto × multiplicador da atividade e intensidade**, com retorno decrescente após 60/120 min |
| Estudo (faculdade, residência, concurso) | XP por minuto/questões, Pomodoro; alimenta INT/SAB e desbloqueia magia e capítulos |
| Alimentação (kcal) | Faixa de ±10% da meta = **banquete**. Comer de menos ou demais gera **exaustão** (SRD) ou perde espaços de magia / recursos de classe no dia seguinte |
| Constância | Sequência (streak) multiplica XP; faltar cria a **Maré da Inércia**; cumprir missões sobe a **Moral** |
| Missões e eventos do dia | Evento aleatório (bênção ou desafio), missões obrigatórias, escolhas com consequências |

> Os dados de treino e alimentação são sugestões de jogo, **não** orientação médica ou nutricional. Respeite seus limites e dias de descanso.

## v22 — Trilha de metal, HUD embaixo, seta-guia e clima realista

**Trilha sonora em três fases** (`js/musica.js`) — banda de metal e orquestra sintetizadas em tempo real (guitarra distorcida com gabinete simulado, baixo, bateria, cravo, órgão, cordas, coro, violino, sinos, harpa, glockenspiel e reverberação). A fase muda no início de cada compasso, conforme a Inércia:
- **Sombria (Inércia 7+)**: mi frígio. Na exploração, arpejos limpos e sinos de luto; no combate, galope abafado, power chords cromáticos e marcha pesada em meio-tempo.
- **Gótica (5–7)**: ré menor harmônico barroco. Cravo em semicolcheias, órgão, coro e violino; no combate, metal neoclássico com bumbo duplo e solos que descem pela escala.
- **Heroica (abaixo de 5)**: ré maior. Cordas, harpa e glockenspiel na exploração; no combate, power metal vitorioso desde o primeiro compasso (galope, I–♭VI–♭VII–I, solo em terças, coro).
- As referências pedidas (heavy/thrash, metal sinfônico gótico e trilha gótica de Castlevania, metal neoclássico) guiaram escalas, andamentos, timbres e tipos de progressão. Melodias e riffs são originais, gerados por motivos e contornos próprios.

**HUD e menus**
- Status no canto inferior esquerdo, como em BG3: retrato em medalhão com o nível, PV, XP, ouro, tochas, sequência, Maré e Moral. A câmera passa a considerar o HUD, e o herói nunca fica escondido atrás dele. O minimapa e os avisos ficam no alto.
- Ícones gravados em metal (SVG) no lugar dos emojis no HUD e nas abas do menu. Os demais emojis da interface ganham cor contida de metal e pergaminho.
- Cores roxas genéricas trocadas por ferro neutro em todo o CSS e nas telas de UI. Fontes serifadas em toda a interface; números tabulares e textos que quebram em vez de estourar.

**Seta-guia da missão rastreada** (`js/seta.js`): seta discreta e translúcida em volta do herói, com a distância em passos. Aponta para o lugar da etapa no Vale. Na vila, aponta para quem deu a missão ou para a porta da casa dele; dentro de casas, para a saída. Some quando você chega.

**Clima mais realista** (`js/clima.js`)
- Chuva em três camadas de profundidade, inclinada por rajadas de vento variáveis. Cortinas de chuva passam com o vento, e ondas se abrem nas poças (presas ao chão, não à tela). A chuva também molha e esfria a cena.
- Neblina em três camadas de ruído com paralaxe e ondulação lenta, cinza frio (dourada ao amanhecer), com clareira em volta do herói.
- Relâmpago fractal por deslocamento do ponto médio, com galhos e brilho, e clarão em pulsos somado à luz da cena.

**Nada escuro ou saturado demais**: a luz da Inércia alta deixou de ser roxa e virou cinzenta e sem cor. Escuridão máxima, vinheta, véu da neblina e tom da noite ficaram mais suaves e menos saturados.

## v21 — Interface de metal, campanha sombria, progressão SRD e companheiros

**Interface em metal que muda com a Inércia** (`js/hudmetal.js`, `css/v21.css`)
- HUD, menu de pausa (antes papiro), diário de missões, painéis, diálogos, escolhas, popups, avisos e barra de combate agora são placas escuras com molduras de metal, serifa e cores contidas, no espírito de Baldur's Gate 3, em escala menor no celular.
- Cinco estágios: ruína enferrujada e rachada (lascas nas bordas, rebites corroídos) → ferro corroído → aço escuro → aço polido → prata gravada. As texturas são geradas em canvas (ruído escovado, manchas de ferrugem, picadas, riscos, chanfro, gravação, rebites, rachaduras) e trocam sozinhas quando a Maré da Inércia muda. O texto continua claro sobre fundo escuro em todos os estágios.
- Retratos nos diálogos sem fundo. Nhor-Kaal ganhou um retrato pálido, frio e dessaturado.

**Música que acompanha a Inércia** (`js/audio.js`)
- Inércia alta: andamento mais lento, escala escurecida (menor/frígio), notas que somem, melodia uma oitava abaixo, drone grave com segunda menor ou trítono e filtro abafado. Inércia baixa: andamento pleno, terça acima da melodia, quinta no baixo, sino claro e filtro aberto.

**Progressão como no SRD**
- Tabela de XP do SRD (300, 900, 2.700…). O XP de cada atividade é escalado pelo encontro médio do seu nível; teto diário (depois de 2× só 25% conta).
- Ouro escasso: a riqueza esperada por nível, que guia as recompensas, ficou bem menor e cresce devagar.
- Treino: ao digitar carga e repetições aparecem a **classe de dificuldade** (Aquecimento, CD 10 Fácil, CD 13 Médio, CD 16 Difícil, CD 19 Mortal, pela fração do seu melhor e1RM), a carga de referência de cada CD para aquelas repetições e o **XP antes de salvar**. Saves antigos são convertidos sem perder nível.

**Campanha reescrita** (`js/missoes21.js`)
- 10 missões principais e 20 secundárias, mais adultas e menos presas ao treino, inspiradas em Curse of Strahd e nos contos de horror ao estilo do Guia de Van Richten para Ravenloft (Casa das Lamentações, Anatomista do Gelo, Baile das Máscaras Paradas, Rainha de Sal, A Caçada, Ratos de Debaixo da Ponte, Relógio Que Bate Treze, Carne da Minha Carne…). Etapas de investigação por conversa, algumas com teste de perícia.
- Missões não exigem um nível por missão: cada uma mostra o nível recomendado e a dificuldade para você (Trivial, Adequada, Perigosa, Mortal).
- Visitas do Rei da Inércia em várias rodadas, com manipulação pesada (ele usa seus dias parados, seu companheiro e sua última resposta). Ceder aumenta a Maré; resistir sobe a Moral.

**Companheiros** (`js/recrutas.js`, aba **Grupo** do menu)
- Mercenários por contrato semanal na Taverna da Tavi (Bento, Mira, Irmão Oswin, Grael). Os mais fortes só vêm por afinidade e, alguns, depois das missões deles (Capitã Lúcia, Mestre Ferrão, Irmã Aurora, Eruvim, Ilara, General Hornfel).
- Até 3 no grupo. Sobem de nível com você usando a ficha da classe e da subclasse (ataques extras, magia em área por combate), lutam ao seu lado e **seguem você pelo mapa**.

## v20 — Caminhada e props pintados

**Caminhada "fingida"** (tokens vistos de cima não têm animação de andar)
- Ao andar, o token ginga os ombros (gira ±5°), sobe e desce a cada passo e estica de leve; herói e moradores mostram as pontas das botas alternando à frente e atrás do corpo e soltam um pouco de poeira a cada passo. Entra e sai suavemente quando começa e para. Respeita "reduzir movimento" do sistema.

**Props no estilo dos tokens** (`js/props.js`)
- Baú (fechado/aberto com moedas), placa, barril, tonéis, bigorna no toco, braseiro com brasas e fogo, poço, tenda, caixa de tochas, santuário, armadilha, rocha, cerca, árvore (viva, outono, morta) e pinheiro, além de toda a mobília dos interiores (cama, mesa, cadeira, banco, estante, altar, lareira, fogão, balcão, espelho, planta, vaso, caldeirão, bancada, mapa, púlpito com livro, estátua, pilar, armeiro, fornalha, saco, fonte, trono, cripta, alçapão, colchão, quadro, luz).
- Cada peça é montada por partes com material (tábuas, madeira com veio, metal com ferrugem, pedra, tecido, folhas), chanfro iluminado de cima-esquerda, oclusão nas bordas, linha interna escura entre as partes, contorno único no grupo e sombra de contato — o mesmo fluxo da Forgotten Adventures. Desenhadas em 3× a resolução e reduzidas na tela.

## v19 — Tokens em vista de cima de verdade

**O que a pesquisa mostrou** (Forgotten Adventures, tokens do sistema dnd5e/Foundry, 2-Minute Tabletop, tutoriais de sprite top-down)
- Tokens "top-down" bons são **ortográficos de verdade**: câmera em cima, cabeça e ombros cobrindo o resto, sem pose de "pescoço quebrado"; por isso podem **girar** para mostrar para onde a criatura olha.
- Contorno escuro único no grupo (não em cada peça), da mesma espessura em toda a biblioteca; sombreamento em 2–3 passadas e **luz tão importante quanto a sombra** (topo da cabeça, ombros, antebraços).
- Leve exagero de tamanho para ler bem com zoom baixo; partes recoloríveis separadas (roupa, pele, detalhes) para gerar variantes.
- Os tokens do pacote dnd5e do Foundry são arte de retrato para os "anéis dinâmicos" (sujeito + anel + fundo), não vista de cima, e a licença deles prende o uso ao Foundry: não entram aqui.

**O que mudou**
- O herói e os moradores deixaram de ser bonecos em vista frontal e passaram a usar a mesma família de arte pintada dos monstros (Caeora): cavaleiro, veterano, guarda, berserker, espião, assassino, nobre, mago, arquimago, fanático, sacerdote, acólito, druida, batedor, plebeu e outros. A base sai da classe e da armadura (pode ser trocada na aba Token do criador).
- Recoloração por máscara de matiz: a pele pintada vira o tom escolhido (mantendo luz e sombra de cada pixel) e a cor principal da roupa vira a cor da aba Roupa, um pouco mais sóbria. Moradores têm base própria (Lúcia cavaleira, Aurora acólita, Eruvim arquimago, Tavi e aldeões plebeus…).
- O token do herói **gira** para onde anda, como os monstros, e recebe a mesma luz de recorte e sombra projetada.
- Tamanho normalizado: o quanto o desenho ocupa o quadro é medido e tokens "magros" (goblin, plebeu) crescem até 35% para ficarem legíveis; criaturas Miúdas e Pequenas ficaram um pouco maiores.
- O boneco montável continua disponível: Config → Tokens → Boneco montável (ou no criador).

## v18 — Cenário pintado sem grade, construções novas e dados legíveis

**Chão sem quadriculado** (`js/texturas.js`)
- Cada terreno virou um material de 256×256 pixels pintado em espaço de mundo, sem emenda: ruído fractal para manchas de tom, Voronoi para pedras, seixos e lajes (cada pedra com cor própria, chanfro iluminado de cima-esquerda, juntas escuras com sujeira e musgo) e folhas de grama em riscos curtos.
- A fronteira entre terrenos é decidida por *domain warp*: cada pixel consulta o tile numa posição deslocada por ruído, então margens de lago, trilhas e campos ficam orgânicas em vez de seguir a grade. Na faixa de transição o chão escurece (margem úmida na água).
- Manchas de grande escala (multiplicadas, suaves) quebram a repetição do material. Praça, ponte e pisos continuam com borda reta (são construídos).
- Masmorras: lajes irregulares por tema e topo de parede de cascalho; as linhas claras das bordas das paredes ficaram discretas.
- Combate: as áreas de movimento, alcance e perigo são preenchidas num só caminho, sem a fresta de 1 px entre tiles que desenhava uma grade.

**Construções**
- Telhados com fiadas de telha ou ardósia desencontradas, cada telha com tom próprio, borda de baixo pegando luz e de cima na sombra, cumeeira, água de trás mais clara (vista 3/4), beirais escuros, musgo, escorrimentos e telhas faltando (muitas mais nas ruínas). Cores dessaturadas e sombrias.
- Fachada visível na última linha do prédio: pedra irregular (templo, quartel, igreja, cidadela) ou enxaimel com reboco sujo e vigas escuras; janelas com luz fraca, peitoril, base de pedra. Porta em arco de pedra, de tábuas com ferragens e degrau.
- Chaminé de pedra com boca de fuligem e sombra; oclusão no chão em volta do prédio. Muros de pedra com topo de cascalho e face frontal.

**Sombras**
- A sombra de personagens e monstros (e a oclusão no pé) é recortada para não subir em telhados, topo de muros, paredes internas nem paredes da masmorra. A fachada continua recebendo sombra, como uma parede real.

**Dados**
- Em combate, o dado gira por mais tempo e desacelera antes de parar (cerca de 1,1 s girando e 1,35 s parado), e ficou maior. O golpe só "acerta" ou "erra" na tela depois que o dado para; tocar na tela ainda acelera, e a velocidade de batalha das Configurações também vale para os dados.

Técnicas consultadas: Voronoi/Worley para calçamento e chanfro por detecção de borda; modulação por ruído em espaço de mundo e "splatter tiles" para apagar a grade; pintura de miniaturas (lavagem escura nos rebaixos, pincel seco nas arestas, variação de cor por pedra/telha, sombra complementar entre telhas).

## v17 — Sensação de jogo, táticas mais fáceis e desempenho

**Desempenho**
- Pós-processamento (contraste, gradação de cor por hora/clima, dessaturação na chuva, brilho difuso, desfoque de profundidade, véu noturno) saiu do canvas 2D — que fazia 3 a 4 cópias da tela inteira por quadro — e virou um único passe no shader WebGL (`crt.js`). O CRT também deixou de reduzir a tela em canvas 2D. No perfil de CPU, o tempo do quadro gasto nessas cópias foi de ~85% para ~0%.
- Qualidade automática: mede o tempo de quadro e baixa/sobe a resolução interna (1×–2×). Opções Alta, Equilibrada e Economia (30 quadros/s, menos bateria) em Config → Desempenho.
- Nada é desenhado com o app em segundo plano; buffers de luz reaproveitados em vez de recriados a cada quadro.

**Sensação de combate (game feel)**
- Hit stop: o mundo congela por 3–10 centésimos no impacto (mais no crítico).
- Tremor de câmera por "trauma" (soma nos golpes, decai sozinho; deslocamento = trauma²). Pode ser desligado; respeita "reduzir movimento" do sistema.
- Barra de vida com faixa clara que escorre depois do dano; vibração no crítico e quando o herói leva golpe forte; bordas pulsando em vermelho com vida ≤ 25%.

**Táticas e conforto**
- Previsão de ataque: no modo Atacar, cada inimigo mostra chance de acerto (com vantagem/desvantagem) e dano médio; ☠ quando provavelmente cai.
- Zona de perigo (botão ⚠ na faixa de iniciativa): casas que os inimigos alcançam no próximo turno.
- Desfazer movimento: enquanto o herói só andou no turno (sem ataque de oportunidade nem ação), o botão ↶ Desfazer volta a posição e o deslocamento.
- Velocidade das animações de batalha 1×/1,5×/2×/3× (Config → Combate); tocar na tela continua acelerando 4×.
- Limites: testado só em navegador simulado (Chromium com renderização por software, onde os números de FPS não valem para celular); a previsão não considera resistências nem ataques extras de subclasse.

## v16 — Roupa vestida linha a linha sobre o corpo

- Cada corpo, roupa e calça tem um perfil de silhueta (bordas esquerda/direita em 64 alturas; `tools/arte/tokens/perfis.py`).
- A roupa é desenhada linha a linha: do pescoço até o fim das mangas, a borda da peça coincide com a borda do corpo naquela altura (ombros, braços e cotovelos cobertos, sem pele aparecendo nem tecido sobrando); abaixo das mangas, mantém a largura natural para as mãos ficarem à mostra.
- Alinhamento vertical em 3 pontos: gola no pescoço, parte mais larga da peça na parte mais larga do corpo, fim da manga no pulso.
- A calça também segue a silhueta das pernas; bordas suavizadas entre linhas e filtro contra tiras finas (cintos, franjas).

## v15 — Só sprites no padrão de qualidade

- **Monstros**: ficaram só os tokens pintados do Caeora (318). Os 23 tokens em estilo vetorial/"fofo" (olho arcano, mãos e objetos animados, kraken, verme púrpura, tartaruga-dragão, Rei da Inércia etc.) foram removidos; cada um usa um token pintado parecido (ex.: Rei da Inércia → espectro sombrio, objetos animados → armadura animada, kraken → polvo gigante).
- **Peças do herói/NPC**: removidas as cabeças, chapéus e roupas da folha pequena/borrada (123 peças). Ficaram 30 cabeças, 22 chapéus/elmos/capuzes e 51 roupas grandes e nítidas, além de corpos, calças, botas, armas e escudos.
- Removidas as camadas antigas do token de herói (`assets/tokens/heroi`) e o boneco 8-bit de reserva no mapa e na batalha; draconatos também usam o boneco pintado.
- Recoloração da pele não tinge mais o cabelo castanho.
- Limites: ficaram menos opções de roupas longas (mantos de mago); retratos frontais e ícones não mudaram.

## v14 — As 12 classes do SRD 5.2, subida de nível com escolhas e magias preparadas

- **12 classes** (SRD 5.2): Bárbaro, Bardo, Bruxo, Clérigo, Druida, Feiticeiro, Guerreiro, Ladino, Mago, Monge, Paladino e Patrulheiro, cada uma com sua subclasse do SRD (Trilha do Berserker, Colégio do Conhecimento, Patrono Ínfero, Domínio da Vida, Círculo da Terra, Feitiçaria Dracônica, Campeão, Ladrão, Evocador, Mão Espalmada, Juramento da Devoção, Caçador). O SRD só traz uma subclasse por classe.
- Características de todos os níveis 1–20 com texto da tradução comunitária (`js/dados/classes_srd.js`, gerado por `tools/dados/importar_classes.py` a partir do dnd5e 6.1.x). Cada característica mostra se é **⚙️ automática no jogo** ou **📜 narrativa** (exploração, perícias, viagem).
- **Painel de subida de nível** abre sozinho: o que o nível trouxe, PV, proficiência, espaços de magia e as escolhas — estilo de luta, Ordem Divina/Primordial, terra do druida, metamagias, invocações místicas, Aumento no Valor de Atributo ou talento (Alerta, Atacante Selvagem, Imobilizador), bênção épica no 19, Arcanum Místico, Maestria de Magias e Assinatura Mágica. Dá para rever qualquer nível depois (Ficha → Habilidades → Classe e escolhas).
- **Magias preparadas e aprendidas**: truques e preparadas no limite da tabela de cada classe; o Mago aprende 2 magias por nível no grimório (6 no 1º) e prepara a partir dele; Clérigo, Druida, Mago, Paladino e Patrulheiro refazem a lista fora de combate; Bardo, Feiticeiro e Bruxo trocam ao subir de nível. Magias sempre preparadas da subclasse não contam no limite. Na luta só aparecem as preparadas.
- **Mecânicas em combate** (entre outras): Fúria, Ataque Imprudente, Frenesi e Golpe Brutal; Inspiração de Bardo e Palavras de Interrupção; Raio Místico com raios por nível, Rajada Agonizante/Repulsora, Pacto da Lâmina, Golpe Místico, Bênção do Tenebroso e Lançar no Inferno; Centelha Divina, Expulsar/Incinerar Mortos-Vivos, Golpes Abençoados, Intervenção Divina; Forma Selvagem (lobo, pantera, urso, aranha) e Auxílio da Terra; Artes Marciais, Rajada de Golpes, Defesa Paciente, Passo do Vento, Golpe Atordoante, Desviar Ataques, Palma Vibrante; Marca do Caçador grátis, Presa do Caçador, Véu da Natureza; Golpes Ardilosos e Golpes Desleais; Pontos de Feitiçaria, criar espaços e metamagias; magias de pacto; proficiência em salvaguardas, Aura de Proteção, Indomável, Evasão e Esquiva Sobrenatural.
- **Descanso curto** (2×/dia, na Ficha): Dados de Vida e recursos de descanso curto (espaços de pacto, foco, Surto de Ação…). **Astúcia Mágica** do Bruxo.
- Listas de magias das 12 classes (SRD 5.1, as do 5.2 ainda não estão no pacote) e 28 magias novas de Bardo/Druida/Patrulheiro com efeito no jogo.
- Saves antigos: as escolhas são feitas automaticamente e um aviso convida a revisar.
- Dificuldade: `AJUSTE_CLASSE` recalibrado para as 12 classes com `tools/tuneclasses.mjs` (~62% de vitória contra chefes nas simulações).
- Limites: a Forma Selvagem usa 4 feras fixas; Magia Sutil e Magia Transmutada são só narrativas (Estendida dá vantagem na concentração); Inspiração de Bardo só vale para aliados (o SRD não permite usar em si); a "Armadura Arcana" sempre ativa do Mago continua como regra da casa. Não testado em celular real.

## v13 — Tokens pintados vistos de cima

- Herói, NPCs e inimigos humanoides agora usam bonecos pintados (folhas de peças enviadas pelo autor): 13 corpos, 70 cabeças, 62 chapéus/elmos/capuzes, 94 roupas, 10 calças, 16 botas, armas e escudos (`assets/tokens/td`, catálogo em `js/dados/tokpecas.js`, compositor em `js/tokpintado.js`).
- As roupas são distorcidas para vestir o corpo: gola no pescoço, mangas na envergadura dos braços, tronco achatado em trapézio (perspectiva de cima); mantos longos cobrem as pernas. Um pescoço sombreado tapa o buraco da gola.
- Pele do corpo e do rosto recolorida para o tom escolhido sem perder o sombreado. Proporções unificadas: cabeça, chapéu, arma e escudo são medidos pelo corpo.
- O boneco não gira mais: olha para a frente e espelha ao andar para a esquerda. Desenho em resolução de tela (sem borrão) e luz de recorte mais suave nos tokens pintados.
- Criador de personagem: nova aba **🧍 Token** (corpo, cabeça, chapéu/elmo, roupa, calça, botas, sortear, automático) e prévia no topo com o token pintado. NPCs ganham combinação automática pela aparência e classe.
- Recorte das folhas: `tools/arte/tokens/` (seg.py, anc.py, exportar.py).
- Limites: draconatos continuam com o token antigo; orelhas de elfo, chifres de tiefling e barbas não aparecem no boneco pintado; não testado em celular real.

## v12 — Iluminação "2D-HD" e cenário mais realista

- **Luz dos efeitos**: magias e golpes acendem uma luz colorida no mapa (fogo laranja, gelo azul, cura verde…) que ilumina chão, tokens e paredes enquanto o efeito dura.
- **Luz nos personagens**: tokens recebem tom ambiente (azulado à noite, roxo na Tenebra), borda clara do lado da luz (sol, tocha ou magia mais próxima) e lado oposto mais escuro.
- **Névoa em camadas com parallax** e raios de sol entre as nuvens; à noite a neblina/chuva escurece e esfria em vez de ficar leitosa.
- **Objetos altos com perspectiva**: árvores, postes e casas se inclinam levemente conforme a posição na tela (substitui o "sprite stacking" de verdade, que exigiria arte em fatias).
- **Textura de chão** ancorada no mundo e **gradação de cor** por hora e clima (manhã fria, pôr do sol laranja, noite azul, chuva dessaturada).
- **Relevo por normal map automático** (WebGL): os ladrilhos ganham volume conforme o sol e as luzes; brilho especular no chão molhado. Pode ser desligado em Config → Efeitos 3D → Relevo.
- Mira de magia em área: a câmera para de deslizar enquanto você escolhe o ponto, para o segundo toque cair no mesmo ladrilho.
- Limite: o realismo ainda depende das texturas atuais do tileset; não foi testado em celular real, só em navegador simulado.

## v11 — Atualização garantida, sombras dinâmicas e efeitos 3D

- **Correção importante de atualização**: o service worker antigo só ativava a versão nova depois de baixar ~1000 imagens e servia o código do cache primeiro, então o jogo continuava rodando versões velhas (por isso correções de combate pareciam não ter entrado). Agora o código vem da rede primeiro (cache só offline), a instalação é imediata, o cache de imagens muda de nome quando qualquer imagem muda (tokens novos aparecem) e a página recarrega sozinha uma vez quando há versão nova.
- **Sombras**: oclusão escura no pé de todo personagem e sombra projetada mais contrastada, com núcleo nítido + penumbra borrada, que **estica, encolhe e gira** conforme a posição em relação ao sol e às tochas/luzes (inclusive tokens pintados).
- **Efeitos 3D**: personagens sobem do chão a cada passo (a sombra fica no chão), leve esticar/achatar, profundidade de campo (topo e base da tela desfocados) e realce de contraste tipo lente. Menu → Sistema → Efeitos 3D (liga/desliga).
- A fila de iniciativa se atualiza assim que alguém morre, foge ou se rende.

## v10 — Filtro de TV antiga (CRT)

- Shader **Lottes CRT** (Timothy Lottes, domínio público; adaptado do efeito para Construct 3 enviado pelo autor) reescrito em WebGL puro em `js/crt.js`: o mapa é reduzido a uma "resolução de TV" e redesenhado com linhas de varredura, máscara de fósforo RGB, desfoque horizontal leve, curvatura de tubo e vinheta, o que esconde a baixa resolução.
- **Menu → Sistema → Filtro de TV antiga**: Desligado, Suave (padrão) e Forte. O Forte também põe linhas finas sobre a interface.
- Se o aparelho não tiver WebGL, o jogo segue sem o filtro.

## v9 — Retratos ilustrados por camadas (estilo Picrew)

- Peças recortadas das folhas do **Conclave Hero Forge** (arte enviada pelo autor do jogo, gerada por IA e liberada para uso): 93 rostos (incluindo **expressões/bocas** de dois personagens), 47 cabelos, 18 barbas, 68 roupas (túnicas, couro, mantos, cota, placas, capuzes), 12 capas e 10 elmos, em `assets/retrato/` (catálogo em `js/dados/retratos.js`; scripts de recorte em `tools/arte/retratos/`).
- **Criador de personagem**: nova aba **🖼 Retrato** com prévia grande e grade de miniaturas: Rosto, Expressão, Cabelo e Barba (rostos calvos), Roupa, Capa e Elmo, além de "Sortear retrato".
- **Visão frontal ilustrada** do herói (ficha) e de **todos os NPCs** (diálogos, aba Pessoas e comerciantes nas lojas). Cada NPC ganha uma combinação fixa escolhida pela aparência dele: gênero, tom de pele, cor do cabelo, barba, armadura e classe.
- Enquanto as peças carregam, o jogo mostra o retrato antigo em pixel e troca sozinho quando ficam prontas.

## v8 — Combate mais fluido e tokens pintados

- **Magia com um toque** (segurar mostra detalhes). Magias em área já abrem com o **melhor centro sugerido**; arraste o dedo/mouse para mover o centro (mira visível) e escolha o círculo ali mesmo.
- **Fila de iniciativa** centralizada, com a vida embaixo de cada retrato; a imagem de cada criatura não muda mais durante a luta.
- **HUD de combate** mais compacto no celular.
- **Analógico** no lugar do direcional (8 direções no mapa e no combate; WASD no PC). **Limites visuais**: borda azul = até onde o herói anda, vermelha = alcance da arma, amarela = alcance da magia.
- **Tokens pintados da Caeora** para 318 criaturas do SRD (`assets/tokens/mon`, mapa em `js/dados/tokcaeora.js`). O autor do jogo informou ter licença da Caeora; o texto original da licença está em `assets/tokens/mon/LICENCA-CAEORA.txt`. Criaturas sem arte dela continuam com o token antigo.

## v7 — Menu de papiro, diário pessoal, ficha em slots, barra de ações e lojas

- **Menu de pausa em papiro** (botão MENU / tecla M), com marcadores laterais: **🗺️ Mapa** (mapa do Vale com as missões e **minimapa** no jogo mostrando as rastreadas; principais ★ e secundárias ◆), **📜 Missões** (andamento, feitas, a descobrir, com etapas, recompensas e *Rastrear*), **👥 Pessoas** (descrição, história que se desbloqueia com a afinidade, o que você já viveu com cada um e **no que ele vem se tornando**), **📖 Glossário** (monstros, itens, lugares e lore **já encontrados**), **🛡️ Herói**, **📚 Crônica** e **⚙️ Sistema**.
- **Diário pessoal** (marcador *Diário* no menu): caderno de couro com marcadores **Hoje, Treino, Aeróbico, Estudo, Taverna (dieta) e Hábitos**. Ao trocar de marcador ou virar a página (arrastar, ← →) a página **vira com animação**; respeita "reduzir movimento". Treino/dieta/hábitos saíram do menu de missões.
- **Zoom do mapa:** roda do mouse, pinça no celular/tablet, ou as teclas **+ − 0**.
- **Ficha do herói em slots quadrados** com ícone: toque num slot para ver ícone grande + descrição + botões (equipar, usar, voltar); **visão frontal do herói** no meio dos slots de equipamento e na aba de habilidades (classe e magias também em slots).
- **Barra de ações do combate (estilo BG3)**, `js/hotbar.js`: ataques, habilidades de classe, ações padrão (correr, desengajar, esquivar, fugir, falar), **magias por círculo (com espaços restantes)** e consumíveis são **coletados e ordenados automaticamente** a cada turno — nada para configurar. Abas (Tudo / Ações / Habilidades / Magias / Itens) e chips de círculo filtram; marcadores mostram o custo (● ação, ▲ ação bônus, ◆ livre); slots sem recurso ficam apagados com o motivo. **PC:** dock embaixo, dica ao passar o mouse, clique usa, teclas **1–9** acionam os primeiros slots e **F** encerra o turno. **Celular/tablet:** toque seleciona e mostra o cartão (com escolha do círculo da magia), segundo toque (ou *Usar*) executa; no celular deitado vira painel lateral.
- **Lojas** (Forja, Alquimia, Empório), `js/loja.js`: itens em **slots à esquerda**; **comerciante de frente à direita** com o **nível de afinidade de negociação** acima dele (ligado à afinidade com o NPC: melhora o preço que ele cobra e o que ele paga); a descrição traz **Comprar / Voltar**. O herói **só vende a comerciantes**, que **pagam menos do que cobram**, só compram os tipos do seu ramo e têm um **caixa diário** limitado (renova todo dia; suas compras devolvem metade ao caixa).
- O módulo *bg3-hud-dnd5e* (Foundry) enviado serviu **apenas de inspiração** de interface; nenhum código dele foi usado ou executado.

## v6 — Luz, clima, tela cheia, hábitos e dados

- **Tela cheia + controles sobrepostos:** o jogo ocupa a tela inteira; D-pad, **A**, **B** e **MENU** ficam translúcidos por cima. Com o celular **na horizontal**, o D-pad vai para o lado esquerdo e **A/B para o direito**. A câmera considera o que está coberto, então o herói e os alvos ficam sempre na parte livre.
- **Desktop:** sem botões. **WASD** move, **clique esquerdo = A** (interagir/atacar, inclusive **selecionar** o alvo no ataque), **clique direito = B** (voltar/menu). **M** abre o menu.
- **Combate:** **ordem de iniciativa no topo** (retrato frontal de cada um, destaque de quem joga) e **vida, CA, ações, movimento, condições e recursos do herói embaixo**, bem grandes.
- **Dados animados:** toda rolagem mostra os dados girando. Em combate é uma animação **pequena no canto direito**; fora do combate (conversas, testes de perícia, armadilhas) é **grande no centro**, como na abertura de baú. A legenda mostra d20 + modificador, a CD e o resultado; o diálogo espera o dado parar.
- **Hábitos (menu → 🌱 Hábitos):** **aderir** a hábitos de um catálogo (Corpo, Mente, Alma, Rotina) ou **criar o seu**, marcar o que fez no dia (XP uma vez por dia, com **sequência 🔥**) e **retirar** os que não servem mais. Hábitos rendem até **120 XP por dia** (acima disso continuam contando como atividade).
- **Luz e sombras dinâmicas:** sol e lua seguem o **relógio do aparelho**. A direção e o comprimento das sombras mudam ao longo do dia (longas no amanhecer e no entardecer, curtas ao meio-dia, fracas à noite com a lua) e valem para **árvores e objetos, construções, NPCs, monstros e o herói**. Cada fase tem seu **tom e nível de contraste**: amanhecer rosado, manhã dourada, meio-dia de contraste alto, tarde, entardecer laranja, anoitecer roxo e noite azul.
- **Sombras de qualquer fonte de luz:** braseiros, portas acesas, a **lanterna do herói**, **lareiras e fogões** dos interiores e as **tochas das masmorras** também projetam sombra, sempre **apontando para longe da luz**, mais fracas e compridas conforme a distância. Quando você anda, as sombras ao redor giram junto. Paredes e móveis dos interiores e as paredes das masmorras sombreiam o chão ao lado delas.
- **Clima ligado à Inércia:** Inércia baixa = céu aberto e dourado; subindo vêm **nuvens, garoa, chuva, tempestade (com raios e trovões) e neblina**, com sombras de nuvem no chão e a luz esfriando. Com Inércia alta a luz fica **grave e tenebrosa** (cresce a partir da 4 e chega ao máximo na 10): tom roxo doentio, escuridão pesada em que só a lanterna do herói (que encolhe) ilumina, vinheta que respira, **sombras que balançam e se esticam**, cinzas caindo, neblina de fundo, raios mais frequentes e clarões violeta distantes mesmo sem tempestade. Nas masmorras a luz também encolhe e o escuro aperta. O tempo é sorteado por dia e bloco de 3 horas e muda suave quando a Inércia muda. Não chove dentro de casas nem de masmorras.
- **Céu do Vale (menu → Livro):** mostra a fase do dia, o tempo atual, o contraste e as sombras, e deixa **pré-visualizar** outra hora, o **⏩ dia acelerado** (24 h em cerca de 1 minuto, para ver as sombras girarem) ou outro clima, só naquela sessão (não altera o jogo).

## Estrutura

```
index.html · manifest.webmanifest · sw.js · css/ · js/ · icons/
js/srd.js          regras SRD (classes, magias, monstros, exaustão)
js/romance.js · festa.js · minigames.js · safira.js · paineis4.js   v5: afinidade/romance/inimizade, festa do 0/10, minigames, Safira, painel Relações
js/rules.js        mapeamento vida real → personagem, raças, escala de dificuldade
js/tatico.js       motor de combate tático (iniciativa, mapa, áreas, IA, persuasão e magias sociais), sem DOM
js/batalha.js      controle de batalha na tela (toque, menus, animações) · js/hotbar.js  barra de ações automática (estilo BG3)
js/pausa.js · js/diario.js · js/loja.js · js/ficha.js · js/zoom.js · js/minimapa.js · js/mapaq.js   v7: menu de papiro, diário pessoal, lojas, ficha em slots, zoom, minimapa
js/render.js       renderização 32 bits (tiles de 32 px, luz, partículas, câmera, zoom inteiro)
js/pessoa.js       gerador procedural de pessoas, retratos e armaduras · js/cosmeticos.js  dados de aparência
js/monstros.js · objetos.js · arte.js · gfx.js   arte procedural (monstros, objetos, terrenos)
js/personalidade.js  temperamentos, frases e perfis de NPCs · js/encontros.js  grupos de inimigos
js/criador.js      editor de aparência
js/dungeon.js      gerador procedural de masmorras · js/world.js  fachada dos mapas
js/locais.js       biblioteca de construção de mapas (vista de cima), 23 interiores e registro de mapas · js/mundo.js  Forjaluz, vilas, Cidadela e o Vale de 104×80 casas
js/luz.js · clima.js · relogio.js   v6: sol/lua, sombras projetadas, contraste por hora, luzes da noite · clima pela Inércia (chuva, raios, neblina)
js/dados.js · habitos.js   v6: dados animados em toda rolagem · aba Hábitos
js/vida.js         mundo vivo/morto (cor, árvores secas, cinzas, vagalumes) conforme a sua rotina
js/conversa.js · js/historia2.js  cena de diálogo, árvores de conversa, falas de missão, visitas do Rei, sonhos, dádivas e Teo
js/interacoes.js · js/paineis3.js  móveis/placas interativos · viagem rápida e Mapa do Vale
js/game.js         loop, exploração, NPCs, masmorras e integração das batalhas
js/ui*.js, paineis*.js   painéis (arena, trilha, biblioteca, taverna…)
js/story.js        campanha nível 1–20, finais e consequências
js/campanha.js     missões (principais/secundárias), Diário de Nhor, Baralho do Hábito, relíquias e aliados · js/efeitos.js  animações JB2A em sprite
js/maestrias.js    maestrias de arma (SRD 5.2.1) · js/bf.js  efeitos de buff/condição · js/grimorio.js  painel do Grimório
js/dados/          itens, monstros e magias importados (gerados por tools/dados; magias_srd2.js = 203 magias com efeitos descritos em tools/dados/magias_spec.py)
assets/            tokens (heróis, 340 criaturas), animações (fx), ícones de dano/condição (ic) e 48 ícones de item (ic/items)
tools/             simulações (simtat, simsrd, simouro, simcampanha, simmagias, simmagias2, simmagias3, simmaestrias), importadores (tools/dados), geradores de arte (tools/arte) e build do service worker
```

Testes de balanceamento do combate: `node tools/simtat.mjs`. Para regenerar o `sw.js` depois de mudar arquivos: `node tools/build.mjs`.

## Mapa-múndi, interiores e viagem

- Tudo em **vista de cima** (tiles de 32 px, sombras ao pé, telhados e fachadas). Tokens **sem moldura**: só o personagem.
- **O Vale da Inércia** (104×80 casas): biomas com neblina que se dissipa conforme os capítulos, estradas, lagos, montanhas, aldeias, a **Cidadela do Trono Imóvel**, a Fortaleza Dracoprata, o Moinho dos Doces Sonhos, o Vinhedo do Brinde Eterno, o Templo Âmbar, o Brejo de Berez e as entradas de cada capítulo.
  Mais **7 entradas de catacumbas aleatórias** espalhadas pelo mapa e baús diários. Toda masmorra devolve você ao ponto de onde saiu.
- **Interiores interativos:** camas (descansar e *sonhar* com o Diário), espelho (aparência), baús, estantes, mesas, altares, placas e móveis com texto próprio. Aperte A em frente ao objeto.
- **Teletransporte:** Marco das Viagens na praça e botões no menu levam para **sua casa**, a **vila** e qualquer lugar já visitado. **Mapa do Vale** no menu mostra neblina, capítulos, catacumbas e os pins das missões.
- **Mundo vivo/morto:** quanto mais você treina, estuda, come bem e mantém a sequência, mais cor, folhas e vagalumes; parado, a Inércia sobe: tudo cinza, árvores secas, cinzas no ar. A mudança chega em **onda** a partir de onde você está.

## Diálogos e o Rei da Inércia

- **Cena de diálogo estilo RPG de turno clássico:** você à esquerda, o interlocutor à direita (sem moldura), caixa de texto e lista de opções com cursor ▶ (setas/WASD + Enter, ou toque). Só opções de fala.
- **Sua personalização importa:** raça, marcas, acessórios, altura, classe e capa geram falas próprias em *Falar de mim…*, mudam como cada NPC reage e rendem **afinidade** (recompensas aos 3, 6 e 10 pontos).
- Cada NPC tem tópicos (rumores do mapa, o passado do Rei, relações entre eles) e **falas de missão** que mudam entre ativa e concluída. NPCs com missão ativa ganham um **!** dourado.
- **Visitas do Rei:** de tempos em tempos Nhor-Kaal aparece para conversar (6 encontros, de acordo com o seu nível) — recusar, perguntar ou ceder mexe com moral e Inércia. Os **sonhos** ao dormir em casa revelam as páginas do Diário. O **Templo Âmbar** oferece dádivas sem esforço; recusar três vezes abre o altar escondido. **Teo** só levanta se você se mexeu hoje.
- A estrutura espelha, de forma original, a de um gótico-vampírico clássico: um mal que **conversa e observa**, vilas que negam o medo (Marcha-Lenta e sua festa), uma leitora de cartas (Ordália e o Baralho), caçadores de monstros (Rictus, Calíope), uma fortaleza de cavaleiros amaldiçoados (Hornfel), um templo de dádivas, e o confronto no trono. Tudo gira em torno de **Nhor-Kaal** como o original gira em torno de seu vilão.

## v5 — Maré, Festa, Relações e Safira

- **A Maré da Inércia começa em 9/10** e o mundo nasce devastado (cinzento, morto). A **primeira atividade do dia** (série, aeróbico, estudo ou hábito) baixa 1 ponto; dia perfeito e Tríplice Coroa baixam mais 1; dia sem atividade sobe 1. Quanto menor, mais cor e vida volta ao Vale e à vila. Jogos já salvos mantêm a Maré atual; novos jogos e novos ciclos começam em 9.
- **Chegou em 0/10 → Festa da Brasa (24 h).** Mestra Brasa vem até você, parabeniza e avisa que o esforço não pode parar: o Rei da Inércia ainda está de pé e, sem as atividades, tudo volta a piorar. A praça ganha bandeirolas, lanternas e confete; os 12 moradores vão para lá. Em cada um você pode **curtir a festa** (+1 afinidade) e jogar **minigames opcionais** (queda de braço, tiro ao alvo, receita da Tavi, quiz da Eruvim, dança) que rendem afinidade extra e ouro. Falou com todos → **Capa do Herói** (equipada automaticamente). Depois das 24 h tudo volta ao normal; a festa acontece uma vez por ciclo.
- **Relações (menu → 💞 Relações):** barras de afinidade (−10 a 12), romance (0–15) e inimizade (0–10). Com **afinidade 5** surge *Romance…* para quem combina com o seu **interesse romântico** (padrão: sexo oposto ao do herói; dá para mudar no painel). Flertar (teste de Carisma, 1 por dia), presentear e treinar juntos enchem a barra. **Romance 10 → namoro. Romance 15 → casamento** (Aliança de Brasa +8 PV, cônjuge mora na casa e dá bom-dia).
- **Consequências:** dar em cima de outra pessoa pede confirmação — sem par, o romance e parte da afinidade da primeira se perdem; **com par, o namoro/casamento termina, a afinidade fica negativa e nasce uma barra de inimizade**. Opções grosseiras (zombar, ameaçar, furtar) reduzem afinidade; em **−5** começa uma inimizade (o NPC passa a evitar, só aceita pedido de desculpas ou provocação). O Rei da Inércia fica sabendo: comenta o seu par e **se oferece para "calar" inimigos** (eles são levados pela Névoa, com custo em moral e Maré).
- **Safira** (cabelo e túnica roxos): só aparece na vila **às quintas-feiras**; não é romanceável nem gera inimizade antes do Rei cair. Quatro conversas (uma por quinta, sem afinidade) contam a sua história; ao fim você compra um **Sino da Aurora** (zera a Maré *efetiva* por 1 dia — caro: cerca de 30 dias de ouro do seu nível; o Maior dura 3 dias e custa ~70). Ela então critica você por não lidar sozinho com a Inércia e fica **sem nada a oferecer até o Rei da Inércia cair**. Depois da vitória há um diálogo especial de parabéns, ela passa a ser **romanceável** e vende **cura e vida máxima** (Elixir do Alvorecer, Bênção de Cura, Tônico da Vitalidade, Medalhão de Safira).
- A antiga leitora de cartas agora se chama **Dona Ordália** (a Safira é outra personagem); saves antigos são migrados sozinhos.

## Campanha, Diário e fim de jogo

- **22 missões** (10 principais + 12 secundárias) que pedem esforço real: séries, aeróbico, estudo, refeições na meta, dias perfeitos, PRs, além de masmorras. Veja tudo no menu **Diário**.
- **Baralho do Hábito:** depois da missão de Dona Ordália, a leitura (muda a cada ciclo) revela em que capítulos estão a **Lâmina Solar**, o **Símbolo do Alvorecer**, o **Diário de Nhor** e um **aliado**. Cada relíquia enfraquece o Rei da Inércia no capítulo 20.
- **20 páginas do Diário de Nhor-Kaal** contam a tragédia do vilão (e por que a constância é a fraqueza dele).
- **XP só vem da vida real:** treino, aeróbico, estudo e alimentação (mais missões diárias/hábitos). Combate, chefes e masmorras dão ouro, itens e história, **não XP**.
- Ao zerar a campanha você escolhe: **Laço do Tempo** (recomeça com monstros +12%) ou **Explorador de Catacumbas** (andares infinitos com todo o bestiário, até ND 30).
- Itens: os **623 itens do SRD 5.1** (armas, armaduras, poções, itens mágicos) com preços por raridade, para o ouro não quebrar a progressão.
- Combate com **animações** para cada ataque e magia (as 283 magias são classificadas por elemento e forma: projétil→explosão, cone, linha, corrente, muro, cura, escudos e condições) e tokens de herói e de **340 criaturas** do SRD. Cada item tem **ícone por categoria** (espada, machado, poção, anel, armadura…).

## Créditos e licenças

- Regras: **System Reference Document 5.1** e, para as maestrias de arma, **SRD 5.2.1**, © Wizards of the Coast LLC, licença **CC-BY-4.0**.
  *This work includes material taken from the System Reference Document 5.1 and 5.2.1 by Wizards of the Coast LLC, licensed under CC-BY-4.0.*
- Terminologia em português: tradução comunitária [dnd5e-pt-br](https://github.com/decito/dnd5e-pt-br) (decito, java3040, MagelaCE).
- Código: MIT. História, personagens e arte pixel: originais. Detalhes em `LICENSE`.
- Ícones de dano/itens/condições: **game-icons.net** e **The Noun Project**, licença **CC BY 3.0**, copiados do sistema dnd5e para Foundry VTT (MIT). Lista de autores em `assets/ic/CREDITOS.txt`.
- Animações de combate (`assets/fx`): **JB2A — Jules & Ben's Animations** (versão gratuita), **CC BY-NC-SA 4.0** — https://www.jb2a.com. Uso **não comercial**; mantenha esta atribuição e a mesma licença para esses arquivos.
- Tokens de heróis e monstros e **ícones de item por categoria**: **gerados proceduralmente por este projeto** (`tools/arte`). Os tokens da Forgotten Adventures/Caeora que acompanham o sistema dnd5e **não foram incluídos**: a licença deles restringe o uso ao Foundry VTT.
- A campanha é uma **adaptação livre e original** inspirada na estrutura de um gótico-vampírico clássico; nenhum nome, texto ou mapa de obra protegida foi copiado.
- Projeto de fã, sem afiliação com a Wizards of the Coast.
