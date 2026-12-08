/**
 * Páginas de partilha e catálogo estático (ARCHITECTURE 4.3; T12.1). Corre depois de `vite build`:
 *
 *   VITE_API_URL=… VITE_URL_SITE=… node scripts/gerar-paginas-partilha.js [pasta-da-build]
 *
 * 1. GET /api/publico/catalogo (até 3 min, enquanto a API acorda) → dist/catalogo.json.
 *    Se a API não responder, usa o catalogo.json publicado (build anterior); se também
 *    não houver, gera só as páginas gerais e o deploy continua.
 * 2. index.html da landing, de /cursos/, /workshops/ e de cada curso e workshop publicado,
 *    com título, descrição e etiquetas Open Graph/Twitter próprias.
 * 3. 404.html (cópia do index.html original: a SPA resolve as restantes rotas),
 *    sitemap.xml e robots.txt.
 */
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  aplicarMetadados,
  catalogoValido,
  gerarRobots,
  gerarSitemap,
  normalizarUrlSite,
  obterCatalogoApi,
  paginasDoCatalogo,
} from './partilha.js';

const registar = (mensagem) => process.stdout.write(`${mensagem}\n`);
const contar = (n, singular, plural) => `${n} ${n === 1 ? singular : plural}`;

function obrigatoria(nome) {
  const valor = process.env[nome]?.trim();
  if (!valor) {
    process.stderr.write(`Falta a variável ${nome}.\n`);
    process.exit(1);
  }
  return valor;
}

/** O catalogo.json do site publicado (a build anterior). */
async function catalogoPublicado(urlSite) {
  try {
    const resposta = await fetch(`${urlSite}catalogo.json`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(30_000),
    });
    if (!resposta.ok) return null;
    const dados = await resposta.json();
    return catalogoValido(dados) ? dados : null;
  } catch {
    return null;
  }
}

async function principal() {
  const urlApi = obrigatoria('VITE_API_URL');
  const urlSite = normalizarUrlSite(obrigatoria('VITE_URL_SITE'));
  const pasta = path.resolve(process.argv[2] ?? 'dist');
  const modelo = await readFile(path.join(pasta, 'index.html'), 'utf8');

  registar(`A pedir o catálogo a ${urlApi}…`);
  let catalogo = await obterCatalogoApi(urlApi, { aviso: registar });
  if (catalogo) {
    await writeFile(path.join(pasta, 'catalogo.json'), JSON.stringify(catalogo));
  } else {
    registar('A API não respondeu: a usar o catalogo.json da build anterior.');
    catalogo = await catalogoPublicado(urlSite);
    if (catalogo) {
      await writeFile(path.join(pasta, 'catalogo.json'), JSON.stringify(catalogo));
    } else {
      registar('Sem catálogo anterior: só as páginas gerais (a landing lê a API ao abrir).');
    }
  }

  // Antes de reescrever o index.html: as rotas privadas não precisam de metadados próprios.
  await copyFile(path.join(pasta, 'index.html'), path.join(pasta, '404.html'));

  const paginas = paginasDoCatalogo(catalogo ?? {}, urlSite);
  for (const pagina of paginas) {
    const destino = path.join(pasta, pagina.caminho);
    await mkdir(destino, { recursive: true });
    await writeFile(path.join(destino, 'index.html'), aplicarMetadados(modelo, pagina));
  }
  await writeFile(path.join(pasta, 'sitemap.xml'), gerarSitemap(paginas.map((p) => p.url)));
  await writeFile(path.join(pasta, 'robots.txt'), gerarRobots(urlSite));

  const cursos = paginas.filter((p) => p.caminho.startsWith('cursos/') && p.caminho !== 'cursos/');
  const workshops = paginas.filter(
    (p) => p.caminho.startsWith('workshops/') && p.caminho !== 'workshops/',
  );
  registar(
    `Gerado: ${contar(paginas.length, 'página', 'páginas')} ` +
      `(${contar(cursos.length, 'curso', 'cursos')}, ${contar(workshops.length, 'workshop', 'workshops')}), ` +
      `404.html, sitemap.xml, robots.txt${catalogo ? ' e catalogo.json' : ''}.`,
  );
}

principal().catch((erro) => {
  process.stderr.write(`${erro?.stack ?? erro}\n`);
  process.exit(1);
});
