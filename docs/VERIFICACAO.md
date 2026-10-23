# Verificação da BETA 1.8.0-beta.1 · POO e edição física

Verificação em 22/10/2026 (horário de Brasília).

- 90 testes automatizados aprovados. O novo conjunto adiciona 40 questões (10 por assunto), com múltipla escolha, ordenação, associação e identificação de erro. São 126 questões de POO e 25 de Web, todas com conteúdo nos quatro idiomas.
- Seleção de assuntos validada: apenas Interfaces produz dez cartas elegíveis e exige somente a estação de Herança. Final + static produz vinte cartas elegíveis e exige somente Fundamentos. Cinquenta sorteios de estações nas três rotas não atribuíram cartas fora da seleção; os gabaritos continuam ocultos aos alunos antes da resposta.
- CRUD protege a última carta elegível dos temas ativos; banco e disciplina de outra área mantêm seus próprios nomes. Migração de POO preserva edições/desativações e não repõe cartas novas que o professor excluiu depois da expansão.
- TypeScript e build de produção aprovados. Quatro suítes de integração HTTP local aprovadas: 40 alunos / oito arenas; conta, recuperação e disciplinas; idiomas; seleção de assuntos em criação legada e pela conta do professor.
- Marca, favicon PNG/ICO, ícone Apple e manifesto integrados. O cabeçalho usa PNG de 192 px para evitar baixar o original de impressão.
- Kit físico em português: A1 PDF/SVG, PNG 9934 × 7016 a 300 dpi, mosaico de nove A4 (95% de A1), quatro baralhos com frente/verso (57 conceitos, 23 ordenações, 23 associações, 23 bugs), manual, gabarito separado, peões, insígnias, passaportes e identidade visual.
- Revisão visual dos quatro baralhos, incluindo as cartas novas; frentes e versos usam os mesmos IDs e as colunas do verso são espelhadas para duplex pela borda longa. Os rótulos das estações no tabuleiro foram posicionados fora das casas e dos caminhos. A escala de impressão e a adaptação do cronômetro físico estão explicadas no manual.
- Arquivos do kit gerados das mesmas questões, coordenadas e efeitos do aplicativo. Nenhuma conta de professor, sessão ou credencial foi incluída. O ensaio de impressão em papel/dispositivo físico fica a cargo do usuário.

## Histórico de verificações anteriores

# Verificação da BETA 1.7.5-beta.1 · Timeout e questões

Verificação em 02/10/2026 (UTC), após os primeiros feedbacks de uso. Fluxo verificado: participante conectado → consulta ao prazo do servidor → transação da sala → próximo jogador da mesma arena → interface atualizada.

- 84 testes automatizados aprovados, incluindo consulta exclusiva do próximo jogador, persistência da passagem de turno após uma requisição tardia (409), lançamento, arraste, deck, pergunta e revisão entre rodadas.
- Timeout após acerto conclui o movimento sem reavaliar a resposta. Timeout sem resposta não concede insígnia. As oito arenas avançam independentemente; uma segunda consulta não passa dois turnos.
- 111 questões iniciais válidas nos quatro idiomas; todas as questões de escolha única têm quatro opções distintas e um gabarito. 62 questões revisadas. Ordenação e associação conservam sua estrutura.
- Migração de modelos não editados preserva questões personalizadas, traduções do professor, desativação, exclusão, progresso e cartas atribuídas. A revisão da disciplina avança uma única vez.
- TypeScript e build de produção aprovados.
- Integração HTTP local aprovada: 40 alunos em oito arenas, concorrência, moderação, permissões do banco, cadastro/login/recuperação, persistência e reutilização de disciplinas e tradução das cartas.

## Confirmação na publicação de produção

- Código publicado por Git: commit `094f0abaee3a74ee66e7a33555cb4617e545e475`; [CI 36950233995](https://github.com/michaellopes16/cometa-missao-poo/actions/runs/36950233995) concluída com sucesso.
- Vercel: `dpl_BM6jypyhzR9nWUam2EtycFNjWQWg`, `READY`, alias https://cometa-missao-poo.vercel.app/. A atualização de main disparou a publicação automaticamente.
- Sala fictícia com dois participantes e prazo real de 30 segundos: o primeiro jogador não manteve uma aba aberta nem lançou o dado. A aba do segundo consultou a sala e recebeu automaticamente a vez, mostrando “É sua vez de jogar!” e liberando “Lançar dado”, com registro de timeout no chat.
- Uma tentativa atrasada recebeu 409; as consultas seguintes conservaram o avanço da fila. O banco POO publicado apresentou quatro opções em escolha única e versões completas em inglês, espanhol e italiano.
- Nenhum erro da aplicação apareceu na verificação visual; as mensagens capturadas de erro pertenciam à extensão do navegador. A sala fictícia foi encerrada pelo host após a checagem.

![O segundo jogador recebe a vez automaticamente, com o timeout do primeiro registrado no chat. Sala fictícia de QA na Vercel.](figures/beta-1.7.5-timeout.jpg)

## Histórico de verificações anteriores

# Verificação da BETA 1.7.4-beta.1 · Mapa imersivo

Verificação em 30/09/2026. A ampliação agora pertence somente à cena do mapa; o botão está no cabeçalho do próprio tabuleiro. O alvo de tela cheia contém o SVG, zoom/pan, controles da jogada e música. O restante da aplicação permanece fora desse alvo. Em navegadores sem a API nativa, a cena ocupa a área útil da janela; o fundo fica inerte e sua rolagem é restaurada ao sair.

O painel sobre a cena contém dado, confirmação do movimento, deck, questões/minijogos e feedback. Recolher controles libera o cenário; abrir recupera o mesmo componente, e uma nova etapa reabre automaticamente o painel. A seleção da resposta e o áudio não são recriados ao alternar a ampliação. A câmera usa a proporção real da cena e possui modos para preencher a tela ou mostrar todas as rotas, sem deformar o mapa.

74 testes, typecheck e build passaram. Os quatro novos testes verificam câmera em proporções de celular vertical/horizontal, desktop e quadrada; visão de todas as estações/base; limites de zoom/origem; e localização dos controles e da fila. Layout e gestos de dispositivos móveis físicos não foram testados.

## Publicação automática e jogabilidade confirmadas

- GitHub: commit `2b80a0bc9b26dfbbf65bf14ff86e76010b564cd4`; [CI 36803046915](https://github.com/michaellopes16/cometa-missao-poo/actions/runs/36803046915) concluída com sucesso.
- Vercel: `dpl_3yGfqjNBNDSq4jZM7NcLEq9byn4c`, `READY`, produção por Git com esse commit e alias https://cometa-missao-poo.vercel.app/. O commit em main foi suficiente para disparar e publicar a atualização; não houve upload manual adicional.
- Navegador: tanto a cena quanto o SVG mediram exatamente 1363 × 936 px, cobrindo toda a janela. Cabeçalho, chat e classificação ficaram fora do modo ampliado. O navegador utilizado ativou o fallback imersivo.
- Em sala fictícia de QA, o aluno lançou o dado na cena, recolheu o painel e arrastou o avatar da base para a casa 4 iluminada. O servidor aceitou o destino e o deck reapareceu automaticamente. A carta foi puxada e respondida dentro do painel sobre o mapa, concedendo a insígnia e um avanço de duas casas, confirmado pelo botão. O turno terminou normalmente.
- A seleção C/4 permaneceu após recolher/abrir controles e sair/entrar na ampliação. A música seguiu tocando nessas transições. Mapa todo exibiu todas as rotas e estações; Esc restaurou a interface e removeu o bloqueio do fundo. A sala de QA foi encerrada após a verificação.

![Mapa ocupando a janela, com avatar, dado e deck sobre a cena publicada. Sala fictícia de QA.](figures/beta-1.7.4-mapa-ampliado.jpg)

## Verificação anterior preservada

# Verificação da BETA 1.7.3-beta.1 · Tela cheia e trilha

Verificação em 30/09/2026. A interface da sala ganhou Tela cheia/Sair da tela cheia e fallback imersivo quando a API nativa não estiver disponível. O mesmo componente de jogo permanece montado, preservando turno, carta e seleção da resposta. No celular (até 760 px), fila e ação atual vêm antes do mapa, com controles de toque de pelo menos 44 px e confirmação de resposta acessível durante a rolagem. O mapa conserva zoom, pinça, arraste e confirmação de destino validado pelo servidor.

Foram adicionados três MP3 instrumentais originais, sintetizados sem amostras externas: Órbita feliz (34 s), Corrida das estrelas (31 s) e Festa do cometa (32 s), em estéreo a 44,1 kHz e 96 kbps. A playlist embaralha cada ciclo, visita todas as faixas e não repete a música na virada do ciclo. Som inicia por toque, volume e ativação são individuais e persistidos, a página oculta pausa o áudio e a saída libera o elemento de mídia. As faixas só são solicitadas após ativar o som.

70 testes, typecheck e build de produção passaram. Os novos testes cobrem ciclos aleatórios, limite e corrupção das preferências de volume, presença dos MP3 no projeto e controles traduzidos nos quatro idiomas. O FFprobe confirmou formato, duração, canais e taxa de amostragem dos três arquivos. A revisão React verificou referências estáveis, limpeza de listeners/áudio, proteção contra promessas antigas de reprodução e preservação da seleção da carta.

## Publicação e fluxo no navegador

- GitHub: commit `56bd97521cea85f59171dd256cd8099cb8e4f44a`; [CI 36800748692](https://github.com/michaellopes16/cometa-missao-poo/actions/runs/36800748692) concluída com sucesso.
- Vercel: `dpl_CvBpc87tEM2H8DvT91JpgfeV6SXn`, `READY`, produção por Git com o mesmo commit; alias https://cometa-missao-poo.vercel.app/ confirmado.
- Em uma sala fictícia de QA, o navegador entrou no modo imersivo, lançou o dado, confirmou a casa, puxou a carta, selecionou a alternativa e entrou/saiu do modo imersivo sem perder a seleção. A resposta foi aceita, a insígnia concedida e o movimento de bônus confirmado, encerrando o turno.
- O elemento de áudio apresentou reprodução real e avanço de tempo; foram observadas faixas diferentes por término automático e pelo botão Próxima música. Silenciar pausou a reprodução. O controle de volume exibiu 23% após ajuste por teclado. Após recarregar, o volume continuou em 23% e a preferência de mute foi preservada, com áudio pausado e sem solicitação de faixa.
- O navegador de teste utilizou o fallback imersivo. A tela cheia nativa e gestos em aparelhos físicos não foram verificados; o layout móvel foi revisado no código, sem anunciar teste em celular real.

![Carta selecionada e controles da trilha no modo imersivo publicado; sala fictícia de QA.](figures/beta-1.7.3-tela-cheia.jpg)

## Verificação anterior preservada

# Verificação da BETA 1.7.2-beta.1 · QR Code e projeção

Verificação em 30/09/2026. O painel de arenas do professor mostra o QR Code, código e link; o cabeçalho também oferece a tela de projeção `/convite?sala=CODIGO`. O QR Code é gerado localmente em SVG, com margem de quatro módulos e alto contraste. A projeção não consulta dados privados nem inicia partidas; o retorno recupera a sessão da mesma sala.

66 testes, typecheck e build de produção passaram. Os convites descartam parâmetros privados, usam o endereço atual (Vercel, localhost ou rede local) e aceitam somente códigos hexadecimais de oito caracteres. O convite para outra sala tem prioridade sobre uma sessão anterior. Novas instruções e avisos estão traduzidos nos quatro idiomas.

O SVG real do componente foi rasterizado e decodificado com um leitor independente nos tamanhos 184 e 400 pixels; ambos retornaram exatamente `https://cometa-missao-poo.vercel.app/?sala=A1B2C3D4`, sem tokens.

## Publicação e entrada por convite confirmadas

- GitHub: commit `7bb22dfe178148bb051d87787b765a8bff8ae9dd`; [CI 36793889880](https://github.com/michaellopes16/cometa-missao-poo/actions/runs/36793889880) concluída com sucesso.
- Vercel: `dpl_6pjMzxuhb5sRzE7tBrkP1zXzNCUS`, `READY`, produção por Git, commit `7bb22dfe178148bb051d87787b765a8bff8ae9dd`; alias https://cometa-missao-poo.vercel.app/ confirmado.
- A tela de projeção foi verificada no navegador nos quatro idiomas. Copiar código e copiar link exibiram confirmação. Nenhum erro da aplicação foi observado no console.
- O QR da captura real da tela publicada foi decodificado com um leitor independente e retornou exatamente o convite da sala fictícia de QA.
- No navegador, um aluno entrou em uma primeira sala. Ao abrir o convite de outra sala, recebeu o código correto preenchido e a mensagem de convite, mesmo com a sessão anterior salva. A nova entrada foi o sexto aluno, criando a arena 2 com o mesmo código de turma. O retorno da projeção preservou a sessão, a arena e o total de seis alunos; não iniciou partidas nem duplicou o aluno.

![Tela de projeção publicada, usando uma sala fictícia de QA.](figures/beta-1.7.2-qr-projecao.jpg)

## Verificação anterior preservada

# Verificação da BETA 1.7.1-beta.1 · Questões traduzidas

Verificação em 30/09/2026. As 111 questões iniciais (86 POO e 25 Web) têm título, enunciado, alternativas, itens de associação e explicação em português, inglês, espanhol e italiano. Código, identificadores e palavras-chave permanecem iguais. A prévia das questões no painel do professor também acompanha o idioma.

62 testes passaram; typecheck e build de produção passaram. A cobertura verifica as 111 questões em todos os idiomas, esquema válido, gabarito e quantidade de opções, código com indentação e duas chaves distintas, alternativas já embaralhadas de salas antigas, versões revisadas pelo professor, invalidação de versões desatualizadas e localização das estações/insígnias de Web.

A integração local de 40 alunos/oito arenas, contas e bancos persistentes passou, assim como a API nos quatro idiomas e a visão autorizada do banco legado com traduções. O build gerou 18 arquivos JavaScript para o navegador; a amostragem de três explicações exclusivas do catálogo de questões não encontrou essas explicações nos arquivos públicos.

O catálogo de conteúdo é importado somente no servidor. A seleção de versões do painel do professor utiliza os dados já autorizados da API. Questões inéditas exigem versões cadastradas; nenhuma tradução de texto arbitrário foi anunciada como disponível.

## Publicação confirmada em 30/09/2026

- GitHub: commit `14bc4bd6a4af3362aad855c9f03c205e16aaa446`; [CI 36789507471](https://github.com/michaellopes16/cometa-missao-poo/actions/runs/36789507471) concluída com sucesso.
- Vercel: `dpl_BpwVZusKS114tKRuQHeSdYcCZvMq`, estado `READY`, alvo `production`, origem `git`, commit `14bc4bd6a4af3362aad855c9f03c205e16aaa446`. Alias de produção confirmado: https://cometa-missao-poo.vercel.app/.
- O painel conectou o repositório GitHub já autorizado ao projeto existente; `main` agora é a branch de produção. O bloqueio da autorização da CLI foi resolvido para esta publicação usando o fluxo de deploy por Git do próprio painel.
- As três suítes de integração passaram no endereço de produção: 40 alunos em oito arenas, contas/bancos de disciplinas persistentes e API em quatro idiomas. A troca de idioma preserva carta, posição e turno; explicação e gabarito permanecem privados antes da resposta; o banco legado de 86 questões recebe as três traduções completas na visão autorizada do professor.
- Navegador: página inicial em português, inglês, espanhol e italiano; preferência italiana preservada após recarregar e ao abrir a página do professor. As mensagens de erro observadas no console pertenciam à extensão do navegador, não à aplicação.

![Interface italiana da BETA 1.7.1 no endereço de produção.](figures/beta-1.7.1-publicada.jpg)

## Verificação anterior preservada

# Verificação da BETA 1.7.0-beta.1 · Idiomas

Verificação em 30/09/2026. Interface em português, inglês, espanhol e italiano; preferência persistida e sincronizada entre abas do navegador. Versões opcionais das questões são cadastradas pelo professor, sem tradução automática dos bancos iniciais.

57 testes passaram, incluindo troca de idioma sem alterar atribuição, ordem das opções, gabarito, posição ou fila; validação de traduções; ausência de resposta/explicação privada antes da tentativa; recuo real e retorno por atalho em cada idioma. Typecheck e build de produção passaram. A integração local passou com 40 alunos/oito arenas, contas e persistência de disciplinas, além de requisições HTTP nos quatro idiomas para a mesma carta e feedback após responder.

As figuras metodológicas do fluxo geral e da arquitetura foram verificadas e adicionadas ao README em PNG, SVG e PDF vetoriais. Representam a BETA 1.6; os fluxos de jogo e infraestrutura continuam válidos na 1.7.

GitHub: código da BETA 1.7 no commit 6693d8fa4965fbeba13a79233794f067c4adec98. A execução 36778046605 confirmou testes e build com sucesso.

Publicação da 1.7 pendente de renovação da autenticação da CLI Vercel. A página de autorização manteve Allow Access desabilitado; o conector não disponibilizou a operação deploy_to_vercel. A consulta confirmou que a produção continua na BETA 1.6 (dpl_DShFNEbxCsrh3JNUkrQjY7MWLSmo). A interface publicada da 1.7 ainda precisa de verificação visual após o deploy.

## Verificação anterior preservada

# Verificação da BETA 1.6.0-beta.1 · Missão COMETA

Verificação local e da publicação em 30/09/2026.

Publicação de produção: https://cometa-missao-poo.vercel.app/.
Estado READY: dpl_DShFNEbxCsrh3JNUkrQjY7MWLSmo, commit c568993ecd3c45f95625851354abdb7528949fc8.

51 testes passaram, incluindo oito cenários de resultado: erro comum e resultado após confirmar a casa, erro em estação com recuo configurado em zero, mudança de rota na mesma casa, avanço limitado à chegada, acerto com insígnia, retorno por estação pendente após acerto, erro sem deslocamento e prazo esgotado. Typecheck e build local passaram.

A resposta registra origem, destino e rotas reais, sem alterar regras de avanço, recuo ou insígnias. O painel informa acerto, erro ou ausência de resposta no prazo, recebe foco uma vez ao responder e respeita a preferência de movimento reduzido. O resultado permanece visível durante e após a confirmação do movimento, até a próxima rodada ou carta.

Nome Missão COMETA no cabeçalho, deck, rodapé, conta do professor e metadados; páginas iniciais apresentam diferentes disciplinas e sinalizam BETA. Contas, salas, banco e endereço de publicação são preservados.

O teste de 40 alunos passou localmente e na publicação BETA: oito arenas, turnos exclusivos, concorrência, isolamento e metadados de movimento real antes e depois de confirmar a casa. A última alteração posterior nesse teste apenas distingue o texto “Movimento da resposta” do destino do dado.

O GitHub confirmou testes e build para o código final, execução 36666682823. A consulta dos registros da implantação final, nos 15 minutos da verificação, não encontrou respostas HTTP 5xx.

No navegador, uma sala fictícia de Matemática confirmou o erro com “Que pena, você errou!” e “Você vai precisar voltar 2 casas até o acesso da estação”, com explicação, destino e instrução do atalho. A recarga da página preservou o jogo e o retorno à estação funcionou. Evidência: [resultado de erro](beta-resultado-erro-20260930.jpg).

Após voltar por atalho e responder corretamente, o painel verde mostrou “Muito bem, você acertou!”, “Você vai avançar 1 casa” e a insígnia conquistada, mantendo resultado e recompensa identificados. Evidência: [resultado de acerto](beta-resultado-acerto-20260930.jpg).

## Verificações anteriores preservadas

# Verificação da versão 1.5.0

Publicação de produção em 30/09/2026: https://cometa-missao-poo.vercel.app
Estado READY: dpl_D6RhRg1CkYvYBjfV3QDqLjTpMMQ8.
Next.js 16.3.6, Node.js 24, PostgreSQL Neon e funções em São Paulo (gru1).

Verificação local e da publicação em 30/09/2026.

43 testes de regras, validação, estações, arenas, bancos e autenticação passaram. Typecheck e build de produção local passaram.

O teste de contas passou no servidor local e na publicação com PostgreSQL: cadastro com chave institucional, rejeição de cadastro não autorizado, login, cookie HttpOnly/SameSite, logout, recuperação com rotação do código e revogação de sessões, isolamento entre dois professores, biblioteca inicial POO (86) e Web (25), CRUD com revisão, importação de Matemática, reutilização em outra turma, cópia automática das edições em sala e vínculo de uma sala anterior com a sessão original do dono. As credenciais fictícias não acompanham o código.

O teste de 40 alunos passou no servidor local e na publicação: oito arenas, turno exclusivo, ações desatualizadas, respostas concorrentes, isolamento de chat, moderação, banco exclusivo do dono e relatório por arena.

O botão de exclusão recebeu texto rosa claro, fundo escuro e borda visível. A biblioteca não acompanha a expiração de 24 horas das salas. Questões copiadas para uma sala não mudam quando a disciplina é editada. A autorização e persistência são verificadas pela API; não foi digitada automaticamente uma chave institucional no navegador.

A migração acrescenta a tabela cometa_teachers e seu índice de sessões, sem excluir ou recriar tabelas existentes. As edições simultâneas de uma disciplina usam revisão, e gravações de conta/sala no PostgreSQL usam transações e bloqueio de linha.

## Navegador e registros da nova publicação

A central /professor carregou no navegador com Entrar, Criar conta e Recuperar, campos de e-mail e senha e controles legíveis. A prévia está em [cometa-professor-v1-5-20260930.jpg](cometa-professor-v1-5-20260930.jpg). As operações autenticadas e a persistência foram verificadas pela API com contas fictícias; não foi criada automaticamente uma conta de professor na interface.

A consulta de registros desta implantação durante os testes não encontrou respostas HTTP 5xx. As mensagens amostradas classificadas como erro pela plataforma eram avisos do driver pg sobre nomenclatura de sslmode em requisições HTTP 200. A validação estrita do certificado foi mantida.

O GitHub confirmou sucesso de testes e build para o commit a676502e7a852af87b45b67b1f197d3e89eedfc4, execução 36660311932.

## Verificação anterior preservada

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
