# Verificação da versão 1.3.0

Publicação de produção em 29/09/2026: https://cometa-missao-poo.vercel.app
Estado confirmado READY. Next.js, PostgreSQL Neon e função em São Paulo (gru1).

## Regras e segurança

23 testes passaram (9 de estações/rotas, 11 do motor, 3 de configuração).
- Três rotas independentes com 30 casas e acessos próprios às cinco estações.
- Distribuição distinta de impulsos/meteoros e cartas por rota.
- Todas as 45 casas de estação (3 rotas × 5 estações × 3 casas) concedem somente sua própria insígnia após puxar e acertar.
- Dado e bônus param na primeira estação pendente.
- Erro/tempo esgotado recua ao acesso, bloqueia dado e exige retorno por atalho; acerto libera passagem.
- Erro em cada entroncamento e cada rota força desvio validado, preservando coleção.
- Sem acesso antecipado por atalho, insígnia duplicada ou vitória sem coleção completa e chegada.
- Chave de professor validada tanto localmente quanto na Vercel; origem, tokens, moderação e respostas concorrentes protegidos.

Typecheck e build de produção passaram. A mesma compilação também passou na Vercel.

## Verificação da versão publicada

- Teste com 30 sessões fictícias: balanceamento 10/10/10, autorização, ocultação do gabarito, resposta concorrente, chat, moderação e relatório passaram.
- Partida completa: erro intencional em estação, bloqueio do dado, retorno obrigatório e nova carta; coleção de cinco insígnias e chegada à base em 11 rodadas, 4 atalhos e 62 ações. Vitória confirmada.
- Navegador: sorteio destacado, três percursos separados, legenda específica, dado persistente, zoom e personagem arrastado da base para a casa 3; servidor aceitou o destino correto e liberou o deck da estação.
- Inventário renderizado abaixo do chat, com cinco fichas ilustradas da referência (cristal, gota, engrenagem, elos, estrela).
- Consulta de registros: somente aviso do driver PostgreSQL sobre nomenclatura de sslmode; sem falha de aplicação encontrada. A validação estrita de certificados foi preservada.

A pasta docs guarda o registro visual da publicação. As credenciais, sessões de QA, banco local e dependências não acompanham o ZIP.
