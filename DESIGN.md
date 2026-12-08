# DESIGN — Vanuza Cursos

> **Estado:** v0.2, aprovado (decisões DS1–DS6 aceites com as propostas da secção 14)
> **Fonte de verdade** para o visual e a experiência de utilização. Depende de `PRD.md` (v0.3).
> Qualquer ecrã novo usa as regras e os componentes deste documento. Se faltar uma regra, acrescenta-se aqui antes de se inventar um estilo pontual.
> **[DECISÃO]** marca o que precisa de aprovação (resumo na secção 13).

---

## 1. Direção visual

### 1.1 Referência
A direção vem do cartaz do workshop de etiqueta da marca. Os traços que passam para a plataforma:

| No cartaz | Na plataforma |
|-----------|---------------|
| Fundo creme com textura de papel muito suave | Fundo `creme-50` liso. A textura só aparece no hero da landing page, como imagem otimizada e muito discreta. |
| Dourado em gradiente (mel → bronze) | Dourado como cor da marca: botões principais, filetes, ícones, crachás. Gradiente só em superfícies grandes e decorativas (crachá de data, faixa do rodapé). |
| Títulos com serifa clássica em maiúsculas ("WORKSHOP", "ETIQUETA SOCIAL") | Serifa de alto contraste nos títulos, em maiúsculas espaçadas nos títulos de secção. |
| Texto corrido em sans-serif geométrica escura | Sans-serif geométrica no texto, botões e formulários. |
| Curva ampla que separa a fotografia do conteúdo | **Curva da marca**: separador curvo com filete dourado entre o hero e o conteúdo, e no topo do rodapé. É o elemento gráfico assinatura. |
| Filete vertical fino entre "Etiqueta Social" e "Etiqueta à Mesa" | Filete dourado de 1 px para separar colunas de conteúdo equivalente. |
| Crachás dourados "CRIANÇAS" / "ADULTOS" com ícone | Crachá de público nas sessões de workshop. |
| Crachá quadrado com "28 NOVEM 2026" e pastilha bordô no ano | Crachá de data dos workshops. |
| Ícones de traço em círculo dourado (relógio, moeda, localização) | Ícones de traço dourados para horário, preço, local, duração. |
| Fotografia quente, luz de velas, cristal, pessoa real e confiante | Fotografia real, quente e com pouca profundidade de campo. Nada de ilustrações genéricas. |

### 1.2 Personalidade
**Elegante, acolhedora, confiante e clara.** A marca ensina boas maneiras: a interface também tem de ser "bem-educada": calma, organizada, sem gritar, sem surpresas.

### 1.3 Princípios de design
1. **Clareza antes de ornamento.** O dourado e a serifa dão o tom, mas cada ecrã tem uma só ação principal evidente.
2. **Pensado para o telemóvel.** Cada ecrã é desenhado primeiro a 360 px e para o polegar; o desktop é uma expansão.
3. **Luxo contido.** No máximo um elemento decorativo por secção (curva, filete ou textura). Nunca os três juntos.
4. **A espera também é desenhada.** Como a API pode demorar a acordar (PRD RNF-02), todos os carregamentos têm um estado bonito e uma mensagem honesta.
5. **Consistência acima da criatividade pontual.** Um botão principal é sempre igual; um preço é sempre escrito da mesma forma.
6. **Acessível por defeito.** O dourado claro nunca é usado em texto pequeno (ver 2.3).

### 1.4 O que evitar
- Aspeto de "SaaS genérico": gradientes roxos/azuis, *glassmorphism*, blobs coloridos, cartões com sombras pesadas, ilustrações 3D, emojis como ícones.
- Três colunas de "funcionalidades" com ícone num círculo colorido e texto vago.
- Excesso de dourado: o dourado é sublinhado, não pano de fundo. Em qualquer ecrã, o creme e a tinta ocupam a maior parte.
- Texto em maiúsculas em parágrafos ou em botões longos.
- Animações chamativas, carrosséis automáticos, *parallax*.
- Fotografias de banco de imagens óbvias (pessoas a apontar para portáteis, apertos de mão).

---

## 2. Cor

### 2.1 Paleta base

| Token | Hex | Uso |
|-------|-----|-----|
| `creme-50` | `#FBF8F2` | Fundo principal da aplicação. |
| `creme-100` | `#F4ECDF` | Fundo de secções alternadas, cabeçalhos de tabelas, áreas de destaque suave. |
| `creme-200` | `#E6D9C3` | Divisórias e contornos decorativos (não informativos). |
| `branco` | `#FFFFFF` | Superfície de cartões, campos de formulário, diálogos. |
| `ouro-300` | `#E2C27E` | Realces sobre fundos escuros, gradientes decorativos, barra de progresso (fundo). |
| `ouro-500` | `#B8892E` | Filetes, curva da marca, gradientes. **Só decorativo.** |
| `ouro-600` | `#9A6F1C` | Ícones informativos, texto dourado **grande** (≥ 24 px, ou ≥ 19 px em negrito). |
| `ouro-700` | `#7E5A12` | Botão principal, links, texto dourado de qualquer tamanho, anel de foco. |
| `ouro-900` | `#5A400C` | Estado "pressionado" do botão principal. |
| `tinta-900` | `#1F1A14` | Texto principal e títulos. |
| `tinta-700` | `#4A4237` | Texto secundário. |
| `tinta-500` | `#6E6457` | Texto terciário (datas, metadados, ajudas de campo). |
| `tinta-400` | `#8F8577` | Contorno de campos de formulário e controlos (contraste ≥ 3:1). |
| `cafe-900` | `#2A2118` | Fundo do rodapé e do leitor de vídeo. |
| `bordo-700` | `#7A1F2B` | Acento raro: pastilha do ano no crachá de data, etiqueta "Últimas vagas". Nunca para erros. |

### 2.2 Cores de estado

| Token | Hex | Fundo suave | Uso |
|-------|-----|-------------|-----|
| `sucesso` | `#2E6A3A` | `#E8F1E9` | Pedido confirmado, aula concluída, mensagens de sucesso. |
| `aviso` | `#8A5600` | `#FBF0DA` | Pedido pendente, sessão quase esgotada, avisos. |
| `erro` | `#A32A2A` | `#F8E6E4` | Erros de formulário, pedido rejeitado, falhas. |
| `info` | `tinta-700` | `creme-100` | Mensagens neutras. |
| `whatsapp` | `#17793F` | — | Só nos botões de WhatsApp (verde reconhecível, escurecido para ter contraste). |

### 2.3 Regras de contraste (medidas)

| Combinação | Rácio | Permitido para |
|------------|-------|----------------|
| `tinta-900` sobre `creme-50` | 16,3:1 | Todo o texto |
| `tinta-700` sobre `creme-50` | 9,3:1 | Todo o texto |
| `tinta-500` sobre `creme-50` / `creme-100` | 5,5:1 / 4,9:1 | Todo o texto |
| `ouro-700` sobre `creme-50` / `branco` | 5,9:1 / 6,3:1 | Todo o texto, links |
| `ouro-600` sobre `creme-50` | 4,3:1 | Só texto grande e ícones |
| `ouro-500` sobre `creme-50` | 3,0:1 | **Só decoração** (filetes, curvas). Nunca texto nem ícone com significado. |
| `branco` sobre `ouro-700` | 6,3:1 | Texto de botão principal |
| `tinta-900` sobre `ouro-500` / `ouro-300` | 5,5:1 / 10,1:1 | Texto dos crachás de data e de público |
| `ouro-300` sobre `cafe-900` | 9,2:1 | Texto e ícones dourados no rodapé |
| `branco` sobre `whatsapp` | 5,5:1 | Botão de WhatsApp |
| `tinta-400` sobre `creme-50` | 3,4:1 | Contornos de campos |

Regra geral: **a cor nunca é o único sinal**. Os estados têm sempre texto ou ícone além da cor.

---

## 3. Tipografia

### 3.1 Famílias
| Papel | Família | Pesos | Porquê |
|-------|---------|-------|--------|
| Títulos (display) | **Cormorant Garamond** | 600, 700 | Serifa clássica de alto contraste, próxima do cartaz; gratuita (Google Fonts). |
| Texto e interface | **Poppins** | 400, 500, 600, 700 | Sans geométrica do texto do cartaz; muito legível em ecrãs pequenos. |

- Só estas duas famílias e só estes pesos (6 ficheiros no total), com subconjunto latino (inclui á, ç, õ, º).
- As fontes são servidas pela própria aplicação (não por um CDN externo), com troca imediata para a fonte do sistema enquanto carregam.
- Fontes alternativas: Georgia para os títulos e a sans-serif do sistema para o texto.

**[DECISÃO DS1]** Se a marca já tiver fontes próprias (por exemplo, a do logótipo "VV"), substituem a Cormorant Garamond.

### 3.2 Escala

| Token | Família / peso | Telemóvel | Desktop (≥ 900 px) | Altura de linha | Uso |
|-------|----------------|-----------|--------------------|-----------------|-----|
| `display` | Cormorant 700, maiúsculas, espaçamento +2 % | 40 px | 64 px | 1,05 | Título do hero; título do workshop. Um por página, no máximo. |
| `h1` | Cormorant 700 | 32 px | 44 px | 1,1 | Título da página. |
| `h2` | Cormorant 700, maiúsculas, espaçamento +4 % | 24 px | 32 px | 1,15 | Títulos de secção ("ETIQUETA SOCIAL", "OS NOSSOS CURSOS"). |
| `h3` | Poppins 600 | 18 px | 20 px | 1,3 | Títulos de cartões e subtítulos. |
| `corpo-lg` | Poppins 400 | 17 px | 18 px | 1,6 | Introduções, descrição do curso. |
| `corpo` | Poppins 400 | 16 px | 16 px | 1,6 | Texto normal. **Mínimo para texto de leitura e campos.** |
| `pequeno` | Poppins 400 | 14 px | 14 px | 1,5 | Metadados, ajudas de campo. |
| `etiqueta` | Poppins 600, maiúsculas, espaçamento +6 % | 12 px | 13 px | 1,3 | Crachás, sobre-títulos. Máx. 3 palavras. |
| `preco` | Poppins 700 | 24 px | 28 px | 1,1 | Preços em destaque (como "20.000kz" no cartaz). |

### 3.3 Regras
- Cormorant só em títulos de 24 px ou mais. Abaixo disso, Poppins.
- Maiúsculas só em `display`, `h2` e `etiqueta`.
- Largura de leitura entre 45 e 75 caracteres (máx. 680 px para texto corrido).
- Preços: sempre `20.000 Kz` (ponto nos milhares, espaço, "Kz" com K maiúsculo). Nos crachás pode usar-se `preco` com "Kz" em `corpo` 600.
- Datas: `28 nov. 2026` em textos curtos, `28/11/2026` em tabelas, "sábado, 28 de novembro de 2026" no detalhe do workshop.
- Horas: `9h00–12h00`.
- Alinhamento à esquerda. Centrado só no hero, em estados vazios e em blocos curtos de até 3 linhas.

---

## 4. Espaçamento, grelha e forma

### 4.1 Espaçamento (base 4 px)
| Token | Valor | Uso típico |
|-------|-------|-----------|
| `esp-1` | 4 px | Entre ícone e texto pequeno |
| `esp-2` | 8 px | Entre elementos relacionados |
| `esp-3` | 12 px | Dentro de crachás e campos |
| `esp-4` | 16 px | Margem lateral no telemóvel; padding de cartões no telemóvel |
| `esp-6` | 24 px | Padding de cartões no desktop; entre campos de formulário |
| `esp-8` | 32 px | Entre blocos de uma secção |
| `esp-12` | 48 px | Entre secções no telemóvel |
| `esp-16` | 64 px | Entre secções no tablet |
| `esp-24` | 96 px | Entre secções no desktop |

Não se usam valores fora desta escala.

### 4.2 Grelha e pontos de quebra
| Nome | Largura | Colunas | Margem lateral |
|------|---------|---------|----------------|
| `telemovel` | 360–599 px | 4 | 16 px |
| `tablet` | 600–899 px | 8 | 24 px |
| `desktop` | 900–1199 px | 12 | 32 px |
| `largo` | ≥ 1200 px | 12, contentor máx. 1200 px centrado | auto |

Intervalo entre colunas: 16 px (telemóvel), 24 px (restantes).

### 4.3 Forma e profundidade
| Token | Valor | Uso |
|-------|-------|-----|
| `raio-s` | 8 px | Campos, botões pequenos |
| `raio-m` | 14 px | Botões, crachás de público (como no cartaz) |
| `raio-l` | 20 px | Cartões, diálogos, crachá de data |
| `raio-pilula` | 999 px | Etiquetas de estado, pastilha do ano |
| `sombra-1` | sombra quente muito suave (castanho a 6 %, 1–2 px) | Cartões em repouso |
| `sombra-2` | sombra quente suave (castanho a 10 %, 8–16 px) | Cartões em *hover*, menus, diálogos |
| `filete` | 1 px `creme-200` | Divisórias neutras |
| `filete-ouro` | 1 px `ouro-500` | Divisória decorativa entre colunas equivalentes e sob títulos de secção (64 px de largura) |

### 4.4 Curva da marca
- Uma curva ampla e assimétrica (como a do cartaz), com um filete `ouro-500` de 2 px a acompanhar a borda.
- Usos permitidos: base do hero da landing page, topo do rodapé, cabeçalho do detalhe do workshop. **Em mais nenhum sítio.**
- No telemóvel a curva é mais baixa (altura máx. 32 px) para não roubar espaço.

---

## 5. Iconografia, imagem e marca

### 5.1 Ícones
- Um só conjunto de ícones de traço (linha de 1,5 px, cantos arredondados), por exemplo Lucide ou Phosphor *Light*. **[DECISÃO DS2]**
- Tamanhos: 16, 20, 24 px. Os ícones "de informação" do cartaz (relógio, moeda, local, calendário, duração) aparecem dentro de um círculo de 40 px com contorno `ouro-600`.
- Ícones de redes sociais: os logótipos oficiais (Facebook, Instagram, TikTok, YouTube, WhatsApp) em monocromático `tinta-900` ou `ouro-300` no rodapé. A cor original só no botão de WhatsApp.
- Ícones sozinhos (sem texto) têm sempre nome acessível.

### 5.2 Fotografia
- Luz quente, fundos desfocados, objetos de etiqueta (cristal, talheres, guardanapos, velas), pessoas reais e confiantes.
- Proporções fixas: 16:9 (capas de curso e vídeos), 4:5 (retrato da formadora), 3:2 (workshops).
- Formato WebP com versões de 480, 960 e 1440 px; carregamento diferido fora do primeiro ecrã.
- Capa de curso sem imagem: fundo `creme-100` com o título em Cormorant e um filete dourado (nunca uma imagem quebrada).
- Recortes de pessoa (como no cartaz) só no hero, sobre fundo creme.

### 5.3 Logótipo
- **[DECISÃO DS3]** O cartaz usa um monograma "VV" com a assinatura "VANUZA VIKOLA". Para "Vanuza Cursos" é preciso o logótipo final (SVG). Até lá usa-se um logótipo de texto: "VANUZA" em Cormorant 700 maiúsculas + "CURSOS" em Poppins 500 espaçado, em `tinta-900`.
- Ícone da aplicação (PWA): monograma dourado sobre `creme-50`, com área de segurança para ícones "maskable".

---

## 6. Componentes reutilizáveis

Cada componente tem estados: repouso, *hover* (só em dispositivos com rato), foco, pressionado, desativado e, quando aplicável, a carregar e erro.

### 6.1 Botões
| Variante | Aparência | Uso |
|----------|-----------|-----|
| **Principal** | Fundo `ouro-700` (gradiente subtil de `ouro-600` para `ouro-700` permitido), texto `branco` Poppins 600, `raio-m`, altura 48 px | Uma por ecrã: "Inscrever-me", "Continuar curso", "Guardar". |
| **Secundário** | Contorno 1,5 px `ouro-700`, texto `ouro-700`, fundo transparente | Ações alternativas: "Ver programa", "Cancelar pedido". |
| **Terciário** | Só texto `ouro-700` sublinhado no *hover* | Ações menores, links em linha. |
| **WhatsApp** | Fundo `whatsapp`, ícone e texto `branco` | Só "Combinar pagamento no WhatsApp" e o botão flutuante. |
| **Perigo** | Contorno `erro`, texto `erro`; preenchido `erro` só dentro do diálogo de confirmação | Rejeitar pedido, revogar certificado, cancelar workshop. |

Regras:
- Texto em frase normal (não em maiúsculas), verbo no início: "Ver cursos", não "Cursos".
- Altura mínima 48 px no telemóvel, 44 px no desktop. No telemóvel, as ações principais ocupam a largura toda.
- A carregar: indicador circular + texto ("A enviar…"), botão desativado, largura mantida.
- Pressionado: `ouro-900`. *Hover*: escurece ligeiramente e eleva 1 px.

### 6.2 Campos de formulário
- Etiqueta sempre visível por cima do campo (nunca só *placeholder*), Poppins 500 14 px `tinta-900`.
- Campo: fundo `branco`, contorno 1 px `tinta-400`, `raio-s`, altura 48 px, texto 16 px (evita o zoom automático no iOS).
- Foco: contorno 2 px `ouro-700` + anel exterior (ver 10).
- Erro: contorno `erro`, ícone e mensagem por baixo em `erro` 14 px, a dizer como corrigir ("O e-mail tem de ter @").
- Ajuda: texto `tinta-500` 14 px por baixo da etiqueta.
- Obrigatório: por defeito todos os campos são obrigatórios; os opcionais levam "(opcional)" na etiqueta.
- Palavra-passe: botão "Mostrar" dentro do campo.
- Telefone: prefixo fixo "+244" à esquerda; aceita espaços.
- Tipos de teclado certos no telemóvel (e-mail, telefone, número).
- Seletores (sessão de workshop, forma de pagamento): grupos de cartões selecionáveis (opção rádio grande) quando há até 4 opções; lista pendente acima disso.

### 6.3 Cartões
| Cartão | Conteúdo | Regras |
|--------|----------|--------|
| **Curso** | Capa 16:9, etiqueta de público, título `h3`, 2 linhas de descrição, duração e nº de aulas (ícones), preço `preco` | Todo o cartão é clicável. No máx. 3 por linha no desktop, 1 no telemóvel. |
| **Curso do aluno** | Capa, título, barra de progresso, "x de y aulas", botão "Continuar" | Concluído: etiqueta `sucesso` "Concluído" e botão "Descarregar certificado". |
| **Workshop** | Crachá de data à esquerda (ou sobre a imagem), título, local, nº de sessões, "desde 20.000 Kz" | Esgotado: etiqueta "Esgotado" e imagem dessaturada. |
| **Sessão de workshop** | Crachá de público (ícone + "CRIANÇAS"), faixa etária, linha de horário (ícone relógio), linha de preço (ícone moeda), vagas restantes | Inspirado nos blocos "CRIANÇAS" / "ADULTOS" do cartaz. Selecionável na inscrição. |
| **Pedido** | Referência, tipo, título, valor, data, etiqueta de estado, ação contextual | Pendente: botão "Combinar pagamento no WhatsApp". |
| **Indicador (admin)** | Número grande (`preco`), legenda `pequeno`, ligação para a lista | Máx. 4 por linha. |

Cartões: fundo `branco`, `raio-l`, `sombra-1`, contorno 1 px `creme-200`. Nunca cartões dentro de cartões.

### 6.4 Crachás e etiquetas
| Elemento | Aparência |
|----------|-----------|
| **Crachá de data** | Quadrado `raio-l`, gradiente `ouro-300` → `ouro-500`, dia em Poppins 800/700 grande, mês abreviado em maiúsculas `tinta-900`, pastilha `bordo-700` com o ano em `branco`. Tamanhos: 64 px (cartões) e 112 px (detalhe). |
| **Crachá de público** | Fundo `ouro-700`, texto `branco` `etiqueta`, ícone à esquerda, `raio-m`. |
| **Etiqueta de estado** | `raio-pilula`, fundo suave da cor de estado, texto na cor de estado, com ícone: Pendente (aviso, relógio), Confirmado (sucesso, visto), Rejeitado (erro, x), Cancelado (`tinta-500`, traço), Esgotado (`tinta-700`), Últimas vagas (`bordo-700`, só quando restam ≤ 3), Rascunho / Publicado / Arquivado / Encerrado (admin). |

### 6.5 Progresso
- Barra de 8 px, fundo `creme-200`, preenchimento `ouro-700`, `raio-pilula`, com percentagem em texto ao lado ("40 %").
- Lista de aulas: visto `sucesso` para concluídas, círculo vazio para por ver, ponto `ouro-700` para a aula atual.

### 6.6 Leitor de aula
- Vídeo em 16:9 sobre fundo `cafe-900`, largura total no telemóvel.
- Por baixo: título `h1` (tamanho `h3` no telemóvel), botões "Aula anterior" / "Marcar como concluída" / "Aula seguinte", descrição.
- Programa do curso: acordeão por módulo; no desktop fica numa coluna lateral fixa à direita (360 px); no telemóvel abre como painel inferior ("Programa", com contagem).

### 6.7 Feedback
| Componente | Regras |
|------------|--------|
| **Aviso em linha** (*alert*) | Faixa com ícone, título opcional e texto, fundo suave da cor de estado, `raio-m`. Para mensagens que ficam no ecrã (ex.: "Pagamento em confirmação"). |
| **Toast** | Para confirmações rápidas ("Aula marcada como concluída"). Fundo `tinta-900`, texto `creme-50`, aparece em baixo no telemóvel e em cima à direita no desktop, desaparece em 4 s (pausa com foco/*hover*), nunca para erros que exijam ação. |
| **Diálogo de confirmação** | Para ações destrutivas ou com efeito no aluno: título que diz a ação ("Rejeitar o pedido CUR-2026-000123?"), consequência, botão de confirmar à direita com o verbo, "Cancelar" à esquerda. Fecha com Esc e devolve o foco. |
| **Esqueleto** | Blocos `creme-100` com o formato do conteúdo final e brilho lento (desliga com movimento reduzido). |
| **Indicador de arranque a frio** | Ver 8.2. |
| **Faixa offline** | Faixa `tinta-900` no topo: "Está sem ligação à internet." |

### 6.8 Outros
- **Acordeão** (programa, perguntas frequentes): cabeçalho com toda a largura clicável, ícone de seta que roda.
- **Separadores** (*tabs*) para alternar listas na área do aluno e admin: sublinhado `ouro-700` de 2 px no ativo.
- **Tabela (admin)**: cabeçalho `creme-100`, linhas de 56 px, zebra não, filete `creme-200`. No telemóvel cada linha vira cartão.
- **Paginação**: "Anterior" / "Seguinte" + "Página 2 de 8". Sem números infinitos.
- **Partilha**: botões de ícone (WhatsApp, Facebook, copiar link) com nome acessível; "Link copiado" em toast.
- **Botão flutuante de WhatsApp**: círculo de 56 px, canto inferior direito, 16 px de margem; escondido no leitor de aula e nos formulários (para não tapar botões); fica acima da barra de navegação inferior.

---

## 7. Navegação e formulários

### 7.1 Navegação pública
- **Cabeçalho** (altura 64 px, fundo `creme-50`, fica fixo e ganha `sombra-1` ao fazer scroll): logótipo à esquerda; no desktop, links "Cursos", "Workshops", "Sobre", "Contactos" e botão secundário "Entrar" (ou "A minha área" com sessão).
- **Telemóvel**: logótipo + botão de menu (ícone com o texto "Menu"). O menu abre em ecrã inteiro `creme-50`, links em Cormorant 28 px, botão "Entrar" e ícones das redes sociais no fundo.
- Link ativo: sublinhado `ouro-700` 2 px.

### 7.2 Navegação do aluno
- **Telemóvel**: barra inferior fixa (64 px + área segura) com 4 destinos: "Os meus cursos", "Workshops", "Pedidos", "Perfil". Ícone + texto sempre visível. Ativo em `ouro-700`.
- **Desktop**: os mesmos destinos no cabeçalho, à direita, com menu da conta (nome, "Perfil", "Sair").
- A barra inferior esconde-se no leitor de aula (para dar espaço ao vídeo) e dentro de formulários.

### 7.3 Navegação da administração
- **Desktop**: barra lateral `creme-100` de 240 px: Painel, Pedidos (com contador de pendentes), Cursos, Workshops, Alunos, Configurações; "Ver site" e "Sair" no fundo.
- **Telemóvel**: cabeçalho com título da página + menu que abre a barra lateral como gaveta.
- Migalhas de pão em ecrãs de edição ("Cursos / Etiqueta à mesa / Aulas").

### 7.4 Regras de formulários
- Uma coluna sempre (no desktop, no máx. 560 px de largura), exceto pares curtos e relacionados (ex.: hora de início e fim).
- Validação ao sair do campo e ao submeter; nunca enquanto a pessoa ainda escreve.
- Ao submeter com erros: resumo no topo com links para cada campo e foco no resumo.
- Nunca se apagam os dados escritos depois de um erro.
- Botão de submeter no fim, com verbo específico ("Criar conta", "Guardar curso"). No telemóvel, em formulários longos da administração, o botão "Guardar" fica fixo no fundo.
- Sair com alterações por guardar (admin): diálogo "Tem alterações por guardar".
- Mensagens de erro do servidor traduzidas para linguagem simples; nunca mostrar códigos técnicos.

---

## 8. Estados de carregamento, vazio e erro

### 8.1 Padrão geral
| Situação | Padrão |
|----------|--------|
| Carregamento de listas e páginas | Esqueleto com o formato final. Nunca um ecrã branco nem um indicador sozinho a meio da página. |
| Carregamento curto (< 300 ms) | Não mostrar nada (evita "piscar"). |
| Ações (guardar, enviar) | Indicador dentro do botão. |
| Vazio | Ícone de traço dourado (48 px), título curto em `h3`, uma frase de explicação, uma ação. Centrado. |
| Erro de carregamento | Ícone, "Não foi possível carregar …", frase com o que fazer, botão "Tentar de novo". |
| Erro de permissão (403) | "Não tem acesso a esta página." + link útil (ex.: para a página do curso). |
| Não encontrado (404) | Página própria com a curva da marca, "Esta página não existe." e links para Início e Cursos. |

### 8.2 Arranque a frio da API
- 0–3 s: esqueletos normais.
- Depois de 3 s: por cima dos esqueletos, um cartão discreto com o monograma a pulsar lentamente e "A preparar a plataforma… Isto pode demorar até um minuto na primeira visita."
- Depois de 90 s: "Não foi possível ligar ao servidor." + "Tentar de novo".
- A landing page mostra sempre o conteúdo estático (hero, sobre, como funciona, rodapé). Só as secções de cursos e workshops esperam pela API.

### 8.3 Textos dos estados vazios (base)
| Ecrã | Título | Ação |
|------|--------|------|
| Catálogo | "Novos cursos a caminho" | "Falar no WhatsApp" |
| Workshops | "Sem workshops agendados" — "Siga-nos nas redes sociais para saber das próximas datas." | Ícones das redes |
| Os meus cursos | "Ainda não tem cursos" | "Ver cursos" |
| Pedidos | "Ainda não fez pedidos" | "Ver cursos" |
| Inscrições | "Ainda não se inscreveu num workshop" | "Ver workshops" |
| Admin: pedidos pendentes | "Está tudo em dia" | — |
| Curso sem aulas | "As aulas estão a ser preparadas" | — |

---

## 9. Interações e animações

- Durações: 150 ms (cor, *hover*), 200 ms (abrir menus, acordeões), 300 ms (diálogos, painéis). Nada acima de 400 ms.
- Curva: saída suave (*ease-out*) a entrar, entrada suave (*ease-in*) a sair.
- Permitido: escurecer/elevar 1 px no *hover*, fade + deslocação de 8 px ao entrar um diálogo ou toast, rotação da seta do acordeão, preenchimento da barra de progresso, brilho do esqueleto.
- Proibido: *parallax*, carrosséis automáticos, animações em loop (exceto indicadores de carregamento), elementos a "saltar" ao fazer scroll, confetes.
- Momento especial (único): ao concluir o curso, o cartão do certificado aparece com um brilho dourado curto (≤ 600 ms).
- **Movimento reduzido**: com a preferência do sistema ativa, as transições passam a fade simples ou instantâneas e o brilho dos esqueletos para.
- Feedback imediato: qualquer toque dá resposta visual em menos de 100 ms (estado pressionado).
- Confirmações: ações reversíveis (marcar aula como concluída) não pedem confirmação; ações com efeito para terceiros ou irreversíveis (confirmar/rejeitar pedido, cancelar workshop) pedem.

---

## 10. Acessibilidade (WCAG 2.1 AA)

- **Contraste**: seguir a tabela 2.3. Texto normal ≥ 4,5:1; texto grande e componentes de interface ≥ 3:1.
- **Foco visível**: anel de 2 px `ouro-700` com 2 px de afastamento sobre fundos claros; anel `ouro-300` sobre `cafe-900`. Nunca remover o foco.
- **Alvos de toque**: mínimo 44 × 44 px, com 8 px entre alvos.
- **Teclado**: tudo acessível por Tab na ordem visual; "Saltar para o conteúdo" como primeiro elemento; Esc fecha menus e diálogos; o foco fica preso dentro de diálogos e volta ao elemento de origem.
- **Semântica**: um `h1` por página; hierarquia de títulos sem saltos; regiões (cabeçalho, navegação, principal, rodapé); listas como listas; tabelas com cabeçalhos.
- **Formulários**: etiquetas associadas, erros ligados aos campos e anunciados; não depender só da cor.
- **Imagens**: texto alternativo descritivo nas fotos com conteúdo; vazio nas decorativas (curvas, texturas).
- **Vídeo**: o iframe do YouTube tem título ("Vídeo da aula: …"). Recomenda-se ativar legendas no YouTube. **[DECISÃO DS4]**
- **Mensagens dinâmicas**: toasts, erros de submissão e o aviso de arranque a frio são anunciados a leitores de ecrã.
- **Zoom**: tudo funciona com o texto a 200 % e a 320 px de largura sem scroll horizontal.
- **Língua**: páginas marcadas como português (Angola).
- **Certificado PDF**: texto real (não imagem), com título do documento.

---

## 11. Comportamento responsivo

| Elemento | Telemóvel (< 600) | Tablet (600–899) | Desktop (≥ 900) |
|----------|-------------------|------------------|-----------------|
| Hero | Foto em cima (4:5 recortada), texto por baixo, botão a toda a largura | Foto e texto lado a lado (50/50) | Texto à esquerda (5 colunas), foto recortada à direita (7 colunas), curva na base |
| Listas de cursos/workshops | 1 coluna | 2 colunas | 3 colunas |
| Temas do workshop (ex.: Etiqueta Social / à Mesa) | Empilhados, separados por filete horizontal | 2 colunas com filete vertical dourado | 2 colunas com filete vertical dourado |
| Sessões do workshop | Empilhadas | 2 colunas | 2 colunas, crachá de data entre elas (como no cartaz) |
| Detalhe do curso | Botão "Inscrever-me" fixo no fundo com o preço | Igual ao telemóvel | Cartão de compra fixo na coluna direita (preço, botão, partilha) |
| Leitor de aula | Vídeo a toda a largura; programa em painel inferior | Igual ao telemóvel | Vídeo + programa lateral de 360 px |
| Navegação do aluno | Barra inferior | Barra inferior | Cabeçalho |
| Admin | Gaveta + tabelas em cartões | Gaveta + tabelas | Barra lateral + tabelas |
| Diálogos | Painel inferior a toda a largura | Centrado, máx. 480 px | Centrado, máx. 480 px |

- Nada pode depender de *hover*.
- Áreas seguras do iPhone (entalhe e barra inferior) respeitadas, sobretudo na barra inferior e no botão de WhatsApp.
- Orientação horizontal no telemóvel: o vídeo pode ir para ecrã inteiro com o controlo do YouTube.
- Modo instalado (PWA): o cabeçalho ganha a cor `creme-50` na barra de estado; a cor do tema é `creme-50` e a de fundo do ecrã inicial também.

---

## 12. Orientações por página

Ordem das secções e ação principal de cada página.

### 12.1 Landing page (`/`)
1. **Hero** (fundo `creme-50`, curva da marca na base): sobre-título `etiqueta` "CURSOS ONLINE E WORKSHOPS", título `display` (ex.: "A ARTE DE SE APRESENTAR"), frase `corpo-lg`, botão principal "Ver cursos" + secundário "Próximo workshop"; retrato recortado da formadora.
2. **Próximo workshop** (só se existir): cartão largo inspirado no cartaz: crachá de data grande, título, temas em duas colunas com filete, sessões (crachás de público, horário, preço), local, botão "Inscrever-me".
3. **Cursos em destaque**: `h2` "OS NOSSOS CURSOS" com filete dourado, até 3 cartões, link "Ver todos os cursos".
4. **Como funciona**: 3 passos numerados em Cormorant ("1 Escolha", "2 Combine o pagamento no WhatsApp", "3 Assista quando quiser"), ligados por um filete dourado. Não usar ícones em círculos coloridos.
5. **Sobre a formadora**: fotografia 4:5 à esquerda, texto à direita, assinatura/monograma.
6. **Perguntas frequentes**: acordeão (pagamento, acesso, certificado, workshops com crianças).
7. **Chamada final**: faixa `creme-100` com frase curta e botão "Ver cursos" + WhatsApp.
8. **Rodapé** (`cafe-900`, curva dourada no topo): logótipo em `creme-50`, contactos (telefone, WhatsApp), ícones das 4 redes em `ouro-300`, links (Cursos, Workshops, Privacidade, Termos), "© 2026 Vanuza Cursos".

### 12.2 Catálogo (`/cursos`)
Título `h1`, frase curta, grelha de cartões de curso. Sem filtros no MVP (poucos cursos).

### 12.3 Detalhe do curso (`/cursos/:slug`)
Telemóvel: vídeo de apresentação (ou capa) → título e etiqueta de público → preço + botão (fixo no fundo) → "O que vai aprender" (lista com vistos dourados) → programa (acordeão; aulas gratuitas com etiqueta "Amostra grátis" e botão de ver) → para quem é → formadora (resumo) → perguntas frequentes → partilha.
Desktop: conteúdo em 8 colunas + cartão de compra fixo em 4 colunas.
O botão muda conforme o estado: "Inscrever-me" / "Pagamento em confirmação" (aviso, não clicável, com link para o WhatsApp) / "Continuar curso".

### 12.4 Pedido criado (`/checkout/:slug`)
Ecrã curto e tranquilizador: ícone de visto, `h1` "Pedido registado", cartão com curso, valor e referência (referência em fonte grande, com botão "Copiar"), explicação em 2 passos, botão **WhatsApp** a toda a largura, link "Ver os meus pedidos".

### 12.5 Workshops (`/workshops`, `/workshops/:slug`)
Lista: cartões de workshop por data.
Detalhe: cabeçalho com imagem e curva da marca, crachá de data grande, título `display`, local com ícone e link de mapa; temas em 2 colunas com filete vertical (como "Etiqueta Social" / "Etiqueta à Mesa"); cartões de sessão; botão "Inscrever-me".

### 12.6 Inscrição no workshop (`/workshops/:slug/inscrever`)
Passo único: escolher a sessão (cartões selecionáveis com vagas), nome do participante, idade (só em sessões com faixa etária, com a faixa indicada), resumo do valor, botão "Confirmar inscrição". Depois, ecrã igual a 12.4 com o botão de WhatsApp.

### 12.7 Entrar e criar conta
Página com o logótipo, cartão central (máx. 440 px) sobre `creme-50`, sem distrações; no desktop pode ter uma fotografia na metade esquerda. Links entre "Entrar" e "Criar conta". Depois de entrar, volta à página de onde a pessoa veio.

### 12.8 Área do aluno
- **Os meus cursos**: saudação curta ("Olá, Maria"), cartão "Continuar onde parou" em destaque (última aula), lista de cursos.
- **Pedidos** e **Inscrições**: separadores ou listas de cartões com estado.
- **Perfil**: dois blocos (dados pessoais; palavra-passe) com botões "Guardar" próprios.

### 12.9 Leitor de aula (`/aprender/:slug/:aulaId`)
Ver 6.6. Cabeçalho simplificado (seta "Voltar ao curso", título do curso, progresso). Sem botão de WhatsApp nem barra inferior.

### 12.10 Certificado
- **No ecrã**: cartão de conclusão com brilho dourado único, botão "Descarregar certificado (PDF)" e partilha do link de verificação.
- **PDF** (A4 horizontal): fundo creme, moldura com filete dourado duplo, logótipo, "CERTIFICADO DE CONCLUSÃO" em Cormorant maiúsculas, nome do aluno em Cormorant grande, texto "concluiu o curso … com a carga horária de … horas", data, assinatura/nome da formadora, código e endereço de verificação no rodapé.
- **Verificação** (`/certificados/:codigo`): página simples com estado ("Certificado válido" em `sucesso` / "Revogado" em `erro` / "Não encontrado"), nome, curso, data.

### 12.11 Administração
- **Painel**: 4 indicadores (pendentes, alunos, inscrições, receita do mês) + lista dos 5 pedidos pendentes mais antigos com ações rápidas.
- **Pedidos**: separadores por estado, pesquisa pela referência (campo em destaque, porque a referência vem do WhatsApp), ações "Confirmar" (diálogo com forma de pagamento e nota) e "Rejeitar".
- **Editor de curso**: separadores "Dados", "Aulas", "Pré-visualizar". Aulas em lista agrupada por módulo com botões subir/descer; ao colar o link do YouTube, a miniatura aparece logo, ou uma mensagem de erro clara.
- **Editor de workshop**: "Dados", "Sessões", "Inscritos". Inscritos em tabela imprimível (versão de impressão sem navegação, em preto e branco).
- **Configurações**: grupos (Contactos e WhatsApp, Redes sociais, Sobre, Certificados), cada um com "Guardar".

### 12.12 Offline e 404
- Offline: monograma, "Está sem ligação à internet", "Tentar de novo". Sem curva nem fotografia (tem de carregar da cache).
- 404: curva da marca, título, links.

---

## 13. Tom de voz e microtexto

- Frases curtas, verbos claros, sem jargão técnico.
- Educado e caloroso, nunca servil nem com exclamações a mais.
- **[DECISÃO DS5]** Tratamento por **"você"** (formal e caloroso, coerente com uma marca de etiqueta e com o uso em Angola). Os exemplos do PRD escritos com "tu" passam a "você" na implementação.
- Botões começam por verbo. Títulos de erro dizem o que aconteceu; o texto diz o que fazer.
- Números de telefone com espaços: `+244 974 085 000`.

---

## 14. Decisões (aprovadas)

| ID | Decisão | Proposta |
|----|---------|----------|
| **DS1** | Fontes | Cormorant Garamond (títulos) + Poppins (texto). Trocar se a marca tiver fontes próprias. |
| **DS2** | Conjunto de ícones | Um conjunto de traço gratuito (Lucide ou Phosphor *Light*). A escolha final fica para a arquitetura. |
| **DS3** | Logótipo | Pedir o logótipo "Vanuza Cursos" em SVG (e o monograma para o ícone da app). Até lá, logótipo de texto. |
| **DS4** | Legendas nos vídeos | Recomendado ativar legendas no YouTube (melhora a acessibilidade e a visualização sem som). |
| **DS5** | Tratamento | "Você". |
| **DS6** | Fotografias | A marca fornece: retrato da formadora (recortado e 4:5), 3–6 fotografias de ambiente de etiqueta, capas dos cursos e imagens dos workshops. Sem estas, usa-se o padrão de capa sem imagem (5.2). |
