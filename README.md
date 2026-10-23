# Missão COMETA · BETA

Jogo educativo de tabuleiro e cartas para diferentes disciplinas, com temática espacial e personagens COMETA. Inclui bancos iniciais de POO e Programação Web e permite preparar outros conteúdos. Inclui um código de turma, até oito arenas independentes, fila de turnos, chat moderado e painel do professor. O banco pode ser adaptado a outras disciplinas.

## BETA 1.8 · POO ampliada, assuntos e edição física

O banco de POO tem **126 questões**, incluindo 40 cartas novas sobre **classes abstratas, interfaces, modificador final e membros static**, nos quatro tipos de desafio e em português, inglês, espanhol e italiano. O banco Web mantém suas 25 questões; são 151 questões iniciais no total.

Ao criar uma sala, o professor seleciona os **assuntos daquela partida**. O servidor sorteia apenas questões elegíveis e exige insígnias somente das estações correspondentes. Interfaces e classes abstratas usam a Antena Evolução; final e static usam o Observatório Cristal. A seleção vale para todas as rodadas da sala e é definida antes do início. Questões próprias podem receber assuntos no editor, separados por vírgula; bancos de outras disciplinas usam seus próprios nomes de conteúdo.

Bancos POO antigos reconhecidos com espaço no limite de 250 cartas recebem as 40 cartas uma única vez, sem reescrever questões personalizadas ou reativar cartas antigas. A versão da disciplina evita sobrescritas concorrentes. Bancos de outras disciplinas ou renomeados para outro conteúdo não recebem POO automaticamente; crie uma nova disciplina com a base POO se necessário. Partidas em andamento conservam suas cópias.

A identidade visual ganhou símbolo de cometa, peça hexagonal e estrela, com menta orbital, violeta lunar e ouro da descoberta sobre azul profundo. O símbolo aparece no cabeçalho, favicon, ícone Apple e manifesto. As versões horizontais em SVG usam o símbolo PNG da mesma pasta.

### Edição física de POO

![Tabuleiro físico de POO, com três rotas, 30 movimentos por rota e cinco estações.](docs/physical/tabuleiro-poo-previa.png)

O kit imprimível tem tabuleiro A1 em PDF/SVG e PNG de 9934 × 7016 px a 300 dpi, mosaico de nove A4 (95% de A1), 126 cartas de 88 × 126 mm, quatro baralhos com frente/verso, manual, gabarito separado, cinco peões, 25 insígnias e cinco passaportes. Para duplex, use borda longa e imprima uma folha de teste em 100% antes do conjunto completo. Dados de professores, salas e credenciais não entram no pacote.

Para reproduzir a edição em português:

```bash
node --import tsx scripts/export-physical.ts /caminho/game-data.json
python scripts/build-physical-kit.py /caminho/game-data.json /caminho/kit public/brand/cometa-mark.png
```

A geração física requer Python com ReportLab, Pillow e PyMuPDF, além de Inkscape. O tabuleiro e os efeitos são exportados das mesmas regras do aplicativo. O manual explica as adaptações de mediação, cronômetro e resposta sem tela. Não há gabaritos impressos nos versos das cartas.

## BETA 1.7.5 · Turnos automáticos e questões revisadas

Ao terminar o tempo, a vez passa automaticamente na própria arena, mesmo que o jogador feche a página. As consultas dos participantes conectados verificam o prazo no servidor e se antecipam ao vencimento do relógio; a retomada de uma aba também sincroniza a fila. Uma jogada tardia recebe o estado atualizado e não desfaz a passagem de turno. Dado, movimento, deck e pergunta respeitam o mesmo prazo de 30 a 300 segundos por turno.

As questões de escolha única dos bancos iniciais de POO e Web agora têm **quatro alternativas**. Foram revisados 62 enunciados ou conjuntos de itens, com contexto nos trechos de Java, instruções de ordenação explícitas e traduções em português, inglês, espanhol e italiano. Ordenação e associação mantêm a quantidade de itens necessária ao exercício.

O editor e a API exigem quatro alternativas ao salvar questões de escolha única. Modelos antigos não editados são atualizados em salas e disciplinas salvas; questões e traduções personalizadas, desativações e exclusões são preservadas. O editor sinaliza questões personalizadas antigas com outra quantidade de alternativas para revisão pelo professor. Cartas já atribuídas e o progresso dos alunos permanecem intactos.

## Como a aplicação funciona

As figuras descrevem a implementação da BETA 1.6, com o fluxo de uso e a arquitetura tecnológica.

### Fluxo geral

![Fluxo geral da Missão COMETA: preparação da disciplina, criação da sala, arenas, turnos, cartas, coleção de insígnias e vitória.](docs/figures/missao-cometa-fluxo-geral.png)

**Figura 1.** O professor prepara e salva o banco da disciplina e cria uma sala com código único. Os alunos são organizados em até oito arenas de cinco participantes, com turnos exclusivos e rotas iniciais sorteadas. Cada turno envolve movimento validado e, conforme a casa, uma carta ou um efeito. A coleção exige acertar nas estações; erros podem exigir retorno por atalho. Vence a primeira chegada à base com todas as insígnias dos temas ativos, encerrando apenas aquela arena. O professor acompanha os grupos e exporta os resultados por tema.

### Fluxo tecnológico

![Arquitetura da Missão COMETA: navegadores Next.js e React, APIs de professor e jogo na Vercel, regras no servidor e persistência Neon PostgreSQL.](docs/figures/missao-cometa-fluxo-tecnologico.png)

**Figura 2.** Os navegadores enviam ações às APIs Next.js por HTTPS/JSON. A API do professor gerencia autenticação, disciplinas e bancos; a API do jogo gerencia a sala, arenas e jogadas, incluindo o acompanhamento pelo professor. O servidor valida ações, aplica regras e persiste o estado no PostgreSQL Neon com transações e bloqueio da linha da sala. O cliente recebe uma visão autorizada do estado por polling. A entrega do código passa pelo GitHub, testes, verificação de tipos e build, seguida da publicação na Vercel; a figura não pressupõe deploy automático.

As figuras e as legendas também estão disponíveis em [formatos para artigo e edição](docs/figures/README.md): PNG de 3600 × 2560 pixels, SVG vetorial e PDF vetorial com fontes incorporadas. Elas descrevem o funcionamento do sistema; não representam resultados de avaliação pedagógica.

## Jogar

1. O professor abre **Sou professor**, cria sua conta com e-mail, senha e chave da instituição (somente no cadastro). Guarda o código privado de recuperação e escolhe uma disciplina para criar a sala. Nas próximas aulas, entra com e-mail e senha.
2. Compartilha o convite, o QR Code ou o código de 8 caracteres. Cada aluno entra pelo próprio dispositivo, escolhe um nome e um personagem.
3. Ao iniciar, o servidor distribui os alunos aleatoriamente e de forma equilibrada entre as três rotas iniciais. O caminho sorteado aparece em destaque para cada aluno; os entroncamentos ligam as três rotas, cada uma com impulsos, meteoros e famílias de cartas diferentes.
4. Cada arena recebe até cinco alunos, na ordem de entrada. Só o jogador indicado na fila pode lançar o dado; as outras arenas jogam em paralelo. O professor inicia uma arena ou todas as que aguardam. Cada aluno vê sua posição na fila e quem está jogando. O resultado permanece visível. Arraste o seu avatar à casa iluminada (ou use Confirmar casa). Apenas o destino validado pelo servidor é aceito. Depois, puxe uma carta do deck para revelar uma questão ou minijogo. Impulsos, meteoros e desvios também pedem a confirmação do movimento.
5. Uma resposta correta rende um avanço aleatório, confirmado arrastando o avatar. A insígnia só é concedida ao parar em uma das três casas da estação daquele tema e acertar sua carta. Erros de treino geram recuo aleatório; na estação, recuam ao acesso e bloqueiam a passagem; no entroncamento, desviam para outra rota. O professor configura os limites: avanço entre 1 e 6 casas; recuo entre 0 e 4.
6. Vence quem volta à base (casa 30) com todas as insígnias. O dado e os bônus não ultrapassam estações pendentes. Após errar na estação, é obrigatório voltar pelo atalho e acertar antes de continuar. A primeira chegada válida vence a própria arena, sem encerrar as demais. Ao atingir o limite ou encerrar manualmente, não há vencedor sem coleção completa e chegada à base; o relatório mantém o desempenho da turma.

Cada turno tem de 30 a 300 segundos e seu relógio começa quando o jogador é ativado. Quem não lança mantém sua posição; uma carta não puxada ou um desafio não respondido conta como erro. Ao esgotar o tempo, movimentos pendentes são resolvidos automaticamente para a fila não travar. Após os cinco turnos há 5 segundos de revisão entre rodadas, que o professor pode antecipar. Deslocamentos extras não ativam outra casa na mesma rodada. O relatório CSV separa acertos e tentativas por tema; a posição no tabuleiro não é uma nota pedagógica.

Banco inicial de POO: classes e objetos, encapsulamento, construtores, agregação/composição e herança/polimorfismo (opcional). As explicações aparecem após a resposta. O jogo não executa código Java enviado por alunos.

## Mapa em tela cheia e música · BETA 1.7.4

![Mapa ampliado com personagem, dado e deck de cartas sobre a cena.](docs/figures/beta-1.7.4-mapa-ampliado.jpg)

Use **Ampliar mapa**, no cabeçalho do próprio mapa. Apenas a cena do tabuleiro ocupa a tela: mapa com zoom, personagem e casas. Cabeçalho da aplicação, chat, classificação e painel do professor ficam fora desse modo. Uma faixa sobre a cena mostra o turno, a arena, o relógio, a rota e o número de insígnias.

As mecânicas continuam no mapa: lançar o dado, confirmar/arrastar o personagem, puxar a carta, responder e ver o resultado. O painel da jogada fica sobre a cena e pode ser recolhido com **Recolher controles**; **Abrir controles** o recupera. Uma nova etapa da jogada reabre o painel automaticamente. Cartas longas e minijogos rolam dentro desse painel. A resposta selecionada, a carta, o turno e a câmera não são recriados ao recolher controles ou alternar o modo ampliado.

**Sair do mapa ampliado** ou Esc retorna ao tabuleiro normal. Quando o navegador não permitir tela cheia nativa, o mapa ocupa toda a área útil da janela em um modo imersivo. No celular, a câmera adapta a proporção sem deformar o cenário. Os botões **Minha região** e **Mapa todo**, pinça e arraste continuam disponíveis; Mapa todo mostra todas as rotas e estações. Os controles de toque têm pelo menos 44 px.

No mapa, **Ativar música** começa uma playlist aleatória de três instrumentais originais: Órbita feliz, Corrida das estrelas e Festa do cometa. Cada ciclo toca as três músicas sem repetição consecutiva. **Silenciar música** afeta somente o próprio dispositivo. O botão de ajustes permite mudar o volume e avançar para a próxima faixa. A preferência de som/volume é salva no navegador; uma nova abertura pode exigir outro toque para iniciar, conforme a política de reprodução do navegador. A música pausa quando a página fica em segundo plano e termina ao sair da cena ou da sala.

Os MP3 são servidos pela própria aplicação e carregados somente depois de ativar o som. A composição e síntese originais são reproduzíveis com `python scripts/generate-soundtrack.py` (NumPy e FFmpeg); nenhum serviço de streaming é necessário.

A branch **main** já está conectada ao projeto Vercel existente: cada novo commit dispara automaticamente o build e a publicação de produção. Uma entrega por GitHub atualiza as duas plataformas; não é necessário enviar a mesma alteração novamente à Vercel.

## QR Code e projeção · BETA 1.7.2

Na sala, o painel **Arenas da turma** mostra o QR Code, o código e o link do convite. O QR Code é gerado na própria aplicação, sem serviço externo, e abre `/?sala=CODIGO` com a sala já preenchida. O aluno informa seu nome e escolhe um explorador; a entrada continua validada pelo servidor e os grupos de cinco são criados automaticamente.

Use **Exibir em tela grande** no painel ou o ícone de QR Code no cabeçalho do professor para projetar um código grande e um QR Code de alto contraste antes da partida. **Voltar à sala** recupera a sessão do professor; abrir a projeção não inicia as arenas. Também é possível copiar o código ou o link.

Um convite para outra turma tem prioridade sobre uma sessão anterior no navegador. Um convite para a mesma sala preserva a sessão existente. O link e o QR contêm apenas o código público, sem tokens, senhas ou dados de alunos, e valem para todas as arenas da turma. As instruções acompanham os quatro idiomas.

O convite utiliza o endereço em que o jogo foi aberto. Em testes por rede local, abra o jogo pelo IP da máquina acessível aos celulares; em produção, utilize o endereço público da Vercel.

## Idiomas · BETA 1.7.1

O seletor no cabeçalho oferece **Português, English, Español e Italiano** no jogo e na central do professor. A preferência fica salva no navegador e pode ser alterada durante a partida. Turnos, cartas atribuídas, seleção da resposta, gabaritos, movimentos e insígnias são preservados.

A seleção também traduz integralmente as **151 questões dos bancos iniciais** (126 de POO e 25 de Programação Web): títulos, enunciados, alternativas em linguagem natural, itens de associação e explicações após responder. A lista do banco do professor, as instruções, estações, insígnias e o feedback acompanham o idioma. As traduções dos bancos iniciais são revisadas e incluídas na aplicação; funcionam sem serviço externo, requisições de tradução ou custo por uso. Exemplos de código, palavras-chave e identificadores de programação são preservados.

As salas e contas existentes recebem essas traduções sem perder progresso ou alterar o texto original salvo. Cartas que já estavam abertas também mudam de idioma sem novo sorteio. As versões seguem o mesmo embaralhamento e gabarito. Uma revisão cadastrada pelo professor tem prioridade sobre o texto inicial.

Questões inéditas e textos personalizados pelo professor podem receber versões no editor. Se o original mudar, versões antigas que não foram revisadas são invalidadas para evitar enunciado ou alternativa desatualizados. Se uma versão não existir, o conteúdo permanece no idioma original com aviso. Não há tradução automática de texto arbitrário, nomes pessoais ou mensagens digitadas no chat; isso exigiria um serviço de tradução adicional.

No editor de questões, selecione o idioma original e abra **Traduções da questão (opcional)** para cadastrar título, enunciado, opções, itens de associação e explicação em outros idiomas. Mantenha a mesma ordem e quantidade de opções: todos os idiomas compartilham o gabarito original. O servidor embaralha as versões em conjunto e envia apenas o conteúdo autorizado; explicação e resposta correta aparecem após a tentativa. Quando uma tradução não estiver disponível, a questão aparece no idioma original com um aviso.

As traduções são salvas com o banco da disciplina, copiadas para novas salas e preservadas na exportação/importação JSON. Questões antigas continuam funcionando sem alteração. O idioma é uma preferência individual: alunos de uma mesma arena podem usar interfaces diferentes.

## Executar localmente

Requisitos: Node.js 24 e npm.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Abra http://localhost:3000. Para testar professor e aluno, use navegadores ou perfis diferentes. A sessão permanece no mesmo navegador após recarregar ou fechar a aba. O botão **Sair** encerra a sessão da sala. A conta do professor continua acessível por e-mail e senha; use **Sair da conta** na central do professor para encerrar o login.

A chave `TEACHER_KEY` é validada tanto no ambiente local quanto na Vercel. Use o nome correto `.env.local` (e não `.evn.local`), informe a mesma chave no formulário e reinicie o servidor depois de alterar o arquivo.

Com `LOCAL_GAME_STORE=1` e sem `DATABASE_URL`, as salas são guardadas em `.data/`. No modo `npm run dev`, o armazenamento local também é habilitado automaticamente quando não há banco configurado. Esse modo serve apenas para desenvolvimento em um único processo; é bloqueado na Vercel. Nunca publique `.data/` nem arquivos `.env`.

## Banco e Vercel

A aplicação está preparada para Next.js na Vercel com PostgreSQL externo. Não utiliza memória de uma função como fonte de verdade. Cada ação bloqueia a linha da sala em uma transação, evitando movimentos duplicados em instâncias diferentes.

1. Crie um PostgreSQL (por exemplo, Neon via Marketplace Vercel) na conta da instituição. Use uma conexão segura com TLS e, de preferência, endpoint com pool. Confira o plano escolhido antes de contratar recursos.
2. Crie um repositório GitHub e envie este projeto. Importe o repositório na Vercel, usando o preset Next.js e Node.js 24.
3. Configure as variáveis na Vercel em Production e Preview:
   - `DATABASE_URL`: conexão PostgreSQL completa, incluindo a configuração TLS do provedor.
   - `TEACHER_KEY`: segredo forte e exclusivo, compartilhado somente com os professores.
   - Não defina `LOCAL_GAME_STORE` na Vercel.
4. Faça o deploy. As três tabelas são criadas na primeira requisição ao banco. Para inicializar antes, use `npm run db:init` com `DATABASE_URL` disponível no ambiente do processo. A conta do banco precisa de permissão de criação de tabelas, ou um administrador deve executar `schema.sql` antes.
5. Verifique a criação de uma sala e a entrada de dois dispositivos no endereço publicado antes de aplicar com a turma.

A configuração inclui região `gru1`. A infraestrutura usa atualizações a cada 2 segundos com a aba visível (8 segundos em segundo plano), sem conexão WebSocket persistente. Cada arena tem sua própria fila e relógio; chat e posições propagam na próxima atualização. O relógio usa referência do servidor. Rodadas vencidas são processadas na próxima requisição; não dependem de cron.

A interface permite até 40 participantes por sala. A integração da versão 1.4 verifica 40 sessões distribuídas em oito arenas de cinco alunos. Esse teste funcional não substitui uma medição de capacidade: a latência, o pool e os custos do banco devem ser observados no uso real.

## Chat e privacidade

- Chat isolado por arena (o professor pode enviar avisos à turma), mensagens de até 300 caracteres e histórico das 100 mensagens mais recentes (incluindo avisos).
- O professor pode silenciar ou remover participantes e exportar o relatório.
- Alunos são identificados por apelido e credencial aleatória de sessão; não precisam de cadastro nem e-mail. O código permite entrar enquanto a sala está aberta: compartilhe apenas com a turma.
- Sessões dos alunos ficam no navegador. Sessões de professor usam cookie HttpOnly, Secure na publicação e SameSite=Lax; apenas hashes de sessão entram no banco. Senhas usam scrypt com sal individual. Gabaritos não são enviados no estado público antes da resposta.
- Salas ficam inacessíveis após 24 horas. No PostgreSQL, registros vencidos são excluídos ao criar outra sala; não há garantia de exclusão física exata em 24 horas. Para retenção estrita, agende a limpeza administrativa do banco. No modo local, remova os arquivos de teste de `.data/` quando não forem necessários.
- Professores devem orientar alunos a usar apelidos e evitar dados pessoais no chat. O e-mail identifica a conta do professor; esta versão não envia mensagens de verificação nem de recuperação. A recuperação usa o código privado exibido no cadastro, troca o código e revoga as sessões anteriores. A chave da instituição autoriza novos cadastros; não é solicitada no login.

## Verificar

```sh
npm test
npm run typecheck
npm run build
```

Com o servidor em execução:

```sh
node tests/integration.mjs
node tests/teacher-integration.mjs
node tests/i18n-integration.mjs
```

A integração cria uma turma de teste e 40 participantes, testa oito arenas, turno exclusivo, ações desatualizadas, autorização do dono, respostas concorrentes, chat por arena, moderação, CRUD e importação de questões e relatório da turma. Para outro endereço use `TEST_BASE_URL`; se a chave estiver configurada use `TEST_TEACHER_KEY`. Execute apenas no ambiente de teste autorizado, pois o teste grava dados.

## Organização

- `lib/engine.ts`: regras, sorteios e transições de rodada no servidor.
- `lib/challenges.ts`: banco de desafios e explicações.
- `lib/store.ts`: PostgreSQL transacional e armazenamento local de desenvolvimento.
- `app/api/game/route.ts`: API validada, autenticação de sessão e limites de requisição.
- `components/`: interface do tabuleiro, desafios e salas.
- `public/`: ilustrações fornecidas para este projeto; preserve os direitos dos autores.
- `.github/workflows/check.yml`: testes e build para alterações no GitHub.

Os desenhos foram reaproveitados das referências fornecidas, com a cena ampliada. A identidade visual do aplicativo usa tons espaciais escuros, verde, lilás e amarelo. Esta versão é um piloto funcional para validação pedagógica, publicado e testado com o banco hospedado.

## Versão 1.3.0

- Cena espacial ampliada, três rotas independentes de 30 casas cada, início e chegada na mesma base. Cada rota tem seu próprio acesso de três casas às estações. Apenas os entroncamentos permitem mudar de caminho.
- Personagens com fundo transparente e bases de peças de jogo, sem cartas. Mapa com zoom até 400%, arraste, pinça e atalhos Minha região / Mapa todo.
- Dado com pontos e resultado numérico persistente.
- Movimento manual validado no servidor, inclusive após impulsos, meteoros, entroncamentos e respostas. A confirmação por botão permite jogar sem arrastar.
- Deck de cartas: a pergunta só sai na API depois de puxar a carta. Questões e regras pedagógicas preservadas.
- Origem de requisição validada para o endereço local, rede local e domínios Vercel do projeto.

## Estações, coleção e atalhos

A partida usa cinco conteúdos por padrão; o professor pode ajustar os temas. Cada conteúdo habilitado corresponde a uma insígnia da coleção. As três rotas passam pelas mesmas estações e têm 30 casas. As casas usam símbolos; o número exato de destino aparece no movimento e no destaque do mapa.

| Estação | Casas válidas | Conteúdo | Insígnia |
| --- | --- | --- | --- |
| Observatório Cristal | 3, 4, 5 | Classes e objetos | Explorador de objetos |
| Domo de Proteção | 9, 10, 11 | Encapsulamento | Guardião de dados |
| Oficina Estelar | 15, 16, 17 | Construtores | Arquiteto estelar |
| Central de Conexões | 21, 22, 23 | Agregação e composição | Mestre das conexões |
| Antena Evolução | 27, 28, 29 | Herança e polimorfismo | Pioneiro da evolução |

Para coletar, é preciso parar em uma das três casas da estação, puxar a carta e acertar. O dado e os impulsos param na primeira estação pendente; cartas de treino fora das estações alteram o movimento sem conceder insígnias. Um recuo, erro ou mudança de circuito não apaga a coleção. Estações de conteúdos desativados servem para treino dos temas da partida e não acrescentam insígnias.

O inventário mostra a coleção, a estação e as casas de cada insígnia. O inventário fica abaixo do chat e usa cinco fichas ilustradas: cristal, gota, engrenagem, elos e estrela. Se houver erro na estação, o personagem recua ao acesso e o dado é bloqueado: no próximo turno, aparece **Voltar por atalho**. Use antes de lançar o dado: o retorno substitui o movimento da rodada, retorna pela ligação de acesso da própria rota e leva à casa central da estação. O destino é validado; ainda é necessário acertar uma nova carta. Não há acesso antecipado ou insígnia automática pelo atalho.

Os caminhos adicionais são Corredor Nebulosa, Circuito Solar e Trilha Cometa. A distribuição inicial permanece aleatória e equilibrada entre Órbita Cristal, Vale Lunar e Rota Aurora; a interface explica o sorteio e preserva o nome da rota inicial mesmo após mudar de circuito.

## Publicar e atualizar pelo terminal

Endereço de produção: **https://cometa-missao-poo.vercel.app**. Projeto Vercel: `cometa-missao-poo`, equipe `mlb-9659s-projects`. PostgreSQL Neon gratuito em São Paulo; `DATABASE_URL` e `TEACHER_KEY` configuradas em Production e Preview. A chave é a mesma fornecida no arquivo local e não faz parte deste ZIP.

Em 30/09/2026, o repositório `michaellopes16/cometa-missao-poo` foi conectado ao projeto existente. A branch `main` publica em produção. A BETA 1.7.4, com ampliação exclusiva do mapa, mecânicas sobre a cena e trilha instrumental original, foi publicada a partir do commit `2b80a0bc9b26dfbbf65bf14ff86e76010b564cd4`. Mantém o QR Code e as 111 questões iniciais em quatro idiomas. Execute os testes e revise as alterações antes de enviá-las para `main`.

Para associar uma nova cópia ao projeto existente e atualizar o mesmo endereço:

```sh
npx vercel login
npx vercel link --project cometa-missao-poo --scope mlb-9659s-projects
npm ci
npm test
npm run typecheck
npm run build
npx vercel deploy --prod --scope mlb-9659s-projects
```

Não recrie as variáveis ou o banco para uma atualização comum. O ZIP não inclui `.vercel/`, credenciais ou arquivos de ambiente.

Para uma implantação independente:

Depois de conectar sua conta Vercel e criar/configurar PostgreSQL:

```sh
npx vercel login
npx vercel link
npx vercel env add DATABASE_URL production
npx vercel env add TEACHER_KEY production
npx vercel --prod
```

Os dois comandos `env add` solicitam os valores no terminal. Não envie segredos em mensagens ou inclua-os no ZIP. A pasta `.vercel/` criada por `link` associa o checkout ao mesmo projeto. Para ajustes posteriores, mantenha essa pasta local, altere o código, execute os testes/build e publique novamente com `npx vercel --prod`. Se usar GitHub conectado à Vercel, o envio à branch de produção também pode disparar a atualização.

## Rotas e entroncamentos — versão 1.3

Órbita Cristal favorece o começo e tem meteoros no fim; Vale Lunar dificulta o início e oferece impulsos depois do domo; Aurora concentra meteoros no miolo. Nos entroncamentos (6, 12, 18 e 24), Cristal usa ordenação, Lunar usa associação e Aurora usa depuração. Errar força o desvio para a próxima rota e conserva todas as insígnias. Cada rota tem 30 casas e três casas de acesso por estação. As perguntas originais foram preservadas; a distribuição e os tipos de carta variam.

Uma estação com tema desativado não bloqueia nem concede insígnia. A coleção exigida corresponde a todos os temas habilitados pelo professor (cinco por padrão). Partidas anteriores conservam posição e coleção ao converter os antigos seis circuitos em três.

## Versão 1.4.0 · Turmas, arenas e banco do professor

- Um código reúne até 40 alunos. A entrada cria automaticamente uma nova arena quando a anterior completa cinco participantes; limite de oito arenas. A fila segue a entrada, enquanto a rota continua sorteada.
- Um jogador por vez em cada arena. Dado, arraste, carta, resposta e retorno por atalho pertencem ao mesmo turno. O próximo aluno só é ativado após concluir o movimento, incluindo bônus ou recuos.
- Relógios independentes por arena, proteção contra ações de turnos anteriores e passagem automática da fila ao esgotar o prazo. O professor pode passar o turno de um aluno ausente.
- Painel Arenas da turma: grupos, turnos, posições, insígnias e situação de cada arena. Acompanhar arena mostra o mapa e a moderação daquele grupo. Iniciar/encerrar uma arena não afeta as outras; o relatório CSV inclui toda a turma e identifica a arena.
- 86 questões iniciais: múltipla escolha, ordenação, associação e identificação de erro, distribuídas entre os cinco temas de POO. Só o dono da sala pode criar, editar, excluir, ativar ou desativar questões. Uma carta já atribuída mantém o gabarito original.
- Banco de questões: filtros por conteúdo e formato, busca, editor com validação de gabarito, exportação e importação JSON. A última questão ativa de um conteúdo não pode ser removida durante a partida.
- Antes de iniciar qualquer arena, o professor pode renomear a disciplina, os cinco conteúdos, suas estações e insígnias, habilitando de um a cinco conteúdos. Cada conteúdo ativo precisa de ao menos uma questão; um banco com somente múltipla escolha também funciona em todas as rotas. Importar substitui o banco da sala e requer arenas ainda não iniciadas.

Na versão 1.4, os bancos acompanhavam o prazo de 24 horas das salas. A versão 1.5 acrescenta contas e bibliotecas persistentes; o prazo de 24 horas passa a valer somente para as partidas. Alunos que chegam após o início entram em uma nova arena de espera; o professor inicia o novo grupo pelo painel. Arenas em andamento não recebem novos jogadores na fila.

Salas da versão anterior migram automaticamente para grupos de cinco, preservando posição e insígnias. A carta e o movimento ainda pendentes são descartados durante a migração e a primeira fila é iniciada novamente.

## Versão 1.5.0 · Conta e biblioteca de disciplinas

A central `/professor` oferece cadastro, login, logout e recuperação por código privado. Cada conta começa com 126 questões de POO e 25 de Programação Web; é possível criar bancos vazios, duplicar, renomear e adaptar conteúdos, estações e insígnias. Cada banco comporta até 250 questões; a conta comporta até 50 bancos, incluindo cópias de ajustes em sala.

Os bancos pertencem à conta e ficam no PostgreSQL sem o prazo das partidas. Ao criar uma sala, o professor escolhe a disciplina e o servidor carrega uma cópia independente. Edições na biblioteca não alteram salas em andamento. Edições feitas na sala são salvas também em um banco identificado pela turma. Salas anteriores ainda abertas podem ser vinculadas à conta usando a sessão original do dono. Bancos de salas já expiradas só podem ser recuperados de um arquivo exportado anteriormente.

Um professor não acessa bancos ou salas de outra conta. Os alunos continuam entrando por código. A atualização não recria o banco nem apaga salas existentes. Uma edição da disciplina em outra aba provoca aviso de versão, evitando sobrescrever alterações silenciosamente.

O botão de excluir questões tem fundo escuro, texto rosa claro e borda visível.

## BETA 1.6.0-beta.1 · Missão COMETA

O nome e as páginas iniciais apresentam o jogo como Missão COMETA, para diferentes disciplinas. O painel de resultado mostra explicitamente acerto, erro ou tempo esgotado, o movimento real e o destino. Retornos às estações e desvios de rota têm suas próprias instruções. O resultado fica destacado antes dos controles de movimento, recebe foco após a resposta e continua visível após confirmar a casa. O deslocamento informado considera os limites do tabuleiro e as regras das estações; uma troca de rota na mesma casa não aparece como um recuo.
