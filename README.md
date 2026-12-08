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

O GitHub Actions (`.github/workflows/ci.yml`) corre formatação, lint, testes, build e auditoria de dependências em cada *push* e *pull request*.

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
