/**
 * Funções puras das páginas de partilha (ARCHITECTURE 4.3; T12.1), usadas por
 * gerar-paginas-partilha.js e testadas em testes/partilha.test.js.
 * Só dados públicos: o catálogo vem de GET /api/publico/catalogo.
 */

export const NOME_SITE = 'Vanuza Cursos';
export const DESCRICAO_SITE =
  'Cursos online e workshops presenciais de etiqueta, protocolo e imagem. Assista quando quiser e combine o pagamento no WhatsApp.';
/** Imagem por omissão (public/partilha.png, 1200 × 630). */
export const IMAGEM_PADRAO = 'partilha.png';

/** Os slugs viram pastas: só se aceita o formato da API (DATABASE.md). */
const FORMATO_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slugValido = (slug) =>
  typeof slug === 'string' && slug.length <= 120 && FORMATO_SLUG.test(slug);

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapa texto para HTML e XML (conteúdo e atributos). */
export const escapar = (texto) => String(texto ?? '').replace(/[&<>"']/g, (c) => ENTIDADES[c]);

/** Texto numa só linha e com um máximo de caracteres (cortado numa palavra, com "…"). */
export function resumir(texto, maximo = 200) {
  const limpo = String(texto ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  if (limpo.length <= maximo) return limpo;
  const corte = limpo.slice(0, maximo - 1);
  const espaco = corte.lastIndexOf(' ');
  return `${(espaco > maximo / 2 ? corte.slice(0, espaco) : corte).replace(/[\s,.;:–—-]+$/, '')}…`;
}

/** Endereço do site sempre com "/" no fim. */
export const normalizarUrlSite = (url) => `${String(url).replace(/\/+$/, '')}/`;

/** Só se aceitam imagens https (o mesmo que a CSP permite). */
const urlHttps = (url) => (typeof url === 'string' && /^https:\/\/\S+$/.test(url) ? url : null);

const miniaturaYoutube = (id) =>
  /^[\w-]{11}$/.test(id ?? '') ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;

const formatoData = new Intl.DateTimeFormat('pt-PT', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Africa/Luanda',
});

/**
 * As páginas a gerar, com os metadados de cada uma.
 * @param {{ cursos?: object[], workshops?: object[] }} catalogo
 * @param {string} urlSite endereço público, com "/" no fim
 * @returns {{ caminho: string, titulo: string, descricao: string, imagem: string, url: string, tipo: string }[]}
 *   `caminho` relativo à pasta da build ("" é a landing)
 */
export function paginasDoCatalogo(catalogo, urlSite) {
  const imagemPadrao = `${urlSite}${IMAGEM_PADRAO}`;
  const pagina = (caminho, dados) => ({
    caminho,
    url: `${urlSite}${caminho}`,
    imagem: imagemPadrao,
    tipo: 'website',
    ...dados,
  });

  const paginas = [
    pagina('', { titulo: NOME_SITE, descricao: DESCRICAO_SITE }),
    pagina('cursos/', {
      titulo: `Cursos | ${NOME_SITE}`,
      descricao: 'Cursos online de etiqueta, protocolo e imagem, ao seu ritmo.',
    }),
    pagina('workshops/', {
      titulo: `Workshops | ${NOME_SITE}`,
      descricao: 'Workshops presenciais de etiqueta, com datas, locais e vagas.',
    }),
  ];

  for (const curso of catalogo?.cursos ?? []) {
    if (!slugValido(curso?.slug) || !curso.titulo) continue;
    paginas.push(
      pagina(`cursos/${curso.slug}/`, {
        titulo: `${curso.titulo} | ${NOME_SITE}`,
        descricao: resumir(curso.resumo || DESCRICAO_SITE),
        imagem:
          urlHttps(curso.imagemCapaUrl) ??
          miniaturaYoutube(curso.idVideoApresentacao) ??
          imagemPadrao,
        tipo: 'article',
      }),
    );
  }

  for (const workshop of catalogo?.workshops ?? []) {
    if (!slugValido(workshop?.slug) || !workshop.titulo) continue;
    const data = Date.parse(workshop.data);
    const local = [workshop.local?.nome, workshop.local?.cidade].filter(Boolean).join(', ');
    const quando = [Number.isNaN(data) ? '' : formatoData.format(data), local]
      .filter(Boolean)
      .join(' · ');
    paginas.push(
      pagina(`workshops/${workshop.slug}/`, {
        titulo: `${workshop.titulo} | ${NOME_SITE}`,
        descricao: resumir([quando, workshop.resumo].filter(Boolean).join('. ')),
        imagem: urlHttps(workshop.imagemUrl) ?? imagemPadrao,
        tipo: 'article',
      }),
    );
  }
  return paginas;
}

/** Etiquetas que a geração substitui (as do index.html e as de uma geração anterior). */
const ETIQUETAS_SUBSTITUIDAS = [
  /[ \t]*<title>[\s\S]*?<\/title>[ \t]*\n?/gi,
  /[ \t]*<meta\s[^>]*name="description"[^>]*>[ \t]*\n?/gi,
  /[ \t]*<meta\s[^>]*property="og:[^"]*"[^>]*>[ \t]*\n?/gi,
  /[ \t]*<meta\s[^>]*name="twitter:[^"]*"[^>]*>[ \t]*\n?/gi,
  /[ \t]*<link\s[^>]*rel="canonical"[^>]*>[ \t]*\n?/gi,
];

/**
 * Copia do index.html da build com o título, a descrição e as etiquetas Open Graph/Twitter
 * da página. Todo o texto vem escapado.
 * @param {string} html index.html da build
 * @param {{ titulo: string, descricao: string, imagem: string, url: string, tipo: string }} meta
 */
export function aplicarMetadados(html, meta) {
  let resultado = html;
  for (const padrao of ETIQUETAS_SUBSTITUIDAS) resultado = resultado.replace(padrao, '');
  const t = escapar(meta.titulo);
  const d = escapar(meta.descricao);
  const i = escapar(meta.imagem);
  const u = escapar(meta.url);
  const bloco = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    `<link rel="canonical" href="${u}" />`,
    `<meta property="og:type" content="${escapar(meta.tipo)}" />`,
    `<meta property="og:site_name" content="${escapar(NOME_SITE)}" />`,
    `<meta property="og:locale" content="pt_PT" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
    `<meta property="og:image" content="${i}" />`,
    `<meta property="og:url" content="${u}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${t}" />`,
    `<meta name="twitter:description" content="${d}" />`,
    `<meta name="twitter:image" content="${i}" />`,
  ]
    .map((linha) => `    ${linha}\n`)
    .join('');
  if (!/<\/head>/i.test(resultado)) throw new Error('O index.html não tem </head>.');
  return resultado.replace(/[ \t]*<\/head>/i, `${bloco}  </head>`);
}

/** sitemap.xml com os endereços das páginas públicas indexáveis. */
export function gerarSitemap(urls) {
  const entradas = urls.map((url) => `  <url><loc>${escapar(url)}</loc></url>\n`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entradas}</urlset>\n`;
}

/** robots.txt: tudo indexável exceto as áreas privadas, e o endereço do sitemap. */
export function gerarRobots(urlSite) {
  const base = new URL(urlSite).pathname;
  return [
    'User-agent: *',
    ...['admin', 'conta', 'aprender/', 'checkout/'].map((area) => `Disallow: ${base}${area}`),
    '',
    `Sitemap: ${urlSite}sitemap.xml`,
    '',
  ].join('\n');
}

/** O catálogo tem a forma esperada? */
export const catalogoValido = (dados) =>
  Boolean(dados) && Array.isArray(dados.cursos) && Array.isArray(dados.workshops);

const pausa = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

/**
 * GET /api/publico/catalogo com novas tentativas enquanto a API acorda (até `prazoMs`).
 * @returns {Promise<object | null>} os dados, ou null se o prazo acabar
 */
export async function obterCatalogoApi(
  urlApi,
  {
    prazoMs = 180_000,
    intervaloMs = 10_000,
    tempoLimiteMs = 30_000,
    pedir = fetch,
    esperar = pausa,
    agora = Date.now,
    aviso = () => {},
  } = {},
) {
  const fim = agora() + prazoMs;
  const url = `${String(urlApi).replace(/\/+$/, '')}/api/publico/catalogo`;
  for (let tentativa = 1; ; tentativa += 1) {
    try {
      const resposta = await pedir(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(tempoLimiteMs),
      });
      if (resposta.ok) {
        const corpo = await resposta.json();
        if (catalogoValido(corpo?.dados)) return corpo.dados;
        aviso(`Tentativa ${tentativa}: resposta sem catálogo.`);
      } else {
        aviso(`Tentativa ${tentativa}: a API respondeu ${resposta.status}.`);
      }
    } catch (erro) {
      aviso(`Tentativa ${tentativa}: ${erro?.name ?? 'erro'} (${erro?.message ?? ''}).`);
    }
    if (agora() + intervaloMs >= fim) return null;
    await esperar(intervaloMs);
  }
}
