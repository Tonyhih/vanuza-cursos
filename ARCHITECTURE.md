# ARCHITECTURE — Vanuza Cursos

> **Estado:** v0.2, aprovado (decisões A1–A8 aceites)
> **Fonte de verdade** sobre como o produto é construído. Depende de `PRD.md` (v0.3) e `DESIGN.md` (v0.1).
> Princípio: **a arquitetura mais simples que funcione de forma fiável nos planos gratuitos**. Um front-end estático, uma API monolítica, uma base de dados. Sem microsserviços, filas, caches externas nem contentores próprios.
> **[DECISÃO Ax]** marca o que precisa de aprovação (resumo na secção 16).

---

## 1. Visão geral

```mermaid
flowchart LR
  subgraph Utilizador
    B[Browser / PWA<br/>telemóvel ou computador]
  end
  subgraph GitHub
    GP[GitHub Pages<br/>front-end estático Vue]
    GA[GitHub Actions<br/>CI, build e deploy]
  end
  subgraph Render
    API[API Node.js + Express<br/>Web Service gratuito]
  end
  subgraph MongoDB_Atlas[MongoDB Atlas]
    DB[(Cluster M0<br/>512 MB)]
  end
  YT[YouTube<br/>vídeos não listados]
  WA[WhatsApp<br/>wa.me]
  EM[Brevo<br/>e-mail transacional]
  RS[Facebook, Instagram,<br/>TikTok, YouTube]

  B -- HTML, JS, CSS --> GP
  B -- JSON por HTTPS<br/>Authorization: Bearer --> API
  API -- Mongoose / TLS --> DB
  API -- HTTPS --> EM
  B -- iframe nocookie --> YT
  B -- link --> WA
  B -- link / partilha --> RS
  GA -- publica --> GP
  GA -- lê catálogo público na build --> API
```

| Peça | Onde | Responsabilidade |
|------|------|------------------|
| **Front-end** | GitHub Pages | Landing page, catálogo, workshops, área do aluno, leitor de aulas, administração, PWA. Não guarda segredos nem decide permissões. |
| **API** | Render (Web Service gratuito) | Regras de negócio, autenticação, autorização, validação, acesso à base de dados, PDFs de certificados, envio de e-mails. |
| **Base de dados** | MongoDB Atlas M0 | Dados persistentes. Só a API lhe acede. |
| **YouTube** | Externo | Alojamento e reprodução dos vídeos. |
| **Brevo** | Externo | E-mails de recuperação de palavra-passe e de pedido confirmado. |
| **GitHub Actions** | GitHub | Testes, build do front-end, páginas de partilha e deploy no Pages. |

---

## 2. Tecnologias escolhidas

### 2.1 Front-end
| Tecnologia | Porquê |
|------------|--------|
| **Vue 3** (`<script setup>`, Composition API) | Leve, simples de manter e alinhado com a stack já usada pelo dono do projeto. |
| **Vite** | Build rápida; gera ficheiros estáticos para o GitHub Pages. |
| **Vue Router** (versão atual, 5.x; modo *history*) | Endereços limpos (`/cursos/etiqueta-a-mesa`), necessários para partilhas e SEO (ver 4.3). |
| **Pinia** | Estado global mínimo: sessão e configurações públicas. |
| **CSS próprio com variáveis** (tokens do DESIGN.md) | O design é próprio e distinto. **Sem Bootstrap nem Tailwind** (ver A1). |
| **@fontsource** (Cormorant Garamond, Poppins) | Fontes servidas pela própria aplicação, só os 6 pesos do DESIGN.md. |
| **Lucide** (ícones) + SVG da **Simple Icons** para as marcas (Facebook, Instagram, TikTok, YouTube, WhatsApp) | Ícones de traço consistentes; marcas em SVG local (resolve DS2). |
| **vite-plugin-pwa** (Workbox) | Manifesto e *service worker* gerados com configuração mínima e fiável. |

### 2.2 API
| Tecnologia | Porquê |
|------------|--------|
| **Node.js 24 LTS** + **Express 5** | Simples, conhecido, suporta erros assíncronos nativamente. |
| **Mongoose** (versão atual estável) | Esquemas, validação e índices declarados no código; transações. |
| **Zod** | Validação de todas as entradas; descarta campos não previstos. |
| **bcrypt** (custo 12) | Hash das palavras-passe. |
| **jsonwebtoken** (HS256) | Tokens de sessão (ver 7). |
| **helmet**, **cors**, **express-rate-limit** | Cabeçalhos de segurança, lista branca de origens e limitação de pedidos. |
| **pdfkit** | PDF dos certificados no servidor, sem browser *headless* (cabe nos 512 MB de RAM do Render). |
| `fetch` nativo | Chamadas ao Brevo. Sem SDK. |

### 2.3 Linguagem
**JavaScript moderno (ES Modules) com JSDoc** nos dois lados, e validação em tempo de execução com Zod na API. **[DECISÃO A2]** TypeScript fica como evolução futura: aumentaria a segurança de tipos, mas também a complexidade da build e do deploy para o tamanho atual do projeto.

### 2.4 Dependências que **não** entram
Bootstrap/Tailwind, Axios (há `fetch`), bibliotecas de datas pesadas (usa-se `Intl`), ORMs adicionais, Redis, filas, Docker, SSR (Nuxt/vite-ssg), bibliotecas de UI completas, SDKs do YouTube ou do Brevo.

---

## 3. Estrutura do repositório

Um só repositório (`Tonyhih/vanuza-cursos`) com duas aplicações independentes:

```
vanuza-cursos/
├── PRD.md, DESIGN.md, ARCHITECTURE.md, DATABASE.md, API.md, AGENTS.md
├── IMPLEMENTATION_PLAN.md
├── README.md
├── .github/workflows/
│   ├── ci.yml                 # lint + testes (front e API) em cada push/PR
│   └── deploy-frontend.yml    # build + páginas de partilha + GitHub Pages
├── render.yaml                # Blueprint do Render (serviço da API)
├── frontend/
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   ├── public/                # ícones da PWA, imagem de partilha (partilha.png), imagens fixas
│   ├── scripts/
│   │   └── gerar-paginas-partilha.js   # ver 4.3
│   ├── src/
│   │   ├── main.js
│   │   ├── App.vue
│   │   ├── estilos/           # tokens.css, base.css, utilitarios.css
│   │   ├── api/               # cliente.js + um módulo por recurso
│   │   ├── stores/            # sessao.js, configuracoes.js
│   │   ├── router/            # index.js (rotas, meta e guardas)
│   │   ├── composables/       # usePedidoAsync, useArranqueFrio, useTitulo…
│   │   ├── componentes/
│   │   │   ├── base/          # Botao, Campo, Cartao, Etiqueta, Dialogo, Toast, Esqueleto…
│   │   │   ├── marca/         # CurvaMarca, CrachaData, CrachaPublico, Logotipo
│   │   │   ├── estados/       # EstadoVazio, EstadoErro, AvisoArranque, FaixaOffline
│   │   │   └── layout/        # CabecalhoPublico, NavAluno, NavAdmin, Rodape
│   │   ├── paginas/
│   │   │   ├── publico/       # Inicio, Cursos, Curso, Workshops, Workshop, Entrar…
│   │   │   ├── aluno/         # MeusCursos, Pedidos, Inscricoes, Perfil, Aula…
│   │   │   └── admin/         # Painel, Pedidos, Cursos, EditorCurso, Workshops…
│   │   └── utilitarios/       # formatarKz, formatarData, youtube, whatsapp
│   └── testes/                # Vitest (unitários e de componentes)
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── src/
│   │   ├── servidor.js        # arranque: liga à BD e escuta a porta
│   │   ├── app.js             # cria a app Express (sem escutar; usado nos testes)
│   │   ├── config.js          # lê e valida as variáveis de ambiente (Zod)
│   │   ├── bd.js              # ligação Mongoose
│   │   ├── middleware/        # autenticacao, exigirAdmin, validar, limites, erros, idPedido
│   │   ├── modulos/           # um por domínio (ver 5.2)
│   │   │   ├── auth/
│   │   │   ├── utilizadores/
│   │   │   ├── cursos/
│   │   │   ├── pedidos/
│   │   │   ├── progresso/
│   │   │   ├── workshops/
│   │   │   ├── certificados/
│   │   │   ├── configuracoes/
│   │   │   └── admin/         # painel e indicadores
│   │   ├── servicos/          # email (Brevo), pdf (pdfkit), youtube (extrair ID)
│   │   ├── utilitarios/       # erros (ErroApp), referencias, tokens, registo (logs)
│   │   └── recursos/fontes/   # TTF para o PDF do certificado
│   ├── scripts/
│   │   ├── criar-admin.js     # cria a primeira administradora (uma vez)
│   │   └── dados-exemplo.js   # dados de desenvolvimento
│   └── testes/                # node:test + supertest + mongodb-memory-server
└── e2e/                       # Playwright: jornadas críticas
```

Cada módulo da API segue o mesmo padrão: `rotas.js` → `controlador.js` (fino: lê o pedido e responde) → `servico.js` (regras de negócio) → `modelo.js` (Mongoose) + `esquemas.js` (Zod).

---

## 4. Front-end

### 4.1 Rotas e endereço
- Endereço de produção: `https://tonyhih.github.io/vanuza-cursos/`. A `base` do Vite vem da variável `VITE_BASE` (`/vanuza-cursos/` agora, `/` com domínio próprio no futuro).
- Rotas conforme PRD secção 7, com carregamento diferido (`import()`) por página. A administração fica num bloco separado que o aluno nunca descarrega.
- Cada rota declara em `meta`: `publico`, `requerSessao`, `requerAdmin`, `apenasVisitantes`, `semNavAluno` (esconde a barra inferior), `titulo`.

### 4.2 Modo *history* no GitHub Pages
O GitHub Pages não conhece as rotas da SPA. Solução:
1. **Páginas públicas indexáveis** (`/`, `/cursos`, `/cursos/:slug`, `/workshops`, `/workshops/:slug`) são geradas como ficheiros `index.html` próprios na build (ver 4.3), por isso respondem com 200. A verificação de certificados (`/certificados/:codigo`) é dinâmica e segue a regra 2.
2. **Restantes rotas** (área do aluno, admin, entrar, registar…): `404.html` é uma cópia de `index.html`; o GitHub Pages devolve-a e a SPA resolve a rota. O código HTTP é 404, mas estas páginas são privadas e não precisam de indexação.
3. Depois da primeira visita, o *service worker* responde a qualquer navegação com a casca da aplicação (sem passar pelo 404).

**[DECISÃO A3]** Alternativa mais simples: modo *hash* (`/#/cursos/...`). Rejeitada porque as redes sociais ignoram o `#` e todas as partilhas mostrariam a mesma pré-visualização.

### 4.3 Páginas de partilha e catálogo estático (build)
O script `scripts/gerar-paginas-partilha.js` corre na build do GitHub Actions:
1. Chama a API pública (`GET /api/publico/catalogo`) e grava `catalogo.json` (cursos e workshops publicados, configurações públicas) na pasta da build.
2. Para cada curso e workshop publicado, cria `cursos/<slug>/index.html` e `workshops/<slug>/index.html` copiando o `index.html` e substituindo o título, a descrição e as etiquetas Open Graph/Twitter (título, descrição, imagem, URL).
3. Gera `sitemap.xml`.

Se a API não responder na build (arranque a frio), o script tenta durante até 3 minutos; se falhar, usa o `catalogo.json` da build anterior e o deploy continua.

**Quando corre a build:** em cada `push` para `main`, todos os dias às 05h00 (hora de Angola) e manualmente no GitHub ("Run workflow"). **[DECISÃO A4]** Botão "Atualizar site" na administração, que dispara a build através da API do GitHub (exige um token do GitHub guardado no Render): proposto como desejável, não obrigatório.

### 4.4 Dados no front-end
- **Cliente HTTP único** (`api/cliente.js`): junta `VITE_API_URL`, injeta `Authorization: Bearer`, define `Content-Type`, aplica tempo limite (15 s; 90 s durante o arranque a frio), converte erros de rede no estado 0 e lança `ErroApi { estado, codigo, mensagem, detalhes }`. Nenhum componente chama `fetch` diretamente.
- **Arranque a frio**: o composable `useArranqueFrio` faz `GET /api/saude` ao abrir a aplicação e expõe `aAcordar` (verdadeiro após 3 s sem resposta), que mostra o aviso do DESIGN 8.2.
- **Landing e catálogo**: mostram de imediato o `catalogo.json` estático e depois substituem-no pelos dados da API, se forem diferentes (*stale-while-revalidate*). Assim a landing page nunca espera pela API.
- **Estado**: `stores/sessao.js` (token, utilizador, `iniciar()`, `entrar()`, `sair()`), `stores/configuracoes.js` (WhatsApp, redes, textos). O resto dos dados vive em cada página, carregado ao entrar.
- **Sem cache de dados privados** no *service worker*.

### 4.5 PWA
- `vite-plugin-pwa` em modo `generateSW`, registo com aviso de nova versão (DESIGN e PRD RF-60).
- Pré-cache: casca da aplicação (HTML, JS, CSS, fontes e ícones). O código só da administração fica de fora (o plugin `separarAdmin` de `frontend/scripts/pwa.js` descobre-o no grafo de módulos da build) e só se guarda depois de a administradora o usar (`CacheFirst`).
- Navegação: qualquer endereço abre a casca guardada (`navigateFallback`), com ou sem internet. Sem internet, a aplicação mostra a faixa offline (DESIGN 6.7) e cada página mostra os dados já guardados (catálogo, configurações) ou o seu estado de erro com "Tentar de novo". Isto cumpre o PRD RF-58 sem uma página offline separada. A atualização chega pelo aviso de nova versão.
- `catalogo.json`: *network-first*, com a cópia guardada sem internet.
- Pedidos à API e ao YouTube: sem regra no *service worker*, por isso vão sempre à rede e nunca ficam em cache.
- Convite para instalar: a partir da 2.ª visita, com o evento `beforeinstallprompt` (Android) ou instruções para o Safari (iOS); pode dispensar-se (`src/pwa/instalacao.js`).
- Nova versão: `registerType: 'prompt'`. A faixa "Nova versão disponível" com "Atualizar" ativa-a e recarrega; procura-se uma versão nova de hora a hora (`src/pwa/atualizacao.js`).
- Manifesto: nome "Vanuza Cursos", `theme_color` e `background_color` `#FBF8F2`, ícones 192/512 e *maskable*, `start_url` e `scope` iguais à `base`.

### 4.6 YouTube
- O leitor usa um `iframe` de `https://www.youtube-nocookie.com/embed/<id>` com `rel=0` e `modestbranding=1`, criado só quando a API devolve o `idVideo` (aluno inscrito ou aula gratuita).
- Miniaturas: `https://i.ytimg.com/vi/<id>/hqdefault.jpg`. Se um curso não tiver capa, usa-se a miniatura do vídeo de apresentação (resolve D8 sem upload).
- Utilitário partilhado `extrairIdYoutube(url)` aceita `watch?v=`, `youtu.be/`, `shorts/`, `embed/` e devolve um ID de 11 caracteres ou erro.
- Sem chave da API do YouTube.

### 4.7 WhatsApp e redes sociais
- Links `https://wa.me/<numero>?text=<mensagem codificada>` gerados no front-end a partir das configurações públicas e do pedido (referência, curso/sessão, valor, nome).
- Links das redes sociais e partilha (`facebook.com/sharer`, `wa.me/?text=`, copiar link) sem SDKs de terceiros (nada de *pixels* nem *scripts* do Facebook).

### 4.8 Segurança no front-end
- Política de segurança de conteúdo (CSP) por `<meta http-equiv>` (o GitHub Pages não permite cabeçalhos), acrescentada só na build (`cspNaBuild` em `frontend/scripts/pwa.js`): só scripts e estilos do próprio site (sem `'unsafe-inline'`); `frame-src` para `youtube-nocookie.com`; `connect-src` para a API (a origem de `VITE_API_URL`); `img-src` para o site, `data:` e `https:` (miniaturas e capas por URL); `object-src 'none'`, `base-uri` e `form-action` limitados ao site. `frame-ancestors` não funciona em `<meta>`.
- Proibido `v-html` com conteúdo vindo da API ou do utilizador. Textos longos (descrições) são texto simples com quebras de linha; se no futuro for preciso formatação, usa-se Markdown limitado e sanitizado.
- As guardas de rota servem só para a experiência de utilização; a segurança está na API.

---

## 5. API

### 5.1 Estilo
- REST com JSON, prefixo `/api`. Detalhes de rotas, formatos e erros no `API.md`.
- Grupos: `/api/saude`, `/api/auth`, `/api/publico` (sem sessão), `/api/eu` (aluno com sessão), `/api/admin` (só administradora), `/api/publico/certificados/:codigo` (verificação pública).
- Respostas de erro sempre no mesmo formato: `{ "erro": { "codigo": "…", "mensagem": "…", "detalhes": [...] } }`.

### 5.2 Módulos de domínio
| Módulo | Responsabilidade |
|--------|------------------|
| `auth` | Registo, entrar, sair, recuperar e redefinir palavra-passe, sessão atual. |
| `utilizadores` | Perfil do próprio; lista, detalhe e desativação (admin). |
| `cursos` | Cursos, módulos e aulas; catálogo público; conteúdo para inscritos. |
| `pedidos` | Pedidos de cursos e de workshops; confirmar, rejeitar, cancelar; inscrições em cursos e acesso manual. |
| `progresso` | Aulas concluídas, última aula, percentagem. |
| `workshops` | Workshops, sessões, vagas, inscritos. |
| `certificados` | Emissão ao concluir, PDF, verificação, revogação. |
| `configuracoes` | Documento único de configurações; versão pública e versão admin. |
| `admin` | Indicadores do painel. |

### 5.3 Ciclo de um pedido HTTP
```mermaid
sequenceDiagram
  participant C as Cliente
  participant E as Express
  participant M as Middleware
  participant S as Serviço
  participant B as MongoDB
  C->>E: HTTPS + JSON + Bearer
  E->>M: helmet, cors, limite de corpo, idPedido, limites de taxa
  M->>M: autenticacao (verifica JWT e lê o utilizador da BD)
  M->>M: exigirAdmin (se a rota for /api/admin)
  M->>M: validar (Zod: params, query, body)
  M->>S: controlador chama o serviço
  S->>B: consultas / transação
  B-->>S: dados
  S-->>C: JSON (só campos permitidos)
  Note over E: qualquer erro vai para o middleware central de erros
```

### 5.4 Fluxos principais
**Pedido de curso (J2):**
```mermaid
sequenceDiagram
  participant A as Aluno (browser)
  participant API
  participant BD
  participant W as WhatsApp
  participant AD as Administradora
  A->>API: POST /api/eu/pedidos { tipo: curso, cursoId }
  API->>BD: verifica curso publicado, sem acesso, sem pedido pendente
  API->>BD: cria pedido (referência única, valor gravado, pendente)
  API-->>A: 201 { referencia, valor, ... }
  A->>W: abre wa.me com mensagem preenchida
  AD->>API: POST /api/admin/pedidos/:id/confirmar { formaPagamento }
  API->>BD: transação: pedido → confirmado + cria inscrição
  API-->>AD: 200
  API->>API: envia e-mail "pedido confirmado" (fora da transação; falha não reverte)
```

**Workshop:** igual, com `tipo: workshop`, `sessaoId` e participante. A confirmação incrementa as vagas ocupadas com uma atualização atómica condicional (só se ainda houver vaga) dentro da mesma transação; sem vaga, devolve 409.

**Certificado:** quando o progresso atinge 100 %, o serviço de progresso cria o certificado (idempotente: um por aluno e curso). O PDF é gerado a pedido em `GET /api/eu/certificados/:codigo/pdf` a partir dos dados gravados.

### 5.5 Configuração da aplicação Express
- `app.set('trust proxy', 1)` (o Render está atrás de um *proxy*; necessário para a limitação por IP).
- `helmet()` com as predefinições; a API não serve HTML.
- `cors` com lista branca (`CORS_ORIGENS`), métodos e cabeçalhos explícitos, sem credenciais por cookie.
- `express.json({ limit: '100kb' })`.
- `mongoose.set('sanitizeFilter', true)` e `runValidators` nas atualizações.
- Compressão: não (o Render já comprime).

---

## 6. Base de dados (interação)

- **MongoDB Atlas M0** (512 MB, *replica set* com suporte a transações). Esquema detalhado no `DATABASE.md`.
- Uma única ligação Mongoose por processo, aberta no arranque (`maxPoolSize: 10`). O servidor só começa a escutar depois de ligar; se a ligação cair, o Mongoose reconecta e `/api/saude` reporta o estado.
- Acesso **só através dos serviços**; controladores e rotas não usam modelos diretamente.
- **Transações** em operações que tocam em mais de um documento e não podem ficar a meio: confirmar pedido + criar inscrição + ocupar vaga; retirar acesso; emitir certificado.
- Consultas de listagem com projeção explícita (só os campos necessários) e `lean()`.
- Paginação por página/limite (volumes pequenos) com limite máximo de 50.
- Índices definidos nos modelos a partir das consultas reais (detalhe no `DATABASE.md`); a criação automática de índices fica desligada em produção e é feita por script de migração.
- **Utilizador da base de dados da aplicação** com permissão `readWrite` só na base `vanuza_cursos`.
- **Acesso de rede**: o Render gratuito não tem IPs de saída fixos, por isso o Atlas tem de aceitar `0.0.0.0/0`. Mitigação: palavra-passe longa e aleatória, TLS obrigatório, utilizador com privilégios mínimos, nenhum outro utilizador com acesso de rede. **[DECISÃO A5]** (risco aceite pelo plano gratuito).

---

## 7. Autenticação e autorização

### 7.1 Escolha
O front-end (`github.io`) e a API (`onrender.com`) estão em domínios diferentes. Cookies entre domínios (*third-party*) são bloqueados pelo Safari e cada vez mais pelo Chrome, o que partiria as sessões no iPhone. Por isso:

- **JWT de acesso** (HS256, `iss` e `aud` definidos, algoritmo fixo na verificação) enviado no cabeçalho `Authorization: Bearer`.
- **Validade: 7 dias**, sem *refresh token* (um *refresh token* guardado no mesmo sítio não acrescentaria segurança).
- Guardado em `localStorage` para a sessão sobreviver ao fecho da app/PWA.
- **Revogação**: cada utilizador tem `versaoToken`; o JWT leva essa versão e a API compara-a em cada pedido. Mudar a palavra-passe, redefini-la, sair de todas as sessões ou desativar a conta incrementa a versão e invalida todos os tokens.
- Em cada pedido autenticado a API **lê o utilizador da base de dados** (papel, ativo, versão): o papel nunca é confiado ao token.

**[DECISÃO A6]** Risco aceite: um token em `localStorage` pode ser roubado se houver uma falha de XSS. Mitigação: CSP estrita, proibição de `v-html`, validade de 7 dias e revogação por versão. Evolução futura: com domínio próprio (ex.: `vanuzacursos.ao` + `api.vanuzacursos.ao`), passar a cookie `HttpOnly; Secure; SameSite=Lax`.

### 7.2 Palavras-passe
- bcrypt, custo 12; mínimo 8 caracteres, máximo 72 bytes; sem regras de composição forçadas (NIST 800-63B), mas rejeitar as 1000 mais comuns.
- Entrar: mensagem genérica ("E-mail ou palavra-passe incorretos."); comparação com *hash* fictício quando o e-mail não existe (tempo constante).
- Recuperação: token aleatório de 32 bytes, guardado só como SHA-256, válido 1 hora, uso único; resposta igual exista ou não o e-mail; link para `/<base>/redefinir?token=…` enviado pelo Brevo.

### 7.3 Autorização
| Camada | Regra |
|--------|-------|
| `autenticacao` | Exige JWT válido e utilizador ativo com a mesma `versaoToken`. Define `req.utilizador`. |
| `exigirAdmin` | Aplicado a todo o router `/api/admin`. |
| Serviços | Verificam a **posse** de cada recurso: pedidos `alunoId = req.utilizador.id`; conteúdo de aulas só com inscrição ativa ou aula gratuita; certificados só do próprio. |
| Esquemas Zod | O registo e o perfil nunca aceitam `papel`, `ativo`, `versaoToken`. |

- A primeira administradora é criada com `npm run criar-admin` (lê os dados de variáveis de ambiente locais no momento da execução).
- 401 = sem sessão válida; 403 = sessão válida sem permissão; 404 para recursos de outros utilizadores quando revelar a sua existência seria uma fuga de informação (ex.: pedido de outro aluno).

---

## 8. Serviços externos

| Serviço | Integração | Falhas |
|---------|------------|--------|
| **YouTube** | Só no browser (iframe e miniaturas). A API guarda apenas o ID. | Vídeo removido/privado: o leitor mostra a mensagem do DESIGN. |
| **WhatsApp** | Só links `wa.me`. | Nenhuma dependência técnica. |
| **Brevo** (plano gratuito, 300 e-mails/dia) | `POST https://api.brevo.com/v3/smtp/email` com `fetch`, tempo limite de 10 s, a partir de `servicos/email.js`. Remetente verificado no Brevo. | Recuperação: erro registado e resposta genérica ao utilizador (pode tentar de novo). Pedido confirmado: falha registada; nunca reverte a confirmação. Sem novas tentativas automáticas no MVP. |
| **Redes sociais** | Só links e etiquetas Open Graph. | — |
| **GitHub Pages / Actions** | Deploy e páginas de partilha. | Build falha → o site anterior continua no ar. |

**[DECISÃO A7]** Domínio de envio: o Brevo exige um remetente verificado. Sem domínio próprio, usa-se um e-mail da marca (ex.: Gmail), com maior risco de ir para o spam. Recomendado: domínio próprio no futuro.

---

## 9. Inteligência artificial
**Não é necessária.** Nenhum requisito do PRD exige IA; não se incluem serviços nem dependências de IA.

---

## 10. Configuração e ambientes

### 10.1 Ambientes
| Ambiente | Front-end | API | Base de dados |
|----------|-----------|-----|---------------|
| **Local** | `npm run dev` (Vite, porta 5173) | `npm run dev` (node --watch, porta 3000) | Atlas (base `vanuza_cursos_dev`) ou MongoDB local |
| **Testes** | Vitest | node:test + `mongodb-memory-server` | Em memória |
| **Produção** | GitHub Pages | Render | Atlas (base `vanuza_cursos`) |

Não há ambiente de *staging* no MVP (plano gratuito e equipa de uma pessoa).

### 10.2 Variáveis de ambiente
**API (Render → Environment; local em `backend/.env`, nunca no Git):**
| Variável | Exemplo / descrição |
|----------|---------------------|
| `NODE_ENV` | `production` |
| `PORT` | definido pelo Render |
| `MONGODB_URI` | cadeia de ligação do Atlas (segredo) |
| `JWT_SECRET` | ≥ 32 caracteres aleatórios (segredo) |
| `JWT_VALIDADE` | `7d` |
| `CORS_ORIGENS` | `https://tonyhih.github.io` (só origem, sem caminho; vários separados por vírgula) |
| `URL_SITE` | `https://tonyhih.github.io/vanuza-cursos` (para links nos e-mails e certificados) |
| `BREVO_API_KEY` | chave do Brevo (segredo) |
| `EMAIL_REMETENTE` | e-mail verificado no Brevo |
| `NOME_REMETENTE` | `Vanuza Cursos` |

**Front-end (GitHub → Settings → Variables; local em `frontend/.env`):** só valores públicos.
| Variável | Exemplo |
|----------|---------|
| `VITE_API_URL` | `https://vanuza-cursos-api.onrender.com` |
| `VITE_BASE` | `/vanuza-cursos/` |
| `VITE_URL_SITE` | `https://tonyhih.github.io/vanuza-cursos` |

- `backend/src/config.js` valida as variáveis no arranque com Zod; se faltar alguma obrigatória, o processo termina com uma mensagem clara (sem mostrar valores).
- `.env.example` nos dois projetos, só com nomes e valores de exemplo inofensivos.

---

## 11. Tratamento de erros e registos

### 11.1 API
- Classe `ErroApp(estado, codigo, mensagem, detalhes?)` lançada pelos serviços (ex.: `409 PEDIDO_PENDENTE_EXISTE`).
- Middleware central: converte `ErroApp`, erros do Zod (400), `CastError`/ID inválido (404), duplicados do MongoDB (409) e tudo o resto (500 com mensagem genérica). Nunca devolve *stack traces* nem mensagens internas em produção.
- Cada pedido recebe um `idPedido` (cabeçalho `X-Id-Pedido`), devolvido também nas respostas de erro, para cruzar com os registos.
- Registos em JSON numa linha para `stdout` (o Render guarda-os): data, nível, idPedido, método, rota, estado, duração. **Nunca** registar palavras-passe, tokens, corpo de pedidos de autenticação, cadeias de ligação nem e-mails completos (mascarar: `m***@gmail.com`).
- Erros não tratados (`unhandledRejection`, `uncaughtException`): registar e terminar o processo; o Render reinicia-o.

### 11.2 Front-end
- `ErroApi` com mensagens em linguagem simples por código; o idPedido aparece num "detalhe técnico" discreto para a pessoa poder enviar ao suporte.
- 401 em qualquer pedido: limpar a sessão e ir para `/entrar` com regresso à página atual.
- Erros de renderização apanhados num `errorHandler` global com página de erro amigável.

---

## 12. Fronteiras de segurança

```mermaid
flowchart LR
  subgraph NaoConfiavel[Não confiável]
    B[Browser / PWA]
    CJ[catalogo.json e páginas de partilha<br/>só dados públicos]
  end
  subgraph Confiavel[Confiável]
    API[API Render<br/>valida, autentica, autoriza]
    DB[(Atlas)]
    SEG[Segredos: variáveis do Render]
  end
  B -->|HTTPS + Bearer| API
  API --> DB
  SEG -.-> API
```

| Fronteira | Regra |
|-----------|-------|
| Browser → API | Tudo o que vem do browser é não confiável: validação Zod, autenticação, autorização e posse verificadas em cada pedido. |
| Dados públicos vs. privados | `/api/publico` devolve só campos públicos (nunca `idVideo` de aulas pagas, dados pessoais, notas internas). Os modelos têm projeções públicas definidas num só sítio. |
| Segredos | Só nas variáveis de ambiente do Render e no `.env` local. Nunca no front-end, no `catalogo.json`, no repositório (que será público) nem nos registos. |
| Administração | Router separado com `exigirAdmin`; o código da área de administração é carregado à parte, mas a segurança não depende disso. |
| Abuso | Limites por IP: entrar 10/15 min; registo 5/hora; recuperar 5/hora; criar pedido 20/hora por utilizador; geral 300/15 min. |
| Vídeos | O `idVideo` de aulas pagas só sai para inscritos; risco residual de partilha aceite (PRD D2-bis). |

---

## 13. Testes

| Nível | Ferramenta | O que cobre (prioridade) |
|-------|-----------|--------------------------|
| **Unitários (API)** | `node:test` | Regras de negócio puras: referências de pedido, extração do ID do YouTube, cálculo de progresso, validação da idade na sessão, vagas. |
| **Integração (API)** | `node:test` + `supertest` + `mongodb-memory-server` | Cada endpoint: sucesso, validação (400), 401, 403, posse (outro aluno), conflitos (409). Testes obrigatórios de segurança: `idVideo` pago nunca sai para não inscritos; registo ignora `papel`; aluno recebe 403 em `/api/admin`; confirmação não ultrapassa vagas (incluindo concorrência); token antigo deixa de funcionar após mudar a palavra-passe. |
| **Unitários / componentes (front)** | Vitest + Vue Test Utils + jsdom | Utilitários (Kz, datas, WhatsApp, YouTube), cliente HTTP, guardas de rota, componentes base com estados. |
| **Ponta a ponta** | Playwright (telemóvel 360 px e desktop) | J1+J2 (descobrir → pedido → botão WhatsApp), confirmação pela admin → aluno vê a aula, J6 (workshop), J7 (certificado), landing com API indisponível. Correm localmente e no CI contra a API com BD em memória. |
| **Qualidade** | ESLint (+ plugin Vue), Prettier, Lighthouse CI (opcional) | Lint e formatação obrigatórios no CI. |

O CI (`ci.yml`) bloqueia a integração em `main` se lint ou testes falharem.

---

## 14. Deploy

### 14.1 Front-end (GitHub Pages)
1. `deploy-frontend.yml`: Node 24 → `npm ci` → testes → `npm run build` (com `VITE_*` das variáveis do repositório) → `npm run paginas-partilha` (catálogo, páginas de partilha, `404.html` como cópia do `index.html`, `sitemap.xml` e `robots.txt`) → `actions/upload-pages-artifact` → `actions/deploy-pages`. O *job* só corre quando a variável `VITE_URL_SITE` existe no repositório (F14), para não falhar antes de o Pages estar ativo.
2. Em Settings → Pages: origem "GitHub Actions".
3. **O repositório tem de estar público** para o Pages gratuito (PRD D11).
4. Os *workflows* agendados do GitHub param após 60 dias sem atividade no repositório: o deploy em cada `push` continua a funcionar.

### 14.2 API (Render)
1. `render.yaml` (Blueprint): serviço web, `rootDir: backend`, `buildCommand: npm ci --omit=dev`, `startCommand: node src/servidor.js`, `healthCheckPath: /api/saude`, plano gratuito, *auto-deploy* a partir de `main`.
2. Variáveis de ambiente configuradas no painel do Render (não no `render.yaml`).
3. Migrações (índices) correm com `npm run migrar` no fim do build do Render, antes de a nova versão arrancar (ver `DATABASE.md`).

### 14.3 Arranque a frio
O serviço gratuito adormece após 15 min sem tráfego. Mitigações já previstas: landing estática, `catalogo.json`, aviso de arranque. **[DECISÃO A8]** Opcional: monitor gratuito (ex.: UptimeRobot) a chamar `/api/saude` a cada 5 minutos, que mantém a API acordada e serve de monitorização de disponibilidade. Cabe nas 750 horas/mês gratuitas do Render para um único serviço.

### 14.4 Cópias de segurança
O Atlas M0 não tem cópias automáticas. Estratégia proposta (detalhe no `DATABASE.md` e na etapa 19): `mongodump` semanal feito pela administradora técnica a partir de um computador, guardado fora do repositório. **Nunca** guardar cópias da base de dados como artefactos do GitHub Actions, porque o repositório será público.

---

## 15. MVP vs. escalabilidade futura

| Tema | MVP (agora) | Quando crescer |
|------|-------------|----------------|
| Alojamento da API | Render gratuito, adormece | Render pago (sempre ligado) |
| Domínio | `tonyhih.github.io/vanuza-cursos` | Domínio próprio para site e API; cookies `HttpOnly` |
| Pagamentos | Combinados por WhatsApp | Gateway angolano (referências Multicaixa) com *webhooks* |
| Vídeos | YouTube não listado | Plataforma de vídeo com proteção (ex.: Vimeo, Bunny Stream) |
| Imagens | URL ou miniatura do YouTube | Upload para armazenamento de objetos (ex.: Cloudinary) |
| Base de dados | Atlas M0, cópias manuais | Atlas M10+ com cópias automáticas |
| Linguagem | JavaScript + JSDoc + Zod | TypeScript |
| E-mail | Brevo gratuito | Domínio próprio com SPF/DKIM |

Nada da coluna "Quando crescer" é implementado no MVP. A arquitetura não fecha portas: os serviços isolam o acesso a dados, ao e-mail e ao YouTube num só sítio cada.

---

## 16. Decisões

Todas aprovadas.

| ID | Decisão | Resultado |
|----|---------|-----------|
| **A1** | Bootstrap ou CSS próprio | ✅ CSS próprio com os tokens do DESIGN.md. |
| **A2** | JavaScript ou TypeScript | ✅ JavaScript + JSDoc + Zod. |
| **A3** | Rotas *history* vs. *hash* | ✅ *History* + páginas de partilha geradas + `404.html`. |
| **A4** | Botão "Atualizar site" na administração | ✅ Desejável, não obrigatório; build diária e em cada `push`. |
| **A5** | Atlas aberto a `0.0.0.0/0` | ✅ Aceite, com as mitigações descritas. |
| **A6** | JWT em `localStorage` (7 dias) | ✅ Aceite no MVP; cookie `HttpOnly` quando houver domínio próprio. |
| **A7** | Remetente dos e-mails | ✅ E-mail indicado pelo dono do projeto, verificado no Brevo e configurado só em `EMAIL_REMETENTE` no Render (não fica escrito no repositório). Por ser um endereço de webmail, há mais risco de os e-mails irem para o spam; recomenda-se um domínio próprio no futuro. |
| **A8** | Monitor que mantém a API acordada | ✅ UptimeRobot gratuito a cada 5 minutos em `/api/saude`. |
