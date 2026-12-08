# Vanuza Cursos

Plataforma de venda de cursos online e de inscrição em workshops presenciais.

O projeto segue o fluxo de vibecoding em `.claude/skills/vibecoding/` (20 etapas, da ideia à produção).
As regras para quem desenvolve (pessoas e agentes) estão em [AGENTS.md](AGENTS.md).

## Estrutura

```
frontend/   Site e aplicação (Vue 3 + Vite), publicado no GitHub Pages
backend/    API (Node.js 24 + Express 5), publicada no Render
e2e/        Testes ponta a ponta (Playwright, fase F13)
```

## Requisitos

- Node.js 24 ou superior
- npm 10 ou superior

## Correr localmente

```bash
# API (http://localhost:3000)
cd backend
cp .env.example .env      # preencher os valores necessários (nunca enviar para o Git)
npm install
npm run dev

# Site (http://localhost:5173)
cd frontend
cp .env.example .env
npm install
npm run dev
```

Em desenvolvimento, a página `/_design` mostra as cores e a tipografia do sistema de design.

A aplicação instalável (service worker, manifesto) e a política de segurança de conteúdo (CSP) só existem na build: para as experimentar, `npm run build && npm run preview` em `frontend/`.

## Testes e qualidade

Em cada projeto (`backend/` e `frontend/`):

```bash
npm test          # testes
npm run lint      # ESLint
npm run formatar  # Prettier (corrige)
npm run formatar:verificar  # Prettier (só verifica, como no CI)
npm run build     # só no frontend
npm run migrar    # só no backend: aplica as migrações pendentes à base de MONGODB_URI
```

Os testes da API usam uma base MongoDB em memória (`mongodb-memory-server`), descarregada na primeira execução; não precisam do Atlas.

Os testes ponta a ponta (Playwright) percorrem as jornadas principais num browser, com a API e o site a correr localmente sobre uma base em memória; ver [`e2e/README.md`](e2e/README.md):

```bash
cd e2e && npm ci && npx playwright install chromium && npm test
```

O GitHub Actions (`.github/workflows/ci.yml`) corre formatação, lint, testes, build, testes ponta a ponta e auditoria de dependências em cada *push* e *pull request*.

A auditoria de acessibilidade, segurança, código e desempenho feita antes do lançamento está em [`AUDITORIA_F13.md`](AUDITORIA_F13.md).

## Scripts de manutenção (API)

Correm no computador da equipa, em `backend/`, contra a base de `MONGODB_URI` do `.env`.

| Comando | O que faz |
|---------|-----------|
| `npm run criar-admin` | Cria a conta de administração (pede os dados no terminal). Em produção, ver "API em produção". |
| `npm run dados-exemplo` | Cria dados fictícios para desenvolvimento: 3 alunos, 3 cursos, 1 workshop, pedidos e um certificado. Os e-mails são `@exemplo.ao` e a palavra-passe é `exemplo-vanuza-2026`. Recusa produção (`NODE_ENV=production` ou a base `vanuza_cursos`) e uma base que já tenha cursos ou pedidos. Com `-- --limpar`, apaga primeiro todos os dados da base (exceto o registo das migrações). |
| `npm run limpar-participantes` | Prazos de conservação (DATABASE.md 9.2): apaga o nome e a idade dos participantes dos workshops com mais de 12 meses e cancela os pedidos pendentes com mais de 30 dias. Correr uma vez por mês; pode repetir-se sem efeitos extra. |
| `npm run eliminar-conta -- <email>` | Eliminação de conta a pedido (DATABASE.md 9.3), numa transação: anonimiza a conta, apaga os participantes dos seus pedidos (o histórico de pagamentos fica), revoga os certificados, retira os acessos e apaga os pedidos de recuperação. Pede confirmação (escrever `ELIMINAR`); `--sim` salta a pergunta. Não pode ser desfeito. Não elimina contas de administração. |

Antes de `limpar-participantes` e `eliminar-conta` em produção, faça uma cópia de segurança (DATABASE.md 10).

## API em produção (Render)

O build do Render corre `npm ci --omit=dev && npm run migrar && npm run preparar-producao`. O plano gratuito não tem consola, por isso a primeira administradora e o WhatsApp inicial são criados no deploy, a partir de variáveis de ambiente:

| Variável | Quando | O que faz |
|----------|--------|-----------|
| `ADMIN_NOME`, `ADMIN_EMAIL`, `ADMIN_TELEFONE`, `ADMIN_PALAVRA_PASSE` | Só no primeiro deploy | Criam a administradora se o e-mail ainda não existir. Uma conta existente nunca é alterada. **Apague as quatro no Render logo a seguir.** |
| `WHATSAPP_INICIAL` | Pode ficar | Grava o número nas configurações se ainda não houver nenhum. Depois, quem manda é Admin › Configurações. |

Sem estas variáveis, `preparar-producao` não faz nada.

## Publicação do site (GitHub Pages)

O workflow `.github/workflows/deploy-frontend.yml` publica o site em cada push para `main`, todos os dias às 05h00 de Luanda (para atualizar o catálogo e as páginas de partilha) e manualmente em Actions → "Publicar site" → "Run workflow".

Depois de `npm run build`, `npm run paginas-partilha` (em `frontend/`) pede o catálogo à API e gera na pasta `dist/`:

- `catalogo.json`: cursos e workshops publicados e as configurações públicas. A landing mostra-o logo, mesmo com a API a acordar;
- `index.html` próprio para a landing, `/cursos/`, `/workshops/` e cada curso e workshop publicado, com título, descrição e imagem para as pré-visualizações no WhatsApp, Facebook e outras redes (Open Graph);
- `404.html` (as restantes rotas abrem na aplicação), `sitemap.xml` e `robots.txt`.

Se a API não responder em 3 minutos, usa o `catalogo.json` já publicado e a publicação continua.

Para ativar (F14): repositório público, Settings → Pages → "GitHub Actions", e as variáveis do repositório (Settings → Secrets and variables → Actions → Variables) `VITE_API_URL`, `VITE_BASE` e `VITE_URL_SITE`. Sem `VITE_URL_SITE`, o workflow não corre.

## Variáveis de ambiente

Os nomes e a explicação de cada variável estão em `backend/.env.example` e `frontend/.env.example`.
Os valores secretos ficam só no `.env` local (ignorado pelo Git) e nas variáveis de ambiente do Render.

## Documentos do projeto

| Documento | Estado |
|-----------|--------|
| [PRD.md](PRD.md) | v0.3 |
| [DESIGN.md](DESIGN.md) | v0.2, aprovado |
| [ARCHITECTURE.md](ARCHITECTURE.md) | v0.2, aprovado |
| [DATABASE.md](DATABASE.md) | v0.2, aprovado |
| [API.md](API.md) | v0.2, aprovado |
| [AGENTS.md](AGENTS.md) | v0.2, aprovado |
| [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | v0.1 |
| [AUDITORIA_F13.md](AUDITORIA_F13.md) | Auditoria antes do lançamento |
| [OPERACAO.md](OPERACAO.md) | Guia de operação |
| [LANCAMENTO.md](LANCAMENTO.md) | Estado da produção e passos para o lançamento |
