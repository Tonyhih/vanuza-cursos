# Lançamento (F14)

Estado da produção e auditoria final (etapa 20; T14.6). Atualizado a 8 de dezembro de 2026.

## Veredicto: NOT READY

O código está pronto e auditado ([AUDITORIA_F13.md](AUDITORIA_F13.md)), e a API e a base de produção já funcionam. Faltam passos que só a dona das contas pode dar: a conta de administração, o site público e o e-mail. Quando a secção 2 estiver feita, falta só a verificação em produção (secção 3), e o veredicto passa a READY.

## 1. O que já está feito

| Item | Estado |
|------|--------|
| API no Render (`vanuza-cursos-api`), deploy automático a partir de `main` | ✅ No ar, `/api/saude` responde 200 |
| Base de produção `vanuza_cursos` no Atlas | ✅ Criada, 6 migrações aplicadas (índices e configurações) |
| WhatsApp da marca nas configurações | ✅ `+244 974 085 000` (variável `WHATSAPP_INICIAL`) |
| `CORS_ORIGENS`, `URL_SITE`, `JWT_SECRET`, `JWT_VALIDADE` | ✅ Valores finais |
| Build do Render: migrações e preparação da produção | ✅ `npm ci --omit=dev && npm run migrar && npm run preparar-producao` |
| Guia de operação | ✅ [OPERACAO.md](OPERACAO.md) |
| Testes (API 251, site 216, ponta a ponta 22) e auditoria F13 | ✅ |

**Provisório:** a API liga-se à base de produção com o utilizador `app-vanuza-dev`, que tem acesso a mais de uma base. Passa a `app-vanuza`, só com acesso a `vanuza_cursos`, no passo 2.2.

## 2. Passos da dona (por esta ordem)

### 2.1 GitHub: esconder o e-mail (antes de tornar o repositório público)
GitHub › Settings › Emails › ative "Keep my email addresses private". Os commits antigos não mudam (ver AUDITORIA_F13.md 2.4).

### 2.2 Atlas: utilizadores da base de produção
Atlas › Security › Database Access › "Add New Database User":

1. **`app-vanuza`**: Password, gerar uma palavra-passe forte. Em "Database User Privileges" › "Specific Privileges": `readWrite` na base `vanuza_cursos`.
2. **`copia-vanuza`**: o mesmo, com `read` na base `vanuza_cursos`. É o utilizador das cópias de segurança.

Guarde as duas palavras-passe no seu gestor de palavras-passe. **Não as envie pelo chat.**

### 2.3 Render: base de produção e administradora
Render › `vanuza-cursos-api` › Environment:

1. `MONGODB_URI` = `mongodb+srv://app-vanuza:<palavra-passe>@cluster0.inkus0r.mongodb.net/vanuza_cursos?retryWrites=true&w=majority&appName=Cluster0`
2. Acrescente, só para este deploy: `ADMIN_NOME`, `ADMIN_EMAIL`, `ADMIN_TELEFONE` (ex.: `+244923456789`) e `ADMIN_PALAVRA_PASSE` (8 caracteres ou mais, fora das mais comuns).
3. "Save, rebuild and deploy". Nos Logs tem de aparecer `administradora criada`.
4. **Apague as quatro `ADMIN_*`** e grave.

Depois, no Atlas, edite `app-vanuza-dev` para ficar só com `readWrite` em `vanuza_cursos_dev`. Faça isto **depois** do passo 1, nunca antes, ou a API perde o acesso à base.

### 2.4 Brevo: e-mails
1. Crie a conta em [brevo.com](https://www.brevo.com) e verifique o remetente (Senders, Domains & Dedicated IPs › Senders).
2. SMTP & API › API Keys › "Generate a new API key".
3. No Render: `BREVO_API_KEY` = a chave e `EMAIL_REMETENTE` = o e-mail verificado. "Save, rebuild and deploy".

Sem a Brevo o site funciona, mas não envia a confirmação dos pedidos nem o e-mail para recuperar a palavra-passe.

### 2.5 GitHub: site público
1. Settings › General › Danger Zone › "Change visibility" › Public.
2. Settings › Pages › Source: **GitHub Actions**.
3. Settings › Secrets and variables › Actions › Variables › "New repository variable", três vezes:
   - `VITE_API_URL` = `https://vanuza-cursos-api.onrender.com`
   - `VITE_BASE` = `/vanuza-cursos/`
   - `VITE_URL_SITE` = `https://tonyhih.github.io/vanuza-cursos/`
4. Actions › "Publicar site" › "Run workflow". Ao fim de 3 a 5 minutos o site abre em `https://tonyhih.github.io/vanuza-cursos/`.

### 2.6 UptimeRobot
Ver OPERACAO.md 6.1 (5 minutos de configuração).

### 2.7 Conteúdo
Entre no site com a conta de administração:

- **Admin › Configurações:** redes sociais, texto e fotografia do "Sobre", e-mail de contacto, nome da formadora no certificado.
- **Admin › Cursos e Workshops:** criar e publicar. Para os cursos aparecerem logo nas pré-visualizações do WhatsApp, volte a correr "Publicar site".

### 2.8 Primeira cópia de segurança
OPERACAO.md 3 e 4: cópia e teste de reposição.

### 2.9 (Opcional) Blueprint do Render
O Blueprint está ligado e aplica o `render.yaml` a cada alteração, o que mantém o Render igual ao repositório. Só o desligue se preferir gerir tudo à mão no painel.

## 3. Verificação em produção (T14.3), depois da secção 2

Com uma conta de teste e um curso publicado, percorrer: registo → pedido → mensagem do WhatsApp → confirmação na administração → aula → conclusão → certificado e verificação pública. Depois, uma inscrição num workshop. No fim, cancelar o pedido de teste, retirar o acesso e eliminar a conta de teste (`npm run eliminar-conta`).

## 4. Critérios de lançamento (PRD 12)

| # | Critério | Estado |
|---|----------|--------|
| 1 | Da landing à primeira aula em menos de 5 minutos de interação | ✅ Jornada J1+J2+J5+J3 nos testes ponta a ponta; a confirmar em produção (secção 3) |
| 2 | O ID de vídeo de uma aula paga nunca sai para quem não está inscrito | ✅ Testes da API |
| 3 | Landing utilizável com a API adormecida | ✅ `catalogo.json` e teste ponta a ponta |
| 4 | Lighthouse móvel: ≥ 90 acessibilidade e boas práticas, ≥ 80 desempenho | ✅ 100 / 100 / 89 (local); a repetir no GitHub Pages |
| 5 | Custo mensal de 0 Kz | ✅ Planos gratuitos do Render, Atlas M0, GitHub Pages, Brevo e UptimeRobot |
| 6 | Inscrição num workshop desconta uma vaga depois de confirmada | ✅ Testes da API e ponta a ponta |
| 7 | Certificado descarregável e verificável pelo código | ✅ Teste ponta a ponta |
| 8 | Instalável em Android e iOS e abre sem internet | ✅ PWA (F12); a confirmar num telemóvel depois do passo 2.5 |
