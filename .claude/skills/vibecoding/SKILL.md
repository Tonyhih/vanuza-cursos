---
name: vibecoding
description: Fluxo completo de vibecoding, da ideia à produção, em 20 etapas com um agente de código. Use quando o utilizador quer construir uma aplicação do zero ou levá-la até produção, ou quando pede qualquer uma destas etapas: criar PRD.md, DESIGN.md, ARCHITECTURE.md, DATABASE.md, API.md ou AGENTS.md; planear a implementação; montar o projeto; desenvolver uma funcionalidade; ligar base de dados e backend; autenticação e autorização; ligar um servidor MCP; integrar uma API externa; testes e QA; depurar um erro até à causa raiz; auditoria de segurança; revisão de código e refactoring; deploy; monitorização; auditoria final antes do lançamento.
argument-hint: "[etapa 1-20 ou nome] [ideia do projeto / tarefa / problema]"
---

# Vibecoding: da ideia à produção

Esta skill conduz um projeto por 20 etapas. As etapas 1 a 6 produzem os
documentos que servem de fonte de verdade; as etapas 7 a 20 usam esses
documentos para planear, construir, testar, publicar e manter a aplicação.

Cada etapa tem um prompt próprio em `prompts/`. Carrega **só** o prompt da etapa
em curso e segue-o à letra: o papel, o contexto, a tarefa, as regras e o
formato de saída.

Argumentos recebidos: `$ARGUMENTS`

## As etapas

| # | Etapa | Ficheiro | Lê | Produz |
|---|-------|----------|----|--------|
| 1 | PRD | `prompts/01-prd.md` | ideia do projeto | `PRD.md` |
| 2 | Design | `prompts/02-design.md` | PRD | `DESIGN.md` |
| 3 | Arquitetura | `prompts/03-architecture.md` | PRD, DESIGN | `ARCHITECTURE.md` |
| 4 | Base de dados | `prompts/04-database.md` | PRD, ARCHITECTURE | `DATABASE.md` |
| 5 | API | `prompts/05-api.md` | PRD, ARCHITECTURE, DATABASE | `API.md` |
| 6 | Regras do agente | `prompts/06-agents.md` | os 5 anteriores | `AGENTS.md` |
| 7 | Plano de implementação | `prompts/07-implementation-plan.md` | os 6 documentos | plano por fases |
| 8 | Setup do projeto | `prompts/08-project-setup.md` | PRD, DESIGN, ARCHITECTURE, AGENTS | projeto inicial a correr |
| 9 | Funcionalidade | `prompts/09-feature-development.md` | os 6 documentos + tarefa | código + testes |
| 10 | Base de dados e backend | `prompts/10-database-backend.md` | DATABASE, ARCHITECTURE, API, AGENTS | schema, migrações, endpoints |
| 11 | Autenticação | `prompts/11-auth.md` | PRD, ARCHITECTURE, DATABASE, API, AGENTS | auth + permissões |
| 12 | Ligação MCP | `prompts/12-mcp-connection.md` | AGENTS + servidor MCP | MCP configurado |
| 13 | Integração externa | `prompts/13-external-integration.md` | API, ARCHITECTURE, DATABASE, AGENTS + serviço | integração + testes |
| 14 | Testes e QA | `prompts/14-testing-qa.md` | PRD, API, ARCHITECTURE + código | testes + relatório |
| 15 | Depuração | `prompts/15-debugging.md` | AGENTS + erro | causa raiz + correção |
| 16 | Auditoria de segurança | `prompts/16-security-audit.md` | PRD, ARCHITECTURE, DATABASE, API, AGENTS | achados + correções |
| 17 | Revisão de código | `prompts/17-code-review.md` | os 6 documentos + código | achados + refactoring |
| 18 | Deploy | `prompts/18-deployment.md` | ARCHITECTURE, API, DATABASE, AGENTS | aplicação em produção |
| 19 | Monitorização | `prompts/19-monitoring.md` | ARCHITECTURE + aplicação publicada | monitorização + alertas |
| 20 | Auditoria final | `prompts/20-final-audit.md` | os 6 documentos + tudo | READY / READY WITH WARNINGS / NOT READY |

As etapas 1 a 8 seguem esta ordem. Depois do setup, as etapas 9 a 13 repetem-se
tantas vezes quantas as tarefas do plano. As etapas 14 a 17 usam-se sempre que
fizer falta (a 15 a qualquer momento em que surja um erro). As etapas 18 a 20
fecham o ciclo antes do lançamento.

## Como executar uma etapa

1. **Escolher a etapa.** Se `$ARGUMENTS` indicar um número ou um nome
   (por exemplo `3`, `arquitetura`, `debug`), usa essa etapa. Se não indicar,
   vê que documentos já existem na raiz do projeto (`PRD.md`, `DESIGN.md`,
   `ARCHITECTURE.md`, `DATABASE.md`, `API.md`, `AGENTS.md`) e propõe a etapa
   seguinte; se nenhum existir, começa pela etapa 1.
2. **Confirmar os pré-requisitos.** Lê todos os documentos da coluna "Lê". Se
   faltar algum, diz qual é e propõe a etapa que o cria, em vez de inventar o
   seu conteúdo.
3. **Preencher o marcador.** Algumas etapas têm um marcador a preencher:
   - `[PROJECT IDEA]` (etapa 1)
   - `[TASK / FEATURE]` (etapa 9): de preferência uma tarefa do plano da etapa 7
   - `[MCP SERVER / PURPOSE]` (etapa 12)
   - `[SERVICE / API NAME + PURPOSE]` (etapa 13)
   - `[ERROR / BUG / LOG / SCREENSHOT]` (etapa 15)

   Usa o texto de `$ARGUMENTS` ou o que o utilizador escreveu. Se não houver
   informação suficiente, pergunta antes de avançar.
4. **Carregar e seguir o prompt.** Lê o ficheiro da etapa em `prompts/` e
   assume o papel que ele define. Cumpre as regras do prompt e as regras comuns
   abaixo.
5. **Entregar.**
   - Etapas 1 a 6: grava o documento na raiz do projeto com o nome indicado
     (ou noutra pasta, se o utilizador pedir). O ficheiro contém só o Markdown
     do documento. Na resposta, resume em poucas linhas o que ficou definido e
     lista os pressupostos e as decisões que precisam de aprovação.
   - Etapa 7: grava o plano em `IMPLEMENTATION_PLAN.md` na raiz, para as
     etapas seguintes o poderem consultar, e termina com a primeira tarefa
     recomendada.
   - Etapas 8 a 20: implementa e verifica conforme o prompt, e faz o relatório
     no formato que a secção OUTPUT do prompt pede.
6. **Parar entre etapas.** No fim de cada etapa, diz qual é a etapa seguinte
   recomendada e espera que o utilizador aprove as decisões pendentes antes de
   avançar. Não encadeies várias etapas sem autorização.

## Regras comuns a todas as etapas

- Os documentos do projeto são a fonte de verdade. Se o pedido do utilizador os
  contradisser, assinala a contradição e pergunta; não alteres requisitos em
  silêncio. Se uma decisão mudar, atualiza o documento correspondente.
- Inspeciona o código e os ficheiros existentes antes de criar ou alterar.
  Reutiliza padrões, componentes e utilitários que já existam.
- Mantém o âmbito do MVP. Sem funcionalidades, dependências, serviços ou
  infraestrutura que os documentos não peçam.
- Nunca escrevas segredos em código, documentos, commits ou registos. As
  credenciais ficam em variáveis de ambiente, e o repositório tem só um
  `.env.example` com os nomes, sem valores.
- A autorização verifica-se sempre no servidor.
- Não declares que algo funciona sem o ter verificado (correr, testar, abrir).
  Se não for possível verificar, diz isso claramente.
- Ações difíceis de reverter (apagar dados, migrações destrutivas, deploy em
  produção, alterar permissões) precisam da confirmação explícita do
  utilizador.

## Língua

Escreve os documentos e os relatórios na língua em que o utilizador fala,
salvo pedido em contrário. Os nomes dos ficheiros (`PRD.md`, `DESIGN.md`, etc.)
mantêm-se como estão, porque as etapas seguintes os procuram por esses nomes.
