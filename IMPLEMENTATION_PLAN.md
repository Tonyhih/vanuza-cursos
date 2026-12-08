# Plano de implementação — Vanuza Cursos

> **Estado:** v0.1, à espera de aprovação
> Baseado em `PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `DATABASE.md`, `API.md` e `AGENTS.md` (todos aprovados).
> Regras: as fundações vêm antes do que depende delas; cada tarefa é pequena o suficiente para ser implementada e verificada sozinha (um ramo, um *pull request*); nada fora do âmbito do MVP.
> Cada tarefa tem um ID (`T3.2`) usado nos ramos (`feat/t3-2-entrar`) e nos commits.

---

## Visão geral das fases

| Fase | Nome | Etapa da skill | Depende de | Resultado visível |
|------|------|----------------|------------|-------------------|
| **F0** | Contas e serviços (manual) | — | — | Atlas, Render e Brevo criados pelo dono |
| **F1** | Setup do projeto | 8 | F0 (parcial) | Front-end e API vazios a correr, CI verde |
| **F2** | Núcleo da API | 10 | F1 | API com erros, validação, migrações e `/api/saude` ligada ao Atlas |
| **F3** | Sistema de design e casca pública | 9 | F1 | Componentes base e landing page estática, sem API |
| **F4** | Contas e autenticação | 11 | F2, F3 | Registo, entrar, perfil, recuperação por e-mail |
| **F5** | Configurações e cursos (admin) | 9 | F4 | Administradora cria cursos, módulos e aulas |
| **F6** | Catálogo público | 9 | F5 | Landing com cursos reais, catálogo e detalhe do curso |
| **F7** | Pedidos e confirmação | 9 | F6 | Pedido → WhatsApp → confirmação → acesso |
| **F8** | Área do aluno e leitor de aulas | 9 | F7 | Os meus cursos, leitor, progresso; admin gere alunos |
| **F9** | Workshops presenciais | 9 | F7 | Workshops com sessões, vagas e inscrições |
| **F10** | Certificados | 9 | F8 | PDF ao concluir e verificação pública |
| **F11** | Painel e manutenção | 9 | F7–F10 | Painel da admin e scripts de privacidade |
| **F12** | Publicação estática e PWA | 9 / 13 | F6, F9 | Páginas de partilha, `catalogo.json`, PWA instalável |
| **F13** | Qualidade | 14, 16, 17 | F1–F12 | E2E das jornadas, auditoria de segurança e revisão |
| **F14** | Produção | 18, 19, 20 | F13 | Site e API em produção, monitorização, auditoria final |

O MCP (etapa 12) não é necessário para este projeto. A etapa 15 (depuração) usa-se sempre que surgir um erro.

**Caminho crítico:** F1 → F2 → F4 → F5 → F6 → F7 → F8 → F10 → F12 → F13 → F14. F3 corre em paralelo com F2; F9 pode começar depois de F7.

---

## F0 — Contas e serviços (feito pelo dono do projeto)

**Objetivo:** ter as contas gratuitas e os segredos prontos, sem os pôr no repositório.

| ID | Tarefa | Quem | Quando |
|----|--------|------|--------|
| T0.1 | Criar conta no **MongoDB Atlas**, cluster **M0** (região mais próxima disponível, ex.: Europa), base `vanuza_cursos_dev`; utilizador `app-vanuza-dev` (`readWrite` só nessa base); acesso de rede `0.0.0.0/0` (A5). | Dono | Antes de F2 |
| T0.2 | Criar conta no **Render** e ligá-la ao GitHub (repositório `Tonyhih/vanuza-cursos`). | Dono | Antes de F2 (T2.8) |
| T0.3 | Criar conta no **Brevo**, verificar o remetente (A7) e gerar a chave da API. | Dono | Antes de T4.6 |
| T0.4 | Juntar os links do Facebook, Instagram, TikTok e YouTube, o número de WhatsApp, o texto "Sobre", e as fotografias (DS6) e o logótipo (DS3), se existirem. | Dono | Antes de F6 |

**Critério de conclusão:** o dono confirma que as contas existem; os segredos são postos diretamente no `.env` local e no Render, nunca no chat nem no Git.

---

## F1 — Setup do projeto (etapa 8)

**Objetivo:** duas aplicações vazias, a correr localmente, com lint, testes e CI, seguindo exatamente o `ARCHITECTURE.md`.

| ID | Tarefa | Ficheiros / módulos | Testes |
|----|--------|---------------------|--------|
| T1.1 | Estrutura do repositório: pastas `frontend/`, `backend/`, `e2e/`, `.github/workflows/`; `.gitignore`, `.editorconfig`, Prettier na raiz. | raiz | — |
| T1.2 | **Back-end**: `package.json` (Node 24, ESM), Express 5, `app.js` (sem escutar) e `servidor.js`, `config.js` com Zod, `.env.example`, scripts `dev`, `start`, `test`, `lint`. Rota provisória `GET /api/saude` (sem BD). | `backend/` | `node:test` + `supertest`: `/api/saude` → 200 |
| T1.3 | **Front-end**: Vite + Vue 3 + Vue Router (history, `base` = `VITE_BASE`) + Pinia; `.env.example`; scripts `dev`, `build`, `preview`, `test`, `lint`. | `frontend/` | Vitest: montar `App` |
| T1.4 | Tokens do DESIGN (`estilos/tokens.css`), `base.css` (reset, tipografia, foco), fontes `@fontsource` (6 pesos), página de teste interna com cores e tipos. | `frontend/src/estilos/` | Verificação visual a 360 px e desktop |
| T1.5 | Cliente HTTP `api/cliente.js` (`ErroApi`, tempo limite, Bearer, estado 0) e utilitários `formatarKz`, `formatarData`. | `frontend/src/api/`, `utilitarios/` | Vitest: sucesso, erro com formato da API, rede em baixo, tempo limite; formatação Kz e datas |
| T1.6 | ESLint (+ plugin Vue) e Prettier nos dois projetos; `npm run lint` sem avisos. | ambos | — |
| T1.7 | `ci.yml`: em cada *push* e PR, `npm ci`, lint e testes dos dois projetos (Node 24). | `.github/workflows/` | CI verde |
| T1.8 | `README.md`: instalar, correr, testar, variáveis (sem valores). Ativar proteção do ramo `main` (exigir CI). **[Manual: dono]** | raiz | — |

**Dependências:** nenhuma (T0 não é necessário aqui).
**BD/API:** só `/api/saude` provisório.
**Conclusão:** `npm run dev` nos dois projetos funciona; a página de tokens mostra as cores e fontes do DESIGN; lint e testes passam localmente e no CI; nenhum segredo no repositório.

---

## F2 — Núcleo da API (etapa 10)

**Objetivo:** a infraestrutura comum a todos os módulos, ligada ao Atlas, pronta a receber domínios.

| ID | Tarefa | Ficheiros / módulos | Testes |
|----|--------|---------------------|--------|
| T2.1 | Ligação Mongoose (`bd.js`): `maxPoolSize`, `sanitizeFilter`, `autoIndex` por ambiente; servidor só escuta depois de ligar; encerramento limpo. | `backend/src/bd.js`, `servidor.js` | Integração com `mongodb-memory-server` |
| T2.2 | `ErroApp` + middleware central de erros (Zod, CastError, duplicados 11000, JSON inválido, 413, 500 genérico) no formato do API.md 1.3. | `utilitarios/erros.js`, `middleware/erros.js` | Um teste por tipo de erro |
| T2.3 | Middleware `idPedido` (`X-Id-Pedido`) e registos JSON sem dados sensíveis (máscara de e-mail). | `middleware/idPedido.js`, `utilitarios/registo.js` | Cabeçalho presente; máscara de e-mail |
| T2.4 | Middleware `validar(esquemas)` (params, query, body; `strict`) e utilitários de paginação (`pagina`, `limite` ≤ 50). | `middleware/validar.js`, `utilitarios/paginacao.js` | 400 com `detalhes` por campo; limites de paginação |
| T2.5 | Helmet, CORS com lista branca, `trust proxy`, limite de corpo 100 KB, limitador geral (300/15 min) e fábrica de limitadores por rota. | `app.js`, `middleware/limites.js` | Origem não permitida sem cabeçalhos CORS; 429 com `Retry-After` |
| T2.6 | Executor de migrações (`npm run migrar`) + `001-indices-iniciais` (só os índices dos módulos já existentes; os outros entram com cada módulo) + `002-configuracoes-iniciais`. | `backend/migracoes/`, `scripts/` | Migrações idempotentes (correr 2 vezes) |
| T2.7 | `/api/saude` com *ping* à BD (200/503) e versão. | `modulos/saude/` | 200 ligada; 503 desligada |
| T2.8 | `render.yaml` (Blueprint, plano gratuito, `healthCheckPath`); primeira publicação da API no Render ligada à base `vanuza_cursos_dev` para validar a infraestrutura. **[Aprovação do dono antes do deploy]** | raiz | `curl /api/saude` em produção → 200 |

**Dependências:** F1; T0.1 (Atlas) e T0.2 (Render) para T2.8.
**BD/API:** coleção `migracoes`, `configuracoes` (documento inicial); `GET /api/saude`.
**Conclusão:** todos os erros respondem no formato do API.md; a API publicada no Render responde em `/api/saude` com a BD ligada; nenhuma variável secreta no repositório.

---

## F3 — Sistema de design e casca pública (etapa 9)

**Objetivo:** os componentes do DESIGN.md e as páginas públicas que não dependem da API.

| ID | Tarefa | Ficheiros / módulos | Testes |
|----|--------|---------------------|--------|
| T3.1 | Componentes base: `Botao` (principal, secundário, terciário, WhatsApp, perigo, a carregar), `Campo` (texto, e-mail, telefone +244, palavra-passe com "Mostrar", erro, ajuda), `Cartao`, `Etiqueta` (estados). | `componentes/base/` | Vitest: variantes, estados, acessibilidade (etiquetas, `aria-*`) |
| T3.2 | Feedback: `Dialogo` (foco preso, Esc), `Toast`, `Esqueleto`, `AvisoEmLinha`; estados `EstadoVazio`, `EstadoErro`. | `componentes/base/`, `componentes/estados/` | Foco e fecho do diálogo; toast anunciado |
| T3.3 | Elementos de marca: `CurvaMarca`, `CrachaData`, `CrachaPublico`, `Logotipo` (de texto, até haver SVG), ícones Lucide + SVG das redes. | `componentes/marca/` | Renderização; nomes acessíveis |
| T3.4 | Layout público: `CabecalhoPublico` (menu em ecrã inteiro no telemóvel), `Rodape` (curva, contactos, redes), botão flutuante de WhatsApp, "Saltar para o conteúdo". Links e contactos vindos de configurações (provisoriamente valores de exemplo). | `componentes/layout/` | Navegação por teclado; menu móvel |
| T3.5 | Landing estática: hero, como funciona, sobre, perguntas frequentes, chamada final (secções de cursos e workshops ficam com esqueletos até F6/F9). | `paginas/publico/PaginaInicio.vue` | Visual a 360 px, tablet e desktop; Lighthouse a11y ≥ 90 |
| T3.6 | Páginas `privacidade`, `termos` (textos provisórios marcados como tal), `404`. **[Textos finais: dono/jurista, B4]** | `paginas/publico/` | — |
| T3.7 | `useArranqueFrio` + `AvisoArranque` (3 s / 90 s) e `FaixaOffline`. | `composables/`, `componentes/estados/` | Vitest com relógio simulado |

**Dependências:** F1 (T1.4, T1.5).
**BD/API:** nenhuma (T3.7 usa `/api/saude`).
**Conclusão:** landing page estática com o aspeto do DESIGN, navegável por teclado, sem erros de consola, contraste conforme a tabela 2.3.

---

## F4 — Contas e autenticação (etapa 11)

**Objetivo:** registo, sessão, perfis e recuperação, conforme ARCHITECTURE 7 e API 2 e 4.

| ID | Tarefa | Ficheiros / módulos | Testes |
|----|--------|---------------------|--------|
| T4.1 | Modelo `utilizadores` (DATABASE 4.1) + índices Q1, Q2 (migração). Serviço de palavras-passe (bcrypt 12, lista das mais comuns, *hash* fictício). | `modulos/utilizadores/`, `migracoes/` | Validações do modelo; e-mail único |
| T4.2 | JWT (emitir/verificar com `iss`, `aud`, HS256, `v`) + middleware `autenticacao` (lê utilizador, ativo, versão) + `exigirAdmin`. | `utilitarios/tokens.js`, `middleware/` | Token inválido, expirado, versão antiga, conta desativada → 401; aluno em rota admin → 403 |
| T4.3 | `POST /api/auth/registo`, `POST /api/auth/entrar`, `GET /api/auth/eu`, com limites de taxa. | `modulos/auth/` | Feliz, 400, 409 e-mail, 401 genérico com tempo semelhante, 403 desativada, **`papel` rejeitado**, 429 |
| T4.4 | `PATCH /api/eu/perfil`, `PUT /api/eu/palavra-passe` (novo token, revoga os outros), `POST /api/eu/sair-todas`. | `modulos/utilizadores/` | **Token antigo deixa de funcionar** após mudar a palavra-passe |
| T4.5 | Script `npm run criar-admin` (interativo; recusa e-mail existente). | `scripts/criar-admin.js` | Teste do serviço usado pelo script |
| T4.6 | Serviço de e-mail Brevo (tempo limite, sem novas tentativas, modo consola em desenvolvimento) + modelo `tokensRecuperacao` (TTL) + `POST /api/auth/recuperar` e `/redefinir`. | `servicos/email.js`, `modulos/auth/` | 202 sempre; token usado/expirado → 400; Brevo em baixo não muda a resposta (*mock* de `fetch`) |
| T4.7 | Front-end: *store* `sessao` (`iniciar`, `entrar`, `sair`), guardas (`requerSessao`, `requerAdmin`, `apenasVisitantes`), tratamento global do 401 com regresso. | `stores/`, `router/` | Vitest: guardas para os 3 perfis |
| T4.8 | Páginas `Entrar`, `Registar`, `Recuperar`, `Redefinir`, `Perfil`; navegação do aluno (barra inferior / cabeçalho) e esqueleto da navegação da admin. | `paginas/publico/`, `paginas/aluno/`, `componentes/layout/` | Componentes: validação, erros da API, estados a carregar |

**Dependências:** F2, F3; T0.3 para testar o envio real (T4.6).
**BD/API:** `utilizadores`, `tokensRecuperacao`; rotas `/api/auth/*`, `/api/eu/perfil`, `/api/eu/palavra-passe`, `/api/eu/sair-todas`.
**Conclusão:** é possível criar conta, entrar, sair, mudar dados e palavra-passe e recuperar por e-mail; a admin criada pelo script entra na área `/admin` e um aluno não; testes de segurança de T4.2–T4.4 passam.

---

## F5 — Configurações e cursos na administração (etapa 9)

**Objetivo:** a administradora configura o site e cria cursos completos.

| ID | Tarefa | Ficheiros / módulos | Testes |
|----|--------|---------------------|--------|
| T5.1 | Módulo `configuracoes`: modelo (DATABASE 4.7), `GET /api/publico/configuracoes`, `GET/PUT /api/admin/configuracoes` (versão, domínios das redes, `{referencia}` obrigatório). | `modulos/configuracoes/` | Projeção pública sem `atualizadoPor`; 409 versão; domínios inválidos → 400 |
| T5.2 | Front-end: *store* `configuracoes`; página `Admin › Configurações` (grupos com "Guardar"); rodapé e WhatsApp passam a usar as configurações reais. | `stores/`, `paginas/admin/` | Componentes; erro de versão |
| T5.3 | Modelo `cursos` (módulos e aulas embebidos, derivados, regras de publicação, `optimisticConcurrency`) + índices Q4, Q5. Utilitário `extrairIdYoutube` (API e front, testes iguais). | `modulos/cursos/`, `servicos/youtube.js`, `utilitarios/youtube.js` | Derivados; regras de publicação; todos os formatos de URL |
| T5.4 | Rotas admin de cursos: listar, criar, detalhe, `PUT` (mantém IDs de aulas, `TEM_DEPENDENCIAS`), `PATCH estado`, `DELETE`. | `modulos/cursos/` | Feliz, 400, 403 aluno, 409 versão, 409 slug, 422 publicar sem aulas |
| T5.5 | `POST /api/admin/youtube/validar` (oEmbed, 5 s, `verificado: false` em falha). | `servicos/youtube.js` | *Mock*: 200, 404 → 422, tempo limite → `verificado: false` |
| T5.6 | Front-end: `Admin › Cursos` (lista) e editor com separadores "Dados", "Aulas" (módulos, subir/descer, colar link do YouTube com miniatura) e "Pré-visualizar"; aviso de alterações por guardar. | `paginas/admin/` | Componentes; fluxo de edição com API simulada |

**Dependências:** F4.
**BD/API:** `configuracoes`, `cursos`; rotas de configurações, cursos (admin) e YouTube.
**Conclusão:** a admin cria um curso com módulos e aulas, valida links do YouTube, publica e arquiva; edição concorrente devolve aviso; aluno recebe 403 em todas as rotas admin.

---

## F6 — Catálogo público (etapa 9)

**Objetivo:** visitantes veem cursos reais, sem nunca receberem vídeos pagos.

| ID | Tarefa | Ficheiros / módulos | Testes |
|----|--------|---------------------|--------|
| T6.1 | `GET /api/publico/cursos`, `/cursos/:slug` com as projeções públicas (`idVideo` só em aulas gratuitas). | `modulos/cursos/` | **Teste de segurança: nenhum `idVideo` pago**; rascunho/arquivado → 404 |
| T6.2 | `GET /api/publico/catalogo` (cursos + configurações; workshops vazio até F9). | `modulos/publico/` ou `cursos` | Formato; ordenação |
| T6.3 | Front-end: `CartaoCurso`; secção "Cursos em destaque" na landing (catálogo com *stale-while-revalidate*, preparado para `catalogo.json` de F12); página `Cursos`. | `componentes/`, `paginas/publico/` | Componentes; estados vazio/erro/arranque |
| T6.4 | Página `Curso` (detalhe): vídeo de apresentação, aprendizagens, programa (acordeão), aula de amostra com leitor, partilha, cartão de compra fixo; botão "Inscrever-me" leva a entrar/registar com regresso. | `paginas/publico/PaginaCurso.vue` | Componentes; 404 |
| T6.5 | Título e meta descrição por página (`useTitulo`). | `composables/` | — |

**Dependências:** F5.
**BD/API:** só leitura; rotas `/api/publico/cursos*`, `/catalogo`.
**Conclusão:** landing, catálogo e detalhe mostram cursos publicados com dados reais; amostra grátis reproduz; o teste de segurança do `idVideo` passa.

---

## F7 — Pedidos e confirmação (etapa 9)

**Objetivo:** a jornada J2/J5 completa para cursos.

| ID | Tarefa | Ficheiros / módulos | Testes |
|----|--------|---------------------|--------|
| T7.1 | Modelos `pedidos` e `inscricoes` + índices Q8–Q12, Q14, Q15; gerador de referências (Crockford, nova tentativa em colisão). | `modulos/pedidos/` | Índice parcial impede 2 pendentes; colisão de referência |
| T7.2 | `POST /api/eu/pedidos` (tipo curso), `GET /api/eu/pedidos`, `GET /:referencia`, `POST /:referencia/cancelar`, `GET /api/eu/cursos/:slug/estado`. | `modulos/pedidos/`, `modulos/cursos/` | Feliz; `JA_TEM_ACESSO`; `PEDIDO_PENDENTE_EXISTE` com referência; outro aluno → 404; **preço do servidor**; sem `notaInterna` |
| T7.3 | Admin: listar/pesquisar (`q` = referência ou aluno), detalhe, **confirmar** (transação + inscrição), rejeitar, cancelar, nota. | `modulos/pedidos/` | Transação (falha no meio não deixa nada a meio); 409 `ESTADO_INVALIDO`; confirmar 2 vezes |
| T7.4 | E-mail "pedido confirmado" depois da transação (falha não reverte). | `servicos/email.js` | *Mock* do Brevo em baixo |
| T7.5 | Front-end: fluxo "Inscrever-me" → `PaginaPedidoCriado` (referência com "Copiar", botão WhatsApp com mensagem do modelo) → "Os meus pedidos" (estado, WhatsApp nos pendentes, cancelar). Utilitário `gerarLinkWhatsapp`. | `paginas/aluno/`, `utilitarios/whatsapp.js` | Vitest: mensagem codificada; componentes |
| T7.6 | Front-end admin: `Admin › Pedidos` (separadores, pesquisa por referência em destaque, diálogo de confirmação com forma de pagamento, rejeitar com motivo). | `paginas/admin/` | Componentes; erros 409 tratados como "já feito" |

**Dependências:** F6 (curso público), F4 (sessão).
**BD/API:** `pedidos`, `inscricoes`; rotas `/api/eu/pedidos*`, `/api/admin/pedidos*`, `/api/eu/cursos/:slug/estado`.
**Conclusão:** um aluno pede um curso, abre o WhatsApp com a mensagem certa, a admin confirma pela referência e o aluno passa a ter acesso; todos os testes de posse e de estado passam.

---

## F8 — Área do aluno, leitor de aulas e gestão de alunos (etapa 9)

**Objetivo:** J3 (estudar) e a gestão de alunos e acessos.

| ID | Tarefa | Ficheiros / módulos | Testes |
|----|--------|---------------------|--------|
| T8.1 | `GET /api/eu/cursos`, `GET /api/eu/cursos/:slug` (conteúdo completo só com inscrição ativa ou admin). | `modulos/cursos/`, `modulos/progresso/` | **Sem inscrição → 403**; inscrição retirada → 403; admin vê rascunho |
| T8.2 | Progresso: `PUT/DELETE .../aulas/:aulaId/concluida`, `PUT .../ultima-aula` (`$addToSet`, percentagem, `concluidoEm`). | `modulos/progresso/` | Idempotência; aula de outro curso → 404; percentagem com aulas removidas |
| T8.3 | Front-end: `Os meus cursos` ("Continuar onde parou", cartões com progresso). | `paginas/aluno/` | Componentes; vazio |
| T8.4 | Front-end: leitor de aula (iframe nocookie criado só com `idVideo`, programa lateral / painel inferior, anterior/seguinte, marcar concluída, retomar). | `paginas/aluno/PaginaAula.vue`, `componentes/` | Componentes; vídeo indisponível; 403 |
| T8.5 | Admin: `GET /api/admin/alunos`, `/:id`, `PATCH` ativo (revoga sessões), conceder e retirar acesso. | `modulos/utilizadores/`, `modulos/pedidos/` | Desativar → token antigo 401; não desativar admin; reativar mantém progresso |
| T8.6 | Front-end admin: `Admin › Alunos` (pesquisa, lista em cartões no telemóvel) e detalhe (cursos, progresso, pedidos, conceder/retirar). | `paginas/admin/` | Componentes |

**Dependências:** F7.
**BD/API:** leitura/escrita em `inscricoes.progresso`; rotas `/api/eu/cursos*`, `/api/admin/alunos*`.
**Conclusão:** o aluno estuda no telemóvel, o progresso guarda-se e retoma; a admin concede e retira acesso; testes de acesso passam.

---

## F9 — Workshops presenciais (etapa 9)

**Objetivo:** J6 completa, com vagas sempre corretas.

| ID | Tarefa | Ficheiros / módulos | Testes |
|----|--------|---------------------|--------|
| T9.1 | Modelo `workshops` (sessões embebidas, validações de idade e horário, `vagas ≥ vagasOcupadas`) + índices Q6, Q7, Q13. | `modulos/workshops/` | Validações do modelo |
| T9.2 | Admin: CRUD, `PATCH estado`, `GET inscritos`. | `modulos/workshops/` | 403 aluno; 409 versão/slug; remover sessão com inscritos → 409 |
| T9.3 | Público: `GET /api/publico/workshops`, `/:slug` (vagas disponíveis, esgotada, inscrições abertas); workshops no `catalogo`. | `modulos/workshops/` | Rascunho → 404; nunca a lista de inscritos |
| T9.4 | Pedidos de workshop: `POST /api/eu/pedidos` tipo workshop (idade na faixa, sessão aberta, duplicados); confirmação com **atualização atómica da vaga**; cancelar/anular liberta vaga; `POST /api/admin/workshops/:id/cancelar`. | `modulos/pedidos/`, `modulos/workshops/` | **Concorrência: 2 confirmações para a última vaga → só 1 passa**; idade fora → 422; cancelar workshop liberta vagas |
| T9.5 | Front-end público: `CartaoWorkshop`, `CartaoSessao`, secção "Próximo workshop" na landing, páginas `Workshops` e `Workshop` (temas em 2 colunas com filete, crachá de data, sessões). | `componentes/`, `paginas/publico/` | Componentes; esgotado; cancelado |
| T9.6 | Front-end: inscrição (`/workshops/:slug/inscrever`: sessão, participante, idade) → ecrã do pedido com WhatsApp; "As minhas inscrições". | `paginas/aluno/` | Componentes; validação da idade |
| T9.7 | Front-end admin: `Admin › Workshops` (editor com "Dados", "Sessões", "Inscritos" imprimível; cancelar com motivo). | `paginas/admin/` | Componentes; impressão sem navegação |

**Dependências:** F7.
**BD/API:** `workshops`; extensões em `pedidos`; rotas `/api/publico/workshops*`, `/api/admin/workshops*`.
**Conclusão:** um responsável inscreve um participante, a admin confirma e a vaga desce; nunca se ultrapassam as vagas; cancelar um workshop cancela e liberta tudo.

---

## F10 — Certificados (etapa 9)

**Objetivo:** J7 completa.

| ID | Tarefa | Ficheiros / módulos | Testes |
|----|--------|---------------------|--------|
| T10.1 | Modelo `certificados` + índices Q16, Q17; emissão idempotente ao chegar a 100 % (integrada em T8.2). | `modulos/certificados/` | Emissão uma só vez (pedidos simultâneos); código no formato |
| T10.2 | PDF com `pdfkit` (A4 horizontal, fontes TTF da marca, dados de `configuracoes.certificado`, código e URL de verificação). | `servicos/pdf.js`, `recursos/fontes/` | PDF gerado com o texto esperado; revogado → 409 |
| T10.3 | Rotas: `GET /api/eu/certificados`, `/:codigo/pdf`; `GET /api/publico/certificados/:codigo` (limite de taxa); admin: pesquisar e revogar. | `modulos/certificados/` | Outro aluno → 404; projeção pública sem e-mail/telefone; 429 |
| T10.4 | Front-end: cartão de conclusão com brilho único e botão "Descarregar certificado" (download por `Blob`); página pública de verificação; admin revogar. | `paginas/` | Componentes; estados válido/revogado/não encontrado |

**Dependências:** F8.
**BD/API:** `certificados`; rotas de certificados.
**Conclusão:** concluir todas as aulas emite o certificado; o PDF abre e tem os dados certos; o código verifica-se publicamente.

---

## F11 — Painel e manutenção (etapa 9)

| ID | Tarefa | Ficheiros / módulos | Testes |
|----|--------|---------------------|--------|
| T11.1 | `GET /api/admin/painel` (pendentes, alunos, inscrições, receita do mês em hora de Luanda) + página `Admin › Painel`. | `modulos/admin/`, `paginas/admin/` | Receita na mudança de mês (fuso); 403 aluno |
| T11.2 | Script `npm run dados-exemplo` (só desenvolvimento; recusa produção). | `scripts/dados-exemplo.js` | Recusa com `NODE_ENV=production` |
| T11.3 | Script `npm run limpar-participantes` (B5: apaga participantes 12 meses após o workshop; cancela pendentes com mais de 30 dias). | `scripts/` | Datas de corte |
| T11.4 | Script `npm run eliminar-conta -- <email>` (DATABASE 9.3, transação). | `scripts/` | Anonimização completa; certificados revogados |

**Dependências:** F7–F10.
**Conclusão:** painel com números certos; scripts testados e documentados no README.

---

## F12 — Publicação estática e PWA (etapas 9 e 13)

**Objetivo:** partilhas bonitas nas redes, landing sem esperar pela API, aplicação instalável.

| ID | Tarefa | Ficheiros / módulos | Testes |
|----|--------|---------------------|--------|
| T12.1 | `scripts/gerar-paginas-partilha.js`: `catalogo.json`, páginas `cursos/<slug>/index.html` e `workshops/<slug>/index.html` com Open Graph/Twitter, `sitemap.xml`, `404.html`; tentativas durante 3 min; recurso ao catálogo anterior. | `frontend/scripts/` | Vitest/Node: HTML gerado com as etiquetas certas e texto escapado |
| T12.2 | Landing e catálogo leem primeiro `catalogo.json`, depois a API. | `paginas/publico/` | API indisponível → conteúdo do catálogo estático |
| T12.3 | `deploy-frontend.yml` (testes → build → páginas de partilha → Pages; *push* em `main`, diário às 05h00 de Luanda, manual). | `.github/workflows/` | Execução manual com sucesso **(precisa do repositório público, ver F14)** |
| T12.4 | PWA: `vite-plugin-pwa` (manifesto, ícones, pré-cache da casca, `NetworkOnly` para API/YouTube, página offline, aviso de nova versão, convite para instalar após 2.ª visita). | `frontend/vite.config.js`, `public/` | Lighthouse PWA; offline mostra a página própria |
| T12.5 | CSP por `<meta>` (ARCHITECTURE 4.8) e verificação de que nada quebra (fontes, YouTube, API, miniaturas). | `frontend/index.html` | Sem violações de CSP na consola |

**Dependências:** F6, F9 (conteúdos públicos).
**Conclusão:** partilhar um curso no WhatsApp/Facebook mostra a imagem e o título do curso; a landing abre com a API adormecida; a app instala-se em Android e iOS.

---

## F13 — Qualidade (etapas 14, 16 e 17)

| ID | Tarefa | Testes |
|----|--------|--------|
| T13.1 | Playwright (360 px e desktop): J1+J2, J5→J3, J6, J7, landing com API em baixo, sessão expirada. | E2E no CI contra API com BD em memória |
| T13.2 | Acessibilidade: Lighthouse e axe em todas as páginas principais; navegação só por teclado; zoom a 200 %. | Relatório + correções |
| T13.3 | Auditoria de segurança (etapa 16): OWASP Top 10 por rota, `npm audit`, revisão de projeções, limites, CSP, segredos no histórico do Git. | Relatório por gravidade + correções |
| T13.4 | Revisão de código (etapa 17) contra os documentos; dívida técnica registada. | Relatório |
| T13.5 | Desempenho: Lighthouse móvel na landing (≥ 80 desempenho, ≥ 90 a11y e boas práticas); tamanho do *bundle* do aluno sem código de admin. | Relatório |

**Conclusão:** todos os critérios de lançamento do PRD 12 verificados, exceto os que dependem de produção.

---

## F14 — Produção (etapas 18, 19 e 20)

| ID | Tarefa | Quem |
|----|--------|------|
| T14.1 | Base `vanuza_cursos` e utilizadores `app-vanuza` e `copia-vanuza` no Atlas; variáveis de produção no Render; `npm run migrar` em produção; `criar-admin`. **[Aprovação do dono]** | Agente + dono |
| T14.2 | Tornar o repositório **público** e ativar o GitHub Pages ("GitHub Actions"); variáveis `VITE_*` no repositório; primeiro deploy do site. **[Ação manual do dono]** | Dono |
| T14.3 | `CORS_ORIGENS` e `URL_SITE` finais; verificação ponta a ponta em produção (registo, pedido, confirmação, aula, workshop, certificado). | Agente |
| T14.4 | Monitorização (etapa 19): UptimeRobot em `/api/saude` a cada 5 min (A8), alertas por e-mail; guia de operação (cópias de segurança B6, scripts de manutenção, reposição). | Agente + dono |
| T14.5 | Primeira cópia de segurança e teste de reposição. | Dono |
| T14.6 | Auditoria final (etapa 20): veredicto READY / READY WITH WARNINGS / NOT READY. | Agente |

**Conclusão:** veredicto READY (ou com avisos aceites pelo dono) e lançamento.

---

## Fora deste plano (MVP)
Tudo o que o PRD 12 lista como "Fora do MVP". O botão "Atualizar site" (`POST /api/admin/site/atualizar`, C3) entra como tarefa extra **T12.6** só se o dono criar o token do GitHub.

---

## Primeira tarefa recomendada

**T1.1 a T1.3 — Setup do projeto (etapa 8 da skill).**
Criar a estrutura do repositório, o back-end Express 5 com `/api/saude` provisório e o front-end Vue 3 + Vite + Router + Pinia, ambos a correr localmente com testes mínimos, num ramo `chore/t1-setup` integrado por *pull request*. Não precisa de nenhuma conta externa (F0 pode avançar em paralelo).
