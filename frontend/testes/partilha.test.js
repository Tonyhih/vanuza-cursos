// @vitest-environment node
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  aplicarMetadados,
  escapar,
  gerarRobots,
  gerarSitemap,
  obterCatalogoApi,
  paginasDoCatalogo,
  resumir,
  slugValido,
} from '../scripts/partilha.js';

const SITE = 'https://exemplo.github.io/vanuza-cursos/';
const MODELO = `<!doctype html>
<html lang="pt-AO">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="description"
      content="Descrição antiga"
    />
    <title>Vanuza Cursos</title>
    <script type="module" crossorigin src="/vanuza-cursos/assets/index-abc.js"></script>
  </head>
  <body><div id="app"></div></body>
</html>
`;

const CURSO = {
  slug: 'etiqueta-a-mesa',
  titulo: 'Etiqueta à Mesa <para "todos">',
  resumo: 'Talheres & copos: tudo o que precisa.',
  imagemCapaUrl: null,
  idVideoApresentacao: 'aqz-KE-bpKQ',
};
const WORKSHOP = {
  slug: 'workshop-etiqueta-social',
  titulo: 'Workshop Etiqueta Social',
  resumo: 'Uma manhã prática.',
  data: '2027-01-15T23:00:00.000Z',
  local: { nome: 'Hotel Exemplo', cidade: 'Luanda' },
  imagemUrl: 'https://imagens.exemplo.ao/workshop.jpg',
};
const CATALOGO = {
  cursos: [CURSO],
  workshops: [WORKSHOP],
  configuracoes: { whatsapp: null },
  geradoEm: '2026-12-08T10:00:00.000Z',
};

const meta = (html, atributo, nome) =>
  html.match(new RegExp(`<meta ${atributo}="${nome}" content="([^"]*)"`))?.[1];

describe('páginas de partilha: funções', () => {
  it('escapa o texto e valida os slugs', () => {
    expect(escapar(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;',
    );
    expect(slugValido('etiqueta-a-mesa')).toBe(true);
    for (const mau of ['../segredos', 'a/b', 'Maiusculas', '', null, 'fim-']) {
      expect(slugValido(mau)).toBe(false);
    }
  });

  it('resume textos longos numa palavra, numa só linha', () => {
    expect(resumir('  curto\n texto ')).toBe('curto texto');
    const longo = resumir('palavra '.repeat(60), 50);
    expect(longo.length).toBeLessThanOrEqual(50);
    expect(longo).toMatch(/palavra…$/);
  });

  it('uma página por curso e workshop, com imagem própria ou a de omissão', () => {
    const paginas = paginasDoCatalogo(
      { cursos: [CURSO, { ...CURSO, slug: '../fora' }], workshops: [WORKSHOP] },
      SITE,
    );
    expect(paginas.map((p) => p.caminho)).toEqual([
      '',
      'cursos/',
      'workshops/',
      'cursos/etiqueta-a-mesa/',
      'workshops/workshop-etiqueta-social/',
    ]);
    const [landing, , , curso, workshop] = paginas;
    expect(landing).toMatchObject({ url: SITE, imagem: `${SITE}partilha.png` });
    expect(curso).toMatchObject({
      url: `${SITE}cursos/etiqueta-a-mesa/`,
      imagem: 'https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg',
      tipo: 'article',
    });
    expect(workshop.imagem).toBe(WORKSHOP.imagemUrl);
    // Data no dia de Luanda (23h00 UTC de 15 de janeiro = 16 de janeiro em Luanda).
    expect(workshop.descricao).toBe(
      '16 de janeiro de 2027 · Hotel Exemplo, Luanda. Uma manhã prática.',
    );
    // Uma imagem que não é https não entra.
    const [, , , semCapa] = paginasDoCatalogo(
      { cursos: [{ ...CURSO, imagemCapaUrl: 'javascript:alert(1)', idVideoApresentacao: null }] },
      SITE,
    );
    expect(semCapa.imagem).toBe(`${SITE}partilha.png`);
  });

  it('substitui título e descrição e acrescenta Open Graph e Twitter, escapados', () => {
    const [, , , pagina] = paginasDoCatalogo(CATALOGO, SITE);
    const html = aplicarMetadados(MODELO, pagina);
    const tituloEscapado = 'Etiqueta à Mesa &lt;para &quot;todos&quot;&gt; | Vanuza Cursos';
    expect(html).toContain(`<title>${tituloEscapado}</title>`);
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).not.toContain('Descrição antiga');
    expect(meta(html, 'name', 'description')).toBe('Talheres &amp; copos: tudo o que precisa.');
    expect(meta(html, 'property', 'og:title')).toBe(tituloEscapado);
    expect(meta(html, 'property', 'og:url')).toBe(`${SITE}cursos/etiqueta-a-mesa/`);
    expect(meta(html, 'property', 'og:image')).toBe(
      'https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg',
    );
    expect(meta(html, 'name', 'twitter:card')).toBe('summary_large_image');
    expect(html).toContain(`<link rel="canonical" href="${SITE}cursos/etiqueta-a-mesa/" />`);
    // O resto do documento fica igual (os recursos têm caminhos absolutos).
    expect(html).toContain('src="/vanuza-cursos/assets/index-abc.js"');
    // Aplicar de novo não duplica as etiquetas.
    const outraVez = aplicarMetadados(html, pagina);
    expect(outraVez.match(/og:title/g)).toHaveLength(1);
  });

  it('sitemap.xml e robots.txt', () => {
    const sitemap = gerarSitemap([SITE, `${SITE}cursos/a-&-b/`]);
    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(sitemap).toContain(`<loc>${SITE}cursos/a-&amp;-b/</loc>`);
    const robots = gerarRobots(SITE);
    expect(robots).toContain('Disallow: /vanuza-cursos/admin');
    expect(robots).toContain(`Sitemap: ${SITE}sitemap.xml`);
  });

  it('tenta de novo enquanto a API acorda e desiste no fim do prazo', async () => {
    let relogio = 0;
    const opcoes = {
      prazoMs: 30_000,
      intervaloMs: 10_000,
      agora: () => relogio,
      esperar: async (ms) => {
        relogio += ms;
      },
    };
    const respostas = [
      () => Promise.reject(new TypeError('fetch failed')),
      () => Promise.resolve(new Response('', { status: 503 })),
      () => Promise.resolve(Response.json({ dados: CATALOGO })),
    ];
    const pedir = vi.fn(() => respostas.shift()());
    await expect(obterCatalogoApi('https://api.exemplo/', { ...opcoes, pedir })).resolves.toEqual(
      CATALOGO,
    );
    expect(pedir).toHaveBeenCalledTimes(3);
    expect(pedir.mock.calls[0][0]).toBe('https://api.exemplo/api/publico/catalogo');

    relogio = 0;
    const semResposta = vi.fn(() => Promise.reject(new TypeError('fetch failed')));
    await expect(
      obterCatalogoApi('https://api.exemplo', { ...opcoes, pedir: semResposta }),
    ).resolves.toBeNull();
    expect(semResposta).toHaveBeenCalledTimes(3);
  });
});

describe('páginas de partilha: script', () => {
  const executar = promisify(execFile);
  const SCRIPT = fileURLToPath(new URL('../scripts/gerar-paginas-partilha.js', import.meta.url));
  let pasta;
  let servidor;

  afterEach(async () => {
    await rm(pasta, { recursive: true, force: true });
    await new Promise((resolver) => servidor?.close(resolver) ?? resolver());
  });

  it('gera catalogo.json, as páginas, 404.html, sitemap.xml e robots.txt', async () => {
    pasta = await mkdtemp(path.join(tmpdir(), 'partilha-'));
    await writeFile(path.join(pasta, 'index.html'), MODELO);
    servidor = createServer((pedidoHttp, resposta) => {
      if (pedidoHttp.url === '/api/publico/catalogo') {
        resposta.writeHead(200, { 'Content-Type': 'application/json' });
        resposta.end(JSON.stringify({ dados: CATALOGO }));
      } else {
        resposta.writeHead(404).end();
      }
    });
    await new Promise((resolver) => servidor.listen(0, '127.0.0.1', resolver));
    const { port } = servidor.address();

    const { stdout } = await executar(process.execPath, [SCRIPT, pasta], {
      env: { ...process.env, VITE_API_URL: `http://127.0.0.1:${port}`, VITE_URL_SITE: SITE },
    });
    expect(stdout).toContain('5 páginas (1 curso, 1 workshop)');

    const ler = (ficheiro) => readFile(path.join(pasta, ficheiro), 'utf8');
    expect(JSON.parse(await ler('catalogo.json'))).toEqual(CATALOGO);
    expect(await ler('404.html')).toBe(MODELO);
    const curso = await ler('cursos/etiqueta-a-mesa/index.html');
    expect(meta(curso, 'property', 'og:url')).toBe(`${SITE}cursos/etiqueta-a-mesa/`);
    const landing = await ler('index.html');
    expect(meta(landing, 'property', 'og:image')).toBe(`${SITE}partilha.png`);
    expect(await ler('workshops/workshop-etiqueta-social/index.html')).toContain(
      '<title>Workshop Etiqueta Social | Vanuza Cursos</title>',
    );
    expect(await ler('sitemap.xml')).toContain(
      `<loc>${SITE}workshops/workshop-etiqueta-social/</loc>`,
    );
    expect(await ler('robots.txt')).toContain('Sitemap:');
  });
});
