# DATABASE — Vanuza Cursos

> **Estado:** v0.2, aprovado (decisões B1–B6 aceites)
> **Fonte de verdade** do modelo de dados. Depende de `PRD.md` (v0.3) e `ARCHITECTURE.md` (v0.2).
> Princípio: guardar só o que as jornadas do PRD precisam, sem duplicação desnecessária e sem otimizações antecipadas.
> **[DECISÃO Bx]** marca o que precisa de aprovação (resumo na secção 13).

---

## 1. Tecnologia

| Item | Escolha |
|------|---------|
| Motor | **MongoDB** (Atlas, cluster partilhado **M0** gratuito, 512 MB, *replica set* de 3 nós, MongoDB 7 ou superior) |
| Acesso | **Mongoose** (versão atual, 9.x) a partir da API (Render). Nenhum outro cliente acede à base de dados. |
| Bases | `vanuza_cursos` (produção), `vanuza_cursos_dev` (desenvolvimento). Testes usam `mongodb-memory-server`. |
| Transações | Sim (o M0 é um *replica set*). Usadas só onde a secção 7 indica. |
| Fuso horário | Todas as datas guardadas em **UTC** (`Date`). A conversão para `Africa/Luanda` (UTC+1, sem horário de verão) é feita na apresentação. |
| Dinheiro | Valores em **Kwanzas inteiros** (`Number` inteiro, sem casas decimais). Ex.: `20000`. |

### Convenções
- Nomes de coleções e campos em português, *camelCase*, sem acentos (`precoKz`, `criadoEm`).
- Todos os documentos de topo têm `criadoEm` e `atualizadoEm` (opção `timestamps` do Mongoose com estes nomes).
- Identificadores: `ObjectId` (`_id`). Os subdocumentos de arrays (módulos, aulas, sessões) também têm `_id` próprio.
- Campos de texto: `trim` sempre; tamanhos máximos definidos em cada campo.
- Campos opcionais ausentes ficam **omitidos** (não `null`), exceto quando indicado.
- O Mongoose valida tudo (validadores de esquema, `runValidators` em atualizações, `sanitizeFilter` global). A API valida antes com Zod (ver `API.md`). Não se usam validadores `$jsonSchema` no MongoDB: um só ponto de verdade no código.
- `optimisticConcurrency: true` em `cursos`, `workshops` e `configuracoes` (edições da administração não se sobrepõem em silêncio).

---

## 2. Visão geral das coleções

| Coleção | O que guarda | Volume esperado (3 anos) |
|---------|--------------|--------------------------|
| `utilizadores` | Contas de alunos e administradoras | até ~10 000 |
| `cursos` | Cursos com módulos e aulas **embebidos** | até ~50 |
| `workshops` | Workshops com sessões **embebidas** | até ~150 |
| `pedidos` | Pedidos de curso e inscrições em workshops (são o mesmo fluxo) | até ~30 000 |
| `inscricoes` | Acesso de um aluno a um curso + progresso | até ~20 000 |
| `certificados` | Certificados emitidos | até ~10 000 |
| `configuracoes` | Documento único de configurações do site | 1 |
| `tokensRecuperacao` | Tokens de redefinição de palavra-passe (expiram sozinhos) | poucos |
| `migracoes` | Registo das migrações aplicadas | dezenas |

Estimativa de espaço: menos de 50 MB em 3 anos (cerca de 10 % do M0).

### Decisões de modelação (em relação ao PRD secção 9)
| Entidade do PRD | No modelo | Porquê |
|-----------------|-----------|--------|
| Módulo, Aula | Embebidos em `cursos.modulos[].aulas[]` | Pertencem ao curso, são lidos sempre com ele, são poucos (< 100 por curso) e a ordem é a ordem do array. |
| Sessão de workshop | Embebida em `workshops.sessoes[]` | Pertence ao workshop; 1–4 por workshop. |
| Progresso | Embebido em `inscricoes.progresso` | É 1:1 com a inscrição; evita uma coleção e uma junção. |
| Inscrição em workshop | É um `pedido` com `tipo: "workshop"` | O fluxo (pendente → confirmado) e os dados são os mesmos; evita duplicação. |
| Token de recuperação | `tokensRecuperacao` com expiração automática (TTL) | Necessário porque D4 = e-mail. |

---

## 3. Diagrama ER

```mermaid
erDiagram
  UTILIZADORES ||--o{ PEDIDOS : "faz"
  UTILIZADORES ||--o{ INSCRICOES : "tem"
  UTILIZADORES ||--o{ CERTIFICADOS : "recebe"
  UTILIZADORES ||--o{ TOKENS_RECUPERACAO : "pede"
  CURSOS ||--o{ PEDIDOS : "é pedido em"
  CURSOS ||--o{ INSCRICOES : "dá acesso"
  CURSOS ||--o{ CERTIFICADOS : "certifica"
  WORKSHOPS ||--o{ PEDIDOS : "sessão pedida em"
  PEDIDOS |o--o| INSCRICOES : "origina"

  UTILIZADORES {
    ObjectId _id
    string nome
    string email UK
    string telefone
    string hashPalavraPasse
    string papel
    bool ativo
    int versaoToken
  }
  CURSOS {
    ObjectId _id
    string slug UK
    string titulo
    int precoKz
    string estado
    array modulos "aulas embebidas"
  }
  WORKSHOPS {
    ObjectId _id
    string slug UK
    date data
    string estado
    array sessoes "vagas, vagasOcupadas"
  }
  PEDIDOS {
    ObjectId _id
    string referencia UK
    string tipo
    ObjectId alunoId FK
    ObjectId cursoId FK
    ObjectId workshopId FK
    ObjectId sessaoId
    int valorKz
    string estado
  }
  INSCRICOES {
    ObjectId _id
    ObjectId alunoId FK
    ObjectId cursoId FK
    ObjectId pedidoId FK
    bool ativa
    object progresso
  }
  CERTIFICADOS {
    ObjectId _id
    string codigo UK
    ObjectId alunoId FK
    ObjectId cursoId FK
    bool revogado
  }
  TOKENS_RECUPERACAO {
    ObjectId _id
    ObjectId utilizadorId FK
    string hashToken UK
    date expiraEm
  }
  CONFIGURACOES {
    string _id "geral"
  }
```

---

## 4. Coleções em detalhe

Legenda: **Obr.** = obrigatório. Os tamanhos são em caracteres.

### 4.1 `utilizadores`

| Campo | Tipo | Obr. | Regras |
|-------|------|:----:|--------|
| `_id` | ObjectId | ✔ | |
| `nome` | String | ✔ | 2–80. |
| `email` | String | ✔ | Minúsculas, `trim`, formato de e-mail, máx. 254. **Único.** |
| `telefone` | String | ✔ | Normalizado em E.164 sem espaços (`+244923456789`). Regex `^\+[1-9]\d{7,14}$`. Por omissão o prefixo é `+244`. |
| `hashPalavraPasse` | String | ✔ | bcrypt (custo 12). `select: false`: nunca sai em consultas por omissão. |
| `papel` | String | ✔ | `aluno` \| `admin`. Por omissão `aluno`. Nunca aceite de dados do cliente. |
| `ativo` | Boolean | ✔ | Por omissão `true`. `false` impede o login e invalida sessões. |
| `versaoToken` | Number (int ≥ 0) | ✔ | Por omissão `0`. Incrementado ao mudar/redefinir a palavra-passe, sair de todas as sessões, desativar. |
| `privacidadeAceiteEm` | Date | ✔ | Data da aceitação da política de privacidade no registo. |
| `ultimoAcessoEm` | Date | | Atualizado ao entrar (não em cada pedido). |
| `anonimizadoEm` | Date | | Preenchido quando a conta é eliminada (ver 9.3). |
| `criadoEm`, `atualizadoEm` | Date | ✔ | |

### 4.2 `cursos`

| Campo | Tipo | Obr. | Regras |
|-------|------|:----:|--------|
| `slug` | String | ✔ | `^[a-z0-9]+(-[a-z0-9]+)*$`, 3–80. **Único.** Gerado do título; editável enquanto o curso está em rascunho. |
| `titulo` | String | ✔ | 3–120. |
| `resumo` | String | ✔ | 10–200. Usado nos cartões e na meta descrição. |
| `descricao` | String | ✔ | 10–5000. Texto simples. |
| `aprendizagens` | [String] | | 0–12 itens de 3–160. "O que vai aprender". |
| `publicoAlvo` | String | | Até 200. |
| `imagemCapaUrl` | String | | URL `https://`, máx. 500. Se ausente, usa-se a miniatura de `idVideoApresentacao`. |
| `idVideoApresentacao` | String | | ID YouTube `^[A-Za-z0-9_-]{11}$`. Público. |
| `precoKz` | Number (int) | ✔ | 1–10 000 000. |
| `estado` | String | ✔ | `rascunho` \| `publicado` \| `arquivado`. Por omissão `rascunho`. |
| `destaque` | Boolean | ✔ | Por omissão `false`. Aparece na landing page. |
| `ordem` | Number (int) | ✔ | Por omissão `0`. Ordenação no catálogo (crescente). |
| `publicadoEm` | Date | | Primeira publicação. |
| `modulos` | [Módulo] | ✔ | 0–30 módulos. |
| `totalAulas` | Number (int) | ✔ | **Derivado**, recalculado ao gravar. |
| `duracaoTotalMin` | Number (int) | ✔ | **Derivado**: soma de `duracaoMin`. Usado no cartão e no certificado. |
| `criadoEm`, `atualizadoEm` | Date | ✔ | |

**Módulo** (`modulos[]`): `_id`, `titulo` (2–120, obr.), `aulas` ([Aula], 0–60).

**Aula** (`modulos[].aulas[]`):

| Campo | Tipo | Obr. | Regras |
|-------|------|:----:|--------|
| `_id` | ObjectId | ✔ | Estável: reordenar ou mover uma aula mantém o `_id` (o progresso depende dele). |
| `titulo` | String | ✔ | 2–120. |
| `descricao` | String | | Até 5000. Texto simples. |
| `idVideo` | String | ✔ | ID YouTube (11 caracteres). **Dado protegido**: só sai para inscritos, administradoras, ou se `gratuita = true`. |
| `duracaoMin` | Number (int) | ✔ | 1–600. |
| `gratuita` | Boolean | ✔ | Por omissão `false`. Aula de amostra (RF-13). |

Regras:
- Só pode passar a `publicado` com pelo menos 1 aula, `resumo`, `descricao` e `precoKz`.
- Com inscrições existentes, o curso não pode ser apagado (só `arquivado`) e as aulas com progresso registado não podem ser apagadas (só editadas). **[DECISÃO B1]**
- Os campos derivados são calculados num `pre('validate')`; nunca vêm do cliente.

### 4.3 `workshops`

| Campo | Tipo | Obr. | Regras |
|-------|------|:----:|--------|
| `slug` | String | ✔ | Como em `cursos`. **Único.** |
| `titulo` | String | ✔ | 3–120. |
| `resumo` | String | ✔ | 10–200. |
| `descricao` | String | | Até 5000. |
| `temas` | [Tema] | | 0–4. Tema = `{ titulo (2–80), pontos: [String 2–160], 0–10 }`. Ex.: "Etiqueta Social" com os seus pontos. |
| `data` | Date | ✔ | Dia do evento (00:00 de Luanda, guardado em UTC). |
| `local` | Objeto | ✔ | `{ nome (2–160, obr.), endereco (até 200), cidade (2–80, obr.), mapaUrl (https, até 500) }`. |
| `imagemUrl` | String | | `https://`, até 500. |
| `estado` | String | ✔ | `rascunho` \| `publicado` \| `encerrado` \| `cancelado`. |
| `canceladoEm`, `motivoCancelamento` | Date, String (até 300) | | Quando `cancelado`. |
| `sessoes` | [Sessão] | ✔ | 1–6 para publicar. |
| `criadoEm`, `atualizadoEm` | Date | ✔ | |

**Sessão** (`sessoes[]`):

| Campo | Tipo | Obr. | Regras |
|-------|------|:----:|--------|
| `_id` | ObjectId | ✔ | |
| `publico` | String | ✔ | 2–40. Ex.: "Crianças", "Adultos". |
| `idadeMin`, `idadeMax` | Number (int) | | 0–120; se um existir, os dois existem e `idadeMin ≤ idadeMax`. |
| `inicio`, `fim` | Date | ✔ | `inicio < fim`; no mesmo dia de `data`. |
| `precoKz` | Number (int) | ✔ | 1–10 000 000. |
| `vagas` | Number (int) | ✔ | 1–1000. Não pode baixar abaixo de `vagasOcupadas`. |
| `vagasOcupadas` | Number (int) | ✔ | Por omissão `0`. **Só alterado pelo serviço de pedidos** (confirmar +1; anular confirmado −1). Nunca vem do cliente. |

Regras:
- As inscrições fecham quando `inicio` da sessão já passou, ou quando o workshop não está `publicado`.
- Uma sessão com `vagasOcupadas > 0` não pode ser apagada.

### 4.4 `pedidos`

| Campo | Tipo | Obr. | Regras |
|-------|------|:----:|--------|
| `referencia` | String | ✔ | **Única.** `CUR-XXXXXX` ou `WSH-XXXXXX`, com 6 caracteres aleatórios do alfabeto Crockford base32 sem caracteres ambíguos (`0-9 A-H J K M N P-T V-Z`). Gerada no servidor; em caso de colisão, gera-se outra. **[DECISÃO B2]** |
| `tipo` | String | ✔ | `curso` \| `workshop`. |
| `alunoId` | ObjectId → `utilizadores` | ✔ | Dono do pedido. |
| `cursoId` | ObjectId → `cursos` | se `tipo = curso` | |
| `workshopId` | ObjectId → `workshops` | se `tipo = workshop` | |
| `sessaoId` | ObjectId (sessão em `workshops.sessoes`) | se `tipo = workshop` | |
| `participante` | `{ nome (2–80), idade (int 0–120) }` | se `tipo = workshop` | `idade` obrigatória se a sessão tiver faixa etária, e tem de estar dentro dela. |
| `descricaoItem` | String | ✔ | **Fotografia** do que foi pedido (ex.: "Etiqueta à Mesa" ou "Workshop Etiqueta — Adultos, 28/11/2026 14h00"). Mantém o histórico legível se o curso/workshop mudar. |
| `valorKz` | Number (int) | ✔ | **Fotografia** do preço no momento do pedido (RF-26). |
| `estado` | String | ✔ | `pendente` \| `confirmado` \| `rejeitado` \| `cancelado`. |
| `formaPagamento` | String | se `confirmado` | `transferencia` \| `multicaixa_express` \| `numerario` \| `outro`. |
| `notaInterna` | String | | Até 500. **Só administradora.** |
| `motivo` | String | se `rejeitado`; opcional se `cancelado` | Até 300. Visível ao aluno. |
| `decididoPor` | ObjectId → `utilizadores` | se `confirmado`/`rejeitado`/`cancelado` pela admin | |
| `decididoEm` | Date | idem | |
| `canceladoPor` | String | se `cancelado` | `aluno` \| `admin` \| `sistema` (ex.: workshop cancelado). |
| `criadoEm`, `atualizadoEm` | Date | ✔ | |

**Transições de estado permitidas** (aplicadas no serviço):

```mermaid
stateDiagram-v2
  [*] --> pendente: aluno cria
  pendente --> confirmado: admin confirma
  pendente --> rejeitado: admin rejeita (motivo)
  pendente --> cancelado: aluno ou admin cancela
  confirmado --> cancelado: admin anula (workshop) / workshop cancelado
```

- Um pedido `confirmado` de **curso** não volta atrás; para retirar o acesso usa-se a inscrição (`ativa = false`).
- Pedidos **nunca são apagados** (histórico financeiro).

### 4.5 `inscricoes`

| Campo | Tipo | Obr. | Regras |
|-------|------|:----:|--------|
| `alunoId` | ObjectId → `utilizadores` | ✔ | |
| `cursoId` | ObjectId → `cursos` | ✔ | **Único com `alunoId`.** |
| `origem` | String | ✔ | `pedido` \| `manual`. |
| `pedidoId` | ObjectId → `pedidos` | se `origem = pedido` | |
| `ativa` | Boolean | ✔ | Por omissão `true`. |
| `concedidaPor` | ObjectId → `utilizadores` | ✔ | Administradora que confirmou o pedido ou deu o acesso. |
| `concedidaEm` | Date | ✔ | |
| `retiradaPor`, `retiradaEm`, `motivoRetirada` | ObjectId, Date, String (até 300) | | Quando `ativa = false`. |
| `progresso.aulasConcluidas` | [ObjectId] | ✔ | IDs de aulas do curso. Sem repetidos (`$addToSet`). Por omissão `[]`. |
| `progresso.ultimaAulaId` | ObjectId | | Última aula aberta (RF-33). |
| `progresso.percentagem` | Number (int 0–100) | ✔ | **Derivado**: concluídas que ainda existem no curso ÷ `totalAulas`. Recalculado em cada alteração de progresso. |
| `progresso.concluidoEm` | Date | | Quando chega a 100 % pela primeira vez. |
| `criadoEm`, `atualizadoEm` | Date | ✔ | |

Regras:
- Voltar a dar acesso a quem o perdeu reativa a mesma inscrição (mantém o progresso).
- Se o curso ganhar aulas novas depois de o aluno concluir, a percentagem baixa, mas `concluidoEm` e o certificado mantêm-se.

### 4.6 `certificados`

| Campo | Tipo | Obr. | Regras |
|-------|------|:----:|--------|
| `codigo` | String | ✔ | **Único.** `VC-XXXX-XXXX` (8 caracteres Crockford base32, aleatórios, ~40 bits). |
| `alunoId` | ObjectId → `utilizadores` | ✔ | |
| `cursoId` | ObjectId → `cursos` | ✔ | **Único com `alunoId`** (um certificado por aluno e curso). |
| `nomeAluno` | String | ✔ | Fotografia do nome no momento da emissão. |
| `tituloCurso` | String | ✔ | Fotografia. |
| `cargaHorariaMin` | Number (int) | ✔ | Fotografia de `duracaoTotalMin`. |
| `concluidoEm` | Date | ✔ | |
| `revogado` | Boolean | ✔ | Por omissão `false`. |
| `revogadoEm`, `revogadoPor`, `motivoRevogacao` | Date, ObjectId, String (até 300) | | |
| `criadoEm`, `atualizadoEm` | Date | ✔ | |

Dados públicos pela verificação: `nomeAluno`, `tituloCurso`, `cargaHorariaMin`, `concluidoEm`, `revogado`. Nunca o e-mail nem o telefone.

### 4.7 `configuracoes` (documento único, `_id: "geral"`)

| Campo | Tipo | Regras |
|-------|------|--------|
| `whatsapp` | String | E.164 (`+244…`). **Obrigatório** para haver compras. |
| `mensagemWhatsapp` | String | Até 500. Modelo com marcadores `{nome}`, `{item}`, `{valor}`, `{referencia}`. Valor por omissão definido na migração. |
| `contactos` | `{ telefones: [String E.164] (0–3), email: String }` | Rodapé. Público. |
| `redes` | `{ facebook, instagram, tiktok, youtube }` | Cada uma URL `https://` do domínio correspondente (`facebook.com`, `instagram.com`, `tiktok.com`, `youtube.com`) ou ausente. |
| `sobre` | `{ titulo (até 120), texto (até 3000), fotoUrl (https) }` | Secção "Sobre a formadora". |
| `certificado` | `{ nomeFormadora (até 80), cargo (até 80), texto (até 300) }` | Usado no PDF. |
| `atualizadoPor` | ObjectId → `utilizadores` | |
| `criadoEm`, `atualizadoEm` | Date | |

Todos os campos, exceto `atualizadoPor`, são públicos (fazem parte de `catalogo.json`).

### 4.8 `tokensRecuperacao`

| Campo | Tipo | Obr. | Regras |
|-------|------|:----:|--------|
| `utilizadorId` | ObjectId → `utilizadores` | ✔ | |
| `hashToken` | String | ✔ | SHA-256 em hexadecimal do token enviado por e-mail. **Único.** O token em claro nunca é guardado. |
| `expiraEm` | Date | ✔ | Criação + 1 hora. **Índice TTL**: o MongoDB apaga o documento depois desta data. |
| `usadoEm` | Date | | Uso único. |
| `criadoEm` | Date | ✔ | |

Ao criar um token novo, os anteriores do mesmo utilizador são apagados.

### 4.9 `migracoes`

| Campo | Tipo | Regras |
|-------|------|--------|
| `_id` | String | Nome do ficheiro da migração (`001-configuracoes-iniciais`). |
| `aplicadaEm` | Date | |

---

## 5. Consultas reais e índices

Os índices saem das consultas que as jornadas fazem. Nada de índices "por precaução".

| # | Consulta (onde) | Índice |
|---|-----------------|--------|
| Q1 | Entrar / registo: utilizador por e-mail | `utilizadores { email: 1 }` **único** |
| Q2 | Admin: lista de alunos mais recentes | `utilizadores { papel: 1, criadoEm: -1 }` |
| Q3 | Admin: pesquisa de alunos por nome, e-mail ou telefone | Sem índice próprio (expressão regular sem acentos sobre ≤ 10 000 documentos, paginada). Revisto se passar de 10 000. **[DECISÃO B3]** |
| Q4 | Catálogo/landing: cursos publicados por ordem; destaques | `cursos { estado: 1, destaque: -1, ordem: 1 }` |
| Q5 | Detalhe de curso por slug | `cursos { slug: 1 }` **único** |
| Q6 | Workshops publicados futuros por data | `workshops { estado: 1, data: 1 }` |
| Q7 | Detalhe de workshop por slug | `workshops { slug: 1 }` **único** |
| Q8 | Pesquisa de pedido pela referência (vinda do WhatsApp) | `pedidos { referencia: 1 }` **único** |
| Q9 | "Os meus pedidos" / "As minhas inscrições" | `pedidos { alunoId: 1, tipo: 1, criadoEm: -1 }` |
| Q10 | Admin: pedidos por estado (pendentes mais antigos primeiro); contador do painel | `pedidos { estado: 1, criadoEm: 1 }` |
| Q11 | Painel: receita confirmada no mês | `pedidos { estado: 1, decididoEm: 1 }` |
| Q12 | Impedir 2 pedidos pendentes do mesmo aluno para o mesmo curso | `pedidos { alunoId: 1, cursoId: 1 }` **único parcial** com `{ estado: "pendente", tipo: "curso" }` |
| Q13 | Inscritos de uma sessão de workshop | `pedidos { sessaoId: 1, estado: 1 }` |
| Q14 | "Os meus cursos"; verificar acesso a uma aula | `inscricoes { alunoId: 1, cursoId: 1 }` **único** (serve também a consulta só por `alunoId`) |
| Q15 | Admin: alunos de um curso; contagem de inscrições | `inscricoes { cursoId: 1, ativa: 1 }` |
| Q16 | Verificação pública de certificado | `certificados { codigo: 1 }` **único** |
| Q17 | Emitir certificado só uma vez; certificados do aluno | `certificados { alunoId: 1, cursoId: 1 }` **único** |
| Q18 | Redefinir palavra-passe | `tokensRecuperacao { hashToken: 1 }` **único**; `{ expiraEm: 1 }` **TTL** (`expireAfterSeconds: 0`); `{ utilizadorId: 1 }` |

Total: 18 índices (além dos `_id`). Verificar com `explain()` nos testes de integração das consultas Q4, Q8, Q9, Q10 e Q14.

---

## 6. Posse e autorização dos dados

O MongoDB não tem segurança por linha (*row-level security*) para uma aplicação ligada com um único utilizador. A segurança por linha é aplicada **na camada de serviços da API**, com estas regras obrigatórias:

| Coleção | Dono | Regra de acesso |
|---------|------|-----------------|
| `utilizadores` | O próprio | Aluno lê/edita só o seu documento (`_id = req.utilizador.id`), e só `nome` e `telefone`. Admin lê todos; só altera `ativo`. Ninguém altera `papel` pela API. |
| `cursos` | Administração | Público: só `estado = publicado`, sem `idVideo` das aulas não gratuitas. Inscrito ativo: `idVideo` das aulas desse curso. Admin: tudo. |
| `workshops` | Administração | Público: só `publicado`/`encerrado`/`cancelado` (nunca `rascunho`). Admin: tudo. |
| `pedidos` | Aluno (`alunoId`) | Aluno: só os seus, **sem `notaInterna`** e sem `decididoPor`. Cria só para si. Cancela só os seus `pendente`. Admin: todos. |
| `inscricoes` | Aluno (`alunoId`) | Aluno: só as suas; altera só o `progresso` das suas inscrições ativas, e só com aulas que existem no curso. Admin: todas; concede e retira. |
| `certificados` | Aluno (`alunoId`) | Aluno: os seus (lista e PDF). Público: verificação por `codigo`, com a projeção pública. Admin: todos; revoga. |
| `configuracoes` | Administração | Público: leitura (sem `atualizadoPor`). Admin: escrita. |
| `tokensRecuperacao` | Sistema | Só o serviço de autenticação. Nunca exposto. |

Regras de implementação:
1. Todas as consultas de dados de aluno incluem `alunoId: req.utilizador.id` no **filtro**, não só uma verificação depois de ler.
2. Um recurso de outro aluno responde **404** (não 403), para não revelar que existe.
3. Cada modelo exporta as suas **projeções** (`publica`, `aluno`, `admin`) num só sítio; os serviços usam-nas sempre.
4. **Utilizadores da base de dados no Atlas:**
   - `app-vanuza` — `readWrite` só em `vanuza_cursos` (usado pela API em produção).
   - `app-vanuza-dev` — `readWrite` só em `vanuza_cursos_dev`.
   - `copia-vanuza` — `read` só em `vanuza_cursos` (usado só para cópias de segurança, ver 10).
   - Nenhum utilizador com `atlasAdmin` é usado pela aplicação.

---

## 7. Integridade e concorrência

| Operação | Como é garantida |
|----------|------------------|
| **Confirmar pedido de curso** | Transação: (1) atualizar o pedido com filtro `{ _id, estado: "pendente" }` → `confirmado` (se não alterar nada, 409); (2) criar a inscrição ou reativar a existente (*upsert* por `{ alunoId, cursoId }`). |
| **Confirmar inscrição em workshop** | Transação: (1) pedido `pendente` → `confirmado` como acima; (2) `updateOne({ _id: workshopId, sessoes: { $elemMatch: { _id: sessaoId, vagasOcupadas: { $lt: vagas } } } }, { $inc: { "sessoes.$.vagasOcupadas": 1 } })`, com `vagas` lido na mesma transação; se não alterar nada → `409 SESSAO_ESGOTADA` e a transação é revertida. |
| **Anular inscrição confirmada / cancelar workshop** | Transação: pedido(s) → `cancelado` (`canceladoPor`) e `$inc: -1` em `vagasOcupadas` por cada pedido confirmado anulado (nunca abaixo de 0). |
| **Dois pedidos pendentes iguais** | Índice único parcial Q12 (curso). Para workshops, o serviço recusa um segundo pedido `pendente`/`confirmado` com o mesmo `alunoId`, `sessaoId` e nome do participante. |
| **Marcar aula concluída** | `$addToSet` em `progresso.aulasConcluidas` (idempotente) + recálculo da percentagem. |
| **Emitir certificado** | *Upsert* por `{ alunoId, cursoId }` com `$setOnInsert`; o índice único impede duplicados mesmo com pedidos simultâneos. |
| **Edição concorrente pela administração** | `optimisticConcurrency` (versão `__v`): a segunda gravação recebe 409 e a interface pede para recarregar. |
| **Referências e códigos únicos** | Índices únicos; em caso de colisão (erro 11000), o serviço gera outro código até 3 vezes. |
| **Referências entre coleções** | Não há chaves estrangeiras no MongoDB. O serviço verifica a existência do documento referenciado antes de criar (curso publicado, sessão existente). Como nada é apagado de forma física quando tem dependências (cursos arquivam-se, pedidos não se apagam), não há referências órfãs. |

As transações usam `readConcern: "snapshot"` e `writeConcern: { w: "majority" }` (predefinição do Mongoose com sessões) e são repetidas automaticamente em caso de `TransientTransactionError` (`session.withTransaction`).

---

## 8. Validação

Duas camadas, com as mesmas regras:
1. **Zod na API** (entrada): formatos, tamanhos, campos permitidos; rejeita o resto com 400. Definido no `API.md`.
2. **Mongoose** (gravação): tipos, obrigatoriedade, `enum`, `min`/`max`, `match`, validadores personalizados (faixa etária, `inicio < fim`, `vagas ≥ vagasOcupadas`, regras de publicação).

Regras que dependem de outros documentos (sessão com vaga, curso publicado, aluno sem acesso) ficam no **serviço**, dentro da transação quando necessário.

---

## 9. Dados sensíveis e privacidade

Enquadramento: **Lei n.º 22/11 de Protecção de Dados Pessoais** (Angola). **[DECISÃO B4]** Confirmar com um jurista se é preciso notificar a APD (Agência de Protecção de Dados) antes do lançamento.

### 9.1 Classificação
| Dado | Onde | Classificação | Proteção |
|------|------|---------------|----------|
| Palavra-passe | `utilizadores.hashPalavraPasse` | Secreto | bcrypt; `select: false`; nunca registado. |
| Token de recuperação | `tokensRecuperacao.hashToken` | Secreto | Só SHA-256; TTL de 1 hora. |
| Nome, e-mail, telefone | `utilizadores` | Pessoal | Só para a própria pessoa e a administração; e-mail mascarado nos registos. |
| Nome e idade de participantes (podem ser **menores**) | `pedidos.participante` | Pessoal sensível | Só idade (nunca data de nascimento); visível só ao responsável e à administração; apagado após o prazo (9.2). |
| Notas internas | `pedidos.notaInterna` | Interno | Só administração. |
| Histórico de pagamentos | `pedidos` | Financeiro | Nunca apagado; sem dados bancários (a plataforma não os recolhe). |
| IDs de vídeos pagos | `cursos...aulas.idVideo` | Comercial | Só para inscritos. |
| Nome no certificado | `certificados.nomeAluno` | Pessoal, público por código | Código não sequencial e não adivinhável. |

Não se recolhem: morada, NIF, data de nascimento, dados bancários, documentos de identificação.

### 9.2 Prazos de conservação **[DECISÃO B5]**
| Dado | Prazo proposto |
|------|----------------|
| Conta ativa | Enquanto a pessoa quiser. |
| Dados dos participantes de workshops (`participante.nome`, `participante.idade`) | Apagados 12 meses depois da data do workshop (tarefa manual mensal no MVP, script `npm run limpar-participantes`). |
| Pedidos pendentes nunca pagos | Passam a `cancelado` (`canceladoPor: sistema`) 30 dias depois de criados (mesmo script). |
| Tokens de recuperação | 1 hora (TTL). |
| Registos (logs) no Render | Conforme a retenção do plano gratuito do Render (curta). |

### 9.3 Eliminação de conta (a pedido)
Executada pela administração (script `npm run eliminar-conta -- <email>`), numa transação:
- `utilizadores`: `nome` → "Conta eliminada", `email` → `eliminado-<_id>@invalido.local`, `telefone` removido, `hashPalavraPasse` substituído por um valor inutilizável, `ativo: false`, `versaoToken` incrementado, `anonimizadoEm` preenchido.
- `pedidos`: `participante` removido; o resto mantém-se (histórico financeiro, sem dados pessoais diretos).
- `certificados`: `revogado: true`, `motivoRevogacao: "Conta eliminada"`, `nomeAluno` → "—".
- `inscricoes`: `ativa: false`.
- `tokensRecuperacao`: apagados.

---

## 10. Cópias de segurança e recuperação

O M0 **não** tem cópias automáticas nem recuperação para um ponto no tempo.

| Item | Proposta **[DECISÃO B6]** |
|------|---------------------------|
| Frequência | Semanal (domingo) e antes de cada migração. |
| Como | `mongodump --uri=<URI do utilizador copia-vanuza> --db=vanuza_cursos --archive=<data>.gz --gzip` num computador da equipa. |
| Onde | Fora do GitHub (o repositório será público): disco do computador + uma cópia numa pasta privada de armazenamento na nuvem (ex.: Google Drive pessoal), com o ficheiro cifrado (ex.: arquivo 7-Zip com palavra-passe forte). |
| Retenção | 8 cópias semanais + 1 por mês durante 12 meses. |
| Teste de reposição | Mensal: `mongorestore` para uma base local ou `vanuza_cursos_dev` e verificação de contagens (utilizadores, pedidos, inscrições). |
| Recuperação | `mongorestore --drop` para `vanuza_cursos` só com aprovação explícita; perda máxima aceite: 7 dias de dados (RPO). Os pedidos perdidos podem ser reconstruídos pelas conversas de WhatsApp. |
| Objetivo de reposição (RTO) | Até 4 horas. |

Os comandos exatos e o lembrete ficam no guia de operação (etapa 19).

---

## 11. Migrações e dados iniciais

### 11.1 Migrações
- O MongoDB não exige migrações de esquema, mas os **índices** e as **mudanças de forma dos dados** são versionados.
- Pasta `backend/migracoes/`, ficheiros `NNN-descricao.js`, cada um com uma função `aplicar(bd)` **idempotente**.
- `npm run migrar`: aplica por ordem as que não estão em `migracoes`, regista cada uma. No Render corre **no fim de cada build** (`render.yaml`; o plano gratuito não tem *shell*): se falhar, o deploy pára e a versão anterior continua no ar. Também pode correr localmente. Antes de uma migração que altere dados, fazer cópia de segurança.
- Em produção, `autoIndex: false` no Mongoose (os índices são criados pela migração, não no arranque). Em desenvolvimento e testes, `autoIndex: true`.
- Migrações:
  - `001-configuracoes-iniciais` (F2): cria o documento `configuracoes/geral` com valores por omissão (`$setOnInsert`), sem número de WhatsApp (a administradora preenche).
  - Os índices da secção 5 entram **com cada módulo**, numa migração própria (`NNN-indices-<modulo>`, ex.: `002-indices-utilizadores` em F4), criados com `createIndexes` (nunca `syncIndexes`, que apaga índices não declarados). Assim, uma migração já registada nunca fica a faltar índices de módulos que ainda não existiam.
- Uma migração que altere dados em massa tem de ser testada contra uma cópia de produção restaurada em `vanuza_cursos_dev`.

### 11.2 Dados iniciais
| Script | Ambiente | O que faz |
|--------|----------|-----------|
| `npm run criar-admin` | Desenvolvimento (e produção, a partir de um computador com acesso ao Atlas) | Cria a administradora com nome, e-mail e palavra-passe pedidos no terminal (ou de variáveis só desse comando). Recusa se o e-mail já existir. |
| `npm run preparar-producao` | Produção, no fim de cada build do Render | Sem variáveis, não faz nada. Com `ADMIN_NOME`, `ADMIN_EMAIL`, `ADMIN_TELEFONE` e `ADMIN_PALAVRA_PASSE`, cria a administradora se o e-mail ainda não existir (nunca altera uma conta). Com `WHATSAPP_INICIAL`, grava o WhatsApp se as configurações ainda não tiverem nenhum. As `ADMIN_*` apagam-se no Render depois do primeiro deploy. |
| `npm run dados-exemplo` | **Só desenvolvimento** (recusa com `NODE_ENV=production` ou URI de produção) | Cria 1 admin e 3 alunos de teste, 3 cursos (1 com aula gratuita), 1 workshop com sessões "Crianças" e "Adultos" como no cartaz, pedidos em vários estados, 1 inscrição a 100 % com certificado. Vídeos de exemplo usam IDs públicos do YouTube. Apaga e recria só a base `vanuza_cursos_dev`. |

Os testes automáticos criam os seus próprios dados em memória e não usam estes scripts.

---

## 12. Limites do plano gratuito (M0)

| Limite | Impacto | Medida |
|--------|---------|--------|
| 512 MB de armazenamento | Muito acima do previsto (< 50 MB) | Nada de ficheiros na BD (RNF-11). Alerta se passar de 300 MB. |
| 500 ligações | Uma instância com `maxPoolSize: 10` | Suficiente. |
| Sem cópias automáticas | Risco de perda | Secção 10. |
| Operações por segundo limitadas | Tráfego baixo | Projeções e `lean()` nas listagens. |
| Pausa após 60 dias sem atividade | A API usa a BD sempre que há visitas; o monitor (A8) chama `/api/saude`, que faz um *ping* à BD | Mantém o cluster ativo. |

---

## 13. Decisões (aprovadas)

| ID | Decisão | Proposta |
|----|---------|----------|
| **B1** | Apagar cursos e aulas com alunos | Não permitido: cursos arquivam-se; aulas com progresso só se editam. |
| **B2** | Formato da referência do pedido | `CUR-7K3M9P` / `WSH-4QX2HT` (aleatória, 6 caracteres) em vez de sequencial (`CUR-2026-000123`): não revela o volume de vendas e não precisa de contador. |
| **B3** | Pesquisa de alunos | Pesquisa simples sem índice de texto até 10 000 alunos. |
| **B4** | Lei de protecção de dados | Confirmar com um jurista as obrigações junto da APD antes do lançamento. |
| **B5** | Prazos de conservação | Participantes de workshops apagados 12 meses após o evento; pedidos pendentes cancelados após 30 dias. |
| **B6** | Cópias de segurança | ✅ Semanais e manuais, cifradas, fora do GitHub; teste de reposição mensal. Responsável: o dono do projeto (conta GitHub `Tonyhih`). |
