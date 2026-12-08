# Guia de operação

Como manter a Vanuza Cursos a funcionar depois do lançamento (etapa 19; T14.4). É para quem cuida da parte técnica. A gestão do dia a dia (cursos, pedidos, alunos) faz-se no painel de administração do site e não precisa deste guia.

> Nunca escreva palavras-passe, URIs da base de dados ou chaves neste repositório, em *issues* ou em conversas. Ficam só no Render, no Atlas e no seu gestor de palavras-passe.

## 1. Onde está cada coisa

| Peça | Serviço (plano gratuito) | Endereço |
|------|--------------------------|----------|
| Site | GitHub Pages | `https://tonyhih.github.io/vanuza-cursos/` |
| API | Render, serviço `vanuza-cursos-api` (Frankfurt) | `https://vanuza-cursos-api.onrender.com` (estado: `/api/saude`) |
| Base de dados | MongoDB Atlas M0, `Cluster0`, base `vanuza_cursos` | Atlas › Database |
| E-mails (confirmações, recuperar palavra-passe) | Brevo | Variáveis `BREVO_API_KEY`, `EMAIL_REMETENTE` no Render |
| Monitor | UptimeRobot | `/api/saude` a cada 5 minutos |
| Código, CI e publicação do site | GitHub `Tonyhih/vanuza-cursos` | Actions: "CI" e "Publicar site" |

Utilizadores da base de dados:

| Utilizador | Permissão | Usado por |
|------------|-----------|-----------|
| `app-vanuza` | `readWrite` em `vanuza_cursos` | A API (`MONGODB_URI` no Render) |
| `copia-vanuza` | `read` em `vanuza_cursos` | As cópias de segurança (`mongodump`) |
| `app-vanuza-dev` | `readWrite` em `vanuza_cursos_dev` | Desenvolvimento local |

## 2. Rotina

| Quando | O quê | Secção |
|--------|-------|--------|
| Todos os dias | Confirmar os pedidos pagos em Admin › Pedidos (o painel mostra os pendentes mais antigos). | — |
| Todos os domingos | Cópia de segurança. | 3 |
| Antes de cada migração, de `eliminar-conta` e de `limpar-participantes` | Cópia de segurança. | 3 |
| Uma vez por mês | `npm run limpar-participantes` e teste de reposição da última cópia. | 5 e 4 |
| Ao receber um alerta do UptimeRobot ou do GitHub | Ver a secção 6. | 6 |

O site volta a gerar-se todos os dias às 05h00 de Luanda, para atualizar o catálogo e as páginas de partilha. Para publicar logo um curso novo nas pré-visualizações do WhatsApp: GitHub › Actions › "Publicar site" › "Run workflow".

## 3. Cópia de segurança (DATABASE.md 10)

Uma vez, no computador: instale as [MongoDB Database Tools](https://www.mongodb.com/try/download/database-tools) (traz `mongodump` e `mongorestore`) e o [7-Zip](https://www.7-zip.org/).

Em cada cópia (Windows PowerShell; troque a data):

```powershell
mongodump --uri="mongodb+srv://copia-vanuza:<palavra-passe>@cluster0.inkus0r.mongodb.net/vanuza_cursos" --archive=vanuza-2027-01-03.gz --gzip
7z a -p -mhe=on vanuza-2027-01-03.7z vanuza-2027-01-03.gz
del vanuza-2027-01-03.gz
```

- O `7z` pede uma palavra-passe forte para cifrar o ficheiro. Guarde-a no gestor de palavras-passe, porque sem ela a cópia não serve para nada.
- Guarde o `.7z` no computador e numa pasta privada na nuvem (por exemplo, o Google Drive pessoal). **Nunca no GitHub.**
- Retenção: as últimas 8 semanais e 1 por mês durante 12 meses.

## 4. Teste de reposição (mensal) e recuperação

Teste: repõe a cópia na base de desenvolvimento e confirma as contagens.

```powershell
7z x vanuza-2027-01-03.7z
mongorestore --uri="mongodb+srv://app-vanuza-dev:<palavra-passe>@cluster0.inkus0r.mongodb.net" --archive=vanuza-2027-01-03.gz --gzip --nsFrom="vanuza_cursos.*" --nsTo="vanuza_cursos_dev.*" --drop
```

Depois, em Atlas › Browse Collections, compare `vanuza_cursos_dev` com `vanuza_cursos`: o número de documentos em `utilizadores`, `pedidos` e `inscricoes` deve ser igual ou um pouco menor (o que entrou desde a cópia). Apague o `.gz` no fim.

**Recuperação a sério** (base de produção perdida ou estragada; só com acordo da responsável):

1. No Render, suspenda o serviço (Settings › Suspend) para ninguém escrever durante a reposição.
2. `mongorestore` como acima, mas com o utilizador `app-vanuza`, sem `--nsFrom`/`--nsTo` e com `--drop`.
3. Retome o serviço e confirme `/api/saude` e uma entrada no site.
4. Os pedidos feitos depois da cópia reconstroem-se pelas conversas do WhatsApp (perda máxima aceite: 7 dias).

## 5. Scripts de manutenção

Correm num computador com o repositório, em `backend/`, com um `.env` cujo `MONGODB_URI` aponte para a base certa e `NODE_ENV=production` para produção. Ver a tabela no [README](README.md#scripts-de-manutenção-api). Faça uma cópia de segurança antes de `limpar-participantes` e de `eliminar-conta`.

O Atlas só aceita ligações dos endereços em Network Access. Para correr um script a partir de casa, acrescente o seu IP ("Add current IP address") e retire-o no fim.

## 6. Monitorização e incidentes

### 6.1 Configurar o UptimeRobot (uma vez)

1. Crie uma conta gratuita em [uptimerobot.com](https://uptimerobot.com).
2. "Add New Monitor": tipo **HTTP(s)**, nome "Vanuza Cursos API", URL `https://vanuza-cursos-api.onrender.com/api/saude`, intervalo **5 minutos**.
3. Em "Alert Contacts", o seu e-mail.

Além de avisar quando a API falha, o monitor mantém-na acordada (o Render adormece-a após 15 minutos sem pedidos) e mantém o cluster do Atlas ativo (que pausa após 60 dias sem ligações).

Os outros avisos chegam sozinhos: o GitHub envia um e-mail quando o CI ou a publicação do site falham, e o Render quando um deploy falha.

### 6.2 O que fazer

| Sintoma | Causa provável | O que fazer |
|---------|----------------|-------------|
| UptimeRobot: API em baixo, `/api/saude` sem resposta | O Render está a arrancar ou o serviço parou | Esperar 2 minutos. Se continuar, Render › `vanuza-cursos-api` › Logs. Um deploy falhado mantém a versão anterior no ar; um serviço parado volta com "Manual Deploy" › "Deploy latest commit". |
| `/api/saude` responde 503 com `"bd": "desligada"` | O Atlas está pausado, a palavra-passe mudou ou o IP do Render deixou de estar autorizado | Atlas › Database: retomar o cluster se estiver em pausa. Network Access: tem de existir `0.0.0.0/0` (o Render não tem IP fixo no plano gratuito). Se a palavra-passe de `app-vanuza` mudou, atualizar `MONGODB_URI` no Render. |
| Deploy da API falhado | Teste ou migração falhou | Render › Events › o deploy › Logs. As migrações escrevem `falha nas migrações` com o motivo. A versão anterior continua no ar. |
| "Publicar site" falhado | A API não respondeu (o site publica-se na mesma com o catálogo anterior) ou um erro no build | GitHub › Actions › a execução › o passo a vermelho. Corrigir e voltar a correr. |
| Os alunos não recebem e-mails | Falta a chave da Brevo, o remetente não foi verificado ou o limite diário (300) foi atingido | Render › Logs: procure `e-mail`. Brevo › Transactional › Logs. Os pedidos e confirmações funcionam sem e-mail; avise pelo WhatsApp. |
| A administradora esqueceu a palavra-passe | — | "Esqueceu-se da palavra-passe?" na página Entrar (precisa da Brevo). Sem e-mail: num computador com acesso ao Atlas, `npm run criar-admin` com outro e-mail. |
| Suspeita de sessão roubada | — | O aluno usa "Terminar todas as sessões" no Perfil. Para todas as contas de uma vez: mudar `JWT_SECRET` no Render (toda a gente tem de voltar a entrar). |
| Alguém pede a eliminação dos dados | Pedido do aluno (DATABASE.md 9.3) | Cópia de segurança e depois `npm run eliminar-conta -- <email>`. |

## 7. Segredos

| Segredo | Onde vive | Como mudar |
|---------|-----------|------------|
| Palavras-passe da base (`app-vanuza`, `copia-vanuza`, `app-vanuza-dev`) | Atlas › Database Access; a de `app-vanuza` também em `MONGODB_URI` no Render | "Edit" › "Edit Password" no Atlas e, para `app-vanuza`, atualizar `MONGODB_URI` no Render ("Save, rebuild and deploy"). |
| `JWT_SECRET` | Render (gerado) | "Generate" no Render. Termina todas as sessões. |
| `BREVO_API_KEY` | Render | Criar uma chave nova na Brevo, colá-la no Render e apagar a antiga na Brevo. |
| Palavra-passe das cópias (`.7z`) | Gestor de palavras-passe | Só afeta as cópias novas. Não a perca: as antigas precisam dela. |
| Variáveis `ADMIN_*` | Render, só durante o primeiro deploy | Apagar depois do primeiro deploy (README, "API em produção"). |

Mude as palavras-passe da base se alguma tiver sido escrita numa conversa, num e-mail ou num documento partilhado.
