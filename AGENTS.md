# AGENTS — Regras para o agente de código

> **Estado:** v0.1, à espera de aprovação
> Regras **obrigatórias** para qualquer agente de código (e pessoa) que trabalhe neste repositório, durante todo o desenvolvimento.
> Fontes de verdade, por ordem: `PRD.md` → `DESIGN.md` → `ARCHITECTURE.md` → `DATABASE.md` → `API.md` → este ficheiro. O plano de trabalho está em `IMPLEMENTATION_PLAN.md`.

---

## 0. As 10 regras que nunca se quebram

1. **Ler antes de mudar.** Antes de alterar um ficheiro, ler esse ficheiro, os que o usam e os documentos da área. Nunca editar código que não se leu.
2. **Seguir os documentos.** Não inventar funcionalidades, rotas, campos, coleções, páginas ou dependências que os documentos não prevejam. Se faltar algo, parar e perguntar.
3. **Mudanças focadas.** Fazer só o que a tarefa pede. Nada de reescritas, renomeações ou "limpezas" fora do âmbito.
4. **Reutilizar.** Procurar primeiro um componente, utilitário, serviço ou padrão existente. Só criar um novo se não existir.
5. **Segredos fora do código.** Nunca escrever segredos, chaves, tokens, cadeias de ligação ou dados pessoais reais em código, testes, documentos, commits, registos ou mensagens.
6. **Autorização no servidor.** Toda a verificação de sessão, papel e posse é feita na API. O front-end nunca é a barreira de segurança.
7. **Validar tudo o que entra.** Todo o input da API passa por um esquema Zod `strict`.
8. **Testar o que se muda.** Código novo ou alterado tem testes; nenhum teste é apagado, desativado ou enfraquecido para "ficar verde".
9. **Não declarar sem verificar.** Só dizer que algo funciona depois de correr os testes, o lint e, quando for interface, de abrir a página.
10. **Perguntar quando há dúvida bloqueante.** Não mudar requisitos em silêncio. Assinalar a contradição e propor a alteração do documento.

---

## 1. Antes de começar uma tarefa

1. Ler a tarefa em `IMPLEMENTATION_PLAN.md` e os requisitos citados (IDs do PRD: `RF-…`, `US-…`, `J…`).
2. Ler as secções relevantes do `DESIGN.md`, `ARCHITECTURE.md`, `DATABASE.md` e `API.md`.
3. Inspecionar o código existente: estrutura de pastas, módulos vizinhos, componentes base, utilitários, testes semelhantes.
4. Escrever um plano curto (ficheiros a alterar/criar, testes) antes de editar.
5. Se a tarefa exigir algo que os documentos não cobrem (nova dependência, novo campo, nova rota, mudança de fluxo): **parar e pedir aprovação**, propondo a alteração exata ao documento.

---

## 2. Qualidade de código e nomes

### 2.1 Língua
- **Código em português** (variáveis, funções, ficheiros, rotas, campos), sem acentos nem cedilhas nos identificadores: `criarPedido`, `precoKz`, `inscricoes`. Termos técnicos consagrados ficam em inglês quando não há tradução natural (`slug`, `token`, `middleware`, `store`).
- **Comentários, mensagens de commit, documentação e textos da interface em português.** A interface trata o utilizador por **"você"**.

### 2.2 Convenções
| Elemento | Convenção | Exemplo |
|----------|-----------|---------|
| Variáveis e funções | `camelCase`, verbos para funções | `calcularPercentagem`, `pedidoPendente` |
| Componentes Vue | `PascalCase`, ficheiro `.vue` com o mesmo nome | `CartaoCurso.vue`, `CrachaData.vue` |
| Páginas Vue | `Pagina` + nome | `PaginaCurso.vue`, `PaginaAdminPedidos.vue` |
| Composables | `use` + nome | `useArranqueFrio` |
| Ficheiros JS | `kebab-case` ou nome curto em minúsculas | `cliente.js`, `gerar-paginas-partilha.js` |
| Constantes | `MAIUSCULAS_COM_TRACO` | `LIMITE_MAXIMO_PAGINA` |
| Classes CSS | `kebab-case` com prefixo do componente | `.cartao-curso__titulo` (BEM leve) |
| Rotas da API | minúsculas com hífen | `/api/eu/palavra-passe` |
| Coleções / campos | conforme `DATABASE.md` | `pedidos.valorKz` |
| Códigos de erro | `MAIUSCULAS_COM_TRACO`, conforme `API.md` 1.4 | `SESSAO_ESGOTADA` |

### 2.3 Estilo
- ES Modules em todo o lado (`import`/`export`), `const` por omissão, `let` só quando reatribuído, nunca `var`.
- `async`/`await`; nunca misturar com `.then()` na mesma função.
- Funções curtas com uma responsabilidade; ficheiros com mais de ~300 linhas são sinal para dividir **se a tarefa o justificar**.
- Sem números mágicos: limites e tamanhos vêm de constantes partilhadas ou dos esquemas.
- Comentários explicam **porquê**, não o quê. Nada de código comentado, `console.log` de depuração ou `TODO` sem referência a uma tarefa.
- Formatação: Prettier (configuração do repositório). Lint: ESLint sem avisos. Não desativar regras com comentários sem uma justificação escrita na mesma linha.

---

## 3. Estrutura do projeto

- A estrutura de pastas é a do `ARCHITECTURE.md` secção 3. Não criar pastas de topo novas sem aprovação.
- **API**: cada domínio em `backend/src/modulos/<dominio>/` com `rotas.js`, `controlador.js`, `servico.js`, `modelo.js`, `esquemas.js`.
  - `rotas.js`: só liga caminhos a middleware e controladores.
  - `controlador.js`: lê `req`, chama o serviço, responde. Sem regras de negócio nem acesso à base de dados.
  - `servico.js`: regras de negócio, transações, verificação de posse. É o **único** sítio que usa os modelos.
  - `modelo.js`: esquema Mongoose, índices, projeções (`publica`, `aluno`, `admin`).
  - `esquemas.js`: esquemas Zod de entrada (params, query, body).
- Chamadas a serviços externos só em `backend/src/servicos/` (um ficheiro por serviço).
- **Front-end**: páginas em `src/paginas/<area>/`, componentes em `src/componentes/<grupo>/`, chamadas à API só em `src/api/`, formatação e utilitários em `src/utilitarios/`, estilos globais e tokens em `src/estilos/`.
- Código partilhado entre páginas vai para componentes/composables/utilitários; código usado por uma só página fica junto dela.
- Não há código partilhado entre `frontend/` e `backend/` por importação (são projetos independentes). Lógica pequena e igual nos dois lados (ex.: extrair o ID do YouTube) é duplicada de propósito e coberta por testes iguais nos dois lados.

---

## 4. Reutilização de componentes e design

- Toda a interface usa os **componentes base** (`componentes/base/`) e os **tokens** de `estilos/tokens.css`. Proibido usar cores, tamanhos de letra, espaçamentos, raios ou sombras fora dos tokens do `DESIGN.md`.
- Antes de criar um componente, procurar um equivalente. Antes de criar uma variante, verificar se uma *prop* resolve.
- Um botão principal por ecrã (DESIGN 6.1). Estados de carregamento, vazio e erro com os componentes de `componentes/estados/` em **todas** as listas e formulários.
- Elementos de marca (curva, crachá de data, crachá de público) só nos sítios previstos no `DESIGN.md`.
- Acessibilidade obrigatória (DESIGN secção 10): etiquetas nos campos, nomes acessíveis nos ícones, foco visível, alvos de 44 px, contraste da tabela 2.3.
- Textos da interface: tratamento por "você", verbos nos botões, mensagens de erro que dizem o que fazer.
- `v-html` é **proibido** com qualquer conteúdo vindo da API ou do utilizador.

---

## 5. Dependências

- Só as dependências listadas no `ARCHITECTURE.md` secção 2. Qualquer outra exige aprovação prévia, com: o problema que resolve, porque não basta o código existente ou a plataforma (ex.: `fetch`, `Intl`), tamanho, manutenção e licença.
- Proibidas (ARCHITECTURE 2.4): Bootstrap, Tailwind, Axios, bibliotecas de datas pesadas, bibliotecas de UI completas, SDKs do YouTube/Brevo, SSR, Redis, filas, Docker.
- Versões fixadas pelo `package-lock.json`; instalar com `npm ci` no CI. Atualizar dependências numa tarefa própria, nunca misturado com uma funcionalidade.
- `npm audit` sem vulnerabilidades altas ou críticas em dependências de produção.
- Nada de copiar código de terceiros sem licença compatível e sem indicar a origem.

---

## 6. Segurança de tipos e de dados

- JavaScript com **JSDoc** nas funções exportadas de serviços, utilitários, cliente HTTP e *stores* (parâmetros, retorno, erros lançados).
- Na API, os **esquemas Zod são a fonte dos tipos de entrada**: `strict()`, tamanhos máximos, `enum` iguais aos do `DATABASE.md`. O resultado validado substitui `req.body`/`req.query`/`req.params`.
- Os modelos Mongoose replicam as regras do `DATABASE.md` (tipos, obrigatoriedade, `enum`, `min`/`max`, `match`, validadores).
- Componentes Vue declaram *props* e *emits* com tipos e validação (`defineProps`, `defineEmits`).
- Nunca confiar em tipos vindos do cliente: IDs são validados como `ObjectId`, inteiros como inteiros, datas como ISO.
- Valores monetários sempre inteiros em Kz; datas sempre em UTC na API e na BD.

---

## 7. Tratamento de erros

- **API**: os serviços lançam `ErroApp(estado, codigo, mensagem, detalhes?)` com os códigos do `API.md` 1.4. Nunca responder diretamente com `res.status(…)` a partir de um serviço.
- O middleware central de erros é o único sítio que formata respostas de erro. Nunca devolver *stack traces*, mensagens do MongoDB ou detalhes internos.
- Não engolir erros: nada de `catch {}` vazio. Um `catch` ou trata o erro com significado, ou volta a lançá-lo.
- Falhas de serviços externos seguem o `API.md` 8 e 12.2 (tempo limite, sem repetições onde não é seguro, nunca reverter a operação principal por causa de um e-mail).
- **Front-end**: todas as chamadas passam pelo cliente HTTP (`src/api/cliente.js`), que lança `ErroApi`. As páginas mostram mensagens em linguagem simples por código de erro e oferecem "Tentar de novo" quando faz sentido. 401 → sessão limpa e ida para `/entrar`.
- Nunca esconder um erro para "fazer passar" um teste ou uma demonstração.

---

## 8. Segurança e segredos

- Segredos só em variáveis de ambiente: Render (produção) e `.env` local (ignorado pelo Git). O repositório tem **só** `.env.example` com nomes e valores inofensivos.
- Nenhuma variável com prefixo `VITE_` pode conter um segredo.
- O repositório **vai ser público**: tratar cada commit como publicado. Se um segredo for enviado por engano, avisar de imediato: tem de ser **revogado e substituído**, não basta apagar o commit.
- Nunca colocar no repositório: cópias da base de dados, exportações com dados pessoais, ficheiros `.env`, chaves, fotografias ou contactos pessoais que a marca não aprovou para publicação.
- Registos sem palavras-passe, tokens, corpos de pedidos de autenticação, cadeias de ligação, e-mails/telefones completos (API.md 12.1).
- Autenticação e autorização exatamente como no `ARCHITECTURE.md` 7 e `API.md` 2. Não trocar o mecanismo de autenticação sem aprovação.
- Respeitar as regras de projeção: nunca devolver um documento Mongoose completo; usar sempre a projeção do contexto (`publica`, `aluno`, `admin`).
- Limites de taxa, CORS, Helmet e CSP conforme os documentos. Não os enfraquecer para resolver um problema; investigar a causa.
- Dados de menores (participantes de workshops): só nos sítios previstos, nunca em registos ou exemplos.

---

## 9. Acesso à base de dados e à API

- Modelos usados **só** nos serviços. Controladores, rotas e scripts de interface não fazem consultas diretas (exceção: scripts de migração e manutenção em `backend/migracoes` e `backend/scripts`).
- Consultas de dados de aluno incluem sempre `alunoId` no **filtro** (DATABASE 6). Recursos de outro aluno → 404.
- Listagens com projeção explícita, `lean()` e paginação com limite máximo de 50.
- Operações de vários documentos que não podem ficar a meio usam **transação** (`session.withTransaction`), conforme DATABASE 7.
- Atualizações com `runValidators: true`; `sanitizeFilter` ativo; nunca construir filtros com objetos vindos diretamente do cliente.
- Índices só através de migrações (`backend/migracoes/`), nunca com `syncIndexes`. Mudar o esquema (campo, índice, coleção) exige atualizar primeiro o `DATABASE.md` e ter aprovação.
- Rotas novas ou alteradas seguem as convenções do `API.md` (formato de resposta, erros, paginação, nomes) e o `API.md` é atualizado no mesmo commit.
- Front-end: nenhum componente usa `fetch` diretamente; usa os módulos de `src/api/`. Nunca enviar preços, papéis ou outros valores que o servidor deve decidir.

---

## 10. Testes

- Ferramentas: `node:test` + `supertest` + `mongodb-memory-server` (API), Vitest + Vue Test Utils (front-end), Playwright (ponta a ponta). Ver ARCHITECTURE 13.
- **Cada funcionalidade** traz testes de: caminho feliz, validação (400), sem sessão (401), sem permissão (403), recurso de outro aluno (404), conflitos (409/422) quando aplicável.
- **Testes de segurança obrigatórios** (nunca removidos): `idVideo` de aulas pagas nunca sai para não inscritos; projeções sem campos privados; registo ignora/rejeita `papel`; aluno recebe 403 em `/api/admin`; confirmação não ultrapassa vagas (incluindo pedidos simultâneos); token antigo inválido após mudar a palavra-passe.
- Testes independentes entre si: cada teste cria os seus dados; nada depende da ordem de execução.
- Sem dados pessoais reais nos testes (nomes e e-mails fictícios, domínio `@exemplo.ao`).
- Não alterar o comportamento de produção para facilitar testes. Não usar `skip`/`only` em commits.
- Antes de concluir uma tarefa: `npm run lint` e `npm test` nos projetos afetados, e testes E2E se a tarefa tocar numa jornada crítica (J1–J7).
- Um teste que falha é investigado até à causa. Se a causa for um erro na especificação, parar e perguntar.

---

## 11. Documentação

- Os documentos do projeto são atualizados **no mesmo commit** que a mudança que os afeta (nova rota → `API.md`; novo campo → `DATABASE.md`; novo componente de design → `DESIGN.md`).
- Mudanças de requisitos ou de decisões só depois de aprovadas; registar a decisão na tabela de decisões do documento.
- `README.md` mantém: como instalar, correr localmente, testar, variáveis de ambiente necessárias (sem valores) e estado dos documentos.
- `.env.example` atualizado sempre que se acrescenta uma variável.
- JSDoc nas funções exportadas; comentários curtos onde a regra de negócio não é óbvia (com referência ao requisito, ex.: `// RF-50: vagas contam só confirmados`).

---

## 12. Git e disciplina de mudanças

- `main` é o ramo de produção: cada `push` publica o site (GitHub Pages) e a API (Render). **Não fazer commits diretos em `main`** a partir da etapa 8 (setup).
- Trabalhar num ramo por tarefa: `feat/<tarefa>`, `fix/<problema>`, `docs/<assunto>`, `chore/<assunto>`. Integrar por *pull request* com o CI verde.
- Commits pequenos e coerentes, mensagem em português no imperativo, com o requisito quando existir: `Adiciona confirmação de pedidos (RF-24)`.
- Um commit não mistura funcionalidade, refactoring e atualização de dependências.
- Nunca reescrever histórico publicado (`push --force` em ramos partilhados), nunca apagar ramos de outras pessoas.
- Antes de cada commit: `git diff` revisto, sem ficheiros não relacionados, sem segredos, sem ficheiros gerados (`dist/`, `node_modules/`, cópias de BD).
- Migrações e alterações destrutivas (apagar dados, mudar índices em produção, deploy) só com aprovação explícita do dono do projeto e com cópia de segurança feita antes (DATABASE 10 e 11).

---

## 13. Fecho de cada tarefa

Uma tarefa só está concluída quando:
- [ ] Cumpre os critérios de conclusão do `IMPLEMENTATION_PLAN.md`.
- [ ] Lint e testes passam (e E2E, se tocar numa jornada crítica).
- [ ] A interface foi vista a 360 px e em desktop, com estados de carregamento, vazio e erro.
- [ ] Não há segredos, `console.log` de depuração nem código morto.
- [ ] Os documentos afetados foram atualizados.

O relatório final diz: ficheiros alterados, testes corridos (com resultado), o que não foi possível verificar e porquê, e decisões que precisam de aprovação.
