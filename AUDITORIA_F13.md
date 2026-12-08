# Auditoria antes do lançamento (F13)

Relatório das tarefas T13.2 a T13.5 do `IMPLEMENTATION_PLAN.md`, feito a 8 de dezembro de 2026 sobre o código do ramo `main` (depois do PR #25) e as correções deste PR. As jornadas ponta a ponta (T13.1) estão em [`e2e/README.md`](e2e/README.md).

**Resumo:** não há falhas críticas nem altas em aberto. Foram corrigidos 4 problemas de acessibilidade e 1 dado possivelmente pessoal na documentação. Ficam 2 decisões para a responsável do projeto antes de o repositório passar a público (secção 2.4).

| Área | Resultado |
|------|-----------|
| Acessibilidade (axe, WCAG 2.2 AA) | 0 violações em 32 páginas, em telemóvel e desktop |
| Lighthouse móvel: landing | Desempenho 89 · Acessibilidade 100 · Boas práticas 100 · SEO 100 |
| `npm audit` (produção) | 0 vulnerabilidades na API e no site |
| Controlo de acesso | 31 rotas de administração e 16 de sessão verificadas automaticamente |
| Testes | API 245 · site 216 · ponta a ponta 22 (11 por dispositivo) |

---

## 1. Acessibilidade (T13.2)

### 1.1 Como se verificou

- **axe-core** (WCAG 2.0, 2.1 e 2.2, níveis A e AA) em `e2e/testes/acessibilidade.spec.js`, com os dados carregados. Corre no CI em cada PR, a 360 px e a 1280 px.
  - **Visitante:** landing, cursos, curso, workshops, workshop, certificados, privacidade, termos, entrar, registar, recuperar, redefinir e página não encontrada.
  - **Aluno:** os meus cursos, workshops, pedidos, perfil, leitor de aulas, inscrição num workshop e certificado verificado.
  - **Administração:** painel, cursos (lista, novo, editor), workshops (lista, novo, editor), pedidos, alunos (lista e ficha), certificados e configurações.
- **Teclado:** o primeiro Tab mostra "Saltar para o conteúdo". Daí chega-se ao formulário de entrada, o foco tem contorno visível, e entra-se só com Tab e Enter.
- **Zoom:** a 320 px de largura (o equivalente a 400 % num ecrã de 1280 px, critério 1.4.10) nenhuma página pública obriga a deslocar na horizontal. O teste de 200 % pedido no plano fica coberto por este, que é mais exigente.
- **Lighthouse:** acessibilidade 100 na landing, num curso e num workshop.

### 1.2 Problemas encontrados e corrigidos

| Gravidade | Página | Problema | Correção |
|-----------|--------|----------|----------|
| Alta | Privacidade | Sem e-mail nas configurações, o link ficava `mailto:undefined`, sem texto. | Só mostra o e-mail se existir; senão remete para os contactos do rodapé. |
| Alta | Leitor de aulas (telemóvel) | O link "Os meus cursos" ficava só com a seta, sem nome acessível (`display: none` no texto). | O texto fica oculto só visualmente e continua a ser lido pelos leitores de ecrã. |
| Média | Admin: cursos, workshops, pedidos | Os separadores de filtro apontavam (`aria-controls`) para painéis inexistentes. | Novo atributo `painel` em `Separadores.vue`: todos os filtros controlam a mesma lista. |

### 1.3 Limites

O axe apanha cerca de metade dos problemas de WCAG. Não se testou com leitores de ecrã reais (TalkBack, VoiceOver). Recomenda-se uma passagem manual com o TalkBack num Android antes do lançamento: é o telemóvel mais provável das alunas.

---

## 2. Segurança (T13.3)

### 2.1 OWASP Top 10 (2021), por área

| Risco | Estado | Prova |
|-------|--------|-------|
| **A01 Controlo de acesso** | ✅ | Todo o router `/api/admin` exige sessão e papel de administradora antes de qualquer rota (`app.js`). Todo o `/api/eu` exige sessão. O novo `testes/matrizAcesso.test.js` percorre as 31 rotas de administração (401 sem sessão, 403 com aluno) e as 16 de sessão (401 sem sessão e com token adulterado). Pedidos, progresso e certificados de outro aluno respondem 404 (testes de cada módulo). |
| **A02 Criptografia** | ✅ | bcrypt custo 12. JWT HS256 com segredo ≥ 32 caracteres gerado pelo Render. `alg: none` e outros algoritmos recusados (testado). Tokens de recuperação guardados só como SHA-256, com validade e uso único. HTTPS no Render e no GitHub Pages; HSTS pelo Helmet. |
| **A03 Injeção** | ✅ | Zod valida corpo, parâmetros e consulta em todas as rotas. Mongoose com `sanitizeFilter` (testado com `{"$ne": null}` no e-mail). URLs de imagens, mapas e redes só `https://`. Sem `v-html` nem `innerHTML` no site. Texto das páginas de partilha escapado na build. |
| **A04 Desenho inseguro** | ✅ | Limites por rota iguais ao API.md 9. A resposta à recuperação da palavra-passe é a mesma exista ou não a conta. Pedidos pendentes não reservam vagas (C1). |
| **A05 Configuração** | ✅ | Helmet; sem `X-Powered-By`; CORS só para a origem do site; corpo ≤ 100 KB; erros sem *stack* em produção. CSP estrita no site (`script-src 'self'`, sem `unsafe-inline`), confirmada pelas jornadas ponta a ponta, que correm sobre a build com a CSP ativa. |
| **A06 Componentes vulneráveis** | ⚠️ baixo | `npm audit --omit=dev`: 0 na API e no site. Ferramentas de desenvolvimento: vulnerabilidades moderadas em `glob`/`minimatch` via `vite-plugin-pwa` (build) e `@vue/test-utils` (testes). Não chegam ao browser nem ao servidor. O conserto automático baixaria o `vite-plugin-pwa` para a 1.1; fica para quando houver versão corrigida. |
| **A07 Autenticação** | ✅ | Limites de entrada por IP + e-mail. Mensagem igual para e-mail ou palavra-passe errados. "Terminar todas as sessões" revoga os tokens pela versão. JWT de 7 dias em `localStorage`: risco aceite (decisão A6), mitigado pela CSP. |
| **A08 Integridade** | ✅ | `npm ci` com ficheiros de bloqueio no CI e no Render. Service worker só da mesma origem. |
| **A09 Registos** | ✅ | Registos JSON com id do pedido, sem corpo, sem *query string* e com e-mails mascarados (testado). Monitorização: F14. |
| **A10 SSRF** | ✅ | O único pedido de saída com dados do utilizador é a validação do YouTube, que só aceita ids de 11 caracteres e fala com um domínio fixo. |

### 2.2 Projeções (dados que saem da API)

As respostas públicas foram verificadas por um teste (`matrizAcesso.test.js`): nenhuma traz e-mail, telefone, hash, versão do token, papel, ids de alunos, participantes ou notas internas. A exceção são os contactos da marca nas configurações. A verificação pública do certificado mostra o nome do aluno e o curso, como previsto no PRD.

### 2.3 Segredos e dados pessoais no Git

- **Histórico completo** procurado por URIs do MongoDB com credenciais, chaves da Brevo, segredos JWT, chaves privadas, tokens do GitHub e da AWS: nada encontrado. O `render.yaml` só tem `sync: false` ou `generateValue`.
- **Imagens:** só os ícones e a imagem de partilha gerados no projeto. O cartaz com fotografia e telefones nunca foi enviado para o repositório.
- **Telefones:** todos fictícios, exceto um número que aparecia no DESIGN.md como exemplo de formatação desde a etapa 2 e que pode ser real. Neste PR foi trocado por um número fictício. Ver 2.4.

### 2.4 Decisões pendentes antes de tornar o repositório público (F14)

1. **Número no histórico.** Se o número de exemplo que estava no DESIGN.md for real, continua visível no histórico (commit `9d06cf6`). Para o apagar é preciso reescrever o histórico do repositório, uma operação irreversível que fica para a responsável decidir. Se for fictício, não há nada a fazer.
2. **E-mail nos commits.** Os commits de merge feitos pelo GitHub têm como autor o e-mail da conta GitHub. Num repositório público ficam visíveis. Para os próximos, ative "Keep my email addresses private" (GitHub › Settings › Emails); os existentes só mudam reescrevendo o histórico.

---

## 3. Revisão de código (T13.4)

### 3.1 Conformidade com os documentos

- **Rotas:** as 60 rotas implementadas batem com o API.md 13, exceto `POST /api/admin/site/atualizar`, que é opcional (decisão A4). A build diária das 04:00 e o deploy em cada *push* cobrem a necessidade; ver 3.3.
- **Limites de pedidos:** iguais ao API.md 9.
- **Arquitetura:** os módulos da API seguem rotas → controlador → serviço → modelo. O site separa as páginas por área e o código de administração não entra no *bundle* do aluno (ver 4.2).
- **Design:** as violações de acessibilidade encontradas eram desvios ao DESIGN.md 10 e estão corrigidas.

### 3.2 Qualidade

- Prettier e ESLint sem avisos nos três projetos; sem `TODO`/`FIXME`; sem `console.log` fora do módulo de registo.
- API: cerca de 6 200 linhas, 245 testes de integração com MongoDB em memória.
- Site: cerca de 18 700 linhas (incluindo estilos), 216 testes de componentes.

### 3.3 Dívida técnica registada

| Prioridade | Item | Proposta |
|------------|------|----------|
| Média | `PaginaEditorWorkshop.vue` (1 003 linhas) e `PaginaEditorCurso.vue` (711) concentram estado, validação e vários separadores. | Extrair cada separador para um componente, como já se fez com `EditorAulas.vue` e `InscritosWorkshop.vue`. |
| Média | `pedidos/servico.js` (657 linhas) trata cursos e workshops. | Separar o que é específico de workshops (vagas, participantes) quando houver mais um tipo de pedido. |
| Baixa | Sem `POST /api/admin/site/atualizar`: um curso publicado só tem página de partilha própria depois do próximo deploy (até 24 h, ou ao correr a *workflow* à mão). | Implementar a decisão A4 com um token do GitHub de âmbito mínimo, se a espera incomodar. |
| Baixa | Ferramentas de desenvolvimento com avisos do `npm audit` (2.1, A06). | Atualizar `vite-plugin-pwa` e `@vue/test-utils` quando corrigirem. |
| Baixa | Sessão em `localStorage` (A6). | Cookie `HttpOnly` quando houver domínio próprio. |

---

## 4. Desempenho (T13.5)

### 4.1 Lighthouse móvel

Lighthouse 12 com os valores de origem (Moto G Power, 4G lento simulado), sobre a build servida localmente e a API local:

| Página | Desempenho | Acessibilidade | Boas práticas | SEO | LCP | TBT | CLS |
|--------|-----------:|---------------:|--------------:|----:|----:|----:|----:|
| Landing | **89** | 100 | 100 | 100 | 3,0 s | 270 ms | 0 |
| Curso | 94 | 100 | 100 | 100 | 2,8 s | 150 ms | 0 |
| Workshop | 94 | 100 | 100 | 92¹ | 2,9 s | 150 ms | 0 |

Metas do plano: desempenho ≥ 80; acessibilidade e boas práticas ≥ 90. **Cumpridas.**

¹ O `vite preview` serve a página sem a barra final (`/workshops/x`) com o `index.html` da landing, cujo `canonical` aponta para a raiz. No GitHub Pages esse endereço redireciona para `/workshops/x/`, que tem o `canonical` certo (com a barra: 100).

O elemento maior (LCP) da landing é a frase do *hero*, desenhada depois de o JavaScript arrancar. Se for preciso subir o resultado, o passo seguinte é incluir a landing no *bundle* inicial em vez de a carregar à parte (poupa um pedido em cadeia).

Os valores reais vão variar: o GitHub Pages comprime e põe em cache, mas a primeira resposta da API no plano gratuito do Render pode demorar até um minuto. A landing não depende disso porque usa o `catalogo.json` da build.

### 4.2 Bundle do aluno sem código de administração

| | Ficheiros | Tamanho (gzip) |
|--|----------:|--------------:|
| Pré-cache do service worker (o que o aluno pode descarregar) | 135 | 312 KB, dos quais 131 KB de JavaScript |
| JavaScript só da administração (fora da pré-cache) | 17 | 46 KB |
| *Bundle* inicial (`index.js`) | 1 | 59 KB |

Nenhum dos 17 ficheiros da administração está na pré-cache. O *bundle* inicial só tem da administração os nomes e títulos das rotas, que o router precisa de conhecer. As páginas carregam-se só quando são abertas.
