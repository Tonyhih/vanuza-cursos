# API — Vanuza Cursos

> **Estado:** v0.2, aprovado (decisões C1–C3 aceites)
> **Fonte de verdade** da comunicação entre o front-end, a API e os serviços externos. Depende de `PRD.md` (v0.3), `ARCHITECTURE.md` (v0.2) e `DATABASE.md` (v0.2).
> Regras de base: só as rotas que o PRD exige; autorização sempre no servidor; nenhum segredo no cliente; convenções iguais em todas as rotas.
> **[DECISÃO Cx]** marca o que precisa de aprovação (resumo na secção 12).

---

## 1. Convenções gerais

| Tema | Regra |
|------|-------|
| URL base | `https://<serviço>.onrender.com/api` (produção), `http://localhost:3000/api` (local). O front-end lê-a de `VITE_API_URL`. |
| Formato | JSON UTF-8 (`Content-Type: application/json`), exceto o PDF do certificado (`application/pdf`). |
| Nomes | Caminhos em português, minúsculas, com hífen (`/palavra-passe`). Campos em *camelCase* sem acentos, iguais aos do `DATABASE.md`. |
| Identificadores | `_id` sai como `id` (string). Pedidos identificam-se pela `referencia`, cursos e workshops públicos pelo `slug`, certificados pelo `codigo`. |
| Datas | ISO 8601 em UTC (`2026-11-28T13:00:00.000Z`). O front-end converte para `Africa/Luanda`. |
| Dinheiro | Inteiro em Kwanzas (`20000`). Formatação só no front-end. |
| Versões | Sem prefixo de versão no MVP. Alterações só aditivas (campos novos, rotas novas). Uma alteração incompatível obriga a uma rota nova, porque a PWA pode estar a correr uma versão antiga do front-end. |
| Campos desconhecidos | Rejeitados com 400 (`VALIDACAO`). Os esquemas Zod são `strict`. |
| Campos vazios | Strings vazias tratadas como ausentes nos campos opcionais. |
| Tamanho do corpo | Máx. 100 KB (413 acima disso). |
| Cabeçalho de rastreio | Todas as respostas trazem `X-Id-Pedido` (UUID). |

### 1.1 Respostas de sucesso
- **Um recurso:** `200`/`201` com `{ "dados": { … } }`.
- **Lista:** `200` com `{ "dados": [ … ], "paginacao": { "pagina": 1, "limite": 20, "total": 57, "totalPaginas": 3 } }`.
- **Sem conteúdo:** `204` sem corpo.
- **Aceite** (processamento sem revelar resultado, ex.: recuperação de palavra-passe): `202` com `{ "dados": { "mensagem": "…" } }`.

### 1.2 Paginação e filtros
- `?pagina=1&limite=20`. `pagina` ≥ 1; `limite` entre 1 e 50 (por omissão 20). Valores fora do intervalo → 400.
- Filtros por *query string* com nomes explícitos (`estado`, `tipo`, `q`). Valores de `enum` validados.
- Ordenação fixa por rota (indicada em cada uma). Sem `sort` livre vindo do cliente.
- Listas pequenas e limitadas por natureza (catálogo, workshops, cursos do aluno, configurações) não são paginadas.

### 1.3 Erros
Formato único:
```json
{
  "erro": {
    "codigo": "VALIDACAO",
    "mensagem": "Alguns campos não estão corretos.",
    "detalhes": [ { "campo": "telefone", "mensagem": "Indique um número válido." } ],
    "idPedido": "4f1c2b9e-…"
  }
}
```
- `mensagem` em português, pronta a mostrar ao utilizador (tratamento por "você").
- `detalhes` só em erros de validação (um por campo) ou quando ajudam a resolver (ex.: `referencia` do pedido pendente que já existe).
- Nunca há *stack traces*, nomes de coleções, consultas ou mensagens internas.

### 1.4 Códigos de estado e códigos de erro

| HTTP | `codigo` | Quando |
|------|----------|--------|
| 400 | `VALIDACAO` | Corpo, parâmetros ou *query* inválidos (Zod) ou regra de formato do Mongoose. |
| 400 | `JSON_INVALIDO` | Corpo não é JSON válido. |
| 400 | `TOKEN_INVALIDO` | Token de redefinição de palavra-passe inválido, expirado ou já usado. |
| 401 | `NAO_AUTENTICADO` | Sem token, token inválido, expirado ou revogado (`versaoToken` diferente). |
| 401 | `CREDENCIAIS_INVALIDAS` | E-mail ou palavra-passe incorretos (mensagem genérica). |
| 403 | `CONTA_DESATIVADA` | Credenciais corretas mas conta desativada (só devolvido depois de verificar a palavra-passe). |
| 403 | `SEM_PERMISSAO` | Sessão válida sem o papel necessário (ex.: aluno em `/api/admin`). |
| 403 | `SEM_ACESSO_AO_CURSO` | Aluno sem inscrição ativa tenta abrir o conteúdo do curso. |
| 404 | `NAO_ENCONTRADO` | Recurso inexistente, não publicado, ou de outro aluno (não se revela a existência). |
| 409 | `EMAIL_JA_REGISTADO` | Registo com e-mail existente. |
| 409 | `CONFLITO` | Outro valor único repetido sem código próprio (salvaguarda genérica). |
| 409 | `SLUG_EM_USO` | Criar ou editar curso/workshop com um *slug* já usado. |
| 409 | `PEDIDO_PENDENTE_EXISTE` | Já existe pedido pendente igual (`detalhes` traz a `referencia`). |
| 409 | `JA_TEM_ACESSO` | Pedido de curso a que o aluno já tem acesso. |
| 409 | `SESSAO_ESGOTADA` | Sem vagas na sessão (ao pedir ou ao confirmar). |
| 409 | `INSCRICOES_FECHADAS` | Workshop não publicado, encerrado, cancelado, ou sessão já começou. |
| 409 | `ESTADO_INVALIDO` | Transição de estado não permitida (ex.: confirmar um pedido já rejeitado). |
| 409 | `VERSAO_DESATUALIZADA` | Edição concorrente pela administração (`versao` antiga). |
| 409 | `TEM_DEPENDENCIAS` | Apagar curso/sessão/aula com alunos, inscritos ou progresso. |
| 413 | `CORPO_DEMASIADO_GRANDE` | Corpo acima de 100 KB. |
| 422 | `REGRA_NEGOCIO` | Dados válidos no formato mas contrários a uma regra (ex.: idade fora da faixa da sessão; publicar curso sem aulas). `detalhes` explica. |
| 429 | `LIMITE_EXCEDIDO` | Limite de pedidos ultrapassado. Cabeçalho `Retry-After`. |
| 500 | `ERRO_INTERNO` | Qualquer erro não previsto. Mensagem genérica. |
| 502 | `SERVICO_EXTERNO_INDISPONIVEL` | Falha de um serviço externo quando a operação depende dele (ex.: validação de vídeo no YouTube). |
| 503 | `INDISPONIVEL` | Base de dados desligada (só `/api/saude` e pedidos que precisem da BD). |

---

## 2. Autenticação e autorização

### 2.1 Token
- Obtido em `POST /api/auth/registo` ou `POST /api/auth/entrar`.
- Enviado em todos os pedidos autenticados: `Authorization: Bearer <token>`.
- JWT **HS256**, assinado com `JWT_SECRET`. *Claims*: `sub` (id do utilizador), `v` (`versaoToken`), `iss` = `vanuza-cursos-api`, `aud` = `vanuza-cursos-web`, `iat`, `exp` (7 dias).
- Verificação com algoritmo fixo (`HS256`), `iss` e `aud` obrigatórios.
- Em cada pedido, a API lê o utilizador da base de dados e exige `ativo = true` e `versaoToken = v`. **O papel vem sempre da base de dados**, nunca do token.
- Sair: o front-end apaga o token (o JWT não tem estado). Para terminar **todas** as sessões: `POST /api/eu/sair-todas`.

### 2.2 Níveis de acesso
| Prefixo | Acesso | Middleware |
|---------|--------|------------|
| `/api/saude`, `/api/publico/*`, `/api/auth/registo`, `/api/auth/entrar`, `/api/auth/recuperar`, `/api/auth/redefinir` | Qualquer pessoa | limites de taxa |
| `/api/auth/eu`, `/api/eu/*` | Utilizador com sessão (aluno ou admin) | `autenticacao` |
| `/api/admin/*` | Só `papel = admin` | `autenticacao` + `exigirAdmin` em todo o router |

Para além do papel, cada rota de `/api/eu` filtra pelo dono (`alunoId = utilizador autenticado`), como define o `DATABASE.md` secção 6.

---

## 3. Saúde

### `GET /api/saude`
Usado pelo front-end (deteção de arranque a frio), pelo Render (*health check*) e pelo monitor (UptimeRobot).
- `200` → `{ "dados": { "estado": "ok", "bd": "ligada", "versao": "1.4.0" } }`
- `503` → `{ "dados": { "estado": "degradado", "bd": "desligada", "versao": "1.4.0" } }`
- Faz um `ping` à base de dados (mantém o cluster M0 ativo). Sem autenticação, sem dados sensíveis, sem limite de taxa.

---

## 4. Autenticação (`/api/auth`)

### `POST /api/auth/registo`
Corpo:
```json
{ "nome": "Maria Domingos", "email": "maria@exemplo.ao", "telefone": "+244 923 456 789", "palavraPasse": "••••••••", "aceitaPrivacidade": true }
```
- `nome` 2–80; `email` válido (convertido para minúsculas); `telefone` normalizado para E.164 (aceita espaços; sem prefixo assume `+244`); `palavraPasse` 8–72 bytes e fora da lista das mais comuns; `aceitaPrivacidade` tem de ser `true`.
- Qualquer outro campo (ex.: `papel`) → 400.
- `201` → `{ "dados": { "token": "…", "utilizador": Utilizador } }`
- Erros: 400 `VALIDACAO`, 409 `EMAIL_JA_REGISTADO`, 429.

`Utilizador` (projeção do próprio): `{ id, nome, email, telefone, papel, criadoEm }`.

### `POST /api/auth/entrar`
Corpo: `{ "email": "…", "palavraPasse": "…" }`
- `200` → `{ "dados": { "token": "…", "utilizador": Utilizador } }`; atualiza `ultimoAcessoEm`.
- Erros: 401 `CREDENCIAIS_INVALIDAS` (igual para e-mail inexistente e palavra-passe errada, com tempo constante), 403 `CONTA_DESATIVADA`, 429.

### `GET /api/auth/eu` *(sessão)*
- `200` → `{ "dados": Utilizador }`. Usado por `sessao.iniciar()` ao abrir a aplicação.

### `POST /api/auth/recuperar`
Corpo: `{ "email": "…" }`
- **Sempre** `202` → `{ "dados": { "mensagem": "Se o e-mail estiver registado, vai receber um link para redefinir a palavra-passe." } }`, exista ou não a conta.
- Se existir e estiver ativa: apaga tokens anteriores, cria um novo (1 hora) e envia o e-mail pelo Brevo com o link `URL_SITE/redefinir?token=<token>`.
- Falha do Brevo: registada; a resposta continua a ser 202 (não revela nada). A pessoa pode tentar de novo.

### `POST /api/auth/redefinir`
Corpo: `{ "token": "…", "palavraPasse": "…" }`
- `204`. Marca o token como usado, grava a nova palavra-passe e incrementa `versaoToken` (todas as sessões terminam).
- Erros: 400 `TOKEN_INVALIDO`, 400 `VALIDACAO`, 429.

---

## 5. Rotas públicas (`/api/publico`)

Sem sessão. Respostas só com campos públicos. Podem ser guardadas em cache pelo browser durante 60 s (`Cache-Control: public, max-age=60`).

### Projeções públicas
- **CursoCartao:** `{ id, slug, titulo, resumo, publicoAlvo, imagemCapaUrl, idVideoApresentacao, precoKz, destaque, totalAulas, duracaoTotalMin }`
- **CursoDetalhe:** CursoCartao + `{ descricao, aprendizagens, modulos: [ { id, titulo, aulas: [ { id, titulo, duracaoMin, gratuita, idVideo? } ] } ] }`. **`idVideo` só aparece nas aulas com `gratuita: true`.** A `descricao` das aulas não sai.
- **WorkshopCartao:** `{ id, slug, titulo, resumo, data, local: { nome, cidade }, imagemUrl, estado, precoMinimoKz, esgotado }`
- **WorkshopDetalhe:** WorkshopCartao + `{ descricao, temas, local: { nome, endereco, cidade, mapaUrl }, sessoes: [ { id, publico, idadeMin, idadeMax, inicio, fim, precoKz, vagas, vagasDisponiveis, esgotada, inscricoesAbertas } ], motivoCancelamento? }`. Nunca a lista de inscritos.
- **ConfiguracoesPublicas:** `{ whatsapp, mensagemWhatsapp, contactos, redes, sobre }` (sem `certificado` nem `atualizadoPor`).

### `GET /api/publico/catalogo`
Tudo o que a landing page e a build precisam, numa só chamada.
- `200` → `{ "dados": { "cursos": [CursoCartao], "workshops": [WorkshopCartao], "configuracoes": ConfiguracoesPublicas, "geradoEm": "…" } }`
- `cursos`: publicados, ordenados por `destaque` desc, `ordem` asc (empate: publicados mais recentes primeiro). `workshops`: publicados com `data` ≥ hoje, por `data` asc.

### `GET /api/publico/cursos`
- `200` → `{ "dados": [CursoCartao] }` (publicados; mesma ordem). Sem paginação (≤ 50 cursos).

### `GET /api/publico/cursos/:slug`
- `200` → `{ "dados": CursoDetalhe }`. Curso não publicado ou inexistente → 404. O `slug` é insensível a maiúsculas; um `slug` com formato impossível também dá 404 (não 400), sem consultar a base de dados.

### `GET /api/publico/workshops?quando=futuros|passados`
- Por omissão `futuros` (`data` ≥ hoje, `publicado`, por data asc). `passados`: `publicado`/`encerrado`, últimos 12, por data desc.
- `200` → `{ "dados": [WorkshopCartao] }`

### `GET /api/publico/workshops/:slug`
- `200` → `{ "dados": WorkshopDetalhe }`. Rascunho ou inexistente → 404. Cancelados aparecem com `estado: "cancelado"`.

### `GET /api/publico/configuracoes`
- `200` → `{ "dados": ConfiguracoesPublicas }`

### `GET /api/publico/certificados/:codigo`
- `codigo` com o formato `VC-XXXX-XXXX` (insensível a maiúsculas; espaços e hífenes opcionais; `O` lê-se `0`, `I`/`L` leem-se `1`); formato impossível → 400 `VALIDACAO`.
- `Cache-Control: no-store` (uma revogação vê-se logo).
- `200` → `{ "dados": { "codigo", "nomeAluno", "tituloCurso", "cargaHorariaMin", "concluidoEm", "revogado" } }`
- Inexistente → 404. Limite de taxa próprio (secção 9) contra adivinhação de códigos.

---

## 6. Área do utilizador (`/api/eu`) — com sessão

### Perfil

#### `PATCH /api/eu/perfil`
Corpo: `{ "nome"?: "…", "telefone"?: "…" }` (pelo menos um). E-mail, papel e outros campos → 400.
- `200` → `{ "dados": Utilizador }`

#### `PUT /api/eu/palavra-passe`
Corpo: `{ "palavraPasseAtual": "…", "novaPalavraPasse": "…" }`
- `200` → `{ "dados": { "token": "…" } }`. Incrementa `versaoToken` (outras sessões terminam) e devolve um token novo para esta.
- Erros: 401 `CREDENCIAIS_INVALIDAS` (palavra-passe atual errada), 400 `VALIDACAO`, 429.

#### `POST /api/eu/sair-todas`
- `204`. Incrementa `versaoToken`.

### Cursos e progresso

#### `GET /api/eu/cursos`
Cursos com inscrição **ativa**, ordenados pela última atividade.
- `200` → `{ "dados": [ { "curso": CursoCartao, "progresso": { "percentagem": 40, "aulasConcluidas": 4, "ultimaAulaId": "…", "concluidoEm": null }, "certificado": { "codigo": "VC-…" } | null } ] }`

#### `GET /api/eu/cursos/:slug/estado`
Para o botão da página do curso (Inscrever-me / Pagamento em confirmação / Continuar).
- `200` → `{ "dados": { "temAcesso": false, "pedidoPendente": { "referencia": "CUR-7K3M9P", "valorKz": 20000 } | null } }`

#### `GET /api/eu/cursos/:slug`
Conteúdo completo do curso para o leitor.
- Exige inscrição ativa (ou `papel = admin`, que pode ver qualquer curso, mesmo em rascunho). Sem acesso → 403 `SEM_ACESSO_AO_CURSO`; curso inexistente/arquivado sem inscrição → 404.
- `200` → `{ "dados": { "curso": CursoDetalhe com "estado" e todas as aulas incluindo "idVideo" e "descricao" (null se não houver), "progresso": { "aulasConcluidas": ["id", …], "ultimaAulaId", "percentagem", "concluidoEm" } } }`
- O progresso só conta aulas que ainda existem no curso; `percentagem` = concluídas ÷ total, arredondada para baixo (100 só com todas). A administração sem inscrição vê o curso com progresso vazio, mas não guarda progresso (403).

#### `PUT /api/eu/cursos/:slug/aulas/:aulaId/concluida`
Marca como concluída (idempotente).
- `200` → `{ "dados": { "progresso": {…}, "certificado": { "codigo": "VC-…" } | null } }`. Ao chegar a 100 %, emite o certificado (uma vez) e devolve-o.
- `aulaId` que não pertence ao curso (ou com formato impossível) → 404. Sem acesso → 403.
- Uma só atualização atómica: a lista, a percentagem e `concluidoEm` mudam juntos, mesmo com toques simultâneos. `concluidoEm` fica na primeira vez que chega a 100 % e não se apaga ao desmarcar.

#### `DELETE /api/eu/cursos/:slug/aulas/:aulaId/concluida`
Desmarca (idempotente). `200` → `{ "dados": { "progresso": {…} } }`. Não revoga certificados já emitidos.

#### `PUT /api/eu/cursos/:slug/ultima-aula`
Corpo: `{ "aulaId": "…" }` → `204`. Chamado ao abrir uma aula (RF-33). Aula de outro curso → 404.

### Pedidos e inscrições em workshops

`PedidoAluno` (projeção): `{ referencia, tipo, descricaoItem, valorKz, estado, motivo?, canceladoPor?, curso?: { slug, titulo }, workshop?: { slug, titulo, data, estado, local: { nome, endereco, cidade, mapaUrl } }, sessao?: { id, publico, inicio, fim }, participante?: { nome, idade }, criadoEm, decididoEm? }`. `workshop` e `sessao` trazem os dados atuais (`null` se já não existirem; a `descricaoItem` guarda o histórico). **Sem** `notaInterna`, `decididoPor`, `formaPagamento`.

#### `POST /api/eu/pedidos`
Corpo (curso):
```json
{ "tipo": "curso", "cursoId": "665f…" }
```
Corpo (workshop):
```json
{ "tipo": "workshop", "workshopId": "6660…", "sessaoId": "6660…", "participante": { "nome": "Ana Domingos", "idade": 11 } }
```
- Curso: tem de estar publicado; sem inscrição ativa (409 `JA_TEM_ACESSO`); sem pedido pendente (409 `PEDIDO_PENDENTE_EXISTE`, com `detalhes: [{ "referencia": "…" }]`).
- Workshop: rascunho, inexistente ou sessão de outro workshop → 404; publicado e sessão aberta (409 `INSCRICOES_FECHADAS`); `vagasDisponiveis > 0` (409 `SESSAO_ESGOTADA`); idade obrigatória e dentro da faixa, se existir (422 `REGRA_NEGOCIO`, `detalhes` em `participante.idade`); sem pedido pendente ou confirmado igual (mesma conta, sessão e nome, sem distinguir maiúsculas, acentos nem espaços) (409 `PEDIDO_PENDENTE_EXISTE`, com a `referencia`). Prefixo da referência `WSH`; `descricaoItem` = "Workshop Etiqueta — Adultos, 28/11/2026 14h00".
- O preço e a descrição são lidos no servidor; o cliente nunca envia valores.
- `201` → `{ "dados": PedidoAluno }`
- **Duplo toque**: o segundo pedido recebe 409 com a referência do primeiro; o front-end mostra o pedido existente (comportamento idempotente na prática).
- Um pedido pendente **não reserva vaga** no workshop; a vaga só é ocupada na confirmação. **[DECISÃO C1]**

#### `GET /api/eu/pedidos?tipo=curso|workshop&estado=…&pagina=…`
- Ordenação: `criadoEm` desc. Paginado.
- `200` → lista de `PedidoAluno`. "As minhas inscrições" = `tipo=workshop`.

#### `GET /api/eu/pedidos/:referencia`
- `200` → `{ "dados": PedidoAluno }`. De outro aluno → 404.
- A referência não distingue maiúsculas nem precisa do hífen (`cur7k3m9p` = `CUR-7K3M9P`); `O` lê-se `0` e `I`/`L` leem-se `1` (Crockford). Um formato impossível → 404. Vale também para as rotas da administração.

#### `POST /api/eu/pedidos/:referencia/cancelar`
- Só `pendente`. `200` → `{ "dados": PedidoAluno }` (`estado: "cancelado"`, `canceladoPor: "aluno"`). Outro estado → 409 `ESTADO_INVALIDO`.

### Certificados

#### `GET /api/eu/certificados`
- `200` → `{ "dados": [ { "codigo", "tituloCurso", "cargaHorariaMin", "concluidoEm", "revogado", "curso": { "slug" } } ] }`

#### `GET /api/eu/certificados/:codigo/pdf`
- Só o dono (ou admin). Revogado → 409 `ESTADO_INVALIDO`.
- `200` com `Content-Type: application/pdf`, `Content-Disposition: attachment; filename="certificado-<slug>.pdf"`, `Cache-Control: private, no-store`. De outro aluno → 404 (não revela que existe).
- A4 horizontal com as fontes da marca (Cormorant Garamond e Poppins, licença OFL, em `backend/src/recursos/fontes`), o texto, o nome e o cargo de `configuracoes.certificado`, o código e o link `URL_SITE/certificados/<codigo>`.
- O front-end obtém o ficheiro com `fetch` (com o token) e descarrega-o como `Blob`.

---

## 7. Administração (`/api/admin`) — só `papel = admin`

Todas as escritas registam `atualizadoPor`/`decididoPor`/`concedidaPor` com o utilizador autenticado.

### Painel
#### `GET /api/admin/painel`
- `200` → `{ "dados": { "pedidosPendentes": 4, "alunos": 312, "inscricoesAtivas": 280, "receitaMesKz": 450000, "pendentesMaisAntigos": [PedidoAdmin × até 5] } }`
- `receitaMesKz`: soma de `valorKz` dos pedidos `confirmado` com `decididoEm` no mês civil atual (hora de Luanda).
- `alunos`: contas com `papel = aluno`, sem as eliminadas (`anonimizadoEm`). `inscricoesAtivas`: acessos a cursos com `ativa = true`.
- `pendentesMaisAntigos`: os 5 pedidos `pendente` mais antigos (`criadoEm` ascendente).

### Cursos
`CursoAdmin` = documento completo, com `versao` (`__v`) e todas as aulas (incluindo `idVideo`).

| Método e rota | Função | Respostas |
|---------------|--------|-----------|
| `GET /api/admin/cursos?estado=…` | Todos os cursos (resumo + `inscricoesAtivas`), por `ordem` | 200 lista (sem paginação) |
| `POST /api/admin/cursos` | Criar (estado `rascunho`) | 201 `CursoAdmin`; 409 `SLUG_EM_USO` |
| `GET /api/admin/cursos/:id` | Detalhe para o editor | 200 `CursoAdmin` |
| `PUT /api/admin/cursos/:id` | Substituir dados, módulos e aulas. Corpo inclui `versao`. Aulas existentes mantêm o `id`; aulas sem `id` são novas. | 200 `CursoAdmin`; 409 `VERSAO_DESATUALIZADA`; 409 `TEM_DEPENDENCIAS` se remover uma aula com progresso |
| `PATCH /api/admin/cursos/:id/estado` | `{ "estado": "publicado" \| "rascunho" \| "arquivado", "versao" }` | 200; 422 `REGRA_NEGOCIO` se faltar algo para publicar; 409 `TEM_DEPENDENCIAS` para voltar a rascunho com inscrições |
| `DELETE /api/admin/cursos/:id` | Só cursos sem pedidos nem inscrições | 204; 409 `TEM_DEPENDENCIAS` |

Corpo de criação/edição (resumo): `{ slug, titulo, resumo, descricao, aprendizagens, publicoAlvo, imagemCapaUrl, idVideoApresentacao, precoKz, destaque, ordem, modulos: [ { id?, titulo, aulas: [ { id?, titulo, descricao, idVideo, duracaoMin, gratuita } ] } ], versao? }`. Os campos derivados (`totalAulas`, `duracaoTotalMin`) e `estado` nunca vêm neste corpo.
- `idVideo` e `idVideoApresentacao` aceitam o ID ou um link do YouTube (formatos de `youtube/validar`); a API guarda só o ID.
- `slug` é opcional na criação (gerado do título, com sufixo `-2`, `-3`… se já existir) e só pode mudar enquanto o curso está em `rascunho` (senão 422 `REGRA_NEGOCIO`).
- Um `id` de módulo ou aula que não pertence ao curso, ou repetido, → 400 `VALIDACAO`.
- Lista (`GET`): `{ id, slug, titulo, estado, precoKz, destaque, ordem, imagemCapaUrl, idVideoApresentacao, totalAulas, duracaoTotalMin, publicadoEm, atualizadoEm, inscricoesAtivas }`, por `ordem` asc e depois os mais recentes.

#### `POST /api/admin/youtube/validar`
Corpo: `{ "url": "https://youtu.be/dQw4w9WgXcQ" }`
- Extrai o ID (formatos `watch?v=`, `youtu.be/`, `shorts/`, `embed/` ou o ID sozinho). Inválido → 400 `VALIDACAO`.
- Consulta o oEmbed público do YouTube (ver 8.2) para confirmar que o vídeo existe e pode ser incorporado.
- `200` → `{ "dados": { "idVideo": "dQw4w9WgXcQ", "titulo": "…", "miniaturaUrl": "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg", "verificado": true } }`
- Se o YouTube não responder: `200` com `"verificado": false` e `"aviso": "Não foi possível confirmar o vídeo no YouTube."` (a administradora pode gravar na mesma). Vídeo inexistente/privado (oEmbed 401/404) → 422 `REGRA_NEGOCIO`.

### Workshops
`WorkshopAdmin` = documento completo com `versao` e `sessoes[].vagasOcupadas`.

Corpo de criação e edição:
```json
{
  "slug": "workshop-etiqueta", "titulo": "Workshop Etiqueta", "resumo": "…", "descricao": "…",
  "temas": [ { "titulo": "Etiqueta Social", "pontos": ["…"] } ],
  "data": "2026-11-28",
  "local": { "nome": "Hotel …", "endereco": "…", "cidade": "Luanda", "mapaUrl": "https://…" },
  "imagemUrl": "https://…",
  "sessoes": [ { "id": "…", "publico": "Crianças", "idadeMin": 6, "idadeMax": 12, "inicio": "2026-11-28T09:00:00+01:00", "fim": "2026-11-28T12:00:00+01:00", "precoKz": 15000, "vagas": 20 } ],
  "versao": 3
}
```
- `data`: o dia em Luanda (`AAAA-MM-DD`) ou o instante devolvido pela API; guarda-se 00:00 de Luanda. `inicio`/`fim`: ISO 8601 com fuso, no mesmo dia de `data`, `inicio < fim`. `idadeMin`/`idadeMax`: os dois ou nenhum. Até 6 sessões. Sem `id`, a sessão é nova; um `id` de outra sessão → 400.
- A edição corre numa transação: uma confirmação ao mesmo tempo nunca perde a vaga ocupada.
- Um workshop `cancelado` já não se edita nem muda de estado (409 `ESTADO_INVALIDO`).

| Método e rota | Função | Respostas |
|---------------|--------|-----------|
| `GET /api/admin/workshops?estado=…` | Todos, por `data` desc | 200 lista |
| `POST /api/admin/workshops` | Criar (`rascunho`) | 201 `WorkshopAdmin`; 409 `SLUG_EM_USO` |
| `GET /api/admin/workshops/:id` | Detalhe | 200 |
| `PUT /api/admin/workshops/:id` | Substituir dados e sessões (com `versao`). Sessões existentes mantêm o `id`. `vagasOcupadas` nunca vem do cliente. | 200; 409 `VERSAO_DESATUALIZADA`; 409 `TEM_DEPENDENCIAS` (remover sessão com inscritos); 422 (`vagas` < `vagasOcupadas`) |
| `PATCH /api/admin/workshops/:id/estado` | `{ "estado": "publicado" \| "rascunho" \| "encerrado", "versao" }` | 200; 422 se faltar algo para publicar; 409 `TEM_DEPENDENCIAS` para voltar a rascunho com pedidos |
| `POST /api/admin/workshops/:id/cancelar` | `{ "motivo": "…" }` (3–300). Numa transação, cancela o workshop e todos os pedidos pendentes e confirmados (`canceladoPor: "sistema"`, `motivo: "Workshop cancelado: …"`, visível ao aluno), liberta as vagas. Já cancelado → 409 `ESTADO_INVALIDO`. | 200 `{ "dados": { "workshop": WorkshopAdmin, "pedidosCancelados": 23 } }` |
| `GET /api/admin/workshops/:id/inscritos?sessaoId=…&estado=…` | Lista para impressão. Sem `estado`: pendentes e confirmados. `sessaoId` de outro workshop → 404. | 200 `{ "dados": [ { "referencia", "estado", "participante", "sessao": { "publico", "inicio" }, "responsavel": { "nome", "telefone", "email" } } ] }` (ordem: sessão, nome) |
| `DELETE /api/admin/workshops/:id` | Só sem pedidos | 204; 409 `TEM_DEPENDENCIAS` |

### Pedidos
`PedidoAdmin` = `PedidoAluno` + `{ id, aluno: { id, nome, email, telefone }, formaPagamento, notaInterna, decididoPor: { id, nome }, canceladoPor }`.

| Método e rota | Função | Respostas |
|---------------|--------|-----------|
| `GET /api/admin/pedidos?estado=…&tipo=…&q=…&pagina=…` | Lista. `q` = referência exata (sem distinguir maiúsculas) **ou** parte do nome (sem distinguir acentos), e-mail ou telefone do aluno. Ordem: `pendente` por `criadoEm` asc (mais antigos primeiro); restantes por `criadoEm` desc; sem filtro de estado, os pendentes vêm primeiro. | 200 paginado |
| `GET /api/admin/pedidos/:referencia` | Detalhe | 200 `PedidoAdmin` |
| `POST /api/admin/pedidos/:referencia/confirmar` | `{ "formaPagamento": "transferencia" \| "multicaixa_express" \| "numerario" \| "outro", "notaInterna"?: "…" }`. Transação do `DATABASE.md` 7. Envia o e-mail "pedido confirmado" depois de gravar. | 200 `PedidoAdmin`; 409 `ESTADO_INVALIDO`; 409 `SESSAO_ESGOTADA` (o pedido continua pendente); 409 `INSCRICOES_FECHADAS` (sessão removida ou workshop cancelado) |
| `POST /api/admin/pedidos/:referencia/rejeitar` | `{ "motivo": "…" }` (obrigatório, 3–300) | 200; 409 `ESTADO_INVALIDO` |
| `POST /api/admin/pedidos/:referencia/cancelar` | `{ "motivo"?: "…" }`. Pendentes (qualquer tipo) ou workshops confirmados (liberta a vaga). Cursos confirmados → 409 (usar "retirar acesso"). | 200; 409 `ESTADO_INVALIDO` |
| `PATCH /api/admin/pedidos/:referencia/nota` | `{ "notaInterna": "…" }` (até 500; vazia apaga a nota) | 200 |

### Alunos e acessos
| Método e rota | Função | Respostas |
|---------------|--------|-----------|
| `GET /api/admin/alunos?q=…&pagina=…` | Lista de utilizadores com `papel = aluno`, por `criadoEm` desc. `q` sobre nome, e-mail, telefone. | 200 paginado: `{ id, nome, email, telefone, ativo, criadoEm, ultimoAcessoEm, cursosAtivos }` |
| `GET /api/admin/alunos/:id` | Perfil + inscrições (`{ curso: { id, slug, titulo, totalAulas }, ativa, origem, concedidaEm, retiradaEm, motivoRetirada, progresso: { percentagem, aulasConcluidas, concluidoEm } }`, ativas primeiro) + 20 pedidos recentes (`PedidoAdmin`) + certificados (`CertificadoAdmin`) | 200; 404 se não for um aluno |
| `PATCH /api/admin/alunos/:id` | `{ "ativo": false \| true }`. Desativar incrementa `versaoToken`. Não se pode desativar a si própria nem a outra admin. | 200; 422 |
| `POST /api/admin/alunos/:id/acessos` | `{ "cursoId": "…" }`. Concede acesso manual (cria ou reativa a inscrição, `origem: "manual"`). | 201/200; 409 `JA_TEM_ACESSO` |
| `POST /api/admin/alunos/:id/acessos/:cursoId/retirar` | `{ "motivo": "…" }` (3–300). `ativa = false`, mantém o progresso. Idempotente: uma inscrição já retirada é devolvida como está. | 200 (a inscrição, como na ficha); 404 se não houver inscrição |

### Certificados
`CertificadoAdmin` = `{ id, codigo, nomeAluno, tituloCurso, cargaHorariaMin, concluidoEm, revogado, aluno: { id, nome, email }, curso: { id, slug, titulo }, revogadoEm, motivoRevogacao, criadoEm }`.

| Método e rota | Função | Respostas |
|---------------|--------|-----------|
| `GET /api/admin/certificados?q=…&pagina=…&limite=…` | Pesquisa por código (aceita minúsculas e sem hífenes), nome do aluno ou título do curso (sem acentos), mais recentes primeiro | 200 paginado (`CertificadoAdmin`) |
| `POST /api/admin/certificados/:codigo/revogar` | `{ "motivo": "…" }` (3–300). Guarda `revogadoEm` e `revogadoPor`. A verificação pública passa a mostrar `revogado: true`, o PDF deixa de se descarregar (409) e não se emite outro para o mesmo curso. | 200 `CertificadoAdmin`; 409 `ESTADO_INVALIDO` se já revogado; 404 |

### Configurações
| Método e rota | Função | Respostas |
|---------------|--------|-----------|
| `GET /api/admin/configuracoes` | Documento completo, com `versao` | 200 |
| `PUT /api/admin/configuracoes` | Substitui. Valida o WhatsApp (E.164), os domínios das redes sociais e os marcadores da mensagem (`{referencia}` obrigatório). | 200; 409 `VERSAO_DESATUALIZADA` |

### Site (opcional, decisão A4)
#### `POST /api/admin/site/atualizar`
Dispara a build do front-end (páginas de partilha e `catalogo.json`) através da API do GitHub (ver 8.3).
- `202` → `{ "dados": { "mensagem": "O site vai ser atualizado nos próximos minutos." } }`
- Sem configuração do GitHub → 422 `REGRA_NEGOCIO` ("Funcionalidade não configurada"). Falha do GitHub → 502. Limite: 6 por hora.

---

## 8. Serviços externos

Todas as chamadas externas saem **só da API** (exceto o iframe do YouTube e os links do WhatsApp e das redes sociais, que são do browser), através de um único módulo por serviço em `backend/src/servicos/`, com `fetch`, tempo limite explícito e registo sem dados sensíveis.

### 8.1 Brevo (e-mail transacional)
| Item | Valor |
|------|-------|
| Pedido | `POST https://api.brevo.com/v3/smtp/email`, cabeçalho `api-key: <BREVO_API_KEY>` |
| Usos | (1) link de redefinição de palavra-passe; (2) "O seu pedido foi confirmado" (curso: link para "Os meus cursos"; workshop: data, hora, local, participante e link para "Os meus workshops") |
| Tempo limite | 10 s |
| Novas tentativas | Nenhuma automática (evita e-mails duplicados). A recuperação pode ser repetida pelo utilizador; a confirmação aparece sempre na plataforma. |
| Falha | Registada (`email_falhou`, tipo, idPedido, sem o endereço completo). Nunca reverte a operação principal. |
| Conteúdo | Texto simples + HTML mínimo com as cores da marca. Sem dados além do necessário (nunca palavras-passe). |
| Limites | Plano gratuito: 300 e-mails/dia. |

### 8.2 YouTube
| Item | Valor |
|------|-------|
| Reprodução | Só no browser: `https://www.youtube-nocookie.com/embed/<idVideo>?rel=0&modestbranding=1` |
| Miniaturas | `https://i.ytimg.com/vi/<idVideo>/hqdefault.jpg` (browser) |
| Validação (admin) | API → `GET https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<id>&format=json`. Sem chave. Tempo limite 5 s. 200 = existe e é incorporável; 401/403/404 = privado, não incorporável ou inexistente. Outras falhas → `verificado: false`. |
| Proteção | O `idVideo` de aulas pagas nunca sai em `/api/publico` nem para não inscritos (testes obrigatórios). |

### 8.3 GitHub (opcional, A4)
| Item | Valor |
|------|-------|
| Pedido | `POST https://api.github.com/repos/<GITHUB_REPOSITORIO>/actions/workflows/deploy-frontend.yml/dispatches` com `{ "ref": "main" }` |
| Autenticação | `Authorization: Bearer <GITHUB_TOKEN_DEPLOY>`: token *fine-grained* só com permissão **Actions: Read and write** neste repositório, com data de expiração. |
| Tempo limite | 10 s. Sem novas tentativas. |

### 8.4 WhatsApp e redes sociais
Sem integração do lado da API. A API fornece o número e o modelo da mensagem (`/api/publico/configuracoes`); o front-end constrói `https://wa.me/<numero sem +>?text=<mensagem codificada>` com a referência, a descrição, o valor formatado e o nome.

### 8.5 Webhooks
**Nenhum no MVP.** Não há pagamentos automáticos nem serviços que notifiquem a API. Quando houver um gateway de pagamento (futuro), os *webhooks* terão de ser verificados por assinatura HMAC com segredo próprio, ser idempotentes (por ID de evento) e responder em menos de 5 s.

---

## 9. Limitação de pedidos (*rate limiting*)

`express-rate-limit` em memória (uma só instância no Render; reinicia a contagem quando a API reinicia, o que é aceitável). `trust proxy = 1` para obter o IP real.

| Rota | Limite | Chave |
|------|--------|-------|
| `POST /api/auth/entrar` | 10 por 15 min | IP + e-mail |
| `POST /api/auth/registo` | 5 por hora | IP |
| `POST /api/auth/recuperar` | 5 por hora | IP; e 3 por hora por e-mail |
| `POST /api/auth/redefinir` | 10 por hora | IP |
| `PUT /api/eu/palavra-passe` | 10 por hora | utilizador |
| `POST /api/eu/pedidos` | 20 por hora | utilizador |
| `GET /api/publico/certificados/:codigo` | 30 por 15 min | IP |
| `POST /api/admin/site/atualizar` | 6 por hora | utilizador |
| Todas as outras rotas | 300 por 15 min | IP |

Resposta: 429 `LIMITE_EXCEDIDO` com `Retry-After` e cabeçalhos `RateLimit-*`.

---

## 10. CORS e cabeçalhos

- **Origens permitidas**: só as de `CORS_ORIGENS` (ex.: `https://tonyhih.github.io`; em desenvolvimento `http://localhost:5173`). Outras origens não recebem cabeçalhos CORS.
- **Métodos**: `GET, POST, PUT, PATCH, DELETE`. **Cabeçalhos**: `Authorization, Content-Type`. **Expostos**: `X-Id-Pedido, Retry-After, Content-Disposition`. `credentials: false` (não há cookies). `maxAge: 600`.
- **Helmet** com as predefinições (a API não serve HTML).
- Respostas de `/api/eu` e `/api/admin`: `Cache-Control: private, no-store`.

---

## 11. Variáveis de ambiente

### API (Render; local em `backend/.env`)
| Variável | Obrigatória | Secreta | Descrição |
|----------|:-----------:|:-------:|-----------|
| `NODE_ENV` | ✔ | | `production` / `development` / `test` |
| `PORT` | ✔ (Render define) | | Porta HTTP |
| `MONGODB_URI` | ✔ | ✔ | Ligação ao Atlas (utilizador `app-vanuza`) |
| `JWT_SECRET` | ✔ | ✔ | ≥ 32 caracteres aleatórios |
| `JWT_VALIDADE` | | | Por omissão `7d` |
| `CORS_ORIGENS` | ✔ | | Origens separadas por vírgula, sem caminho |
| `URL_SITE` | ✔ | | URL pública do site (links nos e-mails e no PDF) |
| `BREVO_API_KEY` | ✔ em produção | ✔ | Chave do Brevo. Sem ela, em desenvolvimento os e-mails são só registados na consola. |
| `EMAIL_REMETENTE` | ✔ em produção | | Endereço verificado no Brevo |
| `NOME_REMETENTE` | | | Por omissão `Vanuza Cursos` |
| `GITHUB_TOKEN_DEPLOY` | | ✔ | Só para `POST /api/admin/site/atualizar` |
| `GITHUB_REPOSITORIO` | | | `Tonyhih/vanuza-cursos` |
| `VERSAO_APP` | | | Versão mostrada em `/api/saude` (por omissão a do `package.json`) |

### Front-end (variáveis do repositório no GitHub; local em `frontend/.env`) — **só valores públicos**
| Variável | Descrição |
|----------|-----------|
| `VITE_API_URL` | URL base da API (sem `/api`) |
| `VITE_BASE` | Caminho base do site (`/vanuza-cursos/`) |
| `VITE_URL_SITE` | URL pública completa do site |

Nenhuma chave, segredo ou token pode ter o prefixo `VITE_` (o Vite inclui-o no código público).

---

## 12. Privacidade e tratamento de falhas

### 12.1 Privacidade
- Cada rota devolve uma **projeção** definida (secções 5–7). Os testes verificam que as projeções públicas e de aluno não contêm `hashPalavraPasse`, `versaoToken`, `notaInterna`, `decididoPor`, `idVideo` de aulas pagas, nem dados de outros alunos.
- Erros de autenticação e de recuperação não revelam se um e-mail existe (exceto no registo, onde `EMAIL_JA_REGISTADO` é necessário para a experiência; mitigado pelo limite de 5 registos por hora). **[DECISÃO C2]**
- Registos: método, rota (sem *query string* das rotas de autenticação), estado, duração, idPedido, id do utilizador. Nunca corpos de pedido, tokens, palavras-passe, `MONGODB_URI`, nem e-mails/telefones completos.
- A lista de inscritos de workshops (dados de menores) só existe em `/api/admin`.

### 12.2 Falhas
| Falha | Comportamento |
|-------|---------------|
| API a acordar (Render) | O front-end mostra o aviso de arranque a frio (DESIGN 8.2) e usa `catalogo.json` nas páginas públicas. |
| Base de dados indisponível | `/api/saude` → 503; restantes rotas → 503 `INDISPONIVEL`. O Mongoose volta a ligar sozinho. |
| Erro numa transação | Revertida por inteiro; repetida automaticamente em erros transitórios; se falhar, 500 sem alterações parciais. |
| Brevo indisponível | Operação principal concluída; falha registada (8.1). |
| oEmbed do YouTube indisponível | `verificado: false` com aviso (7, YouTube). |
| GitHub indisponível | 502 em `site/atualizar`; o site atual continua no ar. |
| Pedido repetido pelo cliente (rede lenta, duplo toque) | Criar pedido: 409 com a referência existente. Confirmar/rejeitar repetido: 409 `ESTADO_INVALIDO`, que o front-end trata como "já feito" e recarrega. Marcar aula: idempotente. |
| Tempo limite no cliente | 15 s por pedido (90 s na primeira chamada enquanto a API acorda). As escritas não são repetidas automaticamente pelo front-end; o utilizador vê "Tentar de novo". |

---

## 13. Resumo das rotas

| Método | Rota | Acesso |
|--------|------|--------|
| GET | `/api/saude` | público |
| POST | `/api/auth/registo` · `/api/auth/entrar` · `/api/auth/recuperar` · `/api/auth/redefinir` | público |
| GET | `/api/auth/eu` | sessão |
| GET | `/api/publico/catalogo` · `/cursos` · `/cursos/:slug` · `/workshops` · `/workshops/:slug` · `/configuracoes` · `/certificados/:codigo` | público |
| PATCH | `/api/eu/perfil` | sessão |
| PUT | `/api/eu/palavra-passe` | sessão |
| POST | `/api/eu/sair-todas` | sessão |
| GET | `/api/eu/cursos` · `/api/eu/cursos/:slug` · `/api/eu/cursos/:slug/estado` | sessão |
| PUT/DELETE | `/api/eu/cursos/:slug/aulas/:aulaId/concluida` | sessão + inscrição |
| PUT | `/api/eu/cursos/:slug/ultima-aula` | sessão + inscrição |
| POST/GET | `/api/eu/pedidos` · GET `/api/eu/pedidos/:referencia` · POST `/api/eu/pedidos/:referencia/cancelar` | sessão (dono) |
| GET | `/api/eu/certificados` · `/api/eu/certificados/:codigo/pdf` | sessão (dono) |
| GET | `/api/admin/painel` | admin |
| GET/POST/GET/PUT/PATCH/DELETE | `/api/admin/cursos…` | admin |
| POST | `/api/admin/youtube/validar` | admin |
| GET/POST/GET/PUT/PATCH/POST/GET/DELETE | `/api/admin/workshops…` | admin |
| GET/GET/POST×3/PATCH | `/api/admin/pedidos…` | admin |
| GET/GET/PATCH/POST/POST | `/api/admin/alunos…` | admin |
| GET/POST | `/api/admin/certificados…` | admin |
| GET/PUT | `/api/admin/configuracoes` | admin |
| POST | `/api/admin/site/atualizar` (opcional) | admin |

---

## 14. Decisões (aprovadas)

| ID | Decisão | Proposta |
|----|---------|----------|
| **C1** | Pedido pendente de workshop reserva vaga? | **Não.** A vaga só é ocupada na confirmação; se a sessão encher entretanto, a confirmação devolve "esgotado" e a administradora resolve no WhatsApp. Evita vagas presas por pedidos nunca pagos. |
| **C2** | Registo indica que o e-mail já existe | Sim (necessário para a pessoa perceber que já tem conta), com limite de 5 registos por hora por IP. |
| **C3** | Botão "Atualizar site" (A4) | Implementar `POST /api/admin/site/atualizar` numa fase posterior do plano, só se o dono criar o token do GitHub. |
