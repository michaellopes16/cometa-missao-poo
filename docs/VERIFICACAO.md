# Verificação da versão inicial

Resultados obtidos no ambiente local:

- Build de produção Next.js: aprovado.
- TypeScript: aprovado.
- Oito testes de regras: aprovados, incluindo classificação, limites de movimento, transição de rodada e moderação.
- API com 30 sessões concorrentes: aprovada. Entradas preservadas, três rotas equilibradas, ações de professor protegidas, resposta concorrente aplicada uma única vez, chat propagado entre sessões, silenciamento e relatório verificados.
- Navegador Chromium com contextos independentes: criação de sala pelo professor, entrada de aluna, início de partida, lançamento de dado e chat entre participantes verificados. Sem erro JavaScript capturado.
- Chat móvel em 390 × 844 pixels: sem transbordamento horizontal. Capturas incluídas nesta pasta.

O teste de concorrência usou o armazenamento local. O caminho PostgreSQL está implementado com transações e bloqueio de linha, mas ainda não foi exercitado contra um banco hospedado. A publicação GitHub/Vercel permanece pendente de acesso às contas e configuração do banco. Não há URL pública desta versão neste pacote.
