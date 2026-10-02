import { Challenge,Curriculum,Topic } from './types';
const contentNames=['HTML semântico','CSS e layout','JavaScript','HTTP e APIs','Acessibilidade'];
const slots=['fundamentos','encapsulamento','construtores','relacoes','heranca'] as Topic[];
export const WEB_CURRICULUM:Curriculum={subject:'Programação Web',topics:Object.fromEntries(slots.map((t,i)=>[t,{name:contentNames[i],station:'Estação '+contentNames[i],badge:['Cristal do HTML','Gota do CSS','Engrenagem JavaScript','Elos das APIs','Estrela acessível'][i]}])) as Curriculum['topics']};
export const WEB_CHALLENGES:Challenge[]=[
  {
    "id": "web_fundamentos_0",
    "topic": "fundamentos",
    "kind": "quiz",
    "title": "HTML semântico",
    "prompt": "Em HTML, qual elemento identifica semanticamente uma região com os links principais de navegação?",
    "options": [
      "<nav>",
      "<section>",
      "<span>",
      "<main>"
    ],
    "answer": [
      0
    ],
    "explanation": "nav identifica uma região de navegação.",
    "enabled": true
  },
  {
    "id": "web_fundamentos_1",
    "topic": "fundamentos",
    "kind": "quiz",
    "title": "HTML semântico",
    "prompt": "Em HTML, como associar explicitamente um label a um campo de formulário para que o rótulo identifique esse controle?",
    "options": [
      "Usar label com for igual ao id do campo",
      "Usar apenas um placeholder",
      "Colocar o texto em uma div sem associação",
      "Dar ao label a mesma classe CSS do campo"
    ],
    "answer": [
      0
    ],
    "explanation": "O atributo for do label aponta para o id do controle.",
    "enabled": true
  },
  {
    "id": "web_fundamentos_2",
    "topic": "fundamentos",
    "kind": "quiz",
    "title": "HTML semântico",
    "prompt": "Dentro de um formulário HTML, qual elemento envia o formulário com comportamento nativo de botão?",
    "options": [
      "<button type=\"submit\">",
      "<div onclick=\"enviar()\">",
      "<span>Enviar</span>",
      "<button type=\"button\">"
    ],
    "answer": [
      0
    ],
    "explanation": "Um botão de envio tem semântica e comportamento nativos.",
    "enabled": true
  },
  {
    "id": "web_fundamentos_3",
    "topic": "fundamentos",
    "kind": "quiz",
    "title": "HTML semântico",
    "prompt": "No elemento img de uma imagem informativa, qual atributo deve descrever a informação transmitida pela imagem?",
    "options": [
      "alt",
      "title",
      "href",
      "src"
    ],
    "answer": [
      0
    ],
    "explanation": "alt descreve a informação da imagem para tecnologias assistivas.",
    "enabled": true
  },
  {
    "id": "web_fundamentos_4",
    "topic": "fundamentos",
    "kind": "quiz",
    "title": "HTML semântico",
    "prompt": "Em HTML, qual elemento identifica o conteúdo central e específico da página, separado da navegação e do rodapé?",
    "options": [
      "<main>",
      "<aside>",
      "<footer>",
      "<nav>"
    ],
    "answer": [
      0
    ],
    "explanation": "main identifica o conteúdo central da página.",
    "enabled": true
  },
  {
    "id": "web_encapsulamento_0",
    "topic": "encapsulamento",
    "kind": "quiz",
    "title": "CSS e layout",
    "prompt": "Em CSS, qual contexto de layout é criado ao aplicar display: flex a um elemento?",
    "options": [
      "Um contexto de layout flexível",
      "Uma requisição HTTP",
      "Um arquivo JavaScript",
      "Um contexto de layout em grade (grid)"
    ],
    "answer": [
      0
    ],
    "explanation": "Flexbox organiza os filhos ao longo de um eixo principal.",
    "enabled": true
  },
  {
    "id": "web_encapsulamento_1",
    "topic": "encapsulamento",
    "kind": "quiz",
    "title": "CSS e layout",
    "prompt": "Em CSS, qual propriedade controla a distância entre o conteúdo de uma caixa e sua borda?",
    "options": [
      "padding",
      "margin",
      "gap",
      "border-width"
    ],
    "answer": [
      0
    ],
    "explanation": "padding controla a distância entre conteúdo e borda.",
    "enabled": true
  },
  {
    "id": "web_encapsulamento_2",
    "topic": "encapsulamento",
    "kind": "quiz",
    "title": "CSS e layout",
    "prompt": "Em CSS, qual seletor de classe seleciona elementos que possuem a classe card?",
    "options": [
      ".card",
      "#card",
      "card()",
      "card"
    ],
    "answer": [
      0
    ],
    "explanation": "O ponto identifica um seletor de classe.",
    "enabled": true
  },
  {
    "id": "web_encapsulamento_3",
    "topic": "encapsulamento",
    "kind": "quiz",
    "title": "CSS e layout",
    "prompt": "Em CSS, para que serve uma media query como @media (max-width: 600px)?",
    "options": [
      "Aplicar estilos conforme condições como largura da tela",
      "Consultar o banco de dados",
      "Executar uma função JavaScript",
      "Alterar automaticamente o conteúdo textual do HTML"
    ],
    "answer": [
      0
    ],
    "explanation": "Media queries adaptam estilos a características da mídia ou viewport.",
    "enabled": true
  },
  {
    "id": "web_encapsulamento_4",
    "topic": "encapsulamento",
    "kind": "quiz",
    "title": "CSS e layout",
    "prompt": "Uma caixa CSS tem width: 200px, padding e bordas. Qual regra inclui padding e bordas nos 200px declarados?",
    "options": [
      "box-sizing: border-box",
      "position: fixed",
      "overflow: visible",
      "box-sizing: content-box"
    ],
    "answer": [
      0
    ],
    "explanation": "border-box inclui bordas e padding nas dimensões declaradas.",
    "enabled": true
  },
  {
    "id": "web_construtores_0",
    "topic": "construtores",
    "kind": "quiz",
    "title": "JavaScript",
    "prompt": "Em JavaScript no navegador, qual método registra uma função para ser chamada quando um elemento recebe um evento?",
    "options": [
      "addEventListener",
      "querySelectorAll",
      "JSON.parse",
      "removeEventListener"
    ],
    "answer": [
      0
    ],
    "explanation": "addEventListener associa uma função a um evento do elemento.",
    "enabled": true
  },
  {
    "id": "web_construtores_1",
    "topic": "construtores",
    "kind": "quiz",
    "title": "JavaScript",
    "prompt": "Em JavaScript, qual método interpreta uma string com JSON válido e retorna o valor correspondente?",
    "options": [
      "JSON.parse",
      "JSON.stringify",
      "Array.join",
      "String.trim"
    ],
    "answer": [
      0
    ],
    "explanation": "JSON.parse interpreta um texto JSON válido.",
    "enabled": true
  },
  {
    "id": "web_construtores_2",
    "topic": "construtores",
    "kind": "quiz",
    "title": "JavaScript",
    "prompt": "Dentro de uma função async, o que acontece ao executar await sobre uma promessa ainda pendente?",
    "options": [
      "Suspende apenas a continuação dessa função até a promessa ser resolvida ou rejeitada",
      "Executa a função duas vezes",
      "Transforma todo erro em sucesso",
      "Bloqueia toda a thread do navegador até a promessa terminar"
    ],
    "answer": [
      0
    ],
    "explanation": "await suspende a função async até que a promessa seja resolvida ou rejeitada.",
    "enabled": true
  },
  {
    "id": "web_construtores_3",
    "topic": "construtores",
    "kind": "quiz",
    "title": "JavaScript",
    "prompt": "Em JavaScript, qual operador verifica a igualdade estrita de dois valores, sem conversão implícita de tipos?",
    "options": [
      "===",
      "==",
      "=",
      "!="
    ],
    "answer": [
      0
    ],
    "explanation": "O operador === exige igualdade de tipo e valor para valores primitivos.",
    "enabled": true
  },
  {
    "id": "web_construtores_4",
    "topic": "construtores",
    "kind": "quiz",
    "title": "JavaScript",
    "prompt": "Em JavaScript, qual é o resultado de chamar map com uma função de transformação em um array de números?",
    "options": [
      "Um novo array com o resultado da função aplicada a cada elemento",
      "Apenas o primeiro elemento",
      "Sempre uma string",
      "O próprio array, com seus elementos substituídos automaticamente"
    ],
    "answer": [
      0
    ],
    "explanation": "map transforma cada elemento e devolve um novo array.",
    "enabled": true
  },
  {
    "id": "web_relacoes_0",
    "topic": "relacoes",
    "kind": "quiz",
    "title": "HTTP e APIs",
    "prompt": "Em HTTP, qual método solicita a representação de um recurso sem ter como objetivo modificar seu estado?",
    "options": [
      "GET",
      "POST",
      "DELETE",
      "PATCH"
    ],
    "answer": [
      0
    ],
    "explanation": "GET solicita uma representação do recurso.",
    "enabled": true
  },
  {
    "id": "web_relacoes_1",
    "topic": "relacoes",
    "kind": "quiz",
    "title": "HTTP e APIs",
    "prompt": "Ao solicitar uma página ou recurso, qual é o significado do status HTTP 404?",
    "options": [
      "O recurso solicitado não foi encontrado",
      "A requisição sempre teve sucesso",
      "O servidor pediu pagamento",
      "O cliente não está autenticado (401)"
    ],
    "answer": [
      0
    ],
    "explanation": "404 indica que o servidor não encontrou o recurso solicitado.",
    "enabled": true
  },
  {
    "id": "web_relacoes_2",
    "topic": "relacoes",
    "kind": "quiz",
    "title": "HTTP e APIs",
    "prompt": "Uma requisição HTTP envia um corpo em JSON. Qual cabeçalho informa ao servidor o tipo de mídia desse corpo?",
    "options": [
      "Content-Type: application/json",
      "Accept-Language: pt-BR",
      "Cache-Control: no-store",
      "Accept: application/json"
    ],
    "answer": [
      0
    ],
    "explanation": "Content-Type descreve o tipo de mídia do corpo da mensagem.",
    "enabled": true
  },
  {
    "id": "web_relacoes_3",
    "topic": "relacoes",
    "kind": "quiz",
    "title": "HTTP e APIs",
    "prompt": "Depois de fetch retornar um objeto Response, o que response.json() retorna antes de usar await ou then?",
    "options": [
      "Uma promessa para o valor obtido ao interpretar o corpo como JSON",
      "Um elemento HTML",
      "O código-fonte do servidor",
      "O número do status HTTP, como 200"
    ],
    "answer": [
      0
    ],
    "explanation": "O corpo é lido de forma assíncrona e interpretado como JSON.",
    "enabled": true
  },
  {
    "id": "web_relacoes_4",
    "topic": "relacoes",
    "kind": "quiz",
    "title": "HTTP e APIs",
    "prompt": "Uma aplicação permite editar dados de uma turma. Onde deve ser verificado se o usuário tem permissão para cada alteração?",
    "options": [
      "No servidor em cada operação protegida",
      "Somente no botão da interface",
      "Somente no CSS",
      "Somente em uma variável do localStorage do navegador"
    ],
    "answer": [
      0
    ],
    "explanation": "Controles de interface não substituem a autorização no servidor.",
    "enabled": true
  },
  {
    "id": "web_heranca_0",
    "topic": "heranca",
    "kind": "quiz",
    "title": "Acessibilidade",
    "prompt": "Qual prática ajuda uma pessoa a operar links, botões e campos da página usando apenas o teclado?",
    "options": [
      "Usar controles semânticos e navegação por teclado",
      "Remover todos os estados de foco",
      "Usar somente eventos de mouse",
      "Usar apenas divs com onclick, sem suporte ao teclado"
    ],
    "answer": [
      0
    ],
    "explanation": "Controles nativos e foco visível favorecem o uso por teclado.",
    "enabled": true
  },
  {
    "id": "web_heranca_1",
    "topic": "heranca",
    "kind": "quiz",
    "title": "Acessibilidade",
    "prompt": "Uma imagem em HTML é apenas decorativa e não transmite informação. Qual valor de alt permite que o leitor de tela a ignore?",
    "options": [
      "Usar alt=\"\"",
      "Repetir o nome do arquivo no alt",
      "Remover todas as imagens informativas",
      "Usar alt=\"imagem\" em todas as imagens decorativas"
    ],
    "answer": [
      0
    ],
    "explanation": "Um alt vazio permite que a imagem decorativa seja ignorada pelo leitor de tela.",
    "enabled": true
  },
  {
    "id": "web_heranca_2",
    "topic": "heranca",
    "kind": "quiz",
    "title": "Acessibilidade",
    "prompt": "Um campo de formulário tem um erro de preenchimento. Qual solução comunica esse erro de forma acessível?",
    "options": [
      "Exibir uma mensagem textual associada ao campo",
      "Mudar somente a cor da borda",
      "Exibir somente um ícone sem descrição",
      "Mostrar apenas um alerta sonoro, sem mensagem textual"
    ],
    "answer": [
      0
    ],
    "explanation": "A mensagem precisa comunicar o erro e ser associada ao controle.",
    "enabled": true
  },
  {
    "id": "web_heranca_3",
    "topic": "heranca",
    "kind": "quiz",
    "title": "Acessibilidade",
    "prompt": "Ao navegar com a tecla Tab, por que botões, links e campos devem mostrar um indicador de foco visível?",
    "options": [
      "Para identificar qual controle receberá a ação do teclado",
      "Para impedir navegação por teclado",
      "Para esconder elementos",
      "Para informar que todos os campos já foram preenchidos"
    ],
    "answer": [
      0
    ],
    "explanation": "O indicador de foco orienta quem navega usando o teclado.",
    "enabled": true
  },
  {
    "id": "web_heranca_4",
    "topic": "heranca",
    "kind": "quiz",
    "title": "Acessibilidade",
    "prompt": "Em um documento HTML, qual atributo do elemento html informa o idioma principal do conteúdo às tecnologias assistivas?",
    "options": [
      "lang no elemento html",
      "charset no botão",
      "target no formulário",
      "dir no elemento html"
    ],
    "answer": [
      0
    ],
    "explanation": "O atributo lang ajuda tecnologias assistivas a interpretar o idioma.",
    "enabled": true
  }
];
