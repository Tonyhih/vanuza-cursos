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

## Scripts de manutenção (API)

Correm no computador da equipa, em `backend/`, contra a base de `MONGODB_URI` do `.env`.

| Comando | O que faz |
|---------|-----------|
| `npm run criar-admin` | Cria a conta de administração (pede os dados no terminal). |
| `npm run dados-exemplo` | Cria dados fictícios para desenvolvimento: 3 alunos, 3 cursos, 1 workshop, pedidos e um certificado. Os e-mails são `@exemplo.ao` e a palavra-passe é `exemplo-vanuza-2026`. Recusa produção (`NODE_ENV=production` ou a base `vanuza_cursos`) e uma base que já tenha cursos ou pedidos. Com `-- --limpar`, apaga primeiro todos os dados da base (exceto o registo das migrações). |
| `npm run limpar-participantes` | Prazos de conservação (DATABASE.md 9.2): apaga o nome e a idade dos participantes dos workshops com mais de 12 meses e cancela os pedidos pendentes com mais de 30 dias. Correr uma vez por mês; pode repetir-se sem efeitos extra. |
| `npm run eliminar-conta -- <email>` | Eliminação de conta a pedido (DATABASE.md 9.3), numa transação: anonimiza a conta, apaga os participantes dos seus pedidos (o histórico de pagamentos fica), revoga os certificados, retira os acessos e apaga os pedidos de recuperação. Pede confirmação (escrever `ELIMINAR`); `--sim` salta a pergunta. Não pode ser desfeito. Não elimina contas de administração. |

Antes de `limpar-participantes` e `eliminar-conta` em produção, faça uma cópia de segurança (DATABASE.md 10).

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
