# Figuras metodológicas · Missão COMETA

Referência: BETA 1.6.0-beta.1, implementação de 30/09/2026. Textos em português; fundo branco; mesma identidade visual nas duas figuras. As ilustrações e conexões foram desenhadas especificamente para documentar a aplicação.

| Figura | PNG para visualização | SVG vetorial | PDF vetorial |
| --- | --- | --- | --- |
| Fluxo geral do jogo | [PNG](missao-cometa-fluxo-geral.png) | [SVG](missao-cometa-fluxo-geral.svg) | [PDF](missao-cometa-fluxo-geral.pdf) |
| Fluxo tecnológico da aplicação | [PNG](missao-cometa-fluxo-tecnologico.png) | [SVG](missao-cometa-fluxo-tecnologico.svg) | [PDF](missao-cometa-fluxo-tecnologico.pdf) |

Os PNGs têm 3600 × 2560 pixels e metadados de 300 dpi. SVG e PDF preservam a geometria vetorial. O SVG usa contornos de letras para manter o desenho em computadores sem a fonte original; o PDF incorpora as fontes e permite selecionar os textos. Para alterar o conteúdo, use o script fonte e regenere os arquivos. A figura pode ser redimensionada conforme o formato do periódico.

## Legendas sugeridas para artigo

**Figura 1 — Fluxo funcional da Missão COMETA.** O professor prepara um banco de questões por disciplina e cria uma sala com código compartilhado. Os alunos são distribuídos em arenas independentes de até cinco participantes; cada arena possui fila de turnos e sorteio equilibrado das rotas iniciais. O turno compreende movimento validado e interação com cartas de questões/minijogos ou efeitos da casa. A conquista de insígnias exige uma resposta correta em uma casa da estação correspondente, com retorno obrigatório quando a passagem estiver bloqueada. A primeira chegada à base com todas as insígnias dos temas ativos vence a arena; o professor acompanha os grupos e exporta acertos e tentativas por tema.

**Figura 2 — Arquitetura tecnológica da Missão COMETA.** A interface Next.js/React comunica-se por HTTPS/JSON com APIs executadas em funções Node.js na Vercel. As APIs autenticam e autorizam os participantes, validam as ações e utilizam o motor de jogo e os serviços de persistência. O PostgreSQL Neon armazena contas, bibliotecas de disciplinas, salas, arenas, progresso e limites de requisição. Transações e bloqueios de linha coordenam atualizações concorrentes; polling atualiza a visão autorizada de cada cliente. O GitHub mantém o código e a integração contínua verifica testes, tipos e build antes da publicação.

As figuras representam mecanismos da aplicação, sem afirmar eficácia, melhora de aprendizagem ou validação experimental. O número de insígnias depende dos temas ativos; cinco temas é a configuração inicial. A figura geral resume o percurso normal. Encerramento manual, limite de rodadas e prazo de turno continuam submetidos às regras descritas no README principal.

## Correspondência com a implementação

| Elemento | Fonte no repositório |
| --- | --- |
| Arenas, turnos, sorteio, movimento, respostas e vitória | `lib/engine.ts` |
| Casas, efeitos, entroncamentos e estações | `lib/stations.ts`, `lib/board.ts` |
| Conteúdo e biblioteca por disciplina | `lib/question-bank.ts`, `lib/teacher-store.ts` |
| APIs, validação, autorização e limites | `app/api/game/route.ts`, `app/api/teacher/route.ts` |
| Sessões e hashes de senha | `lib/teacher-auth.ts` |
| Transações, estado JSONB e alternativa local | `lib/store.ts`, `schema.sql` |
| Polling e interface | `components/Game.tsx`, `components/TeacherPortal.tsx` |
| Região de publicação e verificações | `vercel.json`, `.github/workflows/check.yml` |

## Reproduzir ou editar

Python 3, ReportLab, PyMuPDF e fontes DejaVu Sans. No ambiente original, as fontes estão em `/usr/share/fonts/truetype/dejavu`; em outro sistema, ajuste `FONT_DIR` no script.

```sh
python -m pip install reportlab pymupdf
python docs/figures/generate_figures.py
```

O script produz os seis arquivos finais, verifica a estrutura dos SVGs, exige uma página em cada PDF e confere a presença do título nos textos extraídos. O README principal usa os PNGs para exibição consistente no GitHub. A mudança é documental e não altera o jogo publicado.
