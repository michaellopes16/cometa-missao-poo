# Verificação da versão 1.4.0

Publicação de produção em 29/09/2026: https://cometa-missao-poo.vercel.app
Estado READY: dpl_7o9W5tY4c2zxAA5752LqPWwDvAq9.
Next.js 16.3.6, Node.js 24, PostgreSQL Neon e função em São Paulo (gru1).

## Regras e segurança

39 testes passaram: 9 arenas, 7 questões, 9 estações/rotas, 11 motor, 3 configuração.
Typecheck, build local e build da Vercel passaram.

- 40 jogadores geram oito arenas de cinco, todas com o mesmo código de turma.
- Um jogador ativo por arena; concluir movimento/carta/bonus libera o próximo.
- Relógios, rodadas e encerramento independentes por arena.
- Ações fora da vez ou de um turno antigo rejeitadas no servidor.
- Remover o jogador atual libera a fila; chegada tardia abre arena de espera.
- Alunos veem somente o próprio grupo e chat. Relatório e banco são exclusivos do dono.
- 86 questões válidas, com os quatro formatos em cada conteúdo.
- CRUD, ativação, importação e adaptação de disciplina validados e isolados por sala.
- Cartas atribuídas mantêm gabarito após edição/exclusão do banco.
- A última questão ativa de um conteúdo em jogo não pode ser removida.
- As 45 casas de estação (3 rotas × 5 estações × 3 casas) e a coleção obrigatória continuam verificadas.
- Dado/bonus param na estação pendente; erro bloqueia a passagem e exige retorno.
- Migração de salas anteriores preserva posição e insígnias, reiniciando o turno pendente.

## Integração publicada

Teste com 40 sessões fictícias passou: oito arenas, fila exclusiva, bloqueio de ações desatualizadas, concorrência de respostas, ocultação do gabarito, chat por arena, moderação, banco do dono, importação de Matemática e relatório da turma.

Partida completa publicada: erro intencional na estação, bloqueio do dado, retorno por atalho e nova carta; cinco insígnias e chegada à base em oito rodadas, um atalho, 47 ações. Vitória confirmada. Teste local equivalente: dez rodadas, dois atalhos, 57 ações.

O painel do professor renderizou oito arenas; o editor renderizou as 86 questões e seus controles de gestão. A autorização e as operações desses controles foram verificadas pela API. Não houve entrada automatizada de chave de professor no navegador.

Navegador na publicação: décimo jogador entrou na arena 2 com cinco membros; fila exibiu quinto lugar, quatro pessoas antes e dado indisponível. Ao avançar os quatro turnos de teste, a tela exibiu sua vez e liberou o dado.

Registros de execução: nenhum erro de aplicação encontrado; somente aviso do driver PostgreSQL sobre nomenclatura sslmode. A validação estrita de certificado foi mantida.

As credenciais, sessões fictícias, banco local, dependências e saída de build não acompanham os arquivos de entrega. O teste funcional não é medição de capacidade, latência ou custos de uma turma real.
