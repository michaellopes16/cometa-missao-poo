# COMETA · Missão POO

Jogo educativo de tabuleiro e cartas para turmas de programação orientada a objetos, com temática espacial, personagens COMETA e desafios em Java. Inclui salas por código, rodadas simultâneas, chat moderado e acompanhamento do professor.

## Jogar

1. O professor abre **Sou professor**, informa a chave da instituição, escolhe os conteúdos e cria uma sala.
2. Compartilha o convite ou código de 8 caracteres. Cada aluno entra pelo próprio dispositivo, escolhe um nome e um personagem.
3. Ao iniciar, o servidor distribui os alunos aleatoriamente e de forma equilibrada entre três rotas.
4. Todos lançam o dado na mesma rodada. Casas de carta apresentam questões; casas de minijogo apresentam ordenação de código, associação de conceitos ou identificação de erros. Portais trocam a rota; eventos alteram a posição.
5. Uma resposta correta rende uma insígnia do tema e um avanço aleatório. Erros geram recuo aleatório. O professor configura os limites: avanço entre 1 e 6 casas; recuo entre 0 e 4.
6. Vence quem volta à base (casa 30) com todas as insígnias. Sem todas, retorna à casa 26. Vencedores na mesma rodada empatam. Ao atingir o limite de rodadas ou encerrar manualmente, a classificação usa insígnias, posição e acertos.

Cada rodada tem de 30 a 300 segundos. Quem não lança mantém sua posição; um desafio aberto e não respondido conta como erro. Há 9 segundos de revisão entre rodadas, que o professor pode antecipar. Deslocamentos extras não ativam outra casa na mesma rodada. O relatório CSV separa acertos e tentativas por tema; a posição no tabuleiro não é uma nota pedagógica.

Conteúdos: classes e objetos, encapsulamento, construtores, agregação/composição e herança/polimorfismo (opcional). As explicações aparecem após a resposta. O jogo não executa código Java enviado por alunos.

## Executar localmente

Requisitos: Node.js 24 e npm.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Abra http://localhost:3000. Para testar professor e aluno, use navegadores ou perfis diferentes. A sessão permanece no mesmo navegador após recarregar ou fechar a aba. O botão **Sair** apaga a credencial local: não há recuperação de contas nesta versão.

Com `LOCAL_GAME_STORE=1` e sem `DATABASE_URL`, as salas são guardadas em `.data/`. Esse modo serve apenas para desenvolvimento em um único processo; é bloqueado na Vercel. Nunca publique `.data/` nem arquivos `.env`.

## Banco e Vercel

A aplicação está preparada para Next.js na Vercel com PostgreSQL externo. Não utiliza memória de uma função como fonte de verdade. Cada ação bloqueia a linha da sala em uma transação, evitando movimentos duplicados em instâncias diferentes.

1. Crie um PostgreSQL (por exemplo, Neon via Marketplace Vercel) na conta da instituição. Use uma conexão segura com TLS e, de preferência, endpoint com pool. Confira o plano escolhido antes de contratar recursos.
2. Crie um repositório GitHub e envie este projeto. Importe o repositório na Vercel, usando o preset Next.js e Node.js 24.
3. Configure as variáveis na Vercel em Production e Preview:
   - `DATABASE_URL`: conexão PostgreSQL completa, incluindo a configuração TLS do provedor.
   - `TEACHER_KEY`: segredo forte e exclusivo, compartilhado somente com os professores.
   - Não defina `LOCAL_GAME_STORE` na Vercel.
4. Faça o deploy. As duas tabelas são criadas na primeira requisição ao banco. Para inicializar antes, use `npm run db:init` com `DATABASE_URL` disponível no ambiente do processo. A conta do banco precisa de permissão de criação de tabelas, ou um administrador deve executar `schema.sql` antes.
5. Verifique a criação de uma sala e a entrada de dois dispositivos no endereço publicado antes de aplicar com a turma.

A configuração inclui região `gru1`. A infraestrutura usa atualizações a cada 2 segundos com a aba visível (8 segundos em segundo plano), sem conexão WebSocket persistente. Alunos jogam simultaneamente por rodada; chat e posições propagam na próxima atualização. O relógio usa referência do servidor. Rodadas vencidas são processadas na próxima requisição; não dependem de cron.

A interface permite até 40 participantes por sala. A integração local foi verificada com 30 sessões concorrentes. Isso **não é uma medição de capacidade em produção**: a latência, o pool e os custos do banco devem ser observados na implantação real.

## Chat e privacidade

- Chat isolado por sala, mensagens de até 300 caracteres e histórico das 100 mensagens mais recentes (incluindo avisos).
- O professor pode silenciar ou remover participantes e exportar o relatório.
- Identificação por apelido e credencial aleatória de sessão; não há cadastro, e-mail nem verificação de identidade. O código permite entrar enquanto a sala está aberta: compartilhe apenas com a turma.
- Credenciais são guardadas no navegador e somente seus hashes entram no banco. Gabaritos não são enviados no estado público antes da resposta.
- Salas ficam inacessíveis após 24 horas. No PostgreSQL, registros vencidos são excluídos ao criar outra sala; não há garantia de exclusão física exata em 24 horas. Para retenção estrita, agende a limpeza administrativa do banco. No modo local, remova os arquivos de teste de `.data/` quando não forem necessários.
- Professores devem orientar alunos a usar apelidos e evitar dados pessoais no chat. A chave do professor não é um sistema de contas institucionais; SSO e recuperação de sessões podem ser acrescentados depois.

## Verificar

```sh
npm test
npm run typecheck
npm run build
```

Com o servidor em execução:

```sh
node tests/integration.mjs
```

A integração cria uma sala de teste e 30 participantes, testa autorização do professor, entrada simultânea, distribuição de rotas, respostas concorrentes, chat, moderação e relatório. Para outro endereço use `TEST_BASE_URL`; se a chave estiver configurada use `TEST_TEACHER_KEY`. Execute apenas no ambiente de teste autorizado, pois o teste grava dados.

## Organização

- `lib/engine.ts`: regras, sorteios e transições de rodada no servidor.
- `lib/challenges.ts`: banco de desafios e explicações.
- `lib/store.ts`: PostgreSQL transacional e armazenamento local de desenvolvimento.
- `app/api/game/route.ts`: API validada, autenticação de sessão e limites de requisição.
- `components/`: interface do tabuleiro, desafios e salas.
- `public/`: ilustrações fornecidas para este projeto; preserve os direitos dos autores.
- `.github/workflows/check.yml`: testes e build para alterações no GitHub.

Os desenhos foram reaproveitados das referências fornecidas. A identidade visual do aplicativo usa tons espaciais escuros, verde, lilás e amarelo. Esta versão é um piloto funcional para validação pedagógica; publicação e testes com o banco hospedado dependem da configuração das contas e variáveis acima.
